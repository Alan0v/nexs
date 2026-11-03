import type { Firestore } from 'firebase-admin/firestore';

/** Order and request numbers are document ids; anything else (a slash, say) cannot name one. */
const DOCUMENT_ID = /^[\w-]{1,64}$/;

export function isDocumentId(value: string): boolean {
  return DOCUMENT_ID.test(value);
}

/**
 * Domain data as Firestore takes it. It is JSON already, but optional fields may hold
 * `undefined`, which Firestore rejects; a JSON round trip drops them.
 */
export function plain<T>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}

/** The next value of a named counter, starting at 1. Concurrent callers never get the same value. */
export async function nextCount(db: Firestore, name: string): Promise<number> {
  const ref = db.collection('counters').doc(name);
  return db.runTransaction(async (tx) => {
    const value = ((await tx.get(ref)).get('value') as number | undefined ?? 0) + 1;
    tx.set(ref, { value });
    return value;
  });
}

export const padNumber = (n: number) => String(n).padStart(6, '0');
