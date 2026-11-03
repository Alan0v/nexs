// Ports: what the application needs from the outside world. Adapters implement them
// (in-memory now, Firestore and real payment providers later); services depend only on these.
import type { PaymentMethodId, RegionId } from '@nexs/config';
import type { TextMotif } from '@nexs/stitch';
import type { Cart, Category, CustomRequest, Money, Order, Product, Yarn } from '../domain';

export interface CatalogRepository {
  listCategories(): Promise<Category[]>;
  listYarns(): Promise<Yarn[]>;
  /** Active products only, unless `includeDrafts` (for previews and the admin). */
  listProducts(query?: { categoryId?: string; includeDrafts?: boolean }): Promise<Product[]>;
  getProductBySlug(slug: string): Promise<Product | null>;
  getProductsByIds(ids: readonly string[]): Promise<Product[]>;
}

export interface OrderRepository {
  save(order: Order): Promise<void>;
  findByNumber(number: string): Promise<Order | null>;
  /** Next human-readable order number, e.g. NX-000142. */
  nextNumber(): Promise<string>;
}

/** What the shopper sees after placing an order. */
export type PaymentInstruction =
  | { kind: 'pay_on_delivery' }
  | { kind: 'redirect'; url: string }
  | { kind: 'whatsapp'; url: string };

export interface PaymentProvider {
  readonly id: PaymentMethodId;
  begin(order: Order): Promise<PaymentInstruction>;
}

export interface ShippingCalculator {
  quote(region: RegionId, cart: Cart): Money;
}

export interface CustomRequestRepository {
  save(request: CustomRequest): Promise<void>;
  findByNumber(number: string): Promise<CustomRequest | null>;
  /** Next human-readable request number, e.g. CR-000012. */
  nextNumber(): Promise<string>;
}

/** Private file store (shopper uploads). Files are never public; the app serves them after checking access. */
export interface FileStorage {
  put(key: string, bytes: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<{ bytes: Uint8Array; contentType: string } | null>;
  exists(key: string): Promise<boolean>;
}

export interface Notifier {
  orderPlaced(order: Order): Promise<void>;
  customRequestSubmitted(request: CustomRequest): Promise<void>;
}

/** What the AI pattern designer is asked for. `yarns` are the only colours it may use. */
export type PatternRequest = {
  prompt: string;
  yarns: readonly { id: string; name: string; hex: string }[];
  /** Yarns the shopper picked for this motif; empty means any of `yarns`. */
  preferredYarnIds: readonly string[];
};

/** `declined`: the model refused (after any fallback). `failed`: no usable motif (timeout, bad output, no credentials). */
export type PatternOutcome = { kind: 'motif'; motif: TextMotif } | { kind: 'declined' } | { kind: 'failed' };

export interface PatternGenerator {
  generate(request: PatternRequest): Promise<PatternOutcome>;
}

export type RateRule = { limit: number; windowMs: number };

/** Counts uses of `key`. `take` records one and answers false once `key` has used up its allowance. */
export interface RateLimiter {
  take(key: string, rule: RateRule): Promise<boolean>;
}

export interface Clock {
  now(): Date;
}

export interface IdGenerator {
  next(): string;
}
