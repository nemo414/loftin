import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  NotebookPen,
  Play,
  SkipForward,
  Square,
  X,
} from 'lucide-react';
import { MIN_VALID_SESSION_MINUTES } from '../../lib/coinCalculator.ts';
import { STUDY_METHOD_LABELS } from '../../lib/studyAnalytics.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import { MAX_FLOWTIME_MS, useSessionStore } from '../../store/useSessionStore.ts';
import type { StudyMethod, TimeOfDay } from '../../types/loftin.ts';

type PomodoroPreset = '25/5' | '50/10';

const METHOD_CONFIG: Record<
  StudyMethod,
  { shortLabel: string; description: string }
> = {
  pomodoro: { shortLabel: 'Pomo', description: 'Structured focus & break' },
  flowtime: { shortLabel: 'Flow', description: 'Count-up + 20% break' },
  feynman: { shortLabel: 'Feynman', description: '25m + explain to claim' },
  active_recall: { shortLabel: 'Recall', description: '25m + 5m blurting pad' },
};

const METHODS_ORDER: readonly StudyMethod[] = [
  'pomodoro',
  'flowtime',
  'feynman',
  'active_recall',
];

const BLURT_AUTO_OPEN_REMAINING_MS = 5 * 60_000;

function formatTimeMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function formatElapsedMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

interface TimerWidgetProps {
  timeOfDay: TimeOfDay;
  blurtNote: string;
  onBlurtNoteChange: (note: string) => void;
}

