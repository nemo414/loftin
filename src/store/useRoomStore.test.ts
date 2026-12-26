import { describe, expect, it } from 'vitest';
import { DEFAULT_STARTER_ITEMS, useRoomStore } from './useRoomStore.ts';

describe('useRoomStore edit actions', () => {
  it('resets starter_room back to default desk, chair, and notebook', () => {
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
    expect(useRoomStore.getState().placedItemsByRoom.starter_room).toHaveLength(4);

    useRoomStore.getState().resetRoomToDefault('starter_room');
    const items = useRoomStore.getState().placedItemsByRoom.starter_room;
    expect(items).toHaveLength(DEFAULT_STARTER_ITEMS.length);
    expect(items.map((i) => i.itemId)).toEqual(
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
