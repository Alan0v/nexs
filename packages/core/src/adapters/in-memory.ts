import type { Category, Order, Product, Yarn } from '../domain';
import type { CatalogRepository, OrderRepository } from '../ports';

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
