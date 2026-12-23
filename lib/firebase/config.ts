'use client';

import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import {
  clearIndexedDbPersistence,
  connectFirestoreEmulator,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  terminate,
  type Firestore,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

/** Local testing only: point the app at the Firebase emulators instead of a real project. */
const useEmulators = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === '1';
/** reCAPTCHA v3 site key for App Check. Unset means App Check is off. */
const appCheckSiteKey = process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY;

function hasFirebaseConfig(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId,
  );
}

function startAppCheck(firebaseApp: FirebaseApp): void {
  if (!appCheckSiteKey || useEmulators || typeof window === 'undefined') return;
  try {
    initializeAppCheck(firebaseApp, {
      provider: new ReCaptchaV3Provider(appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch {
    // Already started, or blocked by the browser. Requests still go out without a token.
  }
}

/**
 * Lazily initializes Firebase only when real credentials exist.
 * Missing env vars must not crash build or runtime.
 */
export function getFirebaseApp(): FirebaseApp | null {
  if (!hasFirebaseConfig()) {
    return null;
  }

  try {
    if (getApps().length) return getApp();
    const firebaseApp = initializeApp(firebaseConfig);
    startAppCheck(firebaseApp);
    if (useEmulators) {
      connectAuthEmulator(getAuth(firebaseApp), 'http://127.0.0.1:9099', { disableWarnings: true });
    }
    return firebaseApp;
  } catch {
    // TODO: surface a non-fatal init error once logging is wired
    return null;
  }
}

/** Convenience export — may be null until `.env.local` is configured. */
export const app = typeof window !== 'undefined' ? getFirebaseApp() : null;

/** Auth instance, or null when Firebase env vars are missing. */
export function getFirebaseAuth(): Auth | null {
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return null;
  return getAuth(firebaseApp);
}

/** Whose data the on-device cache holds. */
const CACHE_OWNER_KEY = 'recares-cache-uid';

let db: Firestore | null = null;
let persistent = false;
let purging: Promise<void> | null = null;

function onAdminPage(): boolean {
  return typeof window !== 'undefined' && /^\/admin(\/|$)/.test(window.location.pathname);
}

/**
 * The admin keeps an on-device (IndexedDB) cache so screens open from it and refresh quietly.
 * The resident site keeps the default in-memory cache. Unsupported browsers fall back to memory.
 */
function createDb(firebaseApp: FirebaseApp): Firestore {
  let next: Firestore | null = null;
  persistent = false;
  if (onAdminPage() && 'indexedDB' in window) {
    try {
      next = initializeFirestore(firebaseApp, {
        localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      });
      persistent = true;
    } catch {
      // Already started, or the browser refuses storage.
    }
  }
  next ??= getFirestore(firebaseApp);
  if (useEmulators) {
    try {
      connectFirestoreEmulator(next, '127.0.0.1', 8080);
    } catch {
      // Already connected.
    }
  }
  return next;
}

/** Firestore instance, or null when Firebase env vars are missing. */
export function getFirestoreDb(): Firestore | null {
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return null;
  db ??= createDb(firebaseApp);
  return db;
}

/**
 * Erases the admin's on-device cache (sign-out, or a different account on a shared computer).
 * Another open tab can hold the database for a moment, so it retries; if it still fails the owner
 * mark stays and the next different account tries again.
 */
export function clearLocalData(): Promise<void> {
  if (purging) return purging;
  if (!persistent && !onAdminPage()) return Promise.resolve();
  purging = (async () => {
    const current = getFirestoreDb();
    if (!current) return;
    try {
      await terminate(current);
      for (let attempt = 0; attempt < 5; attempt += 1) {
        try {
          await clearIndexedDbPersistence(current);
          window.localStorage.removeItem(CACHE_OWNER_KEY);
          break;
        } catch {
          await new Promise((resolve) => setTimeout(resolve, 300));
        }
      }
    } catch {
      // Storage unavailable: there is nothing on disk to erase.
    } finally {
      db = null;
    }
  })().finally(() => {
    purging = null;
  });
  return purging;
}

/** Call before reading cached data for a signed-in account. */
export async function claimLocalData(uid: string): Promise<void> {
  try {
    const owner = window.localStorage.getItem(CACHE_OWNER_KEY);
    if (owner && owner !== uid) await clearLocalData();
    window.localStorage.setItem(CACHE_OWNER_KEY, uid);
  } catch {
    // localStorage blocked: IndexedDB is blocked too.
  }
}
