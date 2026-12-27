import type { StudyMethod, StudySessionLog } from '../types/loftin.ts';

export const MIN_PROFILE_SESSIONS = 5;
export const MIN_METHOD_SESSIONS = 2;

export const STUDY_METHODS: readonly StudyMethod[] = [
  'pomodoro',
  'flowtime',
  'feynman',
  'active_recall',
  'spaced_repetition',
  'sq3r',
  'interleaving',
] as const;

export const STUDY_METHOD_LABELS: Record<StudyMethod, string> = {
  pomodoro: 'Pomodoro',
  flowtime: 'Flowtime',
  feynman: 'Feynman',
  active_recall: 'Active Recall',
  spaced_repetition: 'Spaced Repetition Lite',
  sq3r: 'SQ3R',
  interleaving: 'Interleaving',
};

export interface MethodAnalytics {
  method: StudyMethod;
  label: string;
  sessionCount: number;
  totalMinutes: number;
  avgFocusRating: number;
  completionRate: number; // 0..1
  score: number | null; // null if < MIN_METHOD_SESSIONS
  isEligible: boolean;
}

export interface StudyProfileSummary {
  totalSessions: number;
  totalMinutes: number;
  totalCoins: number;
  isUnlocked: boolean;
  topMethod: StudyMethod | null;
  methods: MethodAnalytics[];
}

export function calculateMethodScore(
  avgFocusRating: number,
  completionRate: number,
): number {
  return (avgFocusRating / 5) * 0.6 + completionRate * 0.4;
}

export function analyzeStudySessions(
  logs: readonly StudySessionLog[],
): StudyProfileSummary {
  const totalSessions = logs.length;
  const totalMinutes = logs.reduce((sum, log) => sum + log.durationMinutes, 0);
  const totalCoins = logs.reduce((sum, log) => sum + log.coinsEarned, 0);
  const isUnlocked = totalSessions >= MIN_PROFILE_SESSIONS;

  const methods: MethodAnalytics[] = STUDY_METHODS.map((method) => {
    const methodLogs = logs.filter((log) => log.method === method);
    const sessionCount = methodLogs.length;

    if (sessionCount === 0) {
      return {
        method,
        label: STUDY_METHOD_LABELS[method],
        sessionCount: 0,
        totalMinutes: 0,
        avgFocusRating: 0,
        completionRate: 0,
        score: null,
        isEligible: false,
      };
    }

    const methodMinutes = methodLogs.reduce((sum, log) => sum + log.durationMinutes, 0);
    const avgFocusRating =
      methodLogs.reduce((sum, log) => sum + log.focusRating, 0) / sessionCount;
    const completedCount = methodLogs.filter((log) => log.completedFullCycle).length;
    const completionRate = completedCount / sessionCount;
    const isEligible = sessionCount >= MIN_METHOD_SESSIONS;
    const score = isEligible
      ? calculateMethodScore(avgFocusRating, completionRate)
      : null;

    return {
      method,
      label: STUDY_METHOD_LABELS[method],
      sessionCount,
      totalMinutes: methodMinutes,
      avgFocusRating,
      completionRate,
      score,
      isEligible,
    };
  });

  let topMethod: StudyMethod | null = null;
  if (isUnlocked) {
    let bestScore = -1;
    for (const item of methods) {
      if (item.score !== null && item.score > bestScore) {
        bestScore = item.score;
        topMethod = item.method;
      }
    }
  }

  return {
    totalSessions,
    totalMinutes,
    totalCoins,
    isUnlocked,
    topMethod,
    methods,
  };
}

function localDayKey(timestampMs: number): string {
  const d = new Date(timestampMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Computes consecutive study days ending today (or yesterday if not yet studied today).
 */
export function computeDailyStreak(
  logs: readonly StudySessionLog[],
  nowMs: number = Date.now(),
): number {
  if (logs.length === 0) return 0;
  const days = new Set(logs.map((l) => localDayKey(l.completedAt)));
  const cursor = new Date(nowMs);
  cursor.setHours(12, 0, 0, 0);

  if (!days.has(localDayKey(cursor.getTime()))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(localDayKey(cursor.getTime()))) return 0;
  }

  let streak = 0;
  while (days.has(localDayKey(cursor.getTime()))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function computeTodayFocusMinutes(
  logs: readonly StudySessionLog[],
  nowMs: number = Date.now(),
): number {
  const todayKey = localDayKey(nowMs);
  let total = 0;
  for (const log of logs) {
    if (localDayKey(log.completedAt) === todayKey) {
      total += Math.max(0, log.durationMinutes);
    }
  }
  return total;
}

export function exportReflectionsMarkdown(logs: readonly StudySessionLog[]): string {
  const notes = logs
    .filter((l) => l.reflectionNote && l.reflectionNote.trim().length > 0)
    .sort((a, b) => b.completedAt - a.completedAt);

  if (notes.length === 0) {
    return '# Loftin Study Reflections\n\nNo reflections logged yet.\n';
  }

  const lines = ['# Loftin Study Reflections', ''];
  for (const log of notes) {
    const dateStr = new Date(log.completedAt).toLocaleString();
    lines.push(`## ${STUDY_METHOD_LABELS[log.method]} · ${log.durationMinutes} min (${dateStr})`);
    lines.push(`Focus Rating: ${log.focusRating}/5`);
    lines.push('');
    lines.push(log.reflectionNote!.trim());
    lines.push('');
  }
  return lines.join('\n');
}
