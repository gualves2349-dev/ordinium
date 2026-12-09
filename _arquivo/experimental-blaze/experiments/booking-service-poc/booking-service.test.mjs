import test from 'node:test';
import assert from 'node:assert/strict';
import { createBookingService } from './booking-service.mjs';
import { createFakeSeedGate } from './seed-gate.mjs';
import { MemoryRepository } from './memory-repository.mjs';

const now = Date.UTC(2026, 11, 7, 12);
const day = '2026-12-10';
const activeSub = { status: 'active', expiresAt: now + 60 * 86400000 };
const dayPlan = { active: true, start: '08:00', end: '20:00', breakStart: '12:00', breakEnd: '13:00' };
const source = {
  'tenants/a': { ownerUid: 'manager-a', createdAt: now - 86400000, subscription: activeSub },
  'tenants/b': { ownerUid: 'manager-b', createdAt: now - 86400000, subscription: activeSub },
  'professionals/a/p': { uid: 'staff-a', active: true, serviceIds: ['s', 't'] },
  'services/a/s': { active: true, priceCents: 1000, duration: 30, comboParts: [] },
  'services/a/t': { active: true, priceCents: 500, duration: 15, comboParts: [] },
  'availability/a/p': { week: Array.from({ length: 7 }, () => ({ ...dayPlan })), daysOff: [] },
};
const input = overrides => ({ org: 'a', professional: 'p', serviceIds: ['s'], date: day, time: '10:00', name: 'Cliente PoC', phone: '5547999999999', ...overrides });
const guest = uid => ({ uid, provider: 'anonymous' });
const build = (seed = source) => {
  const repository = new MemoryRepository(seed);
  const service = createBookingService({ repository, now: () => now });
  return { repository, service };
};
const rejectedCode = (promise, code) => assert.rejects(promise, e => e.code === code);

test('reserva legítima calcula preço/duração no servidor e grava atomicamente', async () => {
  const { repository, service } = build();
  const result = await service.create(guest('guest-1'), input({ serviceIds: ['s', 't'] }), 'key-1');
  assert.equal(result.booking.priceCents, 1500);
  assert.equal(result.booking.duration, 45);
  assert.equal(result.booking.uid, 'guest-1');
  assert.equal(result.booking.email, '');
  assert.equal(repository.get('locks/a/p/2026-12-10').slots.length, 1);
  assert.equal(repository.get(`quickLimits/a/guest-1`).booking, result.booking.id);
  assert.equal(repository.get(`audit/a/${result.booking.id}_created`).to, 'pending');
});

test('cliente rápido não precisa provar telefone, mas o formato continua validado', async () => {
  const { service } = build();
  await assert.doesNotReject(service.create(guest('anon-ok'), input(), 'quick-ok'));
  const { service: other } = build();
  await rejectedCode(other.create(guest('anon-bad'), input({ phone: '1234567890' }), 'quick-bad'), 'invalid-argument');
});

test('preço, duração e identidade enviados pelo cliente são rejeitados como campos extras', async () => {
  const { service } = build();
  await rejectedCode(service.create(guest('guest-inject'), input({ priceCents: 1, duration: 5, uid: 'victim' }), 'inject'), 'invalid-argument');
});

test('identificadores externos são limitados a formatos de ID Firestore aceitos', async () => {
  const { service } = build();
  await rejectedCode(service.create(guest('guest-id'), input({ org: '../b' }), 'bad-org'), 'invalid-argument');
  await rejectedCode(service.create(guest('guest-id'), input({ professional: 'p%2Fother' }), 'bad-pro'), 'invalid-argument');
  await rejectedCode(service.create(guest('guest-id'), input(), 'bad/key'), 'invalid-argument');
});

