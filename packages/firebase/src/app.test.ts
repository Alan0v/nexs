import { describe, expect, it } from 'vitest';
import { openFirebase } from './app';

describe('openFirebase', () => {
  it('requires Firestore configuration or credentials', () => {
    expect(() => openFirebase({})).toThrow(/FIRESTORE_EMULATOR_HOST/);
  });

  it('allows Firestore-only initialization and guards Storage access lazily', () => {
    const { db, bucket } = openFirebase({ FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080' });
    expect(db).toBeDefined();
    expect(() => bucket.file('references/test.png')).toThrow(/FIREBASE_STORAGE_EMULATOR_HOST/);
  });
});
