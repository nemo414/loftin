import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CameraMode, PlacedItem, RoomStore, RotationDeg } from '../types/loftin.ts';
import { STORAGE_KEYS, zustandStorage } from '../services/storage.ts';

const GRID_SIZE = 8;

function isValidCell(coord: number): boolean {
  return Number.isInteger(coord) && coord >= 0 && coord < GRID_SIZE;
}

export const useRoomStore = create<RoomStore>()(
  persist(
    (set, get) => ({
      cameraMode: 'isometric',
      isEditMode: false,
      placedItems: [],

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

      placeItem(item: PlacedItem) {
        const items = get().placedItems;
        if (items.some((existing) => existing.instanceId === item.instanceId)) {
          return false;
        }
        if (
          item.slotId &&
          items.some((existing) => existing.slotId === item.slotId)
        ) {
          return false;
        }
        // Full 8x8 collision and No-Block Zone validation are wired in Phase 3 (src/lib/gridUtils.ts).
        set({ placedItems: [...items, item] });
        return true;
      },

      moveItem(instanceId: string, gridX: number, gridZ: number) {
        if (!isValidCell(gridX) || !isValidCell(gridZ)) return false;
        const items = get().placedItems;
        const exists = items.some((item) => item.instanceId === instanceId);
        if (!exists) return false;
        set({
          placedItems: items.map((item) =>
            item.instanceId === instanceId ? { ...item, gridX, gridZ } : item,
          ),
        });
        return true;
      },

      rotateItem(instanceId: string) {
        const items = get().placedItems;
        const exists = items.some((item) => item.instanceId === instanceId);
        if (!exists) return false;
        set({
          placedItems: items.map((item) =>
            item.instanceId === instanceId
              ? { ...item, rotation: ((item.rotation + 90) % 360) as RotationDeg }
              : item,
          ),
        });
        return true;
      },

      removeItem(instanceId: string) {
        set((state) => ({
          placedItems: state.placedItems.filter((item) => item.instanceId !== instanceId),
        }));
      },
    }),
    {
      name: STORAGE_KEYS.ROOM,
      storage: zustandStorage,
      partialize: (state) => ({
        placedItems: state.placedItems,
      }),
    },
  ),
);
