import { ArrowRight, CheckCircle2, Shuffle } from 'lucide-react';
import { getNextInterleavingIndex } from '../../lib/studyMethods.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import type { InterleavingState, TimeOfDay } from '../../types/loftin.ts';

interface InterleavingOverlayProps {
  timeOfDay: TimeOfDay;
  state: InterleavingState;
  onAdvanceTopic: () => void;
  onEndSession: () => void;
}

export function InterleavingOverlay({
  timeOfDay,
  state,
  onAdvanceTopic,
  onEndSession,
}: InterleavingOverlayProps) {
  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark ? 'studio-glass-dark' : 'studio-glass-light';
  const mutedTextClass = isDark ? 'text-white/62' : 'text-[#6A655E]';
  const hoverItemClass = isDark ? 'hover:bg-white/14' : 'hover:bg-black/8';

  const currentTopic = state.topics[state.currentIndex] ?? 'Topik';
  const nextIndex = getNextInterleavingIndex(state.currentIndex, state.topics.length);
  const nextTopic = state.topics[nextIndex] ?? currentTopic;

  if (state.awaitingSwitch) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`animate-loftin-in pointer-events-auto w-full max-w-md rounded-2xl p-3.5 ${glassClass}`}
      >
        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-accent-primary">
          <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Blok selesai · Pindah ke topik berikutnya</span>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
          <span className={`max-w-[140px] truncate ${mutedTextClass}`}>{currentTopic}</span>
          <ArrowRight className={`h-3.5 w-3.5 shrink-0 ${mutedTextClass}`} aria-hidden="true" />
          <span className="max-w-[180px] truncate font-semibold">{nextTopic}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAdvanceTopic}
            className="flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-accent-primary px-3 text-xs font-semibold text-white transition-opacity hover:opacity-90"
          >
            <span className="truncate">Lanjut ke {nextTopic}</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onEndSession}
            className={`flex h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-xs font-medium ${mutedTextClass} ${hoverItemClass}`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Akhiri Sesi</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`pointer-events-auto flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-full px-3 py-1 text-[11px] ${glassClass}`}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent-primary" aria-hidden="true" />
      <span className="max-w-[140px] truncate font-semibold">{currentTopic}</span>
      <span className={mutedTextClass} aria-hidden="true">
        |
      </span>
      <span className={`max-w-[150px] truncate ${mutedTextClass}`}>
        Berikutnya: <span className={isDark ? 'text-white/90' : 'text-[#2C2A29]'}>{nextTopic}</span>
      </span>
      <span
        className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ${
          isDark ? 'bg-white/10 text-white/75' : 'bg-black/[0.06] text-[#56524C]'
        }`}
      >
        Blok #{state.completedBlocks + 1}
      </span>
    </div>
  );
}
