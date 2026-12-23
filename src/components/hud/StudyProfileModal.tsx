import { Award, BarChart3, Clock, Coins, X } from 'lucide-react';
import {
  MIN_PROFILE_SESSIONS,
  STUDY_METHOD_LABELS,
  analyzeStudySessions,
} from '../../lib/studyAnalytics.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import { useSessionStore } from '../../store/useSessionStore.ts';
import type { TimeOfDay } from '../../types/loftin.ts';

interface StudyProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  timeOfDay: TimeOfDay;
}

export function StudyProfileModal({
  isOpen,
  onClose,
  timeOfDay,
}: StudyProfileModalProps) {
  const sessionLogs = useSessionStore((s) => s.sessionLogs);

  if (!isOpen) return null;

  const summary = analyzeStudySessions(sessionLogs);
  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark
    ? 'bg-[#1E222B]/92 border border-white/10 text-[#F3EFE6] shadow-md backdrop-blur-md'
    : 'bg-white/92 border border-black/5 text-[#2C2A29] shadow-md backdrop-blur-md';
  const mutedTextClass = isDark ? 'text-[#B8B4AE]' : 'text-text-muted';
  const cardBgClass = isDark ? 'bg-white/5' : 'bg-black/[0.03]';
  const hoverItemClass = isDark ? 'hover:bg-white/10' : 'hover:bg-black/5';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Study Profile analytics"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/35 p-4 backdrop-blur-xs"
    >
      <div className={`animate-loftin-in max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl p-5 ${glassClass}`}>
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-accent-primary" aria-hidden="true" />
            <h2 className="text-base font-semibold">Study Profile</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close study profile"
            className={`cursor-pointer rounded-full p-1 ${mutedTextClass} ${hoverItemClass}`}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Summary KPIs */}
        <div className="mb-4 grid grid-cols-3 gap-2">
          <div className={`rounded-xl p-3 ${cardBgClass}`}>
            <p className={`text-[11px] ${mutedTextClass}`}>Sessions</p>
            <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">
              {summary.totalSessions}
            </p>
          </div>
          <div className={`rounded-xl p-3 ${cardBgClass}`}>
            <div className={`flex items-center gap-1 text-[11px] ${mutedTextClass}`}>
              <Clock className="h-3 w-3" aria-hidden="true" />
              <span>Focus Min</span>
            </div>
            <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">
              {summary.totalMinutes}
            </p>
          </div>
          <div className={`rounded-xl p-3 ${cardBgClass}`}>
            <div className={`flex items-center gap-1 text-[11px] ${mutedTextClass}`}>
              <Coins className="h-3 w-3 text-accent-primary" aria-hidden="true" />
              <span>Earned</span>
            </div>
            <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">
              {summary.totalCoins}
            </p>
          </div>
        </div>

        {/* Top Method Banner or Unlock Progress */}
        {summary.isUnlocked && summary.topMethod ? (
          <div className="mb-4 flex items-center gap-3 rounded-xl border border-accent-secondary/35 bg-accent-secondary/15 p-3.5">
            <Award className="h-5 w-5 shrink-0 text-accent-secondary" aria-hidden="true" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-accent-secondary">
                Your Top Method
              </p>
              <p className="text-sm font-semibold">
                {STUDY_METHOD_LABELS[summary.topMethod]}
              </p>
            </div>
          </div>
        ) : (
          <div className={`mb-4 rounded-xl p-3.5 ${cardBgClass}`}>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium">
                {summary.isUnlocked
                  ? 'Log 2+ sessions in a method to rank it'
                  : 'Complete 5 sessions to unlock your top method'}
              </span>
              <span className="font-mono tabular-nums">
                {Math.min(summary.totalSessions, MIN_PROFILE_SESSIONS)}/{MIN_PROFILE_SESSIONS}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-accent-primary transition-all"
                style={{
                  width: `${Math.min(100, (summary.totalSessions / MIN_PROFILE_SESSIONS) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Per-Method Breakdown */}
        <div className="space-y-2">
          {summary.methods.map((item) => {
            const isTop = summary.topMethod === item.method;
            const scorePct = item.score !== null ? Math.round(item.score * 100) : null;
            return (
              <div
                key={item.method}
                className={`rounded-xl p-3 ${
                  isTop
                    ? 'border border-accent-secondary/40 bg-accent-secondary/10'
                    : cardBgClass
                }`}
              >
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-semibold">{item.label}</span>
                  <span className={`font-mono tabular-nums ${mutedTextClass}`}>
                    {item.sessionCount} {item.sessionCount === 1 ? 'session' : 'sessions'}
                  </span>
                </div>

                {item.sessionCount > 0 ? (
                  <>
                    <div className={`mb-1.5 flex items-center justify-between text-[11px] ${mutedTextClass}`}>
                      <span>Avg focus {item.avgFocusRating.toFixed(1)}/5</span>
                      <span>Completion {Math.round(item.completionRate * 100)}%</span>
                      <span className="font-mono font-medium">
                        {scorePct !== null ? `Score ${scorePct}` : 'Need 2+'}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                      <div
                        className={`h-full rounded-full ${
                          isTop ? 'bg-accent-secondary' : 'bg-accent-primary'
                        }`}
                        style={{ width: `${scorePct ?? 0}%` }}
                      />
                    </div>
                  </>
                ) : (
                  <p className={`text-[11px] ${mutedTextClass}`}>No sessions logged yet</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
