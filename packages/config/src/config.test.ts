import { describe, expect, it } from 'vitest';
import {
  brand,
  currencies,
  featureFlags,
  getLocale,
  getPaymentMethodsForRegion,
  isRtl,
  localeCodes,
  locales,
  paymentMethods,
  regions,
  resolveIntlLocale,
} from './index';

describe('@nexs/config', () => {
  it('defines the five locales with correct direction', () => {
    expect(localeCodes).toEqual(['en', 'tr', 'ar', 'ckb', 'kmr']);
    expect(locales).toHaveLength(5);
    expect(isRtl('ar')).toBe(true);
    expect(isRtl('ckb')).toBe(true);
    expect(isRtl('en')).toBe(false);
    expect(isRtl('kmr')).toBe(false);
    expect(getLocale('ckb').script).toBe('arabic');
  });

  it('uses fixed Intl tags so server and browser format alike', () => {
    expect(resolveIntlLocale('ckb')).toBe('ar-IQ');
    expect(resolveIntlLocale('kmr')).toBe('tr');
    for (const { code } of locales) {
      expect(Intl.NumberFormat.supportedLocalesOf(resolveIntlLocale(code))).toHaveLength(1);
    }
  });

  it('has consistent cross-references', () => {
    const currencyCodes = currencies.map((c) => c.code);
    for (const r of regions) expect(currencyCodes).toContain(r.currency);
    expect(paymentMethods.map((m) => m.id)).toEqual(['cash_on_delivery', 'card', 'whatsapp']);
    expect(getPaymentMethodsForRegion('international').map((m) => m.id)).toEqual(['whatsapp']);
  });

  it('exposes flags and brand', () => {
    expect(featureFlags).toEqual({ aiPatternDesigner: false, accounts: false });
    expect(brand.name).toBe('Nexş');
    expect(brand.url).toBe('https://nexs.studio');
    expect(brand.location).toBe('Batman, Türkiye');
    expect(brand.contact.email).toBe('dev@nexs.studio');
  });
});
