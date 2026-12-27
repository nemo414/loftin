import {
  BookOpen,
  Brain,
  CalendarClock,
  Lightbulb,
  Play,
  Plus,
  Shuffle,
  Timer,
  Trash2,
  Waves,
  X,
} from 'lucide-react';
import {
  SQ3R_STEPS_ORDER,
  SQ3R_STEP_LABELS,
  STUDY_METHOD_CATALOG,
  STUDY_METHOD_GROUPS,
} from '../../lib/studyMethods.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import type { SpacedReviewTopic, StudyMethod, TimeOfDay } from '../../types/loftin.ts';
import { SpacedReviewPanel } from './SpacedReviewPanel.tsx';

export type PomodoroPreset = '25/5' | '50/10' | 'custom';

const METHOD_ICONS: Record<StudyMethod, typeof Timer> = {
  pomodoro: Timer,
  flowtime: Waves,
  feynman: Lightbulb,
  active_recall: Brain,
  spaced_repetition: CalendarClock,
  sq3r: BookOpen,
  interleaving: Shuffle,
};

const BLOCK_PRESETS = [15, 20, 25, 30, 45] as const;
const SPACED_PRESETS = [15, 20, 25] as const;

interface StudyMethodSelectorProps {
  timeOfDay: TimeOfDay;
  selectedMethod: StudyMethod;
  onSelectMethod: (method: StudyMethod) => void;
  dueReviewCount: number;
  pomodoroPreset: PomodoroPreset;
  onPomodoroPresetChange: (preset: PomodoroPreset) => void;
  customPomodoroFocusMin: number;
  customPomodoroBreakMin: number;
  onCustomPomodoroFocusChange: (minutes: number) => void;
  onCustomPomodoroBreakChange: (minutes: number) => void;
  interleavingTopics: string[];
  onInterleavingTopicsChange: (topics: string[]) => void;
  interleavingBlockMin: number;
  onInterleavingBlockMinChange: (minutes: number) => void;
  interleavingError: string | null;
  sq3rSurveyMin: 2 | 3;
  onSq3rSurveyMinChange: (minutes: 2 | 3) => void;
  sq3rReadMin: number;
  onSq3rReadMinChange: (minutes: number) => void;
  spacedMinutes: number;
  onSpacedMinutesChange: (minutes: number) => void;
  selectedReviewTopicId: string | null;
  onSelectReviewTopic: (topic: SpacedReviewTopic | null) => void;
  onStart: () => void;
  onClose: () => void;
}

