'use client';

import { useTranslations } from 'next-intl';
import { STITCHES, STITCH_TYPES, type StitchType } from '@nexs/stitch';
import { useShop } from '@/components/features/shop/ShopProvider';
import { cn } from '@/lib/cn';
import { useShopText } from '@/lib/shop/use-shop-text';

const option =
  'flex items-center gap-2.5 rounded-2xl border-[1.5px] border-dashed border-coal/35 bg-transparent px-2.5 py-2 text-start text-[.9rem] font-semibold hover:border-solid hover:border-coal/60 aria-pressed:border-solid aria-pressed:border-coal aria-pressed:bg-sunk';

const chip =
  'rounded-full border-[1.5px] border-dashed border-coal/35 bg-transparent px-3 py-1 text-[.8rem] font-semibold aria-pressed:border-solid aria-pressed:border-coal aria-pressed:bg-coal aria-pressed:text-snow';

/** The crochet chart symbol of a stitch, drawn from the same path the canvas uses. */
export function StitchSymbol({ type, className }: { type: StitchType; className?: string }) {
  const { d, fill } = STITCHES[type].symbol;
  return (
    <svg viewBox="-0.5 -0.5 1 1" aria-hidden="true" className={cn('size-7 flex-none', className)}>
      <path d={d} fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="0.07" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type PaintProps = {
  stitch: StitchType;
  yarn: string;
  paintStitch: boolean;
  paintYarn: boolean;
  onStitch: (type: StitchType) => void;
  onYarn: (id: string) => void;
  onPaintStitch: (on: boolean) => void;
  onPaintYarn: (on: boolean) => void;
};

/** Stitch and yarn to paint with, and whether a stroke changes the stitch, the yarn or both. */
export function Pickers(p: PaintProps) {
  const t = useTranslations('editor');
  const stitches = useTranslations('stitches');
  const { yarns } = useShop();
  const { text } = useShopText();

  // At least one of the two stays on, or a stroke would change nothing.
  const toggle = (on: boolean, other: boolean, set: (on: boolean) => void) => set(!on || other ? !on : on);

  return (
    <div className="grid gap-5">
      <div role="group" aria-label={t('paint')} className="flex flex-wrap items-center gap-2">
        <span className="text-[.85rem] font-bold">{t('paint')}</span>
        <button type="button" aria-pressed={p.paintYarn} data-testid="paint-yarn" onClick={() => toggle(p.paintYarn, p.paintStitch, p.onPaintYarn)} className={chip}>
          {t('paintYarn')}
        </button>
        <button type="button" aria-pressed={p.paintStitch} data-testid="paint-stitch" onClick={() => toggle(p.paintStitch, p.paintYarn, p.onPaintStitch)} className={chip}>
          {t('paintStitch')}
        </button>
      </div>

      <div role="group" aria-label={t('yarnPicker')} className="grid gap-2">
        <p className="text-[.85rem] font-bold">{t('yarnPicker')}</p>
        <div className="grid grid-cols-2 gap-2">
          {yarns.map((yarn) => (
            <button
              key={yarn.id}
              type="button"
              aria-pressed={yarn.id === p.yarn}
              data-testid={`yarn-${yarn.id}`}
              onClick={() => {
                p.onYarn(yarn.id);
                p.onPaintYarn(true);
              }}
              className={option}
            >
              <span aria-hidden="true" className="size-6 flex-none rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/.2)]" style={{ backgroundColor: yarn.hex }} />
              <span>{text(yarn.name)}</span>
            </button>
          ))}
        </div>
      </div>

      <div role="group" aria-label={t('stitchPicker')} className="grid gap-2">
        <p className="text-[.85rem] font-bold">{t('stitchPicker')}</p>
        <div className="grid grid-cols-2 gap-2">
          {STITCH_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={type === p.stitch}
              data-testid={`stitch-${type}`}
              onClick={() => {
                p.onStitch(type);
                p.onPaintStitch(true);
              }}
              className={option}
            >
              <StitchSymbol type={type} />
              <span>{stitches(type)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
