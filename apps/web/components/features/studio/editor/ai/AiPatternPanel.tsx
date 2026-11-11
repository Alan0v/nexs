'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useShop } from '@/components/features/shop/ShopProvider';
import { Button } from '@/components/ui/Button';
import { useStudioStore } from '@/lib/stores/studio-store';
import { aiStampChoice, stampableMotif, type StampChoice } from '@/lib/studio/ai-motifs';
import type { TileMode } from '@/lib/studio/motifs';
import { ExampleChips } from './ExampleChips';
import { GeneratingKnot } from './GeneratingKnot';
import { PatternResult } from './PatternResult';
import { PromptField } from './PromptField';
import { RecentPatterns } from './RecentPatterns';
import { usePatternDesign } from './use-pattern-design';
import { YarnChoice } from './YarnChoice';

const PROMPT_ID = 'ai-prompt';

type Props = {
  /** Whether the Claude API (or test fake) is ready to generate new patterns. */
  available?: boolean;
  /** The shopper chose "Use as stamp": select this motif and its repeat on the stamp tool. */
  onStamp: (choice: StampChoice, tile: TileMode) => void;
};

/**
 * The AI pattern designer in the editor's side panel: describe a motif, wait for the design, then
 * stamp it onto the garment. Everything here is private to the shopper until they send the request.
 */
export function AiPatternPanel({ available = true, onStamp }: Props) {
  const t = useTranslations('aiPattern');
  const { yarns } = useShop();
  const aiMotifs = useStudioStore((s) => s.aiMotifs);
  const removeAiMotif = useStudioStore((s) => s.removeAiMotif);
  const markAiStamped = useStudioStore((s) => s.markAiStamped);
  const { busy, promptError, failure, clearPromptError, design } = usePatternDesign();

  const [prompt, setPrompt] = useState('');
  const [yarnIds, setYarnIds] = useState<string[]>([]);
  const [shownId, setShownId] = useState<string | null>(null);
  const [live, setLive] = useState('');

  const promptBox = useRef<HTMLTextAreaElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const failureNote = useRef<HTMLParagraphElement>(null);
  /** The design just made, until focus has moved to it. */
  const focusPending = useRef<string | null>(null);

  const catalogueIds = useMemo(() => yarns.map((y) => y.id), [yarns]);
  const shown = aiMotifs.find((m) => m.id === shownId) ?? null;
  const shownMotif = shown ? stampableMotif(shown, catalogueIds) : null;

  // The controls were disabled while the design was made, so put focus where the outcome is.
  useEffect(() => {
    if (!busy && shownId && focusPending.current === shownId && resultHeading.current) {
      resultHeading.current.focus();
      focusPending.current = null;
    }
  }, [busy, shownId, aiMotifs]);
  useEffect(() => {
    if (failure) failureNote.current?.focus();
  }, [failure]);
  useEffect(() => {
    if (promptError) promptBox.current?.focus();
  }, [promptError]);

  const run = async (text: string) => {
    if (!available) return;
    setLive(t('generating'));
    const id = await design(text, yarnIds);
    setLive('');
    if (id) {
      focusPending.current = id;
      setShownId(id);
    }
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
    promptBox.current?.focus();
  };

  return (
    <section
      aria-labelledby="ai-title"
      aria-busy={busy}
      className="grid gap-4 rounded-3xl border-[1.5px] border-dashed border-coal/35 p-4"
      data-testid="ai-panel"
      data-mode={available ? 'api' : 'unavailable'}
    >
      <div className="grid gap-1">
        <h2 id="ai-title" className="text-xl">
          {t('title')}
        </h2>
        <p className="text-[.9rem] text-muted">{t('intro')}</p>
      </div>
      {!available && (
        <div role="status" data-testid="ai-warning" className="grid gap-2 rounded-2xl border-[1.5px] border-solid border-gold bg-gold/10 p-4">
          <p className="font-semibold">{t('warning.title')}</p>
          <p className="text-[.9rem] text-muted">{t('warning.body')}</p>
        </div>
      )}
      <p role="status" aria-live="polite" className="sr-only" data-testid="ai-live">
        {live}
      </p>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void run(prompt);
        }}
        noValidate
      >
        <fieldset disabled={busy || !available} className="m-0 grid min-w-0 gap-4 border-0 p-0">
          <legend className="sr-only">{t('title')}</legend>
          <PromptField
            id={PROMPT_ID}
            ref={promptBox}
            value={prompt}
            error={promptError}
            onChange={(value) => {
              setPrompt(value);
              if (promptError) clearPromptError();
            }}
          />
          <ExampleChips
            onPick={(text) => {
              setPrompt(text);
              clearPromptError();
              promptBox.current?.focus();
            }}
          />
          <YarnChoice selected={yarnIds} onChange={setYarnIds} />
          <Button type="submit" data-testid="ai-generate" className="justify-self-start disabled:pointer-events-none disabled:opacity-60">
            {t('generate')}
          </Button>
        </fieldset>
      </form>

      {busy && (
        <div className="flex items-center gap-4" data-testid="ai-loading">
          <GeneratingKnot />
          <p className="text-[.95rem] font-semibold">{t('generating')}</p>
        </div>
      )}

      {failure && !busy && (
        <p ref={failureNote} tabIndex={-1} className="flex items-start gap-2 text-[.9rem] font-medium outline-offset-4" data-testid="ai-error">
          <span aria-hidden="true" className="mt-[.45em] size-2 flex-none rounded-full bg-rose" />
          {failure}
        </p>
      )}

      {shown && shownMotif && !busy && (
        <PatternResult
          key={shown.id}
          entry={shown}
          motif={shownMotif.motif}
          heading={resultHeading}
          onUseAsStamp={useAsStamp}
          onTryAgain={
            available
              ? () => {
                  setPrompt(shown.prompt);
                  void run(shown.prompt);
                }
              : undefined
          }
          onDiscard={discard}
        />
      )}

      <RecentPatterns entries={aiMotifs} shownId={shown?.id ?? null} onShow={setShownId} />

      <p className="text-[.85rem] text-muted" data-testid="ai-disclosure">
        {t('disclosure')}
      </p>
    </section>
  );
}
