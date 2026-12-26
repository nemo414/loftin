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
    label: 'Fokus & Waktu',
    methods: ['pomodoro', 'flowtime'],
  },
  {
    id: 'comprehension_memory',
    label: 'Pemahaman & Hafalan',
    methods: ['feynman', 'active_recall', 'spaced_repetition'],
  },
  {
    id: 'reading_practice',
    label: 'Membaca & Latihan',
    methods: ['sq3r', 'interleaving'],
  },
] as const;

export const STUDY_METHOD_CATALOG: Record<StudyMethod, StudyMethodMeta> = {
  pomodoro: {
    id: 'pomodoro',
    label: 'Pomodoro',
    shortLabel: 'Pomo',
    groupId: 'focus_time',
    bestFor: 'Cocok untuk tugas terstruktur & mencegah burnout',
    description: 'Blok fokus & jeda teratur (25/5 atau 50/10)',
    defaultFocusMinutes: 25,
    defaultBreakMinutes: 5,
  },
  flowtime: {
    id: 'flowtime',
    label: 'Flowtime',
    shortLabel: 'Flow',
    groupId: 'focus_time',
    bestFor: 'Cocok untuk deep work tanpa interupsi alarm',
    description: 'Stopwatch bebas + istirahat 20% otomatis',
    defaultFocusMinutes: 0,
    defaultBreakMinutes: 0,
  },
  feynman: {
    id: 'feynman',
    label: 'Feynman',
    shortLabel: 'Feynman',
    groupId: 'comprehension_memory',
    bestFor: 'Cocok untuk memahami konsep rumit dari nol',
    description: '25m belajar + jelaskan ulang dengan bahasa sendiri',
    defaultFocusMinutes: 25,
    defaultBreakMinutes: 5,
  },
  active_recall: {
    id: 'active_recall',
    label: 'Active Recall',
    shortLabel: 'Recall',
    groupId: 'comprehension_memory',
    bestFor: 'Cocok untuk menguji ingatan menjelang ujian',
    description: '25m fokus + blurting pad 5 menit terakhir',
    defaultFocusMinutes: 25,
    defaultBreakMinutes: 5,
  },
  spaced_repetition: {
    id: 'spaced_repetition',
    label: 'Spaced Repetition Lite',
    shortLabel: 'Spaced',
    groupId: 'comprehension_memory',
    bestFor: 'Cocok untuk menjaga hafalan jangka panjang',
    description: 'Review topik terjadwal (Hari ke-1, 3, 7, 14)',
    defaultFocusMinutes: 15,
    defaultBreakMinutes: 5,
  },
  sq3r: {
    id: 'sq3r',
    label: 'SQ3R',
    shortLabel: 'SQ3R',
    groupId: 'reading_practice',
    bestFor: 'Cocok untuk membaca buku teks & jurnal ilmiah',
    description: 'Alur baca 5 tahap: Survey, Question, Read, Recite, Review',
    defaultFocusMinutes: 25,
    defaultBreakMinutes: 5,
  },
  interleaving: {
    id: 'interleaving',
    label: 'Interleaving',
    shortLabel: 'Shuffle',
    groupId: 'reading_practice',
    bestFor: 'Cocok untuk latihan soal campuran lintas topik',
    description: 'Rotasi 2-3 topik tiap blok waktu agar otak tetap adaptif',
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
