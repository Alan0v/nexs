'use client';

import type { Ref } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { LocaleCode } from '@nexs/config';
import type { Motif } from '@nexs/stitch';
import { Button } from '@/components/ui/Button';
import { formatCount } from '@/lib/format';
import type { AiMotif } from '@/lib/studio/ai-motifs';
import { MotifPreview } from './MotifPreview';

type Props = {
  entry: AiMotif;
  motif: Motif;
  heading: Ref<HTMLHeadingElement>;
  onUseAsStamp: () => void;
  /** Left out when there is nothing to re-run (the external flow has its own way to start again). */
  onTryAgain?: () => void;
  onDiscard: () => void;
};

/** A generated motif: its preview, name and suggested repeat, and what the shopper can do with it. */
export function PatternResult({ entry, motif, heading, onUseAsStamp, onTryAgain, onDiscard }: Props) {
  const t = useTranslations('aiPattern');
  const tiles = useTranslations('editor.stamp.tiles');
  const locale = useLocale() as LocaleCode;
  const cols = formatCount(motif.cols, locale);
  const rows = formatCount(motif.rows, locale);

  return (
    <div className="grid gap-3" data-testid="ai-result">
      <div className="grid gap-1">
        <h3 ref={heading} tabIndex={-1} className="text-lg outline-offset-4" data-testid="ai-result-name">
          {entry.motif.name}
        </h3>
        <p className="text-[.85rem] text-muted">
          {t('size', { cols, rows })} · {t('suggestedRepeat', { mode: tiles(entry.motif.tile) })}
        </p>
      </div>
      <div dir="ltr" className="overflow-x-auto rounded-xl bg-sunk p-3">
        <MotifPreview motif={motif} label={t('previewLabel', { name: entry.motif.name, cols, rows })} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={onUseAsStamp} data-testid="ai-use-stamp" className="px-5 py-2.5">
          {t('useAsStamp')}
        </Button>
        {onTryAgain && (
          <Button variant="stitch" onClick={onTryAgain} data-testid="ai-try-again" className="px-5 py-2.5">
            {t('tryAgain')}
          </Button>
        )}
        <Button variant="stitch" onClick={onDiscard} data-testid="ai-discard" className="px-5 py-2.5">
          {t('discard')}
        </Button>
      </div>
    </div>
  );
}
