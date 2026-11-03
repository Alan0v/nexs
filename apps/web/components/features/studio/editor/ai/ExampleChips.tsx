'use client';

import { useTranslations } from 'next-intl';
import { chipClass } from './chip';

const EXAMPLES = ['hearts', 'zigzag', 'bobbles'] as const;

/** A few starting points; choosing one writes it into the description box for the shopper to change. */
export function ExampleChips({ onPick }: { onPick: (text: string) => void }) {
  const t = useTranslations('aiPattern');
  return (
    <div role="group" aria-label={t('examplesLabel')} className="flex flex-wrap items-center gap-2">
      <span className="text-[.85rem] font-bold">{t('examplesLabel')}</span>
      {EXAMPLES.map((id) => (
        <button key={id} type="button" data-testid={`ai-example-${id}`} onClick={() => onPick(t(`examples.${id}`))} className={chipClass}>
          {t(`examples.${id}`)}
        </button>
      ))}
    </div>
  );
}
