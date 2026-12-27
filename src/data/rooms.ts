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
    name: 'Minimal Starter Room',
    subtitle: 'Clean 8x8 room with wooden desk, wooden chair & notebook',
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
      { id: 'starter_ceiling_fill', position: [0.0, 2.35, -0.2], color: '#FFF0D8', dayIntensity: 0.85, nightIntensity: 1.45, distance: 6.5 },
    ],
  },
  walnut_studio: {
    id: 'walnut_studio',
    name: 'Warm Walnut Studio',
    subtitle: 'Sunlit honey oak, brick pillar & cozy shelves',
    modelUrl: '/models/loftin_studio.glb',
    isLockedByDefault: true,
    unlockPrice: 750,
    requiredLevel: 3,
    gridSize: { cols: 8, rows: 8 },
    characterPosition: [-0.78, 0, 0.02],
    characterRotationY: 0,
    petPosition: [-0.22, 0.012, 0.58],
    petRotationY: -0.45,
    parcelPosition: [1.35, 0.01, 1.25],
    lockinCamera: {
      position: [0.64, 1.52, 0.82],
      target: [-1.48, 1.02, -0.28],
      fov: 42,
    },
    lights: [
      { id: 'desk_lamp', position: [-1.75, 1.04, 0.86], color: '#FFCA80', dayIntensity: 1.3, nightIntensity: 2.4, distance: 5.4 },
      { id: 'shelf_led', position: [-1.72, 1.56, -0.06], color: '#FFBE73', dayIntensity: 0.95, nightIntensity: 1.9, distance: 4.2 },
      { id: 'mushroom_lamp', position: [1.3, 1.0, -1.74], color: '#FF9C52', dayIntensity: 0.72, nightIntensity: 1.55, distance: 3.8 },
      { id: 'cubby_orb', position: [-0.24, 0.56, -1.72], color: '#FFB86C', dayIntensity: 0.55, nightIntensity: 1.15, distance: 2.6 },
    ],
  },
  nyc_apartment: {
    id: 'nyc_apartment',
    name: 'NYC Winter Apartment',
    subtitle: 'Twin sash windows, triple monitors & warm wall sconce',
    modelUrl: '/models/loftin_room_nyc.glb',
    isLockedByDefault: true,
    unlockPrice: 1100,
    requiredLevel: 4,
    gridSize: { cols: 8, rows: 8 },
    characterPosition: [-0.17, 0, -0.72],
    characterRotationY: -Math.PI / 2,
    petPosition: [0.32, 0.012, 0.22],
    petRotationY: -2.2,
    parcelPosition: [-0.75, 0.01, 1.25],
    lockinCamera: {
      position: [-0.17, 1.46, 1.25],
      target: [-0.17, 1.1, -1.65],
      fov: 46,
    },
    lights: [
      { id: 'nyc_sconce', position: [-1.62, 1.72, -0.72], color: '#FFB65C', dayIntensity: 1.65, nightIntensity: 3.1, distance: 6.2 },
      { id: 'nyc_monitors', position: [-0.17, 1.12, -1.22], color: '#86B4FF', dayIntensity: 0.65, nightIntensity: 1.45, distance: 3.8 },
      { id: 'nyc_bench_lamp', position: [-1.52, 1.08, -1.05], color: '#FFC982', dayIntensity: 0.6, nightIntensity: 1.35, distance: 3.4 },
    ],
  },
  indo_kos_rain: {
    id: 'indo_kos_rain',
    name: 'Kamar Kos Hujan',
    subtitle: 'Cozy Indo Pack · Kipas meja, galon, guling & hujan tropis',
    modelUrl: '',
    isLockedByDefault: true,
    unlockPrice: 450,
    requiredLevel: 2,
    gridSize: { cols: 8, rows: 8 },
    characterPosition: [-0.2, 0, -0.78],
    characterRotationY: -Math.PI / 2,
    petPosition: [0.38, 0.012, 0.34],
    petRotationY: -2.1,
    parcelPosition: [-0.85, 0.01, 1.2],
    lockinCamera: {
      position: [-0.2, 1.42, 1.18],
      target: [-0.2, 1.08, -1.65],
      fov: 45,
    },
    lights: [
      { id: 'kos_desk_lamp', position: [-0.78, 1.12, -1.52], color: '#FFC374', dayIntensity: 1.45, nightIntensity: 2.9, distance: 5.5 },
      { id: 'kos_warm_ceiling', position: [0.25, 2.25, -0.15], color: '#FFE0B2', dayIntensity: 0.8, nightIntensity: 1.65, distance: 6.5 },
    ],
  },
};

