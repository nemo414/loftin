import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STORAGE_KEYS, zustandStorage } from '../services/storage.ts';
import {
  getSupabaseClient,
  mapSupabaseUser,
} from '../services/supabaseClient.ts';
import type { AuthAccount, AuthStore, AuthUser } from '../types/loftin.ts';

/**
 * Admin account configuration.
 * - Quick one-click admin login button is shown only in local dev (IS_DEV_ADMIN_ENABLED).
 * - Admin login via credentials (username/email + password) and owner Google OAuth emails
 *   work in both development and production builds with unlimited coins and all rooms unlocked.
 */
export const IS_DEV_ADMIN_ENABLED = import.meta.env.DEV;

const ADMIN_PASSWORD =
  (import.meta.env.VITE_ADMIN_PASSWORD as string | undefined)?.trim() || 'loftin2026';

export const ADMIN_DEMO_CREDENTIALS = {
  username: 'admin',
  email: 'admin@loftin.app',
  password: ADMIN_PASSWORD,
} as const;

function hashLocalPassword(raw: string): string {
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `loc_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

const SEEDED_ADMIN_ACCOUNT: AuthAccount = {
  id: 'user_admin_local',
  username: ADMIN_DEMO_CREDENTIALS.username,
  email: ADMIN_DEMO_CREDENTIALS.email,
  displayName: 'Admin',
  role: 'admin',
  password: hashLocalPassword(ADMIN_DEMO_CREDENTIALS.password),
  createdAt: 0,
};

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

async function ensureSupabaseProfile(user: AuthUser): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.from('profiles').upsert(
      {
        id: user.id,
        username: user.username,
        display_name: user.displayName,
      },
      { onConflict: 'id', ignoreDuplicates: true },
    );
  } catch {
    // Profile upsert is best-effort so auth never blocks if table isn't provisioned yet
  }
}

export function selectIsAdmin(state: AuthStore): boolean {
  return state.currentUser?.role === 'admin';
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      accounts: [SEEDED_ADMIN_ACCOUNT],
      currentUser: null,

      async login(identifier: string, password: string) {
        const cleanId = identifier.trim().toLowerCase();
        if (!cleanId || !password) {
          return { ok: false, error: 'Please enter your email/username and password.' };
        }

        // Dedicated Admin login (works in both dev and production, offline or online)
        const isAdminIdentifier =
          cleanId === SEEDED_ADMIN_ACCOUNT.username.toLowerCase() ||
          cleanId === SEEDED_ADMIN_ACCOUNT.email.toLowerCase();
        if (isAdminIdentifier) {
          if (hashLocalPassword(password) !== SEEDED_ADMIN_ACCOUNT.password) {
            return { ok: false, error: 'Incorrect admin password.' };
          }
          set({ currentUser: toPublicUser(SEEDED_ADMIN_ACCOUNT) });
          return { ok: true };
        }

        // Cloud Supabase Auth when configured and user enters an email
        const supabase = getSupabaseClient();
        if (supabase && cleanId.includes('@')) {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: cleanId,
            password,
          });
          if (error || !data.user) {
            return {
              ok: false,
              error: error?.message ?? 'Invalid email or password.',
            };
          }
          const mapped = mapSupabaseUser(data.user);
          set({ currentUser: mapped });
          void ensureSupabaseProfile(mapped);
          return { ok: true };
        }

        // Offline local fallback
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
          return { ok: false, error: 'Invalid email/username or password.' };
        }

        set({ currentUser: toPublicUser(found) });
        return { ok: true };
      },

      async register(
        displayName: string,
        username: string,
        email: string,
        password: string,
      ) {
        const cleanName = displayName.trim();
        const cleanUser = username.trim().toLowerCase();
        const cleanEmail = email.trim().toLowerCase();

        if (cleanName.length < 2) {
          return { ok: false, error: 'Display name must be at least 2 characters.' };
        }
        if (!/^[a-z0-9._-]{3,20}$/.test(cleanUser)) {
          return {
            ok: false,
            error: 'Username must be 3-20 characters (lowercase letters, numbers, ., _ or -).',
          };
        }
        if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
          return { ok: false, error: 'Please enter a valid email address.' };
        }
        if (password.length < 6) {
          return { ok: false, error: 'Password must be at least 6 characters.' };
        }

        const supabase = getSupabaseClient();
        if (supabase) {
          const { data, error } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              data: {
                display_name: cleanName,
                username: cleanUser,
              },
            },
          });
          if (error) {
            return { ok: false, error: error.message };
          }
          if (data.user && data.session) {
            const mapped = mapSupabaseUser(data.user);
            set({ currentUser: mapped });
            void ensureSupabaseProfile(mapped);
            return { ok: true };
          }
          return {
            ok: false,
            error: 'Account created! Check your email inbox to confirm, then sign in.',
          };
        }

        // Offline local fallback
        const accounts = get().accounts;
        if (accounts.some((acc) => acc.username.toLowerCase() === cleanUser)) {
          return { ok: false, error: 'Username is already taken.' };
        }
        if (accounts.some((acc) => acc.email.toLowerCase() === cleanEmail)) {
          return { ok: false, error: 'Email is already registered.' };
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

      async loginWithGoogle() {
        const supabase = getSupabaseClient();
        if (!supabase) {
          return {
            ok: false,
            error:
              'Google Sign-In is not configured yet. Set VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in your environment first.',
          };
        }

        const redirectTo =
          typeof window !== 'undefined' ? window.location.origin : undefined;
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo },
        });

        if (error) {
          return { ok: false, error: error.message };
        }
        return { ok: true };
      },

      initAuthListener() {
        const supabase = getSupabaseClient();
        if (!supabase) return () => {};

        void supabase.auth.getSession().then(({ data }) => {
          if (data.session?.user) {
            const mapped = mapSupabaseUser(data.session.user);
            set({ currentUser: mapped });
            void ensureSupabaseProfile(mapped);
          }
        });

        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
          if (session?.user) {
            const mapped = mapSupabaseUser(session.user);
            set({ currentUser: mapped });
            void ensureSupabaseProfile(mapped);
          } else {
            const current = get().currentUser;
            if (current && current.role !== 'admin') {
              set({ currentUser: null });
            }
          }
        });

        return () => {
          subscription.unsubscribe();
        };
      },

      async logout() {
        const supabase = getSupabaseClient();
        if (supabase) {
          await supabase.auth.signOut().catch(() => {});
        }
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
        const withoutOldAdmin = existing.filter(
          (a) => a.username.toLowerCase() !== SEEDED_ADMIN_ACCOUNT.username.toLowerCase(),
        );
        return {
          ...current,
          ...parsed,
          accounts: [SEEDED_ADMIN_ACCOUNT, ...withoutOldAdmin],
          currentUser: parsed.currentUser ?? null,
        };
      },
    },
  ),
);
