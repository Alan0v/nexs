'use client';

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useTranslations } from 'next-intl';
import { Knot } from '@/components/brand/Knot';
import { GarmentArt } from '@/components/brand/GarmentArt';
import { ChevronIcon } from '@/components/ui/icons';
import { useShop } from '@/components/features/shop/ShopProvider';
import { Link } from '@/i18n/navigation';
import { tileFor } from '@/lib/shop/category-tiles';
import { useShopText } from '@/lib/shop/use-shop-text';
import { cn } from '@/lib/cn';

/** The "Shop" nav item and its mega menu: one tile per catalogue category plus the studio card. */
export function ShopMenu() {
  const t = useTranslations();
  const { products, categories, yarnById } = useShop();
  const { text } = useShopText();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (e.target instanceof Node && !root.current?.contains(e.target)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const hover = (next: boolean) => (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    window.clearTimeout(timer.current);
    if (next) setOpen(true);
    else timer.current = window.setTimeout(() => setOpen(false), 180);
  };

  return (
    <div ref={root} onPointerEnter={hover(true)} onPointerLeave={hover(false)}>
      {/* The word opens the shop; the arrow, or resting on the item with a mouse, shows the categories. */}
      <div className={cn('inline-flex items-center rounded-full hover:bg-sunk', open && 'bg-sunk')}>
        <Link href="/shop" onClick={() => setOpen(false)} data-testid="shop-link" className="rounded-s-full py-2.5 ps-3.5 pe-1 text-[.95rem] font-medium no-underline">
          {t('nav.shop')}
        </Link>
        <button type="button" aria-label={t('nav.shop')} aria-expanded={open} aria-controls="mega-menu" onClick={() => setOpen((v) => !v)} className="inline-grid min-h-11 place-items-center rounded-e-full border-0 bg-transparent ps-1 pe-3">
          <ChevronIcon className={cn('size-3.5 transition-transform duration-[250ms]', open && 'rotate-180')} />
        </button>
      </div>
      <div
        id="mega-menu"
        hidden={!open}
        className="absolute inset-x-0 top-full border-b border-line bg-bg shadow-[0_24px_40px_-28px_rgb(0_0_0/.35)]"
      >
        <div
          className="wrap grid gap-3.5 pt-[22px] pb-[26px]"
          style={{ gridTemplateColumns: `repeat(${categories.length}, minmax(0, 1fr)) minmax(0, 1.3fr)` }}
        >
          {categories.map((category) => {
            const pieces = products.filter((p) => p.data.categoryId === category.id);
            const tile = tileFor(category.slug, pieces, yarnById);
            return (
              <Link
                key={category.id}
                href={{ pathname: '/shop', query: { category: category.slug } }}
                onClick={() => setOpen(false)}
                className="group grid gap-2.5 font-semibold no-underline"
              >
                <span className="grid aspect-square place-items-center overflow-hidden rounded-[14px]" style={{ backgroundColor: tile?.bg }}>
                  {tile?.shape && tile.motif ? (
                    <GarmentArt
                      shape={tile.shape}
                      motif={tile.motif}
                      color={tile.fg}
                      className="w-[74%] transition-transform duration-500 ease-expo group-hover:-translate-y-1.5 group-hover:scale-105"
                    />
                  ) : null}
                </span>
                <span>
                  {text(category.name)} <small className="font-normal text-muted">{new Intl.NumberFormat('en').format(pieces.length)}</small>
                </span>
              </Link>
            );
          })}
          <Link
            href="/studio"
            onClick={() => setOpen(false)}
            className="grid content-between gap-4 rounded-[14px] bg-coal p-5 text-snow no-underline"
          >
            <Knot className="size-11 text-rose-2" />
            <b className="font-heading text-[1.4rem] leading-[1.1] rtl:leading-[1.4] tracking-[var(--nx-heading-track)]">{t('studio.title')}</b>
            <span className="label-mono">{t('studio.cta')}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