export const ROOM_THEME_LIST: readonly RoomThemeConfig[] = [
  ROOM_THEMES.starter_room,
  ROOM_THEMES.walnut_studio,
  ROOM_THEMES.nyc_apartment,
  ROOM_THEMES.indo_kos_rain,
];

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
  anime_girl: {
    id: 'anime_girl',
    name: 'Yuki',
    subtitle: 'Anime Girl · Cozy Knit',
    modelUrl: '/models/loftin_character.glb',
  },
  nyc_guy: {
    id: 'nyc_guy',
    name: 'Peter',
    subtitle: 'NYC Creator · Dark Tee',
    modelUrl: '/models/loftin_char_nyc.glb',
  },
  vroid_student: {
    id: 'vroid_student',
    name: 'Ren',
    subtitle: 'VRoid Student · Cozy Knit',
    modelUrl: '/models/loftin_char_vroid.glb',
    standModelUrl: '/models/loftin_char_vroid_stand.glb',
  },
};

export const CHARACTER_LIST: readonly CharacterConfig[] = [
  CHARACTER_MODELS.anime_girl,
  CHARACTER_MODELS.nyc_guy,
  CHARACTER_MODELS.vroid_student,
];

const DEFAULT_SURFACE_KEY = 'main_desk';

export const DEFAULT_STARTER_ITEMS: readonly PlacedItem[] = [
  { instanceId: 'starter_desk_1', itemId: STARTER_DESK_ID, layer: 'main', gridX: 2, gridZ: 0, rotation: 0 },
  { instanceId: 'starter_chair_1', itemId: STARTER_CHAIR_ID, layer: 'main', gridX: 3, gridZ: 2, rotation: 0 },
  { instanceId: 'starter_notebook_1', itemId: STARTER_NOTEBOOK_ID, layer: 'surface', surfaceId: DEFAULT_SURFACE_KEY, surfaceX: 5, surfaceZ: 2, rotation: 0 },
  { instanceId: 'starter_window_1', itemId: STARTER_WINDOW_ID, layer: 'wall', wallId: 'wall_back', wallX: 2, wallY: 1, rotation: 0 },
];

