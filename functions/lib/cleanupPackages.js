"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cleanOldPackages = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
// Deletes packages older than retentionDate and their storage files
exports.cleanOldPackages = functions.pubsub
    .schedule('every 24 hours')
    .onRun(async () => {
    const db = admin.firestore();
    const now = new Date();
    const snap = await db.collection('packages')
        .where('retentionDate', '<', now)
        .limit(200)
        .get();
    const bucket = admin.storage().bucket();
    const tasks = snap.docs.map(async (doc) => {
        const data = doc.data();
        const complexId = data.complexId || 'unknown';
        const prefix = `packages/${complexId}/${doc.id}/`;
        try {
            await bucket.deleteFiles({ prefix, force: true });
        }
        catch (e) {
            console.warn(`Failed to delete files for ${doc.id}:`, e);
        }
        await doc.ref.delete();
    });
    await Promise.all(tasks);
    console.log(`Cleaned ${snap.size} old packages`);
});
//# sourceMappingURL=cleanupPackages.js.map