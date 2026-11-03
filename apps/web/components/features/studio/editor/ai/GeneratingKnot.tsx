'use client';

import { useRef } from 'react';
import { Knot } from '@/components/brand/Knot';
import { drawKnot, prefersReducedMotion } from '@/lib/motion/draw-knot';
import { useGSAP } from '@/lib/motion/gsap';

/**
 * The brand knot drawing itself over and over while a design is on its way. With reduced motion
 * it stays a still knot: the words beside it already say what is happening.
 */
export function GeneratingKnot() {
  const knot = useRef<SVGSVGElement>(null);

  // useGSAP reverts everything created here when the knot unmounts.
  useGSAP(
    () => {
      const svg = knot.current;
      if (!svg || prefersReducedMotion()) return;
      // A design can take longer than one draw, so the draw repeats with a short rest between.
      drawKnot(svg, { duration: 1.6 }).repeat(-1).repeatDelay(0.4);
    },
    { scope: knot },
  );

  return <Knot ref={knot} className="size-16 flex-none text-coal [perspective:600px]" />;
}
