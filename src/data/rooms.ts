import type { CharacterId, PlacedItem, RoomGridBounds, RoomLevel, RoomThemeId } from '../types/loftin.ts';
import {
  STARTER_CHAIR_ID,
  STARTER_DESK_ID,
  STARTER_NOTEBOOK_ID,
  STARTER_WINDOW_ID,
} from './catalog.ts';

export interface RoomCameraOverride {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
}

export interface RoomPointLightConfig {
  id: string;
  position: readonly [number, number, number];
  color: string;
  dayIntensity: number;
  nightIntensity: number;
  distance: number;
}

export interface RoomThemeConfig {
  id: RoomThemeId;
  name: string;
  subtitle: string;
  modelUrl: string;
  isLockedByDefault: boolean;
  unlockPrice: number;
  requiredLevel: RoomLevel;
  gridSize: RoomGridBounds;
  characterPosition: readonly [number, number, number];
  characterRotationY: number;
  petPosition: readonly [number, number, number];
  petRotationY: number;
  parcelPosition: readonly [number, number, number];
  lockinCamera: RoomCameraOverride;
  lights: readonly RoomPointLightConfig[];
}

export const DEFAULT_ROOM_ID: RoomThemeId = 'starter_room';

export const ROOM_THEMES: Record<RoomThemeId, RoomThemeConfig> = {
  starter_room: {
    id: 'starter_room',
    name: 'Modular Study Room',
    subtitle: 'Customizable architectural room with expandable floor & walls',
    modelUrl: '',
    isLockedByDefault: false,
    unlockPrice: 0,
    requiredLevel: 1,
    gridSize: { cols: 8, rows: 8 },
    characterPosition: [-0.25, 0, -0.9],
    characterRotationY: -Math.PI / 2,
    petPosition: [0.75, 0.012, 0.25],
    petRotationY: -2.1,
    parcelPosition: [-0.9, 0.01, 1.15],
    lockinCamera: {
      position: [-0.25, 1.42, 1.02],
      target: [-0.25, 1.0, -1.6],
      fov: 45,
    },
    lights: [
      {
        id: 'starter_ceiling_fill',
        position: [0.0, 2.35, -0.2],
        color: '#FFF0D8',
        dayIntensity: 0.85,
        nightIntensity: 1.45,
        distance: 6.5,
      },
    ],
  },
};

export const ROOM_THEME_LIST: readonly RoomThemeConfig[] = [ROOM_THEMES.starter_room];

export function isRoomUnlockedForUser(
  roomId: RoomThemeId,
  isAdmin: boolean,
  unlockedRooms?: readonly RoomThemeId[],
): boolean {
  if (isAdmin) return true;
  if (!ROOM_THEMES[roomId].isLockedByDefault) return true;
  return unlockedRooms?.includes(roomId) ?? false;
}

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  subtitle: string;
  modelUrl: string;
  standModelUrl?: string;
}

export const CHARACTER_MODELS: Record<CharacterId, CharacterConfig> = {
  vroid_student: {
    id: 'vroid_student',
    name: 'Ren',
    subtitle: 'Anime 1:1 · Cozy Knit',
    modelUrl: '/models/loftin_char_vroid.glb',
    standModelUrl: '/models/loftin_char_vroid_stand.glb',
  },
};

export const CHARACTER_LIST: readonly CharacterConfig[] = [CHARACTER_MODELS.vroid_student];

const DEFAULT_SURFACE_KEY = 'main_desk';

export const DEFAULT_STARTER_ITEMS: readonly PlacedItem[] = [
  { instanceId: 'starter_desk_1', itemId: STARTER_DESK_ID, layer: 'main', gridX: 2, gridZ: 0, rotation: 0 },
  { instanceId: 'starter_chair_1', itemId: STARTER_CHAIR_ID, layer: 'main', gridX: 3, gridZ: 2, rotation: 0 },
  {
    instanceId: 'starter_notebook_1',
    itemId: STARTER_NOTEBOOK_ID,
    layer: 'surface',
    surfaceId: DEFAULT_SURFACE_KEY,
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

export const DEFAULT_ROOM_ITEMS: Record<RoomThemeId, readonly PlacedItem[]> = {
  starter_room: DEFAULT_STARTER_ITEMS,
};

export function getDefaultRoomItemIds(roomId: RoomThemeId): string[] {
  return Array.from(new Set((DEFAULT_ROOM_ITEMS[roomId] ?? []).map((i) => i.itemId)));
}
