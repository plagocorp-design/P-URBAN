import * as admin from 'firebase-admin';

type FixResult = {
  checked: number;
  updated: number;
  errors: { id: string; field: string; error: string }[];
};

function isMalformed(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  return url.includes('firebasestorage.googleapis.com') && url.includes('?name=') && !url.includes('alt=media');
}

function extractPathFromMalformed(url: string): string | null {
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

async function buildAltMediaUrl(bucketName: string, path: string): Promise<string | null> {
  try {
    const file = admin.storage().bucket().file(path);
    const [meta] = await file.getMetadata();
    const token = meta?.metadata?.firebaseStorageDownloadTokens;
    if (token) {
      const encoded = encodeURIComponent(path);
      return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encoded}?alt=media&token=${token}`;
    }
    // Fallback: signed URL if token is missing (older uploads)
    const [signed] = await file.getSignedUrl({ action: 'read', expires: Date.now() + 1000 * 60 * 60 * 24 * 365 }); // 1 year
    return signed || null;
  } catch (e) {
    console.warn('Failed to build URL for path', path, e);
    return null;
  }
}

export async function runFixStorageUrls(): Promise<FixResult> {
  const db = admin.firestore();
  const bucketName = admin.storage().bucket().name;
  const snap = await db.collection('packages').get();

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

  let updated = 0;
  const errors: { id: string; field: string; error: string }[] = [];
  const batch = db.batch();
  let ops = 0;

  for (const docSnap of snap.docs) {
    const data = docSnap.data() as Record<string, any>;
    const updates: Record<string, any> = {};
    for (const field of urlFields) {
      const url = data[field] as string | undefined;
      if (isMalformed(url)) {
        const path = extractPathFromMalformed(url!);
        if (!path) {
          errors.push({ id: docSnap.id, field, error: 'No path in ?name=' });
          updates[field] = null; // nullify to stop broken fetches
          continue;
        }
        const good = await buildAltMediaUrl(bucketName, path);
        if (good) {
          updates[field] = good;
        } else {
          // If we cannot reconstruct, nullify to avoid runtime errors
          updates[field] = null;
          errors.push({ id: docSnap.id, field, error: 'Could not reconstruct URL' });
        }
      }
    }
    if (Object.keys(updates).length) {
      batch.update(docSnap.ref, updates);
      updated++;
      ops++;
      if (ops >= 400) { // keep safe under batch limits
        await batch.commit();
        ops = 0;
      }
    }
  }

  if (ops > 0) {
    await batch.commit();
  }

  return { checked: snap.size, updated, errors };
}

