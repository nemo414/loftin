import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STARTER_NOTEBOOK_ID } from '../data/catalog.ts';
import {
  DEFAULT_SURFACE_ID,
  canPlaceItem,
  migrateLegacySurfaceSlot,
} from '../lib/gridUtils.ts';
import type {
  CameraMode,
  PlacedItem,
  RoomStore,
  RoomThemeId,
  RotationDeg,
} from '../types/loftin.ts';
import { STORAGE_KEYS, zustandStorage } from '../services/storage.ts';
import { useUserStore } from './useUserStore.ts';

export const DEFAULT_STARTER_ITEMS: readonly PlacedItem[] = [
  {
    instanceId: 'starter_notebook_1',
    itemId: STARTER_NOTEBOOK_ID,
    layer: 'surface',
    surfaceId: DEFAULT_SURFACE_ID,
    surfaceX: 4,
    surfaceZ: 2,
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
    return item;
  });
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
  };

  if (parsed.placedItemsByRoom && typeof parsed.placedItemsByRoom === 'object') {
    return {
      starter_room: Array.isArray(parsed.placedItemsByRoom.starter_room)
        ? normalizeRoomItems(parsed.placedItemsByRoom.starter_room)
        : createDefaultStarterList(),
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
        if (!canPlaceItem(item, items, undefined, targetRoom)) {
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
        if (!canPlaceItem(candidate, items, instanceId, targetRoom)) {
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
        if (!canPlaceItem(candidate, items, instanceId, targetRoom)) {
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
        if (!canPlaceItem(candidate, items, instanceId, targetRoom)) {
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
    }),
    {
      name: STORAGE_KEYS.ROOM,
      storage: zustandStorage,
      partialize: (state) => ({
        placedItemsByRoom: state.placedItemsByRoom,
      }),
      merge: (persisted, current) => ({
        ...current,
        placedItemsByRoom: migratePersistedRoomState(persisted),
      }),
    },
  ),
);