test('profissional inativo, não vinculado ou unidade diferente são recusados', async () => {
  const { service } = build();
  await rejectedCode(service.create(guest('guest-pro'), input({ professional: 'missing' }), 'missing-pro'), 'failed-precondition');
  const seed = { ...source, 'professionals/a/p': { ...source['professionals/a/p'], active: false } };
  await rejectedCode(build(seed).service.create(guest('guest-inactive'), input(), 'inactive'), 'failed-precondition');
  await rejectedCode(service.create(guest('guest-tenant'), input({ org: 'b' }), 'other-tenant'), 'failed-precondition');
});

test('conta verificada exige e-mail confirmado e cadastro de cliente no estabelecimento', async () => {
  const { service } = build();
  await rejectedCode(service.create({ uid: 'email-user', provider: 'password', email: 'x@example.test', emailVerified: false }, input(), 'unverified'), 'permission-denied');
  await rejectedCode(service.create({ uid: 'email-user', provider: 'password', email: 'x@example.test', emailVerified: true }, input(), 'no-account'), 'permission-denied');
  const seed = { ...source, 'customerAccounts/email-user': { role: 'customer' } };
  const authorized = build(seed).service;
  const result = await authorized.create({ uid: 'email-user', provider: 'password', email: 'x@example.test', emailVerified: true }, input(), 'verified');
  assert.equal(result.booking.email, 'x@example.test');
});

test('serviços inativos e combos sobrepostos são recusados', async () => {
  const inactive = { ...source, 'services/a/s': { ...source['services/a/s'], active: false } };
  await rejectedCode(build(inactive).service.create(guest('guest-off'), input(), 'off'), 'failed-precondition');
  const overlap = { ...source, 'services/a/s': { ...source['services/a/s'], comboParts: ['t'] } };
  await rejectedCode(build(overlap).service.create(guest('guest-combo'), input({ serviceIds: ['s', 't'] }), 'combo'), 'failed-precondition');
});

test('conflito horário é recusado sem duplicata nem quota órfã', async () => {
  const { repository, service } = build();
  const first = await service.create(guest('guest-first'), input(), 'first');
  await rejectedCode(service.create(guest('guest-second'), input(), 'second'), 'already-exists');
  assert.equal(repository.get('locks/a/p/2026-12-10').slots.length, 1);
  assert.equal(repository.get(`bookings/a/${first.booking.id}`).id, first.booking.id);
  assert.equal(repository.get('quickLimits/a/guest-second'), undefined);
});

test('concorrência autoriza exatamente um escritor no mesmo horário', async () => {
  const { repository, service } = build();
  const results = await Promise.allSettled([
    service.create(guest('race-a'), input(), 'race-a'),
    service.create(guest('race-b'), input(), 'race-b'),
  ]);
  assert.equal(results.filter(x => x.status === 'fulfilled').length, 1);
  assert.equal(results.filter(x => x.status === 'rejected' && x.reason.code === 'already-exists').length, 1);
  const slots = repository.get('locks/a/p/2026-12-10').slots;
  assert.equal(slots.length, 1);
  const winnerUid = results[0].status === 'fulfilled' ? 'race-a' : 'race-b';
  assert.equal(repository.get(`quickLimits/a/${winnerUid}`)?.booking, slots[0].id);
});

test('stress isolado do domínio em 2, 8, 16, 24, 32, 64 e 128 chamadas preserva um único lock', async () => {
  for (const count of [2, 8, 16, 24, 32, 64, 128]) {
    const { repository, service } = build();
    const started = performance.now();
    const results = await Promise.allSettled(Array.from({ length: count }, (_, i) =>
      service.create(guest(`domain-race-${count}-${i}`), input(), `domain-race-${count}-${i}`)));
    const durationMs = performance.now() - started;
    const winners = results.filter(result => result.status === 'fulfilled');
    assert.equal(winners.length, 1, `${count} chamadas em ${durationMs.toFixed(2)} ms`);
    assert.ok(results.filter(result => result.status === 'rejected')
      .every(result => result.reason?.code === 'already-exists'));
    assert.equal(repository.get('locks/a/p/2026-12-10').slots.length, 1);
    assert.equal(Object.keys(repository.snapshot()).filter(path => path.startsWith('bookings/a/')).length, 1);
    assert.equal(Object.keys(repository.snapshot()).filter(path => path.startsWith('quickLimits/a/')).length, 1);
  }
});

