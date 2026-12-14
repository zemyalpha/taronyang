import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Node >= 22.4 defines an experimental `localStorage` global that shadows the
// jsdom one in vitest workers and is `undefined` unless --localstorage-file is
// passed. Restore a working in-memory implementation for tests.
if (typeof window !== 'undefined' && window.localStorage === undefined) {
  const store = new Map<string, string>()
  const shim = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value))
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
    clear: () => {
      store.clear()
    },
    key: (index: number) => [...store.keys()][index] ?? null,
    get length() {
      return store.size
    },
  }
  try {
    Object.defineProperty(window, 'localStorage', {
      value: shim,
      configurable: true,
    })
  } catch {
    // Non-configurable host property — tests that need storage will be skipped
    // implicitly by the null-returning accesses.
  }
}

afterEach(() => {
  cleanup()
  window.localStorage?.clear()
})