export function TimerWidget({
  timeOfDay,
  blurtNote,
  onBlurtNoteChange,
}: TimerWidgetProps) {
  const active = useSessionStore((s) => s.active);
  const startSession = useSessionStore((s) => s.startSession);
  const finishFocus = useSessionStore((s) => s.finishFocus);
  const abortSession = useSessionStore((s) => s.abortSession);

  const [selectedMethod, setSelectedMethod] = useState<StudyMethod>('pomodoro');
  const [pomodoroPreset, setPomodoroPreset] = useState<PomodoroPreset>('25/5');
  const [now, setNow] = useState(() => Date.now());
  const [confirmAbort, setConfirmAbort] = useState(false);
  const [isBlurtOpen, setIsBlurtOpen] = useState(false);
  const blurtAutoOpenedForRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active || (active.phase !== 'focus' && active.phase !== 'break')) {
      setConfirmAbort(false);
      setIsBlurtOpen(false);
      return;
    }

    const syncNow = () => setNow(Date.now());
    syncNow();

    const intervalId = window.setInterval(syncNow, 250);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncNow();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [active]);

  // Dynamic browser tab title while timer is running; always restores cleanly to "Loftin" when idle.
  useEffect(() => {
    if (!active || (active.phase !== 'focus' && active.phase !== 'break')) {
      document.title = 'Loftin';
      return;
    }

    const elapsedMs = Math.max(0, now - active.startedAt);
    const label =
      active.phase === 'break'
        ? formatTimeMs(Math.max(0, active.breakMs - elapsedMs))
        : active.method === 'flowtime'
          ? formatElapsedMs(elapsedMs)
          : formatTimeMs(Math.max(0, active.focusMs - elapsedMs));

    document.title = `${label} · Loftin`;
    return () => {
      document.title = 'Loftin';
    };
  }, [active, now]);

  // Auto-finish timed focus/break or max Flowtime, and auto-open Blurting Pad in last 5m of Active Recall.
  useEffect(() => {
    if (!active) return;

    const elapsedMs = Math.max(0, now - active.startedAt);

    if (active.phase === 'focus') {
      if (active.method === 'flowtime') {
        if (elapsedMs >= MAX_FLOWTIME_MS) {
          finishFocus();
        }
        return;
      }

      const remainingMs = Math.max(0, active.focusMs - elapsedMs);
      if (remainingMs <= 0) {
        finishFocus();
        return;
      }

      if (
        active.method === 'active_recall' &&
        remainingMs <= BLURT_AUTO_OPEN_REMAINING_MS &&
        blurtAutoOpenedForRef.current !== active.startedAt
      ) {
        blurtAutoOpenedForRef.current = active.startedAt;
        setIsBlurtOpen(true);
      }
    } else if (active.phase === 'break') {
      const remainingMs = Math.max(0, active.breakMs - elapsedMs);
      if (remainingMs <= 0) {
        finishFocus();
      }
    }
  }, [active, finishFocus, now]);

  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark
    ? 'bg-[#1C2029]/82 border border-white/10 text-[#F4EFE6] shadow-[0_8px_28px_rgba(0,0,0,0.3)] backdrop-blur-md'
    : 'bg-[#FAF6F0]/86 border border-[#DDD3C4]/80 text-[#2E2A27] shadow-[0_8px_26px_rgba(68,52,36,0.10)] backdrop-blur-md';
  const mutedTextClass = isDark ? 'text-[#B5B0A8]' : 'text-[#756D65]';
  const hoverItemClass = isDark ? 'hover:bg-white/10' : 'hover:bg-[#E8DFD1]/70';

  // Hide TimerWidget while ReflectionModal is open
  if (active?.phase === 'reflection') {
    return null;
  }

  const handleStart = () => {
    onBlurtNoteChange('');
    blurtAutoOpenedForRef.current = null;
    setConfirmAbort(false);
    setIsBlurtOpen(false);

    if (selectedMethod === 'pomodoro') {
      const focusMin = pomodoroPreset === '25/5' ? 25 : 50;
      const breakMin = pomodoroPreset === '25/5' ? 5 : 10;
      startSession('pomodoro', focusMin * 60_000, breakMin * 60_000);
    } else if (selectedMethod === 'flowtime') {
      startSession('flowtime', 0, 0);
    } else if (selectedMethod === 'feynman') {
      startSession('feynman', 25 * 60_000, 5 * 60_000);
    } else {
      startSession('active_recall', 25 * 60_000, 5 * 60_000);
    }
  };

  // IDLE STATE
  if (!active) {
    const idleMinutes =
      selectedMethod === 'pomodoro'
        ? pomodoroPreset === '25/5'
          ? 25
          : 50
        : selectedMethod === 'flowtime'
          ? 0
          : 25;
    const idleDisplay = selectedMethod === 'flowtime' ? '00:00' : `${idleMinutes}:00`;

    // Idle ring SVG math (with 24 subtle radial ticks inspired by timer-ring ref)
    const radius = 33;
    const circumference = 2 * Math.PI * radius;
    const arcFraction = selectedMethod === 'flowtime' ? 0.25 : idleMinutes / 60;
    const dashOffset = circumference * (1 - arcFraction);
    const dialLabel = selectedMethod === 'flowtime' ? 'FLOW' : 'MINS';
    const dialNumber = selectedMethod === 'flowtime' ? '∞' : String(idleMinutes);

    return (
      <section
        aria-label="Study timer setup"
        className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex justify-center px-3 sm:bottom-5"
      >
        {/* Desktop Idle Dial Card (>= 600px) */}
        <div
          className={`pointer-events-auto hidden items-center gap-4 rounded-3xl px-4 py-3 min-[600px]:flex ${glassClass}`}
        >
          {/* Thick Rounded Ring Dial with Radial Tick Marks */}
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
            <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
              {Array.from({ length: 24 }, (_, idx) => {
                const angle = (idx / 24) * Math.PI * 2;
                const x1 = 40 + Math.cos(angle) * 24.5;
                const y1 = 40 + Math.sin(angle) * 24.5;
                const x2 = 40 + Math.cos(angle) * (idx % 6 === 0 ? 27.5 : 26.2);
                const y2 = 40 + Math.sin(angle) * (idx % 6 === 0 ? 27.5 : 26.2);
                return (
                  <line
                    key={idx}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isDark ? 'rgba(255,255,255,0.22)' : 'rgba(44,42,41,0.18)'}
                    strokeWidth={idx % 6 === 0 ? 1.4 : 0.9}
                    strokeLinecap="round"
                  />
                );
              })}
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                stroke={isDark ? 'rgba(255,255,255,0.10)' : 'rgba(44,42,41,0.08)'}
                strokeWidth="6.5"
              />
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                stroke="#D96B43"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-300"
              />
            </svg>
            <div className="absolute flex flex-col items-center leading-none">
              <span className="font-mono text-base font-bold tabular-nums">
                {dialNumber}
              </span>
              <span className={`mt-0.5 text-[8px] font-semibold tracking-wider ${mutedTextClass}`}>
                {dialLabel}
              </span>
            </div>
          </div>

          {/* Method & Preset Controls */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-1">
              {METHODS_ORDER.map((method) => {
                const isSelected = selectedMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setSelectedMethod(method)}
                    aria-pressed={isSelected}
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                      isSelected
                        ? 'bg-accent-primary text-white'
                        : `${mutedTextClass} ${hoverItemClass}`
                    }`}
                  >
                    {STUDY_METHOD_LABELS[method]}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className={`text-xs ${mutedTextClass}`}>
                {METHOD_CONFIG[selectedMethod].description}
              </span>

              {selectedMethod === 'pomodoro' && (
                <div className="flex items-center gap-1 rounded-full bg-black/5 p-0.5 dark:bg-white/5">
                  {(['25/5', '50/10'] as const).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPomodoroPreset(preset)}
                      aria-pressed={pomodoroPreset === preset}
                      className={`cursor-pointer rounded-full px-2 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                        pomodoroPreset === preset
                          ? 'bg-accent-secondary text-white'
                          : mutedTextClass
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Primary CTA */}
          <button
            type="button"
            onClick={handleStart}
            className="flex h-10 cursor-pointer items-center gap-2 rounded-full bg-accent-primary px-4 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>Start Lock In</span>
          </button>
        </div>

        {/* Split-Screen Compact Bar (< 600px) */}
        <div
          className={`pointer-events-auto flex w-full max-w-md items-center justify-between gap-2 rounded-full px-2.5 py-1.5 min-[600px]:hidden ${glassClass}`}
        >
          <select
            aria-label="Study method"
            value={selectedMethod}
            onChange={(e) => setSelectedMethod(e.target.value as StudyMethod)}
            className={`cursor-pointer rounded-full bg-transparent px-2 py-1 text-xs font-medium outline-none ${
              isDark ? 'text-[#F3EFE6]' : 'text-[#2C2A29]'
            }`}
          >
            {METHODS_ORDER.map((method) => (
              <option key={method} value={method} className="text-[#2C2A29]">
                {STUDY_METHOD_LABELS[method]}
              </option>
            ))}
          </select>

          {selectedMethod === 'pomodoro' && (
            <button
              type="button"
              onClick={() =>
                setPomodoroPreset((p) => (p === '25/5' ? '50/10' : '25/5'))
              }
              className={`cursor-pointer rounded-full px-2 py-0.5 font-mono text-[11px] font-medium ${mutedTextClass} ${hoverItemClass}`}
              title="Toggle Pomodoro preset"
            >
              {pomodoroPreset}
            </button>
          )}

          <span className="font-mono text-sm font-semibold tabular-nums">
            {idleDisplay}
          </span>

          <button
            type="button"
            onClick={handleStart}
            className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-accent-primary px-3 text-xs font-semibold text-white transition-opacity hover:opacity-90"
          >
            <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            <span>Lock In</span>
          </button>
        </div>
      </section>
    );
  }

  // RUNNING STATE (focus or break)
  const isBreak = active.phase === 'break';
  const isFlowtime = active.method === 'flowtime';
  const elapsedMs = Math.max(0, now - active.startedAt);
  const elapsedMinutes = Math.floor(elapsedMs / 60_000);

  const displayTime = isBreak
    ? formatTimeMs(Math.max(0, active.breakMs - elapsedMs))
    : isFlowtime
      ? formatElapsedMs(Math.min(elapsedMs, MAX_FLOWTIME_MS))
      : formatTimeMs(Math.max(0, active.focusMs - elapsedMs));

  const progress = isBreak
    ? active.breakMs > 0
      ? Math.min(1, elapsedMs / active.breakMs)
      : 1
    : isFlowtime
      ? Math.min(1, elapsedMs / (25 * 60_000))
      : active.focusMs > 0
        ? Math.min(1, elapsedMs / active.focusMs)
        : 0;

  const miniRadius = 14;
  const miniCircumference = 2 * Math.PI * miniRadius;
  const miniDashOffset = miniCircumference * (1 - progress);
  const ringColor = isBreak ? '#7A9A7E' : '#D96B43';

  return (
    <section
      aria-label="Active study timer"
      className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex flex-col items-center gap-2 px-3 sm:bottom-5"
    >
      {/* Active Recall Blurting Pad Popover */}
      {!isBreak && active.method === 'active_recall' && isBlurtOpen && (
        <div
          className={`pointer-events-auto w-full max-w-md rounded-2xl p-3.5 ${glassClass}`}
        >
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <NotebookPen className="h-3.5 w-3.5 text-accent-primary" aria-hidden="true" />
              <span>Active Recall — Blurting Pad</span>
            </div>
            <button
              type="button"
              onClick={() => setIsBlurtOpen(false)}
              aria-label="Close blurting pad"
              className={`cursor-pointer rounded-full p-1 ${mutedTextClass} ${hoverItemClass}`}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <textarea
            value={blurtNote}
            onChange={(e) => onBlurtNoteChange(e.target.value)}
            rows={4}
            placeholder="Write everything you remember without looking at your notes..."
            className={`w-full resize-none rounded-xl border p-2.5 text-xs outline-none ${
              isDark
                ? 'border-white/10 bg-black/25 text-[#F3EFE6] placeholder:text-[#8F8D88]'
                : 'border-black/10 bg-white/70 text-[#2C2A29] placeholder:text-[#6E6A66]'
            }`}
          />
          <div className={`mt-1.5 flex items-center justify-between text-[11px] ${mutedTextClass}`}>
            <span>Carried over to reflection automatically</span>
            <span className="font-mono tabular-nums">{blurtNote.trim().length} / 50 chars</span>
          </div>
        </div>
      )}

      {/* Abort Confirmation Strip */}
      {confirmAbort && !isBreak && (
        <div
          className={`pointer-events-auto flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs ${glassClass}`}
        >
          <span className="text-danger font-medium">
            {elapsedMinutes < MIN_VALID_SESSION_MINUTES
              ? 'Under 10 min = 0 coins. End session?'
              : 'End early? Base + task bonus only.'}
          </span>
          <button
            type="button"
            onClick={() => {
              setConfirmAbort(false);
              abortSession();
            }}
            className="cursor-pointer rounded-full bg-danger px-2.5 py-0.5 text-[11px] font-semibold text-white"
          >
            End
          </button>
          <button
            type="button"
            onClick={() => setConfirmAbort(false)}
            className={`cursor-pointer rounded-full px-2 py-0.5 text-[11px] font-medium ${mutedTextClass} ${hoverItemClass}`}
          >
            Keep Going
          </button>
        </div>
      )}

      {/* Compact Running Ring Pill */}
      <div
        className={`pointer-events-auto flex items-center gap-3 rounded-full px-3 py-1.5 ${glassClass}`}
      >
        <svg className="h-9 w-9 shrink-0 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
          <circle
            cx="18"
            cy="18"
            r={miniRadius}
            fill="none"
            stroke={isDark ? 'rgba(255,255,255,0.12)' : 'rgba(44,42,41,0.10)'}
            strokeWidth="3.5"
          />
          <circle
            cx="18"
            cy="18"
            r={miniRadius}
            fill="none"
            stroke={ringColor}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={miniCircumference}
            strokeDashoffset={miniDashOffset}
          />
        </svg>

        <div className="flex items-baseline gap-2">
          <span className="font-mono text-base font-semibold tabular-nums">
            {displayTime}
          </span>
          <span className={`hidden text-xs font-medium min-[600px]:inline ${mutedTextClass}`}>
            {isBreak ? 'Break' : STUDY_METHOD_LABELS[active.method]}
          </span>
        </div>

        {/* Active Recall Blurt toggle */}
        {!isBreak && active.method === 'active_recall' && (
          <button
            type="button"
            onClick={() => setIsBlurtOpen((open) => !open)}
            className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium transition-colors ${
              isBlurtOpen
                ? 'bg-accent-primary text-white'
                : `${mutedTextClass} ${hoverItemClass}`
            }`}
          >
            <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Blurt</span>
          </button>
        )}

        {/* Flowtime Stop/Finish button */}
        {!isBreak && isFlowtime ? (
          <button
            type="button"
            onClick={() => {
              if (elapsedMinutes < MIN_VALID_SESSION_MINUTES) {
                setConfirmAbort(true);
              } else {
                finishFocus();
              }
            }}
            className="flex h-7 cursor-pointer items-center gap-1 rounded-full bg-accent-secondary px-3 text-xs font-semibold text-white transition-opacity hover:opacity-90"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Stop</span>
          </button>
        ) : isBreak ? (
          <button
            type="button"
            onClick={finishFocus}
            className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium transition-colors ${mutedTextClass} ${hoverItemClass}`}
          >
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Skip</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmAbort((c) => !c)}
            aria-label="Abort focus session"
            className="flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium text-danger transition-colors hover:bg-danger/10"
          >
            <Square className="h-3 w-3 fill-current" aria-hidden="true" />
            <span>Stop</span>
          </button>
        )}
      </div>
    </section>
  );
}
