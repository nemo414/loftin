import { useEffect, useRef, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ChevronUp,
  NotebookPen,
  Play,
  SkipForward,
  Square,
  X,
} from 'lucide-react';
import { MIN_VALID_SESSION_MINUTES } from '../../lib/coinCalculator.ts';
import { playSoftSwitchChime } from '../../lib/soundEffects.ts';
import { getDueReviewTopics } from '../../lib/spacedRepetition.ts';
import { STUDY_METHOD_LABELS } from '../../lib/studyAnalytics.ts';
import {
  STUDY_METHOD_CATALOG,
  STUDY_METHOD_GROUPS,
  getNextInterleavingIndex,
} from '../../lib/studyMethods.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import { subscribeCoworkingFocus } from '../../services/coworkingPresence.ts';
import { sendStudyNotification } from '../../services/notifications.ts';
import { MAX_FLOWTIME_MS, useSessionStore } from '../../store/useSessionStore.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { SpacedReviewTopic, StudyMethod, TimeOfDay } from '../../types/loftin.ts';
import { BreakRitualBar } from './BreakRitualBar.tsx';
import { InterleavingOverlay } from './InterleavingOverlay.tsx';
import { Sq3rStepperOverlay } from './Sq3rStepperOverlay.tsx';
import { StudyMethodSelector, type PomodoroPreset } from './StudyMethodSelector.tsx';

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
  onNotify?: (message: string) => void;
  onOpenMethodSelector?: () => void;
  isCoffeeSteaming?: boolean;
  onBrewCoffee?: () => void;
}

