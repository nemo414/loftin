import { describe, expect, it } from 'vitest';
import {
  DAY_MS,
  SPACED_INTERVAL_DAYS,
  addLocalDays,
  advanceReviewTopic,
  createReviewTopic,
  formatReviewDueLabel,
  getDueReviewTopics,
  getMasteredReviewTopics,
  getStageIntervalLabel,
  getUpcomingReviewTopics,
  isTopicDue,
  startOfLocalDay,
} from './spacedRepetition.ts';

describe('spacedRepetition', () => {
  const base = new Date(2026, 11, 20, 14, 30, 0).getTime();

  it('uses standard 1, 3, 7, 14 day review intervals and schedules Day +1 on creation', () => {
    expect(SPACED_INTERVAL_DAYS).toEqual([1, 3, 7, 14]);

    const topic = createReviewTopic('  Teorema Bayes  ', base, 'rev-1');
    expect(topic.id).toBe('rev-1');
    expect(topic.title).toBe('Teorema Bayes');
    expect(topic.stageIndex).toBe(0);
    expect(topic.completedReviews).toBe(0);
    expect(topic.nextReviewAt).toBe(addLocalDays(base, 1));
    expect(getStageIntervalLabel(topic.stageIndex)).toBe('Hari ke-1');
  });

  it('advances cleanly from Day 1 -> Day 3 -> Day 7 -> Day 14 -> Mastered', () => {
    let topic = createReviewTopic('React Hooks', base, 'rev-2');

    const day1 = addLocalDays(base, 1);
    topic = advanceReviewTopic(topic, day1);
    expect(topic.stageIndex).toBe(1);
    expect(topic.completedReviews).toBe(1);
    expect(topic.nextReviewAt).toBe(addLocalDays(day1, 3));
    expect(getStageIntervalLabel(topic.stageIndex)).toBe('Hari ke-3');

    const day4 = addLocalDays(day1, 3);
    topic = advanceReviewTopic(topic, day4);
    expect(topic.stageIndex).toBe(2);
    expect(topic.completedReviews).toBe(2);
    expect(topic.nextReviewAt).toBe(addLocalDays(day4, 7));
    expect(getStageIntervalLabel(topic.stageIndex)).toBe('Hari ke-7');

    const day11 = addLocalDays(day4, 7);
    topic = advanceReviewTopic(topic, day11);
    expect(topic.stageIndex).toBe(3);
    expect(topic.completedReviews).toBe(3);
    expect(topic.nextReviewAt).toBe(addLocalDays(day11, 14));
    expect(getStageIntervalLabel(topic.stageIndex)).toBe('Hari ke-14');

    const day25 = addLocalDays(day11, 14);
    topic = advanceReviewTopic(topic, day25);
    expect(topic.stageIndex).toBe(4);
    expect(topic.completedReviews).toBe(4);
    expect(topic.nextReviewAt).toBeNull();
    expect(getStageIntervalLabel(topic.stageIndex)).toBe('Tuntas');
    expect(formatReviewDueLabel(topic, day25)).toBe('Tuntas');
  });

  it('splits due, upcoming, and mastered topics accurately and formats due labels', () => {
    const dueToday = createReviewTopic('Due Today', base - DAY_MS, 'due-today');
    const overdue = createReviewTopic('Overdue', base - DAY_MS * 3, 'overdue');
    const tomorrow = createReviewTopic('Tomorrow', base, 'tomorrow');
    const later = advanceReviewTopic(createReviewTopic('Later', base, 'later'), base);
    const mastered = {
      ...createReviewTopic('Mastered', base - DAY_MS * 30, 'mastered'),
      stageIndex: 4,
      nextReviewAt: null,
      lastReviewedAt: base,
      completedReviews: 4,
    };

    const all = [tomorrow, mastered, dueToday, later, overdue];
    const nowNoon = startOfLocalDay(base) + 12 * 60 * 60 * 1000;

    expect(isTopicDue(dueToday, nowNoon)).toBe(true);
    expect(isTopicDue(overdue, nowNoon)).toBe(true);
    expect(isTopicDue(tomorrow, nowNoon)).toBe(false);
    expect(isTopicDue(mastered, nowNoon)).toBe(false);

    expect(getDueReviewTopics(all, nowNoon).map((t) => t.id)).toEqual(['overdue', 'due-today']);
    expect(getUpcomingReviewTopics(all, nowNoon).map((t) => t.id)).toEqual(['tomorrow', 'later']);
    expect(getMasteredReviewTopics(all).map((t) => t.id)).toEqual(['mastered']);

    expect(formatReviewDueLabel(dueToday, nowNoon)).toBe('Jatuh tempo hari ini');
    expect(formatReviewDueLabel(overdue, nowNoon)).toBe('Terlambat 2 hari');
    expect(formatReviewDueLabel(tomorrow, nowNoon)).toBe('Besok');
    expect(formatReviewDueLabel(later, nowNoon)).toBe('3 hari lagi');
  });
});
