import { describe, expect, it } from 'vitest';
import { detectCharacterDeskContact } from '../lib/deskInteraction.ts';
import {
  canPlaceItem,
  getDynamicChairTransform,
  getSurfaceGridsForRoom,
} from '../lib/gridUtils.ts';
import {
  DEFAULT_ROOM_ITEMS,
  DEFAULT_STARTER_ITEMS,
  migratePersistedRoomState,
  useRoomStore,
} from './useRoomStore.ts';

describe('useRoomStore edit actions', () => {
  it('resets starter_room back to default desk, chair, notebook, and window', () => {
    useRoomStore.getState().setRoomItems(
      [
        ...DEFAULT_STARTER_ITEMS,
        {
          instanceId: 'extra_stool',
          itemId: 'furn_stool',
          layer: 'main',
          gridX: 6,
          gridZ: 6,
          rotation: 0,
        },
      ],
      'starter_room',
    );
    expect(useRoomStore.getState().placedItemsByRoom.starter_room).toHaveLength(
      DEFAULT_STARTER_ITEMS.length + 1,
    );

    useRoomStore.getState().resetRoomToDefault('starter_room');
    const items = useRoomStore.getState().placedItemsByRoom.starter_room;
    expect(items).toHaveLength(DEFAULT_STARTER_ITEMS.length);
    expect(items.map((i) => i.itemId)).toEqual(
      DEFAULT_STARTER_ITEMS.map((i) => i.itemId),
    );
  });

  it('moves the starter window onto the left wall cleanly via moveWallItem', () => {
    useRoomStore.getState().resetRoomToDefault('starter_room');
    const ok = useRoomStore
      .getState()
      .moveWallItem('starter_window_1', 'wall_left', 2, 1, 'starter_room');
    expect(ok).toBe(true);
    const moved = useRoomStore
      .getState()
      .placedItemsByRoom.starter_room.find((item) => item.instanceId === 'starter_window_1');
    expect(moved?.wallId).toBe('wall_left');
    expect(moved?.wallX).toBe(2);
    expect(moved?.wallY).toBe(1);
  });

  it('migrates v2 starter saves by adding starter_window_1 without clobbering existing items', () => {
    const v2Items = DEFAULT_STARTER_ITEMS.filter((i) => i.itemId !== 'wall_window_wood');
    const migrated = migratePersistedRoomState({
      starterFurnitureVersion: 2,
      placedItemsByRoom: {
        starter_room: v2Items,
      },
    });
    expect(migrated.starter_room.map((i) => i.itemId)).toEqual(
      DEFAULT_STARTER_ITEMS.map((i) => i.itemId),
    );
  });

  it('validates every default layout item in starter_room with zero collisions and desk contact', () => {
    const defaults = DEFAULT_ROOM_ITEMS.starter_room;
    const placed = [] as typeof defaults[number][];
    for (const item of defaults) {
      expect(
        canPlaceItem(item, placed, undefined, 'starter_room'),
        `starter_room:${item.instanceId} should be valid`,
      ).toBe(true);
      placed.push(item);
    }

    const chair = getDynamicChairTransform(placed);
    expect(chair, 'starter_room should have a seated chair').not.toBeNull();
    const contact = detectCharacterDeskContact({
      characterPosition: chair!.position,
      characterRotationY: chair!.rotationY,
      surfaces: getSurfaceGridsForRoom('starter_room', placed),
      roomId: 'starter_room',
      placedItems: placed,
    });
    expect(contact.isAtDesk, 'starter_room character should connect to desk').toBe(true);
  });

  it('restores a previous snapshot cleanly via setRoomItems', () => {
    const snapshot = DEFAULT_STARTER_ITEMS.map((item) => ({ ...item }));
    useRoomStore.getState().setRoomItems([], 'starter_room');
    expect(useRoomStore.getState().placedItemsByRoom.starter_room).toEqual([]);

    useRoomStore.getState().setRoomItems(snapshot, 'starter_room');
    expect(useRoomStore.getState().placedItemsByRoom.starter_room).toEqual(snapshot);
  });
});
