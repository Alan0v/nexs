import { motifFromText, textMotifSchema, type Motif, type TextMotif } from '@nexs/stitch';
import type { MotifId } from './motifs';

/** How many generated motifs the studio remembers (and keeps in the draft). */
export const MAX_AI_MOTIFS = 5;

/** A motif the designer made. `stamped` means the shopper added it to the stamp tool's list. */
export type AiMotif = { id: string; prompt: string; motif: TextMotif; stamped: boolean };

/** What the stamp tool places: one of the built-in patterns, or a generated motif by id. */
export type StampChoice = MotifId | `ai:${string}`;

export const aiStampChoice = (id: string): StampChoice => `ai:${id}`;

/** The id of the generated motif a stamp choice names, or null for a built-in pattern. */
export function aiIdOf(choice: StampChoice): string | null {
  return choice.startsWith('ai:') ? choice.slice(3) : null;
}

export function newAiMotifId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** A generated motif as a stampable one, or null if it no longer fits the catalogue's yarns. */
export function stampableMotif(entry: AiMotif, yarnIds: readonly string[]): { motif: Motif; tile: TextMotif['tile']; name: string } | null {
  try {
    return motifFromText(entry.motif, yarnIds);
  } catch {
    return null;
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Reads saved motifs back from the draft. Local storage is the shopper's to edit, so each one is re-checked. */
export function parseAiMotifs(raw: unknown): AiMotif[] {
  if (!Array.isArray(raw)) return [];
  const found: AiMotif[] = [];
  for (const item of raw.filter(isRecord)) {
    const motif = textMotifSchema.safeParse(item.motif);
    if (!motif.success || typeof item.id !== 'string' || !/^[\w-]{1,64}$/.test(item.id)) continue;
    found.push({
      id: item.id,
      prompt: typeof item.prompt === 'string' ? item.prompt.slice(0, 300) : '',
      motif: motif.data,
      stamped: item.stamped === true,
    });
  }
  return found.slice(0, MAX_AI_MOTIFS);
}
