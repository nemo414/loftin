import { useState } from 'react';
import { Award, BarChart3, Clock, Coins, Download, Flame, Lock, Share2, Sparkles, Target, X } from 'lucide-react';
import {
  JOURNEY_CHAPTERS,
  ROOM_LEVEL_NAMES,
  STUDY_ARCS,
  computeRoomLevel,
  getUnlockedChapterIds,
} from '../../lib/progression.ts';
import {
  buildChapterShareCardData,
  buildSummaryShareCardData,
  downloadShareCardPng,
} from '../../lib/shareCard.ts';
import {
  MIN_PROFILE_SESSIONS,
  STUDY_METHOD_LABELS,
  analyzeStudySessions,
  computeDailyStreak,
  computeTodayFocusMinutes,
  exportReflectionsMarkdown,
} from '../../lib/studyAnalytics.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import { useSessionStore } from '../../store/useSessionStore.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { TimeOfDay } from '../../types/loftin.ts';

interface StudyProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  timeOfDay: TimeOfDay;
}

interface PolaroidArtworkProps {
  chapterId: string;
}

function PolaroidArtwork({ chapterId }: PolaroidArtworkProps) {
  switch (chapterId) {
    case 'chapter_1_first_spark':
      return (
        <svg viewBox="0 0 120 72" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="pol1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3B4F78" />
              <stop offset="100%" stopColor="#D99B72" />
            </linearGradient>
          </defs>
          <rect width="120" height="72" fill="url(#pol1)" />
          <circle cx="88" cy="22" r="10" fill="#FFE7B3" opacity="0.92" />
          <rect x="0" y="48" width="120" height="24" fill="#6F5139" />
          <rect x="28" y="34" width="64" height="20" rx="3" fill="#B68A62" />
          <rect x="44" y="25" width="32" height="12" rx="2" fill="#F4EDE0" />
          <circle cx="34" cy="28" r="5" fill="#FFCB7A" opacity="0.9" />
        </svg>
      );
    case 'chapter_2_steady_rhythm':
      return (
        <svg viewBox="0 0 120 72" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="pol2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7A9A7E" />
              <stop offset="100%" stopColor="#E9D8BE" />
            </linearGradient>
          </defs>
          <rect width="120" height="72" fill="url(#pol2)" />
          <rect x="16" y="14" width="36" height="32" rx="2" fill="#FFF7EA" opacity="0.88" />
          <line x1="34" y1="14" x2="34" y2="46" stroke="#B68A62" strokeWidth="2.5" />
          <rect x="64" y="26" width="38" height="30" rx="3" fill="#8C6242" />
          <rect x="68" y="18" width="12" height="12" rx="6" fill="#D96B43" />
          <rect x="0" y="54" width="120" height="18" fill="#5D4634" />
        </svg>
      );
    case 'chapter_3_deep_craft':
      return (
        <svg viewBox="0 0 120 72" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="pol3" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#26314A" />
              <stop offset="100%" stopColor="#5C6B8C" />
            </linearGradient>
          </defs>
          <rect width="120" height="72" fill="url(#pol3)" />
          <circle cx="92" cy="18" r="8" fill="#FFF2BD" />
          <circle cx="96" cy="16" r="7" fill="#323F5C" />
          <rect x="26" y="34" width="68" height="22" rx="3" fill="#1F2430" />
          <rect x="32" y="20" width="56" height="20" rx="2" fill="#7D9EC2" opacity="0.85" />
          <circle cx="60" cy="30" r="6" fill="none" stroke="#FFE7B3" strokeWidth="2" />
          <rect x="0" y="54" width="120" height="18" fill="#3D3129" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 120 72" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="pol4" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#D96B43" />
              <stop offset="55%" stopColor="#E6B68A" />
              <stop offset="100%" stopColor="#7A9A7E" />
            </linearGradient>
          </defs>
          <rect width="120" height="72" fill="url(#pol4)" />
          <circle cx="60" cy="24" r="14" fill="#FFF5DC" opacity="0.88" />
          <polygon points="0,72 36,36 72,72" fill="#5D4A3B" opacity="0.7" />
          <polygon points="44,72 82,32 120,72" fill="#3F5046" opacity="0.8" />
          <rect x="46" y="52" width="28" height="12" rx="2" fill="#FFF1D6" />
        </svg>
      );
  }
}

const DAILY_GOAL_PRESETS = [30, 60, 90, 120, 180] as const;

