'use client';

import Image from 'next/image';
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useTranslations } from 'next-intl';
import type { Product } from '@nexs/core';
import { ArrowIcon } from '@/components/ui/icons';
import { IconButton } from '@/components/ui/IconButton';
import { cn } from '@/lib/cn';
import { gsap } from '@/lib/motion/gsap';
import { motionAllowed, useMotion } from '@/lib/motion/use-motion';
import { useShopText } from '@/lib/shop/use-shop-text';
import { photoLoader, ProductArt } from './ProductArt';
import { ProductBadges } from './ProductBadges';
import { ProductLightbox } from './ProductLightbox';
import { useShop } from './ShopProvider';

type Slide = { src: string | null; alt: string; shownIn: string | null };

type Props = {
  product: Product;
  colorwayId: string;
  paper?: string;
  /** The quick view's version: no thumbnails, and on a phone a rail that shows the next picture's edge. */
  compact?: boolean;
  /** Set when the shopper changed colourway, so the new picture cross-fades in. */
  changed?: boolean;
};

/**
 * A piece's pictures: the chosen colourway, then its close-ups and worn shots, with the ones taken
 * in this colourway first. A picture of another colourway says so. Arrows, the keyboard and
 * thumbnails step through them on a computer; a phone swipes. On the product page a mouse magnifies
 * the stitches under it. A click or tap opens them full screen, where they can be zoomed.
 */
