import { describe, expect, it } from 'vitest';
import { seedProducts } from '../seed/catalog';
import { Cart, DomainError, Money, Order } from './index';

const products = new Map(seedProducts.map((p) => [p.id, p]));

describe('Money', () => {
  it('converts major units using the currency decimals', () => {
    expect(Money.fromMajor(125.5, 'USD').amount).toBe(12550);
    expect(Money.fromMajor(165000, 'IQD').amount).toBe(165000);
  });

  it('refuses to mix currencies', () => {
    expect(() => Money.of(1, 'USD').add(Money.of(1, 'IQD'))).toThrow(DomainError);
  });

  it('formats with Latin digits in every locale', () => {
    expect(Money.of(165000, 'IQD').format('en')).toMatch(/IQD\s?165,000/);
    expect(Money.of(165000, 'IQD').format('ar')).toMatch(/165/);
  });
});

describe('Cart', () => {
  const line = { productId: 'shell-top', colorwayId: 'gold', size: 'S' as const };

  it('merges identical lines and caps quantity', () => {
    const cart = Cart.empty().add(line).add(line, 20);
    expect(cart.lines).toHaveLength(1);
    expect(cart.count).toBe(10);
  });

  it('removes a line when quantity drops to zero', () => {
    const cart = Cart.empty().add(line);
    expect(cart.setQuantity(Cart.keyOf(line), 0).isEmpty).toBe(true);
  });

  it('prices lines from the catalogue, never from the cart', () => {
    const cart = Cart.empty().add(line, 2).add({ productId: 'mesh-bag', colorwayId: 'snow', size: 'OS' });
    expect(cart.subtotal(products, 'IQD').amount).toBe(92000 * 2 + 69000);
  });

  it('rejects malformed data from the client', () => {
    expect(() => Cart.fromData({ lines: [{ ...line, quantity: -1 }] })).toThrow();
  });
});

describe('Order', () => {
  const order = Order.place(
    {
      id: 'o1',
      number: 'NX-000001',
      locale: 'en',
      regionId: 'iraq-krg',
      currency: 'IQD',
      paymentMethod: 'cash_on_delivery',
      customer: { name: 'Test Shopper', phone: '+9647500000000', address: { city: 'Erbil', line1: '100m Street 12' } },
      lines: [{ productId: 'shell-top', name: { en: 'Shell Top' }, colorwayId: 'gold', size: 'S', quantity: 2, unitPrice: { amount: 92000, currency: 'IQD' } }],
      shipping: { amount: 5000, currency: 'IQD' },
    },
    new Date('2026-11-02T10:00:00Z'),
  );

  it('computes totals itself', () => {
    expect(order.data.subtotal.amount).toBe(184000);
    expect(order.total.amount).toBe(189000);
    expect(order.status).toBe('pending');
  });

  it('only allows the defined status changes', () => {
    const confirmed = order.moveTo('confirmed', new Date());
    expect(confirmed.data.history.map((h) => h.status)).toEqual(['pending', 'confirmed']);
    expect(() => order.moveTo('shipped', new Date())).toThrow(DomainError);
  });
});
