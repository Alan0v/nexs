import type { PersistStorage } from 'zustand/middleware';

/**
 * Persists one field of a store as plain JSON under a single localStorage key.
 * Reads are validated by `parse`; anything unreadable or invalid becomes "no saved state".
 */
export function fieldStorage<S, K extends keyof S>(field: K, parse: (raw: unknown) => S[K] | null): PersistStorage<Pick<S, K>> {
  return {
    getItem: (name) => {
      try {
        const raw = localStorage.getItem(name);
        const value = raw === null ? null : parse(JSON.parse(raw));
        return value === null ? null : { state: { [field]: value } as Pick<S, K>, version: 0 };
      } catch {
        return null;
      }
    },
    setItem: (name, value) => {
      try {
        localStorage.setItem(name, JSON.stringify(value.state[field]));
      } catch {
        // Private mode or full storage: the bag simply will not survive a reload.
      }
    },
    removeItem: (name) => {
      try {
        localStorage.removeItem(name);
      } catch {
        // Nothing to remove.
      }
    },
  };
}
