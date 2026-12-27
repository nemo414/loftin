import { describe, expect, it } from 'vitest';
import { detectCharacterDeskContact } from '../lib/deskInteraction.ts';
import {
  canPlaceItem,
  getDynamicChairTransform,
  getSurfaceGridsForRoom,
} from '../lib/gridUtils.ts';
import { useAuthStore } from './useAuthStore.ts';
import { useUserStore } from './useUserStore.ts';
import {
  DEFAULT_ROOM_ITEMS,
  DEFAULT_ROOM_SLOT_ID,
  DEFAULT_STARTER_ITEMS,
  migratePersistedRoomState,
  selectActiveRoomSlot,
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

  it('enforces 2-slot Free cap, supports CRUD, and supports 50x50 expansion placement', () => {
    useAuthStore.setState({ currentUser: null });
    useUserStore.setState({
      coins: 50000,
      isPro: false,
      extraRoomSlots: 0,
      maxUnlockedGridSize: 8,
    });
    useRoomStore.setState({
      rooms: [
        {
          id: DEFAULT_ROOM_SLOT_ID,
          name: 'My Study Room',
          gridSize: 8,
          floorFinishId: 'floor_oak_default',
          wallFinishId: 'wall_plaster_default',
          timeAtmosphereOverride: null,
          placedItems: DEFAULT_STARTER_ITEMS.map((i) => ({ ...i })),
          petConfig: { enabled: false, name: 'Mochi', coatId: 'cream_calico' },
          updatedAt: Date.now(),
        },
      ],
      activeRoomSlotId: DEFAULT_ROOM_SLOT_ID,
      placedItemsByRoom: { starter_room: DEFAULT_STARTER_ITEMS.map((i) => ({ ...i })) },
    });

    // Cannot delete the last remaining room slot
    expect(useRoomStore.getState().deleteRoomSlot(DEFAULT_ROOM_SLOT_ID)).toBe(false);

    // Create 2nd Free slot succeeds; 3rd Free slot is rejected by cap
    const second = useRoomStore.getState().createRoomSlot('Midnight Atelier');
    expect(second).not.toBeNull();
    expect(useRoomStore.getState().rooms).toHaveLength(2);
    expect(useRoomStore.getState().createRoomSlot('Third Room')).toBeNull();

    // Rename and switch works
    expect(useRoomStore.getState().renameRoomSlot(second!.id, 'Warm Loft')).toBe(true);
    expect(selectActiveRoomSlot(useRoomStore.getState()).name).toBe('Warm Loft');
    expect(useRoomStore.getState().switchRoomSlot(DEFAULT_ROOM_SLOT_ID)).toBe(true);

    // Unlock 50x50 and place an item at far corner (48, 48)
    expect(useUserStore.getState().unlockGridSize(50)).toBe(true);
    expect(useRoomStore.getState().setActiveRoomGridSize(50)).toBe(true);
    expect(selectActiveRoomSlot(useRoomStore.getState()).gridSize).toBe(50);
    const placedFar = useRoomStore.getState().placeItem({
      instanceId: 'far_stool_50',
      itemId: 'furn_stool',
      layer: 'main',
      gridX: 48,
      gridZ: 48,
      rotation: 0,
    });
    expect(placedFar).toBe(true);

    // Delete 2nd slot succeeds and leaves 1 room
    expect(useRoomStore.getState().deleteRoomSlot(second!.id)).toBe(true);
    expect(useRoomStore.getState().rooms).toHaveLength(1);
  });

  it('supports repeatable shop purchases for placeable catalog items while keeping cosmetics 1-time', () => {
    useAuthStore.setState({ currentUser: null });
    useUserStore.setState({
      coins: 1000,
      ownedItemIds: [],
      itemQuantities: {},
    });

    expect(useUserStore.getState().buyItem('furn_partition_wall')).toBe(true);
    expect(useUserStore.getState().buyItem('furn_partition_wall')).toBe(true);
    expect(useUserStore.getState().buyItem('furn_partition_wall')).toBe(true);
    expect(useUserStore.getState().itemQuantities.furn_partition_wall).toBe(3);
    expect(useUserStore.getState().coins).toBe(640);

    // Cosmetic item stays 1-time unlock
    expect(useUserStore.getState().buyItem('weather_rain')).toBe(true);
    const coinsAfterCosmetic = useUserStore.getState().coins;
    expect(coinsAfterCosmetic).toBeLessThan(640);
    expect(useUserStore.getState().buyItem('weather_rain')).toBe(false);
    expect(useUserStore.getState().coins).toBe(coinsAfterCosmetic);
  });

  it('supports multi-floor rooms (up to 5 floors), floor switching, and partition wall placement', () => {
    useAuthStore.setState({ currentUser: null });
    useUserStore.setState({
      coins: 50000,
      isPro: false,
      maxUnlockedGridSize: 8,
    });
    useRoomStore.setState({
      rooms: [
        {
          id: DEFAULT_ROOM_SLOT_ID,
          name: 'Multi-Story Loft',
          gridSize: 8,
          floorFinishId: 'floor_oak_default',
          wallFinishId: 'wall_plaster_default',
          timeAtmosphereOverride: null,
          placedItems: DEFAULT_STARTER_ITEMS.map((i) => ({ ...i })),
          petConfig: { enabled: false, name: 'Mochi', coatId: 'cream_calico' },
          updatedAt: Date.now(),
        },
      ],
      activeRoomSlotId: DEFAULT_ROOM_SLOT_ID,
      placedItemsByRoom: { starter_room: DEFAULT_STARTER_ITEMS.map((i) => ({ ...i })) },
    });

    // Add Lantai 2 -> switches active floor to 2 with empty items
    expect(useRoomStore.getState().addFloorToActiveRoom()).toBe(true);
    expect(selectActiveRoomSlot(useRoomStore.getState()).activeFloorLevel).toBe(2);
    expect(useRoomStore.getState().placedItemsByRoom.starter_room).toHaveLength(0);

    // Place a partition wall on Lantai 2 (rot 0 and rot 90)
    expect(
      useRoomStore.getState().placeItem({
        instanceId: 'part_1',
        itemId: 'furn_partition_wall',
        layer: 'main',
        gridX: 2,
        gridZ: 2,
        rotation: 0,
      }),
    ).toBe(true);
    expect(
      useRoomStore.getState().placeItem({
        instanceId: 'part_2',
        itemId: 'furn_partition_glass',
        layer: 'main',
        gridX: 5,
        gridZ: 3,
        rotation: 90,
      }),
    ).toBe(true);
    expect(useRoomStore.getState().placedItemsByRoom.starter_room).toHaveLength(2);

    // Switch back to Lantai 1 -> starter items intact
    expect(useRoomStore.getState().switchActiveFloor(1)).toBe(true);
    expect(useRoomStore.getState().placedItemsByRoom.starter_room).toHaveLength(
      DEFAULT_STARTER_ITEMS.length,
    );

    // Switch back to Lantai 2 -> 2 partition walls intact
    expect(useRoomStore.getState().switchActiveFloor(2)).toBe(true);
    expect(useRoomStore.getState().placedItemsByRoom.starter_room).toHaveLength(2);

    // Add up to 5 floors, 6th floor rejected
    expect(useRoomStore.getState().addFloorToActiveRoom()).toBe(true); // L3
    expect(useRoomStore.getState().addFloorToActiveRoom()).toBe(true); // L4
    expect(useRoomStore.getState().addFloorToActiveRoom()).toBe(true); // L5
    expect(useRoomStore.getState().addFloorToActiveRoom()).toBe(false); // cap 5
  });
});
