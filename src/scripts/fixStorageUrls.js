// Script to fix malformed Firebase Storage URLs in package documents
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, writeBatch } from 'firebase/firestore';
import { getStorage, ref, getDownloadURL } from 'firebase/storage';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAK1OAkZkvbVXM76HT9QjHgFzFG5pv1XjQ",
  authDomain: "p-urban.firebaseapp.com",
  projectId: "p-urban",
  storageBucket: "p-urban.firebasestorage.app",
  messagingSenderId: "1005712713515",
  appId: "1:1005712713515:web:ebbf2dccf541fb1daa876e",
  measurementId: "G-PCJ8N01PSN"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);

// Function to check if URL is malformed (contains ?name= instead of ?alt=media&token=)
function isMalformedUrl(url) {
  if (!url || typeof url !== 'string') return false;
  return url.includes('firebasestorage.googleapis.com') && url.includes('?name=') && !url.includes('alt=media');
}

// Function to extract path from malformed URL
function extractPathFromMalformedUrl(malformedUrl) {
  try {
    const url = new URL(malformedUrl);
    const nameParam = url.searchParams.get('name');
    return nameParam ? decodeURIComponent(nameParam) : null;
  } catch (e) {
    console.error('Error parsing malformed URL:', malformedUrl, e);
    return null;
  }
}

// Function to generate correct URL from path
async function getCorrectUrl(path) {
  try {
    const storageRef = ref(storage, path);
    return await getDownloadURL(storageRef);
  } catch (e) {
    console.error('Error getting download URL for path:', path, e);
    return null;
  }
}

// Main migration function
async function fixStorageUrls() {
  console.log('🔍 Starting Firebase Storage URL migration...');
  
  try {
    // Get all packages
    const packagesRef = collection(db, 'packages');
    const snapshot = await getDocs(packagesRef);
    
    console.log(`📦 Found ${snapshot.docs.length} packages to check`);
    
    const batch = writeBatch(db);
    let fixedCount = 0;
    let batchCount = 0;
    
    for (const docSnap of snapshot.docs) {
      const data = docSnap.data();
      const updates = {};
      let needsUpdate = false;
      
      // Check all image URL fields
      const urlFields = [
        'photoURL',
        'deliveryPhotoURL', 
        'signatureURL',
        'returnPhotoURL',
        'returnSignatureURL',
        'photoThumbURL',
        'deliveryThumb'
      ];
      
      for (const field of urlFields) {
        const url = data[field];
        if (isMalformedUrl(url)) {
          console.log(`🔧 Fixing malformed URL in ${docSnap.id}.${field}`);
          console.log(`   Old: ${url}`);
          
          const path = extractPathFromMalformedUrl(url);
          if (path) {
            const correctUrl = await getCorrectUrl(path);
            if (correctUrl) {
              updates[field] = correctUrl;
              needsUpdate = true;
              console.log(`   New: ${correctUrl}`);
            } else {
              console.log(`   ❌ Could not generate correct URL for path: ${path}`);
            }
          } else {
            console.log(`   ❌ Could not extract path from malformed URL`);
          }
        }
      }
      
      if (needsUpdate) {
        batch.update(doc(db, 'packages', docSnap.id), updates);
        fixedCount++;
        batchCount++;
        
        // Commit batch every 500 operations to avoid limits
        if (batchCount >= 500) {
          await batch.commit();
          console.log(`💾 Committed batch of ${batchCount} updates`);
          batchCount = 0;
        }
      }
    }
    
    // Commit remaining updates
    if (batchCount > 0) {
      await batch.commit();
      console.log(`💾 Committed final batch of ${batchCount} updates`);
    }
    
    console.log(`✅ Migration completed! Fixed ${fixedCount} packages`);
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
  }
}

// Run the migration
fixStorageUrls().then(() => {
  console.log('🎉 Migration script finished');
  process.exit(0);
}).catch((error) => {
  console.error('💥 Migration script failed:', error);
  process.exit(1);
});
