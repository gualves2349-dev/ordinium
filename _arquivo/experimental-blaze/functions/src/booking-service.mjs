import { createHash } from 'node:crypto';
import { BookingError } from './booking-error.mjs';

const fail = (code, message) => { throw new BookingError(code, message); };
const digest = value => createHash('sha256').update(value).digest('hex');
const path = (...parts) => parts.map(x => encodeURIComponent(String(x))).join('/');
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);

function requirePrincipal(principal) {
  if (!principal || typeof principal.uid !== 'string' || !principal.uid || !['anonymous', 'phone', 'password', 'google.com'].includes(principal.provider)) fail('unauthenticated', 'Sessão de cliente inválida.');
  if (['password', 'google.com'].includes(principal.provider) && principal.emailVerified !== true) fail('permission-denied', 'Confirme seu e-mail para agendar.');
  if (['password', 'google.com'].includes(principal.provider) && (typeof principal.email !== 'string' || !principal.email)) fail('permission-denied', 'E-mail autenticado ausente.');
}

function checkTenant(tenant, now) {
  if (!tenant) fail('not-found', 'Estabelecimento não encontrado.');
  const sub = tenant.subscription;
  if (sub) {
    if (!['active', 'trial'].includes(sub.status) || !(sub.expiresAt > now)) fail('permission-denied', 'Estabelecimento sem acesso ativo.');
    return;
  }
  if (tenant.approvalRequired68 === true || !(tenant.createdAt + (tenant.trialDays ?? 7) * 86400000 > now)) fail('permission-denied', 'Estabelecimento sem acesso ativo.');
}

function validateInput(input, key) {
  const keys = ['org', 'professional', 'serviceIds', 'date', 'time', 'name', 'phone'];
  if (!input || typeof input !== 'object' || Object.keys(input).some(k => !keys.includes(k)) || keys.some(k => !own(input, k))) fail('invalid-argument', 'Campos de solicitação inválidos.');
  const identifier = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(x);
  if (![input.org, input.professional].every(identifier)) fail('invalid-argument', 'Estabelecimento ou profissional inválido.');
  if (!Array.isArray(input.serviceIds) || input.serviceIds.length < 1 || input.serviceIds.length > 3 || input.serviceIds.some(x => !identifier(x)) || new Set(input.serviceIds).size !== input.serviceIds.length) fail('invalid-argument', 'Seleção de serviços inválida.');
  if (typeof input.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(input.date) || typeof input.time !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(input.time)) fail('invalid-argument', 'Data ou horário inválido.');
  if (typeof input.name !== 'string' || !input.name.trim() || input.name.length > 100 || typeof input.phone !== 'string' || input.phone.length < 10 || input.phone.length > 20) fail('invalid-argument', 'Nome ou telefone inválido.');
  if (typeof key !== 'string' || !/^[A-Za-z0-9_-]{1,150}$/.test(key)) fail('invalid-argument', 'Chave de idempotência inválida.');
}

const minutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
function checkSchedule(dateKey, time, duration, schedule, now) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  if (date.toISOString().slice(0, 10) !== dateKey) fail('invalid-argument', 'Data inexistente.');
  const start = minutes(time), end = start + duration;
  const instant = Date.UTC(year, month - 1, day, Math.floor(start / 60) + 3, start % 60);
  if (instant <= now || instant > now + 366 * 86400000) fail('failed-precondition', 'Horário fora da janela de agendamento.');
  const week = schedule?.week;
  const dayPlan = Array.isArray(week) ? week[date.getUTCDay() === 0 ? 6 : date.getUTCDay() - 1] : null;
  if (!dayPlan || dayPlan.active !== true || !Array.isArray(schedule.daysOff) || schedule.daysOff.includes(dateKey)) fail('failed-precondition', 'Profissional sem escala neste dia.');
  if (typeof dayPlan.start !== 'string' || typeof dayPlan.end !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(dayPlan.start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(dayPlan.end)) fail('failed-precondition', 'Escala inválida.');
  const open = minutes(dayPlan.start), close = minutes(dayPlan.end);
  if (start < open || end > close || end <= start) fail('failed-precondition', 'Horário fora da escala.');
  const bs = dayPlan.breakStart, be = dayPlan.breakEnd;
  if (typeof bs !== 'string' || typeof be !== 'string') fail('failed-precondition', 'Intervalo inválido na escala.');
  if ((bs === '') !== (be === '')) fail('failed-precondition', 'Intervalo inválido na escala.');
  if (bs && (typeof bs !== 'string' || typeof be !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(bs) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(be) || !(minutes(bs) < minutes(be)) || !(end <= minutes(bs) || start >= minutes(be)))) fail('failed-precondition', 'Horário coincide com o intervalo.');
  return { start, end };
}

