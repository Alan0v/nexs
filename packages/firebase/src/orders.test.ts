import { beforeEach, describe, expect, it } from 'vitest';
import type { OrderRepository } from '@nexs/core';
import { InMemoryOrderRepository } from '@nexs/core/adapters';
import { openFirebase } from './app';
import { FirestoreOrderRepository } from './orders';
import { at, clearFirestore, emulatorUp, sampleOrder } from './test-support';

function orderRepositoryContract(make: () => Promise<OrderRepository>) {
  let repo: OrderRepository;
  beforeEach(async () => {
    repo = await make();
  });

  it('finds a saved order with the same data', async () => {
    const order = sampleOrder('NX-000001');
    await repo.save(order);
    expect((await repo.findByNumber('NX-000001'))?.data).toEqual(order.data);
  });

  it('finds nothing for an unknown number or one that cannot name a document', async () => {
    expect(await repo.findByNumber('NX-999999')).toBeNull();
    expect(await repo.findByNumber('NX-1/2')).toBeNull();
  });

  it('numbers orders NX-dddddd, increasing, and never repeats under concurrency', async () => {
    const first = await repo.nextNumber();
    expect(first).toMatch(/^NX-\d{6}$/);
    expect(Number((await repo.nextNumber()).slice(3))).toBeGreaterThan(Number(first.slice(3)));

    const numbers = await Promise.all(Array.from({ length: 10 }, () => repo.nextNumber()));
    expect(new Set(numbers).size).toBe(10);
  }, 30_000); // contended transactions on one counter retry with backoff; the emulator can take 10 s

  it('overwrites an order saved again', async () => {
    const order = sampleOrder('NX-000002');
    await repo.save(order);
    await repo.save(order.moveTo('confirmed', at));
    const found = await repo.findByNumber('NX-000002');
    expect(found?.status).toBe('confirmed');
    expect(found?.data.history.map((h) => h.status)).toEqual(['pending', 'confirmed']);
  });

  it('saves an order whose optional fields are absent or undefined', async () => {
    const order = sampleOrder('NX-000003', { email: undefined, address: { city: 'Erbil', line1: '100m Street 12' } });
    await repo.save(order);
    expect((await repo.findByNumber('NX-000003'))?.data).toEqual(order.data);
  });
}

describe('InMemoryOrderRepository', () => {
  orderRepositoryContract(async () => new InMemoryOrderRepository());
});

describe.skipIf(!emulatorUp)('FirestoreOrderRepository', () => {
  orderRepositoryContract(async () => {
    await clearFirestore();
    return new FirestoreOrderRepository(openFirebase().db);
  });
});