export function TimerWidget({
  timeOfDay,
  blurtNote,
  onBlurtNoteChange,
  onNotify,
  onOpenMethodSelector,
  isCoffeeSteaming = false,
  onBrewCoffee,
}: TimerWidgetProps) {
  const active = useSessionStore((s) => s.active);
  const reviewTopics = useSessionStore((s) => s.reviewTopics);
  const notificationsEnabled = useUserStore((s) => s.notificationsEnabled);
  const startSession = useSessionStore((s) => s.startSession);
  const finishFocus = useSessionStore((s) => s.finishFocus);
  const abortSession = useSessionStore((s) => s.abortSession);
  const markInterleavingBlockReady = useSessionStore((s) => s.markInterleavingBlockReady);
  const advanceInterleavingTopic = useSessionStore((s) => s.advanceInterleavingTopic);
  const setSq3rStep = useSessionStore((s) => s.setSq3rStep);
  const updateSq3rQuestions = useSessionStore((s) => s.updateSq3rQuestions);
  const updateSq3rReciteSummary = useSessionStore((s) => s.updateSq3rReciteSummary);
  const toggleSq3rReviewedQuestion = useSessionStore((s) => s.toggleSq3rReviewedQuestion);

  const [selectedMethod, setSelectedMethod] = useState<StudyMethod>('pomodoro');
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [pomodoroPreset, setPomodoroPreset] = useState<PomodoroPreset>('25/5');
  const [customPomodoroFocusMin, setCustomPomodoroFocusMin] = useState(35);
  const [customPomodoroBreakMin, setCustomPomodoroBreakMin] = useState(7);
  const [focusingPeers, setFocusingPeers] = useState(0);
  const [interleavingTopics, setInterleavingTopics] = useState<string[]>(['', '']);
  const [interleavingBlockMin, setInterleavingBlockMin] = useState(25);
  const [interleavingError, setInterleavingError] = useState<string | null>(null);
  const [sq3rSurveyMin, setSq3rSurveyMin] = useState<2 | 3>(3);
  const [sq3rReadMin, setSq3rReadMin] = useState(25);
  const [spacedMinutes, setSpacedMinutes] = useState(15);
  const [selectedReviewTopic, setSelectedReviewTopic] = useState<SpacedReviewTopic | null>(null);

  const [now, setNow] = useState(() => Date.now());
  const [confirmAbort, setConfirmAbort] = useState(false);
  const [isBlurtOpen, setIsBlurtOpen] = useState(false);

  const blurtAutoOpenedForRef = useRef<number | null>(null);
  const interleavingNotifiedBlockRef = useRef<number | null>(null);
  const sq3rNotifiedStepRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active || (active.phase !== 'focus' && active.phase !== 'break')) {
      setConfirmAbort(false);
      setIsBlurtOpen(false);
      return;
    }

    setIsSelectorOpen(false);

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
    let label = '00:00';
    if (active.phase === 'break') {
      label = formatTimeMs(Math.max(0, active.breakMs - elapsedMs));
    } else if (active.method === 'flowtime') {
      label = formatElapsedMs(elapsedMs);
    } else if (active.method === 'interleaving' && active.interleaving) {
      const blockElapsed = Math.max(0, now - active.interleaving.blockStartedAt);
      label = active.interleaving.awaitingSwitch
        ? '00:00'
        : formatTimeMs(Math.max(0, active.interleaving.blockMs - blockElapsed));
    } else if (active.method === 'sq3r' && active.sq3r) {
      const stepElapsed = Math.max(0, now - active.sq3r.stepStartedAt);
      if (active.sq3r.step === 'survey') {
        label = formatTimeMs(Math.max(0, active.sq3r.surveyMs - stepElapsed));
      } else if (active.sq3r.step === 'read') {
        label = formatTimeMs(Math.max(0, active.sq3r.readMs - stepElapsed));
      } else {
        label = formatElapsedMs(elapsedMs);
      }
    } else {
      label = formatTimeMs(Math.max(0, active.focusMs - elapsedMs));
    }

    document.title = `${label} · Loftin`;
    return () => {
      document.title = 'Loftin';
    };
  }, [active, now]);

  // Quiet co-working presence: zero-chat anonymous focusing counter while active focus runs.
  useEffect(() => {
    const isFocusing = active?.phase === 'focus';
    return subscribeCoworkingFocus(isFocusing, setFocusingPeers);
  }, [active?.phase]);

  useEffect(() => {
    if (isSelectorOpen) {
      onOpenMethodSelector?.();
    }
  }, [isSelectorOpen, onOpenMethodSelector]);

  // Background-accurate Date.now() timer transitions for all 7 study methods.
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

      if (active.method === 'interleaving' && active.interleaving) {
        const inter = active.interleaving;
        const blockElapsed = Math.max(0, now - inter.blockStartedAt);
        if (
          !inter.awaitingSwitch &&
          blockElapsed >= inter.blockMs &&
          interleavingNotifiedBlockRef.current !== inter.blockStartedAt
        ) {
          interleavingNotifiedBlockRef.current = inter.blockStartedAt;
          const nextIdx = getNextInterleavingIndex(inter.currentIndex, inter.topics.length);
          const nextTopic = inter.topics[nextIdx] ?? 'topik berikutnya';
          markInterleavingBlockReady();
          playSoftSwitchChime();
          const msg = `Blok selesai! Waktunya beralih ke ${nextTopic}`;
          onNotify?.(msg);
          sendStudyNotification('Loftin · Interleaving', msg, notificationsEnabled);
        }
        return;
      }

      if (active.method === 'sq3r' && active.sq3r) {
        const sq3r = active.sq3r;
        const stepElapsed = Math.max(0, now - sq3r.stepStartedAt);
        if (
          sq3r.step === 'survey' &&
          stepElapsed >= sq3r.surveyMs &&
          sq3rNotifiedStepRef.current !== sq3r.stepStartedAt
        ) {
          sq3rNotifiedStepRef.current = sq3r.stepStartedAt;
          playSoftSwitchChime();
          const msg = 'Survey selesai, lanjut ke tahap Question';
          onNotify?.(msg);
          sendStudyNotification('Loftin · SQ3R', msg, notificationsEnabled);
        } else if (
          sq3r.step === 'read' &&
          stepElapsed >= sq3r.readMs &&
          sq3rNotifiedStepRef.current !== sq3r.stepStartedAt
        ) {
          sq3rNotifiedStepRef.current = sq3r.stepStartedAt;
          playSoftSwitchChime();
          setSq3rStep('recite');
          const msg = 'Waktu membaca selesai, saatnya Recite!';
          onNotify?.(msg);
          sendStudyNotification('Loftin · SQ3R', msg, notificationsEnabled);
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
  }, [active, finishFocus, markInterleavingBlockReady, notificationsEnabled, now, onNotify, setSq3rStep]);

  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark ? 'studio-glass-dark' : 'studio-glass-light';
  const mutedTextClass = isDark ? 'text-white/62' : 'text-[#6A655E]';
  const hoverItemClass = isDark ? 'hover:bg-white/14' : 'hover:bg-black/8';
  const dueReviewCount = getDueReviewTopics(reviewTopics, now).length;

  // Hide TimerWidget while ReflectionModal is open
  if (active?.phase === 'reflection') {
    return null;
  }

  const handleSelectMethod = (method: StudyMethod) => {
    setSelectedMethod(method);
    setInterleavingError(null);
  };

  const handleStart = () => {
    setInterleavingError(null);
    onBlurtNoteChange('');
    blurtAutoOpenedForRef.current = null;
    interleavingNotifiedBlockRef.current = null;
    sq3rNotifiedStepRef.current = null;
    setConfirmAbort(false);
    setIsBlurtOpen(false);

    if (selectedMethod === 'pomodoro') {
      const focusMin =
        pomodoroPreset === '25/5'
          ? 25
          : pomodoroPreset === '50/10'
            ? 50
            : Math.max(15, Math.min(90, Math.round(customPomodoroFocusMin || 35)));
      const breakMin =
        pomodoroPreset === '25/5'
          ? 5
          : pomodoroPreset === '50/10'
            ? 10
            : Math.max(3, Math.min(30, Math.round(customPomodoroBreakMin || 7)));
      startSession('pomodoro', focusMin * 60_000, breakMin * 60_000);
    } else if (selectedMethod === 'flowtime') {
      startSession('flowtime', 0, 0);
    } else if (selectedMethod === 'feynman') {
      startSession('feynman', 25 * 60_000, 5 * 60_000);
    } else if (selectedMethod === 'active_recall') {
      startSession('active_recall', 25 * 60_000, 5 * 60_000);
    } else if (selectedMethod === 'interleaving') {
      const validTopics = interleavingTopics.map((t) => t.trim()).filter((t) => t.length > 0);
      if (validTopics.length < 2) {
        setIsSelectorOpen(true);
        setInterleavingError('Masukkan minimal 2 topik berbeda untuk mode Interleaving.');
        return;
      }
      const clampedMin = Math.max(10, Math.min(60, Math.round(interleavingBlockMin || 25)));
      startSession('interleaving', clampedMin * validTopics.length * 60_000, 5 * 60_000, {
        interleaving: {
          topics: validTopics.slice(0, 3),
          blockMs: clampedMin * 60_000,
        },
      });
    } else if (selectedMethod === 'sq3r') {
      startSession('sq3r', (sq3rSurveyMin + sq3rReadMin) * 60_000, 5 * 60_000, {
        sq3r: {
          surveyMs: sq3rSurveyMin * 60_000,
          readMs: sq3rReadMin * 60_000,
        },
      });
    } else {
      startSession('spaced_repetition', spacedMinutes * 60_000, 5 * 60_000, {
        reviewTopicId: selectedReviewTopic?.id,
        reviewTopicTitle: selectedReviewTopic?.title,
      });
    }

    setIsSelectorOpen(false);
  };

  // IDLE STATE
  if (!active) {
    const activeMeta = STUDY_METHOD_CATALOG[selectedMethod];
    const activeGroup = STUDY_METHOD_GROUPS.find((g) => g.id === activeMeta.groupId);
    const idleMinutes =
      selectedMethod === 'pomodoro'
        ? pomodoroPreset === '25/5'
          ? 25
          : pomodoroPreset === '50/10'
            ? 50
            : customPomodoroFocusMin
        : selectedMethod === 'flowtime'
          ? 0
          : selectedMethod === 'interleaving'
            ? interleavingBlockMin
            : selectedMethod === 'sq3r'
              ? sq3rReadMin
              : selectedMethod === 'spaced_repetition'
                ? spacedMinutes
                : 25;
    const idleDisplay = selectedMethod === 'flowtime' ? '00:00' : `${idleMinutes}:00`;

    const radius = 33;
    const circumference = 2 * Math.PI * radius;
    const arcFraction = selectedMethod === 'flowtime' ? 0.25 : Math.min(1, idleMinutes / 60);
    const dashOffset = circumference * (1 - arcFraction);
    const dialLabel =
      selectedMethod === 'flowtime'
        ? 'FLOW'
        : selectedMethod === 'interleaving'
          ? 'BLOK'
          : selectedMethod === 'sq3r'
            ? 'READ'
            : 'MINS';
    const dialNumber = selectedMethod === 'flowtime' ? '∞' : String(idleMinutes);

    return (
      <section
        aria-label="Study timer setup"
        className={`pointer-events-none fixed inset-x-0 bottom-[60px] flex flex-col items-center gap-2.5 px-3 min-[600px]:bottom-5 ${
          isSelectorOpen ? 'z-40' : 'z-20'
        }`}
      >
        {isSelectorOpen && (
          <StudyMethodSelector
            timeOfDay={timeOfDay}
            selectedMethod={selectedMethod}
            onSelectMethod={handleSelectMethod}
            dueReviewCount={dueReviewCount}
            pomodoroPreset={pomodoroPreset}
            onPomodoroPresetChange={setPomodoroPreset}
            customPomodoroFocusMin={customPomodoroFocusMin}
            customPomodoroBreakMin={customPomodoroBreakMin}
            onCustomPomodoroFocusChange={setCustomPomodoroFocusMin}
            onCustomPomodoroBreakChange={setCustomPomodoroBreakMin}
            interleavingTopics={interleavingTopics}
            onInterleavingTopicsChange={(topics) => {
              setInterleavingTopics(topics);
              if (interleavingError) setInterleavingError(null);
            }}
            interleavingBlockMin={interleavingBlockMin}
            onInterleavingBlockMinChange={setInterleavingBlockMin}
            interleavingError={interleavingError}
            sq3rSurveyMin={sq3rSurveyMin}
            onSq3rSurveyMinChange={setSq3rSurveyMin}
            sq3rReadMin={sq3rReadMin}
            onSq3rReadMinChange={setSq3rReadMin}
            spacedMinutes={spacedMinutes}
            onSpacedMinutesChange={setSpacedMinutes}
            selectedReviewTopicId={selectedReviewTopic?.id ?? null}
            onSelectReviewTopic={setSelectedReviewTopic}
            onStart={handleStart}
            onClose={() => setIsSelectorOpen(false)}
          />
        )}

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
              <span className="font-mono text-base font-bold tabular-nums">{dialNumber}</span>
              <span className={`mt-0.5 text-[8px] font-semibold tracking-wider ${mutedTextClass}`}>
                {dialLabel}
              </span>
            </div>
          </div>

          {/* Active Method Trigger + Quick Info */}
          <div className="flex min-w-[230px] max-w-[300px] flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsSelectorOpen((open) => !open)}
                aria-expanded={isSelectorOpen}
                className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  isSelectorOpen
                    ? isDark
                      ? 'border-white/60 bg-white text-[#181C24]'
                      : 'border-[#242220] bg-[#242220] text-[#FAF8F4]'
                    : isDark
                      ? 'border-white/18 bg-white/[0.1] hover:bg-white/[0.18]'
                      : 'border-black/10 bg-white/70 hover:bg-white/95'
                }`}
              >
                <span>{activeMeta.label}</span>
                {dueReviewCount > 0 && (
                  <span className="rounded-full bg-accent-primary px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                    {dueReviewCount}
                  </span>
                )}
                <ChevronUp
                  className={`h-3.5 w-3.5 transition-transform ${
                    isSelectorOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {activeGroup && (
                <span className={`truncate text-[10px] font-medium uppercase tracking-wider ${mutedTextClass}`}>
                  {activeGroup.label}
                </span>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className={`truncate text-[11px] ${mutedTextClass}`}>
                {selectedMethod === 'spaced_repetition' && selectedReviewTopic
                  ? `Topik: ${selectedReviewTopic.title}`
                  : selectedMethod === 'interleaving'
                    ? `${interleavingTopics.filter((t) => t.trim()).length} topik siap`
                    : activeMeta.bestFor}
              </span>

              {selectedMethod === 'pomodoro' && (
                <div className="flex shrink-0 items-center gap-0.5 rounded-full bg-black/5 p-0.5 dark:bg-white/5">
                  {(['25/5', '50/10', 'custom'] as const).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPomodoroPreset(preset)}
                      aria-pressed={pomodoroPreset === preset}
                      className={`cursor-pointer rounded-full px-2 py-0.5 font-mono text-[10px] font-medium transition-colors ${
                        pomodoroPreset === preset
                          ? 'bg-accent-secondary text-white'
                          : mutedTextClass
                      }`}
                    >
                      {preset === 'custom'
                        ? `${customPomodoroFocusMin}/${customPomodoroBreakMin}`
                        : preset}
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
            className="flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-accent-primary px-4 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>Start Lock In</span>
          </button>
        </div>

        {/* Split-Screen Compact Bar (< 600px) */}
        <div
          className={`pointer-events-auto flex w-full max-w-md items-center justify-between gap-2 rounded-full px-2.5 py-1.5 min-[600px]:hidden ${glassClass}`}
        >
          <button
            type="button"
            onClick={() => setIsSelectorOpen((open) => !open)}
            aria-expanded={isSelectorOpen}
            className={`flex min-w-0 cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ${hoverItemClass}`}
          >
            <span className="max-w-[115px] truncate">{activeMeta.shortLabel}</span>
            {dueReviewCount > 0 && (
              <span className="rounded-full bg-accent-primary px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                {dueReviewCount}
              </span>
            )}
            <ChevronUp
              className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                isSelectorOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {selectedMethod === 'pomodoro' && (
            <button
              type="button"
              onClick={() =>
                setPomodoroPreset((p) =>
                  p === '25/5' ? '50/10' : p === '50/10' ? 'custom' : '25/5',
                )
              }
              className={`cursor-pointer rounded-full px-2 py-0.5 font-mono text-[11px] font-medium ${mutedTextClass} ${hoverItemClass}`}
              title="Toggle Pomodoro preset"
            >
              {pomodoroPreset === 'custom'
                ? `${customPomodoroFocusMin}/${customPomodoroBreakMin}`
                : pomodoroPreset}
            </button>
          )}

          <span className="font-mono text-sm font-semibold tabular-nums">{idleDisplay}</span>

          <button
            type="button"
            onClick={handleStart}
            className="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-accent-primary px-3 text-xs font-semibold text-white transition-opacity hover:opacity-90"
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
  const isInterleaving = active.method === 'interleaving' && Boolean(active.interleaving);
  const isSq3r = active.method === 'sq3r' && Boolean(active.sq3r);

  const elapsedMs = Math.max(0, now - active.startedAt);
  const elapsedMinutes = Math.floor(elapsedMs / 60_000);

  let displayTime = '00:00';
  let progress = 0;

  if (isBreak) {
    displayTime = formatTimeMs(Math.max(0, active.breakMs - elapsedMs));
    progress = active.breakMs > 0 ? Math.min(1, elapsedMs / active.breakMs) : 1;
  } else if (isFlowtime) {
    displayTime = formatElapsedMs(Math.min(elapsedMs, MAX_FLOWTIME_MS));
    progress = Math.min(1, elapsedMs / (25 * 60_000));
  } else if (isInterleaving && active.interleaving) {
    const blockElapsed = Math.max(0, now - active.interleaving.blockStartedAt);
    displayTime = active.interleaving.awaitingSwitch
      ? '00:00'
      : formatTimeMs(Math.max(0, active.interleaving.blockMs - blockElapsed));
    progress = Math.min(1, blockElapsed / Math.max(1, active.interleaving.blockMs));
  } else if (isSq3r && active.sq3r) {
    const stepElapsed = Math.max(0, now - active.sq3r.stepStartedAt);
    if (active.sq3r.step === 'survey') {
      displayTime = formatTimeMs(Math.max(0, active.sq3r.surveyMs - stepElapsed));
      progress = Math.min(1, stepElapsed / Math.max(1, active.sq3r.surveyMs));
    } else if (active.sq3r.step === 'read') {
      displayTime = formatTimeMs(Math.max(0, active.sq3r.readMs - stepElapsed));
      progress = Math.min(1, stepElapsed / Math.max(1, active.sq3r.readMs));
    } else {
      displayTime = formatElapsedMs(elapsedMs);
      progress = Math.min(1, elapsedMs / Math.max(1, active.focusMs));
    }
  } else {
    displayTime = formatTimeMs(Math.max(0, active.focusMs - elapsedMs));
    progress = active.focusMs > 0 ? Math.min(1, elapsedMs / active.focusMs) : 0;
  }

  const miniRadius = 14;
  const miniCircumference = 2 * Math.PI * miniRadius;
  const miniDashOffset = miniCircumference * (1 - progress);
  const ringColor = isBreak ? '#7A9A7E' : '#D96B43';

  const handleFinishOrAbort = () => {
    if (elapsedMinutes < MIN_VALID_SESSION_MINUTES) {
      setConfirmAbort(true);
    } else {
      finishFocus();
    }
  };

  return (
    <section
      aria-label="Active study timer"
      className="pointer-events-none fixed inset-x-0 bottom-[60px] z-20 flex flex-col items-center gap-2 px-3 min-[600px]:bottom-5"
    >
      {/* Quiet Co-Working Presence Counter (shown only when peers are focusing) */}
      {!isBreak && focusingPeers > 1 && (
        <div
          className={`pointer-events-auto flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium ${glassClass}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-accent-secondary" aria-hidden="true" />
          <span className="font-mono tabular-nums">{focusingPeers} focusing now</span>
        </div>
      )}

      {/* Optional Break-Time Rituals (strictly hidden during focus) */}
      {isBreak && onBrewCoffee && (
        <BreakRitualBar
          timeOfDay={timeOfDay}
          isCoffeeSteaming={isCoffeeSteaming}
          onBrewCoffee={onBrewCoffee}
          onNotify={onNotify}
        />
      )}

      {/* Interleaving Active Topic / Soft Switch Notification */}
      {!isBreak && isInterleaving && active.interleaving && (
        <InterleavingOverlay
          timeOfDay={timeOfDay}
          state={active.interleaving}
          onAdvanceTopic={advanceInterleavingTopic}
          onEndSession={handleFinishOrAbort}
        />
      )}

      {/* SQ3R 5-Step Guided Flow */}
      {!isBreak && isSq3r && active.sq3r && (
        <Sq3rStepperOverlay
          timeOfDay={timeOfDay}
          state={active.sq3r}
          now={now}
          sessionElapsedMinutes={elapsedMinutes}
          onSetStep={setSq3rStep}
          onUpdateQuestions={updateSq3rQuestions}
          onUpdateReciteSummary={updateSq3rReciteSummary}
          onToggleReviewedQuestion={toggleSq3rReviewedQuestion}
          onFinishSession={handleFinishOrAbort}
        />
      )}

      {/* Spaced Repetition Active Topic Chip */}
      {!isBreak && active.method === 'spaced_repetition' && active.reviewTopicTitle && (
        <div
          className={`pointer-events-auto flex max-w-[calc(100vw-1.5rem)] items-center gap-1.5 rounded-full px-3 py-1 text-[11px] ${glassClass}`}
        >
          <CalendarClock className="h-3.5 w-3.5 shrink-0 text-accent-primary" aria-hidden="true" />
          <span className="truncate font-medium">Reviewing: {active.reviewTopicTitle}</span>
        </div>
      )}

      {/* Active Recall Blurting Pad Popover */}
      {!isBreak && active.method === 'active_recall' && isBlurtOpen && (
        <div className={`pointer-events-auto w-full max-w-md rounded-2xl p-3.5 ${glassClass}`}>
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <NotebookPen className="h-3.5 w-3.5 text-accent-primary" aria-hidden="true" />
              <span>Active Recall · Blurting Pad</span>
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
          <span className="font-medium text-danger">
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
          <span className="font-mono text-base font-semibold tabular-nums">{displayTime}</span>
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

        {/* Flowtime / Interleaving Stop/Finish button */}
        {!isBreak && (isFlowtime || (isInterleaving && elapsedMinutes >= MIN_VALID_SESSION_MINUTES)) ? (
          <button
            type="button"
            onClick={handleFinishOrAbort}
            className="flex h-7 cursor-pointer items-center gap-1 rounded-full bg-accent-secondary px-3 text-xs font-semibold text-white transition-opacity hover:opacity-90"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isInterleaving ? 'Finish' : 'Stop'}</span>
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
