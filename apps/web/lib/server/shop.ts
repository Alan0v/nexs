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

// Composition root: the only place that chooses adapters. Swap the in-memory repositories for
// Firestore ones here once the admin is connected; nothing else in the app changes.
function compose() {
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
    // Off unless the config flag is on, or this server opts in for testing. The Claude client is
    // only created on the first request, so a server without credentials still starts.
    patterns: new PatternDesignService({
      generator: aiPatternsOn ? new ClaudePatternGenerator() : null,
      catalog: catalogRepo,
      enabled: aiPatternsOn,
    }),
  };
}

const aiPatternsOn = featureFlags.aiPatternDesigner || process.env.NEXS_AI_PATTERNS === 'on';

// Pages and route handlers are bundled separately, so each would build its own empty in-memory
// store: a request saved by a page would be missing from the photo route. One instance per
// process keeps them in step. Firestore adapters make this unnecessary.
const shared = globalThis as typeof globalThis & { __nexsServices?: ReturnType<typeof compose> };
const services = (shared.__nexsServices ??= compose());

export const { catalog, payments, checkout, tracking, customRequests, patterns } = services;

export const REGION_COOKIE = 'nexs-region';
const DEFAULT_REGION: RegionId = 'iraq-krg';

/** The shopper's delivery region (and so currency). Defaults to Iraq until they choose. */
export async function shopperRegion() {
  const value = (await cookies()).get(REGION_COOKIE)?.value;
  const parsed = regionIdSchema.safeParse(value);
  return getRegion(parsed.success ? parsed.data : DEFAULT_REGION);
}