export function StudyMethodSelector({
  timeOfDay,
  selectedMethod,
  onSelectMethod,
  dueReviewCount,
  pomodoroPreset,
  onPomodoroPresetChange,
  customPomodoroFocusMin,
  customPomodoroBreakMin,
  onCustomPomodoroFocusChange,
  onCustomPomodoroBreakChange,
  interleavingTopics,
  onInterleavingTopicsChange,
  interleavingBlockMin,
  onInterleavingBlockMinChange,
  interleavingError,
  sq3rSurveyMin,
  onSq3rSurveyMinChange,
  sq3rReadMin,
  onSq3rReadMinChange,
  spacedMinutes,
  onSpacedMinutesChange,
  selectedReviewTopicId,
  onSelectReviewTopic,
  onStart,
  onClose,
}: StudyMethodSelectorProps) {
  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark ? 'studio-glass-dark' : 'studio-glass-light';
  const mutedTextClass = isDark ? 'text-white/62' : 'text-[#6A655E]';
  const subtleBgClass = isDark ? 'bg-white/[0.06]' : 'bg-black/[0.03]';
  const hoverItemClass = isDark ? 'hover:bg-white/14' : 'hover:bg-black/8';
  const inputClass = isDark
    ? 'border-white/12 bg-black/25 text-[#F3EFE6] placeholder:text-white/40'
    : 'border-black/10 bg-white/75 text-[#2C2A29] placeholder:text-[#7A746C]';

  const handleTopicChange = (idx: number, value: string) => {
    const next = [...interleavingTopics];
    next[idx] = value;
    onInterleavingTopicsChange(next);
  };

  const handleAddTopicSlot = () => {
    if (interleavingTopics.length >= 3) return;
    onInterleavingTopicsChange([...interleavingTopics, '']);
  };

  const handleRemoveTopicSlot = (idx: number) => {
    if (interleavingTopics.length <= 2) return;
    onInterleavingTopicsChange(interleavingTopics.filter((_, i) => i !== idx));
  };

  return (
    <div
      role="dialog"
      aria-label="Study Method Selector"
      className={`animate-loftin-in studio-scroll pointer-events-auto max-h-[72vh] w-[calc(100vw-1.5rem)] max-w-2xl overflow-y-auto rounded-[26px] p-4 ${glassClass}`}
    >
      {/* Header */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Pilih Metode Belajar</h2>
          <p className={`text-[11px] ${mutedTextClass}`}>
            7 metode dikelompokkan berdasarkan tujuan belajar
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pemilih metode"
          className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${mutedTextClass} ${hoverItemClass}`}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Grouped Method Cards */}
      <div className="space-y-3">
        {STUDY_METHOD_GROUPS.map((group) => (
          <div key={group.id} className="space-y-1.5">
            <p className={`text-[10px] font-semibold uppercase tracking-wider ${mutedTextClass}`}>
              {group.label}
            </p>
            <div
              className={`grid gap-2 ${
                group.methods.length === 3
                  ? 'grid-cols-1 min-[520px]:grid-cols-3'
                  : 'grid-cols-1 min-[520px]:grid-cols-2'
              }`}
            >
              {group.methods.map((methodId) => {
                const meta = STUDY_METHOD_CATALOG[methodId];
                const Icon = METHOD_ICONS[methodId];
                const isSelected = selectedMethod === methodId;
                const showDueBadge = methodId === 'spaced_repetition' && dueReviewCount > 0;

                return (
                  <button
                    key={methodId}
                    type="button"
                    onClick={() => onSelectMethod(methodId)}
                    aria-pressed={isSelected}
                    className={`flex cursor-pointer flex-col items-start gap-1.5 rounded-2xl border p-3 text-left transition-all ${
                      isSelected
                        ? isDark
                          ? 'border-white/75 bg-white text-[#181C24] shadow-sm'
                          : 'border-[#242220] bg-[#242220] text-[#FAF8F4] shadow-sm'
                        : isDark
                          ? 'border-white/12 bg-white/[0.07] hover:border-white/25 hover:bg-white/[0.12]'
                          : 'border-black/8 bg-white/55 hover:border-black/20 hover:bg-white/80'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1.5">
                      <span className="flex items-center gap-1.5 text-xs font-semibold">
                        <Icon
                          className="h-3.5 w-3.5 shrink-0 text-accent-primary"
                          aria-hidden="true"
                        />
                        <span>{meta.label}</span>
                      </span>
                      {showDueBadge && (
                        <span className="rounded-full bg-accent-primary px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                          {dueReviewCount} due
                        </span>
                      )}
                    </div>

                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] leading-snug ${
                        isSelected
                          ? isDark
                            ? 'bg-[#181C24]/10 text-[#181C24]/85'
                            : 'bg-white/15 text-[#FAF8F4]/90'
                          : isDark
                            ? 'bg-white/[0.08] text-white/72'
                            : 'bg-black/[0.05] text-[#5C5751]'
                      }`}
                    >
                      {meta.bestFor}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Pre-Session Config Strip */}
      <div className={`mt-3.5 rounded-2xl p-3 ${subtleBgClass}`}>
        {selectedMethod === 'pomodoro' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`text-xs ${mutedTextClass}`}>
                {STUDY_METHOD_CATALOG.pomodoro.description}
              </span>
              <div className="flex items-center gap-1 rounded-full bg-black/10 p-0.5 dark:bg-white/10">
                {(['25/5', '50/10', 'custom'] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onPomodoroPresetChange(preset)}
                    aria-pressed={pomodoroPreset === preset}
                    className={`cursor-pointer rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                      pomodoroPreset === preset
                        ? 'bg-accent-secondary text-white'
                        : mutedTextClass
                    }`}
                  >
                    {preset === 'custom' ? 'Custom' : preset}
                  </button>
                ))}
              </div>
            </div>

            {pomodoroPreset === 'custom' && (
              <div className="flex flex-wrap items-center gap-3 pt-0.5">
                <label className="flex items-center gap-1.5 text-[11px]">
                  <span className={mutedTextClass}>Fokus (mnt)</span>
                  <input
                    type="number"
                    aria-label="Durasi fokus kustom"
                    min={15}
                    max={90}
                    value={customPomodoroFocusMin}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val)) {
                        onCustomPomodoroFocusChange(Math.max(15, Math.min(90, Math.round(val))));
                      }
                    }}
                    className={`h-7 w-16 rounded-full border px-2 text-center font-mono text-[11px] outline-none ${inputClass}`}
                  />
                </label>
                <label className="flex items-center gap-1.5 text-[11px]">
                  <span className={mutedTextClass}>Istirahat (mnt)</span>
                  <input
                    type="number"
                    aria-label="Durasi istirahat kustom"
                    min={3}
                    max={30}
                    value={customPomodoroBreakMin}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val)) {
                        onCustomPomodoroBreakChange(Math.max(3, Math.min(30, Math.round(val))));
                      }
                    }}
                    className={`h-7 w-16 rounded-full border px-2 text-center font-mono text-[11px] outline-none ${inputClass}`}
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {(selectedMethod === 'flowtime' ||
          selectedMethod === 'feynman' ||
          selectedMethod === 'active_recall') && (
          <p className={`text-xs ${mutedTextClass}`}>
            {STUDY_METHOD_CATALOG[selectedMethod].description}
          </p>
        )}

        {selectedMethod === 'interleaving' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold">Input 2-3 Topik Bergantian</span>
              <span className={`text-[10px] ${mutedTextClass}`}>
                Otomatis bergilir tiap blok selesai
              </span>
            </div>

            <div className="space-y-1.5">
              {interleavingTopics.map((topic, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-semibold ${
                      isDark ? 'bg-white/12 text-white/80' : 'bg-black/8 text-[#403D39]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => handleTopicChange(idx, e.target.value)}
                    placeholder={`Topik ${idx + 1} (misal: ${
                      idx === 0 ? 'Kalkulus' : idx === 1 ? 'Algoritma' : 'Bahasa Inggris'
                    })`}
                    maxLength={50}
                    className={`h-8 flex-1 rounded-full border px-3 text-xs outline-none ${inputClass}`}
                  />
                  {interleavingTopics.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveTopicSlot(idx)}
                      aria-label={`Hapus topik ${idx + 1}`}
                      className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${mutedTextClass} ${hoverItemClass}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
              {interleavingTopics.length < 3 && (
                <button
                  type="button"
                  onClick={handleAddTopicSlot}
                  className={`flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${mutedTextClass} ${hoverItemClass}`}
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  <span>Tambah Topik 3</span>
                </button>
              )}
            </div>

            {interleavingError && (
              <p className="text-[11px] font-medium text-danger">{interleavingError}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className={`text-[11px] ${mutedTextClass}`}>Durasi per blok (menit)</span>
              <div className="flex flex-wrap items-center gap-1">
                {BLOCK_PRESETS.map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => onInterleavingBlockMinChange(min)}
                    aria-pressed={interleavingBlockMin === min}
                    className={`cursor-pointer rounded-full px-2 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                      interleavingBlockMin === min
                        ? 'bg-accent-primary text-white'
                        : `${mutedTextClass} ${hoverItemClass}`
                    }`}
                  >
                    {min}m
                  </button>
                ))}
                <input
                  type="number"
                  aria-label="Durasi blok kustom"
                  min={10}
                  max={60}
                  value={interleavingBlockMin}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    if (Number.isFinite(parsed)) {
                      onInterleavingBlockMinChange(Math.max(10, Math.min(60, Math.round(parsed))));
                    }
                  }}
                  className={`h-6 w-14 rounded-full border px-2 text-center font-mono text-[11px] outline-none ${inputClass}`}
                />
              </div>
            </div>
          </div>
        )}

        {selectedMethod === 'sq3r' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-1">
              {SQ3R_STEPS_ORDER.map((step, idx) => (
                <span key={step} className="inline-flex items-center gap-1">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      isDark ? 'bg-white/10 text-white/85' : 'bg-black/[0.06] text-[#3B3834]'
                    }`}
                  >
                    {idx + 1}. {SQ3R_STEP_LABELS[step]}
                  </span>
                  {idx < SQ3R_STEPS_ORDER.length - 1 && (
                    <span className={`text-[10px] ${mutedTextClass}`}>·</span>
                  )}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`text-[11px] ${mutedTextClass}`}>Timer Survey</span>
              <div className="flex items-center gap-1">
                {([2, 3] as const).map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => onSq3rSurveyMinChange(min)}
                    aria-pressed={sq3rSurveyMin === min}
                    className={`cursor-pointer rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                      sq3rSurveyMin === min
                        ? 'bg-accent-secondary text-white'
                        : `${mutedTextClass} ${hoverItemClass}`
                    }`}
                  >
                    {min}m
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`text-[11px] ${mutedTextClass}`}>Timer Read</span>
              <div className="flex flex-wrap items-center gap-1">
                {BLOCK_PRESETS.map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => onSq3rReadMinChange(min)}
                    aria-pressed={sq3rReadMin === min}
                    className={`cursor-pointer rounded-full px-2 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                      sq3rReadMin === min
                        ? 'bg-accent-primary text-white'
                        : `${mutedTextClass} ${hoverItemClass}`
                    }`}
                  >
                    {min}m
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {selectedMethod === 'spaced_repetition' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`text-[11px] ${mutedTextClass}`}>Durasi sesi review</span>
              <div className="flex items-center gap-1">
                {SPACED_PRESETS.map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => onSpacedMinutesChange(min)}
                    aria-pressed={spacedMinutes === min}
                    className={`cursor-pointer rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                      spacedMinutes === min
                        ? 'bg-accent-primary text-white'
                        : `${mutedTextClass} ${hoverItemClass}`
                    }`}
                  >
                    {min}m
                  </button>
                ))}
              </div>
            </div>
            <SpacedReviewPanel
              timeOfDay={timeOfDay}
              compact
              selectedTopicId={selectedReviewTopicId}
              onSelectTopic={onSelectReviewTopic}
            />
          </div>
        )}
      </div>

      {/* Footer CTA */}
      <div className="mt-3.5 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className={`h-9 cursor-pointer rounded-full px-4 text-xs font-medium transition-colors ${mutedTextClass} ${hoverItemClass}`}
        >
          Tutup
        </button>
        <button
          type="button"
          onClick={onStart}
          className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-accent-primary px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90"
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          <span>Mulai Lock In</span>
        </button>
      </div>
    </div>
  );
}
