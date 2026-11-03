import { getApps, initializeApp, type AppOptions } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

export type Bucket = ReturnType<ReturnType<typeof getStorage>['bucket']>;

/** The project the local emulators run as (see .firebaserc). */
export const EMULATOR_PROJECT = 'nexs-dev';

/**
 * Firestore and the Storage bucket for this server, through the Admin SDK (which the security
 * rules do not apply to: the server checks access itself). On Firebase App Hosting,
 * FIREBASE_CONFIG names the project and bucket and the runtime supplies credentials. Locally,
 * FIRESTORE_EMULATOR_HOST and FIREBASE_STORAGE_EMULATOR_HOST point the SDK at the emulators, and
 * FIREBASE_PROJECT_ID / FIREBASE_STORAGE_BUCKET (apps/web/.env.example) name the project.
 */
export function openFirebase(env: Record<string, string | undefined> = process.env): { db: Firestore; bucket: Bucket } {
  const app = getApps()[0] ?? initializeApp(appOptions(env));
  return { db: getFirestore(app), bucket: getStorage(app).bucket() };
}

function appOptions(env: Record<string, string | undefined>): AppOptions | undefined {
  if (env.FIREBASE_CONFIG) return undefined;
  const emulated = Boolean(env.FIRESTORE_EMULATOR_HOST && env.FIREBASE_STORAGE_EMULATOR_HOST);
  // Otherwise the SDK would look for credentials and fail on the first shopper's request instead.
  if (!emulated && !env.GOOGLE_APPLICATION_CREDENTIALS) {
    throw new Error('Firestore data needs FIREBASE_CONFIG (App Hosting), both emulator hosts, or GOOGLE_APPLICATION_CREDENTIALS.');
  }
  const projectId = env.FIREBASE_PROJECT_ID ?? EMULATOR_PROJECT;
  return { projectId, storageBucket: env.FIREBASE_STORAGE_BUCKET ?? `${projectId}.appspot.com` };
}
