import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, limit, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';

if (!/^(127\.0\.0\.1|localhost):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST || '')) throw new Error('Rules híbridas exigem apenas Firestore Emulator local.');
let env;
const now = Date.now(), future = new Date(now + 7 * 86400000).toISOString().slice(0, 10);
const docRef = (db, org, kind, id) => doc(db, 'establishments', org, kind, id);

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-ordinium',
    firestore: { rules: readFileSync(new URL('../firestore.hybrid.rules', import.meta.url), 'utf8') },
  });
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore(), org = 'rules-unit', manager = 'manager-rules', staff = 'staff-rules', customer = 'customer-rules', guest = 'guest-rules';
    await setDoc(doc(db, 'establishments', org), { ownerUid: manager, name: 'Unidade Rules', segment: 'barbearia', createdAt: new Date(now - 86400000) });
    await setDoc(doc(db, 'platformSubscriptions', org), { status: 'active', expiresAt: new Date(now + 30 * 86400000), until: future, monthlyCents: 8990, updatedAt: new Date(now) });
    await setDoc(doc(db, 'platformAdmins', 'super-rules'), {});
    await setDoc(doc(db, 'managerAccounts', manager), { role: 'manager' });
    await setDoc(doc(db, 'customerAccounts', customer), { role: 'customer' });
    await setDoc(doc(db, 'establishments', org, 'professionals', 'p'), { uid: staff, active: true, serviceIds: ['s'], name: 'Profissional', specialty: 'barbearia', email: '', photo: '', createdAt: new Date(now) });
    await setDoc(doc(db, 'publicCatalogs', org), { name: 'Unidade Rules', brand: {}, policy: '', professionals: [], services: [] });
    await setDoc(doc(db, 'establishments', org, 'bookingRequests', 'own-customer'), { uid: customer, email: 'customer@example.test', name: 'Cliente', phone: '5547999999999', professional: 'p', service: 's', serviceIds: ['s'], date: future, time: '10:00', priceCents: 4500, duration: 30, status: 'pending', createdAt: new Date(now) });
    await setDoc(doc(db, 'establishments', org, 'bookingLocks', `p_${future}`), { professional: 'p', date: future, slots: [{ id: 'own-customer', start: 600, end: 630 }], orderedVersion: 1 });
    await setDoc(doc(db, 'establishments', org, 'quickLimits', guest), { at: new Date(now), booking: 'own-customer' });
  });
});
after(async () => env?.cleanup());

const dbFor = (uid, provider = 'password') => env.authenticatedContext(uid, { email_verified: true, email: `${uid}@example.test`, firebase: { sign_in_provider: provider } }).firestore();

test('Rules híbridas: cinco perfis, KDS e bloqueio de bypass direto', async t => {
  const org = 'rules-unit', manager = 'manager-rules', staff = 'staff-rules', customer = 'customer-rules', guest = 'guest-rules';
  const mgrDb = dbFor(manager), staffDb = dbFor(staff), customerDb = dbFor(customer), guestDb = dbFor(guest, 'anonymous'), adminDb = dbFor('super-rules');
  const bookingPath = () => docRef(customerDb, org, 'bookingRequests', 'own-customer');

  await t.test('consulta pública autorizada e leitura isolada para cliente, profissional e gestor', async () => {
    await assertSucceeds(getDoc(doc(guestDb, 'publicCatalogs', org)));
    await assertSucceeds(getDocs(query(collection(customerDb, 'establishments', org, 'bookingRequests'), where('uid', '==', customer))));
    await assertSucceeds(getDoc(docRef(staffDb, org, 'bookingRequests', 'own-customer')));
    await assertSucceeds(getDocs(collection(mgrDb, 'establishments', org, 'bookingRequests')));
    await assertSucceeds(getDoc(doc(adminDb, 'platformSubscriptions', org)));
    await assertFails(getDoc(doc(guestDb, 'establishments', org, 'customers', 'private')));
  });

  await t.test('cliente não cria reserva, lock ou quota diretamente', async () => {
    const booking = { uid: guest, email: '', name: 'Teste', phone: '5547999999999', professional: 'p', service: 's', serviceIds: ['s'], date: future, time: '11:00', priceCents: 4500, duration: 30, status: 'pending', createdAt: serverTimestamp() };
    await assertFails(setDoc(docRef(guestDb, org, 'bookingRequests', 'bypass'), booking));
    await assertFails(setDoc(docRef(guestDb, org, 'bookingLocks', `p2_${future}`), { professional: 'p2', date: future, slots: [] }));
    await assertFails(setDoc(docRef(guestDb, org, 'quickLimits', 'guest-other'), { at: serverTimestamp(), booking: 'bypass' }));
    await assertFails(updateDoc(docRef(customerDb, org, 'bookingRequests', 'own-customer'), { status: 'cancelled', cancelReason: 'Cancelamento direto', cancelledBy: customer, cancelledAt: serverTimestamp() }));
  });

  await t.test('transições do KDS são callable-only e Rules negam writes parciais', async () => {
    const booking = docRef(mgrDb, org, 'bookingRequests', 'own-customer');
    const confirm = writeBatch(mgrDb);
    confirm.update(booking, { status: 'confirmed' });
    confirm.set(docRef(mgrDb, org, 'auditEvents', 'own-customer_confirmed'), { bookingId: 'own-customer', from: 'pending', to: 'confirmed', actor: manager, createdAt: serverTimestamp() });
    await assertFails(confirm.commit());
    assert.equal((await getDoc(docRef(mgrDb, org, 'bookingRequests', 'own-customer'))).data().status, 'pending');
    assert.equal((await getDoc(docRef(mgrDb, org, 'auditEvents', 'own-customer_confirmed'))).exists(), false);

    const noShow = writeBatch(staffDb);
    noShow.update(docRef(staffDb, org, 'bookingRequests', 'own-customer'), { status: 'no_show' });
    noShow.set(docRef(staffDb, org, 'auditEvents', 'own-customer_no_show'), { bookingId: 'own-customer', from: 'confirmed', to: 'no_show', actor: staff, createdAt: serverTimestamp() });
    await assertFails(noShow.commit());
    assert.equal((await getDoc(docRef(mgrDb, org, 'bookingRequests', 'own-customer'))).data().status, 'pending');
    assert.equal((await getDoc(docRef(mgrDb, org, 'auditEvents', 'own-customer_no_show'))).exists(), false);
  });
});
