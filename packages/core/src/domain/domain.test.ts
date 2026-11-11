import { describe, expect, it } from 'vitest';
import { seedProducts } from '../seed/catalog';
import { Cart, DomainError, MAX_CART_LINES, Money, Order, normalizePhone } from './index';

describe('normalizePhone', () => {
  it.each([
    ['0750 123 4567', 'iraq-krg', '+9647501234567'],
    ['964 750 123 4567', 'iraq-krg', '+9647501234567'],
    ['٠٧٥٠١٢٣٤٥٦٧', 'iraq-krg', '+9647501234567'],
    ['۰۷۵۰-۱۲۳-۴۵۶۷', 'iraq-krg', '+9647501234567'],
    ['00964 750 123 4567', 'turkey', '+9647501234567'],
    ['0532 123 45 67', 'turkey', '+905321234567'],
    ['90 532 123 45 67', 'turkey', '+905321234567'],
    ['\u2066+964 750 123 4567\u2069', 'iraq-krg', '+9647501234567'],
    ['\u202A0750 123 4567\u202C', 'iraq-krg', '+9647501234567'],
    ['+44 20 7946 0958', 'international', '+442079460958'],
  ] as const)('%s in %s -> %s', (input, region, expected) => {
    expect(normalizePhone(input, region)).toBe(expected);
  });

  it('rejects local numbers where the region has no calling code, and junk', () => {
    expect(normalizePhone('0750 123 4567', 'international')).toBeNull();
    expect(normalizePhone('12', 'iraq-krg')).toBeNull();
    expect(normalizePhone('12345', 'iraq-krg')).toBeNull();
    expect(normalizePhone('+90 532 123 45', 'international')).toBeNull();
    expect(normalizePhone('066 123 4567', 'iraq-krg')).toBe('+964661234567');
    expect(normalizePhone('call me', 'iraq-krg')).toBeNull();
  });
});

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
    expect(Cart.empty().add(line, 20).count).toBe(10);
  });

  it('enforces the 50-line maximum without breaking cart parsing', () => {
    let cart = Cart.empty();
    for (let i = 0; i < MAX_CART_LINES + 5; i++) {
      cart = cart.add({ productId: `prod-${i}`, colorwayId: 'rose', size: 'M' });
    }
    expect(cart.lines).toHaveLength(MAX_CART_LINES);
    expect(Cart.fromData(cart.toData()).lines).toHaveLength(MAX_CART_LINES);
    // Existing lines can still be incremented while at the line cap.
    expect(cart.add({ productId: 'prod-0', colorwayId: 'rose', size: 'M' }).lines[0]!.quantity).toBe(2);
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
      trackingToken: 'tok-0123456789abcdefghij',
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

  it('is only found with its exact tracking token', () => {
    expect(order.isTrackedBy('tok-0123456789abcdefghij')).toBe(true);
    expect(order.isTrackedBy('tok-0123456789abcdefghiX')).toBe(false);
    expect(order.isTrackedBy('')).toBe(false);
  });

  it('only allows the defined status changes', () => {
    const confirmed = order.moveTo('confirmed', new Date());
    expect(confirmed.data.history.map((h) => h.status)).toEqual(['pending', 'confirmed']);
    expect(() => order.moveTo('shipped', new Date())).toThrow(DomainError);
  });
});
