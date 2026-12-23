import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ERGONOMIC_CHAIR_ID, getCatalogItem } from '../data/catalog.ts';
import type { CameraMode, TimeOfDay, UserStore } from '../types/loftin.ts';
import { STORAGE_KEYS, zustandStorage } from '../services/storage.ts';

export const useUserStore = create<UserStore>()(
  persist(
    (set, get) => ({
      coins: 50,
      ownedItemIds: [],
      equippedChairId: null,
      atmosphereLock: null,
      focusCamera: 'lockin',
      batterySaver: false,
      renderStyle: 'flat3d',

      addCoins(amount: number) {
        if (!Number.isFinite(amount) || amount === 0) return;
        const delta = Math.floor(amount);
        if (delta === 0) return;
        set((state) => ({ coins: Math.max(0, state.coins + delta) }));
      },

      buyItem(itemId: string) {
        const state = get();
        const catalogItem = getCatalogItem(itemId);
        if (!catalogItem) return false;
        if (state.ownedItemIds.includes(itemId)) return false;
        if (state.coins < catalogItem.price) return false;

        set({
          coins: state.coins - catalogItem.price,
          ownedItemIds: [...state.ownedItemIds, itemId],
          equippedChairId:
            itemId === ERGONOMIC_CHAIR_ID ? ERGONOMIC_CHAIR_ID : state.equippedChairId,
        });
        return true;
      },

      setAtmosphereLock(time: TimeOfDay | null) {
        set({ atmosphereLock: time });
      },

      setFocusCamera(mode: CameraMode) {
        set({ focusCamera: mode });
      },

      toggleBatterySaver() {
        set((state) => ({ batterySaver: !state.batterySaver }));
      },
    }),
    {
      name: STORAGE_KEYS.USER,
      storage: zustandStorage,
      partialize: (state) => ({
        coins: state.coins,
        ownedItemIds: state.ownedItemIds,
        equippedChairId: state.equippedChairId,
        atmosphereLock: state.atmosphereLock,
        focusCamera: state.focusCamera,
        batterySaver: state.batterySaver,
        renderStyle: state.renderStyle,
      }),
    },
  ),
);
