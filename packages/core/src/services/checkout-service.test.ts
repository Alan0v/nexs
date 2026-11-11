import { describe, expect, it } from 'vitest';
import {
  CashOnDeliveryProvider,
  FlatRateShipping,
  InMemoryCatalogRepository,
  InMemoryOrderRepository,
  WhatsAppProvider,
} from '../adapters';
import { DomainError } from '../domain';
import { seedCategories, seedProducts, seedYarns } from '../seed/catalog';
import { CatalogService } from './catalog-service';
import { CheckoutService, OrderTrackingService } from './checkout-service';
import { PaymentRegistry } from './payment-registry';

const catalog = new InMemoryCatalogRepository({ categories: seedCategories, yarns: seedYarns, products: seedProducts });

function checkout() {
  const orders = new InMemoryOrderRepository();
  let n = 0;
  const service = new CheckoutService({
    catalog,
    orders,
    shipping: new FlatRateShipping(),
    payments: new PaymentRegistry([new CashOnDeliveryProvider(), new WhatsAppProvider('+964 750 000 0000')]),
    notifier: { orderPlaced: async () => {}, customRequestSubmitted: async () => {} },
    clock: { now: () => new Date('2026-11-02T10:00:00Z') },
    ids: { next: () => `id-${String(++n).padStart(30, '0')}` },
  });
  return { service, orders };
}

const customer = { name: 'Test Shopper', phone: '+9647500000000', address: { city: 'Erbil', line1: '100m Street 12' } };
const cart = { lines: [{ productId: 'bobble-cardigan', colorwayId: 'rose', size: 'M', quantity: 1 }] };

describe('CheckoutService.placeOrder', () => {
  it('places an order priced from the catalogue in the region currency', async () => {
    const { service, orders } = checkout();
    const { order, payment } = await service.placeOrder({ cart, regionId: 'iraq-krg', paymentMethod: 'cash_on_delivery', customer, locale: 'en' });
    expect(order.number).toBe('NX-000001');
    expect(order.total.amount).toBe(165000 + 5000);
    expect(payment).toEqual({ kind: 'pay_on_delivery' });
    expect(await orders.findByNumber('NX-000001')).not.toBeNull();
  });

  it('normalises a locally typed phone number for the region', async () => {
    const { service } = checkout();
    const { order } = await service.placeOrder({ cart, regionId: 'iraq-krg', paymentMethod: 'cash_on_delivery', customer: { ...customer, phone: '0750 123 4567' }, locale: 'ckb' });
    expect(order.data.customer.phone).toBe('+9647501234567');
  });

  it('rejects a phone number it cannot normalise', async () => {
    const { service } = checkout();
    await expect(service.placeOrder({ cart, regionId: 'international', paymentMethod: 'whatsapp', customer: { ...customer, phone: '0750 123 4567' }, locale: 'en' })).rejects.toMatchObject({ code: 'phone_invalid' });
  });

  it('collects all customer field errors alongside an invalid phone', async () => {
    const { service } = checkout();
    await expect(
      service.placeOrder({
        cart,
        regionId: 'iraq-krg',
        paymentMethod: 'cash_on_delivery',
        customer: { name: '', phone: '123', address: { city: '', line1: '' } },
        locale: 'en',
      }),
    ).rejects.toMatchObject({
      issues: expect.arrayContaining([
        expect.objectContaining({ path: ['name'] }),
        expect.objectContaining({ path: ['phone'] }),
        expect.objectContaining({ path: ['address', 'city'] }),
        expect.objectContaining({ path: ['address', 'line1'] }),
      ]),
    });
  });

  it('builds a WhatsApp hand-off link with the order summary', async () => {
    const { service } = checkout();
    const { payment } = await service.placeOrder({ cart, regionId: 'turkey', paymentMethod: 'whatsapp', customer, locale: 'tr' });
    expect(payment.kind).toBe('whatsapp');
    if (payment.kind === 'whatsapp') {
      expect(payment.url).toMatch(/^https:\/\/wa\.me\/9647500000000\?text=/);
      expect(decodeURIComponent(payment.url)).toContain('NX-000001');
    }
  });

  it('rejects a method the region does not offer', async () => {
    const { service } = checkout();
    // Cash on delivery is not offered internationally (config).
    await expect(service.placeOrder({ cart, regionId: 'international', paymentMethod: 'cash_on_delivery', customer, locale: 'en' })).rejects.toThrow(DomainError);
  });

  it('rejects sizes the product does not come in', async () => {
    const { service } = checkout();
    const bad = { lines: [{ productId: 'mesh-bag', colorwayId: 'snow', size: 'M', quantity: 1 }] };
    await expect(service.placeOrder({ cart: bad, regionId: 'iraq-krg', paymentMethod: 'cash_on_delivery', customer, locale: 'en' })).rejects.toMatchObject({ code: 'size_unavailable' });
  });
});

describe('CheckoutService.quote', () => {
  it('prices the bag and lists what cannot be bought instead of failing', async () => {
    const { service } = checkout();
    const quote = await service.quote(
      { lines: [...cart.lines, { productId: 'gone-forever', colorwayId: 'rose', size: 'M', quantity: 1 }] },
      'turkey',
    );
    expect(quote.currency).toBe('TRY');
    expect(quote.lines).toHaveLength(1);
    expect(quote.lines[0]!.lineTotal).toEqual({ amount: 425000, currency: 'TRY' });
    expect(quote.unavailable).toEqual([{ line: expect.objectContaining({ productId: 'gone-forever' }), reason: 'product_unavailable' }]);
    expect(quote.total.amount).toBe(425000 + 10000);
    expect(quote.paymentMethods).toEqual(['cash_on_delivery', 'whatsapp']);
  });

  it('charges no shipping on an empty bag', async () => {
    const quote = await checkout().service.quote({ lines: [] }, 'iraq-krg');
    expect(quote.total.amount).toBe(0);
  });
});

describe('OrderTrackingService', () => {
  it('finds an order only with its token', async () => {
    const { service, orders } = checkout();
    const { order } = await service.placeOrder({ cart, regionId: 'iraq-krg', paymentMethod: 'cash_on_delivery', customer, locale: 'en' });
    const tracking = new OrderTrackingService(orders);
    expect(await tracking.find(order.number, order.data.trackingToken)).not.toBeNull();
    expect(await tracking.find(order.number, 'not-the-token-at-all-000000')).toBeNull();
    expect(await tracking.find('NX-999999', order.data.trackingToken)).toBeNull();
  });
});

describe('CatalogService', () => {
  it('sorts by price in the shopper currency', async () => {
    const list = await new CatalogService(catalog).listing({ currency: 'IQD', sort: 'price_asc' });
    const prices = list.map((p) => p.priceIn('IQD')!.amount);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });
});
