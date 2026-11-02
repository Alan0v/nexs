import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage';

/**
 * Browser-side Firebase (web SDK). Used for Auth only in practice: Firestore and
 * Storage rules deny all client access, so data goes through our REST API.
 *
 * Everything is lazily initialised on first call. In development, set
 * NEXT_PUBLIC_FIREBASE_EMULATORS=true to use the local emulators (ignored in production builds).
 */
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const useEmulators =
  process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === 'true';

const emulatorHost = process.env.NEXT_PUBLIC_EMULATOR_HOST ?? '127.0.0.1';

// Emulator connections must be made once per service instance.
let authConnected = false;
let firestoreConnected = false;
let storageConnected = false;

export function getClientApp(): FirebaseApp {
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
}

export function getClientAuth(): Auth {
  const auth = getAuth(getClientApp());
  if (useEmulators && !authConnected) {
    connectAuthEmulator(auth, `http://${emulatorHost}:9099`, { disableWarnings: true });
    authConnected = true;
  }
  return auth;
}

export function getClientFirestore(): Firestore {
  const db = getFirestore(getClientApp());
  if (useEmulators && !firestoreConnected) {
    connectFirestoreEmulator(db, emulatorHost, 8080);
    firestoreConnected = true;
  }
  return db;
}

export function getClientStorage(): FirebaseStorage {
  const storage = getStorage(getClientApp());
  if (useEmulators && !storageConnected) {
    connectStorageEmulator(storage, emulatorHost, 9199);
    storageConnected = true;
  }
  return storage;
}
