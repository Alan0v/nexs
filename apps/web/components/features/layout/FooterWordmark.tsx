'use client';

import { useRef } from 'react';
import { WORDMARK } from '@/components/brand/Wordmark';
import { gsap } from '@/lib/motion/gsap';
import { useMotion } from '@/lib/motion/use-motion';

/** The giant faint wordmark at the foot of the page; it rises into place as the footer scrolls in. */
export function FooterWordmark() {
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
      className="pb-[3vw] text-center wordmark text-[24.5vw] leading-[1.02] whitespace-nowrap text-[color-mix(in_oklab,var(--color-snow)_6%,var(--color-coal))] select-none"
    >
      {WORDMARK}
    </div>
  );
}
