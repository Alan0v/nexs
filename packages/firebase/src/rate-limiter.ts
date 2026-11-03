import { createHash } from 'node:crypto';
import { FieldValue, Timestamp, type Firestore } from 'firebase-admin/firestore';
import type { Clock, RateLimiter, RateRule } from '@nexs/core';

/**
 * Fixed-window counters in `rateLimits`, shared by every server instance. Each window is one
 * document, removed by the TTL policy on `expireAt` (firestore.indexes.json) once it has passed.
 *
 * `local` is checked first: a flood from one address is turned away by the instance it hits
 * without costing a Firestore read or write per request.
 */
export class FirestoreRateLimiter implements RateLimiter {
  constructor(
    private readonly db: Firestore,
    private readonly clock: Clock,
    private readonly local: RateLimiter,
  ) {}

  async take(key: string, rule: RateRule) {
    if (!(await this.local.take(key, rule))) return false;

    const window = Math.floor(this.clock.now().getTime() / rule.windowMs);
    // Keys hold client addresses; store a hash so the database never holds them in plain text.
    const id = createHash('sha256').update(`${key}|${rule.windowMs}|${window}`).digest('hex');
    const ref = this.db.collection('rateLimits').doc(id);
    // Count first, then read: no transaction, so busy keys (the shop-wide AI cap) never contend.
    // Racing callers can only see a higher count than their own, so a race refuses, never over-allows.
    await ref.set({ count: FieldValue.increment(1), expireAt: Timestamp.fromMillis((window + 1) * rule.windowMs) }, { merge: true });
    return ((await ref.get()).get('count') as number) <= rule.limit;
  }
}
