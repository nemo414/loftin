import type { SpacedReviewTopic } from '../types/loftin.ts';

export const SPACED_INTERVAL_DAYS = [1, 3, 7, 14] as const;
export const DAY_MS = 24 * 60 * 60 * 1000;

export function startOfLocalDay(timestampMs: number): number {
  const d = new Date(timestampMs);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function addLocalDays(timestampMs: number, days: number): number {
  const d = new Date(timestampMs);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

function generateReviewId(nowMs: number): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `rev_${crypto.randomUUID()}`;
  }
  return `rev_${nowMs}_${Math.random().toString(36).slice(2, 9)}`;
}

export function createReviewTopic(
  title: string,
  nowMs: number = Date.now(),
  id?: string,
): SpacedReviewTopic {
  return {
    id: id ?? generateReviewId(nowMs),
    title: title.trim(),
    stageIndex: 0,
    nextReviewAt: addLocalDays(nowMs, SPACED_INTERVAL_DAYS[0]),
    createdAt: nowMs,
    completedReviews: 0,
  };
}

export function advanceReviewTopic(
  topic: SpacedReviewTopic,
  nowMs: number = Date.now(),
): SpacedReviewTopic {
  const nextStage = topic.stageIndex + 1;
  const nextReviewAt =
    nextStage < SPACED_INTERVAL_DAYS.length
      ? addLocalDays(nowMs, SPACED_INTERVAL_DAYS[nextStage])
      : null;

  return {
    ...topic,
    stageIndex: Math.min(nextStage, SPACED_INTERVAL_DAYS.length),
    nextReviewAt,
    lastReviewedAt: nowMs,
    completedReviews: topic.completedReviews + 1,
  };
}

export function isTopicDue(
  topic: SpacedReviewTopic,
  nowMs: number = Date.now(),
): boolean {
  return topic.nextReviewAt !== null && topic.nextReviewAt <= nowMs;
}

export function getDueReviewTopics(
  topics: readonly SpacedReviewTopic[],
  nowMs: number = Date.now(),
): SpacedReviewTopic[] {
  return topics
    .filter((topic) => isTopicDue(topic, nowMs))
    .sort((a, b) => (a.nextReviewAt ?? 0) - (b.nextReviewAt ?? 0));
}

export function getUpcomingReviewTopics(
  topics: readonly SpacedReviewTopic[],
  nowMs: number = Date.now(),
): SpacedReviewTopic[] {
  return topics
    .filter((topic) => topic.nextReviewAt !== null && topic.nextReviewAt > nowMs)
    .sort((a, b) => (a.nextReviewAt ?? 0) - (b.nextReviewAt ?? 0));
}

export function getMasteredReviewTopics(
  topics: readonly SpacedReviewTopic[],
): SpacedReviewTopic[] {
  return topics
    .filter((topic) => topic.nextReviewAt === null)
    .sort((a, b) => (b.lastReviewedAt ?? b.createdAt) - (a.lastReviewedAt ?? a.createdAt));
}

export function getStageIntervalLabel(stageIndex: number): string {
  if (stageIndex >= 0 && stageIndex < SPACED_INTERVAL_DAYS.length) {
    return `Hari ke-${SPACED_INTERVAL_DAYS[stageIndex]}`;
  }
  return 'Tuntas';
}

export function formatReviewDueLabel(
  topic: SpacedReviewTopic,
  nowMs: number = Date.now(),
): string {
  if (topic.nextReviewAt === null) {
    return 'Tuntas';
  }

  const todayStart = startOfLocalDay(nowMs);
  const dueStart = startOfLocalDay(topic.nextReviewAt);
  const diffDays = Math.round((dueStart - todayStart) / DAY_MS);

  if (diffDays === 0) return 'Jatuh tempo hari ini';
  if (diffDays < 0) return `Terlambat ${Math.abs(diffDays)} hari`;
  if (diffDays === 1) return 'Besok';
  return `${diffDays} hari lagi`;
}