export const DEFAULT_ROOM_ITEMS: Record<RoomThemeId, readonly PlacedItem[]> = {
  starter_room: DEFAULT_STARTER_ITEMS,
  walnut_studio: [
    { instanceId: 'walnut_desk_1', itemId: 'furn_desk_walnut', layer: 'main', gridX: 0, gridZ: 2, rotation: 90 },
    { instanceId: 'walnut_chair_1', itemId: 'furn_chair_walnut', layer: 'main', gridX: 2, gridZ: 3, rotation: 90 },
    { instanceId: 'walnut_credenza_1', itemId: 'furn_credenza_walnut', layer: 'main', gridX: 2, gridZ: 0, rotation: 0 },
    { instanceId: 'walnut_alcove_1', itemId: 'furn_alcove_shelf', layer: 'main', gridX: 0, gridZ: 6, rotation: 90 },
    { instanceId: 'walnut_plant_floor_1', itemId: 'furn_plant_terracotta', layer: 'main', gridX: 1, gridZ: 7, rotation: 0 },
    { instanceId: 'walnut_rug_1', itemId: 'floor_rug_cream', layer: 'flooring', gridX: 2, gridZ: 3, rotation: 0 },
    { instanceId: 'walnut_lamp_1', itemId: 'prop_lamp_walnut', layer: 'surface', surfaceId: DEFAULT_SURFACE_KEY, surfaceX: 0, surfaceZ: 0, rotation: 0 },
    { instanceId: 'walnut_clock_1', itemId: 'prop_clock_led', layer: 'surface', surfaceId: DEFAULT_SURFACE_KEY, surfaceX: 1, surfaceZ: 0, rotation: 0 },
    { instanceId: 'walnut_monitor_1', itemId: 'prop_monitor_studio', layer: 'surface', surfaceId: DEFAULT_SURFACE_KEY, surfaceX: 2, surfaceZ: 0, rotation: 0 },
    { instanceId: 'walnut_snake_plant_1', itemId: 'prop_plant_snake', layer: 'surface', surfaceId: DEFAULT_SURFACE_KEY, surfaceX: 5, surfaceZ: 0, rotation: 0 },
    { instanceId: 'walnut_mushroom_lamp_1', itemId: 'prop_lamp_mushroom', layer: 'surface', surfaceId: DEFAULT_SURFACE_KEY, surfaceX: 6, surfaceZ: 0, rotation: 0 },
    { instanceId: 'walnut_mug_1', itemId: 'prop_mug', layer: 'surface', surfaceId: DEFAULT_SURFACE_KEY, surfaceX: 6, surfaceZ: 2, rotation: 0 },
    { instanceId: 'walnut_wall_shelf_1', itemId: 'wall_shelf_walnut', layer: 'wall', wallId: 'wall_left', wallX: 2, wallY: 2, rotation: 0 },
  ],
  nyc_apartment: [
    { instanceId: 'nyc_desk_1', itemId: 'furn_desk_nyc', layer: 'main', gridX: 2, gridZ: 0, rotation: 0 },
    { instanceId: 'nyc_chair_1', itemId: 'furn_chair_nyc', layer: 'main', gridX: 3, gridZ: 2, rotation: 0 },
    { instanceId: 'nyc_dresser_1', itemId: 'furn_dresser_nyc', layer: 'main', gridX: 6, gridZ: 0, rotation: 0 },
    { instanceId: 'nyc_bed_1', itemId: 'furn_bed_nyc', layer: 'main', gridX: 6, gridZ: 3, rotation: 0 },
    { instanceId: 'nyc_bench_1', itemId: 'furn_bench_nyc', layer: 'main', gridX: 0, gridZ: 1, rotation: 90 },
    { instanceId: 'nyc_armchair_1', itemId: 'furn_armchair_nyc', layer: 'main', gridX: 0, gridZ: 5, rotation: 90 },
    { instanceId: 'nyc_laptop_red_1', itemId: 'prop_laptop_red', layer: 'surface', surfaceId: DEFAULT_SURFACE_KEY, surfaceX: 0, surfaceZ: 1, rotation: 0 },
    { instanceId: 'nyc_monitor_triple_1', itemId: 'prop_monitor_triple', layer: 'surface', surfaceId: DEFAULT_SURFACE_KEY, surfaceX: 2, surfaceZ: 0, rotation: 0 },
    { instanceId: 'nyc_plant_1', itemId: 'prop_plant_nyc', layer: 'surface', surfaceId: DEFAULT_SURFACE_KEY, surfaceX: 5, surfaceZ: 0, rotation: 0 },
    { instanceId: 'nyc_bookshelf_wall_1', itemId: 'wall_bookshelf_nyc', layer: 'wall', wallId: 'wall_left', wallX: 0, wallY: 1, rotation: 0 },
    { instanceId: 'nyc_sconce_1', itemId: 'wall_sconce_nyc', layer: 'wall', wallId: 'wall_left', wallX: 2, wallY: 2, rotation: 0 },
    { instanceId: 'nyc_collage_1', itemId: 'wall_collage_nyc', layer: 'wall', wallId: 'wall_left', wallX: 5, wallY: 1, rotation: 0 },
  ],
  indo_kos_rain: [
    { instanceId: 'kos_galon_1', itemId: 'furn_dispenser_galon', layer: 'main', gridX: 0, gridZ: 0, rotation: 0 },
    { instanceId: 'kos_desk_1', itemId: 'furn_desk_kos', layer: 'main', gridX: 2, gridZ: 0, rotation: 0 },
    { instanceId: 'kos_chair_1', itemId: 'furn_chair_kos', layer: 'main', gridX: 3, gridZ: 2, rotation: 0 },
    { instanceId: 'kos_shelf_1', itemId: 'furn_shelf_kos', layer: 'main', gridX: 0, gridZ: 4, rotation: 90 },
    { instanceId: 'kos_bed_1', itemId: 'furn_bed_kos', layer: 'main', gridX: 6, gridZ: 3, rotation: 0 },
    { instanceId: 'kos_rug_1', itemId: 'floor_rug_pandan', layer: 'flooring', gridX: 2, gridZ: 2, rotation: 0 },
    { instanceId: 'kos_deskmat_1', itemId: 'prop_deskmat', layer: 'surface', surfaceId: DEFAULT_SURFACE_KEY, surfaceX: 2, surfaceZ: 1, rotation: 0 },
    { instanceId: 'kos_lamp_1', itemId: 'prop_lamp_kos', layer: 'surface', surfaceId: DEFAULT_SURFACE_KEY, surfaceX: 0, surfaceZ: 0, rotation: 0 },
    { instanceId: 'kos_clock_1', itemId: 'prop_clock_led', layer: 'surface', surfaceId: DEFAULT_SURFACE_KEY, surfaceX: 1, surfaceZ: 0, rotation: 0 },
    { instanceId: 'kos_laptop_1', itemId: 'prop_laptop', layer: 'surface', surfaceId: DEFAULT_SURFACE_KEY, surfaceX: 2, surfaceZ: 0, rotation: 0 },
    { instanceId: 'kos_fan_1', itemId: 'prop_fan_kos', layer: 'surface', surfaceId: DEFAULT_SURFACE_KEY, surfaceX: 6, surfaceZ: 0, rotation: 0 },
    { instanceId: 'kos_mug_1', itemId: 'prop_mug', layer: 'surface', surfaceId: DEFAULT_SURFACE_KEY, surfaceX: 0, surfaceZ: 2, rotation: 0 },
    { instanceId: 'kos_calendar_1', itemId: 'wall_calendar_kos', layer: 'wall', wallId: 'wall_left', wallX: 3, wallY: 2, rotation: 0 },
  ],
};

export function getDefaultRoomItemIds(roomId: RoomThemeId): string[] {
  return Array.from(new Set((DEFAULT_ROOM_ITEMS[roomId] ?? []).map((i) => i.itemId)));
}
