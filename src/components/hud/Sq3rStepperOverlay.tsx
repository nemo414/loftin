import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
} from 'lucide-react';
import { MIN_REFLECTION_LENGTH, MIN_VALID_SESSION_MINUTES } from '../../lib/coinCalculator.ts';
import { SQ3R_STEPS_ORDER, SQ3R_STEP_LABELS } from '../../lib/studyMethods.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import type { Sq3rState, Sq3rStep, TimeOfDay } from '../../types/loftin.ts';

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface Sq3rStepperOverlayProps {
  timeOfDay: TimeOfDay;
  state: Sq3rState;
  now: number;
  sessionElapsedMinutes: number;
  onSetStep: (step: Sq3rStep) => void;
  onUpdateQuestions: (questions: string[]) => void;
  onUpdateReciteSummary: (summary: string) => void;
  onToggleReviewedQuestion: (index: number) => void;
  onFinishSession: () => void;
}

export function Sq3rStepperOverlay({
  timeOfDay,
  state,
  now,
  sessionElapsedMinutes,
  onSetStep,
  onUpdateQuestions,
  onUpdateReciteSummary,
  onToggleReviewedQuestion,
  onFinishSession,
}: Sq3rStepperOverlayProps) {
  const [peekQuestions, setPeekQuestions] = useState(false);

  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark ? 'studio-glass-dark' : 'studio-glass-light';
  const mutedTextClass = isDark ? 'text-white/62' : 'text-[#6A655E]';
  const subtleBgClass = isDark ? 'bg-white/[0.06]' : 'bg-black/[0.03]';
  const hoverItemClass = isDark ? 'hover:bg-white/14' : 'hover:bg-black/8';
  const inputClass = isDark
    ? 'border-white/12 bg-black/25 text-[#F3EFE6] placeholder:text-white/40'
    : 'border-black/10 bg-white/75 text-[#2C2A29] placeholder:text-[#7A746C]';

  const currentIdx = SQ3R_STEPS_ORDER.indexOf(state.step);
  const stepElapsed = Math.max(0, now - state.stepStartedAt);
  const surveyRemainingMs = Math.max(0, state.surveyMs - stepElapsed);
  const surveyDone = state.step === 'survey' && surveyRemainingMs <= 0;

  const nonEmptyQuestions = state.questions
    .map((text, idx) => ({ text: text.trim(), idx }))
    .filter((item) => item.text.length > 0);

  const handleQuestionChange = (idx: number, value: string) => {
    const next = [...state.questions];
    next[idx] = value;
    onUpdateQuestions(next);
  };

  const handleAddQuestion = () => {
    if (state.questions.length >= 3) return;
    onUpdateQuestions([...state.questions, '']);
  };

  const handleRemoveQuestion = (idx: number) => {
    if (state.questions.length <= 1) return;
    onUpdateQuestions(state.questions.filter((_, i) => i !== idx));
  };

  const reviewItems =
    nonEmptyQuestions.length > 0
      ? nonEmptyQuestions
      : [{ text: 'Review the key points & connect them to your prior knowledge', idx: 0 }];

  return (
    <div className="pointer-events-none flex w-full max-w-md flex-col items-center gap-1.5">
      {/* Compact 5-step progress strip */}
      <div
        className={`pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1 rounded-full px-2 py-1 ${glassClass}`}
      >
        {SQ3R_STEPS_ORDER.map((step, idx) => {
          const isActive = step === state.step;
          const isDone = idx < currentIdx;
          return (
            <button
              key={step}
              type="button"
              onClick={() => onSetStep(step)}
              aria-current={isActive ? 'step' : undefined}
              className={`flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                isActive
                  ? 'bg-accent-primary text-white'
                  : isDone
                    ? 'bg-accent-secondary/20 text-accent-secondary'
                    : `${mutedTextClass} ${hoverItemClass}`
              }`}
            >
              <span className="font-mono">{idx + 1}</span>
              <span className="hidden min-[440px]:inline">{SQ3R_STEP_LABELS[step]}</span>
            </button>
          );
        })}
      </div>

      {/* Step 1: Survey */}
      {state.step === 'survey' && (
        <div
          className={`pointer-events-auto flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-xs ${glassClass}`}
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 font-semibold">
              <BookOpen className="h-3.5 w-3.5 text-accent-primary" aria-hidden="true" />
              <span>{surveyDone ? 'Survey complete' : 'Survey'}</span>
              <span className="font-mono text-[11px] tabular-nums text-accent-primary">
                {formatCountdown(surveyRemainingMs)}
              </span>
            </div>
            <p className={`mt-0.5 text-[11px] ${mutedTextClass}`}>
              Skim headings, subheadings, figures, and chapter summaries
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSetStep('question')}
            className="flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-accent-primary px-3 text-[11px] font-semibold text-white transition-opacity hover:opacity-90"
          >
            <span>Question</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Step 2: Question */}
      {state.step === 'question' && (
        <div className={`animate-loftin-in pointer-events-auto w-full rounded-2xl p-3.5 ${glassClass}`}>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold">Question · Write 1-3 key questions</span>
            <span className={`font-mono text-[10px] ${mutedTextClass}`}>
              {state.questions.length}/3
            </span>
          </div>
          <div className="space-y-1.5">
            {state.questions.map((q, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={q}
                  onChange={(e) => handleQuestionChange(idx, e.target.value)}
                  placeholder={`Question ${idx + 1}...`}
                  maxLength={120}
                  className={`h-8 flex-1 rounded-xl border px-2.5 text-xs outline-none ${inputClass}`}
                />
                {state.questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveQuestion(idx)}
                    aria-label={`Remove question ${idx + 1}`}
                    className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${mutedTextClass} ${hoverItemClass}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            {state.questions.length < 3 ? (
              <button
                type="button"
                onClick={handleAddQuestion}
                className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-medium ${mutedTextClass} ${hoverItemClass}`}
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>Add</span>
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => onSetStep('read')}
              className="flex h-8 cursor-pointer items-center gap-1 rounded-full bg-accent-primary px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              <span>Start Reading</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Read (minimalist distraction-free chip) */}
      {state.step === 'read' && (
        <div className="pointer-events-auto flex w-full flex-col items-center gap-1.5">
          {peekQuestions && nonEmptyQuestions.length > 0 && (
            <div className={`w-full rounded-2xl p-3 text-xs ${glassClass}`}>
              <p className={`mb-1.5 text-[10px] font-semibold uppercase tracking-wider ${mutedTextClass}`}>
                Questions to answer while reading
              </p>
              <ul className="space-y-1">
                {nonEmptyQuestions.map((item) => (
                  <li key={item.idx} className="flex items-start gap-1.5 text-[11px]">
                    <span className="font-mono text-accent-primary">{item.idx + 1}.</span>
                    <span>{item.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div
            className={`flex items-center gap-2 rounded-full px-3 py-1 text-[11px] ${glassClass}`}
          >
            <span className="font-semibold">Step 3/5 · Read</span>
            {nonEmptyQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => setPeekQuestions((open) => !open)}
                className={`flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${subtleBgClass} ${hoverItemClass}`}
              >
                <span>Questions ({nonEmptyQuestions.length})</span>
                {peekQuestions ? (
                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <ChevronUp className="h-3 w-3" aria-hidden="true" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => onSetStep('recite')}
              className="flex cursor-pointer items-center gap-1 rounded-full bg-accent-primary/20 px-2 py-0.5 text-[10px] font-semibold text-accent-primary transition-colors hover:bg-accent-primary hover:text-white"
            >
              <span>Recite</span>
              <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Recite */}
      {state.step === 'recite' && (
        <div className={`animate-loftin-in pointer-events-auto w-full rounded-2xl p-3.5 ${glassClass}`}>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold">Recite · Summarize in your own words</span>
            <span
              className={`font-mono text-[10px] tabular-nums ${
                state.reciteSummary.trim().length >= MIN_REFLECTION_LENGTH
                  ? 'text-accent-secondary'
                  : mutedTextClass
              }`}
            >
              {state.reciteSummary.trim().length}/{MIN_REFLECTION_LENGTH}
            </span>
          </div>
          <textarea
            value={state.reciteSummary}
            onChange={(e) => onUpdateReciteSummary(e.target.value)}
            rows={4}
            placeholder="Write a summary in your own words without looking at the text..."
            className={`w-full resize-none rounded-xl border p-2.5 text-xs outline-none ${inputClass}`}
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className={`text-[10px] ${mutedTextClass}`}>
              50+ characters = +15 bonus coins on reflection
            </span>
            <button
              type="button"
              onClick={() => onSetStep('review')}
              className="flex h-8 cursor-pointer items-center gap-1 rounded-full bg-accent-primary px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              <span>Review</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Review */}
      {state.step === 'review' && (
        <div className={`animate-loftin-in pointer-events-auto w-full rounded-2xl p-3.5 ${glassClass}`}>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold">Review · Check your answers</span>
            <span className={`font-mono text-[10px] ${mutedTextClass}`}>
              {state.reviewedQuestionIndices.length}/{reviewItems.length}
            </span>
          </div>

          <div className="space-y-1.5">
            {reviewItems.map((item) => {
              const checked = state.reviewedQuestionIndices.includes(item.idx);
              return (
                <button
                  key={item.idx}
                  type="button"
                  onClick={() => onToggleReviewedQuestion(item.idx)}
                  aria-pressed={checked}
                  className={`flex w-full cursor-pointer items-start gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${subtleBgClass} ${hoverItemClass}`}
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                      checked
                        ? 'border-accent-secondary bg-accent-secondary text-white'
                        : isDark
                          ? 'border-white/30'
                          : 'border-black/25'
                    }`}
                  >
                    {checked && <Check className="h-2.5 w-2.5" aria-hidden="true" />}
                  </span>
                  <span className={checked ? `line-through ${mutedTextClass}` : ''}>
                    {item.text}
                  </span>
                </button>
              );
            })}
          </div>

          {state.reciteSummary.trim().length > 0 && (
            <p className={`mt-2 line-clamp-2 rounded-xl px-2.5 py-1.5 text-[11px] ${subtleBgClass} ${mutedTextClass}`}>
              Recite: {state.reciteSummary.trim()}
            </p>
          )}

          <div className="mt-2.5 flex items-center justify-between gap-2">
            {sessionElapsedMinutes < MIN_VALID_SESSION_MINUTES ? (
              <span className={`text-[10px] ${mutedTextClass}`}>
                Min {MIN_VALID_SESSION_MINUTES}m to claim coins ({sessionElapsedMinutes}m)
              </span>
            ) : (
              <span className="text-[10px] text-accent-secondary">Ready to claim coins!</span>
            )}
            <button
              type="button"
              onClick={onFinishSession}
              className="flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-accent-secondary px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Finish & Claim Coins</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
