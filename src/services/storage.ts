import { createJSONStorage } from 'zustand/middleware';

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const STORAGE_KEYS = {
  USER: 'loftin-user-v1',
  ROOM: 'loftin-room-v1',
  SESSION: 'loftin-session-v1',
  AUTH: 'loftin-auth-v1',
} as const;

const localStorageAdapter: StorageAdapter = {
  getItem(key: string): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota or restricted context errors
    }
  },
  removeItem(key: string): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore restricted context errors
    }
  },
};

export const storageAdapter: StorageAdapter = localStorageAdapter;

export const zustandStorage = createJSONStorage(() => storageAdapter);
