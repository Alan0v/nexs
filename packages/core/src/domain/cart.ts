import { z } from 'zod';
import type { CurrencyCode } from '@nexs/config';
import { sizeSchema, type Product } from './catalog';
import { DomainError } from './errors';
import { Money } from './money';

export const MAX_LINE_QUANTITY = 10;
export const MAX_CART_LINES = 50;

export const cartLineSchema = z.object({
  productId: z.string().min(1),
  colorwayId: z.string().min(1),
  size: sizeSchema,
  quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY),
});
export type CartLine = z.infer<typeof cartLineSchema>;
export const cartSchema = z.object({ lines: z.array(cartLineSchema).max(MAX_CART_LINES) });
export type CartData = z.infer<typeof cartSchema>;

const keyOf = (l: Pick<CartLine, 'productId' | 'colorwayId' | 'size'>) => `${l.productId}:${l.colorwayId}:${l.size}`;

/**
 * The shopper's bag. Immutable: every change returns a new Cart.
 * It holds no prices; prices always come from the catalogue when totals are computed,
 * so a stale or tampered client cart can never set its own price.
 */
export class Cart {
  private constructor(readonly lines: readonly CartLine[]) {}

  static empty(): Cart {
    return new Cart([]);
  }

  static fromData(data: unknown): Cart {
    return new Cart(cartSchema.parse(data).lines);
  }

  static keyOf = keyOf;

  get count(): number {
    return this.lines.reduce((n, l) => n + l.quantity, 0);
  }

  get isEmpty(): boolean {
    return this.lines.length === 0;
  }

  add(line: Omit<CartLine, 'quantity'>, quantity = 1): Cart {
    const key = keyOf(line);
    const existing = this.lines.find((l) => keyOf(l) === key);
    if (!existing) {
      if (this.lines.length >= MAX_CART_LINES) return this;
      const capped = quantity >= 1 ? Math.min(Math.floor(quantity), MAX_LINE_QUANTITY) : quantity;
      return new Cart([...this.lines, cartLineSchema.parse({ ...line, quantity: capped })]);
    }
    return this.setQuantity(key, existing.quantity + quantity);
  }

  /** Quantity 0 or less removes the line; above the maximum is capped. */
  setQuantity(key: string, quantity: number): Cart {
    if (quantity <= 0) return this.remove(key);
    const capped = Math.min(Math.floor(quantity), MAX_LINE_QUANTITY);
    return new Cart(this.lines.map((l) => (keyOf(l) === key ? { ...l, quantity: capped } : l)));
  }

  remove(key: string): Cart {
    return new Cart(this.lines.filter((l) => keyOf(l) !== key));
  }

  subtotal(products: ReadonlyMap<string, Product>, currency: CurrencyCode): Money {
    return this.lines.reduce((sum, line) => {
      const price = products.get(line.productId)?.priceIn(currency);
      if (!price) throw new DomainError('price_missing', `No ${currency} price for ${line.productId}`);
      return sum.add(price.multiply(line.quantity));
    }, Money.zero(currency));
  }

  toData(): CartData {
    return { lines: [...this.lines] };
  }
}
