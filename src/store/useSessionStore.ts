import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  MIN_VALID_SESSION_MINUTES,
  calculateSessionCoins,
} from '../lib/coinCalculator.ts';
import { advanceReviewTopic, createReviewTopic } from '../lib/spacedRepetition.ts';
import { getNextInterleavingIndex } from '../lib/studyMethods.ts';
import { STORAGE_KEYS, zustandStorage } from '../services/storage.ts';
import type {
  ActiveSession,
  SessionStore,
  SpacedReviewTopic,
  Sq3rStep,
  StartSessionOptions,
  StudyMethod,
  StudySessionLog,
} from '../types/loftin.ts';
import { useUserStore } from './useUserStore.ts';

export const MAX_FLOWTIME_MS = 120 * 60_000;
export const MAX_CONTINUOUS_MS = 180 * 60_000;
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
      reviewTopics: [],

      startSession(
        method: StudyMethod,
        focusMs: number,
        breakMs: number,
        options?: StartSessionOptions,
      ) {
        abortedSessionStartedAt = null;
        const now = Date.now();

        if (method === 'interleaving') {
          const cleaned = (options?.interleaving?.topics ?? [])
            .map((topic) => topic.trim())
            .filter((topic) => topic.length > 0)
            .slice(0, 3);
          const topics = cleaned.length >= 2 ? cleaned : ['Topik 1', 'Topik 2'];
          const blockMs = Math.max(60_000, options?.interleaving?.blockMs ?? 25 * 60_000);
          set({
            active: {
              method,
              phase: 'focus',
              startedAt: now,
              focusMs: blockMs * topics.length,
              breakMs: 5 * 60_000,
              interleaving: {
                topics,
                currentIndex: 0,
                blockMs,
                blockStartedAt: now,
                completedBlocks: 0,
                awaitingSwitch: false,
              },
            },
          });
          return;
        }

        if (method === 'sq3r') {
          const surveyMs = Math.max(60_000, options?.sq3r?.surveyMs ?? 3 * 60_000);
          const readMs = Math.max(60_000, options?.sq3r?.readMs ?? 25 * 60_000);
          set({
            active: {
              method,
              phase: 'focus',
              startedAt: now,
              focusMs: surveyMs + readMs,
              breakMs: 5 * 60_000,
              sq3r: {
                step: 'survey',
                surveyMs,
                readMs,
                stepStartedAt: now,
                questions: [''],
                reciteSummary: '',
                reviewedQuestionIndices: [],
              },
            },
          });
          return;
        }

        if (method === 'spaced_repetition') {
          set({
            active: {
              method,
              phase: 'focus',
              startedAt: now,
              focusMs: Math.max(60_000, focusMs || 15 * 60_000),
              breakMs: Math.max(0, breakMs),
              reviewTopicId: options?.reviewTopicId,
              reviewTopicTitle: options?.reviewTopicTitle?.trim() || undefined,
            },
          });
          return;
        }

        set({
          active: {
            method,
            phase: 'focus',
            startedAt: now,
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
        const isContinuous = active.method === 'interleaving' || active.method === 'sq3r';
        const effectiveElapsed = isFlowtime
          ? Math.min(rawElapsed, MAX_FLOWTIME_MS)
          : isContinuous
            ? Math.min(rawElapsed, MAX_CONTINUOUS_MS)
            : Math.min(rawElapsed, active.focusMs);
        const durationMinutes = Math.floor(effectiveElapsed / 60_000);

        if (durationMinutes < MIN_VALID_SESSION_MINUTES) {
          abortedSessionStartedAt = null;
          set({ active: null });
          return;
        }

        const nextFocusMs = isFlowtime || isContinuous ? effectiveElapsed : active.focusMs;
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
            : active.method === 'interleaving'
              ? (active.interleaving?.completedBlocks ?? 0) >= 1 || durationMinutes >= 25
              : active.method === 'sq3r'
                ? active.sq3r?.step === 'review'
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

        const updatedReviewTopics =
          !wasAborted && active.method === 'spaced_repetition' && active.reviewTopicId
            ? get().reviewTopics.map((topic) =>
                topic.id === active.reviewTopicId ? advanceReviewTopic(topic, now) : topic,
              )
            : get().reviewTopics;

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
          reviewTopics: updatedReviewTopics,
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
        const isContinuous = active.method === 'interleaving' || active.method === 'sq3r';
        const effectiveElapsed =
          active.method === 'flowtime'
            ? Math.min(rawElapsed, MAX_FLOWTIME_MS)
            : isContinuous
              ? Math.min(rawElapsed, MAX_CONTINUOUS_MS)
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

      markInterleavingBlockReady() {
        const active = get().active;
        if (
          !active ||
          active.phase !== 'focus' ||
          active.method !== 'interleaving' ||
          !active.interleaving ||
          active.interleaving.awaitingSwitch
        ) {
          return;
        }

        set({
          active: {
            ...active,
            interleaving: {
              ...active.interleaving,
              completedBlocks: active.interleaving.completedBlocks + 1,
              awaitingSwitch: true,
            },
          },
        });
      },

      advanceInterleavingTopic() {
        const active = get().active;
        if (
          !active ||
          active.phase !== 'focus' ||
          active.method !== 'interleaving' ||
          !active.interleaving
        ) {
          return;
        }

        const nextIndex = getNextInterleavingIndex(
          active.interleaving.currentIndex,
          active.interleaving.topics.length,
        );
        set({
          active: {
            ...active,
            interleaving: {
              ...active.interleaving,
              currentIndex: nextIndex,
              blockStartedAt: Date.now(),
              awaitingSwitch: false,
            },
          },
        });
      },

      setSq3rStep(step: Sq3rStep) {
        const active = get().active;
        if (
          !active ||
          active.phase !== 'focus' ||
          active.method !== 'sq3r' ||
          !active.sq3r
        ) {
          return;
        }

        set({
          active: {
            ...active,
            sq3r: {
              ...active.sq3r,
              step,
              stepStartedAt: Date.now(),
            },
          },
        });
      },

      updateSq3rQuestions(questions: string[]) {
        const active = get().active;
        if (
          !active ||
          active.phase !== 'focus' ||
          active.method !== 'sq3r' ||
          !active.sq3r
        ) {
          return;
        }

        set({
          active: {
            ...active,
            sq3r: {
              ...active.sq3r,
              questions: questions.slice(0, 3),
            },
          },
        });
      },

      updateSq3rReciteSummary(summary: string) {
        const active = get().active;
        if (
          !active ||
          active.phase !== 'focus' ||
          active.method !== 'sq3r' ||
          !active.sq3r
        ) {
          return;
        }

        set({
          active: {
            ...active,
            sq3r: {
              ...active.sq3r,
              reciteSummary: summary,
            },
          },
        });
      },

      toggleSq3rReviewedQuestion(index: number) {
        const active = get().active;
        if (
          !active ||
          active.phase !== 'focus' ||
          active.method !== 'sq3r' ||
          !active.sq3r
        ) {
          return;
        }

        const current = active.sq3r.reviewedQuestionIndices;
        const next = current.includes(index)
          ? current.filter((item) => item !== index)
          : [...current, index];

        set({
          active: {
            ...active,
            sq3r: {
              ...active.sq3r,
              reviewedQuestionIndices: next,
            },
          },
        });
      },

      addReviewTopic(title: string): SpacedReviewTopic | null {
        const trimmed = title.trim();
        if (!trimmed) return null;

        const existing = get().reviewTopics.find(
          (topic) =>
            topic.nextReviewAt !== null &&
            topic.title.toLowerCase() === trimmed.toLowerCase(),
        );
        if (existing) return existing;

        const created = createReviewTopic(trimmed, Date.now(), createId('rev'));
        set((state) => ({
          reviewTopics: [created, ...state.reviewTopics],
        }));
        return created;
      },

      completeReviewTopic(id: string) {
        const now = Date.now();
        set((state) => ({
          reviewTopics: state.reviewTopics.map((topic) =>
            topic.id === id ? advanceReviewTopic(topic, now) : topic,
          ),
        }));
      },

      removeReviewTopic(id: string) {
        set((state) => ({
          reviewTopics: state.reviewTopics.filter((topic) => topic.id !== id),
        }));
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
        reviewTopics: state.reviewTopics,
      }),
    },
  ),
);
