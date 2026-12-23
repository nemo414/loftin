import { useEffect, useState } from 'react';
import { Coins, Sparkles, Star } from 'lucide-react';
import {
  MIN_REFLECTION_LENGTH,
  calculateSessionCoins,
  isReflectionMethod,
} from '../../lib/coinCalculator.ts';
import { STUDY_METHOD_LABELS } from '../../lib/studyAnalytics.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import {
  isActiveSessionAborted,
  useSessionStore,
} from '../../store/useSessionStore.ts';
import type { StudySessionLog, TimeOfDay } from '../../types/loftin.ts';

const RATINGS: readonly StudySessionLog['focusRating'][] = [1, 2, 3, 4, 5];

interface ReflectionModalProps {
  timeOfDay: TimeOfDay;
  initialNote: string;
  onComplete: () => void;
}

export function ReflectionModal({
  timeOfDay,
  initialNote,
  onComplete,
}: ReflectionModalProps) {
  const active = useSessionStore((s) => s.active);
  const tasks = useSessionStore((s) => s.tasks);
  const submitReflection = useSessionStore((s) => s.submitReflection);

  const [rating, setRating] = useState<StudySessionLog['focusRating']>(4);
  const [note, setNote] = useState(initialNote);

  useEffect(() => {
    if (active?.phase === 'reflection') {
      setNote(initialNote);
      setRating(4);
    }
  }, [active?.phase, active?.startedAt, initialNote]);

  if (!active || active.phase !== 'reflection') {
    return null;
  }

  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark
    ? 'bg-[#1E222B]/92 border border-white/10 text-[#F3EFE6] shadow-md backdrop-blur-md'
    : 'bg-white/92 border border-black/5 text-[#2C2A29] shadow-md backdrop-blur-md';
  const mutedTextClass = isDark ? 'text-[#B8B4AE]' : 'text-text-muted';

  const wasAborted = isActiveSessionAborted(active);
  const durationMinutes = Math.floor(active.focusMs / 60_000);
  const showsNoteInput = isReflectionMethod(active.method);
  const trimmedLength = note.trim().length;
  const requiresFeynmanNote =
    active.method === 'feynman' && !wasAborted && trimmedLength < MIN_REFLECTION_LENGTH;

  const preview = calculateSessionCoins({
    method: active.method,
    durationMinutes,
    sessionStartedAt: active.startedAt,
    tasks,
    reflectionNote: note,
    wasAborted,
  });

  const handleSubmit = () => {
    if (requiresFeynmanNote) return;
    submitReflection(rating, showsNoteInput ? note : undefined);
    onComplete();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Session reflection"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/35 p-4 backdrop-blur-xs"
    >
      <div className={`animate-loftin-in w-full max-w-md rounded-2xl p-5 ${glassClass}`}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-accent-primary" aria-hidden="true" />
              <h2 className="text-base font-semibold">
                {wasAborted ? 'Session Ended Early' : 'Focus Complete'}
              </h2>
            </div>
            <p className={`mt-0.5 text-xs ${mutedTextClass}`}>
              {STUDY_METHOD_LABELS[active.method]} •{' '}
              <span className="font-mono tabular-nums">{durationMinutes} min</span>
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-full bg-accent-primary/15 px-3 py-1 text-xs font-semibold text-accent-primary">
            <Coins className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-mono tabular-nums">+{preview.totalCoins}</span>
          </div>
        </div>

        {/* Feynman / Active Recall Note */}
        {showsNoteInput && (
          <div className="mb-4">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label htmlFor="reflection-note" className="font-medium">
                {active.method === 'feynman'
                  ? 'Explain what you learned in plain language'
                  : 'Active Recall — Blurting Notes'}
              </label>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  trimmedLength >= MIN_REFLECTION_LENGTH
                    ? 'text-accent-secondary'
                    : mutedTextClass
                }`}
              >
                {trimmedLength}/{MIN_REFLECTION_LENGTH}
              </span>
            </div>
            <textarea
              id="reflection-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              placeholder={
                active.method === 'feynman'
                  ? 'Teach the concept simply as if explaining to a beginner (min 50 characters)...'
                  : 'List the key concepts you recalled without checking your notes...'
              }
              className={`w-full resize-none rounded-xl border p-3 text-xs outline-none ${
                isDark
                  ? 'border-white/10 bg-black/25 text-[#F3EFE6] placeholder:text-[#8F8D88]'
                  : 'border-black/10 bg-white/80 text-[#2C2A29] placeholder:text-[#6E6A66]'
              }`}
            />
            {!wasAborted && (
              <p className={`mt-1 text-[11px] ${mutedTextClass}`}>
                {active.method === 'feynman'
                  ? 'At least 50 characters required to claim coins (+15 reflection bonus).'
                  : '50+ characters earns +15 reflection bonus.'}
              </p>
            )}
          </div>
        )}

        {/* Focus Rating (1-5) */}
        <div className="mb-4">
          <p className="mb-2 text-xs font-medium">How focused were you?</p>
          <div className="grid grid-cols-5 gap-2">
            {RATINGS.map((value) => {
              const selected = rating === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  aria-pressed={selected}
                  className={`flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border text-xs font-semibold transition-colors ${
                    selected
                      ? 'border-accent-primary bg-accent-primary text-white'
                      : isDark
                        ? 'border-white/10 bg-white/5 hover:bg-white/10'
                        : 'border-black/10 bg-black/[0.03] hover:bg-black/5'
                  }`}
                >
                  <Star
                    className={`h-3.5 w-3.5 ${selected ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="font-mono">{value}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Coin Breakdown */}
        <div
          className={`mb-4 space-y-1 rounded-xl px-3 py-2.5 text-xs ${
            isDark ? 'bg-white/5' : 'bg-black/[0.03]'
          }`}
        >
          <div className="flex justify-between">
            <span className={mutedTextClass}>Base focus ({durationMinutes}m)</span>
            <span className="font-mono tabular-nums">+{preview.baseCoins}</span>
          </div>
          <div className="flex justify-between">
            <span className={mutedTextClass}>
              Tasks completed ({preview.rewardedTaskIds.length})
            </span>
            <span className="font-mono tabular-nums">+{preview.taskBonus}</span>
          </div>
          {showsNoteInput && (
            <div className="flex justify-between">
              <span className={mutedTextClass}>Reflection bonus</span>
              <span className="font-mono tabular-nums">+{preview.reflectionBonus}</span>
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={requiresFeynmanNote}
          onClick={handleSubmit}
          className="h-10 w-full cursor-pointer rounded-full bg-accent-primary text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
        >
          Claim +{preview.totalCoins} Coins
        </button>
      </div>
    </div>
  );
}
