import { describe, expect, it } from 'vitest';
import { SIZE_PRESETS, StitchDesign, paint } from '@nexs/stitch';
import { InMemoryCatalogRepository, InMemoryCustomRequestRepository, InMemoryFileStorage } from '../adapters';
import { DomainError, type CustomRequest } from '../domain';
import { seedCategories, seedProducts, seedYarns } from '../seed/catalog';
import { CustomRequestService } from './custom-request-service';

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 4, 5, 6]);

function service() {
  let n = 0;
  const requests = new InMemoryCustomRequestRepository();
  const files = new InMemoryFileStorage();
  const svc = new CustomRequestService({
    requests,
    files,
    catalog: new InMemoryCatalogRepository({ categories: seedCategories, yarns: seedYarns, products: seedProducts }),
    notifier: { orderPlaced: async () => {}, customRequestSubmitted: async () => {} },
    clock: { now: () => new Date('2026-11-03T09:00:00Z') },
    ids: { next: () => `id-${String(++n).padStart(30, '0')}` },
  });
  return { svc, files };
}

const design = () =>
  paint(StitchDesign.create({ templateId: 'cardigan', measurements: SIZE_PRESETS.S, baseYarn: 'snow' }), 'back', [[10, 10]], { yarn: 'rose', stitch: 'bobble' }).design.toData();
const contact = { name: 'Test Shopper', phone: '0750 123 4567' };

describe('CustomRequestService', () => {
  it('stores a sniffed image and submits a request with it', async () => {
    const { svc } = service();
    const ref = await svc.addReference(PNG);
    expect(ref).toMatchObject({ contentType: 'image/png', key: expect.stringMatching(/^references\/.+\.png$/) });

    const request = await svc.submit({ design: design(), regionId: 'iraq-krg', locale: 'ckb', baseProductId: 'bobble-cardigan', referenceKeys: [ref.key], contact, notes: '  longer sleeves please  ' });
    expect(request.number).toBe('CR-000001');
    expect(request.status).toBe('submitted');
    expect(request.data.contact.phone).toBe('+9647501234567');
    expect(request.data.notes).toBe('longer sleeves please');
    expect(StitchDesign.fromData(request.data.design).cell('back', 10, 10)).toEqual({ stitch: 'bobble', yarn: 'rose' });
  });

  it('refuses files that are not images, whatever they claim', async () => {
    const { svc } = service();
    await expect(svc.addReference(new TextEncoder().encode('<script>alert(1)</script>'))).rejects.toMatchObject({ code: 'reference_type' });
    await expect(svc.addReference(new Uint8Array(5 * 1024 * 1024 + 1).fill(0xff))).rejects.toMatchObject({ code: 'reference_too_large' });
  });

  it('refuses reference keys it did not store, and tampered designs', async () => {
    const { svc } = service();
    await expect(svc.submit({ design: design(), regionId: 'iraq-krg', locale: 'en', referenceKeys: ['references/elsewhere.png'], contact })).rejects.toMatchObject({ code: 'reference_missing' });
    const bad = { ...design(), panels: [{ ...design().panels[0]!, cells: '0.0*3' }] };
    await expect(svc.submit({ design: bad, regionId: 'iraq-krg', locale: 'en', referenceKeys: [], contact })).rejects.toThrow();
  });

  it('serves a reference only with the tracking token', async () => {
    const { svc } = service();
    const ref = await svc.addReference(JPEG);
    const request = await svc.submit({ design: design(), regionId: 'turkey', locale: 'tr', referenceKeys: [ref.key], contact: { name: 'Test', phone: '0532 123 45 67' } });
    expect(await svc.reference(request.number, request.data.trackingToken, ref.key)).toMatchObject({ contentType: 'image/jpeg' });
    expect(await svc.reference(request.number, 'wrong-token-wrong-token-wrong', ref.key)).toBeNull();
    expect(await svc.track('CR-999999', request.data.trackingToken)).toBeNull();
  });
});

describe('CustomRequest status', () => {
  it('only goes through the shop review flow', async () => {
    const { svc } = service();
    let r: CustomRequest = await svc.submit({ design: design(), regionId: 'iraq-krg', locale: 'en', referenceKeys: [], contact });
    expect(() => r.moveTo('in_production', new Date())).toThrow(DomainError);
    r = r.moveTo('reviewing', new Date()).withQuote({ price: { amount: 210000, currency: 'IQD' } }, new Date());
    expect(r.status).toBe('quoted');
    expect(r.moveTo('accepted', new Date()).canMoveTo('in_production')).toBe(true);
  });
});
