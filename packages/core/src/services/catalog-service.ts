import type { CurrencyCode } from '@nexs/config';
import type { Category, Product, Yarn } from '../domain';
import type { CatalogRepository } from '../ports';

export type ProductSort = 'featured' | 'price_asc' | 'price_desc';

export class CatalogService {
  constructor(private readonly catalog: CatalogRepository) {}

  categories(): Promise<Category[]> {
    return this.catalog.listCategories();
  }

  yarns(): Promise<Yarn[]> {
    return this.catalog.listYarns();
  }

  /** Products sold in `currency`, filtered and sorted for a listing page. */
  async listing({ currency, categoryId, sort = 'featured' }: { currency: CurrencyCode; categoryId?: string; sort?: ProductSort }) {
    const products = (await this.catalog.listProducts(categoryId ? { categoryId } : {})).filter((p) => p.priceIn(currency));
    const price = (p: Product) => p.priceIn(currency)!.amount;
    const compare: Record<ProductSort, (a: Product, b: Product) => number> = {
      featured: (a, b) => a.data.rank - b.data.rank,
      price_asc: (a, b) => price(a) - price(b),
      price_desc: (a, b) => price(b) - price(a),
    };
    return products.sort(compare[sort]);
  }

  async product(slug: string): Promise<Product | null> {
    const p = await this.catalog.getProductBySlug(slug);
    return p?.isPurchasable ? p : null;
  }
}
