import { gsap, useGSAP } from './gsap';

export const MOTION_OK = '(prefers-reduced-motion: no-preference)';
export const MOTION_FINE = '(prefers-reduced-motion: no-preference) and (pointer: fine)';

type Config = { scope?: React.RefObject<Element | null>; dependencies?: unknown[]; query?: string };

/**
 * Runs `setup` inside a GSAP context only while the media query matches (by default: the shopper
 * has not asked for reduced motion). Everything it creates is reverted on unmount or query change.
 */
export function useMotion(setup: () => void | (() => void), { scope, dependencies, query = MOTION_OK }: Config = {}) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia(scope?.current ?? undefined);
      mm.add(query, () => setup());
      return () => mm.revert();
    },
    // Never undefined: useGSAP takes a present but empty key to mean "run after every render".
    { scope, dependencies: dependencies ?? [], revertOnUpdate: true },
  );
}

export function motionAllowed() {
  return typeof window !== 'undefined' && window.matchMedia(MOTION_OK).matches;
}
