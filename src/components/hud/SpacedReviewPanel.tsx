import { useState, type FormEvent } from 'react';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  formatReviewDueLabel,
  getDueReviewTopics,
  getMasteredReviewTopics,
  getStageIntervalLabel,
  getUpcomingReviewTopics,
} from '../../lib/spacedRepetition.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import { useSessionStore } from '../../store/useSessionStore.ts';
import type { SpacedReviewTopic, TimeOfDay } from '../../types/loftin.ts';

interface SpacedReviewPanelProps {
  timeOfDay: TimeOfDay;
  compact?: boolean;
  onStartTopicReview?: (topic: SpacedReviewTopic) => void;
  selectedTopicId?: string | null;
  onSelectTopic?: (topic: SpacedReviewTopic | null) => void;
}

export function SpacedReviewPanel({
  timeOfDay,
  compact = false,
  onStartTopicReview,
  selectedTopicId = null,
  onSelectTopic,
}: SpacedReviewPanelProps) {
  const reviewTopics = useSessionStore((s) => s.reviewTopics);
  const addReviewTopic = useSessionStore((s) => s.addReviewTopic);
  const completeReviewTopic = useSessionStore((s) => s.completeReviewTopic);
  const removeReviewTopic = useSessionStore((s) => s.removeReviewTopic);

  const [draft, setDraft] = useState('');

  const isDark = isDarkAtmosphere(timeOfDay);
  const mutedTextClass = isDark ? 'text-white/62' : 'text-[#6A655E]';
  const cardBgClass = isDark ? 'bg-white/[0.07]' : 'bg-black/[0.03]';
  const hoverItemClass = isDark ? 'hover:bg-white/14' : 'hover:bg-black/8';
  const inputClass = isDark
    ? 'border-white/12 bg-black/25 text-[#F3EFE6] placeholder:text-white/40'
    : 'border-black/10 bg-white/75 text-[#2C2A29] placeholder:text-[#7A746C]';

  const now = Date.now();
  const dueTopics = getDueReviewTopics(reviewTopics, now);
  const upcomingTopics = getUpcomingReviewTopics(reviewTopics, now);
  const masteredTopics = getMasteredReviewTopics(reviewTopics);

  const handleAdd = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    const created = addReviewTopic(cleaned);
    setDraft('');
    if (created && onSelectTopic) {
      onSelectTopic(created);
    }
  };

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-3'}>
      {/* Quick-add Topic Form */}
      <form onSubmit={handleAdd} className="flex items-center gap-1.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Tambah topik yang dipelajari..."
          maxLength={80}
          className={`h-8 flex-1 rounded-full border px-3 text-xs outline-none ${inputClass}`}
        />
        <button
          type="submit"
          aria-label="Tambah topik review"
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-accent-primary text-white transition-opacity hover:opacity-90"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>

      {/* Due for Review */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold">
            <CalendarClock className="h-3.5 w-3.5 text-accent-primary" aria-hidden="true" />
            <span>Due for Review</span>
          </div>
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
              dueTopics.length > 0
                ? 'bg-accent-primary/20 text-accent-primary'
                : `${cardBgClass} ${mutedTextClass}`
            }`}
          >
            {dueTopics.length}
          </span>
        </div>

        {dueTopics.length === 0 ? (
          <p className={`rounded-xl px-3 py-2.5 text-[11px] ${cardBgClass} ${mutedTextClass}`}>
            {reviewTopics.length === 0
              ? 'Belum ada topik. Simpan topik setelah sesi atau tambahkan di atas (jadwal otomatis H+1, H+3, H+7, H+14).'
              : 'Tidak ada review jatuh tempo hari ini. Kerja bagus!'}
          </p>
        ) : (
          <div className="space-y-1.5">
            {dueTopics.map((topic) => {
              const isSelected = selectedTopicId === topic.id;
              return (
                <div
                  key={topic.id}
                  onClick={
                    onSelectTopic
                      ? () => onSelectTopic(isSelected ? null : topic)
                      : undefined
                  }
                  className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-xs transition-colors ${
                    onSelectTopic ? 'cursor-pointer' : ''
                  } ${
                    isSelected
                      ? 'border-accent-primary/60 bg-accent-primary/15'
                      : isDark
                        ? 'border-white/10 bg-white/[0.08] hover:bg-white/[0.12]'
                        : 'border-black/8 bg-white/60 hover:bg-white/80'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{topic.title}</p>
                    <div className={`mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] ${mutedTextClass}`}>
                      <span className="rounded-full bg-accent-primary/15 px-1.5 py-0.5 font-medium text-accent-primary">
                        {getStageIntervalLabel(topic.stageIndex)}
                      </span>
                      <span>{formatReviewDueLabel(topic, now)}</span>
                    </div>
                  </div>

                  <div
                    className="flex shrink-0 items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {onStartTopicReview && (
                      <button
                        type="button"
                        onClick={() => onStartTopicReview(topic)}
                        title="Mulai sesi review"
                        aria-label={`Mulai review ${topic.title}`}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-accent-primary text-white transition-opacity hover:opacity-90"
                      >
                        <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => completeReviewTopic(topic.id)}
                      title="Tandai selesai review"
                      aria-label={`Tandai selesai ${topic.title}`}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-accent-secondary/20 text-accent-secondary transition-colors hover:bg-accent-secondary hover:text-white"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeReviewTopic(topic.id)}
                      title="Hapus topik"
                      aria-label={`Hapus ${topic.title}`}
                      className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full opacity-65 transition-opacity hover:opacity-100 ${mutedTextClass} ${hoverItemClass}`}
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Upcoming */}
      {upcomingTopics.length > 0 && (
        <div className="space-y-1.5">
          <div className={`flex items-center justify-between text-[11px] font-medium ${mutedTextClass}`}>
            <span>Terjadwal</span>
            <span className="font-mono text-[10px]">{upcomingTopics.length}</span>
          </div>
          <div className="space-y-1">
            {(compact ? upcomingTopics.slice(0, 3) : upcomingTopics).map((topic) => {
              const isSelected = selectedTopicId === topic.id;
              return (
                <div
                  key={topic.id}
                  onClick={
                    onSelectTopic
                      ? () => onSelectTopic(isSelected ? null : topic)
                      : undefined
                  }
                  className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs transition-colors ${
                    onSelectTopic ? 'cursor-pointer' : ''
                  } ${
                    isSelected
                      ? 'border-accent-primary/50 bg-accent-primary/12'
                      : `border-transparent ${cardBgClass}`
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{topic.title}</p>
                    <div className={`flex items-center gap-1.5 text-[10px] ${mutedTextClass}`}>
                      <span>{getStageIntervalLabel(topic.stageIndex)}</span>
                      <span>·</span>
                      <span>{formatReviewDueLabel(topic, now)}</span>
                    </div>
                  </div>
                  <div
                    className="flex shrink-0 items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {onStartTopicReview && !compact && (
                      <button
                        type="button"
                        onClick={() => onStartTopicReview(topic)}
                        title="Review lebih awal"
                        aria-label={`Review ${topic.title}`}
                        className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-full ${mutedTextClass} ${hoverItemClass}`}
                      >
                        <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeReviewTopic(topic.id)}
                      aria-label={`Hapus ${topic.title}`}
                      className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-full opacity-60 transition-opacity hover:opacity-100 ${mutedTextClass}`}
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
            {compact && upcomingTopics.length > 3 && (
              <p className={`px-1 text-[10px] ${mutedTextClass}`}>
                +{upcomingTopics.length - 3} topik terjadwal lainnya (lihat tab Review)
              </p>
            )}
          </div>
        </div>
      )}

      {/* Mastered */}
      {!compact && masteredTopics.length > 0 && (
        <div className="space-y-1">
          <div className={`flex items-center gap-1.5 text-[11px] font-medium ${mutedTextClass}`}>
            <CheckCircle2 className="h-3.5 w-3.5 text-accent-secondary" aria-hidden="true" />
            <span>Tuntas ({masteredTopics.length})</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {masteredTopics.map((topic) => (
              <span
                key={topic.id}
                className="inline-flex items-center gap-1 rounded-full bg-accent-secondary/15 px-2.5 py-1 text-[10px] font-medium text-accent-secondary"
              >
                <span className="max-w-[140px] truncate">{topic.title}</span>
                <button
                  type="button"
                  onClick={() => removeReviewTopic(topic.id)}
                  aria-label={`Hapus ${topic.title}`}
                  className="cursor-pointer opacity-70 hover:opacity-100"
                >
                  <Trash2 className="h-2.5 w-2.5" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
