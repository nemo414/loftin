import { useState } from 'react';
import { ArrowRight, Check, Compass, LampDesk, Sparkles, X } from 'lucide-react';
import { STUDY_ARCS } from '../../lib/progression.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { TimeOfDay } from '../../types/loftin.ts';

interface OnboardingCardProps {
  timeOfDay: TimeOfDay;
  onFinish: (message: string) => void;
}

export function OnboardingCard({ timeOfDay, onFinish }: OnboardingCardProps) {
  const hasCompletedOnboarding = useUserStore((s) => s.hasCompletedOnboarding);
  const studyArc = useUserStore((s) => s.studyArc);
  const setStudyArc = useUserStore((s) => s.setStudyArc);
  const completeOnboarding = useUserStore((s) => s.completeOnboarding);

  const [step, setStep] = useState<0 | 1 | 2>(0);

  if (hasCompletedOnboarding) return null;

  const isDark = isDarkAtmosphere(timeOfDay);
  const cardClass = isDark
    ? 'bg-[#1C2029]/95 border border-white/12 text-[#F4EFE6] shadow-2xl backdrop-blur-md'
    : 'bg-[#FAF6F0]/96 border border-[#DDD3C4] text-[#2E2A27] shadow-2xl backdrop-blur-md';
  const subtleClass = isDark
    ? 'bg-white/6 border border-white/10 hover:bg-white/10'
    : 'bg-black/[0.03] border border-black/8 hover:bg-black/[0.06]';
  const mutedText = isDark ? 'text-[#B5B0A8]' : 'text-[#756D65]';

  const handleComplete = () => {
    completeOnboarding();
    onFinish('Selamat datang di Loftin — mulai sesi fokus pertamamu!');
  };

  return (
    <aside
      aria-label="Welcome onboarding"
      className="pointer-events-auto fixed bottom-24 left-1/2 z-30 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 sm:bottom-28"
    >
      <div className={`animate-loftin-in rounded-3xl p-4 sm:p-5 ${cardClass}`}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Langkah {step + 1} / 3</span>
          </div>
          <button
            type="button"
            onClick={completeOnboarding}
            aria-label="Skip onboarding"
            className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2 text-[11px] font-medium transition-colors ${mutedText} hover:bg-current/10`}
          >
            <span>Lewati</span>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {step === 0 && (
          <div className="space-y-3">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                <Compass className="h-4 w-4 text-accent-primary" aria-hidden="true" />
                <span>Pilih Perjalanan Belajarmu (Study Arc)</span>
              </h2>
              <p className={`mt-1 text-xs ${mutedText}`}>
                Setiap 5, 20, 50, dan 100 jam fokus akan membuka Chapter kenangan di jurnalmu.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {STUDY_ARCS.map((arc) => {
                const active = studyArc === arc.id;
                return (
                  <button
                    key={arc.id}
                    type="button"
                    onClick={() => setStudyArc(arc.id)}
                    className={`flex cursor-pointer flex-col items-start gap-0.5 rounded-2xl p-2.5 text-left transition-all ${
                      active
                        ? 'bg-accent-primary/14 ring-2 ring-accent-primary'
                        : subtleClass
                    }`}
                  >
                    <span className="text-xs font-semibold">{arc.label}</span>
                    <span className={`text-[10px] leading-snug ${mutedText}`}>
                      {arc.tagline}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-2">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold">
              <LampDesk className="h-4 w-4 text-accent-primary" aria-hidden="true" />
              <span>Klik "Start Lock In" untuk Mulai Fokus</span>
            </h2>
            <p className={`text-xs leading-relaxed ${mutedText}`}>
              Pilih <strong>Pomodoro</strong>, <strong>Flowtime</strong>, <strong>Feynman</strong>, atau{' '}
              <strong>Active Recall</strong> di bar bawah. Sesi minimal 10 menit memberimu{' '}
              <strong>1 koin / 2 menit</strong> plus bonus tugas & refleksi.
            </p>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-2">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold">
              <Sparkles className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
              <span>Bangun & Naikkan Level Kamarmu</span>
            </h2>
            <p className={`text-xs leading-relaxed ${mutedText}`}>
              Kamu mulai dengan <strong>50 koin</strong> di <strong>Starter Loft (Lv. 1)</strong>.
              Belanja di <strong>Room Shop</strong>, unbox paketmu, dan hias tiap kamar secara terpisah!
            </p>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  step === idx ? 'w-5 bg-accent-primary' : 'w-1.5 bg-current/20'
                }`}
              />
            ))}
          </div>

          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s + 1) as 0 | 1 | 2)}
              className="flex h-8 cursor-pointer items-center gap-1 rounded-full bg-accent-primary px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-92"
            >
              <span>Lanjut</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleComplete}
              className="flex h-8 cursor-pointer items-center gap-1 rounded-full bg-accent-secondary px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-92"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mulai Belajar!</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