function validateBundle(ids, services, professional) {
  if (!professional || professional.active !== true || !Array.isArray(professional.serviceIds) || !ids.every(id => professional.serviceIds.includes(id))) fail('failed-precondition', 'Profissional não atende todos os serviços.');
  const rows = ids.map(id => services.get(id));
  if (rows.some(s => !s || s.active !== true || !Number.isSafeInteger(s.priceCents) || s.priceCents < 0 || !Number.isSafeInteger(s.duration) || s.duration < 5 || s.duration > 720 || s.duration % 5 !== 0 || !Array.isArray(s.comboParts || []) || (s.comboParts || []).length > 3 || (s.comboParts || []).length === 1 || new Set(s.comboParts || []).size !== (s.comboParts || []).length || (s.comboParts || []).some(id => typeof id !== 'string' || !id))) fail('failed-precondition', 'Serviço indisponível.');
  for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
    const a = rows[i].comboParts || [], b = rows[j].comboParts || [];
    if (a.includes(ids[j]) || b.includes(ids[i]) || a.some(x => b.includes(x))) fail('failed-precondition', 'Combo sobreposto.');
  }
  return { priceCents: rows.reduce((n, x) => n + x.priceCents, 0), duration: rows.reduce((n, x) => n + x.duration, 0) };
}

