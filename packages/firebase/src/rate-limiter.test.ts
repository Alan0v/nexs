import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import type { RateLimiter, RateRule } from '@nexs/core';
import { InMemoryRateLimiter } from '@nexs/core/adapters';
import { openFirebase } from './app';
import { FirestoreRateLimiter } from './rate-limiter';
import { FakeClock, clearFirestore, emulatorUp } from './test-support';

const rule: RateRule = { limit: 3, windowMs: 60_000 };

async function takes(limiter: RateLimiter, key: string, n: number) {
  const results: boolean[] = [];
  for (let i = 0; i < n; i++) results.push(await limiter.take(key, rule));
  return results;
}

function rateLimiterContract(make: (clock: FakeClock) => Promise<RateLimiter>) {
  it('allows the limit, then refuses', async () => {
    const limiter = await make(new FakeClock());
    expect(await takes(limiter, randomUUID(), 5)).toEqual([true, true, true, false, false]);
  });

  it('counts each key on its own', async () => {
    const limiter = await make(new FakeClock());
    const [a, b] = [randomUUID(), randomUUID()];
    await takes(limiter, a, 3);
    expect(await limiter.take(a, rule)).toBe(false);
    expect(await limiter.take(b, rule)).toBe(true);
  });

  it('allows again once the window has passed', async () => {
    const clock = new FakeClock();
    const limiter = await make(clock);
    const key = randomUUID();
    await takes(limiter, key, 3);
    expect(await limiter.take(key, rule)).toBe(false);
    clock.advance(rule.windowMs + 1);
    expect(await takes(limiter, key, 4)).toEqual([true, true, true, false]);
  });
}

describe('InMemoryRateLimiter', () => {
  rateLimiterContract(async (clock) => new InMemoryRateLimiter(clock));
});

describe.skipIf(!emulatorUp)('FirestoreRateLimiter', () => {
  rateLimiterContract(async (clock) => {
    await clearFirestore();
    return new FirestoreRateLimiter(openFirebase().db, clock, new InMemoryRateLimiter(clock));
  });

  it('shares the count between server instances', async () => {
    await clearFirestore();
    const clock = new FakeClock();
    const { db } = openFirebase();
    const one = new FirestoreRateLimiter(db, clock, new InMemoryRateLimiter(clock));
    const two = new FirestoreRateLimiter(db, clock, new InMemoryRateLimiter(clock));
    const key = randomUUID();
    expect([await one.take(key, rule), await one.take(key, rule), await two.take(key, rule)]).toEqual([true, true, true]);
    expect(await two.take(key, rule)).toBe(false);
    expect(await one.take(key, rule)).toBe(false);
  });

  it('does not store the key in plain text', async () => {
    await clearFirestore();
    const clock = new FakeClock();
    const { db } = openFirebase();
    const key = `203.0.113.${Math.floor(Math.random() * 200)}`;
    await new FirestoreRateLimiter(db, clock, new InMemoryRateLimiter(clock)).take(key, rule);
    const docs = await db.collection('rateLimits').get();
    expect(docs.size).toBe(1);
    expect(docs.docs[0]!.id).not.toContain(key);
    expect(JSON.stringify(docs.docs[0]!.data())).not.toContain(key);
  });
});