test('chave idempotente reproduz o resultado sem criar segunda reserva', async () => {
  const { repository, service } = build();
  const first = await service.create(guest('guest-idem'), input(), 'same-key');
  const retry = await service.create(guest('guest-idem'), input(), 'same-key');
  assert.equal(retry.replay, true);
  assert.equal(retry.booking.id, first.booking.id);
  assert.equal(repository.get('locks/a/p/2026-12-10').slots.length, 1);
  const reordered = await service.create(guest('guest-idem'), {
    phone: '5547999999999', name: 'Cliente PoC ', time: '10:00', date: day,
    serviceIds: ['s'], professional: 'p', org: 'a',
  }, 'same-key');
  assert.equal(reordered.replay, true);
  assert.equal(reordered.booking.id, first.booking.id);
  await rejectedCode(service.create(guest('guest-idem'), input({ time: '11:00' }), 'same-key'), 'already-exists');
});

test('erro durante gravação de auditoria não comita reserva, lock ou quota', async () => {
  const collision = 'srv_' + (await import('node:crypto')).createHash('sha256').update('a/guest-atomic/atomic-key').digest('hex').slice(0, 32);
  const seed = { ...source, [`audit/a/${collision}_created`]: { status: 'collision' } };
  const { repository, service } = build(seed);
  await rejectedCode(service.create(guest('guest-atomic'), input(), 'atomic-key'), 'already-exists');
  assert.equal(repository.get(`bookings/a/${collision}`), undefined);
  assert.equal(repository.get('locks/a/p/2026-12-10'), undefined);
  assert.equal(repository.get('quickLimits/a/guest-atomic'), undefined);
});

test('limite por UID e capacidade diária são verificados', async () => {
  const { service } = build();
  await service.create(guest('guest-rate'), input(), 'rate-one');
  await rejectedCode(service.create(guest('guest-rate'), input({ time: '11:00' }), 'rate-two'), 'resource-exhausted');
  const full = { ...source, 'locks/a/p/2026-12-10': { slots: Array.from({ length: 48 }, (_, i) => ({ id: `old-${i}`, start: i * 5, end: i * 5 + 5 })) } };
  await rejectedCode(build(full).service.create(guest('guest-full'), input(), 'full'), 'resource-exhausted');
});

test('cancelamento autorizado libera lock uma vez; usuário externo é bloqueado', async () => {
  const { repository, service } = build();
  const { booking } = await service.create(guest('guest-cancel'), input(), 'cancel-key');
  await rejectedCode(service.cancel(guest('stranger'), 'a', booking.id), 'permission-denied');
  const cancelled = await service.cancel(guest('guest-cancel'), 'a', booking.id);
  assert.equal(cancelled.status, 'cancelled');
  assert.equal(repository.get('locks/a/p/2026-12-10').slots.length, 0);
  assert.equal(repository.get(`loyaltyClosed/a/${booking.id}`).closed, true);
  await service.cancel(guest('guest-cancel'), 'a', booking.id);
  assert.equal(repository.get('locks/a/p/2026-12-10').slots.length, 0);
});

