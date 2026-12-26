import { describe, expect, it } from 'vitest';
import {
  SQ3R_STEPS_ORDER,
  STUDY_METHOD_CATALOG,
  STUDY_METHOD_GROUPS,
  getMethodsByGroup,
  getNextInterleavingIndex,
  getNextSq3rStep,
} from './studyMethods.ts';
import type { StudyMethod } from '../types/loftin.ts';

describe('studyMethods', () => {
  it('groups all 7 methods cleanly into 3 goal-based categories without duplicates', () => {
    expect(STUDY_METHOD_GROUPS).toHaveLength(3);
    expect(STUDY_METHOD_GROUPS.map((g) => g.label)).toEqual([
      'Fokus & Waktu',
      'Pemahaman & Hafalan',
      'Membaca & Latihan',
    ]);

    const groupedMethods = STUDY_METHOD_GROUPS.flatMap((g) => [...g.methods]);
    expect(groupedMethods).toHaveLength(7);
    expect(new Set(groupedMethods).size).toBe(7);

    const expected: StudyMethod[] = [
      'pomodoro',
      'flowtime',
      'feynman',
      'active_recall',
      'spaced_repetition',
      'sq3r',
      'interleaving',
    ];
    expect(new Set(groupedMethods)).toEqual(new Set(expected));

    expect(getMethodsByGroup('focus_time')).toEqual(['pomodoro', 'flowtime']);
    expect(getMethodsByGroup('comprehension_memory')).toEqual([
      'feynman',
      'active_recall',
      'spaced_repetition',
    ]);
    expect(getMethodsByGroup('reading_practice')).toEqual(['sq3r', 'interleaving']);
  });

  it('provides concise "Cocok untuk..." tags for every study method card', () => {
    for (const meta of Object.values(STUDY_METHOD_CATALOG)) {
      expect(meta.bestFor.startsWith('Cocok untuk ')).toBe(true);
      expect(meta.label.length).toBeGreaterThan(0);
      expect(meta.shortLabel.length).toBeGreaterThan(0);
    }
  });

  it('cycles interleaving indices and advances SQ3R steps in exact order', () => {
    expect(getNextInterleavingIndex(0, 3)).toBe(1);
    expect(getNextInterleavingIndex(1, 3)).toBe(2);
    expect(getNextInterleavingIndex(2, 3)).toBe(0);
    expect(getNextInterleavingIndex(0, 0)).toBe(0);

    expect(SQ3R_STEPS_ORDER).toEqual(['survey', 'question', 'read', 'recite', 'review']);
    expect(getNextSq3rStep('survey')).toBe('question');
    expect(getNextSq3rStep('question')).toBe('read');
    expect(getNextSq3rStep('read')).toBe('recite');
    expect(getNextSq3rStep('recite')).toBe('review');
    expect(getNextSq3rStep('review')).toBeNull();
  });
});
