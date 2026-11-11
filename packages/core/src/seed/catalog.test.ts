import { describe, expect, it } from 'vitest';
import { localeCodes } from '@nexs/config';
import { seedProducts, seedYarns } from './catalog';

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

describe('seed catalog localisation', () => {
  it('translates all yarns and products across all five locales without Arabic letters in Sorani', () => {
    const check = (value: Record<string, string | undefined>, label: string) => {
      for (const locale of localeCodes) {
        const text = value[locale];
        expect(text, `${label}.${locale}`).toBeTruthy();
        if (locale === 'ckb') {
          expect(text, `${label}.ckb must use ک/ی`).not.toMatch(/[\u0643\u064A\u0649]/);
        }
      }
    };

    for (const yarn of seedYarns) {
      check(yarn.name, `yarn.${yarn.id}.name`);
      check(yarn.material, `yarn.${yarn.id}.material`);
    }

    for (const product of seedProducts) {
      check(product.data.name, `${product.id}.name`);
      check(product.data.material, `${product.id}.material`);
      check(product.data.description, `${product.id}.description`);
      expect(product.data.description.en.length, `${product.id}.description.en`).toBeGreaterThanOrEqual(110);
      for (const img of product.data.images) check(img.alt, `${product.id}.image.alt`);
      for (const cw of product.data.colorways) {
        expect(cw.alt, `${product.id}.colorway.${cw.id}.alt`).toBeDefined();
        if (cw.alt) check(cw.alt, `${product.id}.colorway.${cw.id}.alt`);
      }
    }
  });
});
