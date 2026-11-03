'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { useShop } from '@/components/features/shop/ShopProvider';
import { stampableMotif, type AiMotif } from '@/lib/studio/ai-motifs';
import { chipClass } from './chip';
import { MotifPreview } from './MotifPreview';

const THUMB = { width: 40, height: 28 };

type Props = { entries: readonly AiMotif[]; shownId: string | null; onShow: (id: string) => void };

/** The last few designs, so an earlier one can be brought back (they also survive a reload). */
export function RecentPatterns({ entries, shownId, onShow }: Props) {
  const t = useTranslations('aiPattern');
  const { yarns } = useShop();
  const yarnIds = useMemo(() => yarns.map((y) => y.id), [yarns]);

  if (!entries.length) return null;
  return (
    <div role="group" aria-label={t('recent')} className="grid gap-2" data-testid="ai-recent">
      <p className="text-[.85rem] font-bold">{t('recent')}</p>
      <ul className="flex flex-wrap gap-2">
        {entries.map((entry) => {
          const found = stampableMotif(entry, yarnIds);
          if (!found) return null;
          return (
            <li key={entry.id}>
              <button type="button" aria-pressed={entry.id === shownId} data-testid="ai-recent-item" onClick={() => onShow(entry.id)} className={chipClass}>
                <MotifPreview motif={found.motif} box={THUMB} />
                {entry.motif.name}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
