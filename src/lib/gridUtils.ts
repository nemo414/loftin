import { ERGONOMIC_CHAIR_ID, getCatalogItem } from '../data/catalog.ts';
import type {
  PlacedItem,
  RoomGridBounds,
  RoomThemeId,
  RotationDeg,
} from '../types/loftin.ts';

export const GRID_SIZE = 8;
export const CELL_SIZE = 0.5;
export const DEFAULT_SURFACE_ID = 'main_desk';

export interface GridCell {
  gridX: number;
  gridZ: number;
}

export interface SurfaceGridConfig {
  id: string;
  label: string;
  cols: number;
  rows: number;
  cellSize: number;
  origin: readonly [number, number, number];
  rotationY: number;
}

export interface SlotTransform {
  id: string;
  layer: 'surface' | 'wall';
  position: [number, number, number];
  rotationY: number;
  label: string;
}

export const NO_BLOCK_ZONE: GridCell = { gridX: 3, gridZ: 2 };

// Default desk (3,0)-(4,0), default chair (3,1), and No-Block Zone (3,2).
export const RESERVED_MAIN_CELLS: readonly GridCell[] = [
  { gridX: 3, gridZ: 0 },
  { gridX: 4, gridZ: 0 },
  { gridX: 3, gridZ: 1 },
  NO_BLOCK_ZONE,
];

const ROOM_NO_BLOCK_ZONES: Record<RoomThemeId, GridCell> = {
  // Starter desk sits along -Z wall (gridX=2..4, gridZ=0..1), chair at (3,2), walkway at (3,3)
  starter_room: { gridX: 3, gridZ: 3 },
  // Desk sits along -X wall (gridX=0, gridZ=2..5), chair at (1,3), walkway at (2,3)
  walnut_studio: { gridX: 2, gridZ: 3 },
  // Desk sits along -Z wall (gridX=2..4, gridZ=0..1), chair at (3,2), walkway at (3,3)
  nyc_apartment: { gridX: 3, gridZ: 3 },
  // Desk sits along -Z wall (gridX=2..4, gridZ=0..1), chair at (3,2), walkway at (3,3)
  indo_kos_rain: { gridX: 3, gridZ: 3 },
};

const ROOM_RESERVED_MAIN_CELLS: Record<RoomThemeId, readonly GridCell[]> = {
  starter_room: [
    { gridX: 2, gridZ: 0 },
    { gridX: 3, gridZ: 0 },
    { gridX: 4, gridZ: 0 },
    { gridX: 2, gridZ: 1 },
    { gridX: 3, gridZ: 1 },
    { gridX: 4, gridZ: 1 },
    { gridX: 3, gridZ: 2 },
    ROOM_NO_BLOCK_ZONES.starter_room,
  ],
  walnut_studio: [
    { gridX: 0, gridZ: 2 },
    { gridX: 0, gridZ: 3 },
    { gridX: 0, gridZ: 4 },
    { gridX: 0, gridZ: 5 },
    { gridX: 1, gridZ: 3 },
    ROOM_NO_BLOCK_ZONES.walnut_studio,
  ],
  nyc_apartment: [
    { gridX: 2, gridZ: 0 },
    { gridX: 3, gridZ: 0 },
    { gridX: 4, gridZ: 0 },
    { gridX: 2, gridZ: 1 },
    { gridX: 3, gridZ: 1 },
    { gridX: 4, gridZ: 1 },
    { gridX: 3, gridZ: 2 },
    ROOM_NO_BLOCK_ZONES.nyc_apartment,
  ],
  indo_kos_rain: [
    { gridX: 2, gridZ: 0 },
    { gridX: 3, gridZ: 0 },
    { gridX: 4, gridZ: 0 },
    { gridX: 2, gridZ: 1 },
    { gridX: 3, gridZ: 1 },
    { gridX: 4, gridZ: 1 },
    { gridX: 3, gridZ: 2 },
    ROOM_NO_BLOCK_ZONES.indo_kos_rain,
  ],
};

