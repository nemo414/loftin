import { describe, expect, it } from 'vitest';
import {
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
        walnut_studio: [],
        nyc_apartment: [],
        indo_kos_rain: [],
      },
    });
    expect(migrated.starter_room.map((i) => i.itemId)).toEqual(
      DEFAULT_STARTER_ITEMS.map((i) => i.itemId),
    );
  });

  it('clears non-starter rooms to an empty layout on resetRoomToDefault', () => {
    useRoomStore.getState().setRoomItems(
      [
        {
          instanceId: 'walnut_stool',
          itemId: 'furn_stool',
          layer: 'main',
          gridX: 5,
          gridZ: 5,
          rotation: 0,
        },
      ],
      'walnut_studio',
    );
    expect(useRoomStore.getState().placedItemsByRoom.walnut_studio).toHaveLength(1);

    useRoomStore.getState().resetRoomToDefault('walnut_studio');
    expect(useRoomStore.getState().placedItemsByRoom.walnut_studio).toEqual([]);
  });

  it('restores a previous snapshot cleanly via setRoomItems', () => {
    const snapshot = DEFAULT_STARTER_ITEMS.map((item) => ({ ...item }));
    useRoomStore.getState().setRoomItems([], 'starter_room');
    expect(useRoomStore.getState().placedItemsByRoom.starter_room).toEqual([]);

    useRoomStore.getState().setRoomItems(snapshot, 'starter_room');
    expect(useRoomStore.getState().placedItemsByRoom.starter_room).toEqual(snapshot);
  });
});
