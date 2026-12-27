import { describe, expect, it } from 'vitest';
import {
  STARTER_ROOM_TIERS,
  computeRoomLevel,
  getNextStarterRoomTier,
  getStarterRoomBounds,
  getUnlockedChapterIds,
} from './progression.ts';
import { DEFAULT_ROOM_ITEMS, migratePersistedRoomState } from '../store/useRoomStore.ts';

describe('progression & room migration', () => {
  it('computes Room Evolution levels 1..5 accurately', () => {
    expect(computeRoomLevel(0, 0)).toBe(1);
    expect(computeRoomLevel(120, 0)).toBe(2);
    expect(computeRoomLevel(0, 1)).toBe(2);
    expect(computeRoomLevel(450, 3)).toBe(3);
    expect(computeRoomLevel(1200, 6)).toBe(4);
    expect(computeRoomLevel(3000, 10)).toBe(5);
  });

  it('unlocks Study Arc chapters at 5h, 20h, 50h, and 100h thresholds', () => {
    expect(getUnlockedChapterIds(299)).toEqual([]);
    expect(getUnlockedChapterIds(300)).toEqual(['chapter_1_first_spark']);
    expect(getUnlockedChapterIds(1200)).toEqual([
      'chapter_1_first_spark',
      'chapter_2_steady_rhythm',
    ]);
    expect(getUnlockedChapterIds(6000)).toHaveLength(4);
  });

  it('migrates legacy v1 flat placedItems into starter_room without losing items', () => {
    const migrated = migratePersistedRoomState({
      placedItems: [
        { instanceId: 'mug-1', itemId: 'prop_mug', layer: 'surface', slotId: 'desk_front_right', rotation: 0 },
      ],
    });
    expect(migrated.starter_room).toHaveLength(1);
    expect(migrated.starter_room[0].itemId).toBe('prop_mug');
    expect(migrated.walnut_studio.map((i) => i.instanceId)).toEqual(
      DEFAULT_ROOM_ITEMS.walnut_studio.map((i) => i.instanceId),
    );
    expect(migrated.nyc_apartment.map((i) => i.instanceId)).toEqual(
      DEFAULT_ROOM_ITEMS.nyc_apartment.map((i) => i.instanceId),
    );
  });

  it('defines progressive starter room expansion tiers from 8x8 to 10x10 to 12x12', () => {
    expect(STARTER_ROOM_TIERS).toHaveLength(3);
    expect(getStarterRoomBounds(0)).toEqual({ cols: 8, rows: 8 });
    expect(getStarterRoomBounds(1)).toEqual({ cols: 10, rows: 10 });
    expect(getStarterRoomBounds(2)).toEqual({ cols: 12, rows: 12 });
    expect(getNextStarterRoomTier(0)?.cols).toBe(10);
    expect(getNextStarterRoomTier(1)?.cols).toBe(12);
    expect(getNextStarterRoomTier(2)).toBeNull();
  });
});
