'use client';

import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';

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
      connectFirestoreEmulator(getFirestore(firebaseApp), '127.0.0.1', 8080);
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

/** Firestore instance, or null when Firebase env vars are missing. */
export function getFirestoreDb(): Firestore | null {
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return null;
  return getFirestore(firebaseApp);
}
