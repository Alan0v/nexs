'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { getRegion, regions, type PaymentMethodId, type RegionId } from '@nexs/config';
import { Money, normalizePhone, type CheckoutQuote } from '@nexs/core';
import { Button, ButtonLink } from '@/components/ui/Button';
import { controlClass, Field } from '@/components/ui/Field';
import { useRouter } from '@/i18n/navigation';
import { FIELD_NAMES, PHONE_EXAMPLES, invalidFields, type FieldName, type FormValues } from '@/lib/checkout/customer-form';
import { placeOrderAction } from '@/lib/server/checkout-actions';
import { useSetRegion } from '@/lib/shop/use-set-region';
import { useCartStore } from '@/lib/stores/cart-store';
import { PaymentOptions } from './PaymentOptions';

type Errors = Partial<Record<FieldName, string>>;

const REFRESH_CODES = new Set([
  'product_unavailable',
  'size_unavailable',
  'colorway_unavailable',
  'price_missing',
  'payment_unavailable',
]);

type Props = {
  regionId: RegionId;
  quote: CheckoutQuote | null;
  /** The bag can be ordered as it is: priced, and nothing in it is unavailable. */
  orderable: boolean;
  /** Called once the order exists, before the bag is emptied, so the page does not flash "empty". */
  onPlaced: () => void;
  /** Re-fetches the quote if the server rejects the order due to catalog/region availability. */
  onRefreshQuote?: () => void;
};

const fieldId = (name: string) => `checkout-${name}`;

