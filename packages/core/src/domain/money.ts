import { z } from 'zod';
import { currencyCodeSchema, getCurrency, resolveIntlLocale, type CurrencyCode, type LocaleCode } from '@nexs/config';
import { DomainError } from './errors';

export const moneySchema = z.object({
  /** Integer amount in minor units (fils do not exist in practice, so IQD has 0 decimals). */
  amount: z.number().int(),
  currency: currencyCodeSchema,
});
export type MoneyData = z.infer<typeof moneySchema>;

/** An amount of one currency. Immutable; arithmetic across currencies is an error. */
export class Money {
  private constructor(
    readonly amount: number,
    readonly currency: CurrencyCode,
  ) {}

  static of(amount: number, currency: CurrencyCode): Money {
    if (!Number.isInteger(amount)) throw new DomainError('money_not_integer', `Money must be whole minor units, got ${amount}`);
    return new Money(amount, currency);
  }

  static zero(currency: CurrencyCode): Money {
    return new Money(0, currency);
  }

  /** From a human amount, e.g. 125.5 USD -> 12550 cents. */
  static fromMajor(major: number, currency: CurrencyCode): Money {
    return new Money(Math.round(major * 10 ** getCurrency(currency).decimals), currency);
  }

  static fromData(data: MoneyData): Money {
    const { amount, currency } = moneySchema.parse(data);
    return new Money(amount, currency);
  }

  add(other: Money): Money {
    this.assertSameCurrency(other);
    return new Money(this.amount + other.amount, this.currency);
  }

  multiply(factor: number): Money {
    if (!Number.isInteger(factor)) throw new DomainError('money_bad_factor', `Quantity must be whole, got ${factor}`);
    return new Money(this.amount * factor, this.currency);
  }

  equals(other: Money): boolean {
    return this.currency === other.currency && this.amount === other.amount;
  }

  toMajor(): number {
    return this.amount / 10 ** getCurrency(this.currency).decimals;
  }

  /** Localised price with Latin digits, which shops in the region use for prices. */
  format(locale: LocaleCode): string {
    const { decimals } = getCurrency(this.currency);
    return new Intl.NumberFormat(resolveIntlLocale(locale), {
      style: 'currency',
      currency: this.currency,
      currencyDisplay: 'code',
      numberingSystem: 'latn',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(this.toMajor());
  }

  toJSON(): MoneyData {
    return { amount: this.amount, currency: this.currency };
  }

  private assertSameCurrency(other: Money) {
    if (other.currency !== this.currency) {
      throw new DomainError('currency_mismatch', `Cannot combine ${this.currency} with ${other.currency}`);
    }
  }
}
