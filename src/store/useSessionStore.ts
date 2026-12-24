import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  MIN_VALID_SESSION_MINUTES,
  calculateSessionCoins,
} from '../lib/coinCalculator.ts';
import { STORAGE_KEYS, zustandStorage } from '../services/storage.ts';
import type {
  ActiveSession,
  SessionStore,
  StudyMethod,
  StudySessionLog,
} from '../types/loftin.ts';
import { useUserStore } from './useUserStore.ts';

export const MAX_FLOWTIME_MS = 120 * 60_000;
export const FLOWTIME_FULL_CYCLE_MINUTES = 25;

let abortedSessionStartedAt: number | null = null;

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function selectIsLockingIn(state: SessionStore): boolean {
  return state.active?.phase === 'focus' || state.active?.phase === 'reflection';
}

export function isActiveSessionAborted(active: ActiveSession | null): boolean {
  return active !== null && abortedSessionStartedAt === active.startedAt;
}

export const useSessionStore = create<SessionStore>()(
  persist(
    (set, get) => ({
      active: null,
      tasks: [],
      sessionLogs: [],

      startSession(method: StudyMethod, focusMs: number, breakMs: number) {
        abortedSessionStartedAt = null;
        set({
          active: {
            method,
            phase: 'focus',
            startedAt: Date.now(),
            focusMs: method === 'flowtime' ? 0 : Math.max(0, focusMs),
            breakMs: method === 'flowtime' ? 0 : Math.max(0, breakMs),
          },
        });
      },

      finishFocus() {
        const active = get().active;
        if (!active) return;

        if (active.phase === 'break') {
          abortedSessionStartedAt = null;
          set({ active: null });
          return;
        }

        if (active.phase !== 'focus') return;

        const rawElapsed = Math.max(0, Date.now() - active.startedAt);
        const isFlowtime = active.method === 'flowtime';
        const effectiveElapsed = isFlowtime
          ? Math.min(rawElapsed, MAX_FLOWTIME_MS)
          : Math.min(rawElapsed, active.focusMs);
        const durationMinutes = Math.floor(effectiveElapsed / 60_000);

        if (durationMinutes < MIN_VALID_SESSION_MINUTES) {
          abortedSessionStartedAt = null;
          set({ active: null });
          return;
        }

        const nextFocusMs = isFlowtime ? effectiveElapsed : active.focusMs;
        const nextBreakMs = isFlowtime
          ? Math.round(effectiveElapsed * 0.2)
          : active.breakMs;

        set({
          active: {
            ...active,
            phase: 'reflection',
            focusMs: nextFocusMs,
            breakMs: nextBreakMs,
          },
        });
      },

      submitReflection(rating: StudySessionLog['focusRating'], note?: string) {
        const active = get().active;
        if (!active || active.phase !== 'reflection') return;

        const now = Date.now();
        const wasAborted = abortedSessionStartedAt === active.startedAt;
        const durationMinutes = Math.floor(active.focusMs / 60_000);
        const completedFullCycle = wasAborted
          ? false
          : active.method === 'flowtime'
            ? durationMinutes >= FLOWTIME_FULL_CYCLE_MINUTES
            : true;

        const coinResult = calculateSessionCoins({
          method: active.method,
          durationMinutes,
          sessionStartedAt: active.startedAt,
          tasks: get().tasks,
          reflectionNote: note,
          wasAborted,
        });

        if (coinResult.totalCoins > 0) {
          useUserStore.getState().addCoins(coinResult.totalCoins);
        }

        const rewardedSet = new Set(coinResult.rewardedTaskIds);
        const updatedTasks =
          rewardedSet.size > 0
            ? get().tasks.map((task) =>
                rewardedSet.has(task.id) ? { ...task, rewardedAt: now } : task,
              )
            : get().tasks;

        const trimmedNote = note?.trim();
        const logEntry: StudySessionLog = {
          id: createId('sess'),
          method: active.method,
          durationMinutes,
          completedFullCycle,
          focusRating: rating,
          reflectionNote: trimmedNote ? trimmedNote : undefined,
          coinsEarned: coinResult.totalCoins,
          completedAt: now,
        };

        abortedSessionStartedAt = null;

        const nextActive: ActiveSession | null =
          !wasAborted && active.breakMs > 0
            ? {
                ...active,
                phase: 'break',
                startedAt: now,
              }
            : null;

        set((state) => ({
          active: nextActive,
          tasks: updatedTasks,
          sessionLogs: [logEntry, ...state.sessionLogs],
        }));
      },

      abortSession() {
        const active = get().active;
        if (!active) return;

        if (active.phase === 'break' || active.phase === 'reflection') {
          abortedSessionStartedAt = null;
          set({ active: null });
          return;
        }

        if (active.phase !== 'focus') return;

        const rawElapsed = Math.max(0, Date.now() - active.startedAt);
        const effectiveElapsed =
          active.method === 'flowtime'
            ? Math.min(rawElapsed, MAX_FLOWTIME_MS)
            : Math.min(rawElapsed, active.focusMs);
        const durationMinutes = Math.floor(effectiveElapsed / 60_000);

        if (durationMinutes < MIN_VALID_SESSION_MINUTES) {
          abortedSessionStartedAt = null;
          set({ active: null });
          return;
        }

        abortedSessionStartedAt = active.startedAt;
        set({
          active: {
            ...active,
            phase: 'reflection',
            focusMs: effectiveElapsed,
            breakMs: 0,
          },
        });
      },

      addTask(title: string) {
        const trimmed = title.trim();
        if (!trimmed) return;
        set((state) => ({
          tasks: [
            ...state.tasks,
            {
              id: createId('task'),
              title: trimmed,
              isCompleted: false,
              createdAt: Date.now(),
            },
          ],
        }));
      },

      toggleTask(id: string) {
        const now = Date.now();
        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.id !== id) return task;
            const nextCompleted = !task.isCompleted;
            return {
              ...task,
              isCompleted: nextCompleted,
              completedAt: nextCompleted ? now : undefined,
            };
          }),
        }));
      },

      removeTask(id: string) {
        set((state) => ({
          tasks: state.tasks.filter((task) => task.id !== id),
        }));
      },
    }),
    {
      name: STORAGE_KEYS.SESSION,
      storage: zustandStorage,
      partialize: (state) => ({
        active: state.active,
        tasks: state.tasks,
        sessionLogs: state.sessionLogs,
      }),
    },
  ),
);
