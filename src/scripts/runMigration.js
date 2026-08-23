// Script to run the Storage URL migration locally
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, writeBatch, doc } from 'firebase/firestore';
import { getStorage, ref, getDownloadURL } from 'firebase/storage';

// Firebase config (same as in your app)
const firebaseConfig = {
  apiKey: "AIzaSyAK1OAkZkvbVXM76HT9QjHgFzFG5pv1XjQ",
  authDomain: "p-urban.firebaseapp.com",
  projectId: "p-urban",
  storageBucket: "p-urban.appspot.com",
  messagingSenderId: "1005712713515",
  appId: "1:1005712713515:web:ebbf2dccf541fb1daa876e",
  measurementId: "G-PCJ8N01PSN"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);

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

async function safeGetDownloadURL(urlOrPath) {
  if (!urlOrPath) return null;
  
  // If it's already a proper download URL, return it
  if (urlOrPath.includes('alt=media') || urlOrPath.includes('token=')) {
    return urlOrPath;
  }
  
  // If it's a malformed URL, extract the path
  if (isMalformed(urlOrPath)) {
    const path = extractPathFromMalformed(urlOrPath);
    if (!path) return null;
    
    try {
      const storageRef = ref(storage, path);
      return await getDownloadURL(storageRef);
    } catch (error) {
      console.warn('Failed to get download URL for path:', path, error);
      return null;
    }
  }
  
  // If it looks like a path, try to get download URL
  if (!urlOrPath.startsWith('http')) {
    try {
      const storageRef = ref(storage, urlOrPath);
      return await getDownloadURL(storageRef);
    } catch (error) {
      console.warn('Failed to get download URL for path:', urlOrPath, error);
      return null;
    }
  }
  
  return urlOrPath;
}

async function runMigration() {
  console.log('Starting Storage URL migration...');
  
  const packagesRef = collection(db, 'packages');
  const snapshot = await getDocs(packagesRef);
  
  const urlFields = [
    'photoURL',
    'deliveryPhotoURL',
    'deliveryPhoto', // legacy
    'signatureURL',
    'returnPhotoURL',
    'returnSignatureURL',
    'photoThumbURL',
    'deliveryThumb',
    'returnThumb',
  ];
  
  let checked = 0;
  let updated = 0;
  const errors = [];
  
  const batch = writeBatch(db);
  let batchOps = 0;
  
  for (const docSnap of snapshot.docs) {
    checked++;
    const data = docSnap.data();
    const updates = {};
    
    for (const field of urlFields) {
      const url = data[field];
      if (isMalformed(url)) {
        console.log(`Fixing malformed URL in ${docSnap.id}.${field}: ${url}`);
        const fixedUrl = await safeGetDownloadURL(url);
        if (fixedUrl) {
          updates[field] = fixedUrl;
          console.log(`  -> Fixed to: ${fixedUrl}`);
        } else {
          updates[field] = null;
          errors.push({ id: docSnap.id, field, error: 'Could not fix URL' });
          console.log(`  -> Could not fix, setting to null`);
        }
      }
    }
    
    if (Object.keys(updates).length > 0) {
      batch.update(doc(db, 'packages', docSnap.id), updates);
      updated++;
      batchOps++;
      
      // Commit batch every 400 operations to stay under limits
      if (batchOps >= 400) {
        await batch.commit();
        console.log(`Committed batch of ${batchOps} updates`);
        batchOps = 0;
      }
    }
  }
  
  // Commit remaining operations
  if (batchOps > 0) {
    await batch.commit();
    console.log(`Committed final batch of ${batchOps} updates`);
  }
  
  console.log('\nMigration completed!');
  console.log(`Checked: ${checked} documents`);
  console.log(`Updated: ${updated} documents`);
  console.log(`Errors: ${errors.length}`);
  
  if (errors.length > 0) {
    console.log('\nErrors:');
    errors.forEach(err => {
      console.log(`  ${err.id}.${err.field}: ${err.error}`);
    });
  }
}

runMigration().catch(console.error);
