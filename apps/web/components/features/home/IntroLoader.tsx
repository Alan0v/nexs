'use client';

import { useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Knot } from '@/components/brand/Knot';
import { drawKnot, prefersReducedMotion } from '@/lib/motion/draw-knot';
import { gsap, useGSAP } from '@/lib/motion/gsap';
import { introSettled } from '@/lib/motion/intro-bus';

const SEEN_KEY = 'nexs-intro';
const SAFETY_MS = 5000;

function alreadySeen() {
  try {
    return sessionStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    sessionStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Without sessionStorage the intro simply plays again next time.
  }
}

/**
 * First visit of a session: the knot draws itself on a coal curtain, the curtain lifts, and the
 * hero animates in. The curtain is rendered hidden, so the page is complete without JavaScript, and
 * a 5 second timeout removes it even if animation frames never run (background tab, throttled device).
 */
export function IntroLoader() {
  const t = useTranslations('hero');
  const curtain = useRef<HTMLDivElement>(null);
  const knot = useRef<SVGSVGElement>(null);
  const count = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const el = curtain.current;
      const svg = knot.current;
      if (!el || !svg) return;
      if (prefersReducedMotion()) {
        introSettled(false);
        return;
      }
      if (alreadySeen()) {
        introSettled(true);
        return;
      }

      el.hidden = false;
      const tick = { v: 0 };
      const finish = (animate: boolean) => {
        window.clearTimeout(safety);
        el.hidden = true;
        markSeen();
        introSettled(animate);
      };
      const safety = window.setTimeout(() => finish(false), SAFETY_MS);

      gsap
        .timeline({ onComplete: () => finish(true) })
        .add(drawKnot(svg), 0)
        .to(
          tick,
          {
            v: 100,
            duration: 1.7,
            ease: 'power2.inOut',
            onUpdate: () => {
              if (count.current) count.current.textContent = String(Math.round(tick.v)).padStart(3, '0');
            },
          },
          0,
        )
        .to(svg, { scale: 0.8, opacity: 0, duration: 0.45, ease: 'power2.in' }, 2.0)
        .to(el, { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, 2.15)
        .call(() => introSettled(true), undefined, 2.5);

      return () => window.clearTimeout(safety);
    },
    { scope: curtain },
  );

  return (
    <div
      ref={curtain}
      hidden
      aria-hidden="true"
      data-testid="intro"
      className="fixed inset-0 z-[100] grid place-items-center bg-coal [perspective:900px]"
    >
      <Knot ref={knot} className="size-[min(32vmin,220px)] text-snow" />
      <div className="label-mono absolute inset-x-[max(16px,env(safe-area-inset-left,0px))] bottom-[calc(env(safe-area-inset-bottom,0px)+28px)] flex justify-between text-snow/70">
        <span>{t('chip')}</span>
        <span ref={count}>000</span>
      </div>
    </div>
  );
}
