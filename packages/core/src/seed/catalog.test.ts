import { describe, expect, it } from 'vitest';
import { seedProducts } from './catalog';

describe('seed cover spotlight', () => {
  const lit = seedProducts.filter((p) => p.data.spotlight);

  it('names a colourway the product really has', () => {
    for (const p of lit) {
      const ids = p.data.colorways.map((c) => c.id);
      expect(ids, `${p.id} spotlight`).toContain(p.data.spotlight!.colorwayId);
    }
  });

  it('gives each highlighted product its own order', () => {
    const orders = lit.map((p) => p.data.spotlight!.order);
    expect(new Set(orders).size).toBe(orders.length);
  });

  it('highlights four products', () => {
    expect(lit).toHaveLength(4);
  });
});
