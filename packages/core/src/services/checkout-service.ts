import { getRegion, type LocaleCode, type PaymentMethodId, type RegionId } from '@nexs/config';
import { Cart, DomainError, Order, customerSchema, type Customer, type OrderLine } from '../domain';
import type { CatalogRepository, Clock, IdGenerator, Notifier, OrderRepository, PaymentInstruction, ShippingCalculator } from '../ports';
import type { PaymentRegistry } from './payment-registry';

export type PlaceOrderInput = {
  cart: unknown;
  regionId: RegionId;
  paymentMethod: PaymentMethodId;
  customer: Customer;
  locale: LocaleCode;
};

export class CheckoutService {
  constructor(
    private readonly deps: {
      catalog: CatalogRepository;
      orders: OrderRepository;
      shipping: ShippingCalculator;
      payments: PaymentRegistry;
      notifier: Notifier;
      clock: Clock;
      ids: IdGenerator;
    },
  ) {}

  /**
   * Turns a cart into an order. Everything the client sends is re-checked here: products must be
   * on sale, size and colourway must exist, and prices come from the catalogue in the region's currency.
   */
  async placeOrder(input: PlaceOrderInput): Promise<{ order: Order; payment: PaymentInstruction }> {
    const { catalog, orders, shipping, payments, notifier, clock, ids } = this.deps;
    const cart = Cart.fromData(input.cart);
    if (cart.isEmpty) throw new DomainError('cart_empty', 'The cart is empty');

    const { currency } = getRegion(input.regionId);
    const provider = payments.get(input.paymentMethod, input.regionId);
    const customer = customerSchema.parse(input.customer);

    const products = new Map((await catalog.getProductsByIds(cart.lines.map((l) => l.productId))).map((p) => [p.id, p]));
    const lines: OrderLine[] = cart.lines.map((line) => {
      const product = products.get(line.productId);
      if (!product?.isPurchasable) throw new DomainError('product_unavailable', `${line.productId} is not for sale`);
      if (!product.hasSize(line.size)) throw new DomainError('size_unavailable', `${line.productId} has no size ${line.size}`);
      if (!product.hasColorway(line.colorwayId)) throw new DomainError('colorway_unavailable', `${line.productId} has no colourway ${line.colorwayId}`);
      const price = product.priceIn(currency);
      if (!price) throw new DomainError('price_missing', `${line.productId} is not sold in ${currency}`);
      return { productId: product.id, name: product.data.name, colorwayId: line.colorwayId, size: line.size, quantity: line.quantity, unitPrice: price.toJSON() };
    });

    const order = Order.place(
      {
        id: ids.next(),
        number: await orders.nextNumber(),
        locale: input.locale,
        regionId: input.regionId,
        currency,
        paymentMethod: input.paymentMethod,
        customer,
        lines,
        shipping: shipping.quote(input.regionId, cart).toJSON(),
      },
      clock.now(),
    );

    await orders.save(order);
    await notifier.orderPlaced(order);
    return { order, payment: await provider.begin(order) };
  }
}
