import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  STARTER_CHAIR_ID,
  STARTER_DESK_ID,
  STARTER_WINDOW_ID,
  isWindowItemId,
} from '../data/catalog.ts';
import {
  DEFAULT_ROOM_ITEMS,
  DEFAULT_STARTER_ITEMS,
  getDefaultRoomItemIds,
} from '../data/rooms.ts';
import {
  canPlaceItem,
  getRoomGridBounds,
  migrateLegacySurfaceSlot,
  migrateLegacyWallSlot,
} from '../lib/gridUtils.ts';
import type {
  CameraMode,
  PlacedItem,
  RoomStore,
  RoomThemeId,
  RotationDeg,
  WallId,
} from '../types/loftin.ts';
import { STORAGE_KEYS, zustandStorage } from '../services/storage.ts';
import { useUserStore } from './useUserStore.ts';

export { DEFAULT_ROOM_ITEMS, DEFAULT_STARTER_ITEMS, getDefaultRoomItemIds };

const STARTER_FURNITURE_VERSION = 4;

function createDefaultRoomItems(roomId: RoomThemeId): PlacedItem[] {
  return (DEFAULT_ROOM_ITEMS[roomId] ?? DEFAULT_STARTER_ITEMS).map((item) => ({ ...item }));
}

function seedMissingDefaultItems(
  roomId: RoomThemeId,
  existing: PlacedItem[],
): PlacedItem[] {
  const next = [...existing];
  for (const def of DEFAULT_ROOM_ITEMS[roomId] ?? []) {
    if (next.some((item) => item.instanceId === def.instanceId || item.itemId === def.itemId)) {
      continue;
    }
    if (canPlaceItem(def, next, undefined, roomId)) {
      next.push({ ...def });
    }
  }
  return next;
}

function normalizeRoomItems(items: PlacedItem[]): PlacedItem[] {
  return items.map((item) => {
    if (
      item.layer === 'surface' &&
      (item.surfaceX === undefined || item.surfaceZ === undefined)
    ) {
      const migrated = migrateLegacySurfaceSlot(item.slotId);
      const { slotId: _legacySlotId, ...rest } = item;
      void _legacySlotId;
      return {
        ...rest,
        surfaceId: item.surfaceId ?? migrated.surfaceId,
        surfaceX: migrated.surfaceX,
        surfaceZ: migrated.surfaceZ,
      };
    }
    if (
      item.layer === 'wall' &&
      (!item.wallId || item.wallX === undefined || item.wallY === undefined)
    ) {
      const migrated = migrateLegacyWallSlot(item.slotId);
      const { slotId: _legacySlotId, ...rest } = item;
      void _legacySlotId;
      return {
        ...rest,
        wallId: item.wallId ?? migrated.wallId,
        wallX: item.wallX ?? migrated.wallX,
        wallY: item.wallY ?? migrated.wallY,
      };
    }
    return item;
  });
}

function resolveRoomBounds(roomId: RoomThemeId) {
  const tier = useUserStore.getState().starterRoomTier ?? 0;
  return getRoomGridBounds(roomId, tier);
}

function resolveRoomId(roomId?: RoomThemeId): RoomThemeId {
  return roomId ?? useUserStore.getState().activeRoomId ?? 'starter_room';
}

