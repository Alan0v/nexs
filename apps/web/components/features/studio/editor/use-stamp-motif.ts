import { useMemo } from 'react';
import type { Motif, Patch } from '@nexs/stitch';
import { aiIdOf, stampableMotif, type AiMotif, type StampChoice } from '@/lib/studio/ai-motifs';
import { buildMotif } from '@/lib/studio/motifs';

/**
 * The motif the stamp tool places. A generated motif that was discarded (or no longer fits the
 * catalogue) falls back to stripes, and `choice` says what is really selected so the chips agree.
 */
export function useStampMotif(wanted: StampChoice, patch: Patch, aiMotifs: readonly AiMotif[], yarnIds: readonly string[]): { choice: StampChoice; motif: Motif } {
  return useMemo(() => {
    const id = aiIdOf(wanted);
    if (id) {
      const entry = aiMotifs.find((m) => m.id === id && m.stamped);
      const found = entry && stampableMotif(entry, yarnIds);
      if (found) return { choice: wanted, motif: found.motif };
      return { choice: 'stripes', motif: buildMotif('stripes', patch) };
    }
    return { choice: wanted, motif: buildMotif(wanted as Exclude<StampChoice, `ai:${string}`>, patch) };
  }, [wanted, patch, aiMotifs, yarnIds]);
}
