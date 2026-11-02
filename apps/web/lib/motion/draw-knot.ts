import { gsap } from 'gsap';

/**
 * The signature knot motion: all three strands draw together while the knot turns a third of a
 * turn (its own symmetry), tilts up out of depth and thickens as the yarn is pulled taut.
 * Works on any <Knot> element. Returns the timeline so callers can sequence after it.
 */
export function drawKnot(svg: SVGSVGElement, { duration = 2.1 }: { duration?: number } = {}) {
  const spin = svg.querySelector('.spin');
  const strands = svg.querySelectorAll('path');

  gsap.set(strands, { strokeDasharray: '1 2', strokeDashoffset: 1, strokeWidth: 5, opacity: 0 });
  gsap.set(spin, { svgOrigin: '128 128', rotation: -120, scale: 0.74 });
  gsap.set(svg, { rotationX: 38, rotationY: -18, transformPerspective: 900 });

  return gsap
    .timeline()
    .to(strands, { opacity: 1, duration: 0.06 }, 0)
    .to(strands, { strokeDashoffset: 0, duration: duration * 0.72, ease: 'expo.inOut' }, 0)
    .to(strands, { strokeWidth: 22, duration: duration * 0.86, ease: 'expo.out' }, 0)
    .to(spin, { rotation: 0, scale: 1, duration, ease: 'expo.out' }, 0)
    .to(svg, { rotationX: 0, rotationY: 0, duration, ease: 'expo.out' }, 0);
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
