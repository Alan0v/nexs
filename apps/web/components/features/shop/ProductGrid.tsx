'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Product } from '@nexs/core';
import { Spot } from '@/components/brand/Spot';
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
  /** Yarn id to preselect, or nothing for every colour. */
  initialColour?: string;
};

const chip =
  'inline-flex flex-none gap-1.5 rounded-full border-[1.5px] border-dashed border-coal/35 bg-transparent px-3.5 py-2.5 text-[.9rem] font-medium aria-pressed:border-solid aria-pressed:border-coal aria-pressed:bg-coal aria-pressed:text-snow';

/** Keeps the shop page's address in step with its filters, so a filtered view can be shared. */
function useFilterAddress(active: boolean, category: string, colour: string) {
  const { categories } = useShop();
  useEffect(() => {
    if (!active) return;
    const params = new URLSearchParams();
    const slug = categories.find((c) => c.id === category)?.slug;
    if (slug) params.set('category', slug);
    if (colour !== ALL) params.set('colour', colour);
    const query = params.toString();
    window.history.replaceState(null, '', query ? `?${query}` : window.location.pathname);
  }, [active, categories, category, colour]);
}

/** The filterable, sortable listing. Filtering and sorting reflow the cards with GSAP Flip. */
export function ProductGrid({ title, as: Heading = 'h2', initialCategory = ALL, initialColour = ALL }: Props) {
  const t = useTranslations('listing');
  const { products, categories, currency, yarnById } = useShop();
  const { text } = useShopText();
  const [category, setCategory] = useState(initialCategory);
  const [colour, setColour] = useState(initialColour);
  const [sort, setSort] = useState<Sort>('featured');
  const grid = useRef<HTMLDivElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  useFilterAddress(Heading === 'h1', category, colour);

  const ordered = useMemo(() => {
    const amount = (id: string) => products.find((p) => p.id === id)?.priceIn(currency)?.amount ?? 0;
    const list = [...products];
    if (sort === 'low') list.sort((a, b) => amount(a.id) - amount(b.id));
    if (sort === 'high') list.sort((a, b) => amount(b.id) - amount(a.id));
    return list;
  }, [products, currency, sort]);

  const colours = useMemo(() => [...new Set(products.flatMap((p) => p.data.colorways.map((c) => c.yarnId)))], [products]);

  const inColour = (product: Product, id: string) => id === ALL || product.data.colorways.some((c) => c.yarnId === id);
  const matches = (product: Product) => (category === ALL || product.data.categoryId === category) && inColour(product, colour);
  const visibleCount = ordered.filter(matches).length;
  const countIn = (id: string) => products.filter((p) => (id === ALL || p.data.categoryId === id) && inColour(p, colour)).length;
  const filtered = category !== ALL || colour !== ALL;

  const reflow = useCallback((change: () => void) => {
    if (grid.current && motionAllowed()) flipState.current = Flip.getState(grid.current.querySelectorAll('[data-card]'));
    change();
  }, []);

  const chooseCategory = useCallback((id: string) => reflow(() => setCategory(id)), [reflow]);
  const clear = () =>
    reflow(() => {
      setCategory(ALL);
      setColour(ALL);
    });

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
    { dependencies: [category, colour, sort], scope: grid, revertOnUpdate: false },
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
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label={t('filter')} className="-mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 [scrollbar-width:none] min-[641px]:mx-0 min-[641px]:flex-wrap min-[641px]:px-0">
            {[{ id: ALL, label: t('all') }, ...categories.map((c) => ({ id: c.id, label: text(c.name) }))].map((option) => (
              <button key={option.id} type="button" data-filter={option.id} aria-pressed={category === option.id} onClick={() => chooseCategory(option.id)} className={chip}>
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
        <div className="mb-6 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2">
          <div role="group" aria-label={t('colourFilter')} className="flex flex-wrap gap-1">
            {colours.map((id) => {
              const yarn = yarnById.get(id);
              return (
                <button
                  key={id}
                  type="button"
                  data-colour={id}
                  aria-label={yarn ? text(yarn.name) : id}
                  title={yarn ? text(yarn.name) : id}
                  aria-pressed={colour === id}
                  onClick={() => reflow(() => setColour(colour === id ? ALL : id))}
                  className="group/colour grid size-10 place-items-center rounded-full border-0 bg-transparent p-0"
                >
                  <span
                    className="size-6 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/.18)] outline-2 outline-offset-2 outline-transparent transition-[outline-color] group-hover/colour:outline-coal/30 group-aria-pressed/colour:outline-coal"
                    style={{ backgroundColor: yarn?.hex }}
                  />
                </button>
              );
            })}
          </div>
          {filtered ? (
            <button type="button" onClick={clear} data-testid="clear-filters" className="border-0 bg-transparent p-1 text-[.9rem] font-semibold underline underline-offset-4">
              {t('clear')}
            </button>
          ) : null}
        </div>
        {visibleCount === 0 ? (
          <div className="grid justify-items-center gap-3 py-12 text-center text-muted" data-testid="no-results">
            <Spot name="state-404" live className="w-36" />
            <p>{t('noMatch')}</p>
          </div>
        ) : null}
        <div ref={grid} className="grid grid-cols-4 gap-x-5 gap-y-[34px] max-[1080px]:grid-cols-3 max-[640px]:grid-cols-2 max-[640px]:gap-x-3 max-[640px]:gap-y-6">
          {ordered.map((product) => (
            <ProductCard key={product.id} product={product} hidden={!matches(product)} />
          ))}
        </div>
      </div>
    </section>
  );
}
