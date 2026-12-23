import type { StudyMethod, StudySessionLog } from '../types/loftin.ts';

export const MIN_PROFILE_SESSIONS = 5;
export const MIN_METHOD_SESSIONS = 2;

export const STUDY_METHODS: readonly StudyMethod[] = [
  'pomodoro',
  'flowtime',
  'feynman',
  'active_recall',
] as const;

export const STUDY_METHOD_LABELS: Record<StudyMethod, string> = {
  pomodoro: 'Pomodoro',
  flowtime: 'Flowtime',
  feynman: 'Feynman',
  active_recall: 'Active Recall',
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
