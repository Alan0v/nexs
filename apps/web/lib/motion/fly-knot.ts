import { gsap } from './gsap';
import { motionAllowed } from './use-motion';

const KNOT_SOURCE = '[data-knot-source]';
const BAG_BUTTON = '[data-bag-button]';

/** A knot (cloned from the logo) flies from `from` into the bag button, then `onDone` runs. */
export function flyKnotToBag(from: Element, onDone: () => void) {
  const bag = document.querySelector(BAG_BUTTON);
  const source = document.querySelector(KNOT_SOURCE);
  if (!bag || !source || !motionAllowed()) {
    onDone();
    return;
  }

  const a = from.getBoundingClientRect();
  const b = bag.getBoundingClientRect();
  const knot = source.cloneNode(true) as SVGElement;
  knot.setAttribute('class', 'size-full');
  const fly = document.createElement('div');
  fly.className = 'pointer-events-none fixed z-[95] size-[34px] text-rose';
  fly.append(knot);
  document.body.append(fly);

  const startX = a.left + a.width / 2;
  const startY = a.top + a.height / 2;
  gsap.set(fly, { left: startX - 17, top: startY - 17 });
  gsap
    .timeline({
      onComplete: () => {
        fly.remove();
        onDone();
      },
    })
    .to(fly, { x: b.left + b.width / 2 - startX, duration: 0.75, ease: 'power2.inOut' }, 0)
    .to(fly, { y: b.top + b.height / 2 - startY, duration: 0.75, ease: 'back.in(1.6)' }, 0)
    .to(fly, { rotation: 360, scale: 0.5, duration: 0.75, ease: 'power1.in' }, 0);
}

export function pulseBag() {
  const bag = document.querySelector(BAG_BUTTON);
  if (bag && motionAllowed()) gsap.fromTo(bag, { scale: 1 }, { scale: 1.22, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' });
}
