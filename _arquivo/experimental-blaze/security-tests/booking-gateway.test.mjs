import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BookingGatewayError,
  createBookingGateway,
  createCallableBookingAdapter,
  createIdempotencyKey,
  createIdempotencyKeyState,
  createLegacyBookingAdapter,
  normalizeBookingError,
  requestsLocalDemoEmulators,
} from '../public/booking-gateway.js';

test('callable adapter maps the four stable booking operations', async () => {
  const calls = [];
  const adapter = createCallableBookingAdapter({
    functions: { emulator: true },
    httpsCallable: (functions, name) => async payload => {
      calls.push({ functions, name, payload });
      return { data: { name } };
    },
  });
  for (const [method, name] of Object.entries({
    create: 'createBooking', cancel: 'cancelBooking',
    reschedule: 'rescheduleBooking', transition: 'transitionBooking',
  })) {
    const payload = { operation: method };
    assert.deepEqual(await adapter[method](payload), { name });
    assert.deepEqual(calls.at(-1), { functions: { emulator: true }, name, payload });
  }
});

test('gateway selects exactly one adapter and never falls back after failure', async () => {
  let legacyWrites = 0;
  const legacy = createLegacyBookingAdapter(Object.fromEntries(
    ['create', 'cancel', 'reschedule', 'transition'].map(key => [key, async () => { legacyWrites++; }]),
  ));
  const callable = createCallableBookingAdapter({
    functions: {},
    httpsCallable: () => async () => { throw Object.assign(new Error('network down'), { code: 'functions/unavailable' }); },
  });
  const gateway = createBookingGateway({ mode: 'callable', legacy, callable });
  for (const operation of ['create', 'cancel', 'reschedule', 'transition']) {
    await assert.rejects(gateway[operation]({}), error => error instanceof BookingGatewayError && error.code === 'unavailable');
  }
  assert.equal(legacyWrites, 0);
});

test('legacy mode delegates without invoking callable adapter', async () => {
  let legacyCalls = 0;
  const legacy = createLegacyBookingAdapter(Object.fromEntries(
    ['create', 'cancel', 'reschedule', 'transition'].map(key => [key, async payload => { legacyCalls++; return payload; }]),
  ));
  const callable = Object.fromEntries(['create', 'cancel', 'reschedule', 'transition'].map(key => [key, () => { throw Error('unexpected callable'); }]));
  const gateway = createBookingGateway({ mode: 'legacy', legacy, callable });
  const payload = { org: 'demo', bookingId: 'b1' };
  assert.deepEqual(await gateway.cancel(payload), payload);
  assert.equal(gateway.mode, 'legacy');
  assert.equal(legacyCalls, 1);
});

test('gateway requires explicit mode and a configured adapter', () => {
  assert.throws(() => createBookingGateway({}), /mode must be explicit/);
  assert.throws(() => createBookingGateway({ mode: 'callable' }), /adapter is unavailable/);
});

test('callable errors become stable messages without exposing server details', async () => {
  const adapter = createCallableBookingAdapter({
    functions: {},
    httpsCallable: () => async () => { throw Object.assign(new Error('stack with private internals'), { code: 'functions/permission-denied' }); },
  });
  await assert.rejects(adapter.cancel({}), error => {
    assert.equal(error.code, 'permission-denied');
    assert.equal(error.message, 'Você não tem autorização para esta operação.');
    assert.equal(error.cause.message, 'stack with private internals');
    return true;
  });
});

test('unknown callable errors use a generic user message', () => {
  const error = normalizeBookingError(Object.assign(new Error('details'), { code: 'functions/internal' }));
  assert.equal(error.code, 'internal');
  assert.equal(error.message, 'Não foi possível concluir a operação. Confira o status e tente novamente.');
  assert.equal(error.message.includes('details'), false);
});

test('idempotency keys use cryptographically random bytes and canonical hex', () => {
  let requestedLength = 0;
  const result = createIdempotencyKey({ getRandomValues(bytes) { requestedLength = bytes.length; bytes.fill(255); return bytes; } });
  assert.equal(requestedLength, 24);
  assert.equal(result, 'ff'.repeat(24));
  assert.match(createIdempotencyKey(), /^[a-f0-9]{48}$/);
});

test('idempotency key creation refuses insecure fallback randomness', () => {
  assert.throws(() => createIdempotencyKey({}), error => error instanceof BookingGatewayError && error.code === 'failed-precondition');
});

test('submission key is stable for retries, rotates on payload change, and clears after confirmation', () => {
  let next = 0;
  const state = createIdempotencyKeyState(() => `key-${++next}`);
  const payload = { org: 'unit-a', professional: 'pro-a', serviceIds: ['cut'], date: '2030-01-01', time: '10:00' };
  assert.equal(state.forPayload(payload), 'key-1');
  assert.equal(state.forPayload(payload), 'key-1');
  assert.equal(state.forPayload({ ...payload, time: '10:15' }), 'key-2');
  state.clear();
  assert.equal(state.forPayload(payload), 'key-3');
});

test('demo emulators require an explicit flag and a loopback hostname', () => {
  assert.equal(requestsLocalDemoEmulators('localhost', new URLSearchParams('ordiniumEmulator=demo')), true);
  assert.equal(requestsLocalDemoEmulators('127.0.0.1', new URLSearchParams('ordiniumEmulator=demo')), true);
  assert.equal(requestsLocalDemoEmulators('::1', new URLSearchParams('ordiniumEmulator=demo')), true);
  assert.equal(requestsLocalDemoEmulators('localhost', new URLSearchParams()), false);
  assert.equal(requestsLocalDemoEmulators('ordinium.com', new URLSearchParams('ordiniumEmulator=demo')), false);
});
