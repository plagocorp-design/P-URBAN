import { getDownloadURL, ref } from 'firebase/storage';
import { storage } from '../config/firebase';

// Resolve a safe, usable image URL from either a Storage path or a possibly malformed URL
// - Accepts Storage path (e.g., "packages/<complex>/<id>/arrival.jpg") or URL
// - If URL has "?name=", attempts to reconstruct a proper download URL
// - Returns null when it cannot resolve so the UI can fallback gracefully
export async function safeGetDownloadURL(value) {
  try {
    if (!value || typeof value !== 'string') return null;

    const isStorageUrl = value.includes('firebasestorage.googleapis.com');
    if (isStorageUrl) {
      // Valid signed URL
      if (value.includes('alt=media')) return value;
      // Malformed URL (o?name=...)
      if (value.includes('?name=')) {
        const path = extractPathFromMalformed(value);
        if (!path) return null;
        const r = ref(storage, path);
        return await getDownloadURL(r);
      }
      // Unknown format: let it pass through
      return value;
    }

    // Treat as Storage path
    const r = ref(storage, value);
    return await getDownloadURL(r);
  } catch (e) {
    console.warn('safeGetDownloadURL failed for', value, e);
    return null;
  }
}

function extractPathFromMalformed(url) {
  try {
    const u = new URL(url);
    const nameParam = u.searchParams.get('name');
    if (!nameParam) return null;
    const decoded = decodeURIComponent(nameParam);
    return decoded.startsWith('/') ? decoded.slice(1) : decoded;
  } catch {
    return null;
  }
}

