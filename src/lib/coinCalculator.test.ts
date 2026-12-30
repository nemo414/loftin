import { describe, expect, it } from 'vitest';
import {
  calculateSessionCoins,
  getEligibleTasksForSession,
} from './coinCalculator.ts';
import type { TaskItem } from '../types/loftin.ts';

function makeTask(overrides: Partial<TaskItem> = {}): TaskItem {
  return {
    id: 'task-1',
    title: 'Read chapter 4',
    isCompleted: true,
    createdAt: 1_000,
    completedAt: 2_500,
    ...overrides,
  };
}

describe('coinCalculator', () => {
  it('yields 0 coins when session duration is under 10 minutes', () => {
    const result = calculateSessionCoins({
      method: 'feynman',
      durationMinutes: 9,
      sessionStartedAt: 2_000,
      tasks: [makeTask()],
      reflectionNote: 'A very long explanation that easily exceeds fifty characters in total length.',
      wasAborted: false,
    });

    expect(result).toEqual({
      baseCoins: 0,
      taskBonus: 0,
      reflectionBonus: 0,
      totalCoins: 0,
      rewardedTaskIds: [],
    });
  });

  it('awards 1 coin per 2 valid minutes for a standard 25-minute Pomodoro', () => {
    const result = calculateSessionCoins({
      method: 'pomodoro',
      durationMinutes: 25,
      sessionStartedAt: 2_000,
      tasks: [],
      wasAborted: false,
    });

    expect(result.baseCoins).toBe(12);
    expect(result.taskBonus).toBe(0);
    expect(result.reflectionBonus).toBe(0);
    expect(result.totalCoins).toBe(12);
  });

  it('caps task bonuses at 3 eligible tasks created before session start and never rewarded before', () => {
    const sessionStartedAt = 5_000;
    const tasks: TaskItem[] = [
      makeTask({ id: 'eligible-1', createdAt: 1_000, completedAt: 5_100 }),
      makeTask({ id: 'eligible-2', createdAt: 2_000, completedAt: 5_200 }),
      makeTask({ id: 'eligible-3', createdAt: 3_000, completedAt: 5_300 }),
      makeTask({ id: 'eligible-4-capped', createdAt: 4_000, completedAt: 5_400 }),
      makeTask({ id: 'created-during', createdAt: 5_050, completedAt: 5_500 }),
      makeTask({ id: 'completed-before', createdAt: 1_000, completedAt: 4_900 }),
      makeTask({ id: 'already-rewarded', createdAt: 1_000, completedAt: 5_600, rewardedAt: 5_700 }),
      makeTask({ id: 'incomplete', createdAt: 1_000, isCompleted: false, completedAt: undefined }),
    ];

    expect(getEligibleTasksForSession(tasks, sessionStartedAt).map((t) => t.id)).toEqual([
      'eligible-1',
      'eligible-2',
      'eligible-3',
      'eligible-4-capped',
    ]);

    const result = calculateSessionCoins({
      method: 'flowtime',
      durationMinutes: 30,
      sessionStartedAt,
      tasks,
      wasAborted: false,
    });

    expect(result.baseCoins).toBe(15);
    expect(result.taskBonus).toBe(30);
    expect(result.rewardedTaskIds).toEqual(['eligible-1', 'eligible-2', 'eligible-3']);
    expect(result.totalCoins).toBe(45);
  });

  it('awards +15 reflection bonus for Feynman and Active Recall notes >= 50 trimmed chars', () => {
    const validNote = '   ' + 'a'.repeat(50) + '   ';
    const shortNote = '   ' + 'a'.repeat(49) + '   ';

    const feynmanValid = calculateSessionCoins({
      method: 'feynman',
      durationMinutes: 25,
      sessionStartedAt: 2_000,
      tasks: [],
      reflectionNote: validNote,
      wasAborted: false,
    });
    expect(feynmanValid.reflectionBonus).toBe(15);
    expect(feynmanValid.totalCoins).toBe(27);

    const recallShort = calculateSessionCoins({
      method: 'active_recall',
      durationMinutes: 25,
      sessionStartedAt: 2_000,
      tasks: [],
      reflectionNote: shortNote,
      wasAborted: false,
    });
    expect(recallShort.reflectionBonus).toBe(0);

    const pomodoroWithNote = calculateSessionCoins({
      method: 'pomodoro',
      durationMinutes: 25,
      sessionStartedAt: 2_000,
      tasks: [],
      reflectionNote: validNote,
      wasAborted: false,
    });
    expect(pomodoroWithNote.reflectionBonus).toBe(0);
  });

  it('withholds reflection bonus when aborted after >= 10 minutes but keeps base + task bonus', () => {
    const result = calculateSessionCoins({
      method: 'feynman',
      durationMinutes: 14,
      sessionStartedAt: 2_000,
      tasks: [makeTask({ id: 't1', createdAt: 1_000, completedAt: 3_000 })],
      reflectionNote: 'x'.repeat(80),
      wasAborted: true,
    });

    expect(result.baseCoins).toBe(7);
    expect(result.taskBonus).toBe(10);
    expect(result.reflectionBonus).toBe(0);
    expect(result.totalCoins).toBe(17);
  });

  it('supports reflection bonus for SQ3R and base+task coins for Interleaving and Spaced Repetition', () => {
    const sq3r = calculateSessionCoins({
      method: 'sq3r',
      durationMinutes: 25,
      sessionStartedAt: 2_000,
      tasks: [],
      reflectionNote: 'This chapter summary explains the cause-and-effect relationships clearly and logically.',
      wasAborted: false,
    });
    expect(sq3r.baseCoins).toBe(12);
    expect(sq3r.reflectionBonus).toBe(15);
    expect(sq3r.totalCoins).toBe(27);

    const interleaving = calculateSessionCoins({
      method: 'interleaving',
      durationMinutes: 50,
      sessionStartedAt: 2_000,
      tasks: [makeTask({ id: 't2', createdAt: 1_000, completedAt: 3_000 })],
      wasAborted: false,
    });
    expect(interleaving.baseCoins).toBe(25);
    expect(interleaving.taskBonus).toBe(10);
    expect(interleaving.reflectionBonus).toBe(0);
    expect(interleaving.totalCoins).toBe(35);

    const spaced = calculateSessionCoins({
      method: 'spaced_repetition',
      durationMinutes: 15,
      sessionStartedAt: 2_000,
      tasks: [],
      wasAborted: false,
    });
    expect(spaced.baseCoins).toBe(7);
    expect(spaced.reflectionBonus).toBe(0);
    expect(spaced.totalCoins).toBe(7);
  });
});
