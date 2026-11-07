import { gsap, ScrollTrigger } from './gsap';

const DONE = 'revealed';
const WAITING = 'inset(100% 0% 0% 0%)';
const OPEN = 'inset(0% 0% 0% 0%)';

/** Marks items as already shown, so a reveal still waiting on the scroll leaves them alone. */
export function markRevealed(items: HTMLElement[]) {
  items.forEach((item) => {
    item.dataset[DONE] = '';
    gsap.set(partsOf(item), { clearProps: 'all' });
  });
}

function partsOf(item: HTMLElement) {
  const media = item.querySelector<HTMLElement>('[data-media]') ?? item;
  return [media, media.querySelector('[data-media-inner]'), item.querySelector('[data-meta]')].filter(Boolean) as HTMLElement[];
}

/**
 * Items open as they scroll in: the picture rises out of its own mask while it settles from a
 * closer crop, a row at a time. Mark the picture's frame `data-media`, what is inside it
 * `data-media-inner`, and any words `data-meta`. An item with none of them opens as a whole.
 */
export function maskReveal(container: Element, selector: string) {
  // Hidden up front, so nothing paints at full strength and then snaps away just before it opens.
  // The matchMedia context that calls this reverts it, so reduced motion never sees these styles.
  const items = Array.from(container.querySelectorAll<HTMLElement>(selector)).filter((el) => !el.hidden && !(DONE in el.dataset));
  items.forEach((item) => {
    const [media, ...rest] = partsOf(item);
    gsap.set(media ?? item, { clipPath: WAITING });
    rest.forEach((part) => gsap.set(part, part.hasAttribute('data-meta') ? { y: 16, opacity: 0 } : { scale: 1.22 }));
  });

  return ScrollTrigger.batch(items, {
    start: 'top 92%',
    once: true,
    onEnter: (batch) => {
      const fresh = (batch as HTMLElement[]).filter((item) => !(DONE in item.dataset));
      fresh.forEach((item, i) => {
        item.dataset[DONE] = '';
        const [media, ...rest] = partsOf(item);
        const delay = i * 0.09;
        gsap.to(media ?? item, { clipPath: OPEN, duration: 1.3, ease: 'power4.inOut', delay, clearProps: 'clipPath' });
        rest.forEach((part) =>
          part.hasAttribute('data-meta')
            ? gsap.to(part, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', delay: delay + 0.55, clearProps: 'transform,opacity' })
            : gsap.to(part, { scale: 1, duration: 1.6, ease: 'power3.out', delay, clearProps: 'transform' }),
        );
      });
    },
  });
}
