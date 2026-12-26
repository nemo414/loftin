import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STORAGE_KEYS, zustandStorage } from '../services/storage.ts';
import type { AuthAccount, AuthStore, AuthUser } from '../types/loftin.ts';

/**
 * Local dev-only admin mode. Stripped/disabled in production builds so no hardcoded
 * admin credentials or client-side unlimited coins ever ship to end users.
 */
export const IS_DEV_ADMIN_ENABLED = import.meta.env.DEV;

export const ADMIN_DEMO_CREDENTIALS = IS_DEV_ADMIN_ENABLED
  ? ({
      username: 'admin',
      email: 'admin@loftin.app',
      password: 'admin123',
    } as const)
  : null;

/**
 * Lightweight deterministic hash for local offline testing so raw passwords are not
 * stored verbatim in localStorage. Replaced by Supabase Auth in Pre-Prod Track 4.
 */
function hashLocalPassword(raw: string): string {
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `loc_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

const SEEDED_ADMIN_ACCOUNT: AuthAccount | null = ADMIN_DEMO_CREDENTIALS
  ? {
      id: 'user_admin_local',
      username: ADMIN_DEMO_CREDENTIALS.username,
      email: ADMIN_DEMO_CREDENTIALS.email,
      displayName: 'Admin',
      role: 'admin',
      password: hashLocalPassword(ADMIN_DEMO_CREDENTIALS.password),
      createdAt: 0,
    }
  : null;

function toPublicUser(account: AuthAccount): AuthUser {
  return {
    id: account.id,
    username: account.username,
    email: account.email,
    displayName: account.displayName,
    role: account.role,
    createdAt: account.createdAt,
  };
}

function createAccountId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `usr_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `usr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

export function selectIsAdmin(state: AuthStore): boolean {
  return IS_DEV_ADMIN_ENABLED && state.currentUser?.role === 'admin';
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      accounts: SEEDED_ADMIN_ACCOUNT ? [SEEDED_ADMIN_ACCOUNT] : [],
      currentUser: null,

      login(identifier: string, password: string) {
        const cleanId = identifier.trim().toLowerCase();
        if (!cleanId || !password) {
          return { ok: false, error: 'Masukkan username/email dan password.' };
        }

        const accounts = get().accounts;
        const found = accounts.find(
          (acc) =>
            acc.username.toLowerCase() === cleanId ||
            acc.email.toLowerCase() === cleanId,
        );

        const hashedInput = hashLocalPassword(password);
        const passwordMatches =
          found !== undefined &&
          (found.password === hashedInput || found.password === password);

        if (!found || !passwordMatches) {
          return { ok: false, error: 'Username/email atau password salah.' };
        }

        if (found.role === 'admin' && !IS_DEV_ADMIN_ENABLED) {
          return { ok: false, error: 'Akun admin lokal tidak aktif di build produksi.' };
        }

        set({ currentUser: toPublicUser(found) });
        return { ok: true };
      },

      register(
        displayName: string,
        username: string,
        email: string,
        password: string,
      ) {
        const cleanName = displayName.trim();
        const cleanUser = username.trim().toLowerCase();
        const cleanEmail = email.trim().toLowerCase();

        if (cleanName.length < 2) {
          return { ok: false, error: 'Nama minimal 2 karakter.' };
        }
        if (!/^[a-z0-9._-]{3,20}$/.test(cleanUser)) {
          return {
            ok: false,
            error: 'Username 3–20 karakter (huruf kecil, angka, titik, _ atau -).',
          };
        }
        if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
          return { ok: false, error: 'Format email tidak valid.' };
        }
        if (password.length < 6) {
          return { ok: false, error: 'Password minimal 6 karakter.' };
        }

        const accounts = get().accounts;
        if (accounts.some((acc) => acc.username.toLowerCase() === cleanUser)) {
          return { ok: false, error: 'Username sudah terdaftar.' };
        }
        if (accounts.some((acc) => acc.email.toLowerCase() === cleanEmail)) {
          return { ok: false, error: 'Email sudah terdaftar.' };
        }

        const newAccount: AuthAccount = {
          id: createAccountId(),
          username: cleanUser,
          email: cleanEmail,
          displayName: cleanName,
          role: 'user',
          password: hashLocalPassword(password),
          createdAt: Date.now(),
        };

        set({
          accounts: [...accounts, newAccount],
          currentUser: toPublicUser(newAccount),
        });
        return { ok: true };
      },

      logout() {
        set({ currentUser: null });
      },
    }),
    {
      name: STORAGE_KEYS.AUTH,
      storage: zustandStorage,
      partialize: (state) => ({
        accounts: state.accounts,
        currentUser: state.currentUser,
      }),
      merge: (persisted, current) => {
        const parsed = (persisted ?? {}) as Partial<AuthStore>;
        const existing = Array.isArray(parsed.accounts) ? parsed.accounts : [];
        const sanitized = IS_DEV_ADMIN_ENABLED
          ? existing
          : existing.filter((a) => a.role !== 'admin');
        const hasAdmin =
          SEEDED_ADMIN_ACCOUNT !== null &&
          sanitized.some((a) => a.username === SEEDED_ADMIN_ACCOUNT.username);
        const nextAccounts =
          SEEDED_ADMIN_ACCOUNT && !hasAdmin
            ? [SEEDED_ADMIN_ACCOUNT, ...sanitized]
            : sanitized;
        const nextCurrent =
          parsed.currentUser?.role === 'admin' && !IS_DEV_ADMIN_ENABLED
            ? null
            : (parsed.currentUser ?? null);
        return {
          ...current,
          ...parsed,
          accounts: nextAccounts,
          currentUser: nextCurrent,
        };
      },
    },
  ),
);
