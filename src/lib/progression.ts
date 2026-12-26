import type { RoomLevel, StudyArcId } from '../types/loftin.ts';

export interface StudyArcMeta {
  id: StudyArcId;
  label: string;
  tagline: string;
}

export const STUDY_ARCS: readonly StudyArcMeta[] = [
  {
    id: 'exam',
    label: 'Pejuang Ujian & Skripsi',
    tagline: 'Fokus terstruktur untuk target akademik & kelulusan',
  },
  {
    id: 'builder',
    label: 'Midnight Builder',
    tagline: 'Deep work untuk coding, desain, dan proyek kreatif',
  },
  {
    id: 'reader',
    label: 'Cozy Reader',
    tagline: 'Membaca buku, menulis catatan, dan refleksi tenang',
  },
  {
    id: 'custom',
    label: 'Free Sanctuary',
    tagline: 'Belajar & berkarya sesuai ritme harianmu sendiri',
  },
] as const;

export interface JourneyChapter {
  id: string;
  requiredMinutes: number;
  title: string;
  caption: string;
}

export const JOURNEY_CHAPTERS: readonly JourneyChapter[] = [
  {
    id: 'chapter_1_first_spark',
    requiredMinutes: 300, // 5 hours
    title: 'Chapter 1 · First Warm Light',
    caption: '5 jam fokus pertama — rutinitas tenang mulai terbentuk.',
  },
  {
    id: 'chapter_2_steady_rhythm',
    requiredMinutes: 1200, // 20 hours
    title: 'Chapter 2 · Steady Rhythm',
    caption: '20 jam fokus — kamarmu mulai terasa seperti rumah sendiri.',
  },
  {
    id: 'chapter_3_deep_craft',
    requiredMinutes: 3000, // 50 hours
    title: 'Chapter 3 · Deep Craft',
    caption: '50 jam fokus — konsistensi yang pelan-pelan mengubah hasil.',
  },
  {
    id: 'chapter_4_sanctuary_master',
    requiredMinutes: 6000, // 100 hours
    title: 'Chapter 4 · Dream Loft',
    caption: '100 jam fokus — perjalanan panjang yang layak dirayakan.',
  },
] as const;

export const ROOM_LEVEL_NAMES: Record<RoomLevel, string> = {
  1: 'Starter Loft',
  2: 'Cozy Corner',
  3: 'Warm Studio',
  4: 'Creator Suite',
  5: 'Dream Loft',
};

/**
 * Computes Room Evolution Level (1..5) from cumulative valid study minutes and owned shop items.
 */
export function computeRoomLevel(totalFocusMinutes: number, ownedItemCount: number): RoomLevel {
  const safeMin = Math.max(0, totalFocusMinutes);
  const safeItems = Math.max(0, ownedItemCount);

  if (safeMin >= 3000 && safeItems >= 10) return 5;
  if (safeMin >= 1200 && safeItems >= 6) return 4;
  if (safeMin >= 450 && safeItems >= 3) return 3;
  if (safeMin >= 120 || safeItems >= 1) return 2;
  return 1;
}

export function getUnlockedChapterIds(totalFocusMinutes: number): string[] {
  const safeMin = Math.max(0, totalFocusMinutes);
  return JOURNEY_CHAPTERS.filter((c) => safeMin >= c.requiredMinutes).map((c) => c.id);
}
