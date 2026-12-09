import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { randomUUID } from 'node:crypto';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { logger } from 'firebase-functions';
import { createBookingService } from './booking-service.mjs';
import { FirestoreBookingRepository } from './firestore-booking-repository.mjs';
import { readAppCheckPolicy } from './app-check-policy.mjs';

const PROJECT_ID = process.env.GCLOUD_PROJECT || JSON.parse(process.env.FIREBASE_CONFIG || '{}').projectId;
const LOCAL_HOST = value => /^(127\.0\.0\.1|localhost):\d+$/.test(value || '');
const IS_LOCAL_DEMO = process.env.FUNCTIONS_EMULATOR === 'true'
  && PROJECT_ID === 'demo-ordinium'
  && LOCAL_HOST(process.env.FIRESTORE_EMULATOR_HOST)
  && LOCAL_HOST(process.env.FIREBASE_AUTH_EMULATOR_HOST);

if (process.env.FUNCTIONS_EMULATOR === 'true' && !IS_LOCAL_DEMO) {
  throw new Error('Functions Emulator exige Auth, Firestore e Functions no demo-ordinium local.');
}

const app = getApps()[0] ?? initializeApp({ projectId: PROJECT_ID });
const db = getFirestore(app);
const repository = new FirestoreBookingRepository(db);
const bookingService = createBookingService({ repository });
const region = 'southamerica-east1';
const appCheckPolicy = readAppCheckPolicy(process.env);
const functionOptions = {
  region,
  memory: '256MiB',
  maxInstances: 10,
  ...appCheckPolicy,
};

function fail(code, message) { throw new HttpsError(code, message); }
function exactKeys(value, keys) {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

async function trustedPrincipal(request) {
  if (!request.auth?.uid) fail('unauthenticated', 'Entre para continuar.');
  const provider = request.auth.token.firebase?.sign_in_provider;
  if (!['anonymous', 'phone', 'password', 'google.com'].includes(provider)) fail('permission-denied', 'Provedor de autenticação não aceito.');
  let user;
  try { user = await getAuth(app).getUser(request.auth.uid); }
  catch { fail('unauthenticated', 'A sessão não está mais disponível.'); }
  if (user.disabled) fail('permission-denied', 'Conta desativada.');
  const emailVerified = user.emailVerified === true;
  if (['password', 'google.com'].includes(provider) && (!emailVerified || typeof user.email !== 'string' || !user.email)) {
    fail('permission-denied', 'Confirme seu e-mail para continuar.');
  }
  return { uid: user.uid, provider, email: user.email || '', emailVerified };
}

function callableError(error, operation) {
  if (error instanceof HttpsError) return error;
  if (error?.code === 6 || error?.code === 'ALREADY_EXISTS' || error?.code === 'already-exists') {
    return new HttpsError('already-exists', 'A operação encontrou um registro existente. Confira o estado antes de repetir.');
  }
  const known = new Set(['unauthenticated', 'invalid-argument', 'not-found', 'permission-denied', 'failed-precondition', 'resource-exhausted', 'already-exists']);
  if (known.has(error?.code)) return new HttpsError(error.code, error.message);
  void operation;
  return new HttpsError('internal', 'Não foi possível concluir a solicitação. Tente novamente.');
}

function observedCallable(operation, handler) {
  return onCall(functionOptions, async request => {
    const correlationId = randomUUID();
    const startedAt = performance.now();
    const appCheck = request.app ? 'valid' : 'missing';
    logger.info('callable.started', { operation, correlationId, appCheck });
    let metrics = {};
    try {
      const result = await repository.withMetrics(() => handler(request));
      metrics = result.metrics;
      logger.info('callable.succeeded', { operation, correlationId, appCheck,
        durationMs: Math.round((performance.now() - startedAt) * 100) / 100, ...metrics });
      return result.value;
    } catch (error) {
      metrics = error?.firestoreMetrics || metrics;
      logger.write({ severity: 'ERROR', message: 'callable.failed', operation, correlationId, appCheck,
        durationMs: Math.round((performance.now() - startedAt) * 100) / 100,
        errorCode: typeof error?.code === 'string' ? error.code : 'internal',
        errorType: typeof error?.name === 'string' ? error.name : 'unknown', ...metrics });
      throw error;
    }
  });
}

export const createBooking = observedCallable('createBooking', async request => {
  try {
    if (!exactKeys(request.data, ['input', 'idempotencyKey'])) fail('invalid-argument', 'Formato da solicitação inválido.');
    const principal = await trustedPrincipal(request);
    return await bookingService.create(principal, request.data.input, request.data.idempotencyKey);
  } catch (error) { throw callableError(error, 'createBooking'); }
});

export const cancelBooking = observedCallable('cancelBooking', async request => {
  try {
    if (!exactKeys(request.data, ['org', 'bookingId'])
      || typeof request.data.org !== 'string' || !request.data.org || request.data.org.includes('/')
      || typeof request.data.bookingId !== 'string' || !request.data.bookingId || request.data.bookingId.includes('/')) {
      fail('invalid-argument', 'Formato da solicitação inválido.');
    }
    const principal = await trustedPrincipal(request);
    return await bookingService.cancel(principal, request.data.org, request.data.bookingId);
  } catch (error) { throw callableError(error, 'cancelBooking'); }
});

export const rescheduleBooking = observedCallable('rescheduleBooking', async request => {
  try {
    const data = request.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)
      || Object.keys(data).some(key => !['org', 'bookingId', 'input', 'idempotencyKey'].includes(key))
      || !/^[A-Za-z0-9_-]{1,128}$/.test(data.org || '')
      || !/^[A-Za-z0-9_-]{1,150}$/.test(data.bookingId || '')
      || typeof data.idempotencyKey !== 'string' || !/^[A-Za-z0-9_-]{1,150}$/.test(data.idempotencyKey)) {
      fail('invalid-argument', 'Formato do reagendamento inválido.');
    }
    const principal = await trustedPrincipal(request);
    return await bookingService.reschedule(principal, data.org, data.bookingId, data.input, data.idempotencyKey);
  } catch (error) { throw callableError(error, 'rescheduleBooking'); }
});

export const transitionBooking = observedCallable('transitionBooking', async request => {
  try {
    const data = request.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)
      || Object.keys(data).some(key => !['org', 'bookingId', 'status', 'reason', 'rewardAction'].includes(key))
      || !/^[A-Za-z0-9_-]{1,128}$/.test(data.org || '')
      || !/^[A-Za-z0-9_-]{1,150}$/.test(data.bookingId || '')
      || !['confirmed', 'completed', 'cancelled', 'no_show'].includes(data.status)
      || (data.reason !== undefined && typeof data.reason !== 'string')
      || (data.rewardAction !== undefined && !['deliver', 'release'].includes(data.rewardAction))) {
      fail('invalid-argument', 'Formato da transição inválido.');
    }
    const principal = await trustedPrincipal(request);
    return await bookingService.transition(principal, data.org, data.bookingId, data.status, data.reason || '', data.rewardAction);
  } catch (error) { throw callableError(error, 'transitionBooking'); }
});
