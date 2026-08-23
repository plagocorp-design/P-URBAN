// Script to fix malformed Firebase Storage URLs in package documents.
// SECURITY: No hardcoded keys. Uses Admin SDK when possible (recommended) or client config via env.

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, writeBatch } from 'firebase/firestore';
import { getStorage, ref, getDownloadURL } from 'firebase/storage';

let db, storage;

async function init() {
  // Prefer Admin SDK (set GOOGLE_APPLICATION_CREDENTIALS)
  try {
    const admin = await import('firebase-admin');
    if (!admin.apps.length) {
      admin.initializeApp();
    }
    // Admin SDK Firestore/Storage are different from client; for this script we fall back to client pattern for simplicity.
    // If you need Admin, adapt the rest of the script to use admin.firestore() and admin.storage().bucket().
    console.log('[fixStorageUrls] Admin SDK detected but continuing with client SDK pattern for URL reconstruction.');
  } catch (_) {
    // ignore - we'll use client
  }

  // Client SDK path (web config from env or centralized clientConfig)
  let cfg;
  try {
    const mod = await import('../config/clientConfig.js');
    cfg = mod.firebaseConfig;
  } catch {
    cfg = {
      apiKey: process.env.VITE_FIREBASE_API_KEY,
      authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET || process.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: process.env.VITE_FIREBASE_APP_ID,
    };
  }

  if (!cfg?.projectId) {
    throw new Error('Firebase config not available. Set VITE_* env vars or GOOGLE_APPLICATION_CREDENTIALS.');
  }

  const { initializeApp: initClient } = await import('firebase/app');
  const { getFirestore: getClientFirestore } = await import('firebase/firestore');
  const { getStorage: getClientStorage } = await import('firebase/storage');

  const app = initClient(cfg);
  db = getClientFirestore(app);
  storage = getClientStorage(app);
}

function isMalformedUrl(url) {
  if (!url || typeof url !== 'string') return false;
  return url.includes('firebasestorage.googleapis.com') && url.includes('?name=') && !url.includes('alt=media');
}

function extractPathFromMalformedUrl(malformedUrl) {
  try {
    const url = new URL(malformedUrl);
    const nameParam = url.searchParams.get('name');
    if (!nameParam) return null;
    const decoded = decodeURIComponent(nameParam);
    return decoded.startsWith('/') ? decoded.slice(1) : decoded;
  } catch {
    return null;
  }
}

async function fixPackageUrls() {
  await init();
  const packagesRef = collection(db, 'packages');
  const snapshot = await getDocs(packagesRef);
  console.log(`📦 Found ${snapshot.docs.length} packages to check`);

  let fixedCount = 0;
  const batch = writeBatch(db);

  for (const docSnap of snapshot.docs) {
    const data = docSnap.data();
    const updates = {};
    const urlFields = [
      'photoURL', 'deliveryPhotoURL', 'deliveryPhoto', 'signatureURL',
      'returnPhotoURL', 'returnSignatureURL', 'photoThumbURL', 'deliveryThumb', 'returnThumb'
    ];

    for (const field of urlFields) {
      const original = data[field];
      if (isMalformedUrl(original)) {
        const path = extractPathFromMalformedUrl(original);
        if (path) {
          try {
            const fileRef = ref(storage, path);
            const goodUrl = await getDownloadURL(fileRef);
            if (goodUrl) {
              updates[field] = goodUrl;
            }
          } catch (e) {
            console.warn(`Could not reconstruct URL for ${path}:`, e.message);
          }
        }
      }
    }

    if (Object.keys(updates).length > 0) {
      batch.update(doc(docSnap.ref.parent.path, docSnap.id), updates);
      fixedCount++;
      if (fixedCount % 400 === 0) {
        await batch.commit();
        console.log(`Committed batch at ${fixedCount}`);
      }
    }
  }

  if (fixedCount > 0) {
    await batch.commit();
  }
  console.log(`✅ Migration completed! Fixed ${fixedCount} packages`);
}

fixPackageUrls().catch((e) => {
  console.error('Migration failed:', e);
  process.exit(1);
});
