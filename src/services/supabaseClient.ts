import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { AuthUser } from '../types/loftin.ts';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return cachedClient;
}

const DEFAULT_ADMIN_EMAILS = [
  'admin@loftin.app',
  'alidzaki20@gmail.com',
  'michaeljakee969@gmail.com',
];

function getAdminEmails(): Set<string> {
  const extra = (import.meta.env.VITE_ADMIN_EMAILS ?? '')
    .split(',')
    .map((entry: string) => entry.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_ADMIN_EMAILS, ...extra]);
}

export function isAdminEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return getAdminEmails().has(normalized);
}

export function mapSupabaseUser(user: User): AuthUser {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const email = user.email ?? '';
  const fallbackName = email ? email.split('@')[0] : 'Learner';
  const displayName =
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta.name === 'string' && meta.name.trim()) ||
    (typeof meta.display_name === 'string' && meta.display_name.trim()) ||
    fallbackName;
  const username =
    (typeof meta.username === 'string' && meta.username.trim()) ||
    fallbackName.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 20) ||
    'learner';

  return {
    id: user.id,
    username,
    email,
    displayName,
    role: isAdminEmail(email) ? 'admin' : 'user',
    createdAt: user.created_at ? Date.parse(user.created_at) : Date.now(),
  };
}
