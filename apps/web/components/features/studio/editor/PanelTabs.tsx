'use client';

import { useTranslations } from 'next-intl';
import type { PanelId, StitchDesign } from '@nexs/stitch';
import { PanelThumb } from './PanelThumb';

/** One button per panel of the garment, each with a live thumbnail. */
export function PanelTabs({
  design,
  value,
  onChange,
  hexOf,
}: {
  design: StitchDesign;
  value: PanelId;
  onChange: (id: PanelId) => void;
  hexOf: (yarnId: string) => string;
}) {
  const t = useTranslations('editor');
  const panels = useTranslations('panels');
  return (
    <div role="group" aria-label={t('panels')} className="flex gap-2 overflow-x-auto py-1 min-[641px]:flex-wrap">
      {design.panels.map((panel) => (
        <button
          key={panel.id}
          type="button"
          aria-pressed={panel.id === value}
          data-testid={`panel-${panel.id}`}
          onClick={() => onChange(panel.id)}
          className="inline-flex flex-none items-center gap-2.5 rounded-2xl border-[1.5px] border-dashed border-coal/35 bg-transparent py-1.5 ps-1.5 pe-4 text-[.9rem] font-semibold hover:border-solid hover:border-coal/60 aria-pressed:border-solid aria-pressed:border-coal aria-pressed:bg-sunk"
        >
          <span className="rounded-xl bg-sunk p-0.5">
            <PanelThumb design={design} panelId={panel.id} hexOf={hexOf} />
          </span>
          {panels(panel.id)}
        </button>
      ))}
    </div>
  );
}
