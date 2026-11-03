'use client';

import { useTranslations } from 'next-intl';
import { aiStampChoice, type AiMotif, type StampChoice } from '@/lib/studio/ai-motifs';
import { MOTIF_IDS, TILE_MODES, type TileMode } from '@/lib/studio/motifs';

const chip =
  'rounded-full border-[1.5px] border-dashed border-coal/35 bg-transparent px-3 py-1.5 text-[.85rem] font-semibold hover:border-solid hover:border-coal/60 aria-pressed:border-solid aria-pressed:border-coal aria-pressed:bg-coal aria-pressed:text-snow';

type Props = {
  motif: StampChoice;
  tile: TileMode;
  /** Motifs the AI designer made that the shopper added to the stamp list. */
  generated: readonly AiMotif[];
  onMotif: (choice: StampChoice) => void;
  onTile: (mode: TileMode) => void;
};

/** Which pattern the stamp tool places, and whether it repeats once, along the row or over the panel. */
export function StampOptions({ motif, tile, generated, onMotif, onTile }: Props) {
  const t = useTranslations('editor.stamp');
  return (
    <div className="grid gap-3 rounded-3xl border-[1.5px] border-dashed border-coal/35 p-4" data-testid="stamp-options">
      <div role="group" aria-label={t('legend')} className="flex flex-wrap items-center gap-2">
        <span className="text-[.85rem] font-bold">{t('legend')}</span>
        {MOTIF_IDS.map((id) => (
          <button key={id} type="button" aria-pressed={id === motif} data-testid={`motif-${id}`} onClick={() => onMotif(id)} className={chip}>
            {t(`motifs.${id}`)}
          </button>
        ))}
        {generated.map((entry) => (
          <button
            key={entry.id}
            type="button"
            aria-pressed={aiStampChoice(entry.id) === motif}
            data-testid={`motif-ai-${entry.id}`}
            onClick={() => onMotif(aiStampChoice(entry.id))}
            className={chip}
          >
            {entry.motif.name}
          </button>
        ))}
      </div>
      <div role="group" aria-label={t('repeat')} className="flex flex-wrap items-center gap-2">
        <span className="text-[.85rem] font-bold">{t('repeat')}</span>
        {TILE_MODES.map((mode) => (
          <button key={mode} type="button" aria-pressed={mode === tile} data-testid={`tile-${mode}`} onClick={() => onTile(mode)} className={chip}>
            {t(`tiles.${mode}`)}
          </button>
        ))}
      </div>
      <p className="text-[.85rem] text-muted">{t('hint')}</p>
    </div>
  );
}
