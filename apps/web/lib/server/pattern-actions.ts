'use server';

import { getTranslations } from 'next-intl/server';
import { DEFAULT_LOCALE, localeCodeSchema } from '@nexs/config';
import { DomainError, PATTERN_PROMPT_MAX, normalizePatternPrompt } from '@nexs/core';
import type { TextMotif } from '@nexs/stitch';
import { clientAddress } from './action-support';
import { patterns, rateLimits } from './shop';

/** 6 designs per 10 minutes from one address, and 150 a day for the whole shop. */
const DESIGN_LIMIT = { limit: 6, windowMs: 10 * 60 * 1000 };
const DAILY_CAP = { limit: 150, windowMs: 24 * 60 * 60 * 1000 };
const MAX_YARNS = 12;

export type DesignPatternInput = { prompt: unknown; yarnIds: unknown; locale: unknown };
export type DesignPatternResult = { ok: true; motif: TextMotif } | { ok: false; message: string };

export async function designPatternAction(input: DesignPatternInput): Promise<DesignPatternResult> {
  const locale = localeCodeSchema.safeParse(input.locale);
  const t = await getTranslations({ locale: locale.success ? locale.data : DEFAULT_LOCALE, namespace: 'aiPattern.errors' });
  const fail = (message: string): DesignPatternResult => ({ ok: false, message });

  if (!patterns.isEnabled) return fail(t('disabled'));
  // Checked before the limits so a request that could never be sent does not use up a slot.
  if (typeof input.prompt !== 'string' || !normalizePatternPrompt(input.prompt)) return fail(t('promptInvalid', { max: PATTERN_PROMPT_MAX }));
  const yarnIds = Array.isArray(input.yarnIds) ? input.yarnIds.filter((id): id is string => typeof id === 'string').slice(0, MAX_YARNS) : [];

  try {
    if (!(await rateLimits.take(`design:${await clientAddress()}`, DESIGN_LIMIT))) return fail(t('rateLimited'));
    if (!(await rateLimits.take('design:all', DAILY_CAP))) return fail(t('dailyCap'));
    const outcome = await patterns.design({ prompt: input.prompt, yarnIds });
    switch (outcome.kind) {
      case 'motif':
        return { ok: true, motif: outcome.motif };
      case 'declined':
        return fail(t('declined'));
      case 'disabled':
        return fail(t('disabled'));
      case 'failed':
        return fail(t('failed'));
    }
  } catch (error) {
    if (error instanceof DomainError && error.code === 'prompt_invalid') return fail(t('promptInvalid', { max: PATTERN_PROMPT_MAX }));
    // Only the error's type: the prompt is the shopper's own words and must not reach the logs.
    console.error('[nexs] designing a pattern failed:', error instanceof Error ? error.name : 'unknown');
    return fail(t('failed'));
  }
}
