import { PATTERN_PROMPT_MAX, externalPatternPrompt, localize, normalizePatternPrompt, type Yarn } from '@nexs/core';

/** Longest reply the studio keeps or reads; the same cap `readPatternReply` applies. */
export const MAX_EXTERNAL_REPLY = 20_000;
/** The ready-made prompt is a few thousand characters; this only bounds what a tampered draft can store. */
const MAX_EXTERNAL_PROMPT = 12_000;
const MAX_YARN_IDS = 12;

/**
 * Where the shopper is in the external-AI flow. An empty `prompt` means step 1 (describe); once
 * it holds the ready-made prompt, steps 2 (copy) and 3 (paste the reply) are open.
 */
export type ExternalFlow = { description: string; yarnIds: string[]; prompt: string; reply: string };

export const EMPTY_EXTERNAL_FLOW: ExternalFlow = { description: '', yarnIds: [], prompt: '', reply: '' };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '');

/** Reads the flow back from the draft. Local storage is the shopper's to edit, so every field is bounded. */
export function parseExternalFlow(raw: unknown): ExternalFlow {
  if (!isRecord(raw)) return EMPTY_EXTERNAL_FLOW;
  const yarnIds = Array.isArray(raw.yarnIds) ? raw.yarnIds.filter((id): id is string => typeof id === 'string' && /^[\w-]{1,40}$/.test(id)).slice(0, MAX_YARN_IDS) : [];
  const prompt = text(raw.prompt, MAX_EXTERNAL_PROMPT);
  return {
    description: text(raw.description, PATTERN_PROMPT_MAX),
    yarnIds,
    prompt,
    // A reply only makes sense next to the prompt it answers.
    reply: prompt ? text(raw.reply, MAX_EXTERNAL_REPLY) : '',
  };
}

/**
 * The prompt the shopper copies into their AI chat, or null when their description is not 3 to
 * 300 characters. Yarn names go in English because the prompt is for the AI, not for the shopper.
 */
export function buildExternalPrompt(description: string, yarns: readonly Yarn[], preferredYarnIds: readonly string[]): string | null {
  const prompt = normalizePatternPrompt(description);
  if (!prompt) return null;
  return externalPatternPrompt({
    prompt,
    yarns: yarns.map((y) => ({ id: y.id, name: localize(y.name, 'en'), hex: y.hex })),
    preferredYarnIds,
  });
}
