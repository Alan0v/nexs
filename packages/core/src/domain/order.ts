import { z } from 'zod';
import { currencyCodeSchema, localeCodeSchema, paymentMethodIdSchema, regionIdSchema } from '@nexs/config';
import { sizeSchema } from './catalog';
import { DomainError } from './errors';
import { localizedTextSchema } from './localized';
import { Money, moneySchema } from './money';

export const orderStatusSchema = z.enum(['pending', 'confirmed', 'in_production', 'shipped', 'delivered', 'cancelled']);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

/** Allowed status changes. Handmade pieces go into production after the shop confirms the order. */
const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['in_production', 'cancelled'],
  in_production: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

export const customerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  /** E.164, e.g. +9647501234567. Phone is required: delivery and WhatsApp both need it. */
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/),
  email: z.email().optional(),
  address: z.object({
    city: z.string().trim().min(2).max(60),
    line1: z.string().trim().min(3).max(160),
    notes: z.string().trim().max(300).optional(),
  }),
});
export type Customer = z.infer<typeof customerSchema>;

export const orderLineSchema = z.object({
  productId: z.string().min(1),
  /** Snapshot so the order still reads correctly if the product changes later. */
  name: localizedTextSchema,
  colorwayId: z.string().min(1),
  size: sizeSchema,
  quantity: z.number().int().min(1),
  unitPrice: moneySchema,
});
export type OrderLine = z.infer<typeof orderLineSchema>;

export const orderDataSchema = z.object({
  id: z.string().min(1),
  number: z.string().regex(/^NX-\d{6}$/),
  /** Secret in the shopper's tracking link. Order numbers are sequential, so the number alone must never be enough. */
  trackingToken: z.string().min(20),
  status: orderStatusSchema,
  locale: localeCodeSchema,
  regionId: regionIdSchema,
  currency: currencyCodeSchema,
  paymentMethod: paymentMethodIdSchema,
  customer: customerSchema,
  lines: z.array(orderLineSchema).min(1),
  subtotal: moneySchema,
  shipping: moneySchema,
  total: moneySchema,
  history: z.array(z.object({ status: orderStatusSchema, at: z.iso.datetime() })).min(1),
});
export type OrderData = z.infer<typeof orderDataSchema>;

export class Order {
  private constructor(readonly data: OrderData) {}

  static fromData(data: unknown): Order {
    return new Order(orderDataSchema.parse(data));
  }

  /** A new order. Totals are computed here, from the lines, never taken from the caller. */
  static place(input: Omit<OrderData, 'status' | 'subtotal' | 'total' | 'history'>, at: Date): Order {
    const subtotal = input.lines.reduce(
      (sum, l) => sum.add(Money.fromData(l.unitPrice).multiply(l.quantity)),
      Money.zero(input.currency),
    );
    const total = subtotal.add(Money.fromData(input.shipping));
    return Order.fromData({
      ...input,
      status: 'pending',
      subtotal: subtotal.toJSON(),
      total: total.toJSON(),
      history: [{ status: 'pending', at: at.toISOString() }],
    });
  }

  get number() {
    return this.data.number;
  }
  get status() {
    return this.data.status;
  }
  get total(): Money {
    return Money.fromData(this.data.total);
  }

  /** Compares in constant time so the token cannot be guessed character by character. */
  isTrackedBy(token: string): boolean {
    const expected = this.data.trackingToken;
    if (token.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ token.charCodeAt(i);
    return diff === 0;
  }

  canMoveTo(next: OrderStatus): boolean {
    return TRANSITIONS[this.data.status].includes(next);
  }

  moveTo(next: OrderStatus, at: Date): Order {
    if (!this.canMoveTo(next)) {
      throw new DomainError('bad_status_change', `Order ${this.number} cannot go from ${this.status} to ${next}`);
    }
    return new Order({ ...this.data, status: next, history: [...this.data.history, { status: next, at: at.toISOString() }] });
  }
}
