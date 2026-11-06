'use client';

import { useRef } from 'react';
import { KNOT_CENTRE, KNOT_DISPLAY, KNOT_GUIDES, KNOT_VIEWBOX } from '@/components/brand/knot-paths';
import { WORDMARK } from '@/components/brand/Wordmark';
import { prefersReducedMotion } from '@/lib/motion/draw-knot';
import { gsap, useGSAP } from '@/lib/motion/gsap';
import { introSettled } from '@/lib/motion/intro-bus';

const SEEN_KEY = 'nexs-intro-seen';
const CURTAIN_ID = 'nexs-curtain';
/** While the film is being tuned it replays on every load, for the team too. Set to true to play it once a session. */
const ONCE_A_SESSION = false;
const SAFETY_MS = 6000;
/** A slow connection should not hold the curtain for long: the page is usable before every image is. */
const MAX_WAIT_MS = 2600;

/** Sits the knot a little above centre, in knot units, to leave room for the name under it. */
const KNOT_RAISE = 34;
const HAIRLINE = 0.7;
const INK = 1.1;
const AXIS_REACH = 150;
/** Each circle starts its stroke from a different side, as a compass would be set down. */
const TURNS = [0, 120, 240];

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
  if (!ONCE_A_SESSION) return;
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

/** Frames the whole screen at knot scale, so the big circles can run past the knot's own box. */
function frameKnot(svg: SVGSVGElement) {
  const unit = 256 / Math.min(0.42 * Math.min(innerWidth, innerHeight), 300);
  const width = innerWidth * unit;
  const height = innerHeight * unit;
  svg.setAttribute('viewBox', `${128 - width / 2} ${128 + KNOT_RAISE - height / 2} ${width} ${height}`);
}

const axisEnd = (deg: number, reach: number) => ({
  x: KNOT_CENTRE.x + reach * Math.cos((deg * Math.PI) / 180),
  y: KNOT_CENTRE.y + reach * Math.sin((deg * Math.PI) / 180),
});

/**
 * First visit of a session: the logo being drawn, the way a designer constructs it. Three axes are
 * ruled, the compass sets down its six circles, the nodes land where they touch, and the three
 * strands are inked along them and swell to their final weight. The guides lift away, the name
 * rises, and three sheets of paper lift off in turn. The curtain ships hidden, so the page is
 * complete without JavaScript, and `.nx-curtain` clears it by CSS alone if the app does not start.
 */