export function StudyProfileModal({
  isOpen,
  onClose,
  timeOfDay,
}: StudyProfileModalProps) {
  const sessionLogs = useSessionStore((s) => s.sessionLogs);
  const ownedCount = useUserStore((s) => s.ownedItemIds.length);
  const studyArc = useUserStore((s) => s.studyArc) ?? 'exam';
  const dailyGoalMinutes = useUserStore((s) => s.dailyGoalMinutes) ?? 60;
  const setDailyGoalMinutes = useUserStore((s) => s.setDailyGoalMinutes);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);

  if (!isOpen) return null;

  const summary = analyzeStudySessions(sessionLogs);
  const streak = computeDailyStreak(sessionLogs);
  const todayMinutes = computeTodayFocusMinutes(sessionLogs);
  const goalPct = Math.min(100, Math.round((todayMinutes / Math.max(15, dailyGoalMinutes)) * 100));
  const roomLevel = computeRoomLevel(summary.totalMinutes, ownedCount);
  const unlockedChapters = getUnlockedChapterIds(summary.totalMinutes);
  const activeArcMeta = STUDY_ARCS.find((a) => a.id === studyArc) ?? STUDY_ARCS[0];
  const hasReflections = sessionLogs.some((l) => (l.reflectionNote?.trim().length ?? 0) > 0);

  const handleExportReflections = () => {
    const md = exportReflectionsMarkdown(sessionLogs);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'loftin-reflections.md';
    a.click();
    URL.revokeObjectURL(url);
  };
  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark ? 'studio-glass-dark' : 'studio-glass-light';
  const mutedTextClass = isDark ? 'text-white/62' : 'text-[#6A655E]';
  const cardBgClass = isDark ? 'bg-white/[0.08]' : 'bg-white/45';
  const hoverItemClass = isDark ? 'hover:bg-white/14' : 'hover:bg-black/8';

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
      <div className={`animate-loftin-in studio-scroll max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-[26px] p-5 ${glassClass}`}>
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-accent-primary" aria-hidden="true" />
            <h2 className="text-base font-semibold">Study Profile</h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                downloadShareCardPng(
                  buildSummaryShareCardData({
                    totalSessions: summary.totalSessions,
                    totalMinutes: summary.totalMinutes,
                    todayMinutes,
                    dailyGoalMinutes,
                    streakDays: streak,
                    topMethod: summary.topMethod,
                    roomLevel,
                  }),
                  'loftin-study-summary.png',
                )
              }
              className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition-colors ${cardBgClass} ${hoverItemClass}`}
            >
              <Share2 className="h-3 w-3 text-accent-primary" aria-hidden="true" />
              <span>Share Summary</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close study profile"
              className={`cursor-pointer rounded-full p-1 ${mutedTextClass} ${hoverItemClass}`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Daily Focus Goal */}
        <div className={`mb-4 rounded-xl p-3 ${cardBgClass}`}>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Target className="h-3.5 w-3.5 text-accent-secondary" aria-hidden="true" />
              <span>Daily Focus Goal</span>
            </div>
            <span className="font-mono text-[11px] tabular-nums">
              {todayMinutes}m / {dailyGoalMinutes}m ({goalPct}%)
            </span>
          </div>
          <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-accent-secondary transition-all"
              style={{ width: `${goalPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {DAILY_GOAL_PRESETS.map((goal) => (
              <button
                key={goal}
                type="button"
                onClick={() => setDailyGoalMinutes(goal)}
                aria-pressed={dailyGoalMinutes === goal}
                className={`cursor-pointer rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium transition-colors ${
                  dailyGoalMinutes === goal
                    ? 'bg-accent-secondary text-white'
                    : `${mutedTextClass} ${hoverItemClass}`
                }`}
              >
                {goal}m
              </button>
            ))}
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="mb-4 grid grid-cols-4 gap-2">
          <div className={`rounded-xl p-2.5 ${cardBgClass}`}>
            <p className={`text-[10px] ${mutedTextClass}`}>Sessions</p>
            <p className="mt-0.5 font-mono text-base font-semibold tabular-nums">
              {summary.totalSessions}
            </p>
          </div>
          <div className={`rounded-xl p-2.5 ${cardBgClass}`}>
            <div className={`flex items-center gap-1 text-[10px] ${mutedTextClass}`}>
              <Clock className="h-3 w-3" aria-hidden="true" />
              <span>Minutes</span>
            </div>
            <p className="mt-0.5 font-mono text-base font-semibold tabular-nums">
              {summary.totalMinutes}
            </p>
          </div>
          <div className={`rounded-xl p-2.5 ${cardBgClass}`}>
            <div className={`flex items-center gap-1 text-[10px] ${mutedTextClass}`}>
              <Flame className="h-3 w-3 text-accent-primary" aria-hidden="true" />
              <span>Streak</span>
            </div>
            <p className="mt-0.5 font-mono text-base font-semibold tabular-nums">
              {streak}d
            </p>
          </div>
          <div className={`rounded-xl p-2.5 ${cardBgClass}`}>
            <div className={`flex items-center gap-1 text-[10px] ${mutedTextClass}`}>
              <Coins className="h-3 w-3 text-accent-primary" aria-hidden="true" />
              <span>Earned</span>
            </div>
            <p className="mt-0.5 font-mono text-base font-semibold tabular-nums">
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
        <div className="grid grid-cols-1 gap-2 min-[520px]:grid-cols-2">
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

        {/* Study Arc Journey & Room Evolution */}
        <div className="mt-4 border-t border-current/10 pt-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold">
                <Sparkles className="h-3.5 w-3.5 text-accent-primary" aria-hidden="true" />
                <span>{activeArcMeta.label}</span>
              </p>
              <p className={`text-[10px] ${mutedTextClass}`}>
                Room Lv.{roomLevel} · {ROOM_LEVEL_NAMES[roomLevel]}
              </p>
            </div>
            {hasReflections && (
              <button
                type="button"
                onClick={handleExportReflections}
                className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition-colors ${cardBgClass} ${hoverItemClass}`}
              >
                <Download className="h-3 w-3 text-accent-primary" aria-hidden="true" />
                <span>Export .md</span>
              </button>
            )}
          </div>
          {selectedChapterId && (() => {
            const chapter = JOURNEY_CHAPTERS.find((c) => c.id === selectedChapterId);
            if (!chapter) return null;
            const hrs = Math.round(chapter.requiredMinutes / 60);
            return (
              <div className="mb-3 rounded-2xl bg-[#FAF6EE] p-3 text-[#2C2A29] shadow-lg">
                <div className="overflow-hidden rounded-xl border border-black/8">
                  <div className="aspect-[16/9] w-full">
                    <PolaroidArtwork chapterId={chapter.id} />
                  </div>
                </div>
                <div className="mt-2.5 flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold">{chapter.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#5C564F]">{chapter.caption}</p>
                    <p className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent-primary">
                      {activeArcMeta.label} · {hrs}h Milestone
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        downloadShareCardPng(
                          buildChapterShareCardData({
                            chapterTitle: chapter.title,
                            caption: chapter.caption,
                            arcLabel: activeArcMeta.label,
                            requiredHours: hrs,
                            totalMinutes: summary.totalMinutes,
                            roomLevel,
                            streakDays: streak,
                          }),
                          `loftin-chapter-${hrs}h.png`,
                        )
                      }
                      className="flex h-7 cursor-pointer items-center gap-1 rounded-full bg-[#242220] px-2.5 text-[10px] font-semibold text-[#FAF8F4] hover:opacity-90"
                    >
                      <Download className="h-3 w-3" aria-hidden="true" />
                      <span>Download PNG</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedChapterId(null)}
                      aria-label="Close polaroid preview"
                      className="cursor-pointer rounded-full p-1 text-[#6A655E] hover:bg-black/8"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-2 gap-2.5">
            {JOURNEY_CHAPTERS.map((chapter) => {
              const unlocked = unlockedChapters.includes(chapter.id);
              const hrs = Math.round(chapter.requiredMinutes / 60);
              const progressPct = Math.min(
                100,
                Math.round((summary.totalMinutes / chapter.requiredMinutes) * 100),
              );
              const currentHrs = (summary.totalMinutes / 60).toFixed(1);
              return (
                <button
                  key={chapter.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => unlocked && setSelectedChapterId(chapter.id)}
                  className={`flex flex-col rounded-xl p-1.5 pb-2.5 text-left transition-transform ${
                    unlocked
                      ? 'cursor-pointer bg-[#FAF6EE] text-[#2C2A29] shadow-md hover:-translate-y-0.5'
                      : `cursor-default ${cardBgClass} opacity-75`
                  }`}
                >
                  <div className="relative mb-1.5 aspect-[16/10] w-full overflow-hidden rounded-lg">
                    <PolaroidArtwork chapterId={chapter.id} />
                    {!unlocked && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/45 backdrop-blur-[2px]">
                        <Lock className="h-4 w-4 text-white/85" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 px-0.5">
                    <span className="truncate text-[10.5px] font-semibold">{chapter.title}</span>
                    <span className="font-mono text-[9.5px] opacity-70">{hrs}h</span>
                  </div>
                  {unlocked ? (
                    <p className="mt-0.5 line-clamp-2 px-0.5 text-[9.5px] text-[#5C564F]">
                      {chapter.caption}
                    </p>
                  ) : (
                    <div className="mt-1 px-0.5">
                      <div className="h-1 overflow-hidden rounded-full bg-black/15 dark:bg-white/15">
                        <div
                          className="h-full rounded-full bg-accent-primary"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <p className={`mt-0.5 font-mono text-[9px] ${mutedTextClass}`}>
                        {currentHrs}h / {hrs}h
                      </p>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
