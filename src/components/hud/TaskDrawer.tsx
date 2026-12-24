import { useState, type FormEvent } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import { useSessionStore } from '../../store/useSessionStore.ts';
import type { TimeOfDay } from '../../types/loftin.ts';

interface TaskDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  timeOfDay: TimeOfDay;
}

export function TaskDrawer({ isOpen, onClose, timeOfDay }: TaskDrawerProps) {
  const tasks = useSessionStore((s) => s.tasks);
  const addTask = useSessionStore((s) => s.addTask);
  const toggleTask = useSessionStore((s) => s.toggleTask);
  const removeTask = useSessionStore((s) => s.removeTask);

  const [draft, setDraft] = useState('');

  if (!isOpen) return null;

  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark
    ? 'bg-[#1E222B]/84 border border-white/10 text-[#F3EFE6] shadow-md backdrop-blur-md'
    : 'bg-white/85 border border-black/5 text-[#2C2A29] shadow-md backdrop-blur-md';
  const mutedTextClass = isDark ? 'text-[#B8B4AE]' : 'text-text-muted';
  const hoverItemClass = isDark ? 'hover:bg-white/10' : 'hover:bg-black/5';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    addTask(draft);
    setDraft('');
  };

  const completedCount = tasks.filter((t) => t.isCompleted).length;

  return (
    <aside
      aria-label="Daily tasks"
      className={`animate-loftin-in pointer-events-auto fixed right-3 top-14 z-30 flex max-h-[calc(100vh-8rem)] w-80 max-w-[calc(100vw-1.5rem)] flex-col rounded-2xl p-4 sm:right-4 sm:top-16 ${glassClass}`}
    >
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold">Daily Tasks</h2>
          <p className={`text-[11px] ${mutedTextClass}`}>
            {completedCount}/{tasks.length} done • +10 coins each (max 3/session)
          </p>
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

      <div className="flex-1 space-y-1.5 overflow-y-auto pr-0.5">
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
    </aside>
  );
}