export function createBookingService({ repository, now = () => Date.now(), quickLimitMs = 30000 }) {
  if (!repository?.transaction) throw new TypeError('repository.transaction é obrigatório');
  return {
    async create(principal, input, idempotencyKey) {
      requirePrincipal(principal);
      validateInput(input, idempotencyKey);
      if (['anonymous', 'phone'].includes(principal.provider) && !/^55\d{10,11}$/.test(input.phone)) fail('invalid-argument', 'Telefone inválido.');
      if (['anonymous', 'phone'].includes(principal.provider) && principal.email) fail('permission-denied', 'Sessão rápida não deve definir e-mail.');
      const at = now();
      const keyPath = path('idempotency', input.org, principal.uid, idempotencyKey);
      const bookingId = 'srv_' + digest(`${input.org}/${principal.uid}/${idempotencyKey}`).slice(0, 32);
      const canonicalInput = {
        org: input.org,
        professional: input.professional,
        serviceIds: [...input.serviceIds],
        date: input.date,
        time: input.time,
        name: input.name.trim(),
        phone: input.phone,
      };
      const inputHash = digest(JSON.stringify(canonicalInput));
      return repository.transaction(async tx => {
        const tenant = await tx.get(path('tenants', input.org));
        checkTenant(tenant, at);
        if (['password', 'google.com'].includes(principal.provider) && (principal.emailVerified !== true || (await tx.get(path('customerAccounts', principal.uid)))?.role !== 'customer')) fail('permission-denied', 'Conta de cliente não autorizada.');
        const previous = await tx.get(keyPath);
        if (previous) {
          if (previous.inputHash !== inputHash) fail('already-exists', 'Chave de idempotência já usada com outro pedido.');
          return { booking: await tx.get(path('bookings', input.org, previous.bookingId)), replay: true };
        }
        const quotaPath = path('quickLimits', input.org, principal.uid);
        const quota = await tx.get(quotaPath);
        if (quota && at - quota.at < quickLimitMs) fail('resource-exhausted', 'Aguarde antes de solicitar novamente.');
        const [professional, serviceRows] = await Promise.all([
          tx.get(path('professionals', input.org, input.professional)),
          Promise.all(input.serviceIds.map(id => tx.get(path('services', input.org, id)))),
        ]);
        const services = new Map(input.serviceIds.map((id, index) => [id, serviceRows[index]]));
        const totals = validateBundle(input.serviceIds, services, professional);
        const schedule = await tx.get(path('availability', input.org, input.professional));
        const { start, end } = checkSchedule(input.date, input.time, totals.duration, schedule, at);
        const lockPath = path('locks', input.org, input.professional, input.date);
        const lock = await tx.get(lockPath) || { slots: [] };
        if (!Array.isArray(lock.slots) || lock.slots.length >= 48) fail('resource-exhausted', 'Limite diário de reservas atingido.');
        if (lock.professional && lock.professional !== input.professional || lock.date && lock.date !== input.date) fail('failed-precondition', 'Lock pertence a outra agenda.');
        if (lock.slots.some(x => !x || typeof x.id !== 'string' || !x.id || !Number.isSafeInteger(x.start) || !Number.isSafeInteger(x.end) || x.start < 0 || x.end > 1440 || x.start >= x.end) || new Set(lock.slots.map(x => x.id)).size !== lock.slots.length) fail('failed-precondition', 'Lock legado inválido; requer revisão.');
        const slots = [...lock.slots].sort((a, b) => a.start - b.start);
        if (slots.some((x, i) => i && slots[i - 1].end > x.start)) fail('failed-precondition', 'Lock legado inválido; requer revisão.');
        if (slots.some(x => start < x.end && end > x.start)) fail('already-exists', 'Horário já reservado.');
        const booking = { id: bookingId, org: input.org, uid: principal.uid, email: ['anonymous', 'phone'].includes(principal.provider) ? '' : principal.email, name: input.name.trim(), phone: input.phone, professional: input.professional, service: input.serviceIds[0], serviceIds: [...input.serviceIds], date: input.date, time: input.time, priceCents: totals.priceCents, duration: totals.duration, status: 'pending', createdAt: at };
        await tx.create(path('bookings', input.org, bookingId), booking);
        await tx.set(lockPath, { professional: input.professional, date: input.date, orderedVersion: 1, slots: [...slots, { id: bookingId, start, end }].sort((a, b) => a.start - b.start) });
        await tx.set(quotaPath, { at, booking: bookingId });
        await tx.create(keyPath, { inputHash, bookingId });
        await tx.create(path('audit', input.org, bookingId + '_created'), { bookingId, actor: principal.uid, from: '', to: 'pending', createdAt: at });
        return { booking, replay: false };
      });
    },

    async cancel(principal, org, bookingId) {
      requirePrincipal(principal);
      if (typeof org !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(org)
        || typeof bookingId !== 'string' || !/^[A-Za-z0-9_-]{1,150}$/.test(bookingId)) {
        fail('invalid-argument', 'Identificador de cancelamento inválido.');
      }
      const at = now();
      return repository.transaction(async tx => {
        const bookingPath = path('bookings', org, bookingId), booking = await tx.get(bookingPath);
        if (!booking) fail('not-found', 'Reserva não encontrada.');
        const tenant = await tx.get(path('tenants', org));
        checkTenant(tenant, at);
        const professional = await tx.get(path('professionals', org, booking.professional));
        const platformAdmin = await tx.get(path('platformAdmins', principal.uid));
        const managerAllowed = principal.emailVerified === true && tenant?.ownerUid === principal.uid;
        const staffAllowed = principal.emailVerified === true && professional?.active === true && professional?.uid === principal.uid;
        const superAdminAllowed = principal.emailVerified === true && !!platformAdmin;
        const allowed = booking.uid === principal.uid || managerAllowed || staffAllowed || superAdminAllowed;
        if (!allowed) fail('permission-denied', 'Usuário sem autorização para cancelar.');
        if (booking.status === 'cancelled') return booking;
        if (!['pending', 'confirmed'].includes(booking.status)) fail('failed-precondition', 'Esta reserva não pode ser cancelada.');
        const lockPath = path('locks', org, booking.professional, booking.date), lock = await tx.get(lockPath);
        if (lock) {
          const slot = lock.slots.find(x => x.id === bookingId);
          if (!slot) fail('failed-precondition', 'Lock não contém a reserva.');
          await tx.set(lockPath, { ...lock, slots: lock.slots.filter(x => x.id !== bookingId) });
        }
        await tx.set(path('loyaltyClosed', org, bookingId), { closed: true });
        const cancelled = { ...booking, status: 'cancelled', cancelReason: 'Cancelada por solicitação via Ordinium.', cancelledBy: principal.uid, cancelledAt: at };
        await tx.set(bookingPath, cancelled);
        await tx.create(path('audit', org, bookingId + '_cancelled'), { bookingId, actor: principal.uid, from: booking.status, to: 'cancelled', createdAt: at });
        return cancelled;
      });
    },

    async transition(principal, org, bookingId, status, reason = '', rewardAction = undefined) {
      requirePrincipal(principal);
      const validId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,150}$/.test(value);
      if (!validId(org) || !validId(bookingId) || !['confirmed', 'completed', 'cancelled', 'no_show'].includes(status)) {
        fail('invalid-argument', 'Transição inválida.');
      }
      if (status === 'cancelled' && (typeof reason !== 'string' || !reason.trim() || reason.trim().length > 500)) {
        fail('invalid-argument', 'Motivo de cancelamento inválido.');
      }
      if ((rewardAction !== undefined && !['deliver', 'release'].includes(rewardAction))
        || (rewardAction !== undefined && status !== 'completed')) fail('invalid-argument', 'Decisão de recompensa inválida.');
      const at = now();
      return repository.transaction(async tx => {
        const bookingPath = path('bookings', org, bookingId), booking = await tx.get(bookingPath);
        if (!booking) fail('not-found', 'Reserva não encontrada.');
        const tenant = await tx.get(path('tenants', org));
        checkTenant(tenant, at);
        const managerAllowed = principal.emailVerified === true && tenant?.ownerUid === principal.uid;
        const professional = await tx.get(path('professionals', org, booking.professional));
        const staffAllowed = principal.emailVerified === true && professional?.active === true && professional?.uid === principal.uid;
        const platformAdmin = principal.emailVerified === true && !!(await tx.get(path('platformAdmins', principal.uid)));
        const customerAllowed = booking.uid === principal.uid;
        if (status === 'cancelled' ? !(customerAllowed || managerAllowed || staffAllowed || platformAdmin) : !(managerAllowed || staffAllowed)) {
          fail('permission-denied', 'Usuário sem autorização para alterar esta reserva.');
        }
        const allowedFrom = status === 'confirmed' ? ['pending']
          : status === 'completed' || status === 'no_show' ? ['confirmed'] : ['pending', 'confirmed'];
        if (!allowedFrom.includes(booking.status)) fail('failed-precondition', 'Status já alterado ou transição inválida.');
        const reservedRewards = status === 'completed'
          ? await tx.queryRewardRedemptions(org, bookingId)
          : [];
        if (reservedRewards.some(reward => reward.value?.uid !== booking.uid
          || !Number.isSafeInteger(reward.value?.goal) || reward.value.goal < 1)) {
          fail('failed-precondition', 'Reserva de prêmio inconsistente; revise antes de concluir.');
        }
        if (reservedRewards.length && !rewardAction) fail('failed-precondition', 'Decida a entrega ou liberação dos prêmios antes de concluir.');
        if (!reservedRewards.length && rewardAction) fail('failed-precondition', 'As reservas de prêmio mudaram. Atualize antes de concluir.');

        const lockPath = path('locks', org, booking.professional, booking.date);
        const lock = await tx.get(lockPath);
        const slots = Array.isArray(lock?.slots) ? lock.slots : [];
        const slotIndex = slots.findIndex(slot => slot?.id === bookingId);
        if (status === 'confirmed') {
          const ids = Array.isArray(booking.serviceIds) ? booking.serviceIds : [booking.service];
          const serviceRows = await Promise.all(ids.map(id => tx.get(path('services', org, id))));
          const totals = validateBundle(ids, new Map(ids.map((id, index) => [id, serviceRows[index]])), professional);
          const schedule = await tx.get(path('availability', org, booking.professional));
          const { start, end } = checkSchedule(booking.date, booking.time, totals.duration, schedule, at);
          if (slotIndex < 0 || slots[slotIndex].start !== start || slots[slotIndex].end !== end
            || slots.some((slot, index) => index !== slotIndex && start < slot.end && end > slot.start)) {
            fail('failed-precondition', 'Lock da reserva inconsistente; revise antes de confirmar.');
          }
          if (booking.duration !== totals.duration) fail('failed-precondition', 'Duração da reserva difere do catálogo.');
        }

        if (status === 'completed') {
          const cfg = await tx.get(path('commissionRates', org, booking.professional));
          const basisPoints = cfg?.basisPoints ?? 0;
          if (!Number.isInteger(basisPoints) || basisPoints < 0 || basisPoints > 10000
            || !Number.isSafeInteger(booking.priceCents) || booking.priceCents < 0) {
            fail('failed-precondition', 'Comissão ou preço da reserva inválido.');
          }
          const existing = await tx.get(path('commissionEntries', org, bookingId));
          if (existing) fail('already-exists', 'Comissão já registrada para esta reserva.');
          if (typeof booking.uid === 'string' && booking.uid) {
            const pointPath = path('loyaltyPoints', org, booking.uid);
            const points = await tx.get(pointPath);
            const count = points?.count ?? 0;
            if (!Number.isSafeInteger(count) || count < 0 || count >= 1000000) fail('failed-precondition', 'Saldo de fidelidade inválido.');
            await tx.set(pointPath, { count: count + 1, initialized: points?.initialized === true, lastBooking: bookingId, updatedAt: at });
          }
          await tx.create(path('commissionEntries', org, bookingId), {
            professional: booking.professional, basisPoints,
            amount: Math.floor(booking.priceCents * basisPoints / 10000), createdAt: at,
          });
          for (const reward of reservedRewards) {
            await tx.set(reward.path, rewardAction === 'deliver'
              ? { ...reward.value, state: 'delivered', redeemedAt: at, redeemedBy: principal.uid }
              : { ...reward.value, state: 'released', releasedAt: at, releasedBy: principal.uid });
          }
        }

        if (status === 'cancelled' || status === 'no_show') {
          if (lock && slotIndex < 0) fail('failed-precondition', 'Lock não contém a reserva.');
          if (lock) await tx.set(lockPath, { ...lock, slots: slots.filter(slot => slot.id !== bookingId) });
          await tx.set(path('loyaltyClosed', org, bookingId), { closed: true });
        }

        const changed = {
          ...booking,
          status,
          ...(status === 'cancelled' ? { cancelReason: reason.trim(), cancelledBy: principal.uid, cancelledAt: at } : {}),
        };
        await tx.set(bookingPath, changed);
        await tx.create(path('audit', org, `${bookingId}_${status}`), {
          bookingId, actor: principal.uid, from: booking.status, to: status, createdAt: at,
        });
        return changed;
      });
    },

    async reschedule(principal, org, bookingId, input, idempotencyKey) {
      requirePrincipal(principal);
      const validId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,150}$/.test(value);
      if (!validId(org) || !validId(bookingId) || !input || typeof input !== 'object' || Array.isArray(input)
        || Object.keys(input).some(key => !['professional', 'serviceIds', 'date', 'time'].includes(key))
        || ['professional', 'serviceIds', 'date', 'time'].some(key => !own(input, key))) {
        fail('invalid-argument', 'Formato do reagendamento inválido.');
      }
      const candidate = { org, ...input, name: 'Cliente', phone: '5547999999999' };
      validateInput(candidate, idempotencyKey);
      const at = now();
      const canonical = JSON.stringify({ org, bookingId, professional: input.professional, serviceIds: [...input.serviceIds], date: input.date, time: input.time });
      const inputHash = digest(canonical);
      const idemPath = path('idempotency', org, principal.uid, `reschedule_${idempotencyKey}`);
      return repository.transaction(async tx => {
        const bookingPath = path('bookings', org, bookingId), booking = await tx.get(bookingPath);
        if (!booking) fail('not-found', 'Reserva não encontrada.');
        const tenant = await tx.get(path('tenants', org));
        checkTenant(tenant, at);
        const managerAllowed = principal.emailVerified === true && tenant?.ownerUid === principal.uid;
        const sourceProfessional = await tx.get(path('professionals', org, booking.professional));
        const targetProfessional = input.professional === booking.professional
          ? sourceProfessional : await tx.get(path('professionals', org, input.professional));
        const staffAllowed = principal.emailVerified === true && sourceProfessional?.active === true
          && sourceProfessional?.uid === principal.uid && input.professional === booking.professional;
        const adminAllowed = principal.emailVerified === true && !!(await tx.get(path('platformAdmins', principal.uid)));
        if (!(booking.uid === principal.uid || managerAllowed || staffAllowed || adminAllowed)) fail('permission-denied', 'Usuário sem autorização para reagendar.');
        if (!['pending', 'confirmed'].includes(booking.status)) fail('failed-precondition', 'Reserva fora de um status reagendável.');

        const previous = await tx.get(idemPath);
        if (previous) {
          if (previous.inputHash !== inputHash) fail('already-exists', 'Chave de idempotência já usada com outro reagendamento.');
          return { booking: await tx.get(bookingPath), replay: true };
        }
        const serviceRows = await Promise.all(input.serviceIds.map(id => tx.get(path('services', org, id))));
        const totals = validateBundle(input.serviceIds, new Map(input.serviceIds.map((id, index) => [id, serviceRows[index]])), targetProfessional);
        const schedule = await tx.get(path('availability', org, input.professional));
        const { start, end } = checkSchedule(input.date, input.time, totals.duration, schedule, at);
        const oldLockPath = path('locks', org, booking.professional, booking.date);
        const newLockPath = path('locks', org, input.professional, input.date);
        const oldLock = await tx.get(oldLockPath);
        if (!oldLock || !Array.isArray(oldLock.slots)) fail('failed-precondition', 'Lock original ausente; não foi possível reagendar.');
        const oldIndex = oldLock.slots.findIndex(slot => slot?.id === bookingId);
        const oldStart = minutes(booking.time), oldEnd = oldStart + booking.duration;
        if (oldIndex < 0 || oldLock.slots[oldIndex].start !== oldStart || oldLock.slots[oldIndex].end !== oldEnd) {
          fail('failed-precondition', 'Lock original inconsistente; não foi possível reagendar.');
        }
        const sameLock = oldLockPath === newLockPath;
        const newLock = sameLock ? oldLock : await tx.get(newLockPath) || { professional: input.professional, date: input.date, slots: [] };
        if (!Array.isArray(newLock.slots) || newLock.slots.some(slot => !slot || typeof slot.id !== 'string'
          || !Number.isSafeInteger(slot.start) || !Number.isSafeInteger(slot.end) || slot.start < 0 || slot.end > 1440 || slot.start >= slot.end)) {
          fail('failed-precondition', 'Lock de destino inválido.');
        }
        const remaining = newLock.slots.filter(slot => slot.id !== bookingId);
        if (remaining.length >= 48 || remaining.some(slot => start < slot.end && end > slot.start)) fail('already-exists', 'Horário de destino já reservado ou cheio.');
        const nextSlots = [...remaining, { id: bookingId, start, end }].sort((a, b) => a.start - b.start);
        const changed = { ...booking, professional: input.professional, service: input.serviceIds[0], serviceIds: [...input.serviceIds], date: input.date,
          time: input.time, priceCents: totals.priceCents, duration: totals.duration };
        if (!sameLock) await tx.set(oldLockPath, { ...oldLock, slots: oldLock.slots.filter(slot => slot.id !== bookingId) });
        await tx.set(newLockPath, { ...newLock, professional: input.professional, date: input.date, orderedVersion: 1, slots: nextSlots });
        await tx.set(bookingPath, changed);
        await tx.create(idemPath, { inputHash, bookingId, operation: 'reschedule' });
        await tx.create(path('audit', org, `${bookingId}_rescheduled_${idempotencyKey}`), {
          bookingId, actor: principal.uid, from: booking.status, to: 'rescheduled', createdAt: at,
        });
        return { booking: changed, replay: false };
      });
    },
  };
}
