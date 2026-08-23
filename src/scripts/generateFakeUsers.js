// ESM script to generate synthetic user documents for load testing
// Usage:
//   node src/scripts/generateFakeUsers.js --count=15000 --complexes=3 [--auth]
// Requires GOOGLE_APPLICATION_CREDENTIALS env var or local ADC.

import admin from 'firebase-admin';
import { faker } from '@faker-js/faker';

function parseArgs() {
  const args = Object.fromEntries(
    process.argv.slice(2).map((arg) => {
      const [k, v] = arg.replace(/^--/, '').split('=');
      return [k, v ?? true];
    })
  );
  return {
    count: Number(args.count ?? 1000),
    complexes: Number(args.complexes ?? 1),
    auth: Boolean(args.auth ?? false),
    emailDomain: args.emailDomain ?? 'example.test',
  };
}

async function initAdmin() {
  if (!admin.apps.length) {
    admin.initializeApp();
  }
  return { db: admin.firestore(), auth: admin.auth() };
}

function pickTower(idx) {
  const n = (idx % 10) + 1;
  return `Torre ${n}`;
}

function pickApartment(idx) {
  const floor = (idx % 20) + 1;
  const apt = (idx % 20) + 1;
  return `${floor}${String(apt).padStart(2, '0')}`;
}

async function createUsers({ count, complexes, auth: createAuth, emailDomain }) {
  const { db, auth } = await initAdmin();
  const start = Date.now();
  let createdDocs = 0;
  let createdAuth = 0;

  const batches = [];
  let batch = db.batch();
  let batchOps = 0;

  for (let i = 0; i < count; i++) {
    const complexId = `complex-${(i % complexes) + 1}`;
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${i}@${emailDomain}`;

    let uid = null;
    if (createAuth) {
      try {
        const res = await auth.createUser({ email, password: faker.internet.password({ length: 12 }), displayName: `${firstName} ${lastName}` });
        uid = res.uid;
        createdAuth++;
      } catch (e) {
        console.warn(`Auth create failed for ${email}:`, e.message);
      }
    }

    const docRef = db.collection('users').doc(uid ?? `fake-${i}`);
    batch.set(docRef, {
      uid,
      email,
      firstName,
      lastName,
      role: 'resident',
      complexId,
      tower: pickTower(i),
      apartment: pickApartment(i),
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      synthetic: true,
    });
    batchOps++;
    createdDocs++;

    if (batchOps >= 450) {
      batches.push(batch);
      batch = db.batch();
      batchOps = 0;
    }
  }

  if (batchOps > 0) batches.push(batch);

  // Commit all batches sequentially to avoid memory pressure
  for (const b of batches) {
    await b.commit();
  }

  const ms = Date.now() - start;
  console.log(`Users created: docs=${createdDocs}, auth=${createdAuth}, time=${ms}ms`);
}

const cfg = parseArgs();
createUsers(cfg)
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });

