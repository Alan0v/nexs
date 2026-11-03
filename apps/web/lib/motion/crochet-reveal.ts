import { gsap, ScrollTrigger } from './gsap';

/** Row by row, alternating direction, like working a piece of crochet. */
export function crochetOrder(els: HTMLElement[]) {
  const rtl = document.documentElement.dir === 'rtl';
  const rows: { top: number; els: HTMLElement[] }[] = [];
  els.forEach((el) => {
    const top = Math.round(el.getBoundingClientRect().top);
    let row = rows.find((r) => Math.abs(r.top - top) < 20);
    if (!row) rows.push((row = { top, els: [] }));
    row.els.push(el);
  });
  rows.sort((a, b) => a.top - b.top);
  return rows.flatMap((row, i) => {
    row.els.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    if ((i % 2 === 1) !== rtl) row.els.reverse();
    return row.els;
  });
}

export function crochetReveal(container: Element, selector: string) {
  // Hidden up front, so nothing paints at full strength and then snaps away just before it rises in.
  // The matchMedia context that calls this reverts it, so reduced motion never sees these styles.
  const from = { y: 40, opacity: 0, rotate: -1.5 };
  gsap.set(Array.from(container.querySelectorAll<HTMLElement>(selector)).filter((el) => !el.hidden), from);
  return ScrollTrigger.create({
    trigger: container,
    start: 'top 82%',
    once: true,
    onEnter: () => {
      const items = Array.from(container.querySelectorAll<HTMLElement>(selector)).filter((el) => !el.hidden);
      gsap.fromTo(
        crochetOrder(items),
        from,
        { y: 0, opacity: 1, rotate: 0, duration: 0.9, ease: 'expo.out', stagger: 0.07, clearProps: 'transform,opacity' },
      );
    },
  });
}
