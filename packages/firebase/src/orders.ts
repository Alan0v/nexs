import type { Firestore } from 'firebase-admin/firestore';
import { Order, type OrderRepository } from '@nexs/core';
import { isDocumentId, nextCount, padNumber, plain } from './documents';

/** Orders in `orders/{number}`. */
export class FirestoreOrderRepository implements OrderRepository {
  constructor(private readonly db: Firestore) {}

  private doc(number: string) {
    return this.db.collection('orders').doc(number);
  }

  async save(order: Order) {
    await this.doc(order.number).set(plain(order.data));
  }

  async findByNumber(number: string) {
    if (!isDocumentId(number)) return null;
    const snap = await this.doc(number).get();
    return snap.exists ? Order.fromData(snap.data()) : null;
  }

  async nextNumber() {
    return `NX-${padNumber(await nextCount(this.db, 'orders'))}`;
  }
}
