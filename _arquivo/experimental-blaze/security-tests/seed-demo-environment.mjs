import { createRequire } from 'node:module';

const projectId = process.env.GCLOUD_PROJECT;
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST;
if (projectId !== 'demo-ordinium'
  || !/^(127\.0\.0\.1|localhost):9099$/.test(authHost || '')
  || !/^(127\.0\.0\.1|localhost):8080$/.test(firestoreHost || '')) {
  throw new Error('Seed bloqueado: exige exclusivamente Auth/Firestore locais do projeto demo-ordinium.');
}

const requireAdmin = createRequire(new URL('../functions-dev/package.json', import.meta.url));
const { initializeApp, deleteApp } = requireAdmin('firebase-admin/app');
const { getAuth } = requireAdmin('firebase-admin/auth');
const { getFirestore, Timestamp } = requireAdmin('firebase-admin/firestore');

const app = initializeApp({ projectId }, 'ordinium-local-demo-seed');
const auth = getAuth(app);
const db = getFirestore(app);
const org = 'ordinium-demo';
const password = 'DemoOrdinium!2026';
const daysFromNow = (count) => {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + count);
  return date.toISOString().slice(0, 10);
};
const now = Timestamp.now();
const accountSpecs = [
  { key: 'superadmin', email: 'superadmin@ordinium.test', name: 'Super Admin Demonstração' },
  { key: 'manager', email: 'gestor@ordinium.test', name: 'Marina Gestora' },
  { key: 'staff', email: 'profissional@ordinium.test', name: 'Rafael Profissional' },
  { key: 'customer', email: 'cliente@ordinium.test', name: 'Camila Cliente' },
];
const accounts = {};

