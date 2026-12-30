import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  MAX_FLOORS_PER_ROOM,
  getFloorUnlockPrice,
  getMaxRoomSlots,
  isValidRoomGridSize,
  normalizeRoomGridSize,
} from '../config/economy.ts';
import {
  CATALOG_BY_ID,
  DEFAULT_FLOOR_ID,
  DEFAULT_WALL_ID,
  STARTER_CHAIR_ID,
  STARTER_DESK_ID,
  STARTER_WINDOW_ID,
  isFloorFinishId,
  isWallFinishId,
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
  RoomFloor,
  RoomGridSize,
  RoomPetConfig,
  RoomSlot,
  RoomStore,
  RoomThemeId,
  RotationDeg,
  TimeOfDay,
  WallId,
} from '../types/loftin.ts';
import { STORAGE_KEYS, zustandStorage } from '../services/storage.ts';
import { selectIsAdmin, useAuthStore } from './useAuthStore.ts';
import { useUserStore } from './useUserStore.ts';

export { DEFAULT_ROOM_ITEMS, DEFAULT_STARTER_ITEMS, getDefaultRoomItemIds };

export const DEFAULT_ROOM_SLOT_ID = 'room_main';
const STARTER_FURNITURE_VERSION = 5;

export const DEFAULT_ROOM_PET_CONFIG: RoomPetConfig = {
  enabled: false,
  name: 'Mochi',
  coatId: 'cream_calico',
};

function createDefaultRoomItems(roomId: RoomThemeId): PlacedItem[] {
  return (DEFAULT_ROOM_ITEMS[roomId] ?? DEFAULT_STARTER_ITEMS).map((item) => ({ ...item }));
}

