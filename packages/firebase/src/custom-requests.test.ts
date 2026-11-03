import { beforeEach, describe, expect, it } from 'vitest';
import type { CustomRequestRepository } from '@nexs/core';
import { InMemoryCustomRequestRepository } from '@nexs/core/adapters';
import { openFirebase } from './app';
import { FirestoreCustomRequestRepository } from './custom-requests';
import { at, clearFirestore, emulatorUp, sampleDesign, sampleRequest } from './test-support';

function customRequestRepositoryContract(make: () => Promise<CustomRequestRepository>) {
  let repo: CustomRequestRepository;
  beforeEach(async () => {
    repo = await make();
  });

  it('finds a saved request with the same data, panels in order', async () => {
    const request = sampleRequest('CR-000001', sampleDesign(3, 20));
    await repo.save(request);
    const found = await repo.findByNumber('CR-000001');
    expect(found?.data).toEqual(request.data);
    expect(found?.data.design.panels.map((p) => p.id)).toEqual(['back', 'front', 'sleeve-left']);
  });

  it('round-trips a design whose cells run past 1 MiB', async () => {
    const design = sampleDesign(6);
    expect(design.panels.reduce((sum, p) => sum + p.cells.length, 0)).toBeGreaterThan(1024 * 1024);
    const request = sampleRequest('CR-000002', design);
    await repo.save(request);
    expect((await repo.findByNumber('CR-000002'))?.data).toEqual(request.data);
  });

  it('finds nothing for an unknown number or one that cannot name a document', async () => {
    expect(await repo.findByNumber('CR-999999')).toBeNull();
    expect(await repo.findByNumber('CR-1/2')).toBeNull();
  });

  it('numbers requests CR-dddddd, increasing, and never repeats under concurrency', async () => {
    const first = await repo.nextNumber();
    expect(first).toMatch(/^CR-\d{6}$/);
    expect(Number((await repo.nextNumber()).slice(3))).toBeGreaterThan(Number(first.slice(3)));

    const numbers = await Promise.all(Array.from({ length: 10 }, () => repo.nextNumber()));
    expect(new Set(numbers).size).toBe(10);
  }, 30_000); // contended transactions on one counter retry with backoff; the emulator can take 10 s

  it('overwrites a request saved again, including its quote', async () => {
    const request = sampleRequest('CR-000003');
    await repo.save(request);
    await repo.save(request.moveTo('reviewing', at).withQuote({ price: { amount: 210000, currency: 'IQD' } }, at));
    const found = await repo.findByNumber('CR-000003');
    expect(found?.status).toBe('quoted');
    expect(found?.data.quote).toEqual({ price: { amount: 210000, currency: 'IQD' } });
    expect(found?.data.design).toEqual(request.data.design);
  });

  it('saves a request whose optional fields are absent or undefined', async () => {
    const request = sampleRequest('CR-000004', sampleDesign(1, 8), { email: undefined });
    await repo.save(request);
    expect((await repo.findByNumber('CR-000004'))?.data).toEqual(request.data);
  });
}

describe('InMemoryCustomRequestRepository', () => {
  customRequestRepositoryContract(async () => new InMemoryCustomRequestRepository());
});

describe.skipIf(!emulatorUp)('FirestoreCustomRequestRepository', () => {
  customRequestRepositoryContract(async () => {
    await clearFirestore();
    return new FirestoreCustomRequestRepository(openFirebase().db);
  });

  it('keeps only the panels of the latest save', async () => {
    await clearFirestore();
    const repo = new FirestoreCustomRequestRepository(openFirebase().db);
    await repo.save(sampleRequest('CR-000005', sampleDesign(3, 8)));
    await repo.save(sampleRequest('CR-000005', sampleDesign(2, 8)));
    expect((await repo.findByNumber('CR-000005'))?.data.design.panels).toHaveLength(2);
  });
});
