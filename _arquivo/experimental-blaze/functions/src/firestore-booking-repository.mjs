import { createHash } from 'node:crypto';
import { Timestamp } from 'firebase-admin/firestore';
import { AsyncLocalStorage } from 'node:async_hooks';

const decode = value => decodeURIComponent(value);
const asMillis = value => value?.toMillis?.() ?? value;
const hash = value => createHash('sha256').update(value).digest('hex');

function resolve(db, domainPath) {
  const p = domainPath.split('/').map(decode);
  if (p[0] === 'tenants' && p.length === 2) {
    const org = p[1];
    return { special: 'tenant', refs: [
      db.doc(`establishments/${org}`),
      db.doc(`platformSubscriptions/${org}`),
      db.doc('commercialSettings/public'),
    ] };
  }
  if (p[0] === 'customerAccounts' && p.length === 2) return { ref: db.doc(`customerAccounts/${p[1]}`) };
  if (p[0] === 'platformAdmins' && p.length === 2) return { ref: db.doc(`platformAdmins/${p[1]}`) };
  if (p[0] === 'professionals' && p.length === 3) return { ref: db.doc(`establishments/${p[1]}/professionals/${p[2]}`) };
  if (p[0] === 'services' && p.length === 3) return { ref: db.doc(`establishments/${p[1]}/services/${p[2]}`) };
  if (p[0] === 'availability' && p.length === 3) return { ref: db.doc(`establishments/${p[1]}/availability/${p[2]}`) };
  if (p[0] === 'bookings' && p.length === 3) return { ref: db.doc(`establishments/${p[1]}/bookingRequests/${p[2]}`), kind: 'booking' };
  if (p[0] === 'locks' && p.length === 4) return { ref: db.doc(`establishments/${p[1]}/bookingLocks/${p[2]}_${p[3]}`) };
  if (p[0] === 'quickLimits' && p.length === 3) return { ref: db.doc(`establishments/${p[1]}/quickLimits/${p[2]}`), kind: 'quota' };
  if (p[0] === 'idempotency' && p.length === 4) return { ref: db.doc(`establishments/${p[1]}/bookingIdempotency/${hash(`${p[2]}\u0000${p[3]}`)}`) };
  if (p[0] === 'audit' && p.length === 3) return { ref: db.doc(`establishments/${p[1]}/auditEvents/${p[2]}`), kind: 'audit' };
  if (p[0] === 'commissionRates' && p.length === 3) return { ref: db.doc(`establishments/${p[1]}/commissionRates/${p[2]}`) };
  if (p[0] === 'commissionEntries' && p.length === 3) return { ref: db.doc(`establishments/${p[1]}/commissionEntries/${p[2]}`), kind: 'dated' };
  if (p[0] === 'loyaltyPoints' && p.length === 3) return { ref: db.doc(`establishments/${p[1]}/loyaltyPoints9014/${p[2]}`), kind: 'dated' };
  if (p[0] === 'loyaltyClosed' && p.length === 3) return { ref: db.doc(`establishments/${p[1]}/loyaltyClosed9014/${p[2]}`) };
  if (p[0] === 'milestones' && p.length === 3) return { ref: db.doc(`establishments/${p[1]}/milestones/${p[2]}`) };
  if (p[0] === 'milestoneRedemptions' && p.length === 3) return { ref: db.doc(`establishments/${p[1]}/milestoneRedemptions/${p[2]}`), kind: 'dated' };
  throw new TypeError(`Caminho de domínio não mapeado: ${p[0]}`);
}

function fromFirestore(kind, value) {
  if (!value) return undefined;
  if (kind === 'tenant') {
    const [establishment, subscription, settings] = value;
    if (!establishment.exists) return undefined;
    const e = establishment.data(), s = subscription.exists ? subscription.data() : null;
    return {
      ...e,
      createdAt: asMillis(e.createdAt),
      trialDays: settings.exists ? (settings.data().trialDays ?? 7) : 7,
      subscription: s ? { ...s, expiresAt: asMillis(s.expiresAt) } : null,
    };
  }
  const data = value.data();
  if (!data) return undefined;
  if (kind === 'booking') return { ...data, createdAt: asMillis(data.createdAt), ...(data.cancelledAt ? { cancelledAt: asMillis(data.cancelledAt) } : {}) };
  if (kind === 'quota') return { ...data, at: asMillis(data.at) };
  return data;
}