function createRoomSlotObject(overrides: Partial<RoomSlot> = {}): RoomSlot {
  const userState = useUserStore.getState();
  return {
    id: overrides.id ?? `room_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: overrides.name ?? 'My Study Room',
    gridSize: overrides.gridSize ?? 8,
    floorFinishId: overrides.floorFinishId ?? userState.activeFloorId ?? DEFAULT_FLOOR_ID,
    wallFinishId: overrides.wallFinishId ?? userState.activeWallId ?? DEFAULT_WALL_ID,
    timeAtmosphereOverride: overrides.timeAtmosphereOverride ?? null,
    placedItems: (overrides.placedItems ?? createDefaultRoomItems('starter_room')).map((i) => ({
      ...i,
    })),
    petConfig: {
      ...DEFAULT_ROOM_PET_CONFIG,
      ...(overrides.petConfig ?? {}),
    },
    updatedAt: overrides.updatedAt ?? Date.now(),
  };
}

function normalizeRoomItems(items: PlacedItem[]): PlacedItem[] {
  return items
    .filter((item) => Boolean(CATALOG_BY_ID[item.itemId]))
    .map((item) => {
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

function resolveRoomId(roomId?: RoomThemeId): RoomThemeId {
  return roomId ?? useUserStore.getState().activeRoomId ?? 'starter_room';
}

export function selectActiveRoomSlot(state: Pick<RoomStore, 'rooms' | 'activeRoomSlotId'>): RoomSlot {
  return (
    state.rooms.find((r) => r.id === state.activeRoomSlotId) ??
    state.rooms[0] ??
    createRoomSlotObject({ id: DEFAULT_ROOM_SLOT_ID })
  );
}

function resolveActiveBounds(state: Pick<RoomStore, 'rooms' | 'activeRoomSlotId'>, roomId: RoomThemeId) {
  const activeSlot = selectActiveRoomSlot(state);
  const effectiveSize = Math.max(8, Math.min(50, activeSlot.gridSize || 8));
  return getRoomGridBounds(roomId, effectiveSize);
}

export function getSlotFloors(slot: RoomSlot): RoomFloor[] {
  if (Array.isArray(slot.floors) && slot.floors.length > 0) {
    return slot.floors;
  }
  return [
    {
      level: 1,
      name: 'Lantai 1',
      floorFinishId: slot.floorFinishId,
      wallFinishId: slot.wallFinishId,
      placedItems: slot.placedItems,
    },
  ];
}

function updateActiveSlotItems(
  state: RoomStore,
  targetRoom: RoomThemeId,
  nextItems: PlacedItem[],
): Pick<RoomStore, 'rooms' | 'placedItemsByRoom'> {
  const now = Date.now();
  const nextRooms = state.rooms.map((slot) => {
    if (slot.id !== state.activeRoomSlotId) return slot;
    const activeLevel = slot.activeFloorLevel ?? 1;
    const floors = getSlotFloors(slot).map((f) =>
      f.level === activeLevel ? { ...f, placedItems: nextItems } : f,
    );
    return {
      ...slot,
      placedItems: nextItems,
      floors,
      activeFloorLevel: activeLevel,
      updatedAt: now,
    };
  });
  return {
    rooms: nextRooms,
    placedItemsByRoom: {
      ...state.placedItemsByRoom,
      [targetRoom]: nextItems,
    },
  };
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

    return {
      starter_room: starterItems,
    };
  }

  if (Array.isArray(parsed.placedItems)) {
    return {
      starter_room: normalizeRoomItems(parsed.placedItems),
    };
  }

  return {
    starter_room: createDefaultRoomItems('starter_room'),
  };
}

function migratePersistedRoomSlots(
  persisted: unknown,
  fallbackItems: PlacedItem[],
): { rooms: RoomSlot[]; activeRoomSlotId: string } {
  const parsed = (persisted ?? {}) as {
    rooms?: Partial<RoomSlot>[];
    activeRoomSlotId?: string;
  };

  if (Array.isArray(parsed.rooms) && parsed.rooms.length > 0) {
    const normalized: RoomSlot[] = parsed.rooms
      .filter((r): r is Partial<RoomSlot> => Boolean(r && typeof r.id === 'string'))
      .map((r, idx) => ({
        id: r.id!,
        name: typeof r.name === 'string' && r.name.trim() ? r.name.trim().slice(0, 32) : `Room ${idx + 1}`,
        gridSize: normalizeRoomGridSize(Number(r.gridSize ?? 8)),
        floorFinishId:
          typeof r.floorFinishId === 'string' && isFloorFinishId(r.floorFinishId)
            ? r.floorFinishId
            : DEFAULT_FLOOR_ID,
        wallFinishId:
          typeof r.wallFinishId === 'string' && isWallFinishId(r.wallFinishId)
            ? r.wallFinishId
            : DEFAULT_WALL_ID,
        timeAtmosphereOverride: r.timeAtmosphereOverride ?? null,
        placedItems: Array.isArray(r.placedItems)
          ? normalizeRoomItems(r.placedItems)
          : createDefaultRoomItems('starter_room'),
        petConfig: {
          ...DEFAULT_ROOM_PET_CONFIG,
          ...(r.petConfig ?? {}),
        },
        updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : Date.now(),
      }));

    if (normalized.length > 0) {
      const activeId =
        typeof parsed.activeRoomSlotId === 'string' &&
        normalized.some((s) => s.id === parsed.activeRoomSlotId)
          ? parsed.activeRoomSlotId
          : normalized[0].id;
      return { rooms: normalized, activeRoomSlotId: activeId };
    }
  }

  const userState = useUserStore.getState();
  const initialSize = normalizeRoomGridSize(
    userState.maxUnlockedGridSize ??
      (userState.starterRoomTier === 2 ? 12 : userState.starterRoomTier === 1 ? 10 : 8),
  );
  const defaultSlot: RoomSlot = {
    id: DEFAULT_ROOM_SLOT_ID,
    name: 'My Study Room',
    gridSize: initialSize,
    floorFinishId: userState.activeFloorId ?? DEFAULT_FLOOR_ID,
    wallFinishId: userState.activeWallId ?? DEFAULT_WALL_ID,
    timeAtmosphereOverride: null,
    placedItems: fallbackItems,
    petConfig: {
      enabled: Boolean(userState.activePetId),
      name: 'Mochi',
      coatId: 'cream_calico',
    },
    updatedAt: Date.now(),
  };

  return { rooms: [defaultSlot], activeRoomSlotId: DEFAULT_ROOM_SLOT_ID };
}

const initialDefaultItems = createDefaultRoomItems('starter_room');

export const useRoomStore = create<RoomStore>()(
  persist(
    (set, get) => ({
      cameraMode: 'isometric',
      isEditMode: false,
      rooms: [
        {
          id: DEFAULT_ROOM_SLOT_ID,
          name: 'My Study Room',
          gridSize: 8,
          floorFinishId: DEFAULT_FLOOR_ID,
          wallFinishId: DEFAULT_WALL_ID,
          timeAtmosphereOverride: null,
          placedItems: initialDefaultItems,
          petConfig: { ...DEFAULT_ROOM_PET_CONFIG },
          updatedAt: Date.now(),
        },
      ],
      activeRoomSlotId: DEFAULT_ROOM_SLOT_ID,
      placedItemsByRoom: {
        starter_room: initialDefaultItems,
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

      createRoomSlot(name?: string, gridSize: RoomGridSize = 8) {
        const state = get();
        const userState = useUserStore.getState();
        const isAdmin = selectIsAdmin(useAuthStore.getState());
        const cap = getMaxRoomSlots({
          isPro: userState.isPro,
          extraRoomSlots: userState.extraRoomSlots,
          isAdmin,
        });
        if (state.rooms.length >= cap) return null;

        const safeSize =
          isAdmin || gridSize <= userState.maxUnlockedGridSize
            ? normalizeRoomGridSize(gridSize)
            : 8;
        const cleanName =
          name?.trim().slice(0, 32) || `Study Room ${state.rooms.length + 1}`;
        const slot = createRoomSlotObject({
          name: cleanName,
          gridSize: safeSize,
          floorFinishId: DEFAULT_FLOOR_ID,
          wallFinishId: DEFAULT_WALL_ID,
          placedItems: createDefaultRoomItems('starter_room'),
        });

        set({
          rooms: [...state.rooms, slot],
          activeRoomSlotId: slot.id,
          placedItemsByRoom: {
            ...state.placedItemsByRoom,
            starter_room: slot.placedItems,
          },
        });
        useUserStore.setState({
          activeFloorId: slot.floorFinishId,
          activeWallId: slot.wallFinishId,
        });
        return slot;
      },

      renameRoomSlot(slotId: string, name: string) {
        const clean = name.trim().slice(0, 32);
        if (!clean) return false;
        const state = get();
        if (!state.rooms.some((r) => r.id === slotId)) return false;
        set({
          rooms: state.rooms.map((r) =>
            r.id === slotId ? { ...r, name: clean, updatedAt: Date.now() } : r,
          ),
        });
        return true;
      },

      switchRoomSlot(slotId: string) {
        const state = get();
        const target = state.rooms.find((r) => r.id === slotId);
        if (!target) return false;
        set({
          activeRoomSlotId: target.id,
          placedItemsByRoom: {
            ...state.placedItemsByRoom,
            starter_room: target.placedItems,
          },
        });
        useUserStore.setState({
          activeFloorId: target.floorFinishId,
          activeWallId: target.wallFinishId,
          activePetId: target.petConfig.enabled
            ? (useUserStore.getState().activePetId ?? 'pet_cat')
            : null,
        });
        return true;
      },

      duplicateRoomSlot(slotId: string) {
        const state = get();
        const source = state.rooms.find((r) => r.id === slotId);
        if (!source) return null;
        const userState = useUserStore.getState();
        const isAdmin = selectIsAdmin(useAuthStore.getState());
        const cap = getMaxRoomSlots({
          isPro: userState.isPro,
          extraRoomSlots: userState.extraRoomSlots,
          isAdmin,
        });
        if (state.rooms.length >= cap) return null;

        const copy = createRoomSlotObject({
          name: `${source.name.slice(0, 26)} Copy`,
          gridSize: source.gridSize,
          floorFinishId: source.floorFinishId,
          wallFinishId: source.wallFinishId,
          timeAtmosphereOverride: source.timeAtmosphereOverride ?? null,
          placedItems: source.placedItems.map((i) => ({ ...i })),
          petConfig: { ...source.petConfig },
        });
        set({
          rooms: [...state.rooms, copy],
          activeRoomSlotId: copy.id,
          placedItemsByRoom: {
            ...state.placedItemsByRoom,
            starter_room: copy.placedItems,
          },
        });
        useUserStore.setState({
          activeFloorId: copy.floorFinishId,
          activeWallId: copy.wallFinishId,
        });
        return copy;
      },

      deleteRoomSlot(slotId: string) {
        const state = get();
        if (state.rooms.length <= 1) return false;
        if (!state.rooms.some((r) => r.id === slotId)) return false;

        const remaining = state.rooms.filter((r) => r.id !== slotId);
        const nextActive =
          state.activeRoomSlotId === slotId
            ? remaining[0]
            : remaining.find((r) => r.id === state.activeRoomSlotId) ?? remaining[0];

        set({
          rooms: remaining,
          activeRoomSlotId: nextActive.id,
          placedItemsByRoom: {
            ...state.placedItemsByRoom,
            starter_room: nextActive.placedItems,
          },
        });
        useUserStore.setState({
          activeFloorId: nextActive.floorFinishId,
          activeWallId: nextActive.wallFinishId,
        });
        return true;
      },

      setActiveRoomGridSize(size: RoomGridSize) {
        if (!isValidRoomGridSize(size)) return false;
        const userState = useUserStore.getState();
        const isAdmin = selectIsAdmin(useAuthStore.getState());
        if (!isAdmin && size > userState.maxUnlockedGridSize) return false;

        const state = get();
        const activeSlot = selectActiveRoomSlot(state);
        const nextBounds = { cols: size, rows: size };
        const pruneFloorItems = (items: readonly PlacedItem[]): PlacedItem[] => {
          const kept: PlacedItem[] = [];
          for (const item of items) {
            if (item.layer === 'surface') {
              kept.push(item);
              continue;
            }
            if (canPlaceItem(item, kept, undefined, 'starter_room', nextBounds)) {
              kept.push(item);
            }
          }
          return kept.filter((item) => {
            if (item.layer !== 'surface') return true;
            return canPlaceItem(item, kept, item.instanceId, 'starter_room', nextBounds);
          });
        };

        const activeLevel = activeSlot.activeFloorLevel ?? 1;
        const nextFloors = getSlotFloors(activeSlot).map((floor) => ({
          ...floor,
          placedItems: pruneFloorItems(floor.placedItems),
        }));
        const activeFloorItems =
          nextFloors.find((f) => f.level === activeLevel)?.placedItems ??
          pruneFloorItems(activeSlot.placedItems);

        const nextRooms = state.rooms.map((slot) =>
          slot.id === state.activeRoomSlotId
            ? {
                ...slot,
                gridSize: size,
                placedItems: activeFloorItems,
                floors: nextFloors,
                activeFloorLevel: activeLevel,
                updatedAt: Date.now(),
              }
            : slot,
        );
        set({
          rooms: nextRooms,
          placedItemsByRoom: {
            ...state.placedItemsByRoom,
            starter_room: activeFloorItems,
          },
        });
        return true;
      },

      setActiveRoomFinishes(patch: { floorFinishId?: string; wallFinishId?: string }) {
        const state = get();
        const nextRooms = state.rooms.map((slot) => {
          if (slot.id !== state.activeRoomSlotId) return slot;
          const nextFloor =
            patch.floorFinishId && isFloorFinishId(patch.floorFinishId)
              ? patch.floorFinishId
              : slot.floorFinishId;
          const nextWall =
            patch.wallFinishId && isWallFinishId(patch.wallFinishId)
              ? patch.wallFinishId
              : slot.wallFinishId;
          const activeLevel = slot.activeFloorLevel ?? 1;
          const floors = getSlotFloors(slot).map((f) =>
            f.level === activeLevel
              ? { ...f, floorFinishId: nextFloor, wallFinishId: nextWall }
              : f,
          );
          return {
            ...slot,
            floorFinishId: nextFloor,
            wallFinishId: nextWall,
            floors,
            activeFloorLevel: activeLevel,
            updatedAt: Date.now(),
          };
        });
        set({ rooms: nextRooms });
        if (patch.floorFinishId) {
          useUserStore.getState().setActiveFloorId(patch.floorFinishId);
        }
        if (patch.wallFinishId) {
          useUserStore.getState().setActiveWallId(patch.wallFinishId);
        }
      },

      addFloorToActiveRoom() {
        const state = get();
        const activeSlot = selectActiveRoomSlot(state);
        const currentFloors = getSlotFloors(activeSlot);
        if (currentFloors.length >= MAX_FLOORS_PER_ROOM) return false;

        const nextLevel = currentFloors.length + 1;
        const price = getFloorUnlockPrice(nextLevel);
        const userState = useUserStore.getState();
        const isAdmin = selectIsAdmin(useAuthStore.getState());
        if (!isAdmin && userState.coins < price) return false;

        if (!isAdmin && price > 0) {
          useUserStore.setState({ coins: userState.coins - price });
        }

        const newFloor: RoomFloor = {
          level: nextLevel,
          name: `Lantai ${nextLevel}`,
          floorFinishId: activeSlot.floorFinishId,
          wallFinishId: activeSlot.wallFinishId,
          placedItems: [],
        };
        const nextFloors = [...currentFloors, newFloor];
        const nextRooms = state.rooms.map((slot) =>
          slot.id === activeSlot.id
            ? {
                ...slot,
                floors: nextFloors,
                activeFloorLevel: nextLevel,
                placedItems: newFloor.placedItems,
                floorFinishId: newFloor.floorFinishId,
                wallFinishId: newFloor.wallFinishId,
                updatedAt: Date.now(),
              }
            : slot,
        );
        set({
          rooms: nextRooms,
          placedItemsByRoom: {
            ...state.placedItemsByRoom,
            starter_room: newFloor.placedItems,
          },
        });
        return true;
      },

      switchActiveFloor(level: number) {
        const state = get();
        const activeSlot = selectActiveRoomSlot(state);
        const currentFloors = getSlotFloors(activeSlot);
        const target = currentFloors.find((f) => f.level === level);
        if (!target) return false;

        const nextRooms = state.rooms.map((slot) =>
          slot.id === activeSlot.id
            ? {
                ...slot,
                floors: currentFloors,
                activeFloorLevel: target.level,
                placedItems: target.placedItems,
                floorFinishId: target.floorFinishId,
                wallFinishId: target.wallFinishId,
                updatedAt: Date.now(),
              }
            : slot,
        );
        set({
          rooms: nextRooms,
          placedItemsByRoom: {
            ...state.placedItemsByRoom,
            starter_room: target.placedItems,
          },
        });
        useUserStore.setState({
          activeFloorId: target.floorFinishId,
          activeWallId: target.wallFinishId,
        });
        return true;
      },

      setActiveRoomPetConfig(patch: Partial<RoomPetConfig>) {
        const state = get();
        const nextRooms = state.rooms.map((slot) => {
          if (slot.id !== state.activeRoomSlotId) return slot;
          const nextName =
            patch.name !== undefined
              ? patch.name.trim().slice(0, 20) || 'Mochi'
              : slot.petConfig.name;
          return {
            ...slot,
            petConfig: {
              ...slot.petConfig,
              ...patch,
              name: nextName,
            },
            updatedAt: Date.now(),
          };
        });
        set({ rooms: nextRooms });
        if (patch.enabled !== undefined) {
          const user = useUserStore.getState();
          if (patch.enabled) {
            if (!user.activePetId) {
              useUserStore.setState({ activePetId: 'pet_cat' });
            }
          } else {
            useUserStore.setState({ activePetId: null });
          }
        }
      },

      setActiveRoomAtmosphere(override: TimeOfDay | null) {
        const state = get();
        set({
          rooms: state.rooms.map((slot) =>
            slot.id === state.activeRoomSlotId
              ? { ...slot, timeAtmosphereOverride: override, updatedAt: Date.now() }
              : slot,
          ),
        });
        useUserStore.getState().setAtmosphereLock(override);
      },

      placeItem(item: PlacedItem, roomId?: RoomThemeId) {
        const targetRoom = resolveRoomId(roomId);
        const state = get();
        const items = state.placedItemsByRoom[targetRoom] ?? [];
        if (items.some((existing) => existing.instanceId === item.instanceId)) {
          return false;
        }
        if (!canPlaceItem(item, items, undefined, targetRoom, resolveActiveBounds(state, targetRoom))) {
          return false;
        }
        set(updateActiveSlotItems(state, targetRoom, [...items, item]));
        return true;
      },

      moveItem(instanceId: string, gridX: number, gridZ: number, roomId?: RoomThemeId) {
        const targetRoom = resolveRoomId(roomId);
        const state = get();
        const items = state.placedItemsByRoom[targetRoom] ?? [];
        const target = items.find((item) => item.instanceId === instanceId);
        if (!target) return false;

        const candidate: PlacedItem = { ...target, gridX, gridZ };
        if (!canPlaceItem(candidate, items, instanceId, targetRoom, resolveActiveBounds(state, targetRoom))) {
          return false;
        }

        const nextItems = items.map((item) =>
          item.instanceId === instanceId ? candidate : item,
        );
        set(updateActiveSlotItems(state, targetRoom, nextItems));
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
        const state = get();
        const items = state.placedItemsByRoom[targetRoom] ?? [];
        const target = items.find((item) => item.instanceId === instanceId);
        if (!target || target.layer !== 'surface') return false;

        const candidate: PlacedItem = {
          ...target,
          surfaceId,
          surfaceX,
          surfaceZ,
        };
        if (!canPlaceItem(candidate, items, instanceId, targetRoom, resolveActiveBounds(state, targetRoom))) {
          return false;
        }

        const nextItems = items.map((item) =>
          item.instanceId === instanceId ? candidate : item,
        );
        set(updateActiveSlotItems(state, targetRoom, nextItems));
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
        const state = get();
        const items = state.placedItemsByRoom[targetRoom] ?? [];
        const target = items.find((item) => item.instanceId === instanceId);
        if (!target || target.layer !== 'wall') return false;

        const candidate: PlacedItem = {
          ...target,
          wallId,
          wallX,
          wallY,
        };
        if (!canPlaceItem(candidate, items, instanceId, targetRoom, resolveActiveBounds(state, targetRoom))) {
          return false;
        }

        const nextItems = items.map((item) =>
          item.instanceId === instanceId ? candidate : item,
        );
        set(updateActiveSlotItems(state, targetRoom, nextItems));
        return true;
      },

      rotateItem(instanceId: string, roomId?: RoomThemeId) {
        const targetRoom = resolveRoomId(roomId);
        const state = get();
        const items = state.placedItemsByRoom[targetRoom] ?? [];
        const target = items.find((item) => item.instanceId === instanceId);
        if (!target) return false;

        const nextRotation = ((target.rotation + 90) % 360) as RotationDeg;
        const candidate: PlacedItem = { ...target, rotation: nextRotation };
        if (!canPlaceItem(candidate, items, instanceId, targetRoom, resolveActiveBounds(state, targetRoom))) {
          return false;
        }

        const nextItems = items.map((item) =>
          item.instanceId === instanceId ? candidate : item,
        );
        set(updateActiveSlotItems(state, targetRoom, nextItems));
        return true;
      },

      removeItem(instanceId: string, roomId?: RoomThemeId) {
        const targetRoom = resolveRoomId(roomId);
        const state = get();
        const nextItems = (state.placedItemsByRoom[targetRoom] ?? []).filter(
          (item) => item.instanceId !== instanceId,
        );
        set(updateActiveSlotItems(state, targetRoom, nextItems));
      },

      setRoomItems(items: PlacedItem[], roomId?: RoomThemeId) {
        const targetRoom = resolveRoomId(roomId);
        const state = get();
        const nextItems = items.map((item) => ({ ...item }));
        set(updateActiveSlotItems(state, targetRoom, nextItems));
      },

      resetRoomToDefault(roomId?: RoomThemeId) {
        const targetRoom = resolveRoomId(roomId);
        const state = get();
        const nextItems = createDefaultRoomItems(targetRoom);
        set(updateActiveSlotItems(state, targetRoom, nextItems));
      },
    }),
    {
      name: STORAGE_KEYS.ROOM,
      storage: zustandStorage,
      partialize: (state) => ({
        rooms: state.rooms,
        activeRoomSlotId: state.activeRoomSlotId,
        placedItemsByRoom: state.placedItemsByRoom,
        starterFurnitureVersion: STARTER_FURNITURE_VERSION,
      }),
      merge: (persisted, current) => {
        const migratedByRoom = migratePersistedRoomState(persisted);
        const { rooms, activeRoomSlotId } = migratePersistedRoomSlots(
          persisted,
          migratedByRoom.starter_room,
        );
        const activeSlot =
          rooms.find((r) => r.id === activeRoomSlotId) ?? rooms[0];
        return {
          ...current,
          rooms,
          activeRoomSlotId,
          placedItemsByRoom: {
            starter_room: activeSlot.placedItems,
          },
        };
      },
    },
  ),
);