export function getNoBlockZoneForRoom(roomId?: RoomThemeId): GridCell {
  return roomId ? (ROOM_NO_BLOCK_ZONES[roomId] ?? NO_BLOCK_ZONE) : NO_BLOCK_ZONE;
}

export function getReservedMainCellsForRoom(roomId?: RoomThemeId): readonly GridCell[] {
  return roomId ? (ROOM_RESERVED_MAIN_CELLS[roomId] ?? RESERVED_MAIN_CELLS) : RESERVED_MAIN_CELLS;
}

export const SURFACE_SLOT_TRANSFORMS: Record<string, SlotTransform> = {
  desk_mat: {
    id: 'desk_mat',
    layer: 'surface',
    position: [0.0, 0.722, -1.72],
    rotationY: 0,
    label: 'Desk Mat',
  },
  desk_back_center: {
    id: 'desk_back_center',
    layer: 'surface',
    position: [0.0, 0.72, -1.87],
    rotationY: 0,
    label: 'Desk Center',
  },
  desk_back_left: {
    id: 'desk_back_left',
    layer: 'surface',
    position: [-0.36, 0.72, -1.86],
    rotationY: 0,
    label: 'Back Left',
  },
  desk_back_right: {
    id: 'desk_back_right',
    layer: 'surface',
    position: [0.27, 0.72, -1.86],
    rotationY: 0,
    label: 'Back Right',
  },
  desk_front_left: {
    id: 'desk_front_left',
    layer: 'surface',
    position: [-0.38, 0.72, -1.6],
    rotationY: 0,
    label: 'Front Left',
  },
  desk_front_right: {
    id: 'desk_front_right',
    layer: 'surface',
    position: [0.34, 0.72, -1.6],
    rotationY: 0,
    label: 'Front Right',
  },
  desk_side_shelf: {
    id: 'desk_side_shelf',
    layer: 'surface',
    position: [0.62, 0.745, -1.7],
    rotationY: 0,
    label: 'Side Surface',
  },
};

export const WALL_SLOT_TRANSFORMS: Record<string, SlotTransform> = {
  wall_back_left: {
    id: 'wall_back_left',
    layer: 'wall',
    position: [-1.475, 1.68, -1.99],
    rotationY: 0,
    label: 'Back Left Wall',
  },
  wall_back_right: {
    id: 'wall_back_right',
    layer: 'wall',
    position: [1.475, 1.68, -1.99],
    rotationY: 0,
    label: 'Back Right Wall',
  },
  wall_left_center: {
    id: 'wall_left_center',
    layer: 'wall',
    position: [-1.99, 1.68, 0.0],
    rotationY: Math.PI / 2,
    label: 'Left Wall',
  },
};

export const ALL_SLOT_TRANSFORMS: Record<string, SlotTransform> = {
  ...SURFACE_SLOT_TRANSFORMS,
  ...WALL_SLOT_TRANSFORMS,
};

