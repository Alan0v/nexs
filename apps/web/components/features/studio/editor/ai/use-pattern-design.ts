import { useCallback, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { PATTERN_PROMPT_MAX } from '@nexs/core';
import { designPatternAction } from '@/lib/server/pattern-actions';
import { useStudioStore } from '@/lib/stores/studio-store';
import { newAiMotifId } from '@/lib/studio/ai-motifs';

const PROMPT_MIN = 3;

/** The same tidy-up the server applies, so both agree on what "3 to 300 characters" means. */
export const tidyPrompt = (prompt: string) => prompt.trim().replace(/\s+/g, ' ');

/** One design request at a time: checks the prompt, asks the server, files the result in the studio. */
export function usePatternDesign() {
  const t = useTranslations('aiPattern');
  const locale = useLocale();
  const addAiMotif = useStudioStore((s) => s.addAiMotif);
  const [busy, setBusy] = useState(false);
  const [promptError, setPromptError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const running = useRef(false);

  /** Resolves to the new motif's id, or null when nothing was made (the reason is in `promptError` or `failure`). */
  const design = useCallback(
    async (rawPrompt: string, yarnIds: readonly string[]): Promise<string | null> => {
      if (running.current) return null;
      const prompt = tidyPrompt(rawPrompt);
      setFailure(null);
      if (prompt.length < PROMPT_MIN || prompt.length > PATTERN_PROMPT_MAX) {
        setPromptError(t('errors.promptInvalid', { max: PATTERN_PROMPT_MAX }));
        return null;
      }
      setPromptError(null);

      running.current = true;
      setBusy(true);
      try {
        const result = await designPatternAction({ prompt, yarnIds, locale });
        if (!result.ok) {
          setFailure(result.message);
          return null;
        }
        const id = newAiMotifId();
        addAiMotif({ id, prompt, motif: result.motif, stamped: false });
        return id;
      } catch {
        // The request itself failed (offline, server restarting): there is no server message to show.
        setFailure(t('errors.failed'));
        return null;
      } finally {
        running.current = false;
        setBusy(false);
      }
    },
    [addAiMotif, locale, t],
  );

  return { busy, promptError, failure, clearPromptError: () => setPromptError(null), design };
}
