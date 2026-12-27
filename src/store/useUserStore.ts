import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  DEFAULT_FLOOR_ID,
  DEFAULT_OWNED_ITEM_IDS,
  DEFAULT_WALL_ID,
  ERGONOMIC_CHAIR_ID,
  PIXEL_MODE_ITEM_ID,
  getCatalogItem,
  getCosmeticItem,
  isFloorFinishId,
  isWallFinishId,
} from '../data/catalog.ts';
import {
  DEFAULT_ROOM_ID,
  ROOM_THEMES,
  getDefaultRoomItemIds,
  isRoomUnlockedForUser,
} from '../data/rooms.ts';
import { getNextStarterRoomTier } from '../lib/progression.ts';
import type {
  CameraMode,
  CharacterId,
  CharacterStyle,
  RenderStyle,
  RoomLevel,
  RoomPreset,
  RoomThemeId,
  SavedOutfit,
  StarterRoomTier,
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
  blushStyle: 'soft_peach',
  lipColor: 'default',
  eyeColor: 'default',
  frecklesEnabled: false,
  hatId: 'none',
  neckId: 'none',
};

export function normalizeCharacterStyle(raw?: Partial<CharacterStyle> | null): CharacterStyle {
  return {
    ...DEFAULT_CHARACTER_STYLE,
    ...(raw ?? {}),
  };
}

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
      notificationsEnabled: false,
      dailyGoalMinutes: 60,
      unlockedRooms: [DEFAULT_ROOM_ID],
      starterRoomTier: 0,
      renderStyle: 'flat3d',
      activeWeather: null,
      activePetId: DEFAULT_PET_ID,
      activeFloorId: DEFAULT_FLOOR_ID,
      activeWallId: DEFAULT_WALL_ID,
      roomPreset: DEFAULT_ROOM_PRESET,
      activeRoomId: DEFAULT_ROOM_ID,
      activeCharacterId: 'anime_girl',
      characterStyle: { ...DEFAULT_CHARACTER_STYLE },
      favoriteOutfits: [],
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

        set({
          coins: isDevAdmin ? state.coins : state.coins - price,
          ownedItemIds: nextOwned,
          pendingDeliveries: [],
          equippedChairId:
            itemId === ERGONOMIC_CHAIR_ID ? ERGONOMIC_CHAIR_ID : state.equippedChairId,
          activeWeather:
            cosmeticItem?.category === 'weather' && cosmeticItem.weatherType
              ? cosmeticItem.weatherType
              : state.activeWeather,
          activePetId:
            cosmeticItem?.category === 'pet' ? cosmeticItem.id : state.activePetId,
          activeFloorId:
            cosmeticItem?.category === 'floor_finish'
              ? cosmeticItem.id
              : state.activeFloorId,
          activeWallId:
            cosmeticItem?.category === 'wall_finish'
              ? cosmeticItem.id
              : state.activeWallId,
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

      setNotificationsEnabled(enabled: boolean) {
        set({ notificationsEnabled: enabled });
      },

      setDailyGoalMinutes(minutes: number) {
        if (!Number.isFinite(minutes)) return;
        const clamped = Math.max(15, Math.min(480, Math.round(minutes)));
        set({ dailyGoalMinutes: clamped });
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

      setActiveFloorId(floorId: string) {
        if (!isFloorFinishId(floorId)) return;
        const state = get();
        if (floorId !== DEFAULT_FLOOR_ID && !state.ownedItemIds.includes(floorId)) return;
        set({ activeFloorId: floorId });
      },

      setActiveWallId(wallId: string) {
        if (!isWallFinishId(wallId)) return;
        const state = get();
        if (wallId !== DEFAULT_WALL_ID && !state.ownedItemIds.includes(wallId)) return;
        set({ activeWallId: wallId });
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
        if (!isRoomUnlockedForUser(roomId, isAdmin, get().unlockedRooms)) return;
        set({ activeRoomId: roomId });
      },

      unlockRoom(roomId: RoomThemeId, roomLevel: RoomLevel) {
        const state = get();
        const isAdmin = selectIsAdmin(useAuthStore.getState());
        if (isRoomUnlockedForUser(roomId, isAdmin, state.unlockedRooms)) {
          set({ activeRoomId: roomId });
          return true;
        }
        const meta = ROOM_THEMES[roomId];
        if (!meta) return false;
        if (!isAdmin && (roomLevel < meta.requiredLevel || state.coins < meta.unlockPrice)) {
          return false;
        }
        const nextUnlocked = Array.from(new Set([...state.unlockedRooms, DEFAULT_ROOM_ID, roomId]));
        const nextOwned = Array.from(
          new Set([...state.ownedItemIds, ...getDefaultRoomItemIds(roomId)]),
        );
        set({
          coins: isAdmin ? state.coins : state.coins - meta.unlockPrice,
          unlockedRooms: nextUnlocked,
          ownedItemIds: nextOwned,
          activeRoomId: roomId,
        });
        return true;
      },

      expandStarterRoom(roomLevel: RoomLevel) {
        const state = get();
        const next = getNextStarterRoomTier(state.starterRoomTier);
        if (!next) return false;
        const isAdmin = selectIsAdmin(useAuthStore.getState());
        if (!isAdmin && (roomLevel < next.requiredLevel || state.coins < next.price)) {
          return false;
        }
        set({
          coins: isAdmin ? state.coins : state.coins - next.price,
          starterRoomTier: next.tier,
        });
        return true;
      },

      setActiveCharacterId(characterId: CharacterId) {
        set({ activeCharacterId: characterId });
      },

      setCharacterStyle(patch: Partial<CharacterStyle>) {
        set((state) => ({
          characterStyle: normalizeCharacterStyle({ ...state.characterStyle, ...patch }),
        }));
      },

      saveFavoriteOutfit(name: string, characterId: CharacterId, style: CharacterStyle) {
        const cleanName = name.trim().slice(0, 28) || `Look ${get().favoriteOutfits.length + 1}`;
        const outfit: SavedOutfit = {
          id: `outfit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: cleanName,
          characterId,
          style: normalizeCharacterStyle(style),
          createdAt: Date.now(),
        };
        set((state) => ({
          favoriteOutfits: [outfit, ...state.favoriteOutfits].slice(0, 8),
        }));
        return outfit;
      },

      removeFavoriteOutfit(outfitId: string) {
        set((state) => ({
          favoriteOutfits: state.favoriteOutfits.filter((o) => o.id !== outfitId),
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
        notificationsEnabled: state.notificationsEnabled,
        dailyGoalMinutes: state.dailyGoalMinutes,
        unlockedRooms: state.unlockedRooms,
        starterRoomTier: state.starterRoomTier,
        renderStyle: state.renderStyle,
        activeWeather: state.activeWeather,
        activePetId: state.activePetId,
        activeFloorId: state.activeFloorId,
        activeWallId: state.activeWallId,
        roomPreset: state.roomPreset,
        activeRoomId: state.activeRoomId,
        activeCharacterId: state.activeCharacterId,
        characterStyle: state.characterStyle,
        favoriteOutfits: state.favoriteOutfits,
        studyArc: state.studyArc,
        unlockedChapters: state.unlockedChapters,
        pendingDeliveries: state.pendingDeliveries,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
      }),
      merge: (persisted, current) => {
        const parsed = (persisted ?? {}) as Partial<UserStore>;
        const isAdmin = selectIsAdmin(useAuthStore.getState());
        const persistedRoom = parsed.activeRoomId ?? DEFAULT_ROOM_ID;
        const mergedUnlocked = Array.from(
          new Set<RoomThemeId>([
            DEFAULT_ROOM_ID,
            ...(Array.isArray(parsed.unlockedRooms) ? parsed.unlockedRooms : []),
          ]),
        );
        const safeRoomId = isRoomUnlockedForUser(persistedRoom, isAdmin, mergedUnlocked)
          ? persistedRoom
          : DEFAULT_ROOM_ID;
        const rawTier = Number(parsed.starterRoomTier ?? 0);
        const safeTier: StarterRoomTier =
          rawTier === 2 ? 2 : rawTier === 1 ? 1 : 0;
        const rawGoal = Number(parsed.dailyGoalMinutes ?? 60);
        const safeGoal = Number.isFinite(rawGoal)
          ? Math.max(15, Math.min(480, Math.round(rawGoal)))
          : 60;
        const unlockedDefaultItems = mergedUnlocked.flatMap((roomId) =>
          getDefaultRoomItemIds(roomId),
        );
        const mergedOwned = Array.from(
          new Set([
            ...DEFAULT_OWNED_ITEM_IDS,
            ...unlockedDefaultItems,
            ...(Array.isArray(parsed.ownedItemIds) ? parsed.ownedItemIds : []),
          ]),
        );
        const safeFloorId =
          typeof parsed.activeFloorId === 'string' &&
          isFloorFinishId(parsed.activeFloorId) &&
          mergedOwned.includes(parsed.activeFloorId)
            ? parsed.activeFloorId
            : DEFAULT_FLOOR_ID;
        const safeWallId =
          typeof parsed.activeWallId === 'string' &&
          isWallFinishId(parsed.activeWallId) &&
          mergedOwned.includes(parsed.activeWallId)
            ? parsed.activeWallId
            : DEFAULT_WALL_ID;
        const safeStyle = normalizeCharacterStyle(parsed.characterStyle);
        const safeFavorites = Array.isArray(parsed.favoriteOutfits)
          ? parsed.favoriteOutfits
              .filter((o): o is SavedOutfit => Boolean(o && typeof o.id === 'string'))
              .map((o) => ({ ...o, style: normalizeCharacterStyle(o.style) }))
              .slice(0, 8)
          : [];
        return {
          ...current,
          ...parsed,
          ownedItemIds: mergedOwned,
          dailyGoalMinutes: safeGoal,
          unlockedRooms: mergedUnlocked,
          starterRoomTier: safeTier,
          activeRoomId: safeRoomId,
          activeFloorId: safeFloorId,
          activeWallId: safeWallId,
          characterStyle: safeStyle,
          favoriteOutfits: safeFavorites,
        };
      },
    },
  ),
);
