import { flushSync } from 'react-dom';
import { markRevealed } from './mask-reveal';
import { gsap, ScrollTrigger } from './gsap';

/**
 * Moves a grid to its new order. Cards that stay glide to their new places, cards that go close
 * like a shutter, and cards that arrive open behind them. A change made mid-flight carries on from
 * wherever the cards are, so quick clicks never make them jump.
 */

const EASE = 'power4.inOut';
const GLIDE = 0.95;
const STAGGER = 0.022;
/** Moving cards sink a little, as if lifted off the page and set back down. */
const FLIGHT_SCALE = 0.94;
const CLOSED = 'inset(0% 0% 100% 0%)';
const WAITING = 'inset(100% 0% 0% 0%)';
const OPEN = 'inset(0% 0% 0% 0%)';

type Box = { left: number; top: number; width: number; height: number };

const shown = (stage: HTMLElement, selector: string) => Array.from(stage.querySelectorAll<HTMLElement>(selector)).filter((el) => !el.hidden);

function boxOf(el: HTMLElement, stage: DOMRect): Box {
  const r = el.getBoundingClientRect();
  return { left: r.left - stage.left, top: r.top - stage.top, width: r.width, height: r.height };
}

/** A copy of a card that plays its exit. It can't be reached or found, and it never counts as a card. */
function standIn(card: HTMLElement, box: Box) {
  const ghost = card.cloneNode(true) as HTMLElement;
  ['data-testid', 'data-card', 'data-category'].forEach((name) => ghost.removeAttribute(name));
  ghost.dataset.ghost = '';
  ghost.inert = true;
  ghost.setAttribute('aria-hidden', 'true');
  ghost.removeAttribute('style');
  Object.assign(ghost.style, { position: 'absolute', zIndex: '0', margin: '0', pointerEvents: 'none', left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
  return ghost;
}

let finish: (() => void) | null = null;

/** Ends a running change at once and tidies everything it added. Safe to call at any time. */
export function endGridShuffle() {
  finish?.();
}

/** Runs `change`, which must update the grid, and animates from the old order to the new one. */
export function shuffleGrid(stage: HTMLElement, selector: string, change: () => void) {
  const stageBox = stage.getBoundingClientRect();
  const before = shown(stage, selector);
  // Read while the cards are still in flight, so an interrupted change continues from here.
  const from = new Map(before.map((card) => [card, boxOf(card, stageBox)]));
  endGridShuffle();

  const heightBefore = stage.offsetHeight;
  const ghosts = new Map(before.map((card) => [card, standIn(card, from.get(card)!)]));

  flushSync(change);

  const after = shown(stage, selector);
  markRevealed(after);
  const heightAfter = stage.offsetHeight;
  const staying = after.filter((card) => from.has(card));
  const arriving = after.filter((card) => !from.has(card));
  const leaving = before.filter((card) => !after.includes(card)).map((card) => ghosts.get(card)!);
  leaving.forEach((ghost) => stage.append(ghost));

  const timeline = gsap.timeline({ onComplete: () => finish?.() });

  if (heightBefore !== heightAfter) timeline.fromTo(stage, { height: heightBefore }, { height: heightAfter, duration: GLIDE, ease: EASE }, 0);

  staying.forEach((card, i) => {
    const start = from.get(card)!;
    const end = boxOf(card, stageBox);
    const x = start.left - end.left;
    const y = start.top - end.top;
    if (Math.abs(x) < 1 && Math.abs(y) < 1) return;
    gsap.set(card, { position: 'relative', zIndex: 2 + i, x, y });
    const at = i * STAGGER;
    timeline.to(card, { x: 0, y: 0, duration: GLIDE, ease: EASE }, at);
    timeline.to(card, { scale: FLIGHT_SCALE, duration: GLIDE / 2, ease: 'power2.inOut', yoyo: true, repeat: 1 }, at);
  });

  leaving.forEach((ghost, i) => {
    const media = ghost.querySelector<HTMLElement>('[data-media]') ?? ghost;
    const inner = media.querySelector('[data-media-inner]');
    const meta = ghost.querySelector('[data-meta]');
    timeline.to(media, { clipPath: CLOSED, duration: 0.6, ease: EASE }, i * STAGGER);
    if (inner) timeline.to(inner, { scale: 1.12, duration: 0.6, ease: EASE }, i * STAGGER);
    if (meta) timeline.to(meta, { opacity: 0, duration: 0.25, ease: 'none' }, i * STAGGER);
  });

  const opening = leaving.length || staying.length ? 0.32 : 0;
  arriving.forEach((card, i) => {
    const media = card.querySelector<HTMLElement>('[data-media]') ?? card;
    const inner = media.querySelector('[data-media-inner]');
    const meta = card.querySelector('[data-meta]');
    const at = opening + i * 0.05;
    timeline.fromTo(media, { clipPath: WAITING }, { clipPath: OPEN, duration: 1, ease: EASE }, at);
    if (inner) timeline.fromTo(inner, { scale: 1.22 }, { scale: 1, duration: 1.2, ease: 'power3.out' }, at);
    if (meta) timeline.fromTo(meta, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out' }, at + 0.35);
  });

  const parts = after.flatMap((card) => [card, card.querySelector('[data-media]'), card.querySelector('[data-media-inner]'), card.querySelector('[data-meta]')].filter(Boolean)) as HTMLElement[];

  finish = () => {
    finish = null;
    timeline.kill();
    leaving.forEach((ghost) => ghost.remove());
    gsap.set([stage, ...parts], { clearProps: 'all' });
    ScrollTrigger.refresh();
  };
}
