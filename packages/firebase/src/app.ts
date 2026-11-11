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
 * FIRESTORE_EMULATOR_HOST (and FIREBASE_STORAGE_EMULATOR_HOST for uploads) point the SDK at the
 * emulators, and FIREBASE_PROJECT_ID / FIREBASE_STORAGE_BUCKET (apps/web/.env.example) name the
 * project.
 */
export function openFirebase(env: Record<string, string | undefined> = process.env): { db: Firestore; bucket: Bucket } {
  const app = getApps()[0] ?? initializeApp(appOptions(env));
  const rawBucket = getStorage(app).bucket();
  const hasStorageCreds = Boolean(env.FIREBASE_CONFIG || env.FIREBASE_STORAGE_EMULATOR_HOST || env.GOOGLE_APPLICATION_CREDENTIALS);
  const bucket = hasStorageCreds
    ? rawBucket
    : new Proxy(rawBucket, {
        get(target, prop, receiver) {
          if (prop === 'file') {
            return () => {
              throw new Error('Cloud Storage needs FIREBASE_CONFIG, FIREBASE_STORAGE_EMULATOR_HOST, or GOOGLE_APPLICATION_CREDENTIALS.');
            };
          }
          return Reflect.get(target, prop, receiver);
        },
      });
  return { db: getFirestore(app), bucket };
}

function appOptions(env: Record<string, string | undefined>): AppOptions | undefined {
  if (env.FIREBASE_CONFIG) return undefined;
  const emulatedFirestore = Boolean(env.FIRESTORE_EMULATOR_HOST);
  // Otherwise the SDK would look for credentials and fail on the first shopper's request instead.
  if (!emulatedFirestore && !env.GOOGLE_APPLICATION_CREDENTIALS) {
    throw new Error('Firestore data needs FIREBASE_CONFIG (App Hosting), FIRESTORE_EMULATOR_HOST, or GOOGLE_APPLICATION_CREDENTIALS.');
  }
  const projectId = env.FIREBASE_PROJECT_ID ?? EMULATOR_PROJECT;
  return { projectId, storageBucket: env.FIREBASE_STORAGE_BUCKET ?? `${projectId}.appspot.com` };
}
