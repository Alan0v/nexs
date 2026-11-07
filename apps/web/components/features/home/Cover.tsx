'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { preload } from 'react-dom';
import { useTranslations } from 'next-intl';
import type { Product } from '@nexs/core';
import { ArrowIcon } from '@/components/ui/icons';
import { useShop } from '@/components/features/shop/ShopProvider';
import { KNOT_CENTRE, KNOT_GUIDES } from '@/components/brand/knot-paths';
import { gsap } from '@/lib/motion/gsap';
import { onIntroSettled } from '@/lib/motion/intro-bus';
import { MOTION_FINE, motionAllowed, useMotion } from '@/lib/motion/use-motion';
import { coverColours } from '@/lib/shop/cover-colours';
import cutouts from '@/lib/shop/hero-cutouts.json';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useUiStore } from '@/lib/stores/ui-store';

type Issue = {
  product: Product;
  colorwayId: string;
  /** The cut-out, or the colourway's own photo when no cut-out has been made yet. */
  src: string;
  small: string;
  cutout: boolean;
  ratio: number;
  stage: string;
  ink: string;
};

const MASTHEAD = ['N', 'E', 'X', 'Ş'];
const HOLD_SECONDS = 6;
/** How long the knot takes to open the next cover. */
const OPEN_SECONDS = 1.35;
const PORTRAIT = 3 / 4;

/**
 * The next cover opens through the knot: its three lobe circles, from the logo's own construction,
 * grown until they overlap into one solid trefoil. With lobes this large the trefoil always holds a
 * full circle of INNER_REACH units around its centre, so it is scaled until that circle covers the
 * cover's farthest corner, and turns a third of a way round as it grows, ending as it began.
 */
const LOBE_REACH = 58;
const INNER_REACH = 63.6;
const KNOT_TURN = 120;

/** The trefoil as a clip path in the cover's pixels: three circles drawn the same way round, so they join. */
function knotPath(x: number, y: number, scale: number, turn: number) {
  const angle = (turn * Math.PI) / 180;
  const r = LOBE_REACH * scale;
  return KNOT_GUIDES.lobes
    .map((lobe) => {
      const dx = lobe.x - KNOT_CENTRE.x;
      const dy = lobe.y - KNOT_CENTRE.y;
      const cx = x + (dx * Math.cos(angle) - dy * Math.sin(angle)) * scale;
      const cy = y + (dx * Math.sin(angle) + dy * Math.cos(angle)) * scale;
      return `M${(cx - r).toFixed(1)} ${cy.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z`;
    })
    .join('');
}

function knotTransform(x: number, y: number, scale: number, turn: number) {
  return `translate(${x} ${y}) rotate(${turn}) scale(${scale}) translate(${-KNOT_CENTRE.x} ${-KNOT_CENTRE.y})`;
}

