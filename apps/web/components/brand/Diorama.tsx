'use client';

import Image from 'next/image';
import { useRef, type ReactNode } from 'react';
import { gsap } from '@/lib/motion/gsap';
import { onIntroSettled } from '@/lib/motion/intro-bus';
import { useMotion } from '@/lib/motion/use-motion';

/** Paper layers, back to front. A higher depth moves further, which is what makes the scene read as 2.5D. */
const LAYERS = [
  { name: 'back', depth: 0.2, className: 'inset-x-[6%] top-[8%] bottom-[2%]' },
  { name: 'mid', depth: 0.55, className: 'inset-x-[6%] top-[8%] bottom-[2%]' },
  { name: 'front', depth: 1, className: 'end-[-6%] bottom-[-3%] w-[52%]' },
] as const;

/**
 * The hero paper diorama: cut-out layers that shift with the pointer and drift apart on scroll,
 * with room (children) for overlays such as the shoppable hotspot.
 */
export function Diorama({ children }: { children?: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);

  useMotion(
    () => {
      const el = frame.current;
      if (!el) return;
      const layers = gsap.utils.toArray<HTMLElement>('[data-depth]', el).map((layer) => ({
        el: layer,
        depth: Number(layer.dataset.depth),
        x: gsap.quickTo(layer, 'x', { duration: 1, ease: 'power3' }),
        y: gsap.quickTo(layer, 'y', { duration: 1, ease: 'power3' }),
      }));
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        layers.forEach((l) => {
          l.x(-nx * l.depth * 34);
          l.y(-ny * l.depth * 20);
        });
      };
      const leave = () =>
        layers.forEach((l) => {
          l.x(0);
          l.y(0);
        });
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      // yPercent, so the scroll drift and the pointer's y never fight over the same property.
      layers.forEach((l) => {
        gsap.to(l.el, { yPercent: -l.depth * 9, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: 0.6 } });
      });
      gsap.to('[data-sway]', { rotation: 1.2, transformOrigin: '50% 100%', duration: 3.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      return () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
      };
    },
    { scope: frame },
  );

  useMotion(
    () =>
      onIntroSettled((animate) => {
        if (!animate || !frame.current) return;
        gsap.fromTo(
          frame.current,
          { clipPath: 'inset(12% 12% 12% 12% round 28px)', scale: 1.04 },
          { clipPath: 'inset(0% 0% 0% 0% round 28px)', scale: 1, duration: 1.5, ease: 'expo.out', clearProps: 'clipPath,transform' },
        );
      }),
    { scope: frame },
  );

  return (
    <div
      ref={frame}
      className="relative aspect-[10/9] w-full justify-self-end overflow-hidden rounded-[28px] bg-sunk after:pointer-events-none after:absolute after:inset-3 after:rounded-[19px] after:border-[1.5px] after:border-dashed after:border-coal/30 max-[900px]:justify-self-stretch"
    >
      {LAYERS.map((layer) => (
        <div key={layer.name} data-depth={layer.depth} className={`absolute ${layer.className}`}>
          <Image
            src={`/art/hero/${layer.name}.webp`}
            alt=""
            width={856}
            height={768}
            unoptimized
            priority
            draggable={false}
            data-sway={layer.name === 'mid' ? '' : undefined}
            className="size-full select-none object-contain"
          />
        </div>
      ))}
      {children}
    </div>
  );
}
