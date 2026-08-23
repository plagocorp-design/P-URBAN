// ESM script to simulate concurrent listeners and actions on Firestore
// Usage:
//   node src/scripts/simulateLoad.js --listeners=200 --actions=300 --complexId=complex-1 --concurrency=50 --duration=60
// Requires GOOGLE_APPLICATION_CREDENTIALS env var or local ADC.

import admin from 'firebase-admin';
import pLimit from 'p-limit';
import { faker } from '@faker-js/faker';

function parseArgs() {
  const args = Object.fromEntries(
    process.argv.slice(2).map((arg) => {
      const [k, v] = arg.replace(/^--/, '').split('=');
      return [k, v ?? true];
    })
  );
  return {
    listeners: Number(args.listeners ?? 100),
    actions: Number(args.actions ?? 300),
    complexId: args.complexId ?? 'complex-1',
    concurrency: Number(args.concurrency ?? 50),
    duration: Number(args.duration ?? 60), // seconds
  };
}

async function initAdmin() {
  if (!admin.apps.length) {
    admin.initializeApp();
  }
  return admin.firestore();
}

function randomPlate() {
  const letters = faker.string.alpha({ length: 3, casing: 'upper' });
  const nums = faker.string.numeric(3);
  return `${letters}${nums}`;
}

async function simulate({ listeners, actions, complexId, concurrency, duration }) {
  const db = await initAdmin();
  const unsubscribers = [];
  let snapshotsReceived = 0;
  const latencies = [];
  let writesCompleted = 0;
  let writeErrors = 0;

  console.log(`Starting ${listeners} listeners for complexId=${complexId}`);
  for (let i = 0; i < listeners; i++) {
    const q = db.collection('parking_entries')
      .where('complexId', '==', complexId)
      .limit(50);
    const unsub = q.onSnapshot(
      (snap) => {
        snapshotsReceived++;
        const now = Date.now();
        for (const change of snap.docChanges()) {
          if (change.type === 'added') {
            const d = change.doc.data();
            if (d && typeof d.clientCreatedAt === 'number') {
              latencies.push(now - d.clientCreatedAt);
            }
          }
        }
      },
      (err) => { console.warn('Listener error:', err.message); }
    );
    unsubscribers.push(unsub);
  }

  console.log(`Dispatching ${actions} actions with concurrency=${concurrency}`);
  const limit = pLimit(concurrency);
  const startWrites = Date.now();
  const tasks = Array.from({ length: actions }, (_, i) => limit(async () => {
    try {
      await db.collection('parking_entries').add({
        plate: randomPlate(),
        type: faker.helpers.arrayElement(['CARRO', 'MOTO']),
        complexId,
        residentId: `fake-${i}`,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        clientCreatedAt: Date.now(),
        status: 'active',
        synthetic: true,
      });
      writesCompleted++;
    } catch (e) {
      writeErrors++;
      if (writeErrors < 5) console.warn('Write error:', e.message);
    }
  }));

  await Promise.all(tasks);
  const writeMs = Date.now() - startWrites;

  console.log(`Writes done: ok=${writesCompleted}, errors=${writeErrors}, time=${writeMs}ms`);
  console.log(`Holding listeners for ${duration}s to collect events...`);
  await new Promise((res) => setTimeout(res, duration * 1000));

  const count = latencies.length;
  const sorted = latencies.slice().sort((a,b)=>a-b);
  const avg = count ? Math.round(sorted.reduce((s,v)=>s+v,0)/count) : 0;
  const p = (q) => sorted.length ? sorted[Math.min(sorted.length-1, Math.floor(q*sorted.length)-1)] : 0;
  console.log(`Snapshots received across listeners: ${snapshotsReceived}`);
  console.log(`Delivery latency: count=${count}, avg=${avg}ms, p50=${p(0.5)}ms, p95=${p(0.95)}ms, p99=${p(0.99)}ms`);
  console.log('Shutting down listeners...');
  for (const u of unsubscribers) {
    try { u(); } catch {}
  }
}

const cfg = parseArgs();
simulate(cfg)
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
