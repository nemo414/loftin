import { describe, expect, it } from 'vitest';
import {
  buildChapterShareCardData,
  buildSessionShareCardData,
  buildSummaryShareCardData,
  formatFocusStars,
} from './shareCard.ts';

describe('shareCard builders', () => {
  it('formats focus rating stars safely within 1..5', () => {
    expect(formatFocusStars(0)).toBe('★☆☆☆☆');
    expect(formatFocusStars(3)).toBe('★★★☆☆');
    expect(formatFocusStars(5)).toBe('★★★★★');
    expect(formatFocusStars(9)).toBe('★★★★★');
  });

  it('builds a session receipt card model with formatted metrics', () => {
    const card = buildSessionShareCardData({
      method: 'interleaving',
      durationMinutes: 50,
      focusRating: 4,
      coinsEarned: 35,
      streakDays: 6,
      completedAt: new Date(2026, 11, 27, 10, 0, 0).getTime(),
    });

    expect(card.kind).toBe('session');
    expect(card.title).toBe('Interleaving');
    expect(card.metrics).toEqual([
      { label: 'DURATION', value: '50 min' },
      { label: 'FOCUS', value: '★★★★☆' },
      { label: 'COINS', value: '+35' },
      { label: 'STREAK', value: '6d' },
    ]);
  });

  it('builds chapter milestone and summary cards with safe clamping', () => {
    const chapter = buildChapterShareCardData({
      chapterTitle: 'First Spark',
      caption: 'Five hours of calm focus.',
      arcLabel: 'Exam & Thesis Scholar',
      requiredHours: 5,
      totalMinutes: 330,
      roomLevel: 9,
      streakDays: -2,
    });
    expect(chapter.kind).toBe('chapter');
    expect(chapter.eyebrow).toContain('5H');
    expect(chapter.metrics[1].value).toBe('5.5h');
    expect(chapter.metrics[2].value).toBe('Lv.5');
    expect(chapter.metrics[3].value).toBe('0d');

    const summary = buildSummaryShareCardData({
      totalSessions: 7,
      totalMinutes: 180,
      todayMinutes: 45,
      dailyGoalMinutes: 60,
      streakDays: 3,
      topMethod: 'sq3r',
      roomLevel: 2,
    });
    expect(summary.title).toBe('SQ3R');
    expect(summary.metrics[0].value).toBe('7');
    expect(summary.metrics[1].value).toBe('3.0h');
  });
});
