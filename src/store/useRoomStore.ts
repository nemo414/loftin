import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  STARTER_CHAIR_ID,
  STARTER_DESK_ID,
  STARTER_NOTEBOOK_ID,
  STARTER_WINDOW_ID,
} from '../data/catalog.ts';
import {
  DEFAULT_SURFACE_ID,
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

const STARTER_FURNITURE_VERSION = 3;

export const DEFAULT_STARTER_ITEMS: readonly PlacedItem[] = [
  {
    instanceId: 'starter_desk_1',
    itemId: STARTER_DESK_ID,
    layer: 'main',
    gridX: 2,
    gridZ: 0,
    rotation: 0,
  },
  {
    instanceId: 'starter_chair_1',
    itemId: STARTER_CHAIR_ID,
    layer: 'main',
    gridX: 3,
    gridZ: 2,
    rotation: 0,
  },
  {
    instanceId: 'starter_notebook_1',
    itemId: STARTER_NOTEBOOK_ID,
    layer: 'surface',
    surfaceId: DEFAULT_SURFACE_ID,
    surfaceX: 5,
    surfaceZ: 2,
    rotation: 0,
  },
  {
    instanceId: 'starter_window_1',
    itemId: STARTER_WINDOW_ID,
    layer: 'wall',
    wallId: 'wall_back',
    wallX: 2,
    wallY: 1,
    rotation: 0,
  },
];

function createDefaultStarterList(): PlacedItem[] {
  return DEFAULT_STARTER_ITEMS.map((item) => ({ ...item }));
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

  if (parsed.placedItemsByRoom && typeof parsed.placedItemsByRoom === 'object') {
    const starterItems = Array.isArray(parsed.placedItemsByRoom.starter_room)
      ? normalizeRoomItems(parsed.placedItemsByRoom.starter_room)
      : createDefaultStarterList();

    // One-time upgrade for saves created before movable starter desk/chair existed
    if ((parsed.starterFurnitureVersion ?? 1) < 2) {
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

    // One-time upgrade for saves created before movable starter window existed
    if ((parsed.starterFurnitureVersion ?? 1) < 3) {
      const defaultWindow = DEFAULT_STARTER_ITEMS.find(
        (item) => item.itemId === STARTER_WINDOW_ID,
      );
      if (
        defaultWindow &&
        !starterItems.some((item) => item.itemId === STARTER_WINDOW_ID) &&
        canPlaceItem(defaultWindow, starterItems, undefined, 'starter_room')
      ) {
        starterItems.push({ ...defaultWindow });
      }
    }

    return {
      starter_room: starterItems,
      walnut_studio: Array.isArray(parsed.placedItemsByRoom.walnut_studio)
        ? normalizeRoomItems(parsed.placedItemsByRoom.walnut_studio)
        : [],
      nyc_apartment: Array.isArray(parsed.placedItemsByRoom.nyc_apartment)
        ? normalizeRoomItems(parsed.placedItemsByRoom.nyc_apartment)
        : [],
      indo_kos_rain: Array.isArray(parsed.placedItemsByRoom.indo_kos_rain)
        ? normalizeRoomItems(parsed.placedItemsByRoom.indo_kos_rain)
        : [],
    };
  }

  // Seamless v1 -> v2 migration: move legacy flat placedItems into starter_room
  if (Array.isArray(parsed.placedItems)) {
    return {
      starter_room: normalizeRoomItems(parsed.placedItems),
      walnut_studio: [],
      nyc_apartment: [],
      indo_kos_rain: [],
    };
  }

  return {
    starter_room: createDefaultStarterList(),
    walnut_studio: [],
    nyc_apartment: [],
    indo_kos_rain: [],
  };
}

export const useRoomStore = create<RoomStore>()(
  persist(
    (set, get) => ({
      cameraMode: 'isometric',
      isEditMode: false,
      placedItemsByRoom: {
        starter_room: createDefaultStarterList(),
        walnut_studio: [],
        nyc_apartment: [],
        indo_kos_rain: [],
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
            [targetRoom]:
              targetRoom === 'starter_room' ? createDefaultStarterList() : [],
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
