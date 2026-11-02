import { z } from 'zod';

export const currencyCodeSchema = z.enum(['USD', 'IQD', 'TRY']);
export type CurrencyCode = z.infer<typeof currencyCodeSchema>;

export const currencySchema = z.object({
  code: currencyCodeSchema,
  symbol: z.string().min(1),
  decimals: z.number().int().min(0).max(3),
});
export type CurrencyConfig = z.infer<typeof currencySchema>;

// PLACEHOLDER: confirm currencies and display precision with the shop owner.
export const currencies: readonly CurrencyConfig[] = z.array(currencySchema).parse([
  { code: 'USD', symbol: '$', decimals: 2 },
  { code: 'IQD', symbol: 'IQD', decimals: 0 },
  { code: 'TRY', symbol: '₺', decimals: 2 },
]);

export const DEFAULT_CURRENCY: CurrencyCode = 'USD';

export function getCurrency(code: CurrencyCode): CurrencyConfig {
  const found = currencies.find((c) => c.code === code);
  if (!found) throw new Error(`Unknown currency: ${code}`);
  return found;
}
