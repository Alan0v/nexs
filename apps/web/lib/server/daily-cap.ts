import 'server-only';

const today = { day: '', used: 0 };

/**
 * Takes one of `cap` slots for the current UTC day, or returns false when they are used up.
 * It is a cost brake for the paid AI calls, so it counts per server process, not per shopper;
 * with several instances the real ceiling is cap times the instance count.
 */
export function takeDailySlot(cap: number, now = new Date()): boolean {
  const day = now.toISOString().slice(0, 10);
  if (today.day !== day) {
    today.day = day;
    today.used = 0;
  }
  if (today.used >= cap) return false;
  today.used++;
  return true;
}
