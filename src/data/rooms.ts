import type { CharacterId, RoomThemeId } from '../types/loftin.ts';

export interface RoomCameraOverride {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
}

export interface RoomThemeConfig {
  id: RoomThemeId;
  name: string;
  subtitle: string;
  modelUrl: string;
  characterPosition: readonly [number, number, number];
  characterRotationY: number;
  petPosition: readonly [number, number, number];
  petRotationY: number;
  lockinCamera: RoomCameraOverride;
}

export const ROOM_THEMES: Record<RoomThemeId, RoomThemeConfig> = {
  walnut_studio: {
    id: 'walnut_studio',
    name: 'Warm Walnut Studio',
    subtitle: 'Sunlit honey oak, brick pillar & cozy shelves',
    modelUrl: '/models/loftin_studio.glb',
    characterPosition: [-0.78, 0, 0.02],
    characterRotationY: 0,
    petPosition: [-0.22, 0.012, 0.58],
    petRotationY: -0.45,
    lockinCamera: {
      position: [0.64, 1.52, 0.82],
      target: [-1.48, 1.02, -0.28],
      fov: 42,
    },
  },
  nyc_apartment: {
    id: 'nyc_apartment',
    name: 'NYC Winter Apartment',
    subtitle: 'Twin sash windows, triple monitors & warm wall sconce',
    modelUrl: '/models/loftin_room_nyc.glb',
    characterPosition: [-0.17, 0, -0.72],
    characterRotationY: -Math.PI / 2,
    petPosition: [0.32, 0.012, 0.22],
    petRotationY: -2.2,
    lockinCamera: {
      position: [-0.17, 1.46, 1.25],
      target: [-0.17, 1.1, -1.65],
      fov: 46,
    },
  },
};

export const ROOM_THEME_LIST: readonly RoomThemeConfig[] = [
  ROOM_THEMES.walnut_studio,
  ROOM_THEMES.nyc_apartment,
];

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  subtitle: string;
  modelUrl: string;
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
};

export const CHARACTER_LIST: readonly CharacterConfig[] = [
  CHARACTER_MODELS.anime_girl,
  CHARACTER_MODELS.nyc_guy,
];
