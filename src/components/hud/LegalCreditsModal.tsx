import { useState } from 'react';
import { BookOpenCheck, Shield, X } from 'lucide-react';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import type { TimeOfDay } from '../../types/loftin.ts';

type LegalTab = 'privacy' | 'credits';

const POLY_HAVEN_CREDITS: readonly { title: string; id: string; author: string }[] = [
  { title: 'Old Wooden Floor 02', id: 'old_wooden_floor_02', author: 'Charlotte Baglioni, Jenelle van Heerden' },
  { title: 'Beige Wall 001', id: 'beige_wall_001', author: 'Dimitrios Savva, Rico Cilliers' },
  { title: 'Red Bricks 04', id: 'red_bricks_04', author: 'Rob Tuytel' },
  { title: 'Oak Veneer 03', id: 'oak_veneer_03', author: 'Jenelle van Heerden' },
  { title: 'Modern Arm Chair 01', id: 'modern_arm_chair_01', author: 'Vibrant Nordic' },
  { title: 'Desk Lamp Arm 01', id: 'desk_lamp_arm_01', author: 'Kuutti Siitonen, Yann Kervran' },
  { title: 'Potted Plant 04', id: 'potted_plant_04', author: 'James Ray Cock' },
  { title: 'Decorative Book Set 01', id: 'decorative_book_set_01', author: 'James Ray Cock' },
];

const STACK_CREDITS: readonly { name: string; role: string }[] = [
  { name: 'Three.js / React Three Fiber / Drei', role: 'Real-time 3D rendering engine' },
  { name: 'React 19 + Vite 8 + TypeScript', role: 'Client-side SPA framework' },
  { name: 'Tailwind CSS 4 + Lucide Icons', role: 'Studio Glass styling and icons' },
  { name: 'Zustand 5', role: 'Offline-first local state persistence' },
  { name: 'Supabase', role: 'Optional cloud sync, auth, and presence' },
  { name: 'Spotify Embeds', role: 'Official user-initiated music player' },
];

interface LegalCreditsModalProps {
  isOpen: boolean;
  onClose: () => void;
  timeOfDay: TimeOfDay;
}

export function LegalCreditsModal({ isOpen, onClose, timeOfDay }: LegalCreditsModalProps) {
  const [tab, setTab] = useState<LegalTab>('privacy');

  if (!isOpen) return null;

  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark ? 'studio-glass-dark' : 'studio-glass-light';
  const mutedText = isDark ? 'text-white/62' : 'text-[#6A655E]';
  const cardBg = isDark ? 'bg-white/[0.08]' : 'bg-white/50';
  const hoverItem = isDark ? 'hover:bg-white/14' : 'hover:bg-black/8';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Privacy Policy and Credits"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/38 p-4 backdrop-blur-xs"
    >
      <div className={`animate-loftin-in studio-scroll relative max-h-[86vh] w-full max-w-md overflow-y-auto rounded-[26px] p-5 ${glassClass}`}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {tab === 'privacy' ? (
              <Shield className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
            ) : (
              <BookOpenCheck className="h-4 w-4 text-accent-primary" aria-hidden="true" />
            )}
            <h2 className="text-sm font-semibold">Privacy & Credits</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy and credits"
            className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${mutedText} ${hoverItem}`}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Legal and credits sections"
          className={`mb-4 grid grid-cols-2 gap-1 rounded-2xl p-1 ${cardBg}`}
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'privacy'}
            onClick={() => setTab('privacy')}
            className={`flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors ${
              tab === 'privacy'
                ? isDark
                  ? 'bg-white text-[#181C24] shadow-xs'
                  : 'bg-[#242220] text-[#FAF8F4] shadow-xs'
                : `${mutedText} ${hoverItem}`
            }`}
          >
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Privacy</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'credits'}
            onClick={() => setTab('credits')}
            className={`flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors ${
              tab === 'credits'
                ? isDark
                  ? 'bg-white text-[#181C24] shadow-xs'
                  : 'bg-[#242220] text-[#FAF8F4] shadow-xs'
                : `${mutedText} ${hoverItem}`
            }`}
          >
            <BookOpenCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Credits</span>
          </button>
        </div>

        {tab === 'privacy' ? (
          <div className="space-y-2.5 text-xs leading-relaxed">
            <div className={`rounded-2xl p-3 ${cardBg}`}>
              <p className="font-semibold">Offline-First Local Storage</p>
              <p className={`mt-1 text-[11px] ${mutedText}`}>
                Tasks, study logs, room layouts, spaced repetition topics, and custom Spotify links
                are stored directly inside your browser via localStorage so Loftin works without an
                account.
              </p>
            </div>
            <div className={`rounded-2xl p-3 ${cardBg}`}>
              <p className="font-semibold">Optional Cloud Sync & Presence</p>
              <p className={`mt-1 text-[11px] ${mutedText}`}>
                When you sign in with Google or Email, your progress syncs securely through Supabase
                with Row Level Security. Quiet Co-Working only shares an anonymous focusing count
                with zero chat or personal metadata.
              </p>
            </div>
            <div className={`rounded-2xl p-3 ${cardBg}`}>
              <p className="font-semibold">Zero Reflection Tracking</p>
              <p className={`mt-1 text-[11px] ${mutedText}`}>
                Optional diagnostics never send your Feynman, Active Recall, SQ3R, or task notes.
                Share cards are rendered locally on HTML5 Canvas inside your device.
              </p>
            </div>
            <div className={`rounded-2xl p-3 ${cardBg}`}>
              <p className="font-semibold">Spotify Embed Player</p>
              <p className={`mt-1 text-[11px] ${mutedText}`}>
                No request is sent to Spotify until you explicitly select a focus playlist or paste
                a link. Playback and authentication inside the embedded player are governed by
                Spotify&apos;s own privacy policy.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-xs">
            <div className={`rounded-2xl p-3 ${cardBg}`}>
              <p className="font-semibold">Poly Haven (CC0 Public Domain)</p>
              <p className={`mt-0.5 text-[11px] ${mutedText}`}>
                All third-party textures and base 3D props below are licensed CC0 via polyhaven.com.
              </p>
              <ul className="mt-2 space-y-1.5">
                {POLY_HAVEN_CREDITS.map((entry) => (
                  <li key={entry.id} className="flex flex-col text-[11px]">
                    <span className="font-medium">{entry.title}</span>
                    <span className={mutedText}>
                      {entry.author} ({entry.id})
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className={`rounded-2xl p-3 ${cardBg}`}>
              <p className="font-semibold">Open-Source Stack</p>
              <ul className="mt-2 space-y-1.5">
                {STACK_CREDITS.map((entry) => (
                  <li key={entry.name} className="flex flex-col text-[11px]">
                    <span className="font-medium">{entry.name}</span>
                    <span className={mutedText}>{entry.role}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
