'use client';

import { useTranslations } from 'next-intl';
import type { PaymentMethodId } from '@nexs/config';

type Props = {
  methods: PaymentMethodId[];
  value: PaymentMethodId;
  onChange: (method: PaymentMethodId) => void;
};

/** The payment methods the region offers, each with one line saying what happens next. */
export function PaymentOptions({ methods, value, onChange }: Props) {
  const t = useTranslations('checkout.payment');

  return (
    <fieldset className="grid gap-2.5 border-0 p-0">
      <legend className="mb-1 text-[.9rem] font-semibold">{t('legend')}</legend>
      {methods.map((method) => (
        <label
          key={method}
          className="flex cursor-pointer items-start gap-3 rounded-2xl border-[1.5px] border-dashed border-coal/35 p-4 hover:border-solid has-[:checked]:border-solid has-[:checked]:border-coal has-[:checked]:bg-sunk"
        >
          <input
            type="radio"
            name="paymentMethod"
            value={method}
            checked={method === value}
            onChange={() => onChange(method)}
            aria-labelledby={`pay-${method}-label`}
            aria-describedby={`pay-${method}-hint`}
            className="mt-1 size-4 flex-none accent-coal"
          />
          <span className="grid gap-0.5">
            <span id={`pay-${method}-label`} className="font-semibold">
              {t(`${method}.label`)}
            </span>
            <span id={`pay-${method}-hint`} className="text-[.9rem] text-muted">
              {t(`${method}.hint`)}
            </span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