function toFirestore(kind, value) {
  const data = structuredClone(value);
  if (kind === 'booking') {
    if (typeof data.createdAt === 'number') data.createdAt = Timestamp.fromMillis(data.createdAt);
    if (typeof data.cancelledAt === 'number') data.cancelledAt = Timestamp.fromMillis(data.cancelledAt);
  } else if (kind === 'quota' && typeof data.at === 'number') data.at = Timestamp.fromMillis(data.at);
  else if (kind === 'dated') {
    for (const key of ['createdAt', 'updatedAt', 'requestedAt', 'redeemedAt', 'releasedAt']) if (typeof data[key] === 'number') data[key] = Timestamp.fromMillis(data[key]);
  } else if (kind === 'audit') {
    data.from = data.from ?? '';
    data.to = data.to ?? data.status ?? '';
    delete data.status;
    if (typeof data.createdAt === 'number') data.createdAt = Timestamp.fromMillis(data.createdAt);
  }
  return data;
}

export class FirestoreBookingRepository {
  constructor(db) { this.db = db; this.metricsContext = new AsyncLocalStorage(); }

  async withMetrics(work) {
    const metrics = { firestoreReads: 0, firestoreWrites: 0, transactionAttempts: 0 };
    try {
      const value = await this.metricsContext.run(metrics, work);
      return { value, metrics: { ...metrics, transactionRetries: Math.max(0, metrics.transactionAttempts - 1) } };
    } catch (error) {
      if (error && typeof error === 'object') error.firestoreMetrics = { ...metrics, transactionRetries: Math.max(0, metrics.transactionAttempts - 1) };
      throw error;
    }
  }

  async transaction(work) {
    return this.db.runTransaction(async native => {
      const metrics = this.metricsContext.getStore();
      if (metrics) metrics.transactionAttempts++;
      const cache = new Map(), writes = new Map();
      const tx = {
        get: async domainPath => {
          if (writes.has(domainPath)) return writes.get(domainPath);
          if (cache.has(domainPath)) return cache.get(domainPath);
          const target = resolve(this.db, domainPath);
          if (metrics) metrics.firestoreReads += target.special === 'tenant' ? 3 : 1;
          const snapshot = target.special === 'tenant'
            ? await Promise.all(target.refs.map(ref => native.get(ref)))
            : await native.get(target.ref);
          const value = fromFirestore(target.special, snapshot);
          cache.set(domainPath, value);
          return value;
        },
        create: async (domainPath, value) => {
          const target = resolve(this.db, domainPath);
          if (metrics) metrics.firestoreWrites++;
          native.create(target.ref, toFirestore(target.kind, value));
          writes.set(domainPath, value);
        },
        set: async (domainPath, value) => {
          const target = resolve(this.db, domainPath);
          if (metrics) metrics.firestoreWrites++;
          native.set(target.ref, toFirestore(target.kind, value));
          writes.set(domainPath, value);
        },
        delete: async domainPath => {
          const target = resolve(this.db, domainPath);
          if (metrics) metrics.firestoreWrites++;
          native.delete(target.ref);
          writes.set(domainPath, undefined);
        },
        queryRewardRedemptions: async (org, bookingId) => {
          const snapshot = await native.get(this.db.collectionGroup('milestoneRedemptions').where('bookingId', '==', bookingId));
          const prefix = `establishments/${org}/milestoneRedemptions/`;
          const rows = snapshot.docs.filter(doc => doc.ref.path.startsWith(prefix) && doc.data().state === 'reserved');
          if (metrics) metrics.firestoreReads += rows.length;
          return rows.map(doc => ({ path: `milestoneRedemptions/${org}/${doc.id}`, value: doc.data() }));
        },
      };
      return work(tx);
    }, { maxAttempts: 8 });
  }
}
