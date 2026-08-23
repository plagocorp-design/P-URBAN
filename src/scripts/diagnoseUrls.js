// Diagnostic script to identify packages with malformed Firebase Storage URLs
// Run this in browser console while logged into the app

async function diagnoseStorageUrls() {
  console.log('🔍 Diagnosing Firebase Storage URLs...');
  
  try {
    // Import Firebase functions (assuming they're available globally)
    const { collection, getDocs } = window.firebase?.firestore || {};
    const { db } = window.firebaseConfig || {};
    
    if (!collection || !getDocs || !db) {
      console.error('❌ Firebase not available. Make sure you\'re on the app page.');
      return;
    }
    
    // Get all packages
    const packagesRef = collection(db, 'packages');
    const snapshot = await getDocs(packagesRef);
    
    console.log(`📦 Checking ${snapshot.docs.length} packages...`);
    
    const malformedPackages = [];
    
    snapshot.docs.forEach(docSnap => {
      const data = docSnap.data();
      const malformedFields = [];
      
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
      
      urlFields.forEach(field => {
        const url = data[field];
        if (url && typeof url === 'string' && 
            url.includes('firebasestorage.googleapis.com') && 
            url.includes('?name=') && 
            !url.includes('alt=media')) {
          malformedFields.push({
            field,
            url,
            path: extractPath(url)
          });
        }
      });
      
      if (malformedFields.length > 0) {
        malformedPackages.push({
          id: docSnap.id,
          description: data.description || 'Sin descripción',
          status: data.status,
          receivedAt: data.receivedAt?.toDate?.()?.toLocaleString() || 'N/A',
          malformedFields
        });
      }
    });
    
    console.log(`\n📊 RESULTS:`);
    console.log(`Total packages: ${snapshot.docs.length}`);
    console.log(`Packages with malformed URLs: ${malformedPackages.length}`);
    
    if (malformedPackages.length > 0) {
      console.log(`\n🚨 MALFORMED PACKAGES:`);
      malformedPackages.forEach((pkg, index) => {
        console.log(`\n${index + 1}. Package ID: ${pkg.id}`);
        console.log(`   Description: ${pkg.description}`);
        console.log(`   Status: ${pkg.status}`);
        console.log(`   Received: ${pkg.receivedAt}`);
        console.log(`   Malformed fields:`);
        pkg.malformedFields.forEach(field => {
          console.log(`     - ${field.field}: ${field.url}`);
          console.log(`       Path: ${field.path}`);
        });
      });
      
      console.log(`\n💡 To fix these URLs, run the migration script or update them manually.`);
    } else {
      console.log(`✅ No malformed URLs found!`);
    }
    
  } catch (error) {
    console.error('❌ Diagnostic failed:', error);
  }
}

function extractPath(malformedUrl) {
  try {
    const url = new URL(malformedUrl);
    const nameParam = url.searchParams.get('name');
    return nameParam ? decodeURIComponent(nameParam) : 'Could not extract';
  } catch {
    return 'Invalid URL';
  }
}

// Export for console use
window.diagnoseStorageUrls = diagnoseStorageUrls;

console.log('🔧 Diagnostic script loaded. Run: diagnoseStorageUrls()');