export function IntroLoader() {
  const curtain = useRef<HTMLDivElement>(null);
  const film = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      const el = curtain.current;
      const svg = film.current;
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

      frameKnot(svg);
      // Lengths are 1 through pathLength, and dashes tween as attributes because GSAP rounds CSS pixels.
      const undrawn = { strokeDasharray: '1 1', attr: { 'stroke-dashoffset': 1 } };
      const drawn = { attr: { 'stroke-dashoffset': 0 } };
      gsap.set('[data-axis], [data-lobe], [data-foil]', undrawn);
      gsap.set('[data-strand]', { ...undrawn, opacity: 0 });
      gsap.set('[data-pin], [data-node]', { transformOrigin: '50% 50%', scale: 0, opacity: 0 });
      gsap.set('[data-note]', { opacity: 0 });
      gsap.set('[data-letter]', { yPercent: 110 });
      gsap.set('[data-mark]', { autoAlpha: 1 });

      timeline
        .to('[data-axis]', { ...drawn, duration: 0.55, ease: 'power2.inOut', stagger: 0.09 }, 0.1)
        .to('[data-pin]', { scale: 1, opacity: 1, duration: 0.25, ease: 'power2.out', stagger: 0.04 }, 0.42)
        .to('[data-lobe]', { ...drawn, duration: 0.6, ease: 'power1.inOut', stagger: 0.1 }, 0.46)
        .to('[data-foil]', { ...drawn, duration: 0.7, ease: 'power1.inOut', stagger: 0.1 }, 0.72)
        .to('[data-note]', { opacity: 0.6, duration: 0.3, stagger: 0.1 }, 0.9)
        .to('[data-node]', { scale: 1, opacity: 1, duration: 0.2, ease: 'power2.out', stagger: 0.03 }, 1.12)
        .set('[data-strand]', { opacity: 1, stagger: 0.16 }, 1.24)
        .to('[data-strand]', { ...drawn, duration: 0.7, ease: 'power2.inOut', stagger: 0.16 }, 1.24)
        .to('[data-strand]', { attr: { 'stroke-width': KNOT_DISPLAY.width }, duration: 0.55, ease: 'power3.inOut', stagger: 0.07 }, 1.9)
        .to('[data-pin], [data-node], [data-note]', { opacity: 0, duration: 0.3 }, 2.05)
        .to('[data-axis], [data-lobe], [data-foil]', { opacity: 0, duration: 0.55, ease: 'power1.out' }, 2.12)
        .to('[data-letter]', { yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: 0.05 }, 2.18)
        .addPause(2.85, () => {
          if (ready) timeline.play();
        })
        .to('[data-mark]', { y: -28, opacity: 0, duration: 0.42, ease: 'power2.in' }, 2.95)
        .to('[data-sheet]', { yPercent: -100, duration: 0.95, ease: 'expo.inOut', stagger: 0.1 }, 3.15)
        .call(() => introSettled(true), undefined, 3.55);

      return () => window.clearTimeout(safety);
    },
    { scope: curtain },
  );

  const { lobes, foils, points } = KNOT_GUIDES;
  const line = { fill: 'none', stroke: 'currentColor', strokeWidth: HAIRLINE, pathLength: 1 } as const;

  return (
    <div
      ref={curtain}
      id={CURTAIN_ID}
      hidden
      suppressHydrationWarning
      aria-hidden="true"
      dir="ltr"
      data-testid="intro"
      className="nx-curtain fixed inset-0 z-[100] overflow-hidden"
    >
      {/* Coal lifts first, then rose, then gold, and the page appears from behind the last sheet. */}
      <span data-sheet className="absolute inset-0 z-[3] bg-coal" />
      <span data-sheet className="absolute inset-0 z-[2] bg-rose" />
      <span data-sheet className="absolute inset-0 z-[1] bg-gold" />
      {/* Stays invisible until the script has set its start state, or the finished logo would blink first. */}
      <div data-mark className="invisible absolute inset-0 z-[4]">
        <svg ref={film} viewBox={KNOT_VIEWBOX} overflow="visible" className="absolute inset-0 size-full text-snow">
          <g opacity=".6">
            {[90, 210, 330].map((deg) => {
              const from = axisEnd(deg, AXIS_REACH);
              const to = axisEnd(deg + 180, AXIS_REACH);
              return <line key={deg} data-axis x1={from.x} y1={from.y} x2={to.x} y2={to.y} {...line} />;
            })}
            {lobes.map((c, i) => (
              <circle key={i} data-lobe cx={c.x} cy={c.y} r={c.r} transform={`rotate(${TURNS[i]} ${c.x} ${c.y})`} {...line} />
            ))}
            {foils.map((c, i) => (
              <circle key={i} data-foil cx={c.x} cy={c.y} r={c.r} transform={`rotate(${TURNS[i]} ${c.x} ${c.y})`} {...line} />
            ))}
          </g>
          {[...lobes, ...foils].map((c, i) => (
            <circle key={i} data-pin cx={c.x} cy={c.y} r={1.5} fill="currentColor" />
          ))}
          <g className="font-mono" fill="currentColor" fontSize="6.5" letterSpacing=".6">
            <text data-note x={lobes[0]!.x + 5} y={lobes[0]!.y + 2.5}>
              {`r ${lobes[0]!.r}`}
            </text>
            <text data-note x={foils[0]!.x + 5} y={foils[0]!.y + 2.5}>
              {`r ${Math.round(foils[0]!.r)}`}
            </text>
            <text data-note x={KNOT_CENTRE.x + 5} y={KNOT_CENTRE.y - 4}>
              120°
            </text>
          </g>
          {KNOT_DISPLAY.paths.map((d) => (
            <path key={d} data-strand d={d} fill="none" stroke="currentColor" strokeWidth={INK} strokeLinecap="round" pathLength={1} />
          ))}
          {points.map((p) => (
            <rect key={`${p.x}-${p.y}`} data-node x={p.x - 2.2} y={p.y - 2.2} width={4.4} height={4.4} fill="var(--color-coal)" stroke="currentColor" strokeWidth={HAIRLINE} />
          ))}
        </svg>
        {/* Half the knot below centre, less the raise (34 of 256), then a small gap. */}
        <div className="absolute inset-x-0 top-[calc(50%+min(13vmin,92px)+clamp(16px,3.4vmin,28px))] grid justify-items-center">
          <span className="wordmark flex overflow-hidden pb-[.18em] text-[clamp(1.7rem,5.2vmin,2.5rem)] leading-[1.15] text-snow">
            {[...WORDMARK].map((letter) => (
              <span key={letter} data-letter className="inline-block">
                {letter}
              </span>
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}