test('transições KDS autorizadas mantêm booking, lock, fidelidade, comissão e auditoria atômicos', async () => {
  const { repository, service } = build({ ...source, 'commissionRates/a/p': { basisPoints: 2500 } });
  const created = await service.create(guest('kds-customer'), input(), 'kds-key');
  const manager = { uid: 'manager-a', provider: 'password', email: 'manager@example.test', emailVerified: true };
  const staff = { uid: 'staff-a', provider: 'password', email: 'staff@example.test', emailVerified: true };
  await rejectedCode(service.transition(guest('stranger'), 'a', created.booking.id, 'confirmed'), 'permission-denied');
  const confirmed = await service.transition(manager, 'a', created.booking.id, 'confirmed');
  assert.equal(confirmed.status, 'confirmed');
  const rewardPath = `milestoneRedemptions/a/kds-customer_100`;
  repository.seed(rewardPath, { uid: 'kds-customer', goal: 100, name: 'Corte grátis', bookingId: created.booking.id, state: 'reserved', origin: 'online' });
  await rejectedCode(service.transition(staff, 'a', created.booking.id, 'completed'), 'failed-precondition');
  assert.equal(repository.get(`bookings/a/${created.booking.id}`).status, 'confirmed');
  assert.equal(repository.get(rewardPath).state, 'reserved');
  assert.equal(repository.get(`commissionEntries/a/${created.booking.id}`), undefined);
  const completed = await service.transition(staff, 'a', created.booking.id, 'completed', '', 'deliver');
  assert.equal(completed.status, 'completed');
  assert.equal(repository.get('locks/a/p/2026-12-10').slots.length, 1);
  assert.equal(repository.get('loyaltyPoints/a/kds-customer').count, 1);
  assert.equal(repository.get(`commissionEntries/a/${created.booking.id}`).amount, 250);
  assert.equal(repository.get(rewardPath).state, 'delivered');
  assert.equal(repository.get(rewardPath).redeemedBy, 'staff-a');
  assert.equal(repository.get(`audit/a/${created.booking.id}_confirmed`).to, 'confirmed');
  assert.equal(repository.get(`audit/a/${created.booking.id}_completed`).to, 'completed');
  await rejectedCode(service.transition(manager, 'a', created.booking.id, 'completed'), 'failed-precondition');
});

test('cancelamento KDS exige motivo e libera lock e marca fidelidade uma única vez', async () => {
  const { repository, service } = build();
  const { booking } = await service.create(guest('kds-cancel'), input(), 'kds-cancel-key');
  const manager = { uid: 'manager-a', provider: 'password', email: 'manager@example.test', emailVerified: true };
  await rejectedCode(service.transition(manager, 'a', booking.id, 'cancelled'), 'invalid-argument');
  const cancelled = await service.transition(guest('kds-cancel'), 'a', booking.id, 'cancelled', 'Solicitação do cliente');
  assert.equal(cancelled.cancelReason, 'Solicitação do cliente');
  assert.equal(repository.get('locks/a/p/2026-12-10').slots.length, 0);
  assert.equal(repository.get(`loyaltyClosed/a/${booking.id}`).closed, true);
  assert.equal(repository.get(`audit/a/${booking.id}_cancelled`).to, 'cancelled');
});

test('gate de seed só expõe endpoint em projeto DEV/HOM confiável', () => {
  const dev = createFakeSeedGate({ environment: 'dev', projectId: 'demo-dev', enabled: true, allowedProjects: { dev: 'demo-dev', hom: 'demo-hom' } });
  assert.equal(dev.endpointIncluded, true);
  assert.equal(dev.authorize({ uid: 'm', role: 'manager', emailVerified: true }, { ownerUid: 'm' }), true);
  const prod = createFakeSeedGate({ environment: 'prod', projectId: 'demo-prod', enabled: true, allowedProjects: { dev: 'demo-dev', hom: 'demo-hom' } });
  assert.equal(prod.endpointIncluded, false);
  assert.throws(() => prod.authorize({ uid: 'm', role: 'manager', emailVerified: true }, { ownerUid: 'm' }), e => e.code === 'not-found');
  assert.throws(() => dev.authorize({ uid: 'other', role: 'manager', emailVerified: true }, { ownerUid: 'm' }), e => e.code === 'permission-denied');
});
