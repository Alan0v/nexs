import 'server-only';
import { cookies } from 'next/headers';
import { brand, featureFlags, getRegion, regionIdSchema, type RegionId } from '@nexs/config';
import {
  CatalogService,
  CheckoutService,
  CustomRequestService,
  OrderTrackingService,
  PatternDesignService,
  PaymentRegistry,
  type CustomRequest,
  type CustomRequestRepository,
  type FileStorage,
  type Order,
  type OrderRepository,
  type RateLimiter,
  type RateRule,
} from '@nexs/core';
import {
  CashOnDeliveryProvider,
  ClaudePatternGenerator,
  FlatRateShipping,
  InMemoryCatalogRepository,
  InMemoryCustomRequestRepository,
  InMemoryFileStorage,
  InMemoryOrderRepository,
  InMemoryRateLimiter,
  LogNotifier,
  RandomIds,
  SystemClock,
  WhatsAppProvider,
} from '@nexs/core/adapters';
import { seedCategories, seedProducts, seedYarns } from '@nexs/core/seed';
import { CloudFileStorage, FirestoreCustomRequestRepository, FirestoreOrderRepository, FirestoreRateLimiter, openFirebase } from '@nexs/firebase';
import type { PatternMode } from '@/lib/studio/pattern-mode';
import { FakePatternGenerator } from './fake-pattern-generator';

// Composition root: the only place that chooses adapters; nothing else in the app changes.
function compose() {
  const generator = patternGenerator();
  const clock = new SystemClock();
  // The catalogue stays in code until the admin feeds it: no database read per page view.
  const catalogRepo = new InMemoryCatalogRepository({ categories: seedCategories, yarns: seedYarns, products: seedProducts });
  const store = storage(clock);
  const orderRepo = store.orders;

  const payments = new PaymentRegistry([new CashOnDeliveryProvider(), new WhatsAppProvider(brand.contact.whatsapp)]);

  return {
    catalog: new CatalogService(catalogRepo),
    payments,
    checkout: new CheckoutService({
      catalog: catalogRepo,
      orders: orderRepo,
      shipping: new FlatRateShipping(),
      payments,
      notifier: new LogNotifier(),
      clock,
      ids: new RandomIds(),
    }),
    tracking: new OrderTrackingService(orderRepo),
    customRequests: new CustomRequestService({
      requests: store.requests,
      catalog: catalogRepo,
      files: store.files,
      notifier: new LogNotifier(),
      clock,
      ids: new RandomIds(),
    }),
    patterns: new PatternDesignService({ generator, catalog: catalogRepo, enabled: generator !== null }),
    rateLimits: store.rateLimits,
  };
}

/**
 * Where orders, requests, photos and rate-limit counts live. In memory unless NEXS_DATA=firestore:
 * fine for development and tests, but a restart loses everything and instances do not share it.
 */
function storage(clock: SystemClock): {
  orders: OrderRepository;
  requests: CustomRequestRepository;
  files: FileStorage;
  rateLimits: RateLimiter;
} {
  const local = new InMemoryRateLimiter(clock);
  if (process.env.NEXS_DATA !== 'firestore') {
    return { orders: new InMemoryOrderRepository(), requests: new InMemoryCustomRequestRepository(), files: new InMemoryFileStorage(), rateLimits: local };
  }
  // Open Firebase lazily so importing this module during static builds or non-DB routes never fails when credentials are absent.
  let resolved:
    | {
        orders: FirestoreOrderRepository;
        requests: FirestoreCustomRequestRepository;
        files: CloudFileStorage;
        rateLimits: FirestoreRateLimiter;
      }
    | undefined;
  const open = () => {
    if (!resolved) {
      const { db, bucket } = openFirebase();
      resolved = {
        orders: new FirestoreOrderRepository(db),
        requests: new FirestoreCustomRequestRepository(db),
        files: new CloudFileStorage(bucket),
        rateLimits: new FirestoreRateLimiter(db, clock, local),
      };
    }
    return resolved;
  };
  return {
    orders: {
      save: (order: Order) => open().orders.save(order),
      findByNumber: (number: string) => open().orders.findByNumber(number),
      nextNumber: () => open().orders.nextNumber(),
    },
    requests: {
      save: (request: CustomRequest) => open().requests.save(request),
      findByNumber: (number: string) => open().requests.findByNumber(number),
      nextNumber: () => open().requests.nextNumber(),
    },
    files: {
      put: (key: string, bytes: Uint8Array, contentType: string) => open().files.put(key, bytes, contentType),
      get: (key: string) => open().files.get(key),
      exists: (key: string) => open().files.exists(key),
    },
    rateLimits: {
      take: (key: string, rule: RateRule) => open().rateLimits.take(key, rule),
    },
  };
}

/**
 * Off unless the config flag is on, or this server opts in with NEXS_AI_PATTERNS=on, AND
 * ANTHROPIC_API_KEY is set. `fake` is for tests only: it turns the designer on with a canned
 * generator that never calls the API. External prompting is retired; without an API key (or when
 * off), the studio keeps the pattern generator panel visible with a warning instead of hiding it.
 */
function patternGenerator() {
  const mode = process.env.NEXS_AI_PATTERNS;
  if (mode === 'fake') return new FakePatternGenerator();
  if (mode === 'off') return null;
  if (!process.env.ANTHROPIC_API_KEY?.trim()) return null;
  return featureFlags.aiPatternDesigner || mode === 'on' ? new ClaudePatternGenerator() : null;
}

// Pages and route handlers are bundled separately, so each would build its own empty in-memory
// store: a request saved by a page would be missing from the photo route. One instance per
// process keeps them in step (and opens Firebase once).
const shared = globalThis as typeof globalThis & { __nexsServices?: ReturnType<typeof compose> };
const services = (shared.__nexsServices ??= compose());

export const { catalog, payments, checkout, tracking, customRequests, patterns, rateLimits } = services;

/**
 * `api` when the Claude-backed designer (with credentials) or the test fake is active;
 * `unavailable` otherwise so the studio still shows the pattern generator with a warning.
 */
export const patternMode: PatternMode = patterns.isEnabled ? 'api' : 'unavailable';

export const REGION_COOKIE = 'nexs-region';
const DEFAULT_REGION: RegionId = 'iraq-krg';

/** The shopper's delivery region (and so currency). Defaults to Iraq until they choose. */
export async function shopperRegion() {
  const value = (await cookies()).get(REGION_COOKIE)?.value;
  const parsed = regionIdSchema.safeParse(value);
  return getRegion(parsed.success ? parsed.data : DEFAULT_REGION);
}
