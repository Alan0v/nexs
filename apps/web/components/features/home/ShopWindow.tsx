'use client';

import Image from 'next/image';
import { useRef } from 'react';
import { useTranslations } from 'next-intl';
import { TONES, type PaperTone } from '@/components/brand/PaperCard';
import { useShop } from '@/components/features/shop/ShopProvider';
import { cn } from '@/lib/cn';
import { gsap } from '@/lib/motion/gsap';
import { onIntroSettled } from '@/lib/motion/intro-bus';
import { MOTION_FINE, useMotion } from '@/lib/motion/use-motion';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useUiStore } from '@/lib/stores/ui-store';

/** The pieces in the window, each in the yarn that stands out on its paper. */
const WINDOWS: readonly { id: string; yarn: string; tone: PaperTone; offset: string; depth: number }[] = [
  { id: 'bobble-cardigan', yarn: 'snow', tone: 'rose', offset: 'mt-[6%]', depth: 0.7 },
  { id: 'shell-top', yarn: 'coal', tone: 'gold', offset: 'mt-[22%]', depth: 1 },
  { id: 'granny-tote', yarn: 'gold', tone: 'midnight', offset: 'mt-0', depth: 0.5 },
];

// Elliptical radii, because a `rounded-t-full` next to a small radius makes the browser shrink the small one to nothing.
const arch = cn(
  'relative block aspect-[5/9] [border-radius:50%_50%_22px_22px/27.8%_27.8%_22px_22px] transition-transform duration-500 ease-expo group-hover:-translate-y-2 group-focus-visible:-translate-y-2',
  'after:pointer-events-none after:absolute after:inset-2.5 after:[border-radius:50%_50%_14px_14px/27.8%_27.8%_14px_14px] after:border-[1.5px] after:border-dashed after:border-current/55',
);

/**
 * The hero's shop window: paper arches with a piece hanging in each. Opening one shows its quick
 * view. The pieces sway on their threads and shift with the pointer; it is a picture, so nothing
 * in it mirrors in right-to-left languages.
 */
export function ShopWindow() {
  const t = useTranslations('product');
  const { products } = useShop();
  const { text, price } = useShopText();
  const openQuickView = useUiStore((s) => s.openQuickView);
  const root = useRef<HTMLDivElement>(null);

  useMotion(
    () => {
      const sway = () =>
        gsap.to('[data-hang]', { rotation: (i) => (i % 2 ? -1.8 : 1.8), duration: (i) => 3 + i * 0.5, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      gsap.utils.toArray<HTMLElement>('[data-arch]').forEach((el) => {
        gsap.to(el, { yPercent: -Number(el.dataset.depth) * 10, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.6 } });
      });
      return onIntroSettled((animate) => {
        if (!animate) return void sway();
        gsap.from('[data-rise]', { y: 80, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12, clearProps: 'transform,opacity' });
        gsap.from('[data-hang]', { rotation: (i) => (i % 2 ? 11 : -11), duration: 2.4, ease: 'elastic.out(1,0.35)', stagger: 0.12, onComplete: sway });
      });
    },
    { scope: root },
  );

  useMotion(
    () => {
      const el = root.current;
      if (!el) return;
      const layers = gsap.utils.toArray<HTMLElement>('[data-arch]').map((item) => {
        const target = item.querySelector('[data-pointer]');
        return {
          depth: Number(item.dataset.depth),
          x: gsap.quickTo(target, 'x', { duration: 1, ease: 'power3' }),
          y: gsap.quickTo(target, 'y', { duration: 1, ease: 'power3' }),
        };
      });
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        layers.forEach((l) => {
          l.x(-nx * l.depth * 14);
          l.y(-ny * l.depth * 10);
        });
      };
      const leave = () =>
        layers.forEach((l) => {
          l.x(0);
          l.y(0);
        });
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      return () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
      };
    },
    { scope: root, query: MOTION_FINE },
  );

  return (
    <div ref={root} dir="ltr" className="grid grid-cols-3 items-start gap-[clamp(8px,1.4vw,18px)]">
      {WINDOWS.map(({ id, yarn, tone, offset, depth }) => {
        const product = products.find((p) => p.id === id);
        const image = product?.data.colorways.find((c) => c.yarnId === yarn)?.image;
        if (!product || !image) return null;
        const name = text(product.data.name);
        return (
          <button
            key={id}
            type="button"
            data-arch
            data-depth={depth}
            aria-label={`${t('view')}: ${name}`}
            onClick={() => openQuickView(id)}
            className={cn('group grid min-w-0 gap-2.5 border-0 bg-transparent p-0 text-center', offset)}
          >
            <span data-rise className="block">
              <span className={cn(arch, TONES[tone])}>
                <span data-pointer className="absolute inset-x-[2%] top-[35%]">
                  <span data-hang className="relative block origin-[50%_-55%]">
                    <span aria-hidden className="absolute start-1/2 bottom-[90%] h-[44%] w-[1.5px] bg-current/70" />
                    <Image
                      src={image}
                      alt=""
                      width={900}
                      height={900}
                      unoptimized
                      priority
                      draggable={false}
                      className="relative h-auto w-full select-none transition-transform duration-[600ms] ease-expo group-hover:scale-105"
                    />
                  </span>
                </span>
              </span>
            </span>
            <span className="grid min-w-0 leading-tight">
              <b className="truncate text-[clamp(.78rem,1.1vw,.95rem)] font-semibold">{name}</b>
              <span className="text-[clamp(.72rem,1vw,.85rem)] text-muted tabular-nums [unicode-bidi:plaintext]">{price(product)}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
