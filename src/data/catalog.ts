import type { CatalogItem, CosmeticItem } from '../types/loftin.ts';

export const ERGONOMIC_CHAIR_ID = 'furn_chair_ergo';
export const PIXEL_MODE_ITEM_ID = 'style_pixel';
export const STARTER_DESK_ID = 'furn_desk_wood';
export const STARTER_CHAIR_ID = 'furn_chair_wood';
export const STARTER_NOTEBOOK_ID = 'prop_notebook';
export const STARTER_WINDOW_ID = 'wall_window_wood';
export const LAPTOP_ITEM_ID = 'prop_laptop';
export const DESK_CLOCK_ITEM_ID = 'prop_clock_led';
export const DEFAULT_OWNED_ITEM_IDS: readonly string[] = [
  STARTER_DESK_ID,
  STARTER_CHAIR_ID,
  STARTER_NOTEBOOK_ID,
  STARTER_WINDOW_ID,
];

export const CATALOG: readonly CatalogItem[] = [
  {
    id: STARTER_DESK_ID,
    name: 'Wooden Study Desk',
    layer: 'main',
    price: 0,
    footprint: [3, 2],
    color: '#C69D72',
    starterDefault: true,
  },
  {
    id: STARTER_CHAIR_ID,
    name: 'Wooden Study Chair',
    layer: 'main',
    price: 0,
    footprint: [1, 1],
    color: '#B0875E',
    starterDefault: true,
  },
  {
    id: STARTER_NOTEBOOK_ID,
    name: 'Study Notebook',
    layer: 'surface',
    price: 0,
    footprint: [1, 1],
    color: '#FAF6F0',
    starterDefault: true,
  },
  {
    id: STARTER_WINDOW_ID,
    name: 'Wooden Window',
    layer: 'wall',
    price: 0,
    footprint: [3, 3],
    color: '#C8A986',
    starterDefault: true,
  },
  {
    id: 'prop_mug',
    name: 'Coffee Mug',
    layer: 'surface',
    price: 30,
    footprint: [1, 1],
    color: '#D96B43',
    modelUrl: '/models/loftin_mug.glb',
  },
  {
    id: 'prop_books',
    name: 'Book Stack',
    layer: 'surface',
    price: 40,
    footprint: [1, 1],
    color: '#7A9A7E',
    modelUrl: '/models/loftin_books.glb',
  },
  {
    id: 'prop_cactus',
    name: 'Mini Cactus',
    layer: 'surface',
    price: 45,
    footprint: [1, 1],
    color: '#6C946B',
    modelUrl: '/models/loftin_cactus.glb',
  },
  {
    id: 'wall_poster_1',
    name: 'Minimalist Poster',
    layer: 'wall',
    price: 50,
    footprint: [1, 1],
    color: '#E5B89B',
  },
  {
    id: DESK_CLOCK_ITEM_ID,
    name: 'Digital Desk Clock',
    layer: 'surface',
    price: 55,
    footprint: [1, 1],
    color: '#2B2927',
  },
  {
    id: 'wall_clock',
    name: 'Wall Clock',
    layer: 'wall',
    price: 60,
    footprint: [1, 1],
    color: '#F5F1E8',
  },
  {
    id: 'prop_lamp',
    name: 'Warm Desk Lamp',
    layer: 'surface',
    price: 100,
    footprint: [1, 1],
    color: '#E6A756',
    modelUrl: '/models/loftin_desk_lamp.glb',
  },
  {
    id: 'floor_rug_1',
    name: 'Minimalist Grey Rug',
    layer: 'flooring',
    price: 120,
    footprint: [3, 2],
    color: '#B8B5AE',
  },
  {
    id: 'prop_deskmat',
    name: 'Felt Desk Mat',
    layer: 'surface',
    price: 120,
    footprint: [3, 2],
    color: '#5C616B',
    surfaceRole: 'underlay',
  },
  {
    id: 'furn_stool',
    name: 'Terracotta Stool',
    layer: 'main',
    price: 150,
    footprint: [1, 1],
    color: '#D96B43',
    modelUrl: '/models/loftin_stool.glb',
  },
  {
    id: LAPTOP_ITEM_ID,
    name: 'Study Laptop',
    layer: 'surface',
    price: 180,
    footprint: [2, 1],
    color: '#D5D7DC',
  },
  {
    id: 'wall_guitar',
    name: 'Wall Electric Guitar',
    layer: 'wall',
    price: 180,
    footprint: [1, 2],
    color: '#C85A38',
    modelUrl: '/models/loftin_wall_guitar.glb',
  },
  {
    id: 'furn_plant_lg',
    name: 'Monstera Plant',
    layer: 'main',
    price: 200,
    footprint: [1, 1],
    color: '#5B825E',
    modelUrl: '/models/loftin_plant_monstera.glb',
  },
  {
    id: 'furn_chair_ergo',
    name: 'Ergonomic Chair',
    layer: 'main',
    price: 300,
    footprint: [1, 1],
    color: '#3A404D',
    modelUrl: '/models/loftin_chair_ergo.glb',
  },
  {
    id: 'prop_monitor_uw',
    name: 'Ultrawide Monitor',
    layer: 'surface',
    price: 350,
    footprint: [3, 2],
    color: '#2B2F38',
  },
  {
    id: 'furn_shelf',
    name: 'White Bookshelf',
    layer: 'main',
    price: 400,
    footprint: [2, 1],
    color: '#F2EDE4',
    modelUrl: '/models/loftin_shelf.glb',
  },
  {
    id: 'furn_cat_bed',
    name: 'Bouclé Cat Bed',
    layer: 'main',
    price: 110,
    footprint: [1, 1],
    color: '#EAE0D2',
    modelUrl: '/models/loftin_cat_bed.glb',
  },
  {
    id: 'prop_coffee_station',
    name: 'Coffee Station',
    layer: 'surface',
    price: 160,
    footprint: [2, 1],
    color: '#C8A582',
    modelUrl: '/models/loftin_coffee_station.glb',
  },
  {
    id: 'furn_floor_lamp',
    name: 'Arched Brass Lamp',
    layer: 'main',
    price: 220,
    footprint: [1, 1],
    color: '#D8AE58',
    modelUrl: '/models/loftin_floor_lamp.glb',
  },
  {
    id: 'furn_bed_mod',
    name: 'Minimalist Bed',
    layer: 'main',
    price: 500,
    footprint: [2, 3],
    color: '#DDD5C7',
    modelUrl: '/models/loftin_bed_mod.glb',
  },
] as const;

