import type { CatalogItem } from '../types/loftin.ts';

export const ERGONOMIC_CHAIR_ID = 'furn_chair_ergo';

export const CATALOG: readonly CatalogItem[] = [
  {
    id: 'prop_mug',
    name: 'Coffee Mug',
    layer: 'surface',
    price: 30,
    footprint: [1, 1],
    color: '#D96B43',
  },
  {
    id: 'prop_books',
    name: 'Book Stack',
    layer: 'surface',
    price: 40,
    footprint: [1, 1],
    color: '#7A9A7E',
  },
  {
    id: 'prop_cactus',
    name: 'Mini Cactus',
    layer: 'surface',
    price: 45,
    footprint: [1, 1],
    color: '#6C946B',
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
    footprint: [1, 1],
    color: '#5C616B',
  },
  {
    id: 'furn_stool',
    name: 'Terracotta Stool',
    layer: 'main',
    price: 150,
    footprint: [1, 1],
    color: '#D96B43',
  },
  {
    id: 'wall_guitar',
    name: 'Wall Electric Guitar',
    layer: 'wall',
    price: 180,
    footprint: [1, 1],
    color: '#C85A38',
  },
  {
    id: 'furn_plant_lg',
    name: 'Monstera Plant',
    layer: 'main',
    price: 200,
    footprint: [1, 1],
    color: '#5B825E',
  },
  {
    id: 'furn_chair_ergo',
    name: 'Ergonomic Chair',
    layer: 'main',
    price: 300,
    footprint: [1, 1],
    color: '#3A404D',
  },
  {
    id: 'prop_monitor_uw',
    name: 'Ultrawide Monitor',
    layer: 'surface',
    price: 350,
    footprint: [1, 1],
    color: '#2B2F38',
  },
  {
    id: 'furn_shelf',
    name: 'White Bookshelf',
    layer: 'main',
    price: 400,
    footprint: [2, 1],
    color: '#F2EDE4',
  },
  {
    id: 'furn_bed_mod',
    name: 'Minimalist Bed',
    layer: 'main',
    price: 500,
    footprint: [2, 3],
    color: '#DDD5C7',
  },
] as const;

export const CATALOG_BY_ID: Record<string, CatalogItem> = Object.fromEntries(
  CATALOG.map((item) => [item.id, item]),
);

export function getCatalogItem(itemId: string): CatalogItem | undefined {
  return CATALOG_BY_ID[itemId];
}
