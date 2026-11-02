import 'server-only';

import { getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getStorage, type Storage } from 'firebase-admin/storage';

/**
 * Server-side Firebase (Admin SDK). The browser never talks to Firestore or Storage
 * directly (see firestore.rules / storage.rules), all data access goes through here.
 *
 * Lazily initialised on first use. Credentials:
 *  - Emulators: when FIRESTORE_EMULATOR_HOST / FIREBASE_AUTH_EMULATOR_HOST /
 *    FIREBASE_STORAGE_EMULATOR_HOST are set, the Admin SDK talks to the emulators
 *    automatically and needs no credentials, only a project id.
 *  - Firebase App Hosting / Cloud Run: Application Default Credentials.
 */
export function getAdminApp(): App {
  const existing = getApps()[0];
  if (existing) return existing;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const storageBucket = process.env.FIREBASE_STORAGE_BUCKET;
  return initializeApp({
    ...(projectId ? { projectId } : {}),
    ...(storageBucket ? { storageBucket } : {}),
  });
}

export function isUsingEmulators(): boolean {
  return Boolean(
    process.env.FIRESTORE_EMULATOR_HOST ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST ||
    process.env.FIREBASE_STORAGE_EMULATOR_HOST,
  );
}

export function getAdminFirestore(): Firestore {
  return getFirestore(getAdminApp());
}

export function getAdminAuth(): Auth {
  return getAuth(getAdminApp());
}

export function getAdminStorage(): Storage {
  return getStorage(getAdminApp());
}