/** Contact, delivery and payment details. Checked here with the same schema the server uses. */
export function CheckoutForm({ regionId, quote, orderable, onPlaced, onRefreshQuote }: Props) {
  const t = useTranslations('checkout');
  const e = useTranslations('errors');
  const r = useTranslations('regions');
  const o = useTranslations('order');
  const locale = useLocale();
  const router = useRouter();
  const { setRegion, pending: regionPending } = useSetRegion();

  const summary = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [choice, setChoice] = useState<PaymentMethodId | null>(null);
  // The phone as typed, once the shopper leaves the field; the saved form is shown from it.
  const [typedPhone, setTypedPhone] = useState('');
  const [phoneBlurred, setPhoneBlurred] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<{ number: string; token: string } | null>(null);
  const [navStalled, setNavStalled] = useState(false);

  useEffect(() => {
    if (!placedOrder) return;
    const timer = window.setTimeout(() => setNavStalled(true), 4000);
    return () => window.clearTimeout(timer);
  }, [placedOrder]);

  // A region change can remove the method the shopper picked (card or cash may not be offered there).
  const activeQuote = quote?.regionId === regionId ? quote : null;
  const methods = activeQuote?.paymentMethods ?? [];
  const method = choice && methods.includes(choice) ? choice : (methods[0] ?? null);
  const readyToOrder = orderable && !regionPending && activeQuote !== null;
  const normalizedPhone = typedPhone.trim() ? normalizePhone(typedPhone, regionId) : null;
  const dialled = getRegion(regionId).dialCode !== undefined;
  const invalid = FIELD_NAMES.filter((name) => errors[name]);

  const focusField = (name: string) => document.getElementById(fieldId(name))?.focus();

  const fail = (found: Errors, text: string | null) => {
    setErrors(found);
    setMessage(text);
    const first = FIELD_NAMES.find((name) => found[name]);
    if (first) focusField(first);
    else summary.current?.focus();
  };

  // An error goes away as soon as the shopper starts fixing that field.
  const clearError = (name: string) => {
    if (!(name in errors)) return;
    const next = { ...errors };
    delete next[name as FieldName];
    setErrors(next);
    if (Object.keys(next).length === 0) setMessage(null);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || !method || !readyToOrder) return;
    const data = new FormData(event.currentTarget);
    const values = Object.fromEntries(FIELD_NAMES.map((name) => [name, String(data.get(name) ?? '')])) as FormValues;

    const bad = invalidFields(values, regionId);
    if (bad.length) {
      fail(Object.fromEntries(bad.map((name) => [name, e(`fields.${name}`)])), null);
      return;
    }

    setErrors({});
    setMessage(null);
    setSubmitting(true);
    placeOrderAction({
      cart: useCartStore.getState().cart,
      regionId,
      paymentMethod: method,
      locale,
      values,
      website: data.get('website'),
    }).then(
      (result) => {
        if (!result.ok) {
          setSubmitting(false);
          fail(result.fields ?? {}, result.message);
          if (result.code && REFRESH_CODES.has(result.code)) onRefreshQuote?.();
          return;
        }
        onPlaced();
        useCartStore.getState().clear();
        setPlacedOrder({ number: result.number, token: result.token });
        if (result.payment.kind === 'redirect') {
          window.location.assign(result.payment.url);
          return;
        }
        try {
          router.push(`/order/${encodeURIComponent(result.number)}?t=${encodeURIComponent(result.token)}`);
        } catch {
          setNavStalled(true);
        }
      },
      () => {
        setSubmitting(false);
        fail({}, e('generic'));
      },
    );
  };

  const total = activeQuote ? Money.fromData(activeQuote.total).format(locale) : '';

  return (
    <form
      noValidate
      onSubmit={submit}
      onInput={(event) => clearError((event.target as HTMLInputElement).name)}
      className="relative grid content-start gap-8"
      data-testid="checkout-form"
    >
      <div aria-hidden="true" className="absolute size-0 overflow-hidden opacity-0">
        <label>
          {t('honeypot')}
          <input name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div ref={summary} tabIndex={-1} aria-live="assertive" aria-atomic="true" data-testid="form-summary" className="outline-offset-4 empty:sr-only">
        {(invalid.length > 0 || message) && (
          <div className="grid gap-2 rounded-2xl border-[1.5px] border-solid border-rose bg-rose/10 p-4">
            <p className="font-semibold">{invalid.length > 0 ? e('summary') : message}</p>
            {invalid.length > 0 && (
              <ul className="grid list-disc gap-1 ps-5">
                {invalid.map((name) => (
                  <li key={name}>
                    <a
                      href={`#${fieldId(name)}`}
                      onClick={(event) => {
                        event.preventDefault();
                        focusField(name);
                      }}
                      className="underline underline-offset-4"
                    >
                      {errors[name]}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <section aria-labelledby="details-title" className="grid gap-4">
        <h2 id="details-title" className="text-2xl">
          {t('sections.details')}
        </h2>
        <Field id={fieldId('name')} label={t('fields.name')} error={errors.name}>
          {(aria) => <input {...aria} name="name" type="text" autoComplete="name" maxLength={80} className={controlClass} />}
        </Field>
        <Field
          id={fieldId('phone')}
          label={t('fields.phone')}
          error={errors.phone}
          hint={
            <>
              {t.rich(dialled ? 'phone.hintLocal' : 'phone.hintInternational', {
                example: PHONE_EXAMPLES[regionId],
                num: (chunks) => <bdi dir="ltr">{chunks}</bdi>,
              })}
              {normalizedPhone && (
                <span className="block" data-testid="phone-normalized">
                  {t('phone.savedAs')} <bdi dir="ltr">{normalizedPhone}</bdi>
                </span>
              )}
            </>
          }
        >
          {(aria) => (
            <input
              {...aria}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
              placeholder={PHONE_EXAMPLES[regionId]}
              onChange={(event) => {
                if (phoneBlurred || !event.target.value.trim()) setTypedPhone(event.target.value);
              }}
              onBlur={(event) => {
                setPhoneBlurred(true);
                setTypedPhone(event.target.value);
              }}
              className={`${controlClass} rtl:text-end`}
            />
          )}
        </Field>
        <Field id={fieldId('email')} label={t('fields.email')} error={errors.email}>
          {(aria) => (
            <input {...aria} name="email" type="email" inputMode="email" autoComplete="email" dir="ltr" className={`${controlClass} rtl:text-end`} />
          )}
        </Field>
      </section>

      <section aria-labelledby="delivery-title" className="grid gap-4">
        <h2 id="delivery-title" className="text-2xl">
          {t('sections.delivery')}
        </h2>
        <Field id="checkout-region" label={t('fields.region')} hint={t('regionHint')}>
          {(aria) => (
            <select
              {...aria}
              name="region"
              value={regionId}
              disabled={submitting}
              onChange={(event) => setRegion(event.target.value)}
              aria-busy={regionPending}
              className={controlClass}
            >
              {regions.map(({ id, currency }) => (
                <option key={id} value={id}>
                  {r(id)} · {currency}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field id={fieldId('city')} label={t('fields.city')} error={errors.city}>
          {(aria) => <input {...aria} name="city" type="text" autoComplete="address-level2" maxLength={60} className={controlClass} />}
        </Field>
        <Field id={fieldId('address')} label={t('fields.address')} hint={t('addressHint')} error={errors.address}>
          {(aria) => <input {...aria} name="address" type="text" autoComplete="address-line1" maxLength={160} className={controlClass} />}
        </Field>
        <Field id={fieldId('notes')} label={t('fields.notes')} error={errors.notes}>
          {(aria) => <textarea {...aria} name="notes" rows={3} autoComplete="off" maxLength={300} className={controlClass} />}
        </Field>
      </section>

      <section aria-labelledby="payment-title" className="grid gap-4">
        <h2 id="payment-title" className="text-2xl">
          {t('sections.payment')}
        </h2>
        {method ? <PaymentOptions methods={methods} value={method} onChange={setChoice} /> : <p className="text-muted">{t('summary.loading')}</p>}
      </section>

      <div className="grid gap-2.5">
        <Button type="submit" variant="primary" wide disabled={submitting || !method || !readyToOrder} data-testid="place-order">
          {submitting ? t('submitting') : total ? `${t('submit')} · ${total}` : t('submit')}
        </Button>
        {activeQuote && !orderable && activeQuote.unavailable.length > 0 && <p className="text-[.9rem] text-muted">{t('cannotPlace')}</p>}
        {placedOrder && navStalled && (
          <div role="status" className="grid justify-items-start gap-2 rounded-2xl border-[1.5px] border-dashed border-coal/35 p-4">
            <p className="font-semibold">
              {o('title')} · <span className="font-mono" dir="ltr">{placedOrder.number}</span>
            </p>
            <ButtonLink variant="stitch" href={`/order/${encodeURIComponent(placedOrder.number)}?t=${encodeURIComponent(placedOrder.token)}`}>
              {o('number')}: {placedOrder.number}
            </ButtonLink>
          </div>
        )}
      </div>
    </form>
  );
}