const ROOM_SLOT_TRANSFORMS: Record<RoomThemeId, Record<string, SlotTransform>> = {
  starter_room: {
    desk_mat: {
      id: 'desk_mat',
      layer: 'surface',
      position: [-0.2, 0.745, -1.25],
      rotationY: 0,
      label: 'Desk Mat',
    },
    desk_back_center: {
      id: 'desk_back_center',
      layer: 'surface',
      position: [-0.2, 0.745, -1.6],
      rotationY: 0,
      label: 'Desk Center',
    },
    desk_back_left: {
      id: 'desk_back_left',
      layer: 'surface',
      position: [-0.8, 0.745, -1.6],
      rotationY: 0,
      label: 'Desk Back Left',
    },
    desk_back_right: {
      id: 'desk_back_right',
      layer: 'surface',
      position: [0.36, 0.745, -1.6],
      rotationY: 0,
      label: 'Desk Back Right',
    },
    desk_front_left: {
      id: 'desk_front_left',
      layer: 'surface',
      position: [-0.78, 0.745, -1.2],
      rotationY: 0,
      label: 'Desk Front Left',
    },
    desk_front_right: {
      id: 'desk_front_right',
      layer: 'surface',
      position: [0.36, 0.745, -1.2],
      rotationY: 0,
      label: 'Desk Front Right',
    },
    desk_side_shelf: {
      id: 'desk_side_shelf',
      layer: 'surface',
      position: [0.82, 0.585, -1.42],
      rotationY: 0,
      label: 'Side Table Top',
    },
    wall_back_left: {
      id: 'wall_back_left',
      layer: 'wall',
      position: [-1.48, 1.68, -1.97],
      rotationY: 0,
      label: 'Back Left Wall',
    },
    wall_back_right: {
      id: 'wall_back_right',
      layer: 'wall',
      position: [1.32, 1.68, -1.97],
      rotationY: 0,
      label: 'Back Right Wall',
    },
    wall_left_center: {
      id: 'wall_left_center',
      layer: 'wall',
      position: [-1.97, 1.68, 0.2],
      rotationY: Math.PI / 2,
      label: 'Left Wall',
    },
  },
  walnut_studio: {
    desk_mat: {
      id: 'desk_mat',
      layer: 'surface',
      position: [-1.34, 0.746, 0.02],
      rotationY: Math.PI / 2,
      label: 'Desk Mat',
    },
    desk_back_center: {
      id: 'desk_back_center',
      layer: 'surface',
      position: [-1.62, 0.745, 0.02],
      rotationY: Math.PI / 2,
      label: 'Desk Center',
    },
    desk_back_left: {
      id: 'desk_back_left',
      layer: 'surface',
      position: [-1.58, 0.745, 0.56],
      rotationY: Math.PI / 2,
      label: 'Desk Back Left',
    },
    desk_back_right: {
      id: 'desk_back_right',
      layer: 'surface',
      position: [-1.58, 0.745, -0.54],
      rotationY: Math.PI / 2,
      label: 'Desk Back Right',
    },
    desk_front_left: {
      id: 'desk_front_left',
      layer: 'surface',
      position: [-1.26, 0.745, 0.58],
      rotationY: Math.PI / 2,
      label: 'Desk Front Left',
    },
    desk_front_right: {
      id: 'desk_front_right',
      layer: 'surface',
      position: [-1.26, 0.745, -0.52],
      rotationY: Math.PI / 2,
      label: 'Desk Front Right',
    },
    desk_side_shelf: {
      id: 'desk_side_shelf',
      layer: 'surface',
      position: [0.62, 0.745, -1.7],
      rotationY: 0,
      label: 'Credenza Top',
    },
    wall_back_left: {
      id: 'wall_back_left',
      layer: 'wall',
      position: [-1.42, 1.72, -1.97],
      rotationY: 0,
      label: 'Back Left Wall',
    },
    wall_back_right: {
      id: 'wall_back_right',
      layer: 'wall',
      position: [1.42, 1.72, -1.97],
      rotationY: 0,
      label: 'Back Right Wall',
    },
    wall_left_center: {
      id: 'wall_left_center',
      layer: 'wall',
      position: [-1.97, 1.85, 0.85],
      rotationY: Math.PI / 2,
      label: 'Left Wall',
    },
  },
  nyc_apartment: {
    desk_mat: {
      id: 'desk_mat',
      layer: 'surface',
      position: [-0.17, 0.743, -1.18],
      rotationY: 0,
      label: 'Desk Mat',
    },
    desk_back_center: {
      id: 'desk_back_center',
      layer: 'surface',
      position: [-0.17, 0.742, -1.56],
      rotationY: 0,
      label: 'Desk Center',
    },
    desk_back_left: {
      id: 'desk_back_left',
      layer: 'surface',
      position: [-0.82, 0.742, -1.55],
      rotationY: 0,
      label: 'Desk Back Left',
    },
    desk_back_right: {
      id: 'desk_back_right',
      layer: 'surface',
      position: [0.46, 0.742, -1.55],
      rotationY: 0,
      label: 'Desk Back Right',
    },
    desk_front_left: {
      id: 'desk_front_left',
      layer: 'surface',
      position: [-0.78, 0.742, -1.16],
      rotationY: 0,
      label: 'Desk Front Left',
    },
    desk_front_right: {
      id: 'desk_front_right',
      layer: 'surface',
      position: [0.42, 0.742, -1.16],
      rotationY: 0,
      label: 'Desk Front Right',
    },
    desk_side_shelf: {
      id: 'desk_side_shelf',
      layer: 'surface',
      position: [-1.48, 0.702, -0.78],
      rotationY: Math.PI / 2,
      label: 'Workbench Top',
    },
    wall_back_left: {
      id: 'wall_back_left',
      layer: 'wall',
      position: [-1.7, 1.72, -1.97],
      rotationY: 0,
      label: 'Back Left Wall',
    },
    wall_back_right: {
      id: 'wall_back_right',
      layer: 'wall',
      position: [1.56, 1.72, -1.97],
      rotationY: 0,
      label: 'Back Right Wall',
    },
    wall_left_center: {
      id: 'wall_left_center',
      layer: 'wall',
      position: [-1.97, 1.72, 0.25],
      rotationY: Math.PI / 2,
      label: 'Left Wall',
    },
  },
  indo_kos_rain: {
    desk_mat: {
      id: 'desk_mat',
      layer: 'surface',
      position: [-0.2, 0.746, -1.34],
      rotationY: 0,
      label: 'Desk Mat',
    },
    desk_back_center: {
      id: 'desk_back_center',
      layer: 'surface',
      position: [-0.2, 0.745, -1.58],
      rotationY: 0,
      label: 'Desk Center',
    },
    desk_back_left: {
      id: 'desk_back_left',
      layer: 'surface',
      position: [-0.72, 0.745, -1.58],
      rotationY: 0,
      label: 'Desk Back Left',
    },
    desk_back_right: {
      id: 'desk_back_right',
      layer: 'surface',
      position: [0.32, 0.745, -1.58],
      rotationY: 0,
      label: 'Desk Back Right',
    },
    desk_front_left: {
      id: 'desk_front_left',
      layer: 'surface',
      position: [-0.72, 0.745, -1.2],
      rotationY: 0,
      label: 'Desk Front Left',
    },
    desk_front_right: {
      id: 'desk_front_right',
      layer: 'surface',
      position: [0.32, 0.745, -1.2],
      rotationY: 0,
      label: 'Desk Front Right',
    },
    desk_side_shelf: {
      id: 'desk_side_shelf',
      layer: 'surface',
      position: [-1.74, 1.125, 0.68],
      rotationY: Math.PI / 2,
      label: 'Kos Bookshelf Top',
    },
    wall_back_left: {
      id: 'wall_back_left',
      layer: 'wall',
      position: [-1.56, 1.7, -1.97],
      rotationY: 0,
      label: 'Back Left Wall',
    },
    wall_back_right: {
      id: 'wall_back_right',
      layer: 'wall',
      position: [1.38, 1.7, -1.97],
      rotationY: 0,
      label: 'Back Right Wall',
    },
    wall_left_center: {
      id: 'wall_left_center',
      layer: 'wall',
      position: [-1.97, 1.7, 0.68],
      rotationY: Math.PI / 2,
      label: 'Left Wall',
    },
  },
};

