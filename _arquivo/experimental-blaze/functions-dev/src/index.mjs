import { getApps, getApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { createFakeSeedGate } from '../../experiments/booking-service-poc/seed-gate.mjs';
import { createBooking, cancelBooking, transitionBooking, rescheduleBooking } from '../../functions/src/index.mjs';

const projectId = process.env.GCLOUD_PROJECT || JSON.parse(process.env.FIREBASE_CONFIG || '{}').projectId;
const localHost = value => /^(127\.0\.0\.1|localhost):\d+$/.test(value || '');
const localDemo = process.env.FUNCTIONS_EMULATOR === 'true'
  && projectId === 'demo-ordinium'
  && localHost(process.env.FIRESTORE_EMULATOR_HOST)
  && localHost(process.env.FIREBASE_AUTH_EMULATOR_HOST);

if (!localDemo) throw new Error('O entrypoint functions-dev só inicia nos emuladores locais demo-ordinium.');

const app = getApps()[0] ?? initializeApp({ projectId });
const db = getFirestore(app);
const options = { region: 'southamerica-east1', memory: '256MiB', maxInstances: 1, enforceAppCheck: false };
const gate = createFakeSeedGate({
  environment: 'dev', projectId, enabled: true,
  allowedProjects: { dev: 'demo-ordinium', hom: '' },
});
const exactKeys = (value, keys) => !!value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));

export { createBooking, cancelBooking, transitionBooking, rescheduleBooking };

export const seedDevDemo = onCall(options, async request => {
  if (!exactKeys(request.data, ['org']) || typeof request.data.org !== 'string'
    || !/^[A-Za-z0-9_-]{1,128}$/.test(request.data.org)) {
    throw new HttpsError('invalid-argument', 'Formato da solicitação inválido.');
  }
  if (!request.auth?.uid) throw new HttpsError('unauthenticated', 'Entre para continuar.');
  let user;
  try { user = await getAuth(app).getUser(request.auth.uid); }
  catch { throw new HttpsError('unauthenticated', 'A sessão não está mais disponível.'); }
  const ref = db.doc(`establishments/${request.data.org}`);
  const snapshot = await ref.get();
  const establishment = snapshot.data();
  const principal = { uid: user.uid, emailVerified: user.emailVerified === true,
    role: user.emailVerified === true && establishment?.ownerUid === user.uid ? 'manager' : 'customer' };
  try { gate.authorize(principal, establishment); }
  catch (error) { throw new HttpsError(error.code || 'permission-denied', error.message); }
  const runId = `seed_${user.uid}_${Date.now()}`;
  await db.runTransaction(async transaction => transaction.create(ref.collection('devSeedRuns').doc(runId), {
    kind: 'booking-smoke', actorUid: user.uid, createdAt: Timestamp.now(),
    fixture: { customerName: 'Cliente demonstração', phone: '5547999999999', status: 'pending' }, state: 'isolated',
  }));
  return { runId, state: 'isolated' };
});
