'use client';

import { useRef, type ReactNode } from 'react';
import { gsap } from '@/lib/motion/gsap';
import { onIntroSettled } from '@/lib/motion/intro-bus';
import { useMotion } from '@/lib/motion/use-motion';

/**
 * Wraps the hero text. The words of the `h1` (marked `data-word`) and the rest of the copy rise in
 * once the intro is over. Without motion, or if the intro timed out, nothing is hidden or moved.
 */
export function HeroCopy({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useMotion(
    () =>
      onIntroSettled((animate) => {
        const el = ref.current;
        if (!animate || !el) return;
        const words = el.querySelectorAll('[data-word]');
        const rest = Array.from(el.children).filter((child) => child.tagName !== 'H1');
        const tweens = [
          gsap.fromTo(words, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: 0.05, clearProps: 'transform,opacity' }),
          gsap.fromTo(rest, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.08, delay: 0.25, clearProps: 'transform,opacity' }),
        ];
        window.setTimeout(() => {
          if (tweens.some((tween) => tween.progress() < 1)) gsap.set([...words, ...rest], { clearProps: 'transform,opacity' });
        }, 4000);
      }),
    { scope: ref },
  );

  return (
    <div ref={ref} className="grid min-w-0 gap-[22px]">
      {children}
    </div>
  );
}
