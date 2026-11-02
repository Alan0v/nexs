import 'server-only';
import { cookies } from 'next/headers';
import { brand, getRegion, regionIdSchema, type RegionId } from '@nexs/config';
import { CatalogService, CheckoutService, CustomRequestService, OrderTrackingService, PaymentRegistry } from '@nexs/core';
import {
  CashOnDeliveryProvider,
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
const catalogRepo = new InMemoryCatalogRepository({ categories: seedCategories, yarns: seedYarns, products: seedProducts });
const orderRepo = new InMemoryOrderRepository();

export const catalog = new CatalogService(catalogRepo);

export const payments = new PaymentRegistry([new CashOnDeliveryProvider(), new WhatsAppProvider(brand.contact.whatsapp)]);

export const checkout = new CheckoutService({
  catalog: catalogRepo,
  orders: orderRepo,
  shipping: new FlatRateShipping(),
  payments,
  notifier: new LogNotifier(),
  clock: new SystemClock(),
  ids: new RandomIds(),
});

export const tracking = new OrderTrackingService(orderRepo);

export const customRequests = new CustomRequestService({
  requests: new InMemoryCustomRequestRepository(),
  catalog: catalogRepo,
  files: new InMemoryFileStorage(),
  notifier: new LogNotifier(),
  clock: new SystemClock(),
  ids: new RandomIds(),
});

export const REGION_COOKIE = 'nexs-region';
const DEFAULT_REGION: RegionId = 'iraq-krg';

/** The shopper's delivery region (and so currency). Defaults to Iraq until they choose. */
export async function shopperRegion() {
  const value = (await cookies()).get(REGION_COOKIE)?.value;
  const parsed = regionIdSchema.safeParse(value);
  return getRegion(parsed.success ? parsed.data : DEFAULT_REGION);
}
