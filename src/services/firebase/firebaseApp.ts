import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, inMemoryPersistence, initializeAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

/**
 * Firebase holds remote marketing content only (banners, menu icons). Balances, transactions and
 * customer data stay in the core banking backend; nothing here talks to nara-services.
 */
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

/** Without these the app keeps its bundled/backend content and hides the admin screen. */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;

function firebaseApp(): FirebaseApp {
  // getApps() guard: Fast Refresh re-runs modules and initializeApp would throw on a duplicate.
  app ??= getApps().length ? getApp() : initializeApp(firebaseConfig);
  return app;
}

export function firestore(): Firestore {
  return getFirestore(firebaseApp());
}

/** Admin sign-in lives in memory only: closing the app signs the content admin out. */
export function firebaseAuth(): Auth {
  if (!auth) {
    try {
      auth = initializeAuth(firebaseApp(), { persistence: inMemoryPersistence });
    } catch {
      // Already initialised by an earlier Fast Refresh.
      auth = getAuth(firebaseApp());
    }
  }
  return auth;
}