export function getSlotTransformsForRoom(roomId: RoomThemeId): Record<string, SlotTransform> {
  return ROOM_SLOT_TRANSFORMS[roomId] ?? ROOM_SLOT_TRANSFORMS.walnut_studio;
}

const GENERAL_SURFACE_SLOTS = [
  'desk_back_left',
  'desk_back_right',
  'desk_front_left',
  'desk_front_right',
  'desk_side_shelf',
] as const;

const ALL_WALL_SLOTS = [
  'wall_back_left',
  'wall_back_right',
  'wall_left_center',
] as const;

export function getAllowedSlotsForItem(itemId: string): readonly string[] {
  const item = getCatalogItem(itemId);
  if (!item) return [];
  if (item.layer === 'wall') return ALL_WALL_SLOTS;
  if (item.layer === 'surface') {
    if (itemId === 'prop_deskmat') return ['desk_mat'];
    if (itemId === 'prop_monitor_uw') return ['desk_back_center'];
    return GENERAL_SURFACE_SLOTS;
  }
  return [];
}

export const ROOM_SURFACE_GRIDS: Record<RoomThemeId, readonly SurfaceGridConfig[]> = {
  starter_room: [
    {
      id: DEFAULT_SURFACE_ID,
      label: 'Wooden Desk',
      cols: 6,
      rows: 3,
      cellSize: 0.25,
      origin: [-0.25, 0.744, -1.6],
      rotationY: 0,
    },
  ],
  walnut_studio: [
    {
      id: DEFAULT_SURFACE_ID,
      label: 'Studio Desk',
      cols: 6,
      rows: 3,
      cellSize: 0.24,
      origin: [-1.44, 0.745, 0.02],
      rotationY: Math.PI / 2,
    },
  ],
  nyc_apartment: [
    {
      id: DEFAULT_SURFACE_ID,
      label: 'NYC Desk',
      cols: 6,
      rows: 3,
      cellSize: 0.24,
      origin: [-0.17, 0.743, -1.38],
      rotationY: 0,
    },
  ],
  indo_kos_rain: [
    {
      id: DEFAULT_SURFACE_ID,
      label: 'Meja Kos',
      cols: 6,
      rows: 3,
      cellSize: 0.23,
      origin: [-0.2, 0.745, -1.4],
      rotationY: 0,
    },
  ],
};

