import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, signInAnonymously, createUserWithEmailAndPassword, signInWithEmailAndPassword, reload } from 'firebase/auth';
import { getFunctions, connectFunctionsEmulator, httpsCallable } from 'firebase/functions';
import { connectAuthEmulator } from 'firebase/auth';
import { createBookingGateway, createCallableBookingAdapter } from '../public/booking-gateway.js';

const PROJECT = 'demo-ordinium';
const HOST = '127.0.0.1';
const requireAdmin = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp: initializeAdminApp, deleteApp: deleteAdminApp } = requireAdmin('firebase-admin/app');
const { getAuth: getAdminAuth } = requireAdmin('firebase-admin/auth');
const { getFirestore, Timestamp } = requireAdmin('firebase-admin/firestore');

if (!/^(127\.0\.0\.1|localhost):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST || '')
  || !/^(127\.0\.0\.1|localhost):\d+$/.test(process.env.FIREBASE_AUTH_EMULATOR_HOST || '')) {
  throw new Error('A integração Fase C exige apenas os emuladores Auth e Firestore locais.');
}

const adminApp = initializeAdminApp({ projectId: PROJECT }, 'phase-c-integration');
const adminAuth = getAdminAuth(adminApp);
const adminDb = getFirestore(adminApp);
const date = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
const week = Array.from({ length: 7 }, () => ({ active: true, start: '08:00', end: '20:00', breakStart: '', breakEnd: '' }));
const apps = [];

async function seedUnit(org) {
  await adminDb.doc(`establishments/${org}`).set({ ownerUid: `owner-${org}`, name: 'Unidade de teste', segment: 'barbearia', createdAt: Timestamp.now() });
  await adminDb.doc(`platformSubscriptions/${org}`).set({ status: 'active', expiresAt: Timestamp.fromMillis(Date.now() + 30 * 86400000), until: date, monthlyCents: 8990, updatedAt: Timestamp.now() });
  await adminDb.doc(`establishments/${org}/professionals/p`).set({ uid: `staff-${org}`, name: 'Profissional de teste', specialty: 'Barbearia', email: '', photo: '', active: true, serviceIds: ['s'], createdAt: Timestamp.now() });
  await adminDb.doc(`establishments/${org}/professionals/p2`).set({ uid: `staff2-${org}`, name: 'Profissional dois', specialty: 'Barbearia', email: '', photo: '', active: true, serviceIds: ['s'], createdAt: Timestamp.now() });
  await adminDb.doc(`establishments/${org}/services/s`).set({ name: 'Corte', priceCents: 4500, duration: 30, active: true, comboParts: [], createdAt: Timestamp.now() });
  for (const id of ['p', 'p2']) await adminDb.doc(`establishments/${org}/availability/${id}`).set({ week, daysOff: [] });
  await adminDb.doc(`publicCatalogs/${org}`).set({ name: 'Unidade de teste', brand: {}, policy: '', professionals: [], services: [] });
}

function input(org, changes = {}) {
  return { org, professional: 'p', serviceIds: ['s'], date, time: '10:00', name: 'Cliente rápido', phone: '5547999999999', ...changes };
}

async function client({ email, password = 'TestPass123!' } = {}) {
  const app = initializeApp({ projectId: PROJECT, apiKey: 'demo-key' }, `client-${randomUUID()}`);
  apps.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, `http://${HOST}:9099`, { disableWarnings: true });
  const functions = getFunctions(app, 'southamerica-east1');
  connectFunctionsEmulator(functions, HOST, 5001);
  if (!email) await signInAnonymously(auth);
  else await signInWithEmailAndPassword(auth, email, password);
  return { app, auth, functions };
}

async function createVerifiedUser(email, password = 'TestPass123!') {
  const credential = await adminAuth.createUser({ email, password, emailVerified: true });
  return credential.uid;
}

const bookingId = (org, uid, key) => 'srv_' + createHash('sha256').update(`${org}/${uid}/${key}`).digest('hex').slice(0, 32);
const idemId = (uid, key) => createHash('sha256').update(`${uid}\u0000${key}`).digest('hex');
const callCreate = (functions, value, key = randomUUID()) => httpsCallable(functions, 'createBooking')({ input: value, idempotencyKey: key });
const callCancel = (functions, org, id) => httpsCallable(functions, 'cancelBooking')({ org, bookingId: id });
const callReschedule = (functions, org, id, value, idempotencyKey) => httpsCallable(functions, 'rescheduleBooking')({ org, bookingId: id, input: value, idempotencyKey });
const rejectCode = (promise, code) => assert.rejects(promise, error => error.code === `functions/${code}`);

