import { getRegion, type CurrencyCode, type LocaleCode, type PaymentMethodId, type RegionId } from '@nexs/config';
import {
  Cart,
  DomainError,
  Money,
  Order,
  customerSchema,
  normalizePhone,
  type CartLine,
  type Customer,
  type MoneyData,
  type OrderLine,
  type Product,
} from '../domain';
import type { CatalogRepository, Clock, IdGenerator, Notifier, OrderRepository, PaymentInstruction, ShippingCalculator } from '../ports';
import type { PaymentRegistry } from './payment-registry';

export type UnavailableReason = 'product_unavailable' | 'size_unavailable' | 'colorway_unavailable' | 'price_missing';

/** What checkout shows before the order is placed. Plain data, safe to send to the browser. */
export type CheckoutQuote = {
  regionId: RegionId;
  currency: CurrencyCode;
  lines: (OrderLine & { lineTotal: MoneyData })[];
  /** Lines in the shopper's bag that cannot be bought (removed product, size, colourway, region). */
  unavailable: { line: CartLine; reason: UnavailableReason }[];
  subtotal: MoneyData;
  shipping: MoneyData;
  total: MoneyData;
  paymentMethods: PaymentMethodId[];
};

export type PlaceOrderInput = {
  cart: unknown;
  regionId: RegionId;
  paymentMethod: PaymentMethodId;
  /** The phone may be typed locally (0750…); it is normalised for the region. */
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

  /** Prices the bag for a region from the catalogue. Never trusts prices from the client. */
  async quote(cartData: unknown, regionId: RegionId): Promise<CheckoutQuote> {
    const cart = Cart.fromData(cartData);
    const { currency } = getRegion(regionId);
    const { lines, unavailable } = await this.priceLines(cart, currency);
    const subtotal = lines.reduce((sum, l) => sum.add(Money.fromData(l.unitPrice).multiply(l.quantity)), Money.zero(currency));
    const shipping = lines.length ? this.deps.shipping.quote(regionId, cart) : Money.zero(currency);
    return {
      regionId,
      currency,
      lines: lines.map((l) => ({ ...l, lineTotal: Money.fromData(l.unitPrice).multiply(l.quantity).toJSON() })),
      unavailable,
      subtotal: subtotal.toJSON(),
      shipping: shipping.toJSON(),
      total: subtotal.add(shipping).toJSON(),
      paymentMethods: this.deps.payments.availableFor(regionId),
    };
  }

  /**
   * Turns a cart into an order. Everything the client sends is re-checked here: products must be
   * on sale, size and colourway must exist, and prices come from the catalogue in the region's currency.
   */
  async placeOrder(input: PlaceOrderInput): Promise<{ order: Order; payment: PaymentInstruction }> {
    const { orders, shipping, payments, notifier, clock, ids } = this.deps;
    const cart = Cart.fromData(input.cart);
    if (cart.isEmpty) throw new DomainError('cart_empty', 'The cart is empty');

    const { currency } = getRegion(input.regionId);
    const provider = payments.get(input.paymentMethod, input.regionId);
    const phone = normalizePhone(input.customer.phone, input.regionId);
    const parsed = customerSchema.safeParse({ ...input.customer, phone: phone ?? '' });
    if (!parsed.success) {
      if (!phone && parsed.error.issues.every((issue) => issue.path[0] === 'phone')) {
        throw new DomainError('phone_invalid', 'The phone number is not valid for this region');
      }
      throw parsed.error;
    }
    const customer = parsed.data;

    const { lines, unavailable } = await this.priceLines(cart, currency);
    const problem = unavailable[0];
    if (problem) throw new DomainError(problem.reason, `${problem.line.productId} cannot be ordered (${problem.reason})`);

    const order = Order.place(
      {
        id: ids.next(),
        number: await orders.nextNumber(),
        trackingToken: ids.next(),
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

  private async priceLines(cart: Cart, currency: CurrencyCode) {
    const products = new Map((await this.deps.catalog.getProductsByIds(cart.lines.map((l) => l.productId))).map((p) => [p.id, p]));
    const lines: OrderLine[] = [];
    const unavailable: CheckoutQuote['unavailable'] = [];
    for (const line of cart.lines) {
      const product = products.get(line.productId);
      const price = product?.priceIn(currency);
      const reason = unavailableReason(product, line, currency);
      if (reason || !product || !price) {
        unavailable.push({ line, reason: reason ?? 'product_unavailable' });
        continue;
      }
      lines.push({ productId: product.id, name: product.data.name, colorwayId: line.colorwayId, size: line.size, quantity: line.quantity, unitPrice: price.toJSON() });
    }
    return { lines, unavailable };
  }
}

function unavailableReason(product: Product | undefined, line: CartLine, currency: CurrencyCode): UnavailableReason | null {
  if (!product?.isPurchasable) return 'product_unavailable';
  if (!product.hasSize(line.size)) return 'size_unavailable';
  if (!product.hasColorway(line.colorwayId)) return 'colorway_unavailable';
  if (!product.priceIn(currency)) return 'price_missing';
  return null;
}

/** Order lookup for the shopper's tracking link. Unknown number and wrong token look the same. */
export class OrderTrackingService {
  constructor(private readonly orders: OrderRepository) {}

  async find(number: string, token: string): Promise<Order | null> {
    const order = await this.orders.findByNumber(number);
    return order?.isTrackedBy(token) ? order : null;
  }
}
