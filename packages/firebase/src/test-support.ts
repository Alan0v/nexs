import { CustomRequest, Order, type CustomRequestData, type OrderData } from '@nexs/core';
import { EMULATOR_PROJECT } from './app';

/** Firestore-backed suites run only while the emulators are up (`pnpm test:firebase`). */
export const emulatorUp = Boolean(process.env.FIRESTORE_EMULATOR_HOST);

export async function clearFirestore() {
  await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${EMULATOR_PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
}

export const at = new Date('2026-11-03T09:00:00Z');

export class FakeClock {
  constructor(private time = Date.UTC(2026, 10, 3, 10, 0, 0)) {}
  now() {
    return new Date(this.time);
  }
  advance(ms: number) {
    this.time += ms;
  }
}

export function sampleOrder(number: string, customer?: Partial<OrderData['customer']>): Order {
  const unitPrice = { amount: 165000, currency: 'IQD' } as const;
  return Order.place(
    {
      id: 'id-order-000000000000000000000001',
      number,
      trackingToken: 'tracking-token-0123456789',
      locale: 'ckb',
      regionId: 'iraq-krg',
      currency: 'IQD',
      paymentMethod: 'cash_on_delivery',
      customer: { name: 'Test Shopper', phone: '+9647500000000', address: { city: 'Erbil', line1: '100m Street 12', notes: 'Second floor' }, ...customer },
      lines: [{ productId: 'bobble-cardigan', colorwayId: 'rose', size: 'M', quantity: 2, unitPrice, name: { en: 'Bobble cardigan', ckb: 'کاردیگان' } }],
      shipping: { amount: 5000, currency: 'IQD' },
    },
    at,
  );
}

type Design = CustomRequestData['design'];
const PANEL_IDS = ['back', 'front', 'sleeve-left', 'sleeve-right', 'front-left', 'front-right'] as const;

/** `cols * rows` single-cell runs cycling through yarns 10..23 (two digits, so about 5 characters a cell); `shift` makes panels differ. */
function noisyCells(cols: number, rows: number, shift: number) {
  return Array.from({ length: cols * rows }, (_, i) => `${(i + shift) % 9}.${10 + ((i + shift) % 14)}`).join(',');
}

/** `panels` panels of 200 x 200 cells: the largest the schema allows, about 200 KB of cells each. */
export function sampleDesign(panels: number, size = 200): Design {
  return {
    version: 1,
    templateId: 'cardigan',
    gauge: { stitches: 16, rows: 18 },
    measurements: { chest: 88, length: 58, sleeve: 58 },
    palette: Array.from({ length: 24 }, (_, i) => `yarn-${i}`),
    panels: PANEL_IDS.slice(0, panels).map((id, i) => ({ id, cols: size, rows: size, cells: noisyCells(size, size, i) })),
  };
}

export function sampleRequest(number: string, design: Design = sampleDesign(2, 8), contact?: Partial<CustomRequestData['contact']>): CustomRequest {
  return CustomRequest.submit(
    {
      id: 'id-request-0000000000000000000001',
      number,
      trackingToken: 'tracking-token-0123456789',
      locale: 'en',
      regionId: 'iraq-krg',
      baseProductId: 'bobble-cardigan',
      design,
      notes: 'longer sleeves please',
      references: [{ key: 'references/abc-123.png', contentType: 'image/png', bytes: 1024 }],
      contact: { name: 'Test Shopper', phone: '+9647501234567', ...contact },
    },
    at,
  );
}
