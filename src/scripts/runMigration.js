// Script to run Storage URL migration locally (or other data migrations).
// SECURITY: Prefer Firebase Admin SDK with GOOGLE_APPLICATION_CREDENTIALS.
// This script no longer contains hardcoded web API keys.

import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

let db, bucket;

async function initAdmin() {
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    console.warn('[runMigration] GOOGLE_APPLICATION_CREDENTIALS not set. Attempting default credentials...');
  }
  const admin = await import('firebase-admin');
  if (!admin.apps.length) {
    admin.initializeApp();
  }
  db = admin.firestore();
  bucket = admin.storage().bucket();
}

function isMalformed(url) {
  if (!url || typeof url !== 'string') return false;
  return url.includes('firebasestorage.googleapis.com') && url.includes('?name=') && !url.includes('alt=media');
}

function extractPathFromMalformed(url) {
  try {
    const u = new URL(url);
    const name = u.searchParams.get('name');
    if (!name) return null;
    const decoded = decodeURIComponent(name);
    return decoded.startsWith('/') ? decoded.slice(1) : decoded;
  } catch {
    return null;
  }
}

async function fixPackageUrls() {
  await initAdmin();
  const packagesRef = db.collection('packages');
  const snapshot = await packagesRef.get();
  console.log(`📦 Found ${snapshot.docs.length} packages to check`);

  let fixedCount = 0;
  const batch = db.batch();

  for (const docSnap of snapshot.docs) {
    const data = docSnap.data();
    const updates = {};
    const urlFields = ['photoURL', 'deliveryPhotoURL', 'deliveryPhoto', 'signatureURL', 'returnPhotoURL', 'returnSignatureURL', 'photoThumbURL', 'deliveryThumb', 'returnThumb'];

    for (const field of urlFields) {
      const original = data[field];
      if (isMalformed(original)) {
        const path = extractPathFromMalformed(original);
        if (path) {
          try {
            const file = bucket.file(path);
            const [signedUrl] = await file.getSignedUrl({ action: 'read', expires: Date.now() + 1000 * 60 * 60 });
            updates[field] = signedUrl;
          } catch (e) {
            console.warn(`Failed to get signed URL for ${path}:`, e.message);
          }
        }
      }
    }

    if (Object.keys(updates).length > 0) {
      batch.update(docSnap.ref, updates);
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
