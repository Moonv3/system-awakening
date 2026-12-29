// Minimal in-memory localStorage so zustand's persist middleware can run under Node.
const memory = new Map<string, string>();

const memoryStorage: Storage = {
  get length() {
    return memory.size;
  },
  clear: () => memory.clear(),
  getItem: (key) => memory.get(key) ?? null,
  key: (index) => [...memory.keys()][index] ?? null,
  removeItem: (key) => {
    memory.delete(key);
  },
  setItem: (key, value) => {
    memory.set(key, String(value));
  },
};

// Override any host-provided stub (e.g. Node's --experimental-webstorage) so the
// store always has a working synchronous storage during tests.
Object.defineProperty(globalThis, "localStorage", { value: memoryStorage, configurable: true });
// zustand's persist looks up `window.localStorage`.
Object.defineProperty(globalThis, "window", { value: globalThis, configurable: true });
