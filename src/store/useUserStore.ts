import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  EXTRA_ROOM_SLOT_COINS,
  MAX_NON_PRO_ROOM_SLOTS,
  getExpansionTier,
  getMaxRoomSlots,
  getPetCoatVariant,
  isValidRoomGridSize,
  normalizeRoomGridSize,
} from '../config/economy.ts';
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
  PetCoatId,
  PixelPreset,
  PixelScale,
  RenderStyle,
  RoomGridSize,
  RoomLevel,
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

const DEFAULT_PET_ID: string | null = null;

function buildDefaultQuantities(ownedIds: readonly string[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const id of ownedIds) {
    map[id] = Math.max(1, map[id] ?? 0);
  }
  return map;
}

export function getOwnedItemQuantity(
  ownedItemIds: readonly string[],
  itemQuantities: Record<string, number> | undefined,
  itemId: string,
): number {
  const q = itemQuantities?.[itemId];
  if (typeof q === 'number' && Number.isFinite(q) && q > 0) {
    return Math.floor(q);
  }
  return ownedItemIds.includes(itemId) ? 1 : 0;
}

export const useUserStore = create<UserStore>()(
  persist(
    (set, get) => ({
      coins: 50,
      ownedItemIds: [...DEFAULT_OWNED_ITEM_IDS],
      itemQuantities: buildDefaultQuantities(DEFAULT_OWNED_ITEM_IDS),
      equippedChairId: null,
      atmosphereLock: null,
      focusCamera: 'lockin',
      batterySaver: false,
      showCharacter: true,
      isCameraLocked: false,
      notificationsEnabled: false,
      dailyGoalMinutes: 60,
      unlockedRooms: [DEFAULT_ROOM_ID],
      starterRoomTier: 0,
      maxUnlockedGridSize: 8,
      extraRoomSlots: 0,
      isPro: false,
      ownedPetCoats: ['cream_calico'],
      renderStyle: 'flat3d',
      pixelPreset: 'diorama',
      pixelScale: 3,
      activeWeather: null,
      activePetId: DEFAULT_PET_ID,
      activeFloorId: DEFAULT_FLOOR_ID,
      activeWallId: DEFAULT_WALL_ID,
      activeRoomId: DEFAULT_ROOM_ID,
      activeCharacterId: 'vroid_student',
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
        const catalogItem = getCatalogItem(itemId);
        const cosmeticItem = getCosmeticItem(itemId);
        const price = catalogItem?.price ?? cosmeticItem?.price;
        if (price === undefined) return false;

        // Cosmetics and Ergonomic Chair are 1-time unlocks; placeable catalog items can be bought multiple times
        const isOneTimeOnly = Boolean(cosmeticItem) || itemId === ERGONOMIC_CHAIR_ID;
        if (isOneTimeOnly && state.ownedItemIds.includes(itemId)) return false;

        const isDevAdmin = selectIsAdmin(useAuthStore.getState());
        if (!isDevAdmin && state.coins < price) return false;

        const nextOwned = state.ownedItemIds.includes(itemId)
          ? state.ownedItemIds
          : [...state.ownedItemIds, itemId];
        const prevQty = getOwnedItemQuantity(state.ownedItemIds, state.itemQuantities, itemId);
        const nextQuantities: Record<string, number> = {
          ...(state.itemQuantities ?? {}),
          [itemId]: isOneTimeOnly ? 1 : prevQty + 1,
        };

        set({
          coins: isDevAdmin ? state.coins : state.coins - price,
          ownedItemIds: nextOwned,
          itemQuantities: nextQuantities,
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

      toggleShowCharacter() {
        set((state) => ({ showCharacter: !(state.showCharacter ?? true) }));
      },

      toggleCameraLocked() {
        set((state) => ({ isCameraLocked: !(state.isCameraLocked ?? false) }));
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

      setPixelPreset(preset: PixelPreset) {
        set({ pixelPreset: preset });
      },

      setPixelScale(scale: PixelScale) {
        set({ pixelScale: scale });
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
        if (!state.ownedItemIds.includes(petId)) return;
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
        const nextGridSize = normalizeRoomGridSize(Math.max(state.maxUnlockedGridSize, next.cols));
        set({
          coins: isAdmin ? state.coins : state.coins - next.price,
          starterRoomTier: next.tier,
          maxUnlockedGridSize: nextGridSize,
        });
        return true;
      },

      unlockGridSize(size: RoomGridSize) {
        if (!isValidRoomGridSize(size)) return false;
        const state = get();
        if (size <= state.maxUnlockedGridSize) return true;
        const tier = getExpansionTier(size);
        const isAdmin = selectIsAdmin(useAuthStore.getState());
        if (!isAdmin && state.coins < tier.priceCoins) return false;
        const nextTier: StarterRoomTier =
          size >= 12 ? 2 : size >= 10 ? 1 : state.starterRoomTier;
        set({
          coins: isAdmin ? state.coins : state.coins - tier.priceCoins,
          maxUnlockedGridSize: size,
          starterRoomTier: nextTier,
        });
        return true;
      },

      buyExtraRoomSlot() {
        const state = get();
        const isAdmin = selectIsAdmin(useAuthStore.getState());
        if (state.isPro || isAdmin) return false;
        const currentMax = getMaxRoomSlots({
          isPro: state.isPro,
          extraRoomSlots: state.extraRoomSlots,
          isAdmin,
        });
        if (currentMax >= MAX_NON_PRO_ROOM_SLOTS) return false;
        if (state.coins < EXTRA_ROOM_SLOT_COINS) return false;
        set({
          coins: state.coins - EXTRA_ROOM_SLOT_COINS,
          extraRoomSlots: state.extraRoomSlots + 1,
        });
        return true;
      },

      buyPetCoat(coatId: PetCoatId) {
        const state = get();
        if (state.ownedPetCoats.includes(coatId)) return true;
        const variant = getPetCoatVariant(coatId);
        const isAdmin = selectIsAdmin(useAuthStore.getState());
        if (state.isPro && variant.proIncluded) {
          set({ ownedPetCoats: [...state.ownedPetCoats, coatId] });
          return true;
        }
        if (!isAdmin && state.coins < variant.priceCoins) return false;
        set({
          coins: isAdmin ? state.coins : state.coins - variant.priceCoins,
          ownedPetCoats: [...state.ownedPetCoats, coatId],
        });
        return true;
      },

      setIsPro(isPro: boolean) {
        set({ isPro });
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
        itemQuantities: state.itemQuantities,
        equippedChairId: state.equippedChairId,
        atmosphereLock: state.atmosphereLock,
        focusCamera: state.focusCamera,
        batterySaver: state.batterySaver,
        notificationsEnabled: state.notificationsEnabled,
        dailyGoalMinutes: state.dailyGoalMinutes,
        unlockedRooms: state.unlockedRooms,
        starterRoomTier: state.starterRoomTier,
        maxUnlockedGridSize: state.maxUnlockedGridSize,
        extraRoomSlots: state.extraRoomSlots,
        isPro: state.isPro,
        ownedPetCoats: state.ownedPetCoats,
        renderStyle: state.renderStyle,
        activeWeather: state.activeWeather,
        activePetId: state.activePetId,
        activeFloorId: state.activeFloorId,
        activeWallId: state.activeWallId,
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
        const mergedUnlocked: RoomThemeId[] = [DEFAULT_ROOM_ID];
        const safeRoomId: RoomThemeId = DEFAULT_ROOM_ID;
        const rawTier = Number(parsed.starterRoomTier ?? 0);
        const safeTier: StarterRoomTier =
          rawTier === 2 ? 2 : rawTier === 1 ? 1 : 0;
        const legacySize = safeTier === 2 ? 12 : safeTier === 1 ? 10 : 8;
        const rawGridSize = Number(parsed.maxUnlockedGridSize ?? legacySize);
        const safeMaxGridSize = normalizeRoomGridSize(Math.max(legacySize, rawGridSize));
        const safeExtraSlots = Math.max(0, Math.min(4, Math.floor(Number(parsed.extraRoomSlots ?? 0))));
        const safeIsPro = Boolean(parsed.isPro);
        const safePetCoats: PetCoatId[] = Array.from(
          new Set<PetCoatId>([
            'cream_calico',
            ...(Array.isArray(parsed.ownedPetCoats) ? parsed.ownedPetCoats : []),
          ]),
        );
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
              .map((o) => ({
                ...o,
                characterId: 'vroid_student' as CharacterId,
                style: normalizeCharacterStyle(o.style),
              }))
              .slice(0, 8)
          : [];
        const mergedQuantities: Record<string, number> = buildDefaultQuantities(mergedOwned);
        if (parsed.itemQuantities && typeof parsed.itemQuantities === 'object') {
          for (const [id, qty] of Object.entries(parsed.itemQuantities)) {
            if (typeof qty === 'number' && Number.isFinite(qty) && qty >= 1) {
              mergedQuantities[id] = Math.max(mergedQuantities[id] ?? 1, Math.floor(qty));
            }
          }
        }
        const safePixelPreset: PixelPreset =
          parsed.pixelPreset === 'diorama' || parsed.pixelPreset === 'kairosoft'
            ? parsed.pixelPreset
            : 'diorama';
        const safePixelScale: PixelScale =
          parsed.pixelScale === 2 || parsed.pixelScale === 3 || parsed.pixelScale === 4
            ? parsed.pixelScale
            : 3;
        return {
          ...current,
          ...parsed,
          activeCharacterId: 'vroid_student',
          ownedItemIds: mergedOwned,
          itemQuantities: mergedQuantities,
          dailyGoalMinutes: safeGoal,
          unlockedRooms: mergedUnlocked,
          starterRoomTier: safeTier,
          maxUnlockedGridSize: safeMaxGridSize,
          extraRoomSlots: safeExtraSlots,
          isPro: safeIsPro,
          ownedPetCoats: safePetCoats,
          activeRoomId: safeRoomId,
          activeFloorId: safeFloorId,
          activeWallId: safeWallId,
          characterStyle: safeStyle,
          favoriteOutfits: safeFavorites,
          pixelPreset: safePixelPreset,
          pixelScale: safePixelScale,
          showCharacter: typeof parsed.showCharacter === 'boolean' ? parsed.showCharacter : true,
          isCameraLocked: typeof parsed.isCameraLocked === 'boolean' ? parsed.isCameraLocked : false,
        };
      },
    },
  ),
);
