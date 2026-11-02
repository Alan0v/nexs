'use client';

import { useMemo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { formatCount } from '@/lib/format';
import { Knot } from '@/components/brand/Knot';
import { StitchEditor } from '@/components/brand/StitchEditor';
import { Button } from '@/components/ui/Button';
import { Magnetic } from '@/components/ui/Magnetic';
import { useShop } from '@/components/features/shop/ShopProvider';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useUiStore } from '@/lib/stores/ui-store';

/** The editor's palette starts with the brand yarns, in this order; any other yarn follows. */
const PALETTE_ORDER = ['rose', 'gold', 'midnight', 'rose-light', 'snow', 'coal'];

/** Dark band with the stitch editor: drag across the sweater to recolour stitches. */
export function StudioTeaser() {
  const t = useTranslations();
  const locale = useLocale();
  const { yarns } = useShop();
  const { text } = useShopText();
  const showToast = useUiStore((s) => s.showToast);

  const palette = useMemo(() => {
    const rank = (id: string) => (PALETTE_ORDER.includes(id) ? PALETTE_ORDER.indexOf(id) : PALETTE_ORDER.length);
    return [...yarns].sort((a, b) => rank(a.id) - rank(b.id)).map((y) => ({ id: y.id, hex: y.hex, label: text(y.name) }));
  }, [yarns, text]);

  return (
    <section id="studio" className="scroll-mt-[68px] bg-coal text-snow">
      <div className="wrap grid grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] items-center gap-[clamp(28px,6vw,90px)] py-[clamp(56px,8vw,110px)] max-[900px]:grid-cols-1">
        <StitchEditor
          yarns={palette}
          canvasLabel={t('studio.canvas')}
          groupLabel={t('product.colour')}
          resetLabel={t('studio.reset')}
          formatCount={(done, total) =>
            t('studio.count', { done: formatCount(done, locale), total: formatCount(total, locale) })
          }
        />
        <div className="grid gap-[22px]">
          <p className="label-mono inline-flex items-center gap-2.5 text-snow/70 before:size-2 before:rounded-full before:bg-rose-2 before:content-['']">
            {t('studio.eyebrow')}
          </p>
          <h2 className="text-[clamp(2.6rem,5.6vw,5rem)] leading-[.95]">{t('studio.title')}</h2>
          <p className="max-w-[44ch] text-[1.1rem] text-snow/72">{t('studio.body')}</p>
          <p className="text-[.85rem] text-snow/55">{t('studio.hint')}</p>
          <div>
            <Magnetic>
              <Button variant="light" onClick={() => showToast(t('studio.soon'))}>
                <Knot className="size-[18px] text-accent" />
                <span>{t('studio.cta')}</span>
              </Button>
            </Magnetic>
          </div>
        </div>
      </div>
    </section>
  );
}
