import type { RoomGridBounds, RoomLevel, StarterRoomTier, StudyArcId } from '../types/loftin.ts';

export interface StudyArcMeta {
  id: StudyArcId;
  label: string;
  tagline: string;
}

export const STUDY_ARCS: readonly StudyArcMeta[] = [
  {
    id: 'exam',
    label: 'Exam & Thesis Scholar',
    tagline: 'Structured focus for academic milestones & graduation',
  },
  {
    id: 'builder',
    label: 'Midnight Builder',
    tagline: 'Deep work for coding, design, and creative projects',
  },
  {
    id: 'reader',
    label: 'Cozy Reader',
    tagline: 'Reading books, taking notes, and calm reflection',
  },
  {
    id: 'custom',
    label: 'Free Sanctuary',
    tagline: 'Study & create at your own daily rhythm',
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
    caption: 'Your first 5 focus hours: a calm daily routine takes shape.',
  },
  {
    id: 'chapter_2_steady_rhythm',
    requiredMinutes: 1200, // 20 hours
    title: 'Chapter 2 · Steady Rhythm',
    caption: '20 hours of focus: your study room starts feeling like home.',
  },
  {
    id: 'chapter_3_deep_craft',
    requiredMinutes: 3000, // 50 hours
    title: 'Chapter 3 · Deep Craft',
    caption: '50 hours of focus: steady consistency quietly transforms results.',
  },
  {
    id: 'chapter_4_sanctuary_master',
    requiredMinutes: 6000, // 100 hours
    title: 'Chapter 4 · Dream Loft',
    caption: '100 hours of focus: a milestone journey worth celebrating.',
  },
] as const;

export interface StarterRoomTierMeta {
  tier: StarterRoomTier;
  cols: number;
  rows: number;
  label: string;
  requiredLevel: RoomLevel;
  price: number;
}

export const STARTER_ROOM_TIERS: readonly StarterRoomTierMeta[] = [
  {
    tier: 0,
    cols: 8,
    rows: 8,
    label: '8x8 Starter',
    requiredLevel: 1,
    price: 0,
  },
  {
    tier: 1,
    cols: 10,
    rows: 10,
    label: '10x10 Studio',
    requiredLevel: 2,
    price: 250,
  },
  {
    tier: 2,
    cols: 12,
    rows: 12,
    label: '12x12 Loft',
    requiredLevel: 4,
    price: 550,
  },
] as const;

export function getStarterRoomTierMeta(tier: StarterRoomTier): StarterRoomTierMeta {
  return STARTER_ROOM_TIERS.find((item) => item.tier === tier) ?? STARTER_ROOM_TIERS[0];
}

export function getNextStarterRoomTier(tier: StarterRoomTier): StarterRoomTierMeta | null {
  return STARTER_ROOM_TIERS.find((item) => item.tier === tier + 1) ?? null;
}

export function getStarterRoomBounds(tier: StarterRoomTier): RoomGridBounds {
  const meta = getStarterRoomTierMeta(tier);
  return { cols: meta.cols, rows: meta.rows };
}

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
