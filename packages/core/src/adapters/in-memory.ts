import type { Category, CustomRequest, Order, Product, Yarn } from '../domain';
import type { CatalogRepository, Clock, CustomRequestRepository, FileStorage, OrderRepository, RateLimiter, RateRule } from '../ports';

/** Catalogue held in memory, built from seed data. Stands in for Firestore until the admin feeds it. */
export class InMemoryCatalogRepository implements CatalogRepository {
  constructor(
    private readonly data: { categories: Category[]; yarns: Yarn[]; products: Product[] },
  ) {}

  async listCategories() {
    return [...this.data.categories].sort((a, b) => a.rank - b.rank);
  }

  async listYarns() {
    return [...this.data.yarns];
  }

  async listProducts({ categoryId, includeDrafts = false }: { categoryId?: string; includeDrafts?: boolean } = {}) {
    return this.data.products.filter(
      (p) => (includeDrafts || p.isPurchasable) && (!categoryId || p.data.categoryId === categoryId),
    );
  }

  async getProductBySlug(slug: string) {
    return this.data.products.find((p) => p.slug === slug) ?? null;
  }

  async getProductsByIds(ids: readonly string[]) {
    return this.data.products.filter((p) => ids.includes(p.id));
  }
}

/** Orders held in memory. Lost on restart: for development and tests only. */
export class InMemoryOrderRepository implements OrderRepository {
  private readonly orders = new Map<string, Order>();
  private counter = 0;

  async save(order: Order) {
    this.orders.set(order.number, order);
  }

  async findByNumber(number: string) {
    return this.orders.get(number) ?? null;
  }

  async nextNumber() {
    this.counter += 1;
    return `NX-${String(this.counter).padStart(6, '0')}`;
  }
}

/** Custom requests held in memory. Lost on restart: for development and tests only. */
export class InMemoryCustomRequestRepository implements CustomRequestRepository {
  private readonly requests = new Map<string, CustomRequest>();
  private counter = 0;

  async save(request: CustomRequest) {
    this.requests.set(request.number, request);
  }

  async findByNumber(number: string) {
    return this.requests.get(number) ?? null;
  }

  async nextNumber() {
    this.counter += 1;
    return `CR-${String(this.counter).padStart(6, '0')}`;
  }
}

/** Files held in memory. Lost on restart: swap for Cloud Storage for Firebase. */
export class InMemoryFileStorage implements FileStorage {
  private readonly files = new Map<string, { bytes: Uint8Array; contentType: string }>();

  async put(key: string, bytes: Uint8Array, contentType: string) {
    this.files.set(key, { bytes: bytes.slice(), contentType });
  }

  async get(key: string) {
    return this.files.get(key) ?? null;
  }

  async exists(key: string) {
    return this.files.has(key);
  }
}

/**
 * Sliding-window limiter, in memory. Each server instance counts on its own, so with several
 * instances the real allowance is the limit times the instance count.
 */
export class InMemoryRateLimiter implements RateLimiter {
  private readonly hits = new Map<string, number[]>();
  private static readonly SWEEP_AT = 1000;

  constructor(private readonly clock: Clock) {}

  async take(key: string, { limit, windowMs }: RateRule) {
    const now = this.clock.now().getTime();
    const recent = (this.hits.get(key) ?? []).filter((at) => now - at < windowMs);
    if (recent.length >= limit) {
      this.hits.set(key, recent);
      return false;
    }
    this.hits.set(key, [...recent, now]);

    // Forget keys that have gone quiet so a stream of one-off addresses cannot grow the map forever.
    if (this.hits.size > InMemoryRateLimiter.SWEEP_AT) {
      for (const [k, times] of this.hits) if (times.every((at) => now - at >= windowMs)) this.hits.delete(k);
    }
    return true;
  }
}
