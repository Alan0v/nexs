'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { LocaleCode } from '@nexs/config';
import { localize } from '@nexs/core';
import type { DesignWarning, PanelId, StitchDesign } from '@nexs/stitch';
import { useShop } from '@/components/features/shop/ShopProvider';
import { cn } from '@/lib/cn';
import { formatCount } from '@/lib/format';
import type { Highlight } from './use-editor-tools';
import { useAnalysis } from './use-analysis';

type Props = {
  design: StitchDesign;
  highlight: Highlight | null;
  onHighlight: (next: Highlight | null, panelId?: PanelId) => void;
};

const warningKey = (w: DesignWarning) => `${w.code}:${w.panelId}`;

/** Live statistics, a yarn estimate and plain-language warnings. A warning can flag its rows on the canvas. */
export function AnalysisPanel({ design, highlight, onHighlight }: Props) {
  const t = useTranslations('editor.analysis');
  const warningText = useTranslations('warnings');
  const panels = useTranslations('panels');
  const locale = useLocale() as LocaleCode;
  const { yarnById } = useShop();
  const { stats, warnings } = useAnalysis(design);

  const count = (n: number) => formatCount(n, locale);
  const yarns = design.palette.filter((id) => stats.byYarn[id]);

  const describe = (w: DesignWarning) => {
    const panel = panels(w.panelId);
    if (w.rows.length === 0) return t('lone', { panel, count: w.count });
    const rows = w.rows.map(count).join(', ');
    return w.count > w.rows.length ? t('moreRows', { panel, count: w.count, rows }) : t('rows', { panel, count: w.rows.length, rows });
  };

  const summary = t('summary', { stitches: count(stats.stitches), changes: count(stats.colourChanges), warnings: warnings.length });

  return (
    <section aria-labelledby="analysis-title" className="grid gap-4 rounded-3xl border-[1.5px] border-dashed border-coal/35 p-4" data-testid="analysis">
      <h2 id="analysis-title" className="text-xl">
        {t('title')}
      </h2>
      {/* Polite, and only updated once edits settle, so a long stroke is not read out cell by cell. */}
      <p role="status" aria-live="polite" className="sr-only" data-testid="analysis-live">
        {summary}
      </p>

      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className="text-[.8rem] text-muted">{t('stitches')}</dt>
          <dd className="text-2xl font-bold tabular-nums" data-testid="stat-stitches">
            {count(stats.stitches)}
          </dd>
        </div>
        <div>
          <dt className="text-[.8rem] text-muted">{t('changes')}</dt>
          <dd className="text-2xl font-bold tabular-nums" data-testid="stat-changes">
            {count(stats.colourChanges)}
          </dd>
        </div>
      </dl>

      <div className="grid gap-2">
        <p className="text-[.85rem] font-bold">{t('yarn')}</p>
        <ul className="grid gap-1.5">
          {yarns.map((id) => {
            const yarn = yarnById.get(id);
            return (
              <li key={id} className="flex items-center gap-2.5" data-testid={`yarn-stat-${id}`} data-stitches={stats.byYarn[id]}>
                <span aria-hidden="true" className="size-4 flex-none rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/.2)]" style={{ backgroundColor: yarn?.hex }} />
                <span className="font-semibold">{yarn ? localize(yarn.name, locale) : id}</span>
                <span className="ms-auto text-muted tabular-nums [unicode-bidi:plaintext]">{t('grams', { grams: count(stats.grams[id] ?? 0) })}</span>
              </li>
            );
          })}
        </ul>
        <p className="text-[.8rem] text-muted">{t('estimateNote')}</p>
      </div>

      <div className="grid gap-2">
        <p className="text-[.85rem] font-bold">{t('checks')}</p>
        {warnings.length === 0 ? (
          <p className="text-muted" data-testid="no-warnings">
            {t('clear')}
          </p>
        ) : (
          <ul className="grid gap-2" data-testid="warnings">
            {warnings.map((w) => {
              const on = highlight?.key === warningKey(w);
              const flaggable = w.rows.length > 0;
              return (
                <li key={warningKey(w)} data-warning={w.code} className={cn('grid gap-1 rounded-2xl border-[1.5px] p-3', on ? 'border-solid border-coal bg-sunk' : 'border-dashed border-coal/35')}>
                  <p className="flex items-start gap-2 font-semibold">
                    <span aria-hidden="true" className={cn('mt-[.45em] size-2 flex-none rounded-full', w.severity === 'warning' ? 'bg-rose' : 'bg-gold')} />
                    {warningText(`${w.code}.title`)}
                  </p>
                  <p className="text-[.9rem] text-muted">{warningText(`${w.code}.body`)}</p>
                  {flaggable ? (
                    <button
                      type="button"
                      aria-pressed={on}
                      title={on ? t('hide') : t('show')}
                      onClick={() => onHighlight(on ? null : { key: warningKey(w), panelId: w.panelId, rows: w.rows.map((r) => r - 1) }, w.panelId)}
                      className="justify-self-start rounded-full border-[1.5px] border-dashed border-coal/35 bg-transparent px-3 py-1 text-start text-[.85rem] font-semibold hover:border-solid hover:border-coal/60 aria-pressed:border-solid aria-pressed:border-coal aria-pressed:bg-coal aria-pressed:text-snow"
                    >
                      {describe(w)}
                    </button>
                  ) : (
                    <p className="text-[.85rem] font-semibold">{describe(w)}</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
