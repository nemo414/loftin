import { describe, expect, it } from 'vitest';
import {
  analyzeStudySessions,
  calculateMethodScore,
  computeDailyStreak,
  computeTodayFocusMinutes,
  exportReflectionsMarkdown,
} from './studyAnalytics.ts';
import type { StudySessionLog } from '../types/loftin.ts';

function makeLog(overrides: Partial<StudySessionLog> = {}): StudySessionLog {
  return {
    id: 'log-1',
    method: 'pomodoro',
    durationMinutes: 25,
    completedFullCycle: true,
    focusRating: 4,
    coinsEarned: 12,
    completedAt: 1_000,
    ...overrides,
  };
}

describe('studyAnalytics', () => {
  it('stays locked until at least 5 sessions are logged', () => {
    const logs: StudySessionLog[] = [
      makeLog({ id: '1', method: 'pomodoro', focusRating: 5 }),
      makeLog({ id: '2', method: 'pomodoro', focusRating: 5 }),
      makeLog({ id: '3', method: 'flowtime', focusRating: 4 }),
      makeLog({ id: '4', method: 'flowtime', focusRating: 4 }),
    ];

    const summary = analyzeStudySessions(logs);
    expect(summary.totalSessions).toBe(4);
    expect(summary.isUnlocked).toBe(false);
    expect(summary.topMethod).toBeNull();
  });

  it('computes (avgFocusRating / 5) * 0.6 + completionRate * 0.4 and selects the top eligible method', () => {
    expect(calculateMethodScore(5, 1)).toBeCloseTo(1.0);
    expect(calculateMethodScore(3, 0.5)).toBeCloseTo(0.36 + 0.2);

    const logs: StudySessionLog[] = [
      // Pomodoro: 2 sessions, avg rating 3.5, completion 0.5 -> (3.5/5)*0.6 + 0.5*0.4 = 0.42 + 0.20 = 0.62
      makeLog({ id: '1', method: 'pomodoro', focusRating: 4, completedFullCycle: true }),
      makeLog({ id: '2', method: 'pomodoro', focusRating: 3, completedFullCycle: false }),
      // Feynman: 2 sessions, avg rating 4.5, completion 1.0 -> (4.5/5)*0.6 + 1.0*0.4 = 0.54 + 0.40 = 0.94
      makeLog({ id: '3', method: 'feynman', focusRating: 5, completedFullCycle: true, coinsEarned: 27 }),
      makeLog({ id: '4', method: 'feynman', focusRating: 4, completedFullCycle: true, coinsEarned: 27 }),
      // Active Recall: 1 session only -> NOT eligible despite rating 5
      makeLog({ id: '5', method: 'active_recall', focusRating: 5, completedFullCycle: true }),
    ];

    const summary = analyzeStudySessions(logs);
    expect(summary.isUnlocked).toBe(true);
    expect(summary.topMethod).toBe('feynman');
    expect(summary.totalMinutes).toBe(125);
    expect(summary.totalCoins).toBe(90);

    const pomodoro = summary.methods.find((m) => m.method === 'pomodoro');
    const feynman = summary.methods.find((m) => m.method === 'feynman');
    const recall = summary.methods.find((m) => m.method === 'active_recall');

    expect(pomodoro?.score).toBeCloseTo(0.62);
    expect(feynman?.score).toBeCloseTo(0.94);
    expect(recall?.isEligible).toBe(false);
    expect(recall?.score).toBeNull();
  });

  it('computes consecutive daily streaks and exports reflection notes to Markdown', () => {
    const dayMs = 24 * 60 * 60 * 1000;
    const base = new Date(2026, 11, 26, 12, 0, 0).getTime();
    const logs: StudySessionLog[] = [
      makeLog({ id: 'd1', completedAt: base, reflectionNote: 'Explained closures clearly.' }),
      makeLog({ id: 'd2', completedAt: base - dayMs, method: 'feynman' }),
      makeLog({ id: 'd3', completedAt: base - dayMs * 2 }),
      makeLog({ id: 'd5', completedAt: base - dayMs * 4 }), // gap on day 3
    ];

    expect(computeDailyStreak(logs, base)).toBe(3);
    expect(computeTodayFocusMinutes(logs, base)).toBe(25);
    expect(computeTodayFocusMinutes([makeLog({ id: 't2', completedAt: base, durationMinutes: 30 }), ...logs], base)).toBe(55);

    const md = exportReflectionsMarkdown(logs);
    expect(md).toContain('# Loftin Study Reflections');
    expect(md).toContain('Explained closures clearly.');
  });

  it('tracks and ranks all 7 study methods including interleaving, sq3r, and spaced repetition', () => {
    const logs: StudySessionLog[] = [
      makeLog({ id: 's1', method: 'sq3r', focusRating: 5, completedFullCycle: true }),
      makeLog({ id: 's2', method: 'sq3r', focusRating: 5, completedFullCycle: true }),
      makeLog({ id: 'i1', method: 'interleaving', focusRating: 4, completedFullCycle: true }),
      makeLog({ id: 'i2', method: 'interleaving', focusRating: 3, completedFullCycle: true }),
      makeLog({ id: 'r1', method: 'spaced_repetition', focusRating: 4, completedFullCycle: true }),
    ];

    const summary = analyzeStudySessions(logs);
    expect(summary.methods).toHaveLength(7);
    expect(summary.isUnlocked).toBe(true);
    expect(summary.topMethod).toBe('sq3r');
    expect(summary.methods.find((m) => m.method === 'spaced_repetition')?.isEligible).toBe(false);
    expect(summary.methods.find((m) => m.method === 'interleaving')?.label).toBe('Interleaving');
  });
});