export function getSurfaceGridsForRoom(roomId: RoomThemeId): readonly SurfaceGridConfig[] {
  return ROOM_SURFACE_GRIDS[roomId] ?? ROOM_SURFACE_GRIDS.starter_room;
}

export function getSurfaceGrid(
  roomId: RoomThemeId,
  surfaceId: string = DEFAULT_SURFACE_ID,
): SurfaceGridConfig {
  const list = getSurfaceGridsForRoom(roomId);
  return list.find((s) => s.id === surfaceId) ?? list[0];
}

export function isSurfaceCellInBounds(
  cell: GridCell,
  surface: SurfaceGridConfig,
): boolean {
  return (
    Number.isInteger(cell.gridX) &&
    Number.isInteger(cell.gridZ) &&
    cell.gridX >= 0 &&
    cell.gridX < surface.cols &&
    cell.gridZ >= 0 &&
    cell.gridZ < surface.rows
  );
}

export function getSurfaceCellWorldCenter(
  surface: SurfaceGridConfig,
  surfaceX: number,
  surfaceZ: number,
  footprint?: readonly [number, number],
  rotation?: RotationDeg,
): [number, number, number] {
  const [w, d] = footprint ? getRotatedFootprint(footprint, rotation ?? 0) : [1, 1];
  const lx = (surfaceX + (w - 1) / 2 - (surface.cols - 1) / 2) * surface.cellSize;
  const lz = (surfaceZ + (d - 1) / 2 - (surface.rows - 1) / 2) * surface.cellSize;
  const cos = Math.cos(surface.rotationY);
  const sin = Math.sin(surface.rotationY);
  return [
    surface.origin[0] + lx * cos + lz * sin,
    surface.origin[1],
    surface.origin[2] - lx * sin + lz * cos,
  ];
}

