'use client';

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useTranslations } from 'next-intl';
import type { TextMotif } from '@nexs/stitch';
import { PATTERN_PROMPT_MAX, normalizePatternPrompt } from '@nexs/core';
import { useShop } from '@/components/features/shop/ShopProvider';
import { useStudioStore } from '@/lib/stores/studio-store';
import { buildExternalPrompt } from '@/lib/studio/ai-external';
import { aiStampChoice, newAiMotifId, stampableMotif, type StampChoice } from '@/lib/studio/ai-motifs';
import type { TileMode } from '@/lib/studio/motifs';
import { PatternResult } from '../PatternResult';
import { RecentPatterns } from '../RecentPatterns';
import { CopyStep } from './CopyStep';
import { DescribeStep } from './DescribeStep';
import { PasteStep } from './PasteStep';
import { StepItem } from './StepItem';

type FocusTarget = 'describe' | 'copy' | 'result';

type Props = {
  /** The shopper chose "Use as stamp": select this motif and its repeat on the stamp tool. */
  onStamp: (choice: StampChoice, tile: TileMode) => void;
};

/**
 * The AI pattern designer without an API: describe a motif, copy the prompt into any AI chat, paste
 * the reply back. The reply is read and checked here in the browser, then handled like any other
 * generated motif. Where the shopper is in the flow lives in the studio store, so a reload keeps it.
 */
export function ExternalPatternPanel({ onStamp }: Props) {
  const t = useTranslations('aiPattern');
  const { yarns } = useShop();
  const flow = useStudioStore((s) => s.aiExternal);
  const setFlow = useStudioStore((s) => s.setAiExternal);
  const aiMotifs = useStudioStore((s) => s.aiMotifs);
  const addAiMotif = useStudioStore((s) => s.addAiMotif);
  const removeAiMotif = useStudioStore((s) => s.removeAiMotif);
  const markAiStamped = useStudioStore((s) => s.markAiStamped);

  const [shownId, setShownId] = useState<string | null>(null);
  const [promptError, setPromptError] = useState<string | null>(null);
  const [live, setLive] = useState('');
  const [focusRequest, setFocusRequest] = useState<{ target: FocusTarget } | null>(null);

  const promptBox = useRef<HTMLTextAreaElement>(null);
  const copyButton = useRef<HTMLButtonElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);

  const catalogueIds = useMemo(() => yarns.map((y) => y.id), [yarns]);
  const shown = aiMotifs.find((m) => m.id === shownId) ?? null;
  const shownMotif = shown ? stampableMotif(shown, catalogueIds) : null;

  // Focus follows the step the shopper has just reached. It is requested, not automatic, so a reload
  // that restores the flow does not pull focus into the panel.
  useEffect(() => {
    if (!focusRequest) return;
    const targets: Record<FocusTarget, RefObject<HTMLElement | null>> = { describe: promptBox, copy: copyButton, result: resultHeading };
    targets[focusRequest.target].current?.focus();
  }, [focusRequest]);

  const createPrompt = () => {
    const prompt = buildExternalPrompt(flow.description, yarns, flow.yarnIds);
    if (!prompt) {
      setPromptError(t('errors.promptInvalid', { max: PATTERN_PROMPT_MAX }));
      setFocusRequest({ target: 'describe' });
      return;
    }
    setPromptError(null);
    // A reply answers one prompt: keep it only if asking again produced the very same prompt.
    setFlow({ prompt, reply: prompt === flow.prompt ? flow.reply : '' });
    setFocusRequest({ target: 'copy' });
  };

  const readMotif = (motif: TextMotif) => {
    const id = newAiMotifId();
    addAiMotif({ id, prompt: normalizePatternPrompt(flow.description) ?? flow.description, motif, stamped: false });
    // The flow is done: back to step 1, with the description kept for another go.
    setFlow({ prompt: '', reply: '' });
    setShownId(id);
    setLive(t('external.replyRead', { name: motif.name }));
    setFocusRequest({ target: 'result' });
  };

  const startAgain = () => {
    setFlow({ prompt: '', reply: '' });
    setLive('');
    setFocusRequest({ target: 'describe' });
  };

  const useAsStamp = () => {
    if (!shown || !shownMotif) return;
    markAiStamped(shown.id);
    onStamp(aiStampChoice(shown.id), shownMotif.tile);
    setLive(t('stampReady', { name: shown.motif.name }));
  };

  const discard = () => {
    if (!shown) return;
    removeAiMotif(shown.id);
    setShownId(null);
    setLive(t('discarded'));
    setFocusRequest({ target: 'describe' });
  };

  return (
    <section aria-labelledby="ai-title" className="grid gap-4 rounded-3xl border-[1.5px] border-dashed border-coal/35 p-4" data-testid="ai-panel" data-mode="external">
      <div className="grid gap-1">
        <h2 id="ai-title" className="text-xl">
          {t('title')}
        </h2>
        <p className="text-[.9rem] text-muted">{t('external.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="sr-only" data-testid="ai-live">
        {live}
      </p>

      <ol className="m-0 grid list-none gap-6 p-0">
        <StepItem number={1} id="ai-ext-step-describe" title={t('external.steps.describe')}>
          <DescribeStep
            description={flow.description}
            yarnIds={flow.yarnIds}
            error={promptError}
            promptBox={promptBox}
            onDescription={(description) => {
              setFlow({ description });
              if (promptError) setPromptError(null);
            }}
            onYarns={(yarnIds) => setFlow({ yarnIds })}
            onCreate={createPrompt}
          />
        </StepItem>
        {flow.prompt && (
          <>
            <StepItem number={2} id="ai-ext-step-copy" title={t('external.steps.copy')}>
              <CopyStep prompt={flow.prompt} copyButton={copyButton} />
            </StepItem>
            <StepItem number={3} id="ai-ext-step-paste" title={t('external.steps.paste')}>
              <PasteStep reply={flow.reply} yarnIds={catalogueIds} onReply={(reply) => setFlow({ reply })} onRead={readMotif} onStartAgain={startAgain} />
            </StepItem>
          </>
        )}
      </ol>

      {shown && shownMotif && <PatternResult key={shown.id} entry={shown} motif={shownMotif.motif} heading={resultHeading} onUseAsStamp={useAsStamp} onDiscard={discard} />}

      <RecentPatterns entries={aiMotifs} shownId={shown?.id ?? null} onShow={setShownId} />

      <p className="text-[.85rem] text-muted" data-testid="ai-disclosure">
        {t('external.disclosure')}
      </p>
    </section>
  );
}
