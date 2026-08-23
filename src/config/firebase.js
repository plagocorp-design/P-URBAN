// Firebase configuration and initialization for P-Urban
import { initializeApp, getApps, getApp, deleteApp } from 'firebase/app';
import { getAuth, setPersistence, inMemoryPersistence, browserLocalPersistence } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAnalytics } from 'firebase/analytics';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAK1OAkZkvbVXM76HT9QjHgFzFG5pv1XjQ",
  authDomain: "p-urban.firebaseapp.com",
  projectId: "p-urban",
  storageBucket: "p-urban.appspot.com",
  messagingSenderId: "1005712713515",
  appId: "1:1005712713515:web:ebbf2dccf541fb1daa876e",
  measurementId: "G-PCJ8N01PSN"
};

// Initialize Firebase (prevent duplicate app on HMR)
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Initialize services
export const auth = getAuth(app);
// Mitigar abortos de listeners en entornos embebidos/hot-reload
let dbInstance;
try {
  const isEmbedded = typeof window !== 'undefined' && window.self !== window.top;
  const isLocalhost = typeof window !== 'undefined' && window.location?.hostname === 'localhost';
  if (isEmbedded || isLocalhost) {
    dbInstance = initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
  } else {
    dbInstance = getFirestore(app);
  }
} catch (e) {
  dbInstance = getFirestore(app);
}
export const db = dbInstance;
export const storage = getStorage(app);

// Connect to emulators in development - DISABLED FOR PRODUCTION
// if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
//   // Only connect to emulators if not already connected
//   try {
//     // Connect Firestore emulator
//     if (!db._delegate._databaseId.projectId.includes('demo-')) {
//       connectFirestoreEmulator(db, 'localhost', 8080);
//     }
//   } catch (error) {
//     // Emulator already connected or other error, ignore
//     console.log('Firestore emulator connection:', error.message);
//   }

//   try {
//     // Connect Auth emulator
//     if (!auth.config.emulator) {
//       connectAuthEmulator(auth, 'http://localhost:9099');
//     }
//   } catch (error) {
//     // Emulator already connected or other error, ignore
//     console.log('Auth emulator connection:', error.message);
//   }

//   try {
//     // Connect Storage emulator
//     if (!storage._host.includes('localhost')) {
//       connectStorageEmulator(storage, 'localhost', 9199);
//     }
//   } catch (error) {
//     // Emulator already connected or other error, ignore
//     console.log('Storage emulator connection:', error.message);
//   }
// }

// Adjust Auth persistence for embedded environments (preview within iframe)
try {
  const isEmbedded = typeof window !== 'undefined' && window.self !== window.top;
  const prefersMemory = isEmbedded;
  const persistence = prefersMemory ? inMemoryPersistence : browserLocalPersistence;
  setPersistence(auth, persistence).catch((err) => {
    // Fallback silently; app can still operate without persistence
    console.warn('Persistencia de Auth no disponible, continúo:', err?.message || err);
  });
} catch (e) {
  console.warn('No se pudo configurar la persistencia de Auth:', e?.message || e);
}

// Secondary Firebase app to perform privileged client operations
// like creating users without altering the primary auth session.
export function getSecondaryFirebase() {
  const name = 'adminOps';
  const apps = getApps();
  const secondaryApp = apps.find(a => a.name === name) ? getApp(name) : initializeApp(firebaseConfig, name);
  const secondaryAuth = getAuth(secondaryApp);
  return { app: secondaryApp, auth: secondaryAuth };
}

export async function deleteSecondaryFirebase(appInstance) {
  try { await deleteApp(appInstance); } catch (e) { console.warn('No se pudo cerrar app secundaria:', e?.message || e); }
}

// Initialize Analytics (guarded for non-browser environments)
let analytics = null;
try {
  if (typeof window !== 'undefined' && firebaseConfig.measurementId) {
    const host = window.location?.hostname || '';
    const isProd = host === 'p-urban.web.app' || host === 'p-urban.firebaseapp.com';
    if (isProd) {
      analytics = getAnalytics(app);
    }
  }
} catch (e) {
  // Analytics can fail on localhost or unsupported environments; safe to ignore but log once
  console.warn('Analytics no inicializado:', e?.message || e);
}

export { analytics };
export default app;
export { firebaseConfig };