export function migrateLegacySurfaceSlot(slotId?: string): {
  surfaceId: string;
  surfaceX: number;
  surfaceZ: number;
} {
  switch (slotId) {
    case 'desk_mat':
      return { surfaceId: DEFAULT_SURFACE_ID, surfaceX: 1, surfaceZ: 1 };
    case 'desk_back_center':
      return { surfaceId: DEFAULT_SURFACE_ID, surfaceX: 1, surfaceZ: 0 };
    case 'desk_back_left':
      return { surfaceId: DEFAULT_SURFACE_ID, surfaceX: 0, surfaceZ: 0 };
    case 'desk_back_right':
      return { surfaceId: DEFAULT_SURFACE_ID, surfaceX: 5, surfaceZ: 0 };
    case 'desk_front_left':
      return { surfaceId: DEFAULT_SURFACE_ID, surfaceX: 0, surfaceZ: 2 };
    case 'desk_front_right':
      return { surfaceId: DEFAULT_SURFACE_ID, surfaceX: 5, surfaceZ: 2 };
    case 'desk_side_shelf':
      return { surfaceId: DEFAULT_SURFACE_ID, surfaceX: 4, surfaceZ: 0 };
    default:
      return { surfaceId: DEFAULT_SURFACE_ID, surfaceX: 0, surfaceZ: 0 };
  }
}

// Maps grid (0..cols-1, 0..rows-1) to world coordinates anchored at (-1.75, -1.75)
// so future Tuber-Simulator-style room expansion (+X/+Z) never shifts existing furniture.
export function gridToWorld(
  gridX: number,
  gridZ: number,
  cols: number = GRID_SIZE,
  rows: number = GRID_SIZE,
): [number, number] {
  void cols;
  void rows;
  const offset = (GRID_SIZE * CELL_SIZE) / 2 - CELL_SIZE / 2; // 1.75
  return [gridX * CELL_SIZE - offset, gridZ * CELL_SIZE - offset];
}

export function getRotatedFootprint(
  footprint: readonly [number, number],
  rotation: RotationDeg,
): [number, number] {
  if (rotation === 90 || rotation === 270) {
    return [footprint[1], footprint[0]];
  }
  return [footprint[0], footprint[1]];
}

export function getFootprintWorldCenter(
  gridX: number,
  gridZ: number,
  footprint: readonly [number, number],
  rotation: RotationDeg,
): [number, number] {
  const [w, d] = getRotatedFootprint(footprint, rotation);
  const [wx, wz] = gridToWorld(gridX, gridZ);
  return [wx + (w - 1) * (CELL_SIZE / 2), wz + (d - 1) * (CELL_SIZE / 2)];
}

export function getOccupiedCells(
  gridX: number,
  gridZ: number,
  footprint: readonly [number, number],
  rotation: RotationDeg,
): GridCell[] {
  const [w, d] = getRotatedFootprint(footprint, rotation);
  const cells: GridCell[] = [];
  for (let dx = 0; dx < w; dx++) {
    for (let dz = 0; dz < d; dz++) {
      cells.push({ gridX: gridX + dx, gridZ: gridZ + dz });
    }
  }
  return cells;
}

export function isCellInBounds(
  cell: GridCell,
  cols: number = GRID_SIZE,
  rows: number = GRID_SIZE,
): boolean {
  return (
    Number.isInteger(cell.gridX) &&
    Number.isInteger(cell.gridZ) &&
    cell.gridX >= 0 &&
    cell.gridX < cols &&
    cell.gridZ >= 0 &&
    cell.gridZ < rows
  );
}

export function isReservedMainCell(cell: GridCell, roomId?: RoomThemeId): boolean {
  return getReservedMainCellsForRoom(roomId).some(
    (reserved) => reserved.gridX === cell.gridX && reserved.gridZ === cell.gridZ,
  );
}

export function isNoBlockZone(cell: GridCell, roomId?: RoomThemeId): boolean {
  const zone = getNoBlockZoneForRoom(roomId);
  return cell.gridX === zone.gridX && cell.gridZ === zone.gridZ;
}

