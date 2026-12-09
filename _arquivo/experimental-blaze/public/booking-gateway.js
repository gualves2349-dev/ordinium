const OPERATIONS = Object.freeze({
  create: 'createBooking',
  cancel: 'cancelBooking',
  reschedule: 'rescheduleBooking',
  transition: 'transitionBooking',
});

const MESSAGE_BY_CODE = Object.freeze({
  'unauthenticated': 'Sua sessão expirou. Entre novamente para continuar.',
  'permission-denied': 'Você não tem autorização para esta operação.',
  'invalid-argument': 'Revise os dados e tente novamente.',
  'not-found': 'O agendamento ou estabelecimento não foi encontrado.',
  'failed-precondition': 'A operação não pode ser concluída no estado atual.',
  'already-exists': 'O horário ou identificador já está em uso.',
  'resource-exhausted': 'Muitas solicitações. Aguarde antes de tentar novamente.',
  'unavailable': 'O serviço está temporariamente indisponível. Tente novamente.',
  'deadline-exceeded': 'A solicitação demorou demais. Confira o status antes de repetir.',
});

export function requestsLocalDemoEmulators(hostname, searchParams) {
  return ['localhost', '127.0.0.1', '[::1]', '::1'].includes(hostname)
    && searchParams?.get('ordiniumEmulator') === 'demo';
}

export class BookingGatewayError extends Error {
  constructor(code, message, cause) {
    super(message, cause ? { cause } : undefined);
    this.name = 'BookingGatewayError';
    this.code = code;
  }
}

export function normalizeBookingError(error) {
  const code = String(error?.code || 'internal').replace(/^functions\//, '');
  const message = MESSAGE_BY_CODE[code] || 'Não foi possível concluir a operação. Confira o status e tente novamente.';
  return new BookingGatewayError(code, message, error);
}

export function createCallableBookingAdapter({ functions, httpsCallable }) {
  if (!functions || typeof httpsCallable !== 'function') throw new TypeError('Functions Emulator adapter is incomplete.');
  const invoke = async (operation, payload) => {
    try {
      const result = await httpsCallable(functions, OPERATIONS[operation])(payload);
      return result?.data;
    } catch (error) {
      throw normalizeBookingError(error);
    }
  };
  return Object.freeze({
    create: payload => invoke('create', payload),
    cancel: payload => invoke('cancel', payload),
    reschedule: payload => invoke('reschedule', payload),
    transition: payload => invoke('transition', payload),
  });
}

export function createLegacyBookingAdapter(operations) {
  for (const operation of Object.keys(OPERATIONS)) {
    if (typeof operations?.[operation] !== 'function') throw new TypeError(`Legacy adapter is missing ${operation}.`);
  }
  return Object.freeze(Object.fromEntries(Object.keys(OPERATIONS).map(operation => [
    operation,
    payload => operations[operation](payload),
  ])));
}

export function createBookingGateway({ mode, legacy, callable }) {
  if (mode !== 'legacy' && mode !== 'callable') throw new TypeError('Booking gateway mode must be explicit.');
  const adapter = mode === 'callable' ? callable : legacy;
  if (!adapter) throw new TypeError(`The ${mode} booking adapter is unavailable.`);
  return Object.freeze({
    mode,
    create: payload => adapter.create(payload),
    cancel: payload => adapter.cancel(payload),
    reschedule: payload => adapter.reschedule(payload),
    transition: payload => adapter.transition(payload),
  });
}

export function createIdempotencyKey(cryptoApi = globalThis.crypto) {
  if (typeof cryptoApi?.getRandomValues !== 'function') throw new BookingGatewayError('failed-precondition', 'Este navegador não oferece geração segura de chaves.');
  const bytes = cryptoApi.getRandomValues(new Uint8Array(24));
  return [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

export function createIdempotencyKeyState(keyFactory = createIdempotencyKey) {
  let signature = '';
  let key = '';
  return Object.freeze({
    forPayload(payload) {
      const next = JSON.stringify(payload);
      if (!key || next !== signature) {
        signature = next;
        key = keyFactory();
      }
      return key;
    },
    clear() { signature = ''; key = ''; },
  });
}
