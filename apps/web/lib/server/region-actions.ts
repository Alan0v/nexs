'use server';

import { cookies } from 'next/headers';
import { regionIdSchema } from '@nexs/config';
import { REGION_COOKIE } from './shop';

const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * Remembers the shopper's delivery region (and so currency). The id arrives from the browser, so it
 * is validated against the configured regions; anything else is ignored. The caller refreshes the
 * route so every price renders again in the new currency.
 */
export async function setRegionAction(regionId: unknown): Promise<boolean> {
  const parsed = regionIdSchema.safeParse(regionId);
  if (!parsed.success) return false;
  (await cookies()).set(REGION_COOKIE, parsed.data, { maxAge: ONE_YEAR, path: '/', sameSite: 'lax' });
  return true;
}
