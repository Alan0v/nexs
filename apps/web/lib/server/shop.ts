import 'server-only';
import { cookies } from 'next/headers';
import { brand, featureFlags, getRegion, regionIdSchema, type RegionId } from '@nexs/config';
import { CatalogService, CheckoutService, CustomRequestService, OrderTrackingService, PatternDesignService, PaymentRegistry } from '@nexs/core';
import {
  CashOnDeliveryProvider,
  ClaudePatternGenerator,
  FlatRateShipping,
  InMemoryCatalogRepository,
  InMemoryCustomRequestRepository,
  InMemoryFileStorage,
  InMemoryOrderRepository,
  LogNotifier,
  RandomIds,
  SystemClock,
  WhatsAppProvider,
} from '@nexs/core/adapters';
import { seedCategories, seedProducts, seedYarns } from '@nexs/core/seed';
import type { PatternMode } from '@/lib/studio/pattern-mode';
import { FakePatternGenerator } from './fake-pattern-generator';

// Composition root: the only place that chooses adapters. Swap the in-memory repositories for
// Firestore ones here once the admin is connected; nothing else in the app changes.
function compose() {
  const generator = patternGenerator();
  const catalogRepo = new InMemoryCatalogRepository({ categories: seedCategories, yarns: seedYarns, products: seedProducts });
  const orderRepo = new InMemoryOrderRepository();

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
      clock: new SystemClock(),
      ids: new RandomIds(),
    }),
    tracking: new OrderTrackingService(orderRepo),
    customRequests: new CustomRequestService({
      requests: new InMemoryCustomRequestRepository(),
      catalog: catalogRepo,
      files: new InMemoryFileStorage(),
      notifier: new LogNotifier(),
      clock: new SystemClock(),
      ids: new RandomIds(),
    }),
    patterns: new PatternDesignService({ generator, catalog: catalogRepo, enabled: generator !== null }),
  };
}

/**
 * Off unless the config flag is on, or this server opts in with NEXS_AI_PATTERNS=on. `fake` is for
 * tests only: it turns the designer on with a canned generator that never calls the API. The
 * Claude client is only created on the first request, so a server without credentials still starts.
 */
function patternGenerator() {
  const mode = process.env.NEXS_AI_PATTERNS;
  if (mode === 'fake') return new FakePatternGenerator();
  // External mode never calls the API, so the server action stays closed even if the flag is on.
  if (mode === 'external') return null;
  return featureFlags.aiPatternDesigner || mode === 'on' ? new ClaudePatternGenerator() : null;
}

// Pages and route handlers are bundled separately, so each would build its own empty in-memory
// store: a request saved by a page would be missing from the photo route. One instance per
// process keeps them in step. Firestore adapters make this unnecessary.
const shared = globalThis as typeof globalThis & { __nexsServices?: ReturnType<typeof compose> };
const services = (shared.__nexsServices ??= compose());

export const { catalog, payments, checkout, tracking, customRequests, patterns } = services;

/**
 * `external` needs no server work at all (the shopper copies a prompt into an AI chat of their own
 * and pastes the reply back), so it is chosen only by NEXS_AI_PATTERNS=external. `api` is the
 * Claude-backed designer, or the test fake.
 */
export const patternMode: PatternMode = process.env.NEXS_AI_PATTERNS === 'external' ? 'external' : patterns.isEnabled ? 'api' : 'off';

export const REGION_COOKIE = 'nexs-region';
const DEFAULT_REGION: RegionId = 'iraq-krg';

/** The shopper's delivery region (and so currency). Defaults to Iraq until they choose. */
export async function shopperRegion() {
  const value = (await cookies()).get(REGION_COOKIE)?.value;
  const parsed = regionIdSchema.safeParse(value);
  return getRegion(parsed.success ? parsed.data : DEFAULT_REGION);
}