export function migratePersistedRoomState(
  persisted: unknown,
): Record<RoomThemeId, PlacedItem[]> {
  const parsed = (persisted ?? {}) as {
    placedItems?: PlacedItem[];
    placedItemsByRoom?: Partial<Record<RoomThemeId, PlacedItem[]>>;
    starterFurnitureVersion?: number;
  };
  const version = parsed.starterFurnitureVersion ?? 1;

  if (parsed.placedItemsByRoom && typeof parsed.placedItemsByRoom === 'object') {
    const starterItems = Array.isArray(parsed.placedItemsByRoom.starter_room)
      ? normalizeRoomItems(parsed.placedItemsByRoom.starter_room)
      : createDefaultRoomItems('starter_room');

    if (version < 2) {
      const defaultDesk = DEFAULT_STARTER_ITEMS[0];
      const defaultChair = DEFAULT_STARTER_ITEMS[1];
      if (
        !starterItems.some((item) => item.itemId === STARTER_DESK_ID) &&
        canPlaceItem(defaultDesk, starterItems, undefined, 'starter_room')
      ) {
        starterItems.push({ ...defaultDesk });
      }
      if (
        !starterItems.some((item) => item.itemId === STARTER_CHAIR_ID) &&
        canPlaceItem(defaultChair, starterItems, undefined, 'starter_room')
      ) {
        starterItems.push({ ...defaultChair });
      }
    }

    if (version < 3) {
      const defaultWindow = DEFAULT_STARTER_ITEMS.find(
        (item) => item.itemId === STARTER_WINDOW_ID,
      );
      if (
        defaultWindow &&
        !starterItems.some((item) => isWindowItemId(item.itemId)) &&
        canPlaceItem(defaultWindow, starterItems, undefined, 'starter_room')
      ) {
        starterItems.push({ ...defaultWindow });
      }
    }

    let walnut = Array.isArray(parsed.placedItemsByRoom.walnut_studio)
      ? normalizeRoomItems(parsed.placedItemsByRoom.walnut_studio)
      : createDefaultRoomItems('walnut_studio');
    let nyc = Array.isArray(parsed.placedItemsByRoom.nyc_apartment)
      ? normalizeRoomItems(parsed.placedItemsByRoom.nyc_apartment)
      : createDefaultRoomItems('nyc_apartment');
    let kos = Array.isArray(parsed.placedItemsByRoom.indo_kos_rain)
      ? normalizeRoomItems(parsed.placedItemsByRoom.indo_kos_rain)
      : createDefaultRoomItems('indo_kos_rain');

    // One-time upgrade for saves created before non-starter room furniture was separated.
    if (version < 4) {
      walnut = seedMissingDefaultItems('walnut_studio', walnut);
      nyc = seedMissingDefaultItems('nyc_apartment', nyc);
      kos = seedMissingDefaultItems('indo_kos_rain', kos);
    }

    return {
      starter_room: starterItems,
      walnut_studio: walnut,
      nyc_apartment: nyc,
      indo_kos_rain: kos,
    };
  }

  if (Array.isArray(parsed.placedItems)) {
    return {
      starter_room: normalizeRoomItems(parsed.placedItems),
      walnut_studio: createDefaultRoomItems('walnut_studio'),
      nyc_apartment: createDefaultRoomItems('nyc_apartment'),
      indo_kos_rain: createDefaultRoomItems('indo_kos_rain'),
    };
  }

  return {
    starter_room: createDefaultRoomItems('starter_room'),
    walnut_studio: createDefaultRoomItems('walnut_studio'),
    nyc_apartment: createDefaultRoomItems('nyc_apartment'),
    indo_kos_rain: createDefaultRoomItems('indo_kos_rain'),
  };
}

