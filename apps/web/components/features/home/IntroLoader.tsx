'use client';

import { useRef } from 'react';
import { Knot } from '@/components/brand/Knot';
import { drawKnot, prefersReducedMotion } from '@/lib/motion/draw-knot';
import { gsap, useGSAP } from '@/lib/motion/gsap';
import { introSettled } from '@/lib/motion/intro-bus';

const SEEN_KEY = 'nexs-intro';
const CURTAIN_ID = 'nexs-curtain';
const SAFETY_MS = 6000;
/** A slow connection should not hold the curtain for long: the page is usable before every image is. */
const MAX_WAIT_MS = 2600;
const WORDMARK = ['N', 'e', 'x', 'ş'];

/** Runs inline right after the curtain, so it covers the very first paint of a session. */
export const INTRO_SCRIPT = `try{if(sessionStorage.getItem('${SEEN_KEY}')!=='1'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.getElementById('${CURTAIN_ID}').hidden=false}catch(e){}`;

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

/** Resolves once fonts and the page's images are in, or after MAX_WAIT_MS. */
function pageReady() {
  const loaded = new Promise<void>((resolve) => {
    if (document.readyState === 'complete') resolve();
    else window.addEventListener('load', () => resolve(), { once: true });
  });
  const limit = new Promise<void>((resolve) => window.setTimeout(resolve, MAX_WAIT_MS));
  return Promise.race([Promise.all([document.fonts.ready, loaded]), limit]);
}

/**
 * First visit of a session: the knot draws itself and the wordmark rises while the page loads, then
 * three sheets of paper lift away in turn. The curtain ships hidden, so the page is complete without
 * JavaScript; `.nx-curtain` also clears it by CSS alone if the inline script ran but the app did not.
 */
export function IntroLoader() {
  const curtain = useRef<HTMLDivElement>(null);
  const knot = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      const el = curtain.current;
      const svg = knot.current;
      if (!el || !svg) return;
      if (prefersReducedMotion() || alreadySeen()) {
        el.hidden = true;
        introSettled(false);
        return;
      }

      el.hidden = false;
      const finish = (animate: boolean) => {
        window.clearTimeout(safety);
        el.hidden = true;
        markSeen();
        introSettled(animate);
      };
      const safety = window.setTimeout(() => finish(false), SAFETY_MS);

      let ready = false;
      const timeline = gsap.timeline({ onComplete: () => finish(true) });
      void pageReady().then(() => {
        ready = true;
        if (timeline.paused()) timeline.play();
      });

      gsap.set('[data-letter]', { yPercent: 110 });
      gsap.set('[data-bar]', { scaleX: 0 });
      gsap.set('[data-mark]', { autoAlpha: 1 });
      timeline
        .add(drawKnot(svg, { duration: 1.8 }), 0)
        .to('[data-letter]', { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06 }, 0.7)
        .to('[data-bar]', { scaleX: 0.85, duration: 1.8, ease: 'power2.inOut' }, 0.1)
        .addPause(2, () => {
          if (ready) timeline.play();
        })
        .to('[data-bar]', { scaleX: 1, duration: 0.25, ease: 'power2.out' }, 2)
        .to('[data-mark]', { y: -28, opacity: 0, duration: 0.45, ease: 'power2.in' }, 2.3)
        .to('[data-sheet]', { yPercent: -100, duration: 0.95, ease: 'expo.inOut', stagger: 0.1 }, 2.55)
        .call(() => introSettled(true), undefined, 2.95);

      return () => window.clearTimeout(safety);
    },
    { scope: curtain },
  );

  return (
    <div
      ref={curtain}
      id={CURTAIN_ID}
      hidden
      suppressHydrationWarning
      aria-hidden="true"
      dir="ltr"
      data-testid="intro"
      className="nx-curtain fixed inset-0 z-[100] grid place-items-center overflow-hidden"
    >
      {/* Coal lifts first, then rose, then gold, and the page appears from behind the last sheet. */}
      <span data-sheet className="absolute inset-0 z-[3] bg-coal" />
      <span data-sheet className="absolute inset-0 z-[2] bg-rose" />
      <span data-sheet className="absolute inset-0 z-[1] bg-gold" />
      {/* Stays invisible until the script has set its start state, or the finished logo would blink first. */}
      <div data-mark className="invisible relative z-[4] grid justify-items-center gap-[clamp(14px,3vmin,24px)] [perspective:900px]">
        <Knot ref={knot} className="size-[min(34vmin,230px)] text-rose" />
        <span className="flex overflow-hidden font-latin text-[clamp(2.6rem,9vmin,4.4rem)] leading-[1.15] font-semibold tracking-[-0.03em] text-snow">
          {WORDMARK.map((letter) => (
            <span key={letter} data-letter className="inline-block">
              {letter}
            </span>
          ))}
        </span>
        <span className="relative block w-[min(44vmin,200px)] border-t-2 border-dashed border-snow/25">
          <span data-bar className="absolute inset-x-0 -top-0.5 origin-left border-t-2 border-dashed border-rose-2" />
        </span>
      </div>
    </div>
  );
}
