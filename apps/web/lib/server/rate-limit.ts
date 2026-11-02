import 'server-only';

type Rule = { limit: number; windowMs: number };

const hits = new Map<string, number[]>();
const SWEEP_AT = 1000;

/**
 * Sliding-window limiter, in memory. Each server instance counts on its own, so this only slows
 * down casual abuse; a shared store (or the edge) has to enforce it properly once there are
 * several instances. Returns false when `key` has used up its allowance.
 */
export function allowRequest(key: string, { limit, windowMs }: Rule, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((at) => now - at < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  hits.set(key, [...recent, now]);

  // Forget keys that have gone quiet so a stream of one-off addresses cannot grow the map forever.
  if (hits.size > SWEEP_AT) {
    for (const [k, times] of hits) if (times.every((at) => now - at >= windowMs)) hits.delete(k);
  }
  return true;
}
