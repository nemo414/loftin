import type { Sq3rStep, StudyMethod, StudyMethodGroupId } from '../types/loftin.ts';

export interface StudyMethodGroup {
  id: StudyMethodGroupId;
  label: string;
  methods: readonly StudyMethod[];
}

export interface StudyMethodMeta {
  id: StudyMethod;
  label: string;
  shortLabel: string;
  groupId: StudyMethodGroupId;
  bestFor: string;
  description: string;
  defaultFocusMinutes: number;
  defaultBreakMinutes: number;
}

export const STUDY_METHOD_GROUPS: readonly StudyMethodGroup[] = [
  {
    id: 'focus_time',
    label: 'Focus & Time',
    methods: ['pomodoro', 'flowtime'],
  },
  {
    id: 'comprehension_memory',
    label: 'Comprehension & Memory',
    methods: ['feynman', 'active_recall', 'spaced_repetition'],
  },
  {
    id: 'reading_practice',
    label: 'Reading & Practice',
    methods: ['sq3r', 'interleaving'],
  },
] as const;

export const STUDY_METHOD_CATALOG: Record<StudyMethod, StudyMethodMeta> = {
  pomodoro: {
    id: 'pomodoro',
    label: 'Pomodoro',
    shortLabel: 'Pomo',
    groupId: 'focus_time',
    bestFor: 'Best for structured tasks & preventing burnout',
    description: 'Regular focus & break blocks (25/5 or 50/10)',
    defaultFocusMinutes: 25,
    defaultBreakMinutes: 5,
  },
  flowtime: {
    id: 'flowtime',
    label: 'Flowtime',
    shortLabel: 'Flow',
    groupId: 'focus_time',
    bestFor: 'Best for deep work without alarm interruptions',
    description: 'Open stopwatch + automatic 20% earned break',
    defaultFocusMinutes: 0,
    defaultBreakMinutes: 0,
  },
  feynman: {
    id: 'feynman',
    label: 'Feynman',
    shortLabel: 'Feynman',
    groupId: 'comprehension_memory',
    bestFor: 'Best for mastering complex concepts from scratch',
    description: '25m study + explain the concept in your own words',
    defaultFocusMinutes: 25,
    defaultBreakMinutes: 5,
  },
  active_recall: {
    id: 'active_recall',
    label: 'Active Recall',
    shortLabel: 'Recall',
    groupId: 'comprehension_memory',
    bestFor: 'Best for testing memory ahead of exams',
    description: '25m focus + 5-minute blurting pad at the end',
    defaultFocusMinutes: 25,
    defaultBreakMinutes: 5,
  },
  spaced_repetition: {
    id: 'spaced_repetition',
    label: 'Spaced Repetition Lite',
    shortLabel: 'Spaced',
    groupId: 'comprehension_memory',
    bestFor: 'Best for long-term memory retention',
    description: 'Scheduled topic reviews (Day 1, 3, 7, 14)',
    defaultFocusMinutes: 15,
    defaultBreakMinutes: 5,
  },
  sq3r: {
    id: 'sq3r',
    label: 'SQ3R',
    shortLabel: 'SQ3R',
    groupId: 'reading_practice',
    bestFor: 'Best for reading textbooks & academic papers',
    description: '5-step reading flow: Survey, Question, Read, Recite, Review',
    defaultFocusMinutes: 25,
    defaultBreakMinutes: 5,
  },
  interleaving: {
    id: 'interleaving',
    label: 'Interleaving',
    shortLabel: 'Shuffle',
    groupId: 'reading_practice',
    bestFor: 'Best for mixed practice across multiple subjects',
    description: 'Rotate 2-3 topics per time block to build adaptable recall',
    defaultFocusMinutes: 25,
    defaultBreakMinutes: 5,
  },
};

export const SQ3R_STEPS_ORDER: readonly Sq3rStep[] = [
  'survey',
  'question',
  'read',
  'recite',
  'review',
] as const;

export const SQ3R_STEP_LABELS: Record<Sq3rStep, string> = {
  survey: 'Survey',
  question: 'Question',
  read: 'Read',
  recite: 'Recite',
  review: 'Review',
};

export function getMethodMeta(method: StudyMethod): StudyMethodMeta {
  return STUDY_METHOD_CATALOG[method];
}

export function getMethodsByGroup(groupId: StudyMethodGroupId): readonly StudyMethod[] {
  const group = STUDY_METHOD_GROUPS.find((item) => item.id === groupId);
  return group ? group.methods : [];
}

export function getNextInterleavingIndex(currentIndex: number, topicCount: number): number {
  if (topicCount <= 0) return 0;
  return (Math.max(0, currentIndex) + 1) % topicCount;
}

export function getNextSq3rStep(step: Sq3rStep): Sq3rStep | null {
  const idx = SQ3R_STEPS_ORDER.indexOf(step);
  if (idx < 0 || idx >= SQ3R_STEPS_ORDER.length - 1) return null;
  return SQ3R_STEPS_ORDER[idx + 1];
}
