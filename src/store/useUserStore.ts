import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  ERGONOMIC_CHAIR_ID,
  PIXEL_MODE_ITEM_ID,
  getCatalogItem,
  getCosmeticItem,
} from '../data/catalog.ts';
import type {
  CameraMode,
  CharacterId,
  CharacterStyle,
  RenderStyle,
  RoomPreset,
  RoomThemeId,
  TimeOfDay,
  UserStore,
  WeatherType,
} from '../types/loftin.ts';
import { STORAGE_KEYS, zustandStorage } from '../services/storage.ts';
import { useAuthStore } from './useAuthStore.ts';

export const DEFAULT_CHARACTER_STYLE: CharacterStyle = {
  sweaterTint: '#FFFFFF',
  hairTint: '#FFFFFF',
  glassesEnabled: true,
  glassesColor: '#AE96E3',
};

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
      activeWeather: null,
      activePetId: 'pet_cat',
      roomPreset: 'showcase',
      activeRoomId: 'walnut_studio',
      activeCharacterId: 'anime_girl',
      characterStyle: { ...DEFAULT_CHARACTER_STYLE },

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
        const isAdmin = useAuthStore.getState().currentUser?.role === 'admin';
        if (price === undefined || (!isAdmin && state.coins < price)) return false;

        const nextOwned = [...state.ownedItemIds, itemId];

        set({
          coins: isAdmin ? state.coins : state.coins - price,
          ownedItemIds: nextOwned,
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
      }),
    },
  ),
);
