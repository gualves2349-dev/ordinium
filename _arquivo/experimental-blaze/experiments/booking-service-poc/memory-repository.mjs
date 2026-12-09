import { BookingError } from '../../functions/src/booking-error.mjs';

const copy = value => value === undefined ? undefined : structuredClone(value);

export class MemoryRepository {
  #documents = new Map();
  #tail = Promise.resolve();

  constructor(seed = {}) {
    for (const [path, value] of Object.entries(seed)) this.#documents.set(path, copy(value));
  }

  get(path) { return copy(this.#documents.get(path)); }
  seed(path, value) { this.#documents.set(path, copy(value)); }
  snapshot() { return Object.fromEntries([...this.#documents].map(([path, value]) => [path, copy(value)])); }

  async transaction(work) {
    const previous = this.#tail;
    let unlock;
    this.#tail = new Promise(resolve => { unlock = resolve; });
    await previous;
    const writes = new Map();
    const tx = {
      get: path => copy(writes.has(path) ? writes.get(path) : this.#documents.get(path)),
      create: (path, value) => {
        if (writes.has(path) || this.#documents.has(path)) throw new BookingError('already-exists', 'Registro já existe.');
        writes.set(path, copy(value));
      },
      set: (path, value) => writes.set(path, copy(value)),
      delete: path => writes.set(path, undefined),
      queryRewardRedemptions: (org, bookingId) => [...this.#documents]
        .filter(([path, value]) => path.startsWith(`milestoneRedemptions/${org}/`)
          && value?.bookingId === bookingId && value?.state === 'reserved')
        .map(([path, value]) => ({ path, value: copy(value) })),
    };
    try {
      const result = await work(tx);
      for (const [path, value] of writes) value === undefined ? this.#documents.delete(path) : this.#documents.set(path, value);
      return copy(result);
    } finally {
      unlock();
    }
  }
}

export { BookingError };
