'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Flip, gsap, useGSAP } from '@/lib/motion/gsap';
import { crochetReveal } from '@/lib/motion/crochet-reveal';
import { motionAllowed, useMotion } from '@/lib/motion/use-motion';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useListingStore } from '@/lib/stores/listing-store';
import { cn } from '@/lib/cn';
import { ProductCard } from './ProductCard';
import { useShop } from './ShopProvider';

type Sort = 'featured' | 'low' | 'high';
const ALL = 'all';

type Props = {
  title: string;
  /** Heading level: the shop page's title is the page `h1`; on the home page it is an `h2`. */
  as?: 'h1' | 'h2';
  /** Category id to preselect, or nothing for all pieces. */
  initialCategory?: string;
};

/** The filterable, sortable listing. Filtering and sorting reflow the cards with GSAP Flip. */
export function ProductGrid({ title, as: Heading = 'h2', initialCategory = ALL }: Props) {
  const t = useTranslations('listing');
  const { products, categories, currency } = useShop();
  const { text } = useShopText();
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState<Sort>('featured');
  const grid = useRef<HTMLDivElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);

  const ordered = useMemo(() => {
    const amount = (id: string) => products.find((p) => p.id === id)?.priceIn(currency)?.amount ?? 0;
    const list = [...products];
    if (sort === 'low') list.sort((a, b) => amount(a.id) - amount(b.id));
    if (sort === 'high') list.sort((a, b) => amount(b.id) - amount(a.id));
    return list;
  }, [products, currency, sort]);

  const matches = (categoryId: string) => category === ALL || categoryId === category;
  const visibleCount = ordered.filter((p) => matches(p.data.categoryId)).length;
  const countIn = (id: string) => (id === ALL ? products.length : products.filter((p) => p.data.categoryId === id).length);

  const reflow = useCallback((change: () => void) => {
    if (grid.current && motionAllowed()) flipState.current = Flip.getState(grid.current.querySelectorAll('[data-card]'));
    change();
  }, []);

  const chooseCategory = useCallback((id: string) => reflow(() => setCategory(id)), [reflow]);

  useEffect(
    () =>
      useListingStore.subscribe((state, previous) => {
        if (state.request && state.request !== previous.request) chooseCategory(state.request.category);
      }),
    [chooseCategory],
  );

  useGSAP(
    () => {
      const state = flipState.current;
      if (!state) return;
      flipState.current = null;
      Flip.from(state, {
        duration: 0.6,
        ease: 'power3.inOut',
        scale: true,
        absolute: true,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.5, delay: 0.15 }),
        onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.9, duration: 0.3 }),
      });
    },
    { dependencies: [category, sort], scope: grid, revertOnUpdate: false },
  );

  useMotion(
    () => {
      if (grid.current) crochetReveal(grid.current, '[data-card]');
    },
    { scope: grid },
  );

  return (
    <section id="shop" className="scroll-mt-[68px] pb-[clamp(48px,7vw,96px)]">
      <div className="wrap">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <Heading className="text-[clamp(2rem,4vw,3.2rem)] leading-none">{title}</Heading>
          <span className="text-muted tabular-nums" aria-live="polite" data-testid="result-count">
            {visibleCount} {t('resultsWord')}
          </span>
        </div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label={t('filter')} className="flex flex-wrap gap-2">
            {[{ id: ALL, label: t('all') }, ...categories.map((c) => ({ id: c.id, label: text(c.name) }))].map((option) => (
              <button
                key={option.id}
                type="button"
                data-filter={option.id}
                aria-pressed={category === option.id}
                onClick={() => chooseCategory(option.id)}
                className={cn(
                  'inline-flex gap-1.5 rounded-full border-[1.5px] border-dashed border-coal/35 bg-transparent px-3.5 py-2.5 text-[.9rem] font-medium',
                  'aria-pressed:border-solid aria-pressed:border-coal aria-pressed:bg-coal aria-pressed:text-snow',
                )}
              >
                <span>{option.label}</span>
                <small className={cn('tabular-nums', category === option.id ? 'text-snow/70' : 'text-muted')}>{countIn(option.id)}</small>
              </button>
            ))}
          </div>
          <label className="inline-flex items-center gap-2 text-[.9rem] text-muted">
            <span>{t('sort')}</span>
            <select
              value={sort}
              onChange={(e) => {
                const next = e.target.value as Sort;
                reflow(() => setSort(next));
              }}
              className="rounded-full border border-line bg-bg px-3.5 py-2 text-fg"
            >
              <option value="featured">{t('sortFeatured')}</option>
              <option value="low">{t('sortLow')}</option>
              <option value="high">{t('sortHigh')}</option>
            </select>
          </label>
        </div>
        <div ref={grid} className="grid grid-cols-4 gap-x-5 gap-y-[34px] max-[1080px]:grid-cols-3 max-[640px]:grid-cols-2 max-[640px]:gap-x-3 max-[640px]:gap-y-6">
          {ordered.map((product) => (
            <ProductCard key={product.id} product={product} hidden={!matches(product.data.categoryId)} />
          ))}
        </div>
      </div>
    </section>
  );
}
