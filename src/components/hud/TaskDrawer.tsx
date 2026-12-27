import { useState, type FormEvent } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { getDueReviewTopics } from '../../lib/spacedRepetition.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import { selectIsLockingIn, useSessionStore } from '../../store/useSessionStore.ts';
import type { SpacedReviewTopic, TimeOfDay } from '../../types/loftin.ts';
import { SpacedReviewPanel } from './SpacedReviewPanel.tsx';

interface TaskDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  timeOfDay: TimeOfDay;
}

export function TaskDrawer({ isOpen, onClose, timeOfDay }: TaskDrawerProps) {
  const tasks = useSessionStore((s) => s.tasks);
  const reviewTopics = useSessionStore((s) => s.reviewTopics);
  const isLockingIn = useSessionStore(selectIsLockingIn);
  const startSession = useSessionStore((s) => s.startSession);
  const addTask = useSessionStore((s) => s.addTask);
  const toggleTask = useSessionStore((s) => s.toggleTask);
  const removeTask = useSessionStore((s) => s.removeTask);

  const [activeTab, setActiveTab] = useState<'tasks' | 'review'>('tasks');
  const [draft, setDraft] = useState('');

  if (!isOpen) return null;

  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark ? 'studio-glass-dark' : 'studio-glass-light';
  const mutedTextClass = isDark ? 'text-white/62' : 'text-[#6A655E]';
  const hoverItemClass = isDark ? 'hover:bg-white/14' : 'hover:bg-black/8';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    addTask(draft);
    setDraft('');
  };

  const handleStartTopicReview = (topic: SpacedReviewTopic) => {
    if (isLockingIn) return;
    startSession('spaced_repetition', 15 * 60_000, 5 * 60_000, {
      reviewTopicId: topic.id,
      reviewTopicTitle: topic.title,
    });
    onClose();
  };

  const completedCount = tasks.filter((t) => t.isCompleted).length;
  const dueCount = getDueReviewTopics(reviewTopics).length;

  return (
    <aside
      aria-label="Daily tasks and review schedule"
      className={`animate-loftin-in pointer-events-auto fixed inset-x-0 bottom-[52px] z-30 flex max-h-[50vh] w-full flex-col rounded-t-2xl p-4 min-[600px]:inset-x-auto min-[600px]:top-16 min-[600px]:right-4 min-[600px]:bottom-auto min-[600px]:max-h-[calc(100vh-8rem)] min-[600px]:w-80 min-[600px]:rounded-[24px] ${glassClass}`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div
          className={`flex items-center gap-1 rounded-full p-0.5 ${
            isDark ? 'bg-white/[0.08]' : 'bg-black/[0.06]'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveTab('tasks')}
            aria-pressed={activeTab === 'tasks'}
            className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
              activeTab === 'tasks'
                ? isDark
                  ? 'bg-white text-[#181C24]'
                  : 'bg-[#242220] text-[#FAF8F4]'
                : mutedTextClass
            }`}
          >
            Tasks
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('review')}
            aria-pressed={activeTab === 'review'}
            className={`flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
              activeTab === 'review'
                ? isDark
                  ? 'bg-white text-[#181C24]'
                  : 'bg-[#242220] text-[#FAF8F4]'
                : mutedTextClass
            }`}
          >
            <span>Review</span>
            {dueCount > 0 && (
              <span className="rounded-full bg-accent-primary px-1.5 py-0.2 font-mono text-[9px] font-bold text-white">
                {dueCount}
              </span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close tasks drawer"
          className={`cursor-pointer rounded-full p-1 ${mutedTextClass} ${hoverItemClass}`}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {activeTab === 'tasks' ? (
        <>
          <p className={`mb-2.5 text-[11px] ${mutedTextClass}`}>
            {completedCount}/{tasks.length} done • +10 coins each (max 3/session)
          </p>

          <form onSubmit={handleSubmit} className="mb-3 flex items-center gap-1.5">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Add a study task..."
              maxLength={80}
              className={`h-9 flex-1 rounded-full border px-3 text-xs outline-none ${
                isDark
                  ? 'border-white/10 bg-black/25 text-[#F3EFE6] placeholder:text-[#8F8D88]'
                  : 'border-black/10 bg-white/75 text-[#2C2A29] placeholder:text-[#6E6A66]'
              }`}
            />
            <button
              type="submit"
              aria-label="Add task"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-accent-primary text-white transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <div className="studio-scroll flex-1 space-y-1.5 overflow-y-auto pr-0.5">
            {tasks.length === 0 ? (
              <p className={`py-6 text-center text-xs ${mutedTextClass}`}>
                Add tasks before starting Lock In to earn bonus coins when you finish them.
              </p>
            ) : (
              tasks.map((task) => (
                <div
                  key={task.id}
                  className={`group flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors ${
                    isDark ? 'bg-white/5' : 'bg-black/[0.03]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    aria-label={task.isCompleted ? 'Mark task incomplete' : 'Mark task complete'}
                    className={`flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                      task.isCompleted
                        ? 'border-accent-secondary bg-accent-secondary text-white'
                        : isDark
                          ? 'border-white/30'
                          : 'border-black/25'
                    }`}
                  >
                    {task.isCompleted && <Check className="h-2.5 w-2.5" aria-hidden="true" />}
                  </button>

                  <span
                    className={`flex-1 break-words ${
                      task.isCompleted ? `line-through ${mutedTextClass}` : ''
                    }`}
                  >
                    {task.title}
                  </span>

                  {task.rewardedAt !== undefined && (
                    <span className="shrink-0 rounded-full bg-accent-secondary/20 px-1.5 py-0.5 font-mono text-[10px] font-medium text-accent-secondary">
                      +10
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => removeTask(task.id)}
                    aria-label={`Remove task ${task.title}`}
                    className={`cursor-pointer rounded-full p-1 opacity-60 transition-opacity hover:opacity-100 ${mutedTextClass}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))
            )}
          </div>
        </>
      ) : (
        <div className="studio-scroll flex-1 overflow-y-auto pr-0.5">
          <p className={`mb-2.5 text-[11px] ${mutedTextClass}`}>
            Jadwal review otomatis: Hari ke-1, 3, 7, 14
          </p>
          <SpacedReviewPanel
            timeOfDay={timeOfDay}
            onStartTopicReview={isLockingIn ? undefined : handleStartTopicReview}
          />
        </div>
      )}
    </aside>
  );
}
