import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  DEFAULT_OWNED_ITEM_IDS,
  ERGONOMIC_CHAIR_ID,
  PIXEL_MODE_ITEM_ID,
  getCatalogItem,
  getCosmeticItem,
} from '../data/catalog.ts';
import { DEFAULT_ROOM_ID, isRoomUnlockedForUser } from '../data/rooms.ts';
import type {
  CameraMode,
  CharacterId,
  CharacterStyle,
  RenderStyle,
  RoomPreset,
  RoomThemeId,
  StudyArcId,
  TimeOfDay,
  UserStore,
  WeatherType,
} from '../types/loftin.ts';
import { STORAGE_KEYS, zustandStorage } from '../services/storage.ts';
import { selectIsAdmin, useAuthStore } from './useAuthStore.ts';

export const DEFAULT_CHARACTER_STYLE: CharacterStyle = {
  sweaterTint: '#FFFFFF',
  hairTint: '#FFFFFF',
  glassesEnabled: true,
  glassesColor: '#AE96E3',
};

const DEFAULT_ROOM_PRESET: RoomPreset = 'starter';
const DEFAULT_PET_ID: string | null = null;

export const useUserStore = create<UserStore>()(
  persist(
    (set, get) => ({
      coins: 50,
      ownedItemIds: [...DEFAULT_OWNED_ITEM_IDS],
      equippedChairId: null,
      atmosphereLock: null,
      focusCamera: 'lockin',
      batterySaver: false,
      renderStyle: 'flat3d',
      activeWeather: null,
      activePetId: DEFAULT_PET_ID,
      roomPreset: DEFAULT_ROOM_PRESET,
      activeRoomId: DEFAULT_ROOM_ID,
      activeCharacterId: 'anime_girl',
      characterStyle: { ...DEFAULT_CHARACTER_STYLE },
      studyArc: 'exam',
      unlockedChapters: [],
      pendingDeliveries: [],
      hasCompletedOnboarding: false,

      addCoins(amount: number) {
        if (!Number.isFinite(amount) || amount === 0) return;
        const delta = Math.floor(amount);
        if (delta === 0) return;
        set((state) => ({ coins: Math.max(0, state.coins + delta) }));
      },

      buyItem(itemId: string) {
        const state = get();
        if (state.ownedItemIds.includes(itemId)) return false;

        const catalogItem = getCatalogItem(itemId);
        const cosmeticItem = getCosmeticItem(itemId);
        const price = catalogItem?.price ?? cosmeticItem?.price;
        const isDevAdmin = selectIsAdmin(useAuthStore.getState());
        if (price === undefined || (!isDevAdmin && state.coins < price)) return false;

        const nextOwned = [...state.ownedItemIds, itemId];
        const shouldQueueDelivery =
          catalogItem !== undefined && itemId !== ERGONOMIC_CHAIR_ID;
        const nextDeliveries = shouldQueueDelivery
          ? [...state.pendingDeliveries, { itemId, orderedAt: Date.now() }]
          : state.pendingDeliveries;

        set({
          coins: isDevAdmin ? state.coins : state.coins - price,
          ownedItemIds: nextOwned,
          pendingDeliveries: nextDeliveries,
          equippedChairId:
            itemId === ERGONOMIC_CHAIR_ID ? ERGONOMIC_CHAIR_ID : state.equippedChairId,
          activeWeather:
            cosmeticItem?.category === 'weather' && cosmeticItem.weatherType
              ? cosmeticItem.weatherType
              : state.activeWeather,
          activePetId:
            cosmeticItem?.category === 'pet' ? cosmeticItem.id : state.activePetId,
          renderStyle:
            itemId === PIXEL_MODE_ITEM_ID ? 'pixel' : state.renderStyle,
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

      setRenderStyle(style: RenderStyle) {
        if (style === 'pixel' && !get().ownedItemIds.includes(PIXEL_MODE_ITEM_ID)) {
          return;
        }
        set({ renderStyle: style });
      },

      setActiveWeather(weather: WeatherType | null) {
        if (weather === null) {
          set({ activeWeather: null });
          return;
        }
        const weatherItemId = `weather_${weather}`;
        if (!get().ownedItemIds.includes(weatherItemId)) return;
        set({ activeWeather: weather });
      },

      setActivePetId(petId: string | null) {
        if (petId === null) {
          set({ activePetId: null });
          return;
        }
        const state = get();
        // In showcase mode, allow previewing Mochi the Persian Cat freely; in starter mode require ownership.
        const allowed =
          state.ownedItemIds.includes(petId) ||
          (state.roomPreset === 'showcase' && petId === 'pet_cat');
        if (!allowed) return;
        set({ activePetId: petId });
      },

      setRoomPreset(preset: RoomPreset) {
        const state = get();
        const nextPet =
          preset === 'starter' &&
          state.activePetId &&
          !state.ownedItemIds.includes(state.activePetId)
            ? null
            : preset === 'showcase' && state.activePetId === null
              ? 'pet_cat'
              : state.activePetId;
        set({ roomPreset: preset, activePetId: nextPet });
      },

      setActiveRoomId(roomId: RoomThemeId) {
        const isAdmin = selectIsAdmin(useAuthStore.getState());
        if (!isRoomUnlockedForUser(roomId, isAdmin)) return;
        set({ activeRoomId: roomId });
      },

      setActiveCharacterId(characterId: CharacterId) {
        set({ activeCharacterId: characterId });
      },

      setCharacterStyle(patch: Partial<CharacterStyle>) {
        set((state) => ({
          characterStyle: { ...state.characterStyle, ...patch },
        }));
      },

      setStudyArc(arc: StudyArcId) {
        set({ studyArc: arc });
      },

      unlockChapter(chapterId: string) {
        set((state) =>
          state.unlockedChapters.includes(chapterId)
            ? state
            : { unlockedChapters: [...state.unlockedChapters, chapterId] },
        );
      },

      unboxDelivery(itemId: string) {
        set((state) => ({
          pendingDeliveries: state.pendingDeliveries.filter((d) => d.itemId !== itemId),
        }));
      },

      completeOnboarding() {
        set({ hasCompletedOnboarding: true });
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
        activeWeather: state.activeWeather,
        activePetId: state.activePetId,
        roomPreset: state.roomPreset,
        activeRoomId: state.activeRoomId,
        activeCharacterId: state.activeCharacterId,
        characterStyle: state.characterStyle,
        studyArc: state.studyArc,
        unlockedChapters: state.unlockedChapters,
        pendingDeliveries: state.pendingDeliveries,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
      }),
      merge: (persisted, current) => {
        const parsed = (persisted ?? {}) as Partial<UserStore>;
        const isAdmin = selectIsAdmin(useAuthStore.getState());
        const persistedRoom = parsed.activeRoomId ?? DEFAULT_ROOM_ID;
        const safeRoomId = isRoomUnlockedForUser(persistedRoom, isAdmin)
          ? persistedRoom
          : DEFAULT_ROOM_ID;
        const mergedOwned = Array.from(
          new Set([
            ...DEFAULT_OWNED_ITEM_IDS,
            ...(Array.isArray(parsed.ownedItemIds) ? parsed.ownedItemIds : []),
          ]),
        );
        return {
          ...current,
          ...parsed,
          ownedItemIds: mergedOwned,
          activeRoomId: safeRoomId,
        };
      },
    },
  ),
);
