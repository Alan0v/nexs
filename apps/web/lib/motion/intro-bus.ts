type Listener = (animate: boolean) => void;

let settled: { animate: boolean } | null = null;
const listeners = new Set<Listener>();

/** Called once per page load when the intro curtain is done (or was skipped). */
export function introSettled(animate: boolean) {
  if (settled) return;
  settled = { animate };
  // Later, because a GSAP callback scopes selectors to its own timeline, which would hide the page from listeners.
  queueMicrotask(() => {
    listeners.forEach((fn) => fn(animate));
    listeners.clear();
  });
}

/** Runs `fn` when the intro is over; immediately if it already is. Returns an unsubscribe. */
export function onIntroSettled(fn: Listener) {
  if (settled) {
    fn(settled.animate);
    return () => {};
  }
  listeners.add(fn);
  return () => listeners.delete(fn);
}