function KnotLobes(props: { className?: string }) {
  return (
    <>
      {KNOT_GUIDES.lobes.map((lobe) => (
        <circle key={`${lobe.x}-${lobe.y}`} cx={lobe.x} cy={lobe.y} r={LOBE_REACH} {...props} />
      ))}
    </>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');
const pieceWidth = (entry: Issue) => `min(var(--w), calc(var(--h) * ${entry.ratio.toFixed(4)}))`;

/** The pieces the admin has put on the cover, in their order, each with its colours worked out. */
function useIssues(): Issue[] {
  const { products, yarnById } = useShop();
  return useMemo(() => {
    const picked = products
      .filter((p) => p.data.spotlight && p.isPurchasable)
      .sort((a, b) => a.data.spotlight!.order - b.data.spotlight!.order)
      .flatMap((product) => {
        const colorway = product.data.colorways.find((c) => c.id === product.data.spotlight!.colorwayId);
        return colorway ? [{ product, colorway }] : [];
      });
    const colours = coverColours(picked.map(({ colorway }) => yarnById.get(colorway.yarnId)?.hex ?? '#888888'));
    return picked.map(({ product, colorway }, i) => {
      const ratio = (cutouts as Record<string, number>)[`${product.id}/${colorway.yarnId}`];
      const file = `/photos/hero/${product.id}-${colorway.yarnId}`;
      const photo = colorway.image ?? '';
      return {
        product,
        colorwayId: colorway.id,
        src: ratio ? `${file}.webp` : photo,
        small: ratio ? `${file}-small.webp` : photo.replace('.webp', '-480.webp'),
        cutout: Boolean(ratio),
        ratio: ratio ?? PORTRAIT,
        ...colours[i]!,
      };
    });
  }, [products, yarnById]);
}

function Masthead({ letterAttr }: { letterAttr: string }) {
  return (
    <div dir="ltr" className="wordmark flex justify-center gap-[.02em] px-[max(14px,1.6vw)] text-[min(35.5vw,54svh)] leading-[.82] tracking-normal">
      {MASTHEAD.map((letter) => (
        <span key={letter} className="block [clip-path:inset(-2%_-20%_-45%_-20%)]">
          <span {...{ [letterAttr]: '' }} className="block">
            {letter}
          </span>
        </span>
      ))}
    </div>
  );
}

/**
 * Every piece, one above the other; only the one on show is visible. It stays flat on purpose: a 3D
 * turn makes the browser paint the photo as a texture, which softens it.
 */
function Stand({ issues, shown, layerAttr, hidden = false }: { issues: Issue[]; shown: number | null; layerAttr: string; hidden?: boolean }) {
  return (
    <div data-stand dir="ltr" className="pointer-events-none absolute inset-x-0 top-[clamp(40px,9vh,84px)] h-[var(--h)] max-[760px]:top-[15vw]">
      <div data-tilt className="relative h-full w-full">
        {issues.map((entry, i) => (
          <div
            key={entry.product.id}
            {...{ [layerAttr]: '' }}
            data-active={i === shown ? '' : undefined}
            // Which piece shows is GSAP's call after the first paint, so a render mid-change can't swap it early.
            className={`absolute top-0 left-1/2 -ml-[calc(var(--pw)/2)] w-[var(--pw)] ${i === 0 && !hidden ? '' : 'invisible'} ${entry.cutout ? '' : 'overflow-hidden rounded-2xl'}`}
            style={{ '--pw': pieceWidth(entry), aspectRatio: entry.ratio } as CSSProperties}
          >
            <span
              className="absolute inset-0 bg-cover bg-center bg-no-repeat [background-image:var(--wide)] max-[760px]:[background-image:var(--small)]"
              style={{ '--wide': `url(${entry.src})`, '--small': `url(${entry.small})` } as CSSProperties}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

type Props = {
  /** The title and calls to action, set in the cover's lower corner. */
  children: ReactNode;
};

/**
 * The home hero is a magazine cover: the name as a masthead, the piece standing in front of it on
 * a colour field. Every few seconds the next cover opens through the knot from where the piece
 * hangs, led by its construction lines like the opening film: its colour, its masthead and its piece
 * together. Colours are set by GSAP only, never by React, so a render can't paint the old cover back.
 */
export function Cover({ children }: Props) {
  const t = useTranslations('hero');
  const product = useTranslations('product');
  const { text, price } = useShopText();
  const openQuickView = useUiStore((s) => s.openQuickView);
  const issues = useIssues();
  const root = useRef<HTMLElement>(null);
  const [at, setAt] = useState(0);
  const change = useRef<(next: number) => void>(() => {});

  const first = issues[0];
  if (first) preload(first.src, { as: 'image', fetchPriority: 'high' });

  const go = useCallback(
    (next: number) => {
      if (issues.length < 2) return;
      change.current((next + issues.length) % issues.length);
    },
    [issues.length],
  );

  const swap = useCallback(
    (next: number) => {
      const el = root.current;
      const target = issues[next];
      if (!el || !target) return;
      el.style.setProperty('--stage', target.stage);
      el.style.setProperty('--ink', target.ink);
      el.style.setProperty('--copy-stage', target.stage);
      el.style.setProperty('--copy-ink', target.ink);
      el.querySelectorAll<HTMLElement>('[data-issue]').forEach((layer, i) => {
        layer.style.visibility = i === next ? 'visible' : 'hidden';
      });
      setAt(next);
    },
    [issues],
  );

  // Without motion a change is a plain swap. With motion the setup below owns `change`, and it runs
  // first (a layout effect), so this must not overwrite it.
  useEffect(() => {
    if (!motionAllowed()) change.current = swap;
  }, [swap]);

  useMotion(
    () => {
      const el = root.current;
      if (!el || issues.length === 0) return;
      const layers = gsap.utils.toArray<HTMLElement>('[data-issue]', el);
      const nextLayers = gsap.utils.toArray<HTMLElement>('[data-next-issue]', el);
      const reveal = el.querySelector<HTMLElement>('[data-reveal]');
      const ring = el.querySelector<SVGSVGElement>('[data-ring]');
      const lines = el.querySelector('[data-knot-lines]');
      const bar = el.querySelector('[data-hold]');
      let current = 0;
      let busy = false;
      let queued: number | null = null;
      let looking = false;
      let running: gsap.core.Timeline | null = null;

      const hold = gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: HOLD_SECONDS, ease: 'none', paused: true, onComplete: () => change.current((current + 1) % issues.length) });
      const resume = () => {
        if (busy || looking || document.hidden) return;
        if (hold.progress() >= 1) hold.restart();
        else hold.play();
      };

      /** Where the piece hangs, and the distance from there to the farthest corner. */
      const origin = () => {
        const box = el.getBoundingClientRect();
        const piece = layers[current]?.getBoundingClientRect();
        const x = piece ? piece.left + piece.width / 2 - box.left : box.width / 2;
        const y = piece ? piece.top + piece.height * 0.42 - box.top : box.height / 2;
        const far = Math.max(...[0, box.width].flatMap((cx) => [0, box.height].map((cy) => Math.hypot(cx - x, cy - y))));
        return { x, y, far };
      };

      change.current = (next) => {
        if (next === current) return;
        if (busy) {
          queued = next;
          return;
        }
        busy = true;
        hold.pause();
        const target = issues[next]!;
        const arriving = nextLayers[next];
        const { x, y, far } = origin();
        const opening = { scale: 0, turn: 0 };
        const full = (far / INNER_REACH) * 1.04;
        const draw = () => {
          // A path, rebuilt each frame: browsers repaint it every time, which a referenced <clipPath> they don't.
          if (reveal) reveal.style.clipPath = `path('${knotPath(x, y, opening.scale, opening.turn)}')`;
          // The drawn lines run a little ahead of the opening, like the construction in the loader.
          lines?.setAttribute('transform', knotTransform(x, y, opening.scale * 1.05 + 0.02, opening.turn - 8));
        };

        el.style.setProperty('--next-stage', target.stage);
        el.style.setProperty('--next-ink', target.ink);
        gsap.set(nextLayers, { visibility: (i) => (i === next ? 'visible' : 'hidden') });
        draw();
        gsap.set([reveal, ring], { visibility: 'visible' });
        gsap.set(ring, { opacity: 1 });

        running = gsap
          .timeline({
            onComplete: () => {
              // One synchronous step: the cover underneath becomes the new one, then the circle is
              // put away. Both land in the same frame, so nothing old shows through.
              swap(next);
              gsap.set([reveal, ring], { visibility: 'hidden' });
              gsap.set(nextLayers, { visibility: 'hidden', clearProps: 'transform' });
              current = next;
              busy = false;
              running = null;
              if (queued !== null && queued !== current) {
                const again = queued;
                queued = null;
                change.current(again);
                return;
              }
              queued = null;
              hold.restart();
              if (looking || document.hidden) hold.pause();
            },
          })
          // The knot opens from where the piece hangs, turning as it grows, its lines just ahead...
          .to(opening, { scale: full, turn: KNOT_TURN, duration: OPEN_SECONDS, ease: 'power3.inOut', onUpdate: draw }, 0)
          .to(ring, { opacity: 0, duration: 0.4, ease: 'none' }, OPEN_SECONDS - 0.45)
          // ...and inside it the next cover settles into place, a touch further back than it starts.
          .fromTo(arriving ?? [], { scale: 1.05, y: 14 }, { scale: 1, y: 0, duration: OPEN_SECONDS + 0.3, ease: 'expo.out' }, 0)
          .fromTo(reveal?.querySelectorAll('[data-reveal-letter]') ?? [], { yPercent: 22 }, { yPercent: 0, duration: OPEN_SECONDS, ease: 'expo.out', stagger: 0.05 }, 0.08)
          // The words change colour as the knot reaches the corners they sit in.
          .call(
            () => {
              el.style.setProperty('--copy-stage', target.stage);
              el.style.setProperty('--copy-ink', target.ink);
              setAt(next);
            },
            [],
            0.5,
          );
      };

      const stopIntro = onIntroSettled((animate) => {
        if (animate) {
          gsap.fromTo(el.querySelectorAll('[data-letter]'), { yPercent: 104 }, { yPercent: 0, duration: 1.5, ease: 'expo.out', stagger: 0.07, clearProps: 'transform' });
          gsap.fromTo(layers[0] ?? [], { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.12 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.6, ease: 'power4.inOut', delay: 0.2, clearProps: 'clipPath,transform' });
          gsap.fromTo(el.querySelectorAll('[data-rise]'), { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: 0.07, delay: 0.7, clearProps: 'transform,opacity', onComplete: resume });
        } else resume();
      });

      gsap.to(el.querySelectorAll('[data-masthead]'), { yPercent: 16, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to(el.querySelectorAll('[data-stand]'), { yPercent: -9, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } });

      // The cover only waits while someone is looking at the piece itself, or the tab is away.
      const look = (event: Event) => {
        looking = (event as CustomEvent<boolean>).detail;
        if (looking) hold.pause();
        else resume();
      };
      const visible = () => (document.hidden ? hold.pause() : resume());
      el.addEventListener('nx-look', look);
      document.addEventListener('visibilitychange', visible);

      return () => {
        stopIntro?.();
        change.current = swap;
        running?.kill();
        hold.kill();
        el.removeEventListener('nx-look', look);
        document.removeEventListener('visibilitychange', visible);
      };
    },
    { scope: root, dependencies: [issues, swap] },
  );

  useMotion(
    () => {
      const el = root.current;
      if (!el) return;
      // The open circle carries its own copy of the piece and the name, so both move together.
      const tilts = el.querySelectorAll('[data-tilt]');
      const stand = {
        x: gsap.quickTo(tilts, 'x', { duration: 1.4, ease: 'power3' }),
        y: gsap.quickTo(tilts, 'y', { duration: 1.4, ease: 'power3' }),
      };
      const letters = gsap.quickTo(el.querySelectorAll('[data-letters]'), 'x', { duration: 1.8, ease: 'power3' });
      const dot = el.querySelector<HTMLElement>('[data-cursor]');
      const follow = { x: gsap.quickTo(dot, 'x', { duration: 0.45, ease: 'power3' }), y: gsap.quickTo(dot, 'y', { duration: 0.45, ease: 'power3' }) };
      let over = false;

      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        stand.x(nx * 26);
        stand.y(ny * 16);
        letters(-nx * 22);
        follow.x(e.clientX - r.left);
        follow.y(e.clientY - r.top);
        // The piece's own box, so the whole garment counts, not the space beside it.
        const piece = el.querySelector('[data-issue][data-active]')?.getBoundingClientRect();
        const inside = Boolean(piece && e.clientX >= piece.left && e.clientX <= piece.right && e.clientY >= piece.top && e.clientY <= piece.bottom);
        if (inside === over) return;
        over = inside;
        gsap.to(dot, { scale: inside ? 1 : 0, duration: 0.5, ease: 'expo.out' });
        el.dispatchEvent(new CustomEvent('nx-look', { detail: inside }));
      };
      const leave = () => {
        if (!over) return;
        over = false;
        gsap.to(dot, { scale: 0, duration: 0.5, ease: 'expo.out' });
        el.dispatchEvent(new CustomEvent('nx-look', { detail: false }));
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      return () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
      };
    },
    { scope: root, query: MOTION_FINE },
  );

  // A thumb moves the cover along too: a sideways flick is a page turn.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let startX = 0;
    let startY = 0;
    const down = (e: TouchEvent) => {
      startX = e.touches[0]?.clientX ?? 0;
      startY = e.touches[0]?.clientY ?? 0;
    };
    const up = (e: TouchEvent) => {
      const dx = (e.changedTouches[0]?.clientX ?? 0) - startX;
      const dy = (e.changedTouches[0]?.clientY ?? 0) - startY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) go(at + (dx < 0 ? 1 : -1));
    };
    el.addEventListener('touchstart', down, { passive: true });
    el.addEventListener('touchend', up, { passive: true });
    return () => {
      el.removeEventListener('touchstart', down);
      el.removeEventListener('touchend', up);
    };
  }, [go, at]);

  if (!first) return null;
  const issue = issues[at] ?? first;
  const name = text(issue.product.data.name);
  const open = () => openQuickView(issue.product.id, issue.colorwayId);
  // Set once, from the first cover. After that only GSAP changes these, so a render can't undo them.
  const initial = { '--stage': first.stage, '--ink': first.ink, '--copy-stage': first.stage, '--copy-ink': first.ink, '--next-stage': first.stage, '--next-ink': first.ink } as CSSProperties;

  return (
    <section
      ref={root}
      data-testid="cover"
      className="relative isolate grid overflow-clip bg-[var(--stage)] text-[var(--copy-ink)] [--h:calc(max(620px,100svh-105px)-clamp(40px,9vh,84px)-clamp(20px,5vh,56px))] [--w:37vw] min-[761px]:h-[max(620px,calc(100svh-105px))] max-[760px]:min-h-[calc(100svh-105px)] max-[760px]:[--h:46svh] max-[760px]:[--w:84vw]"
      style={initial}
    >
      {/* The name, set behind the piece. Decorative: the logo already names the shop. */}
      <div data-masthead aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[clamp(10px,2.4vh,26px)] text-[var(--ink)] select-none">
        <div data-letters>
          <Masthead letterAttr="data-letter" />
        </div>
      </div>

      <Stand issues={issues} shown={at} layerAttr="data-issue" />

      {/* The next cover, whole, opened through the knot during a change. */}
      <div data-reveal aria-hidden="true" className="pointer-events-none invisible absolute inset-0 bg-[var(--next-stage)] text-[var(--next-ink)] select-none">
        <div data-masthead className="absolute inset-x-0 top-[clamp(10px,2.4vh,26px)]">
          <div data-letters>
            <Masthead letterAttr="data-reveal-letter" />
          </div>
        </div>
        <Stand issues={issues} shown={null} layerAttr="data-next-issue" hidden />
      </div>
      <svg data-ring aria-hidden="true" className="pointer-events-none invisible absolute inset-0 size-full overflow-visible">
        <g data-knot-lines transform="scale(0)">
          <KnotLobes className="fill-none stroke-[var(--ink)] [stroke-width:1px] [vector-effect:non-scaling-stroke]" />
        </g>
      </svg>

      <button
        type="button"
        aria-label={`${product('view')}: ${name}`}
        data-stand-button
        onClick={open}
        className="absolute top-[clamp(40px,9vh,84px)] start-1/2 -ms-[calc(var(--pw)/2)] w-[var(--pw)] cursor-pointer border-0 bg-transparent p-0 max-[760px]:top-[15vw]"
        style={{ '--pw': pieceWidth(issue), aspectRatio: issue.ratio } as CSSProperties}
      />

      <div className="relative z-10 mt-auto flex items-end justify-between gap-8 p-[max(16px,2vw)] pb-[clamp(16px,3.4vh,34px)] max-[760px]:mt-[calc(15vw+46svh)] max-[760px]:flex-col max-[760px]:items-stretch max-[760px]:gap-5 max-[760px]:pt-4">
        <div className="grid max-w-[min(30vw,430px)] justify-items-start gap-3.5 transition-colors duration-500 max-[1100px]:max-w-[38vw] max-[760px]:max-w-none">{children}</div>
        <div data-rise className="grid min-w-[min(22vw,250px)] gap-3 max-[760px]:min-w-0">
          <div className="flex items-baseline justify-between gap-6 font-mono text-[.8rem] font-semibold tabular-nums">
            <span dir="ltr">
              {pad(at + 1)} / {pad(issues.length)}
            </span>
            <span className="relative block h-px flex-1 self-center bg-[color-mix(in_oklab,var(--copy-ink)_30%,transparent)]">
              <span data-hold className="absolute inset-0 block origin-left bg-[var(--copy-ink)] rtl:origin-right" />
            </span>
          </div>
          <button type="button" onClick={open} className="grid cursor-pointer justify-items-start border-0 bg-transparent p-0 text-start text-inherit">
            <span key={at} className="block overflow-hidden">
              <span className="nx-line block font-latin text-[1.3rem] leading-tight font-semibold tracking-[-0.02em]">{name}</span>
            </span>
            <span key={`price-${at}`} className="block overflow-hidden">
              <span className="nx-line block text-[.95rem] font-semibold tabular-nums [animation-delay:60ms] [unicode-bidi:plaintext]">{price(issue.product)}</span>
            </span>
          </button>
          <div className="flex gap-2 max-[760px]:absolute max-[760px]:end-[max(16px,2vw)] max-[760px]:bottom-4">
            {[
              { label: t('previous'), step: -1, flip: true },
              { label: t('next'), step: 1, flip: false },
            ].map(({ label, step, flip }) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                onClick={() => go(at + step)}
                className="grid size-11 cursor-pointer place-items-center rounded-full border-[1.5px] border-[color-mix(in_oklab,var(--copy-ink)_55%,transparent)] bg-transparent text-inherit transition-colors duration-300 hover:bg-[var(--copy-ink)] hover:text-[var(--copy-stage)]"
              >
                <ArrowIcon className={`size-[18px] ${flip ? 'rotate-180' : ''}`} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <span
        data-cursor
        aria-hidden="true"
        dir="ltr"
        className="pointer-events-none absolute start-0 top-0 z-20 -ms-11 -mt-11 grid size-22 scale-0 place-items-center rounded-full bg-[var(--copy-ink)] text-[.8rem] font-semibold text-[var(--copy-stage)] max-[900px]:hidden"
      >
        {product('view')}
      </span>
    </section>
  );
}
