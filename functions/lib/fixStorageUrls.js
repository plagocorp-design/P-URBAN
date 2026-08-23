"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runFixStorageUrls = void 0;
const admin = require("firebase-admin");
function isMalformed(url) {
    if (!url || typeof url !== 'string')
        return false;
    return url.includes('firebasestorage.googleapis.com') && url.includes('?name=') && !url.includes('alt=media');
}
function extractPathFromMalformed(url) {
    try {
        const u = new URL(url);
        const name = u.searchParams.get('name');
        if (!name)
            return null;
        const decoded = decodeURIComponent(name);
        return decoded.startsWith('/') ? decoded.slice(1) : decoded;
    }
    catch (_a) {
        return null;
    }
}
async function buildAltMediaUrl(bucketName, path) {
    var _a;
    try {
        const file = admin.storage().bucket().file(path);
        const [meta] = await file.getMetadata();
        const token = (_a = meta === null || meta === void 0 ? void 0 : meta.metadata) === null || _a === void 0 ? void 0 : _a.firebaseStorageDownloadTokens;
        if (token) {
            const encoded = encodeURIComponent(path);
            return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encoded}?alt=media&token=${token}`;
        }
        // Fallback: signed URL if token is missing (older uploads)
        const [signed] = await file.getSignedUrl({ action: 'read', expires: Date.now() + 1000 * 60 * 60 * 24 * 365 }); // 1 year
        return signed || null;
    }
    catch (e) {
        console.warn('Failed to build URL for path', path, e);
        return null;
    }
}
async function runFixStorageUrls() {
    const db = admin.firestore();
    const bucketName = admin.storage().bucket().name;
    const snap = await db.collection('packages').get();
    const urlFields = [
        'photoURL',
        'deliveryPhotoURL',
        'deliveryPhoto',
        'signatureURL',
        'returnPhotoURL',
        'returnSignatureURL',
        'photoThumbURL',
        'deliveryThumb',
        'returnThumb',
    ];
    let updated = 0;
    const errors = [];
    const batch = db.batch();
    let ops = 0;
    for (const docSnap of snap.docs) {
        const data = docSnap.data();
        const updates = {};
        for (const field of urlFields) {
            const url = data[field];
            if (isMalformed(url)) {
                const path = extractPathFromMalformed(url);
                if (!path) {
                    errors.push({ id: docSnap.id, field, error: 'No path in ?name=' });
                    updates[field] = null; // nullify to stop broken fetches
                    continue;
                }
                const good = await buildAltMediaUrl(bucketName, path);
                if (good) {
                    updates[field] = good;
                }
                else {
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
exports.runFixStorageUrls = runFixStorageUrls;
//# sourceMappingURL=fixStorageUrls.js.map