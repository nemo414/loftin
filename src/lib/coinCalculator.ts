import type { StudyMethod, TaskItem } from '../types/loftin.ts';

export const MIN_VALID_SESSION_MINUTES = 10;
export const TASK_BONUS_COINS = 10;
export const MAX_REWARDED_TASKS_PER_SESSION = 3;
export const REFLECTION_BONUS_COINS = 15;
export const MIN_REFLECTION_LENGTH = 50;

export interface CoinCalculationInput {
  method: StudyMethod;
  durationMinutes: number;
  sessionStartedAt: number;
  tasks: readonly TaskItem[];
  reflectionNote?: string;
  wasAborted: boolean;
}

export interface CoinCalculationResult {
  baseCoins: number;
  taskBonus: number;
  reflectionBonus: number;
  totalCoins: number;
  rewardedTaskIds: string[];
}

export function isReflectionMethod(method: StudyMethod): boolean {
  return method === 'feynman' || method === 'active_recall' || method === 'sq3r';
}

export function getEligibleTasksForSession(
  tasks: readonly TaskItem[],
  sessionStartedAt: number,
): TaskItem[] {
  return tasks.filter(
    (task) =>
      task.isCompleted &&
      task.createdAt < sessionStartedAt &&
      task.completedAt !== undefined &&
      task.completedAt >= sessionStartedAt &&
      task.rewardedAt === undefined,
  );
}

export function calculateSessionCoins(
  input: CoinCalculationInput,
): CoinCalculationResult {
  const validMinutes = Math.max(0, Math.floor(input.durationMinutes));
  if (validMinutes < MIN_VALID_SESSION_MINUTES) {
    return {
      baseCoins: 0,
      taskBonus: 0,
      reflectionBonus: 0,
      totalCoins: 0,
      rewardedTaskIds: [],
    };
  }

  const baseCoins = Math.floor(validMinutes / 2);

  const eligibleTasks = getEligibleTasksForSession(
    input.tasks,
    input.sessionStartedAt,
  ).slice(0, MAX_REWARDED_TASKS_PER_SESSION);
  const rewardedTaskIds = eligibleTasks.map((task) => task.id);
  const taskBonus = rewardedTaskIds.length * TASK_BONUS_COINS;

  const trimmedNote = input.reflectionNote?.trim() ?? '';
  const qualifiesForReflection =
    !input.wasAborted &&
    isReflectionMethod(input.method) &&
    trimmedNote.length >= MIN_REFLECTION_LENGTH;
  const reflectionBonus = qualifiesForReflection ? REFLECTION_BONUS_COINS : 0;

  return {
    baseCoins,
    taskBonus,
    reflectionBonus,
    totalCoins: baseCoins + taskBonus + reflectionBonus,
    rewardedTaskIds,
  };
}
