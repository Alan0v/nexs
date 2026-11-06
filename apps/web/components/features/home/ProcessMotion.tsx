'use client';

import { useRef, type ReactNode } from 'react';
import { gsap } from '@/lib/motion/gsap';
import { useMotion } from '@/lib/motion/use-motion';

/**
 * Wraps the process steps and the red thread running behind them. The steps rise in, and the
 * thread is drawn as the section scrolls past. Hidden under 900px, where steps stack.
 */
export function ProcessMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const thread = useRef<SVGPathElement>(null);

  useMotion(
    () => {
      gsap.from('[data-step]', {
        y: 50,
        opacity: 0,
        duration: 1,
        ease: 'expo.out',
        stagger: 0.12,
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: root.current, start: 'top 80%', once: true },
      });
      gsap.set(thread.current, { strokeDasharray: '1 1', attr: { 'stroke-dashoffset': 1 } });
      gsap.to(thread.current, {
        attr: { 'stroke-dashoffset': 0 },
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top 85%', end: 'bottom 45%', scrub: 1 },
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="relative grid grid-cols-3 gap-5 max-[900px]:grid-cols-1">
      <svg
        viewBox="0 0 1200 200"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-10 h-[200px] w-full overflow-visible max-[900px]:hidden rtl:-scale-x-100"
      >
        <path
          ref={thread}
          // Set in markup, not by GSAP: reverting a GSAP-set attribute on leaving the page wrote an empty one.
          pathLength={1}
          fill="none"
          stroke="var(--color-rose)"
          strokeWidth={2.5}
          strokeLinecap="round"
          d="M-20 120 C 160 20 300 200 420 110 S 700 10 820 110 S 1080 210 1220 80"
        />
      </svg>
      {children}
    </div>
  );
}