export const CATALOG_BY_ID: Record<string, CatalogItem> = Object.fromEntries(
  CATALOG.map((item) => [item.id, item]),
);

export function getCatalogItem(itemId: string): CatalogItem | undefined {
  return CATALOG_BY_ID[itemId];
}

export const COSMETIC_CATALOG: readonly CosmeticItem[] = [
  {
    id: 'weather_rain',
    name: 'Window Rain',
    category: 'weather',
    description: 'Soft rain outside the window & sky',
    price: 80,
    color: '#7FA2C4',
    weatherType: 'rain',
  },
  {
    id: 'weather_snow',
    name: 'Cozy Snowfall',
    category: 'weather',
    description: 'Drifting winter snow outside the room',
    price: 120,
    color: '#DCE7F3',
    weatherType: 'snow',
  },
  {
    id: 'weather_petals',
    name: 'Sakura Breeze',
    category: 'weather',
    description: 'Warm drifting blossom petals in the sky',
    price: 140,
    color: '#E8A7B5',
    weatherType: 'petals',
  },
  {
    id: 'pet_cat',
    name: 'Mochi the Cat',
    category: 'pet',
    description: 'Naps during focus, wakes on break, celebrates with you',
    price: 250,
    color: '#E5B583',
  },
  {
    id: 'pet_shiba',
    name: 'Kuro the Shiba',
    category: 'pet',
    description: 'Loyal study pup who rests beside your desk',
    price: 280,
    color: '#C9824B',
  },
  {
    id: PIXEL_MODE_ITEM_ID,
    name: 'Pixel Mode',
    category: 'render_style',
    description: 'Crisp retro low-res 3D render with sharp HUD',
    price: 160,
    color: '#7A9A7E',
  },
] as const;

export const COSMETIC_BY_ID: Record<string, CosmeticItem> = Object.fromEntries(
  COSMETIC_CATALOG.map((item) => [item.id, item]),
);

export function getCosmeticItem(itemId: string): CosmeticItem | undefined {
  return COSMETIC_BY_ID[itemId];
}
