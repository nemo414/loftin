import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { canPlaceItem } from '../lib/gridUtils.ts';
import type { CameraMode, PlacedItem, RoomStore, RotationDeg } from '../types/loftin.ts';
import { STORAGE_KEYS, zustandStorage } from '../services/storage.ts';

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
        if (!canPlaceItem(item, items)) {
          return false;
        }
        set({ placedItems: [...items, item] });
        return true;
      },

      moveItem(instanceId: string, gridX: number, gridZ: number) {
        const items = get().placedItems;
        const target = items.find((item) => item.instanceId === instanceId);
        if (!target) return false;

        const candidate: PlacedItem = { ...target, gridX, gridZ };
        if (!canPlaceItem(candidate, items, instanceId)) {
          return false;
        }

        set({
          placedItems: items.map((item) =>
            item.instanceId === instanceId ? candidate : item,
          ),
        });
        return true;
      },

      rotateItem(instanceId: string) {
        const items = get().placedItems;
        const target = items.find((item) => item.instanceId === instanceId);
        if (!target) return false;

        const nextRotation = ((target.rotation + 90) % 360) as RotationDeg;
        const candidate: PlacedItem = { ...target, rotation: nextRotation };
        if (!canPlaceItem(candidate, items, instanceId)) {
          return false;
        }

        set({
          placedItems: items.map((item) =>
            item.instanceId === instanceId ? candidate : item,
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
