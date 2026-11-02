import { z } from 'zod';
import { currencyCodeSchema } from './currencies';

export const regionIdSchema = z.enum(['iraq-krg', 'turkey', 'international']);
export type RegionId = z.infer<typeof regionIdSchema>;

export const regionSchema = z.object({
  id: regionIdSchema,
  name: z.string().min(1),
  currency: currencyCodeSchema,
  /** Flat shipping rate in major units of `currency`. */
  flatRate: z.number().nonnegative(),
  /** Country calling code for local numbers typed without one (e.g. 0750… in Iraq). */
  dialCode: z.string().regex(/^[1-9]\d{0,3}$/).optional(),
});
export type RegionConfig = z.infer<typeof regionSchema>;

/**
 * PLACEHOLDER shipping zones. All rates are made-up flat amounts in major units
 * of the zone's currency (e.g. 25 = 25 USD). Real rates come from the shop owner
 * / admin later.
 */
export const regions: readonly RegionConfig[] = z.array(regionSchema).parse([
  { id: 'iraq-krg', name: 'Iraq (Kurdistan Region)', currency: 'IQD', flatRate: 5000, dialCode: '964' },
  { id: 'turkey', name: 'Türkiye', currency: 'TRY', flatRate: 100, dialCode: '90' },
  { id: 'international', name: 'International', currency: 'USD', flatRate: 25 },
]);

export function getRegion(id: RegionId): RegionConfig {
  const found = regions.find((r) => r.id === id);
  if (!found) throw new Error(`Unknown region: ${id}`);
  return found;
}
