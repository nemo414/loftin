import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Infinity as InfinityIcon, KeyRound, ShieldCheck, UserPlus, X } from 'lucide-react';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import { isSupabaseConfigured } from '../../services/supabaseClient.ts';
import {
  ADMIN_DEMO_CREDENTIALS,
  IS_DEV_ADMIN_ENABLED,
  useAuthStore,
} from '../../store/useAuthStore.ts';
import type { TimeOfDay } from '../../types/loftin.ts';

function GoogleLogo() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A10.96 10.96 0 0 0 1 12c0 1.77.42 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

type AuthTab = 'login' | 'register';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  timeOfDay: TimeOfDay;
  onAuthenticated: (message: string) => void;
}

export function AuthModal({ isOpen, onClose, timeOfDay, onAuthenticated }: AuthModalProps) {
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle);

  const [tab, setTab] = useState<AuthTab>('login');
  const [identifier, setIdentifier] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const isDark = isDarkAtmosphere(timeOfDay);
  const cardClass = isDark
    ? 'bg-[#1D212B]/96 border border-white/12 text-[#F3EFE6] shadow-2xl'
    : 'bg-[#FBF9F6]/97 border border-black/8 text-[#2C2A29] shadow-2xl';
  const inputClass = isDark
    ? 'bg-white/6 border border-white/12 text-[#F3EFE6] placeholder:text-[#8E8B86] focus:border-accent-primary'
    : 'bg-white border border-black/10 text-[#2C2A29] placeholder:text-[#8E8B86] focus:border-accent-primary';
  const mutedText = isDark ? 'text-[#B8B4AE]' : 'text-text-muted';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      if (tab === 'login') {
        const res = await login(identifier, password);
        if (!res.ok) {
          setError(res.error ?? 'Gagal masuk.');
          return;
        }
        const user = useAuthStore.getState().currentUser;
        onAuthenticated(
          user?.role === 'admin'
            ? 'Masuk sebagai Admin (Unlimited ∞ & Semua Room Terbuka)'
            : `Selamat datang, ${user?.displayName ?? 'Learner'}!`,
        );
        onClose();
        return;
      }

      const res = await register(displayName, username, email, password);
      if (!res.ok) {
        setError(res.error ?? 'Gagal mendaftar.');
        return;
      }
      onAuthenticated(`Akun ${displayName.trim()} berhasil dibuat!`);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await loginWithGoogle();
      if (!res.ok) {
        setError(res.error ?? 'Gagal login dengan Google.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickAdminLogin = async () => {
    if (!ADMIN_DEMO_CREDENTIALS) return;
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await login(ADMIN_DEMO_CREDENTIALS.username, ADMIN_DEMO_CREDENTIALS.password);
      if (res.ok) {
        onAuthenticated('Masuk sebagai Admin (Unlimited ∞ & Semua Room Terbuka)');
        onClose();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Loftin Account Login and Register"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/48 p-4"
    >
      <div className={`animate-loftin-in relative w-full max-w-sm rounded-3xl p-6 ${cardClass}`}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Continue as Guest"
          className={`absolute right-4 top-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors ${mutedText} hover:bg-current/10`}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="mb-5 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent-primary">
            Loftin Studio
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">
            {tab === 'login' ? 'Masuk ke Akunmu' : 'Buat Akun Baru'}
          </h1>
          <p className={`mt-1 text-xs ${mutedText}`}>
            {tab === 'login'
              ? 'Simpan profil belajarmu — atau lanjut kapan saja sebagai Guest.'
              : 'Gratis, offline-first, mulai dengan 50 koin fokus.'}
          </p>
        </div>

        {/* Google OAuth Button */}
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => void handleGoogleLogin()}
          className={`mb-3 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-colors disabled:opacity-50 ${
            isDark
              ? 'border-white/15 bg-white/8 text-[#F3EFE6] hover:bg-white/14'
              : 'border-black/12 bg-white text-[#2C2A29] hover:bg-black/[0.03]'
          }`}
        >
          <GoogleLogo />
          <span>Lanjutkan dengan Google</span>
        </button>

        <div className="mb-3 flex items-center gap-2">
          <span className="h-px flex-1 bg-current/12" />
          <span className={`text-[10px] uppercase tracking-wider ${mutedText}`}>
            atau dengan email
          </span>
          <span className="h-px flex-1 bg-current/12" />
        </div>

        {/* Mode Switcher */}
        <div
          className={`mb-4 grid grid-cols-2 gap-1 rounded-2xl p-1 ${
            isDark ? 'bg-white/6' : 'bg-black/[0.04]'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors ${
              tab === 'login' ? 'bg-accent-primary text-white shadow-xs' : mutedText
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Login</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError(null);
            }}
            className={`flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors ${
              tab === 'register' ? 'bg-accent-primary text-white shadow-xs' : mutedText
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Register</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {tab === 'login' ? (
            <div>
              <label className={`mb-1 block font-medium ${mutedText}`} htmlFor="auth-id">
                Username atau Email
              </label>
              <input
                id="auth-id"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin atau email@contoh.com"
                className={`h-10 w-full rounded-xl px-3 outline-none transition-colors ${inputClass}`}
              />
            </div>
          ) : (
            <>
              <div>
                <label className={`mb-1 block font-medium ${mutedText}`} htmlFor="auth-name">
                  Nama Panggilan
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Nama kamu"
                  className={`h-10 w-full rounded-xl px-3 outline-none transition-colors ${inputClass}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={`mb-1 block font-medium ${mutedText}`} htmlFor="auth-user">
                    Username
                  </label>
                  <input
                    id="auth-user"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="dzaki"
                    className={`h-10 w-full rounded-xl px-3 outline-none transition-colors ${inputClass}`}
                  />
                </div>
                <div>
                  <label className={`mb-1 block font-medium ${mutedText}`} htmlFor="auth-email">
                    Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="kamu@mail.com"
                    className={`h-10 w-full rounded-xl px-3 outline-none transition-colors ${inputClass}`}
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className={`mb-1 block font-medium ${mutedText}`} htmlFor="auth-pass">
              Password
            </label>
            <div className="relative">
              <input
                id="auth-pass"
                type={showPassword ? 'text' : 'password'}
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={tab === 'login' ? '••••••••' : 'Minimal 6 karakter'}
                className={`h-10 w-full rounded-xl pl-3 pr-9 outline-none transition-colors ${inputClass}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className={`absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 ${mutedText}`}
              >
                {showPassword ? (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-danger/12 px-3 py-2 text-[11px] font-medium text-danger"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="h-10 w-full cursor-pointer rounded-xl bg-accent-primary text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-92 disabled:opacity-50"
          >
            {isSubmitting ? 'Memproses...' : tab === 'login' ? 'Masuk' : 'Daftar & Masuk'}
          </button>
          {!isSupabaseConfigured && (
            <p className={`text-center text-[10px] ${mutedText}`}>
              Mode offline lokal aktif — sambungkan Supabase env untuk Cloud Sync & Google Login.
            </p>
          )}
        </form>

        <button
          type="button"
          onClick={onClose}
          className={`mt-3 h-9 w-full cursor-pointer rounded-xl text-xs font-medium transition-colors ${mutedText} hover:bg-current/8`}
        >
          Lanjut sebagai Guest
        </button>

        {/* Local Dev-Only Admin Quick Access (never included in production build) */}
        {IS_DEV_ADMIN_ENABLED && ADMIN_DEMO_CREDENTIALS && (
          <div className="mt-3 border-t border-current/10 pt-3">
            <button
              type="button"
              onClick={handleQuickAdminLogin}
              className={`flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                isDark
                  ? 'border-accent-secondary/40 bg-accent-secondary/15 text-[#A7D3AC] hover:bg-accent-secondary/25'
                  : 'border-accent-secondary/35 bg-accent-secondary/10 text-[#486B4D] hover:bg-accent-secondary/20'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Masuk Cepat Admin (Dev)</span>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-accent-secondary/20 px-1.5 py-0.5 font-mono text-[10px]">
                <InfinityIcon className="h-3 w-3" aria-hidden="true" />
                Coins
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