test('Callable Functions + Auth + Firestore: transações, isolamento e seed local', async t => {
  try {
    await t.test('sessão anônima agenda sem OTP e preço/duração vêm do catálogo', async () => {
      const org = `c-${randomUUID()}`; await seedUnit(org);
      const c = await client();
      const gateway = createBookingGateway({ mode: 'callable', callable: createCallableBookingAdapter({ functions: c.functions, httpsCallable }) });
      const data = await gateway.create({ input: input(org), idempotencyKey: 'anon-key' });
      assert.equal(data.booking.uid, c.auth.currentUser.uid);
      assert.equal(data.booking.priceCents, 4500);
      assert.equal(data.booking.duration, 30);
      assert.equal(data.booking.email, '');
      assert.equal((await adminDb.doc(`establishments/${org}/bookingRequests/${data.booking.id}`).get()).exists, true);
      assert.equal((await adminDb.doc(`establishments/${org}/bookingLocks/p_${date}`).get()).data().slots.length, 1);
    });

    await t.test('sem sessão e payload privilegiado são recusados', async () => {
      const org = `c-${randomUUID()}`; await seedUnit(org);
      const app = initializeApp({ projectId: PROJECT, apiKey: 'demo-key' }, `client-${randomUUID()}`); apps.push(app);
      const functions = getFunctions(app, 'southamerica-east1'); connectFunctionsEmulator(functions, HOST, 5001);
      await rejectCode(httpsCallable(functions, 'createBooking')({ input: input(org), idempotencyKey: 'no-auth' }), 'unauthenticated');
      const c = await client();
      await rejectCode(callCreate(c.functions, { ...input(org), uid: 'victim', priceCents: 1 }, 'forged'), 'invalid-argument');
      assert.equal((await adminDb.collection(`establishments/${org}/bookingRequests`).get()).size, 0);
    });

    await t.test('conta de cliente exige e-mail verificado e vínculo de cliente', async () => {
      const org = `c-${randomUUID()}`; await seedUnit(org);
      const email = `customer-${randomUUID()}@example.test`, uid = await createVerifiedUser(email);
      await adminDb.doc(`customerAccounts/${uid}`).set({ role: 'customer' });
      const c = await client({ email });
      await reload(c.auth.currentUser); await c.auth.currentUser.getIdToken(true);
      const { data } = await callCreate(c.functions, input(org), 'verified-customer');
      assert.equal(data.booking.email, email);
      assert.equal(data.booking.uid, uid);
    });

    await t.test('retry idempotente devolve a mesma reserva sem duplicar', async () => {
      const org = `c-${randomUUID()}`; await seedUnit(org);
      const c = await client();
      const first = await callCreate(c.functions, input(org), 'same-retry');
      const retry = await callCreate(c.functions, input(org), 'same-retry');
      assert.equal(first.data.booking.id, retry.data.booking.id);
      assert.equal(retry.data.replay, true);
      const reordered = { phone: '5547999999999', name: 'Cliente rápido ', time: '10:00', date, serviceIds: ['s'], professional: 'p', org };
      assert.equal((await callCreate(c.functions, reordered, 'same-retry')).data.replay, true);
      await rejectCode(callCreate(c.functions, input(org, { time: '11:00' }), 'same-retry'), 'already-exists');
      assert.equal((await adminDb.collection(`establishments/${org}/bookingRequests`).get()).size, 1);
    });

    await t.test('interseção de horários é recusada e não grava reserva parcial', async () => {
      const org = `c-${randomUUID()}`; await seedUnit(org);
      const a = await client(), b = await client();
      await callCreate(a.functions, input(org), 'overlap-a');
      await rejectCode(callCreate(b.functions, input(org), 'overlap-b'), 'already-exists');
      assert.equal((await adminDb.collection(`establishments/${org}/bookingRequests`).get()).size, 1);
      assert.equal((await adminDb.collection(`establishments/${org}/bookingLocks`).get()).size, 1);
      assert.equal((await adminDb.doc(`establishments/${org}/quickLimits/${b.auth.currentUser.uid}`).get()).exists, false);
    });

    await t.test('durações diferentes rejeitam sobreposição parcial e aceitam limites exatos/profissional distinto', async () => {
      const org = `duration-${randomUUID()}`; await seedUnit(org);
      await adminDb.doc(`establishments/${org}/services/short`).set({ name: 'Serviço curto', priceCents: 1000, duration: 15, active: true, comboParts: [], createdAt: Timestamp.now() });
      await adminDb.doc(`establishments/${org}/professionals/p`).update({ serviceIds: ['s', 'short'] });
      await adminDb.doc(`establishments/${org}/professionals/p2`).update({ serviceIds: ['s', 'short'] });
      const a = await client(), b = await client(), c = await client();
      await callCreate(a.functions, input(org), 'duration-long');
      await rejectCode(callCreate(b.functions, input(org, { serviceIds: ['short'], time: '10:15' }), 'duration-overlap'), 'already-exists');
      await callCreate(c.functions, input(org, { serviceIds: ['short'], time: '10:30' }), 'duration-boundary');
      const independent = await client();
      await callCreate(independent.functions, input(org, { professional: 'p2', time: '10:00' }), 'duration-independent-pro');
      assert.equal((await adminDb.collection(`establishments/${org}/bookingRequests`).get()).size, 3);
    });

    await t.test('2, 8, 16, 24 e 32 concorrentes no mesmo horário deixam um único vencedor', async t2 => {
      const stressCounts = (process.env.ORDINIUM_STRESS_COUNTS || '2,8,16,24,32,64,128').split(',').map(Number).filter(Number.isInteger);
      for (const count of stressCounts) await t2.test(`${count} concorrentes`, async () => {
        const org = `race-${count}-${randomUUID()}`; await seedUnit(org);
        const clients = await Promise.all(Array.from({ length: count }, () => client()));
        const results = await Promise.allSettled(clients.map((c, i) => callCreate(c.functions, input(org), `race-${count}-${i}`)));
        const winners = results.filter(x => x.status === 'fulfilled');
        assert.equal(winners.length, 1, `resultados: ${results.map(x => x.status === 'rejected' ? x.reason?.code || x.reason?.message : 'ok').join(',')}`);
        const rejected = results.filter(x => x.status === 'rejected');
        assert.equal(rejected.length, count - 1);
        assert.ok(rejected.every(x => ['functions/already-exists', 'functions/resource-exhausted'].includes(x.reason?.code)),
          `erro fora da recusa de conflito: ${rejected.map(x => x.reason?.code || x.reason?.message).join(',')}`);
        const bookings = await adminDb.collection(`establishments/${org}/bookingRequests`).get();
        const locks = await adminDb.collection(`establishments/${org}/bookingLocks`).get();
        const quotas = await adminDb.collection(`establishments/${org}/quickLimits`).get();
        assert.equal(bookings.size, 1); assert.equal(locks.size, 1); assert.equal(quotas.size, 1);
        assert.equal(locks.docs[0].data().slots.length, 1);
        assert.equal(clients.filter(c => results[clients.indexOf(c)].status === 'fulfilled')[0].auth.currentUser.uid, quotas.docs[0].id);
      });
    });

    await t.test('transição KDS valida papel e mantém efeitos em Firestore atomicamente', async () => {
      const org = `kds-${randomUUID()}`; await seedUnit(org);
      const guest = await client();
      const { data } = await callCreate(guest.functions, input(org), 'kds-booking');
      await rejectCode(httpsCallable(guest.functions, 'transitionBooking')({ org, bookingId: data.booking.id, status: 'confirmed' }), 'permission-denied');
      const managerEmail = `owner-${org}@example.test`, managerUid = await createVerifiedUser(managerEmail);
      await adminDb.doc(`establishments/${org}`).update({ ownerUid: managerUid });
      const manager = await client({ email: managerEmail });
      await httpsCallable(manager.functions, 'transitionBooking')({ org, bookingId: data.booking.id, status: 'confirmed' });
      const staffEmail = `staff-${org}@example.test`, staffUid = await createVerifiedUser(staffEmail);
      await adminDb.doc(`establishments/${org}/professionals/p`).update({ uid: staffUid });
      const staff = await client({ email: staffEmail });
      const rewardRef = adminDb.doc(`establishments/${org}/milestoneRedemptions/${guest.auth.currentUser.uid}_100`);
      await rewardRef.set({ uid: guest.auth.currentUser.uid, goal: 100, name: 'Corte grátis', bookingId: data.booking.id, state: 'reserved', origin: 'online' });
      await rejectCode(httpsCallable(staff.functions, 'transitionBooking')({ org, bookingId: data.booking.id, status: 'completed' }), 'failed-precondition');
      assert.equal((await adminDb.doc(`establishments/${org}/bookingRequests/${data.booking.id}`).get()).data().status, 'confirmed');
      assert.equal((await rewardRef.get()).data().state, 'reserved');
      assert.equal((await adminDb.doc(`establishments/${org}/commissionEntries/${data.booking.id}`).get()).exists, false);
      await httpsCallable(staff.functions, 'transitionBooking')({ org, bookingId: data.booking.id, status: 'completed', rewardAction: 'deliver' });
      assert.equal((await adminDb.doc(`establishments/${org}/bookingRequests/${data.booking.id}`).get()).data().status, 'completed');
      assert.equal((await adminDb.doc(`establishments/${org}/loyaltyPoints9014/${guest.auth.currentUser.uid}`).get()).data().count, 1);
      assert.equal((await adminDb.doc(`establishments/${org}/commissionEntries/${data.booking.id}`).get()).exists, true);
      assert.equal((await rewardRef.get()).data().state, 'delivered');
      assert.equal((await rewardRef.get()).data().redeemedBy, staffUid);
      assert.equal((await adminDb.doc(`establishments/${org}/auditEvents/${data.booking.id}_completed`).get()).exists, true);

      const { data: adminBooking } = await callCreate(guest.functions, input(org, { time: '11:00' }), 'superadmin-kds-booking');
      const adminEmail = `super-${org}@example.test`, adminUid = await createVerifiedUser(adminEmail);
      await adminDb.doc(`platformAdmins/${adminUid}`).set({ active: true });
      const superAdmin = await client({ email: adminEmail });
      await httpsCallable(superAdmin.functions, 'transitionBooking')({ org, bookingId: adminBooking.booking.id, status: 'cancelled', reason: 'Ajuste administrativo autorizado' });
      assert.equal((await adminDb.doc(`establishments/${org}/bookingRequests/${adminBooking.booking.id}`).get()).data().status, 'cancelled');
      assert.equal((await adminDb.doc(`establishments/${org}/auditEvents/${adminBooking.booking.id}_cancelled`).get()).exists, true);
    });

    await t.test('horários, profissionais e unidades independentes podem confirmar juntos', async () => {
      const orgA = `ind-a-${randomUUID()}`, orgB = `ind-b-${randomUUID()}`; await Promise.all([seedUnit(orgA), seedUnit(orgB)]);
      const clients = await Promise.all(Array.from({ length: 4 }, () => client()));
      const results = await Promise.all([
        callCreate(clients[0].functions, input(orgA, { time: '10:00' }), 'ind-a-1'),
        callCreate(clients[1].functions, input(orgA, { time: '11:00' }), 'ind-a-2'),
        callCreate(clients[2].functions, input(orgA, { professional: 'p2', time: '10:00' }), 'ind-pro'),
        callCreate(clients[3].functions, input(orgB, { time: '10:00' }), 'ind-org'),
      ]);
      assert.equal(results.length, 4);
      assert.equal((await adminDb.collection(`establishments/${orgA}/bookingRequests`).get()).size, 3);
      assert.equal((await adminDb.collection(`establishments/${orgB}/bookingRequests`).get()).size, 1);
    });

    await t.test('cancelamento autorizado libera lock; terceiro é recusado e retry não duplica auditoria', async () => {
      const org = `cancel-${randomUUID()}`; await seedUnit(org);
      const guest = await client(), stranger = await client();
      const { data } = await callCreate(guest.functions, input(org), 'cancel-me');
      await rejectCode(callCancel(stranger.functions, org, data.booking.id), 'permission-denied');
      const managerEmail = `owner-${org}@example.test`, managerUid = await createVerifiedUser(managerEmail);
      await adminDb.doc(`establishments/${org}`).update({ ownerUid: managerUid });
      const manager = await client({ email: managerEmail });
      await callCancel(manager.functions, org, data.booking.id);
      await callCancel(manager.functions, org, data.booking.id);
      assert.equal((await adminDb.doc(`establishments/${org}/bookingRequests/${data.booking.id}`).get()).data().status, 'cancelled');
      assert.equal((await adminDb.doc(`establishments/${org}/bookingLocks/p_${date}`).get()).data().slots.length, 0);
      assert.equal((await adminDb.doc(`establishments/${org}/loyaltyClosed9014/${data.booking.id}`).get()).data().closed, true);
      assert.equal((await adminDb.collection(`establishments/${org}/auditEvents`).get()).size, 2);
    });

    await t.test('cliente cancela a própria reserva e fecha vínculos de fidelidade atomicamente', async () => {
      const org = `customer-cancel-${randomUUID()}`; await seedUnit(org);
      const guest = await client();
      const { data } = await callCreate(guest.functions, input(org), 'customer-cancel');
      await callCancel(guest.functions, org, data.booking.id);
      const [booking, lock, closed, audits] = await Promise.all([
        adminDb.doc(`establishments/${org}/bookingRequests/${data.booking.id}`).get(),
        adminDb.doc(`establishments/${org}/bookingLocks/p_${date}`).get(),
        adminDb.doc(`establishments/${org}/loyaltyClosed9014/${data.booking.id}`).get(),
        adminDb.collection(`establishments/${org}/auditEvents`).get(),
      ]);
      assert.equal(booking.data().status, 'cancelled');
      assert.equal(lock.data().slots.length, 0);
      assert.equal(closed.data().closed, true);
      assert.equal(audits.size, 2);
    });

    await t.test('reagendamento é atômico, idempotente e rejeita reutilização da chave com payload distinto', async () => {
      const org = `reschedule-${randomUUID()}`; await seedUnit(org);
      const guest = await client();
      const { data } = await callCreate(guest.functions, input(org), 'reschedule-source');
      const target = { professional: 'p', serviceIds: ['s'], date, time: '11:00' };
      const first = await callReschedule(guest.functions, org, data.booking.id, target, 'move-key');
      assert.equal(first.data.booking.time, '11:00');
      assert.equal(first.data.replay, false);
      assert.equal((await adminDb.doc(`establishments/${org}/bookingLocks/p_${date}`).get()).data().slots.map(slot => slot.start).join(','), '660');
      const replay = await callReschedule(guest.functions, org, data.booking.id, target, 'move-key');
      assert.equal(replay.data.replay, true);
      await rejectCode(callReschedule(guest.functions, org, data.booking.id, { ...target, time: '12:00' }, 'move-key'), 'already-exists');
      await callCreate(guest.functions, input(org, { time: '12:00' }), 'blocking-booking');
      const moved = await adminDb.doc(`establishments/${org}/bookingRequests/${data.booking.id}`).get();
      assert.equal(moved.data().time, '11:00');
      assert.equal((await adminDb.collection(`establishments/${org}/auditEvents`).get()).size, 3);
      await rejectCode(callReschedule(guest.functions, org, data.booking.id,
        { professional: 'p', serviceIds: ['s'], date, time: '12:15' }, 'overlapping-move'), 'already-exists');
      assert.equal((await adminDb.doc(`establishments/${org}/bookingRequests/${data.booking.id}`).get()).data().time, '11:00');
    });

    await t.test('retries concorrentes de reagendamento e cancelamento mantêm locks e auditoria consistentes', async () => {
      const org = `retry-ops-${randomUUID()}`; await seedUnit(org);
      const guest = await client();
      const { data } = await callCreate(guest.functions, input(org), 'concurrent-ops-create');
      const target = { professional: 'p', serviceIds: ['s'], date, time: '11:00' };
      const moves = await Promise.all(Array.from({ length: 8 }, () => callReschedule(guest.functions, org, data.booking.id, target, 'same-move')));
      assert.equal(moves.filter(result => result.data.replay === false).length, 1);
      assert.equal(moves.filter(result => result.data.replay === true).length, 7);
      const cancels = await Promise.all(Array.from({ length: 8 }, () => callCancel(guest.functions, org, data.booking.id)));
      assert.ok(cancels.every(result => result.data.status === 'cancelled'));
      const lock = (await adminDb.doc(`establishments/${org}/bookingLocks/p_${date}`).get()).data();
      assert.equal(lock.slots.length, 0);
      assert.equal((await adminDb.collection(`establishments/${org}/auditEvents`).get()).size, 3);
    });

    await t.test('duas reservas concorrentes não são reagendadas para o mesmo slot', async () => {
      const org = `race-move-${randomUUID()}`; await seedUnit(org);
      const [a, b] = await Promise.all([client(), client()]);
      const [one, two] = await Promise.all([
        callCreate(a.functions, input(org, { time: '10:00' }), 'move-source-a'),
        callCreate(b.functions, input(org, { time: '11:00' }), 'move-source-b'),
      ]);
      const outcomes = await Promise.allSettled([
        callReschedule(a.functions, org, one.data.booking.id, { professional: 'p', serviceIds: ['s'], date, time: '12:00' }, 'move-race-a'),
        callReschedule(b.functions, org, two.data.booking.id, { professional: 'p', serviceIds: ['s'], date, time: '12:00' }, 'move-race-b'),
      ]);
      assert.equal(outcomes.filter(outcome => outcome.status === 'fulfilled').length, 1);
      const rejected = outcomes.filter(outcome => outcome.status === 'rejected');
      assert.equal(rejected.length, 1);
      assert.ok(['functions/already-exists', 'functions/resource-exhausted'].includes(rejected[0].reason?.code));
      const snapshots = await Promise.all([one, two].map(({ data: created }) =>
        adminDb.doc(`establishments/${org}/bookingRequests/${created.booking.id}`).get()));
      assert.equal(snapshots.filter(snapshot => snapshot.data().time === '12:00').length, 1);
      const lock = (await adminDb.doc(`establishments/${org}/bookingLocks/p_${date}`).get()).data();
      assert.equal(lock.slots.length, 2);
      assert.equal(lock.slots.filter(slot => slot.start === 720).length, 1);
      assert.equal((await adminDb.collection(`establishments/${org}/auditEvents`).get()).size, 3);
    });

    await t.test('falha no último create não comita reserva, lock, quota ou idempotência', async () => {
      const org = `atomic-${randomUUID()}`; await seedUnit(org);
      const c = await client(), key = 'audit-collision', id = bookingId(org, c.auth.currentUser.uid, key);
      await adminDb.doc(`establishments/${org}/auditEvents/${id}_created`).set({ bookingId: id, from: '', to: 'pending', actor: 'fixture', createdAt: Timestamp.now() });
      await rejectCode(callCreate(c.functions, input(org), key), 'already-exists');
      assert.equal((await adminDb.doc(`establishments/${org}/bookingRequests/${id}`).get()).exists, false);
      assert.equal((await adminDb.doc(`establishments/${org}/bookingLocks/p_${date}`).get()).exists, false);
      assert.equal((await adminDb.doc(`establishments/${org}/quickLimits/${c.auth.currentUser.uid}`).get()).exists, false);
      assert.equal((await adminDb.doc(`establishments/${org}/bookingIdempotency/${idemId(c.auth.currentUser.uid, key)}`).get()).exists, false);
    });

    await t.test('gate de seed funciona somente como callable local DEV para gestor proprietário', async () => {
      const org = `seed-${randomUUID()}`; await seedUnit(org);
      const ownerEmail = `owner-${org}@example.test`, ownerUid = await createVerifiedUser(ownerEmail);
      await adminDb.doc(`establishments/${org}`).update({ ownerUid });
      const owner = await client({ email: ownerEmail });
      const result = await httpsCallable(owner.functions, 'seedDevDemo')({ org });
      assert.equal(result.data.state, 'isolated');
      assert.equal((await adminDb.collection(`establishments/${org}/devSeedRuns`).get()).size, 1);
      const managerEmail = `manager-${randomUUID()}@example.test`; await createVerifiedUser(managerEmail);
      const nonOwner = await client({ email: managerEmail });
      await rejectCode(httpsCallable(nonOwner.functions, 'seedDevDemo')({ org }), 'permission-denied');
    });
  } finally {
    for (const app of apps) await deleteApp(app).catch(() => {});
    await deleteAdminApp(adminApp).catch(() => {});
  }
});
