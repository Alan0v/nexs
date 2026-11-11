'use server';

import { getTranslations } from 'next-intl/server';
import { DEFAULT_LOCALE, localeCodeSchema, paymentMethodIdSchema, regionIdSchema } from '@nexs/config';
import { Cart, DomainError, type CheckoutQuote, type PaymentInstruction } from '@nexs/core';
import { FIELD_NAMES, fieldOfIssue, invalidFields, toCustomer, type FieldName, type FormValues } from '@/lib/checkout/customer-form';
import { clientAddress, issuesOf } from './action-support';
import { checkout, rateLimits } from './shop';

/** 5 orders per 10 minutes from one address. */
const ORDER_LIMIT = { limit: 5, windowMs: 10 * 60 * 1000 };

export type PlaceOrderInput = {
  /** The bag as the browser holds it. The domain re-prices and re-checks every line. */
  cart: unknown;
  regionId: unknown;
  paymentMethod: unknown;
  locale: unknown;
  values: Partial<Record<FieldName, unknown>>;
  /** Hidden field only bots fill in. */
  website: unknown;
};

export type PlaceOrderResult =
  | { ok: true; number: string; token: string; payment: PaymentInstruction }
  | { ok: false; message: string; fields?: Partial<Record<FieldName, string>>; code?: string };

/** Domain error codes that have a message of their own; anything else gets the generic one. */
const DOMAIN_CODES = [
  'cart_empty',
  'payment_unavailable',
  'phone_invalid',
  'product_unavailable',
  'size_unavailable',
  'colorway_unavailable',
  'price_missing',
] as const;
const domainCode = (code: string) => DOMAIN_CODES.find((known) => known === code);

/** Prices the bag for a region. Returns null when the request is malformed. */
export async function quoteAction(cart: unknown, regionId: unknown): Promise<CheckoutQuote | null> {
  const region = regionIdSchema.safeParse(regionId);
  if (!region.success) return null;
  try {
    return await checkout.quote(cart, region.data);
  } catch (error) {
    if (issuesOf(error)) return null; // a bag that does not parse
    throw error;
  }
}

export async function placeOrderAction(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const locale = localeCodeSchema.safeParse(input.locale);
  const t = await getTranslations({ locale: locale.success ? locale.data : DEFAULT_LOCALE, namespace: 'errors' });
  const fail = (message: string, fields?: Partial<Record<FieldName, string>>, code?: string): PlaceOrderResult => ({
    ok: false,
    message,
    fields,
    code,
  });

  // A real shopper never sees this input. Say nothing useful to a bot that filled it in.
  if (typeof input.website === 'string' && input.website !== '') return fail(t('generic'));

  const region = regionIdSchema.safeParse(input.regionId);
  const method = paymentMethodIdSchema.safeParse(input.paymentMethod);
  if (!locale.success || !region.success || !method.success) return fail(t('generic'));

  let cart: Cart;
  try {
    cart = Cart.fromData(input.cart);
  } catch (error) {
    if (issuesOf(error)) return fail(t('generic'));
    throw error;
  }
  if (cart.isEmpty) return fail(t('cart_empty'), undefined, 'cart_empty');

  const values = Object.fromEntries(
    FIELD_NAMES.map((name) => [name, typeof input.values?.[name] === 'string' ? input.values[name] : '']),
  ) as FormValues;

  const bad = invalidFields(values, region.data);
  if (bad.length) {
    return fail(
      t('summary'),
      Object.fromEntries(bad.map((name) => [name, t(`fields.${name}`)])),
    );
  }

  try {
    if (!(await rateLimits.take(`order:${await clientAddress()}`, ORDER_LIMIT))) return fail(t('rateLimited'));

    const { order, payment } = await checkout.placeOrder({
      cart: cart.toData(),
      regionId: region.data,
      paymentMethod: method.data,
      customer: toCustomer(values),
      locale: locale.data,
    });
    return { ok: true, number: order.number, token: order.data.trackingToken, payment };
  } catch (error) {
    const issues = issuesOf(error);
    if (issues) {
      const fields: Partial<Record<FieldName, string>> = {};
      for (const issue of issues) {
        const field = fieldOfIssue(issue.path);
        if (field) fields[field] = t(`fields.${field}`);
      }
      return Object.keys(fields).length ? fail(t('summary'), fields) : fail(t('generic'));
    }
    if (error instanceof DomainError) {
      const code = domainCode(error.code);
      if (code === 'phone_invalid') return fail(t('summary'), { phone: t('fields.phone') }, code);
      return fail(t(code ?? 'generic'), undefined, code);
    }
    // Only the error's type is logged: messages and stacks can carry what the shopper typed.
    console.error('[nexs] placing an order failed:', error instanceof Error ? error.name : 'unknown');
    return fail(t('generic'));
  }
}