export const useRoomStore = create<RoomStore>()(
  persist(
    (set, get) => ({
      cameraMode: 'isometric',
      isEditMode: false,
      placedItemsByRoom: {
        starter_room: createDefaultRoomItems('starter_room'),
        walnut_studio: createDefaultRoomItems('walnut_studio'),
        nyc_apartment: createDefaultRoomItems('nyc_apartment'),
        indo_kos_rain: createDefaultRoomItems('indo_kos_rain'),
      },

      setCameraMode(mode: CameraMode) {
        set({ cameraMode: mode });
      },

      setEditMode(on: boolean) {
        set((state) => ({
          isEditMode: on,
          cameraMode: on
            ? 'topdown'
            : state.cameraMode === 'topdown'
              ? 'isometric'
              : state.cameraMode,
        }));
      },

      placeItem(item: PlacedItem, roomId?: RoomThemeId) {
        const targetRoom = resolveRoomId(roomId);
        const byRoom = get().placedItemsByRoom;
        const items = byRoom[targetRoom] ?? [];
        if (items.some((existing) => existing.instanceId === item.instanceId)) {
          return false;
        }
        if (!canPlaceItem(item, items, undefined, targetRoom, resolveRoomBounds(targetRoom))) {
          return false;
        }
        set({
          placedItemsByRoom: {
            ...byRoom,
            [targetRoom]: [...items, item],
          },
        });
        return true;
      },

      moveItem(instanceId: string, gridX: number, gridZ: number, roomId?: RoomThemeId) {
        const targetRoom = resolveRoomId(roomId);
        const byRoom = get().placedItemsByRoom;
        const items = byRoom[targetRoom] ?? [];
        const target = items.find((item) => item.instanceId === instanceId);
        if (!target) return false;

        const candidate: PlacedItem = { ...target, gridX, gridZ };
        if (!canPlaceItem(candidate, items, instanceId, targetRoom, resolveRoomBounds(targetRoom))) {
          return false;
        }

        set({
          placedItemsByRoom: {
            ...byRoom,
            [targetRoom]: items.map((item) =>
              item.instanceId === instanceId ? candidate : item,
            ),
          },
        });
        return true;
      },

      moveSurfaceItem(
        instanceId: string,
        surfaceId: string,
        surfaceX: number,
        surfaceZ: number,
        roomId?: RoomThemeId,
      ) {
        const targetRoom = resolveRoomId(roomId);
        const byRoom = get().placedItemsByRoom;
        const items = byRoom[targetRoom] ?? [];
        const target = items.find((item) => item.instanceId === instanceId);
        if (!target || target.layer !== 'surface') return false;

        const candidate: PlacedItem = {
          ...target,
          surfaceId,
          surfaceX,
          surfaceZ,
        };
        if (!canPlaceItem(candidate, items, instanceId, targetRoom, resolveRoomBounds(targetRoom))) {
          return false;
        }

        set({
          placedItemsByRoom: {
            ...byRoom,
            [targetRoom]: items.map((item) =>
              item.instanceId === instanceId ? candidate : item,
            ),
          },
        });
        return true;
      },

      moveWallItem(
        instanceId: string,
        wallId: WallId,
        wallX: number,
        wallY: number,
        roomId?: RoomThemeId,
      ) {
        const targetRoom = resolveRoomId(roomId);
        const byRoom = get().placedItemsByRoom;
        const items = byRoom[targetRoom] ?? [];
        const target = items.find((item) => item.instanceId === instanceId);
        if (!target || target.layer !== 'wall') return false;

        const candidate: PlacedItem = {
          ...target,
          wallId,
          wallX,
          wallY,
        };
        if (!canPlaceItem(candidate, items, instanceId, targetRoom, resolveRoomBounds(targetRoom))) {
          return false;
        }

        set({
          placedItemsByRoom: {
            ...byRoom,
            [targetRoom]: items.map((item) =>
              item.instanceId === instanceId ? candidate : item,
            ),
          },
        });
        return true;
      },

      rotateItem(instanceId: string, roomId?: RoomThemeId) {
        const targetRoom = resolveRoomId(roomId);
        const byRoom = get().placedItemsByRoom;
        const items = byRoom[targetRoom] ?? [];
        const target = items.find((item) => item.instanceId === instanceId);
        if (!target) return false;

        const nextRotation = ((target.rotation + 90) % 360) as RotationDeg;
        const candidate: PlacedItem = { ...target, rotation: nextRotation };
        if (!canPlaceItem(candidate, items, instanceId, targetRoom, resolveRoomBounds(targetRoom))) {
          return false;
        }

        set({
          placedItemsByRoom: {
            ...byRoom,
            [targetRoom]: items.map((item) =>
              item.instanceId === instanceId ? candidate : item,
            ),
          },
        });
        return true;
      },

      removeItem(instanceId: string, roomId?: RoomThemeId) {
        const targetRoom = resolveRoomId(roomId);
        set((state) => ({
          placedItemsByRoom: {
            ...state.placedItemsByRoom,
            [targetRoom]: (state.placedItemsByRoom[targetRoom] ?? []).filter(
              (item) => item.instanceId !== instanceId,
            ),
          },
        }));
      },

      setRoomItems(items: PlacedItem[], roomId?: RoomThemeId) {
        const targetRoom = resolveRoomId(roomId);
        set((state) => ({
          placedItemsByRoom: {
            ...state.placedItemsByRoom,
            [targetRoom]: items.map((item) => ({ ...item })),
          },
        }));
      },

      resetRoomToDefault(roomId?: RoomThemeId) {
        const targetRoom = resolveRoomId(roomId);
        set((state) => ({
          placedItemsByRoom: {
            ...state.placedItemsByRoom,
            [targetRoom]: createDefaultRoomItems(targetRoom),
          },
        }));
      },
    }),
    {
      name: STORAGE_KEYS.ROOM,
      storage: zustandStorage,
      partialize: (state) => ({
        placedItemsByRoom: state.placedItemsByRoom,
        starterFurnitureVersion: STARTER_FURNITURE_VERSION,
      }),
      merge: (persisted, current) => ({
        ...current,
        placedItemsByRoom: migratePersistedRoomState(persisted),
      }),
    },
  ),
);
