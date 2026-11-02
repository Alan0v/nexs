'use client';

import { useRef } from 'react';
import { gsap } from '@/lib/motion/gsap';
import { useMotion } from '@/lib/motion/use-motion';

/** The giant faint wordmark at the foot of the page; it rises into place as the footer scrolls in. */
export function FooterWordmark({ children }: { children: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useMotion(
    () => {
      gsap.from(ref.current, {
        yPercent: 35,
        ease: 'none',
        scrollTrigger: { trigger: ref.current?.parentElement, start: 'top bottom', end: 'bottom bottom', scrub: true },
      });
    },
    { scope: ref },
  );

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="-mb-[5vw] text-center font-latin text-[31vw] leading-[.74] font-[750] tracking-[-0.06em] whitespace-nowrap text-[color-mix(in_oklab,var(--color-snow)_6%,var(--color-coal))] select-none"
    >
      {children}
    </div>
  );
}
