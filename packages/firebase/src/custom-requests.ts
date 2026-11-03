import type { Firestore } from 'firebase-admin/firestore';
import { CustomRequest, type CustomRequestData, type CustomRequestRepository } from '@nexs/core';
import { isDocumentId, nextCount, padNumber, plain } from './documents';

type Panel = CustomRequestData['design']['panels'][number];

/**
 * Requests in `customRequests/{number}`. A design's stitches can run past Firestore's 1 MiB
 * document limit (six panels of up to 400k characters each), so each panel's cells get their own
 * document in `panels/{panelId}` and the request keeps the rest.
 */
export class FirestoreCustomRequestRepository implements CustomRequestRepository {
  constructor(private readonly db: Firestore) {}

  private doc(number: string) {
    return this.db.collection('customRequests').doc(number);
  }

  async save(request: CustomRequest) {
    const { design, ...rest } = plain(request.data);
    const ref = this.doc(request.number);
    const batch = this.db.batch();
    batch.set(ref, { ...rest, design: { ...design, panels: design.panels.map(({ cells: _cells, ...meta }) => meta) } });
    for (const panel of design.panels) batch.set(ref.collection('panels').doc(panel.id), { cells: panel.cells });
    await batch.commit();
  }

  async findByNumber(number: string) {
    if (!isDocumentId(number)) return null;
    const ref = this.doc(number);
    const [snap, panels] = await Promise.all([ref.get(), ref.collection('panels').get()]);
    if (!snap.exists) return null;

    const cells = new Map(panels.docs.map((d) => [d.id, d.get('cells') as string]));
    const data = snap.data() as Omit<CustomRequestData, 'design'> & { design: Omit<CustomRequestData['design'], 'panels'> & { panels: Omit<Panel, 'cells'>[] } };
    return CustomRequest.fromData({ ...data, design: { ...data.design, panels: data.design.panels.map((p) => ({ ...p, cells: cells.get(p.id) })) } });
  }

  async nextNumber() {
    return `CR-${padNumber(await nextCount(this.db, 'customRequests'))}`;
  }
}
