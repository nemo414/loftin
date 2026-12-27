import { useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2, Coins, Share2, Sparkles, Star } from 'lucide-react';
import {
  MIN_REFLECTION_LENGTH,
  calculateSessionCoins,
  isReflectionMethod,
} from '../../lib/coinCalculator.ts';
import { buildSessionShareCardData, downloadShareCardPng } from '../../lib/shareCard.ts';
import { getStageIntervalLabel } from '../../lib/spacedRepetition.ts';
import { STUDY_METHOD_LABELS, computeDailyStreak } from '../../lib/studyAnalytics.ts';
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
  const sessionLogs = useSessionStore((s) => s.sessionLogs);
  const reviewTopics = useSessionStore((s) => s.reviewTopics);
  const submitReflection = useSessionStore((s) => s.submitReflection);
  const addReviewTopic = useSessionStore((s) => s.addReviewTopic);

  const [rating, setRating] = useState<StudySessionLog['focusRating']>(4);
  const [note, setNote] = useState(initialNote);
  const [reviewTopicDraft, setReviewTopicDraft] = useState('');

  useEffect(() => {
    if (active?.phase === 'reflection') {
      const prefill =
        active.method === 'sq3r' && active.sq3r?.reciteSummary
          ? active.sq3r.reciteSummary
          : initialNote;
      setNote(prefill);
      setRating(4);
      setReviewTopicDraft('');
    }
  }, [active?.phase, active?.startedAt, active?.method, active?.sq3r?.reciteSummary, initialNote]);

  if (!active || active.phase !== 'reflection') {
    return null;
  }

  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark ? 'studio-glass-dark' : 'studio-glass-light';
  const mutedTextClass = isDark ? 'text-white/62' : 'text-[#6A655E]';
  const subtleBgClass = isDark ? 'bg-white/[0.06]' : 'bg-black/[0.03]';

  const wasAborted = isActiveSessionAborted(active);
  const durationMinutes = Math.floor(active.focusMs / 60_000);
  const showsNoteInput = isReflectionMethod(active.method);
  const trimmedLength = note.trim().length;
  const requiresFeynmanNote =
    active.method === 'feynman' && !wasAborted && trimmedLength < MIN_REFLECTION_LENGTH;

  const activeReviewTopic =
    active.method === 'spaced_repetition' && active.reviewTopicId
      ? reviewTopics.find((t) => t.id === active.reviewTopicId) ?? null
      : null;

  const preview = calculateSessionCoins({
    method: active.method,
    durationMinutes,
    sessionStartedAt: active.startedAt,
    tasks,
    reflectionNote: note,
    wasAborted,
  });

  const noteLabel =
    active.method === 'feynman'
      ? 'Explain what you learned in plain language'
      : active.method === 'sq3r'
        ? 'SQ3R · Rangkuman Recite'
        : 'Active Recall · Blurting Notes';

  const handleSubmit = () => {
    if (requiresFeynmanNote) return;
    if (!(active.method === 'spaced_repetition' && active.reviewTopicId) && reviewTopicDraft.trim()) {
      addReviewTopic(reviewTopicDraft.trim());
    }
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
      <div className={`animate-loftin-in studio-scroll max-h-[88vh] w-full max-w-md overflow-y-auto rounded-[26px] p-5 ${glassClass}`}>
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

        {/* Feynman / Active Recall / SQ3R Note */}
        {showsNoteInput && (
          <div className="mb-4">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label htmlFor="reflection-note" className="font-medium">
                {noteLabel}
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
                  : active.method === 'sq3r'
                    ? 'Ringkas poin penting yang kamu baca dengan bahasamu sendiri...'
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

        {/* Spaced Repetition Lite Footer */}
        {activeReviewTopic && !wasAborted ? (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-accent-secondary/35 bg-accent-secondary/12 px-3 py-2.5 text-xs">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-secondary" aria-hidden="true" />
            <span>
              <strong>{activeReviewTopic.title}</strong> akan maju ke jadwal{' '}
              <span className="font-semibold text-accent-secondary">
                {getStageIntervalLabel(activeReviewTopic.stageIndex + 1)}
              </span>
              .
            </span>
          </div>
        ) : (
          <div className={`mb-4 space-y-1.5 rounded-xl p-3 ${subtleBgClass}`}>
            <label
              htmlFor="review-topic-input"
              className="flex items-center gap-1.5 text-[11px] font-medium"
            >
              <CalendarClock className="h-3.5 w-3.5 text-accent-primary" aria-hidden="true" />
              <span>Simpan topik ke Spaced Repetition (opsional)</span>
            </label>
            <input
              id="review-topic-input"
              type="text"
              value={reviewTopicDraft}
              onChange={(e) => setReviewTopicDraft(e.target.value)}
              placeholder="Contoh: Teorema Bayes, React Hooks..."
              maxLength={80}
              className={`h-8 w-full rounded-full border px-3 text-xs outline-none ${
                isDark
                  ? 'border-white/12 bg-black/25 text-[#F3EFE6] placeholder:text-white/40'
                  : 'border-black/10 bg-white/80 text-[#2C2A29] placeholder:text-[#7A746C]'
              }`}
            />
            {active.interleaving && active.interleaving.topics.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-0.5">
                {active.interleaving.topics.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setReviewTopicDraft(topic)}
                    className={`cursor-pointer rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors ${
                      isDark
                        ? 'bg-white/10 text-white/80 hover:bg-white/20'
                        : 'bg-black/[0.06] text-[#4B4640] hover:bg-black/12'
                    }`}
                  >
                    + {topic}
                  </button>
                ))}
              </div>
            )}
            <p className={`text-[10px] ${mutedTextClass}`}>
              Otomatis masuk daftar Due for Review (H+1, H+3, H+7, H+14)
            </p>
          </div>
        )}

        {/* Coin Breakdown */}
        <div className={`mb-4 space-y-1 rounded-xl px-3 py-2.5 text-xs ${subtleBgClass}`}>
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

        <div className="flex items-center gap-2">
          {!wasAborted && durationMinutes >= 1 && (
            <button
              type="button"
              onClick={() => {
                const nowMs = Date.now();
                const previewStreak = computeDailyStreak(
                  [
                    {
                      id: 'preview',
                      method: active.method,
                      durationMinutes,
                      completedFullCycle: true,
                      focusRating: rating,
                      coinsEarned: preview.totalCoins,
                      completedAt: nowMs,
                    },
                    ...sessionLogs,
                  ],
                  nowMs,
                );
                downloadShareCardPng(
                  buildSessionShareCardData({
                    method: active.method,
                    durationMinutes,
                    focusRating: rating,
                    coinsEarned: preview.totalCoins,
                    streakDays: previewStreak,
                    completedAt: nowMs,
                  }),
                  `loftin-session-${active.method}.png`,
                );
              }}
              aria-label="Share session card as PNG"
              className={`flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                isDark
                  ? 'border-white/15 bg-white/[0.08] text-white hover:bg-white/[0.16]'
                  : 'border-black/10 bg-white/75 text-[#2C2A29] hover:bg-white'
              }`}
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Share Card</span>
            </button>
          )}
          <button
            type="button"
            disabled={requiresFeynmanNote}
            onClick={handleSubmit}
            className="h-10 flex-1 cursor-pointer rounded-full bg-accent-primary text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Claim +{preview.totalCoins} Coins
          </button>
        </div>
      </div>
    </div>
  );
}