export function canPlaceItem(
  candidate: PlacedItem,
  existingItems: readonly PlacedItem[],
  ignoreInstanceId?: string,
  roomId?: RoomThemeId,
  bounds?: RoomGridBounds,
): boolean {
  const catalogItem = getCatalogItem(candidate.itemId);
  if (!catalogItem) return false;
  if (candidate.layer !== catalogItem.layer) return false;

  // Ergonomic chair replaces the default chair via equippedChairId, never placed on grid.
  if (candidate.itemId === ERGONOMIC_CHAIR_ID) return false;

  const others = existingItems.filter(
    (item) => item.instanceId !== ignoreInstanceId && item.instanceId !== candidate.instanceId,
  );

  // Wall items snap to predefined slotIds (1 item per slot).
  if (candidate.layer === 'wall') {
    if (!candidate.slotId) return false;
    const allowedSlots = getAllowedSlotsForItem(candidate.itemId);
    if (!allowedSlots.includes(candidate.slotId)) return false;
    return !others.some((item) => item.slotId === candidate.slotId);
  }

  // Surface items use the nested local sub-grid (e.g., 6x3 desk grid) with underlay vs prop sub-layers.
  if (candidate.layer === 'surface') {
    if (candidate.surfaceX === undefined || candidate.surfaceZ === undefined) {
      return false;
    }
    const targetSurfaceId = candidate.surfaceId ?? DEFAULT_SURFACE_ID;
    const surface = getSurfaceGrid(roomId ?? 'starter_room', targetSurfaceId);
    const candidateCells = getOccupiedCells(
      candidate.surfaceX,
      candidate.surfaceZ,
      catalogItem.footprint,
      candidate.rotation,
    );
    if (!candidateCells.every((cell) => isSurfaceCellInBounds(cell, surface))) {
      return false;
    }

    const candidateRole = catalogItem.surfaceRole ?? 'prop';
    const occupiedKeys = new Set<string>();
    for (const item of others) {
      if (item.layer !== 'surface') continue;
      if ((item.surfaceId ?? DEFAULT_SURFACE_ID) !== targetSurfaceId) continue;
      if (item.surfaceX === undefined || item.surfaceZ === undefined) continue;
      const otherCatalog = getCatalogItem(item.itemId);
      if (!otherCatalog) continue;
      const otherRole = otherCatalog.surfaceRole ?? 'prop';
      if (otherRole !== candidateRole) continue;
      for (const cell of getOccupiedCells(
        item.surfaceX,
        item.surfaceZ,
        otherCatalog.footprint,
        item.rotation,
      )) {
        occupiedKeys.add(`${cell.gridX},${cell.gridZ}`);
      }
    }

    return candidateCells.every((cell) => !occupiedKeys.has(`${cell.gridX},${cell.gridZ}`));
  }

  // Flooring and main items occupy dynamic room grid cells (8x8 initially, expandable later).
  if (candidate.gridX === undefined || candidate.gridZ === undefined) {
    return false;
  }

  const maxCols = bounds?.cols ?? GRID_SIZE;
  const maxRows = bounds?.rows ?? GRID_SIZE;

  const candidateCells = getOccupiedCells(
    candidate.gridX,
    candidate.gridZ,
    catalogItem.footprint,
    candidate.rotation,
  );

  if (!candidateCells.every((cell) => isCellInBounds(cell, maxCols, maxRows))) {
    return false;
  }

  if (candidate.layer === 'main' && candidateCells.some((cell) => isReservedMainCell(cell, roomId))) {
    return false;
  }

  const occupiedKeys = new Set<string>();
  for (const item of others) {
    if (item.layer !== candidate.layer) continue;
    if (item.gridX === undefined || item.gridZ === undefined) continue;
    const otherCatalog = getCatalogItem(item.itemId);
    if (!otherCatalog) continue;
    for (const cell of getOccupiedCells(
      item.gridX,
      item.gridZ,
      otherCatalog.footprint,
      item.rotation,
    )) {
      occupiedKeys.add(`${cell.gridX},${cell.gridZ}`);
    }
  }

  return candidateCells.every((cell) => !occupiedKeys.has(`${cell.gridX},${cell.gridZ}`));
}