try {
  for (const spec of accountSpecs) {
    let user;
    try {
      user = await auth.getUserByEmail(spec.email);
      user = await auth.updateUser(user.uid, { password, displayName: spec.name, emailVerified: true, disabled: false });
    } catch (error) {
      if (error.code !== 'auth/user-not-found') throw error;
      user = await auth.createUser({ email: spec.email, password, displayName: spec.name, emailVerified: true });
    }
    accounts[spec.key] = user.uid;
  }

  const future = daysFromNow;
  const expiresAt = Timestamp.fromDate(new Date(Date.now() + 90 * 86400000));
  const week = Array.from({ length: 7 }, () => ({ active: true, start: '08:00', end: '20:00', breakStart: '12:00', breakEnd: '13:00' }));
  const brand = { address: 'Rua das Palmeiras, 120 — Centro', phone: '5547999001122', accent: '#d4ae63', logo: '' };
  const professionals = [
    { id: 'rafael', uid: accounts.staff, name: 'Rafael Profissional', specialty: 'Barbeiro', email: 'profissional@ordinium.test', photo: '', serviceIds: ['corte-classico', 'barba', 'combo-corte-barba'], active: true, createdAt: now },
    { id: 'lucas', uid: 'demo-lucas-profissional', name: 'Lucas Barbeiro', specialty: 'Barbeiro', email: 'lucas@ordinium.test', photo: '', serviceIds: ['corte-classico', 'barba'], active: true, createdAt: now },
  ];
  const services = [
    { id: 'corte-classico', name: 'Corte clássico', priceCents: 4500, duration: 30, categoryId: 'cabelo', active: true, comboParts: [], createdAt: now },
    { id: 'barba', name: 'Barba completa', priceCents: 3000, duration: 20, categoryId: 'barba', active: true, comboParts: [], createdAt: now },
    { id: 'combo-corte-barba', name: 'Corte + barba', priceCents: 6500, duration: 50, categoryId: 'combos', active: true, comboParts: ['corte-classico', 'barba'], createdAt: now },
  ];
  const futureBookings = [
    { id: 'demo-pendente', date: future(1), time: '09:00', professional: 'rafael', serviceIds: ['corte-classico'], status: 'pending', name: 'Camila Cliente' },
    { id: 'demo-confirmado', date: future(1), time: '10:00', professional: 'lucas', serviceIds: ['barba'], status: 'confirmed', name: 'Bruno Martins' },
    { id: 'demo-reagendavel', date: future(2), time: '11:00', professional: 'rafael', serviceIds: ['combo-corte-barba'], status: 'confirmed', name: 'Camila Cliente' },
  ];
  const pastBookings = [
    { id: 'demo-concluido', date: future(-1), time: '10:00', professional: 'rafael', serviceIds: ['corte-classico'], status: 'completed', name: 'Camila Cliente' },
    { id: 'demo-cancelado', date: future(-2), time: '14:00', professional: 'lucas', serviceIds: ['barba'], status: 'cancelled', name: 'Bruno Martins' },
    { id: 'demo-ausente', date: future(-3), time: '15:00', professional: 'rafael', serviceIds: ['corte-classico'], status: 'no_show', name: 'Diego Souza' },
  ];
  const serviceById = new Map(services.map((service) => [service.id, service]));

  const batch = db.batch();
  batch.set(db.doc(`establishments/${org}`), {
    ownerUid: accounts.manager,
    name: 'Barbearia Horizonte',
    segment: 'barbearia',
    brand,
    createdAt: now,
    demoFixture: true,
  });
  batch.set(db.doc(`platformSubscriptions/${org}`), { status: 'active', expiresAt, monthlyCents: 8990, updatedAt: now, demoFixture: true });
  batch.set(db.doc(`managerAccounts/${accounts.manager}`), { role: 'manager', selfRegistered: true, demoFixture: true });
  batch.set(db.doc(`platformAdmins/${accounts.superadmin}`), { role: 'superadmin', demoFixture: true });
  batch.set(db.doc(`customerAccounts/${accounts.customer}`), { role: 'customer', demoFixture: true });
  batch.set(db.doc(`staffAccess/${accounts.staff}/profiles/${org}_rafael`), { org, professional: 'rafael', demoFixture: true });

  for (const professional of professionals) {
    const { id, ...data } = professional;
    batch.set(db.doc(`establishments/${org}/professionals/${id}`), data);
    batch.set(db.doc(`establishments/${org}/availability/${id}`), { week, daysOff: [], demoFixture: true });
  }
  batch.set(db.doc(`establishments/${org}/categories/cabelo`), { name: 'Cabelo', active: true, demoFixture: true });
  batch.set(db.doc(`establishments/${org}/categories/barba`), { name: 'Barba', active: true, demoFixture: true });
  batch.set(db.doc(`establishments/${org}/categories/combos`), { name: 'Combos', active: true, demoFixture: true });
  batch.set(db.doc(`establishments/${org}/categories/produtos`), { name: 'Produtos', active: true, demoFixture: true });
  for (const service of services) {
    const { id, ...data } = service;
    batch.set(db.doc(`establishments/${org}/services/${id}`), data);
  }
  batch.set(db.doc(`establishments/${org}/rewardItems/pomada-modeladora`), { name: 'Pomada modeladora', type: 'product', categoryId: 'produtos', description: 'Produto fictício de demonstração', priceCents: 3500, active: true, demoFixture: true });
  batch.set(db.doc(`establishments/${org}/coupons/HORIZONTE10`), { code: 'HORIZONTE10', name: 'Boas-vindas', discountMode: 'percent', discountValue: 10, active: true, startsAt: now, expiresAt, demoFixture: true });
  batch.set(db.doc(`establishments/${org}/loyaltySettings/campaign`), { enabled: true, pointsPerVisit: 10, description: 'A cada 5 atendimentos, ganhe uma pomada.', demoFixture: true });
  batch.set(db.doc(`establishments/${org}/trailSettings/main`), { length: 5, demoFixture: true });
  batch.set(db.doc(`establishments/${org}/milestones/goal-5`), { goal: 5, name: 'Pomada modeladora', type: 'product', itemId: 'pomada-modeladora', demoFixture: true });
  batch.set(db.doc(`establishments/${org}/policies/cancellation`), { text: 'Avise a equipe com antecedência se precisar cancelar ou reagendar.', demoFixture: true });
  batch.set(db.doc(`establishments/${org}/commissionRates/rafael`), { professional: 'rafael', rate: 40, active: true, demoFixture: true });
  batch.set(db.doc(`establishments/${org}/customers/${accounts.customer}`), { uid: accounts.customer, name: 'Camila Cliente', email: 'cliente@ordinium.test', phone: '5547999003344', createdAt: now, demoFixture: true });
  batch.set(db.doc(`establishments/${org}/customers/demo-bruno`), { uid: 'demo-bruno', name: 'Bruno Martins', email: '', phone: '5547999005566', createdAt: now, demoFixture: true });
  batch.set(db.doc(`establishments/${org}/customers/demo-diego`), { uid: 'demo-diego', name: 'Diego Souza', email: '', phone: '5547999007788', createdAt: now, demoFixture: true });

  const catalogServices = services.map(({ id, name, duration, priceCents, comboParts, categoryId }) => ({ id, name, duration, priceCents, comboParts, category: categoryId }));
  const catalogProfessionals = professionals.map(({ id, name, specialty, photo, serviceIds }) => ({ id, name, specialty, photo, serviceIds }));
  batch.set(db.doc(`publicCatalogs/${org}`), {
    name: 'Barbearia Horizonte', brand, policy: 'Avise a equipe com antecedência se precisar cancelar ou reagendar.',
    reward: { enabled: true, pointsPerVisit: 10, description: '5 atendimentos = 1 pomada.' },
    professionals: catalogProfessionals, services: catalogServices, demoFixture: true,
  });

  for (const booking of [...futureBookings, ...pastBookings]) {
    const ids = booking.serviceIds;
    const priceCents = ids.reduce((sum, id) => sum + serviceById.get(id).priceCents, 0);
    const duration = ids.reduce((sum, id) => sum + serviceById.get(id).duration, 0);
    const bookingUid = booking.name === 'Camila Cliente' ? accounts.customer : booking.name === 'Bruno Martins' ? 'demo-bruno' : 'demo-diego';
    const end = toMinutes(booking.time) + duration;
    batch.set(db.doc(`establishments/${org}/bookingRequests/${booking.id}`), {
      id: booking.id, org, uid: bookingUid, email: bookingUid === accounts.customer ? 'cliente@ordinium.test' : '', name: booking.name,
      phone: bookingUid === accounts.customer ? '5547999003344' : bookingUid === 'demo-bruno' ? '5547999005566' : '5547999007788', professional: booking.professional, service: ids[0], serviceIds: ids,
      date: booking.date, time: booking.time, priceCents, duration, status: booking.status,
      createdAt: now, ...(booking.status === 'completed' ? { completedAt: Timestamp.fromDate(new Date(`${booking.date}T${booking.time}:00`)) } : {}),
      ...(booking.status === 'cancelled' ? { cancelledAt: now, cancelReason: 'Demonstração fictícia.' } : {}),
      demoFixture: true,
    });
    if (booking.status === 'pending' || booking.status === 'confirmed') {
      batch.set(db.doc(`establishments/${org}/bookingLocks/${booking.professional}_${booking.date}`), {
        professional: booking.professional, date: booking.date, orderedVersion: 1,
        slots: [{ id: booking.id, start: toMinutes(booking.time), end }],
      });
    }
    if (booking.status === 'completed') {
      batch.set(db.doc(`establishments/${org}/loyaltyPoints9014/${accounts.customer}`), { count: 1, updatedAt: now, demoFixture: true });
      batch.set(db.doc(`establishments/${org}/commissionEntries/${booking.id}`), { bookingId: booking.id, uid: accounts.staff, professional: booking.professional, amountCents: Math.round(priceCents * 0.4), status: 'payable', createdAt: now, demoFixture: true });
    }
  }
  await batch.commit();

  console.log(JSON.stringify({ projectId, org, accounts: accountSpecs.map(({ key, email, name }) => ({ key, email, name })), password, fixtureCounts: { professionals: professionals.length, services: services.length, bookings: futureBookings.length + pastBookings.length, roles: 5 }, urls: { manager: '/?ordiniumEmulator=demo&bookingGateway=callable&acesso=manager', superadmin: '/?ordiniumEmulator=demo&bookingGateway=callable&acesso=superadmin', staff: '/?ordiniumEmulator=demo&bookingGateway=callable&acesso=barber', customer: `/?ordiniumEmulator=demo&bookingGateway=callable&agenda=${org}&acesso=customer`, quick: `/rapido/?ordiniumEmulator=demo&bookingGateway=callable&agenda=${org}` } }, null, 2));
} finally {
  await deleteApp(app).catch(() => {});
}

function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}
