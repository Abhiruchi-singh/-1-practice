class InMemoryClient {
  constructor() {
    this.store = new Map();
  }

  on(event, callback) {
    // No-op to mimic event emitter interface
    return this;
  }

  async connect() {
    return this;
  }

  async quit() {
    this.store.clear();
    return this;
  }

  async get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt && entry.expiresAt < Date.now()) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key, value, options = {}) {
    let expiresAt = null;
    if (options.EX) {
      expiresAt = Date.now() + options.EX * 1000;
    }
    this.store.set(key, { value: String(value), expiresAt });
    return 'OK';
  }

  async del(key) {
    this.store.delete(key);
    return 1;
  }

  async sAdd(key, member) {
    let setEntry = this.store.get(key);
    if (!setEntry) {
      setEntry = { value: new Set(), expiresAt: null };
      this.store.set(key, setEntry);
    }
    if (!(setEntry.value instanceof Set)) {
      setEntry.value = new Set();
    }
    setEntry.value.add(String(member));
    return 1;
  }

  async sRem(key, member) {
    const setEntry = this.store.get(key);
    if (!setEntry || !(setEntry.value instanceof Set)) return 0;
    const deleted = setEntry.value.delete(String(member));
    if (setEntry.value.size === 0) {
      this.store.delete(key);
    }
    return deleted ? 1 : 0;
  }

  async sMembers(key) {
    const setEntry = this.store.get(key);
    if (!setEntry || !(setEntry.value instanceof Set)) return [];
    return Array.from(setEntry.value);
  }

  async sIsMember(key, member) {
    const setEntry = this.store.get(key);
    if (!setEntry || !(setEntry.value instanceof Set)) return false;
    return setEntry.value.has(String(member));
  }
}

const redisClient = new InMemoryClient();

async function connectRedis() {
  return redisClient;
}

module.exports = {
  redisClient,
  connectRedis
};