export function ProductMedia({
  product,
  colorwayId,
  paper,
  compact = false,
  changed = false,
}: Props) {
  const t = useTranslations('product');
  const { text } = useShopText();
  const { yarnById } = useShop();
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [large, setLarge] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useMotion(
    () => {
      if (!changed) return;
      const first = track.current?.children[0];
      if (first)
        gsap.fromTo(
          first,
          { opacity: 0, scale: 1.04 },
          {
            opacity: 1,
            scale: 1,
            duration: 0.8,
            ease: 'expo.out',
            clearProps: 'opacity,transform',
          },
        );
    },
    { scope: root },
  );

  const yarnOf = (id: string | undefined) => {
    const colorway = product.data.colorways.find((c) => c.id === id);
    const yarn = colorway && yarnById.get(colorway.yarnId);
    return yarn ? text(yarn.name) : null;
  };
  const extras = [...product.data.images].sort(
    (a, b) =>
      Number(a.colorwayId !== undefined && a.colorwayId !== colorwayId) -
      Number(b.colorwayId !== undefined && b.colorwayId !== colorwayId),
  );
  const activeColorway = product.data.colorways.find((c) => c.id === colorwayId);
  const activeYarn = yarnOf(colorwayId);
  const frontAlt = activeColorway?.alt
    ? text(activeColorway.alt)
    : activeYarn
      ? `${text(product.data.name)} — ${activeYarn}`
      : text(product.data.name);
  const slides: Slide[] = [
    { src: null, alt: frontAlt, shownIn: null },
    ...extras.map((image) => ({
      src: image.src,
      alt: text(image.alt),
      shownIn:
        image.colorwayId && image.colorwayId !== colorwayId ? yarnOf(image.colorwayId) : null,
    })),
  ];
  const last = slides.length - 1;

  const go = (index: number) => {
    const next = Math.max(0, Math.min(last, index));
    track.current?.children[next]?.scrollIntoView({
      behavior: motionAllowed() ? 'smooth' : 'auto',
      block: 'nearest',
      inline: 'start',
    });
    setActive(next);
  };

  // scrollLeft runs negative in right-to-left pages, and a phone's rail slides are narrower than it.
  const onScroll = () => {
    const el = track.current;
    const slide = el?.children[0] as HTMLElement | undefined;
    if (el && slide)
      setActive(Math.min(last, Math.round(Math.abs(el.scrollLeft) / slide.offsetWidth)));
  };

  /** Left and right mean back and forward on screen, so they swap in a right-to-left page. */
  const onKey = (e: KeyboardEvent) => {
    // The full-screen view handles its own keys while it is open.
    if (large !== null || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl';
    const forward = (e.key === 'ArrowRight') !== rtl;
    e.preventDefault();
    go(active + (forward ? 1 : -1));
  };

  /** The magnifier follows the pointer: the picture grows from the point under it. */
  const aim = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--zx', `${((e.clientX - r.left) / r.width) * 100}%`);
    e.currentTarget.style.setProperty('--zy', `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  const front = product.data.colorways.find((c) => c.id === colorwayId)?.image;
  /** `whole` shows all of the picture (the full-screen view); otherwise it fills its frame. */
  const picture = (slide: Slide, className: string, sizes: string, whole = false) => {
    const src = slide.src ?? (whole ? front : undefined);
    return src ? (
      <Image
        src={src}
        loader={photoLoader}
        alt={slide.alt}
        fill
        sizes={sizes}
        draggable={false}
        className={whole ? 'object-contain select-none' : 'object-cover select-none'}
      />
    ) : (
      <ProductArt product={product} colorwayId={colorwayId} alt={slide.alt} className={className} sizes={sizes} />
    );
  };

  const arrow = (step: -1 | 1) => {
    const at = active;
    const disabled = step < 0 ? at <= 0 : at >= last;
    return (
      <IconButton
        label={step < 0 ? t('previousPicture') : t('nextPicture')}
        disabled={disabled}
        onClick={() => go(at + step)}
        className={cn(
          'absolute top-1/2 z-[3] size-11 -translate-y-1/2 bg-bg/90 shadow-[0_6px_18px_-10px_rgb(0_0_0/.5)] transition-opacity hover:bg-bg disabled:pointer-events-none disabled:opacity-0 touchy:hidden',
          step < 0 ? 'start-3' : 'end-3',
          'opacity-0 group-hover/media:opacity-100 group-focus-within/media:opacity-100',
        )}
      >
        <ArrowIcon className={cn('size-[18px]', step < 0 && 'rotate-180')} />
      </IconButton>
    );
  };

  const shownIn = (slide: Slide) =>
    slide.shownIn ? (
      <span className="absolute start-3 bottom-3 z-[2] rounded-full bg-bg/90 px-3 py-1.5 text-[.75rem] font-semibold">
        {t('shownIn', { colour: slide.shownIn })}
      </span>
    ) : null;

  const counter = (
    <span
      dir="ltr"
      className="pointer-events-none absolute end-3 bottom-3 z-[2] rounded-full bg-bg/90 px-2.5 py-1 font-mono text-[.72rem] font-semibold tabular-nums touchy:hidden"
    >
      {active + 1} / {slides.length}
    </span>
  );

  const lightbox = (
    <ProductLightbox
      slides={slides.map((slide) => ({
        key: slide.src ?? 'front',
        alt: slide.alt,
        shownIn: slide.shownIn,
      }))}
      start={large}
      onClose={() => setLarge(null)}
      title={text(product.data.name)}
      paper={paper}
      picture={(index, thumb) => {
        const slide = slides[index];
        if (!slide) return null;
        return thumb
          ? picture(slide, 'w-[86%]', '48px')
          : picture(slide, 'w-[70%] max-w-[560px]', '100vw', true);
      }}
    />
  );

  if (compact) {
    return (
      <div
        ref={root}
        className="group/media relative min-[901px]:min-h-[560px]"
        onKeyDown={onKey}
        data-testid="gallery"
      >
        <div
          ref={track}
          onScroll={onScroll}
          className="flex scroll-px-2.5 snap-x snap-mandatory gap-2 overflow-x-auto p-2.5 pb-0 [scrollbar-width:none] min-[901px]:absolute min-[901px]:inset-0 min-[901px]:gap-0 min-[901px]:scroll-p-0 min-[901px]:p-0 [&::-webkit-scrollbar]:hidden"
        >
          {slides.map((slide, i) => (
            <button
              key={slide.src ?? 'front'}
              type="button"
              aria-label={`${t('enlarge')}: ${t('picture', { n: i + 1 })}`}
              onClick={() => setLarge(i)}
              className="relative aspect-[3/4] h-[clamp(190px,36dvh,340px)] flex-none cursor-zoom-in snap-start overflow-hidden rounded-2xl border-0 p-0 min-[901px]:h-full min-[901px]:w-full min-[901px]:rounded-none"
              style={{ backgroundColor: paper }}
            >
              {i === 0 ? (
                <ProductBadges
                  badges={product.data.badges}
                  className="absolute start-2.5 top-2.5 end-14 z-[2]"
                />
              ) : null}
              {picture(slide, 'w-[78%] max-w-[380px]', '(max-width: 900px) 60vw, 50vw')}
              {shownIn(slide)}
            </button>
          ))}
        </div>
        {slides.length > 1 ? (
          <>
            {arrow(-1)}
            {arrow(1)}
            {counter}
          </>
        ) : null}
        {lightbox}
      </div>
    );
  }

  return (
    <div
      ref={root}
      data-pdp-media
      className="grid min-w-0 content-start gap-3 min-[901px]:sticky min-[901px]:top-[88px] min-[901px]:grid-cols-[64px_minmax(0,1fr)] min-[901px]:items-start"
      onKeyDown={onKey}
    >
      <div
        className="group/media relative overflow-hidden rounded-[28px] transition-colors duration-500 ease-expo min-[901px]:order-2"
        style={{ backgroundColor: paper }}
        data-testid="gallery"
      >
        <ProductBadges
          badges={product.data.badges}
          className="pointer-events-none absolute start-4 top-4 z-[2]"
        />
        <div
          ref={track}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {slides.map((slide, i) => (
            <button
              key={slide.src ?? 'front'}
              type="button"
              aria-label={`${t('enlarge')}: ${t('picture', { n: i + 1 })}`}
              onClick={() => setLarge(i)}
              onPointerMove={aim}
              className="nx-zoom relative aspect-[3/4] w-full flex-none cursor-zoom-in snap-center overflow-hidden border-0 bg-transparent p-0"
            >
              {picture(slide, 'w-[84%]', '(max-width: 900px) 100vw, 50vw')}
              {shownIn(slide)}
            </button>
          ))}
        </div>
        {slides.length > 1 ? (
          <>
            {arrow(-1)}
            {arrow(1)}
            {counter}
          </>
        ) : null}
      </div>
      {slides.length > 1 ? (
        <div
          className="flex gap-2 min-[901px]:order-1 min-[901px]:flex-col"
          role="group"
          aria-label={text(product.data.name)}
        >
          {slides.map((slide, i) => (
            <button
              key={slide.src ?? 'front'}
              type="button"
              aria-label={t('picture', { n: i + 1 })}
              aria-current={active === i}
              onClick={() => go(i)}
              data-thumb={i}
              style={{ backgroundColor: paper }}
              className="relative aspect-[3/4] w-[64px] flex-none overflow-hidden rounded-[12px] border-0 p-0 opacity-60 outline-2 outline-offset-2 outline-transparent transition-opacity hover:opacity-100 aria-[current=true]:opacity-100 aria-[current=true]:outline-coal"
            >
              {picture(slide, 'w-[86%]', '64px')}
            </button>
          ))}
        </div>
      ) : null}
      {lightbox}
    </div>
  );
}
