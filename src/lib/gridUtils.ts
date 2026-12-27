import {
  ERGONOMIC_CHAIR_ID,
  STARTER_CHAIR_ID,
  getCatalogItem,
  isChairItemId,
  isDeskItemId,
  isWindowItemId,
} from '../data/catalog.ts';
import type {
  PlacedItem,
  RoomGridBounds,
  RoomThemeId,
  RotationDeg,
  StarterRoomTier,
  WallId,
} from '../types/loftin.ts';
import { getStarterRoomBounds } from './progression.ts';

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
  // Starter room floor is open; movable desk/chair reserve their own cells dynamically.
  starter_room: [],
  // Brick pillar sits at the back-left corner (0, 0).
  walnut_studio: [{ gridX: 0, gridZ: 0 }],
  nyc_apartment: [],
  indo_kos_rain: [],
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

export interface WallGridConfig {
  id: WallId;
  label: string;
  cols: number;
  rows: number;
  cellSize: number;
  baseY: number;
  wallOffset: number;
  rotationY: number;
  blockedCells: readonly { wallX: number; wallY: number }[];
}

function rectCells(
  xStart: number,
  xEnd: number,
  yStart: number,
  yEnd: number,
): readonly { wallX: number; wallY: number }[] {
  const cells: { wallX: number; wallY: number }[] = [];
  for (let y = yStart; y <= yEnd; y++) {
    for (let x = xStart; x <= xEnd; x++) {
      cells.push({ wallX: x, wallY: y });
    }
  }
  return cells;
}

export const WINDOW_OPENING_WIDTH = 1.44;
export const WINDOW_OPENING_HEIGHT = 1.4;

export interface WallPanelRect {
  uCenter: number;
  yCenter: number;
  width: number;
  height: number;
}

export interface WallOpening {
  wallId: WallId;
  uCenter: number;
  yCenter: number;
  width: number;
  height: number;
}

export const ROOM_WALL_GRIDS: Record<RoomThemeId, readonly WallGridConfig[]> = {
  starter_room: [
    {
      id: 'wall_back',
      label: 'Back Wall',
      cols: 8,
      rows: 4,
      cellSize: 0.5,
      baseY: 0.7,
      wallOffset: -1.985,
      rotationY: 0,
      blockedCells: [],
    },
    {
      id: 'wall_left',
      label: 'Left Wall',
      cols: 8,
      rows: 4,
      cellSize: 0.5,
      baseY: 0.7,
      wallOffset: -1.985,
      rotationY: Math.PI / 2,
      blockedCells: [],
    },
  ],
  walnut_studio: [
    {
      id: 'wall_back',
      label: 'Back Wall',
      cols: 8,
      rows: 4,
      cellSize: 0.5,
      baseY: 0.7,
      wallOffset: -1.985,
      rotationY: 0,
      blockedCells: rectCells(2, 4, 1, 3),
    },
    {
      id: 'wall_left',
      label: 'Left Wall',
      cols: 8,
      rows: 4,
      cellSize: 0.5,
      baseY: 0.7,
      wallOffset: -1.985,
      rotationY: Math.PI / 2,
      blockedCells: [],
    },
  ],
  nyc_apartment: [
    {
      id: 'wall_back',
      label: 'Back Wall',
      cols: 8,
      rows: 4,
      cellSize: 0.5,
      baseY: 0.7,
      wallOffset: -1.985,
      rotationY: 0,
      blockedCells: rectCells(1, 6, 1, 3),
    },
    {
      id: 'wall_left',
      label: 'Left Wall',
      cols: 8,
      rows: 4,
      cellSize: 0.5,
      baseY: 0.7,
      wallOffset: -1.985,
      rotationY: Math.PI / 2,
      blockedCells: [],
    },
  ],
  indo_kos_rain: [
    {
      id: 'wall_back',
      label: 'Back Wall',
      cols: 8,
      rows: 4,
      cellSize: 0.5,
      baseY: 0.7,
      wallOffset: -1.985,
      rotationY: 0,
      blockedCells: rectCells(2, 4, 1, 3),
    },
    {
      id: 'wall_left',
      label: 'Left Wall',
      cols: 8,
      rows: 4,
      cellSize: 0.5,
      baseY: 0.7,
      wallOffset: -1.985,
      rotationY: Math.PI / 2,
      blockedCells: [],
    },
  ],
};

export function getRoomGridBounds(
  roomId: RoomThemeId,
  starterRoomTier: StarterRoomTier = 0,
): RoomGridBounds {
  if (roomId === 'starter_room') {
    return getStarterRoomBounds(starterRoomTier);
  }
  return { cols: GRID_SIZE, rows: GRID_SIZE };
}

export function getWallGridsForRoom(
  roomId: RoomThemeId,
  starterRoomTier: StarterRoomTier = 0,
): readonly WallGridConfig[] {
  const base = ROOM_WALL_GRIDS[roomId] ?? ROOM_WALL_GRIDS.starter_room;
  if (roomId !== 'starter_room') return base;
  const bounds = getStarterRoomBounds(starterRoomTier);
  if (bounds.cols === GRID_SIZE && bounds.rows === GRID_SIZE) return base;
  return base.map((wall) => ({
    ...wall,
    cols: wall.id === 'wall_back' ? bounds.cols : bounds.rows,
  }));
}

export function getWallGrid(
  roomId: RoomThemeId,
  wallId: WallId,
  starterRoomTier: StarterRoomTier = 0,
): WallGridConfig {
  const list = getWallGridsForRoom(roomId, starterRoomTier);
  return list.find((w) => w.id === wallId) ?? list[0];
}

export function isWallCellBlocked(
  wall: WallGridConfig,
  wallX: number,
  wallY: number,
): boolean {
  return wall.blockedCells.some((c) => c.wallX === wallX && c.wallY === wallY);
}

export function isWallCellInBounds(
  wall: WallGridConfig,
  wallX: number,
  wallY: number,
): boolean {
  return (
    Number.isInteger(wallX) &&
    Number.isInteger(wallY) &&
    wallX >= 0 &&
    wallX < wall.cols &&
    wallY >= 0 &&
    wallY < wall.rows
  );
}

export function getWallCellWorldCenter(
  wall: WallGridConfig,
  wallX: number,
  wallY: number,
  footprint?: readonly [number, number],
): [number, number, number] {
  const [w, h] = footprint ?? [1, 1];
  // Anchor horizontally at base GRID_SIZE (8) so expanding walls (+X/+Z) never shifts existing items.
  const u = (wallX + (w - 1) / 2 - (GRID_SIZE - 1) / 2) * wall.cellSize;
  const y = wall.baseY + (wallY + (h - 1) / 2) * wall.cellSize;
  return wall.id === 'wall_back' ? [u, y, wall.wallOffset] : [wall.wallOffset, y, u];
}

export function getWallOpeningsForRoom(
  roomId: RoomThemeId,
  placedItems: readonly PlacedItem[],
  starterRoomTier: StarterRoomTier = 0,
): WallOpening[] {
  if (roomId !== 'starter_room') return [];
  const openings: WallOpening[] = [];
  for (const item of placedItems) {
    if (
      !isWindowItemId(item.itemId) ||
      !item.wallId ||
      item.wallX === undefined ||
      item.wallY === undefined
    ) {
      continue;
    }
    const footprint = getCatalogItem(item.itemId)?.footprint ?? [3, 3];
    const wall = getWallGrid(roomId, item.wallId, starterRoomTier);
    const [wx, wy, wz] = getWallCellWorldCenter(wall, item.wallX, item.wallY, footprint);
    openings.push({
      wallId: item.wallId,
      uCenter: item.wallId === 'wall_back' ? wx : wz,
      yCenter: wy,
      width: Number((footprint[0] * CELL_SIZE - 0.06).toFixed(4)),
      height: Number((footprint[1] * CELL_SIZE - 0.1).toFixed(4)),
    });
  }
  return openings;
}

export function computeWallSegmentsWithCutouts(
  uMin: number,
  uMax: number,
  yMin: number,
  yMax: number,
  cutouts: readonly { uCenter: number; yCenter: number; width: number; height: number }[],
): WallPanelRect[] {
  let segments: WallPanelRect[] = [
    {
      uCenter: (uMin + uMax) / 2,
      yCenter: (yMin + yMax) / 2,
      width: uMax - uMin,
      height: yMax - yMin,
    },
  ];
  for (const cutout of cutouts) {
    const next: WallPanelRect[] = [];
    for (const seg of segments) {
      const su0 = seg.uCenter - seg.width / 2;
      const su1 = seg.uCenter + seg.width / 2;
      const sy0 = seg.yCenter - seg.height / 2;
      const sy1 = seg.yCenter + seg.height / 2;
      next.push(...computeWallSegmentsWithCutout(su0, su1, sy0, sy1, cutout));
    }
    segments = next;
  }
  return segments;
}

export function computeWallSegmentsWithCutout(
  uMin: number,
  uMax: number,
  yMin: number,
  yMax: number,
  cutout: { uCenter: number; yCenter: number; width: number; height: number } | null,
): WallPanelRect[] {
  const fullPanel: WallPanelRect = {
    uCenter: (uMin + uMax) / 2,
    yCenter: (yMin + yMax) / 2,
    width: uMax - uMin,
    height: yMax - yMin,
  };
  if (!cutout) return [fullPanel];

  const cutU0 = Math.max(uMin, cutout.uCenter - cutout.width / 2);
  const cutU1 = Math.min(uMax, cutout.uCenter + cutout.width / 2);
  const cutY0 = Math.max(yMin, cutout.yCenter - cutout.height / 2);
  const cutY1 = Math.min(yMax, cutout.yCenter + cutout.height / 2);

  if (cutU1 <= cutU0 + 1e-4 || cutY1 <= cutY0 + 1e-4) {
    return [fullPanel];
  }

  const panels: WallPanelRect[] = [];
  const minSize = 0.002;
  const fullH = yMax - yMin;
  const cutW = cutU1 - cutU0;

  // Left strip
  if (cutU0 - uMin > minSize && fullH > minSize) {
    panels.push({
      uCenter: (uMin + cutU0) / 2,
      yCenter: (yMin + yMax) / 2,
      width: cutU0 - uMin,
      height: fullH,
    });
  }
  // Right strip
  if (uMax - cutU1 > minSize && fullH > minSize) {
    panels.push({
      uCenter: (cutU1 + uMax) / 2,
      yCenter: (yMin + yMax) / 2,
      width: uMax - cutU1,
      height: fullH,
    });
  }
  // Bottom sill strip
  if (cutW > minSize && cutY0 - yMin > minSize) {
    panels.push({
      uCenter: (cutU0 + cutU1) / 2,
      yCenter: (yMin + cutY0) / 2,
      width: cutW,
      height: cutY0 - yMin,
    });
  }
  // Top header strip
  if (cutW > minSize && yMax - cutY1 > minSize) {
    panels.push({
      uCenter: (cutU0 + cutU1) / 2,
      yCenter: (cutY1 + yMax) / 2,
      width: cutW,
      height: yMax - cutY1,
    });
  }

  return panels;
}

export function migrateLegacyWallSlot(slotId?: string): {
  wallId: WallId;
  wallX: number;
  wallY: number;
} {
  switch (slotId) {
    case 'wall_back_left':
      return { wallId: 'wall_back', wallX: 1, wallY: 2 };
    case 'wall_back_right':
      return { wallId: 'wall_back', wallX: 6, wallY: 2 };
    case 'wall_left_center':
      return { wallId: 'wall_left', wallX: 3, wallY: 2 };
    default:
      return { wallId: 'wall_left', wallX: 3, wallY: 2 };
  }
}

export function getChairTuckOffset(itemId: string): number {
  const footprint = getCatalogItem(itemId)?.footprint ?? [1, 1];
  return footprint[1] >= 2 ? 0.37 : 0.12;
}

export function getDynamicChairTransform(
  placedItems: readonly PlacedItem[],
): { position: [number, number, number]; rotationY: number } | null {
  const chairs = placedItems.filter(
    (item) =>
      isChairItemId(item.itemId) &&
      item.gridX !== undefined &&
      item.gridZ !== undefined,
  );
  if (chairs.length === 0) {
    return null;
  }
  const chair = chairs.find((c) => c.itemId !== STARTER_CHAIR_ID) ?? chairs[0]!;
  const footprint = getCatalogItem(chair.itemId)?.footprint ?? [1, 1];
  const [cx, cz] = getFootprintWorldCenter(chair.gridX!, chair.gridZ!, footprint, chair.rotation);
  const rad = (chair.rotation * Math.PI) / 180;
  const tuck = getChairTuckOffset(chair.itemId);
  // Tuck chair seat along local -Z (chair forward direction)
  return {
    position: [cx - tuck * Math.sin(rad), 0, cz - tuck * Math.cos(rad)],
    rotationY: rad - Math.PI / 2,
  };
}

export function getDynamicDeskLockInCamera(
  placedItems: readonly PlacedItem[],
): {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
} | null {
  const desk = placedItems.find(
    (item) =>
      isDeskItemId(item.itemId) &&
      item.gridX !== undefined &&
      item.gridZ !== undefined,
  );
  if (!desk || desk.gridX === undefined || desk.gridZ === undefined) {
    return null;
  }
  const footprint = getCatalogItem(desk.itemId)?.footprint ?? [3, 2];
  const [dx, dz] = getFootprintWorldCenter(desk.gridX, desk.gridZ, footprint, desk.rotation);
  const rad = (desk.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const tx = dx + -0.1 * sin;
  const tz = dz + -0.1 * cos;
  const px = dx + 2.52 * sin;
  const pz = dz + 2.52 * cos;

  return {
    position: [px, 1.42, pz],
    target: [tx, 1.0, tz],
    fov: 45,
  };
}

export const ROOM_SURFACE_GRIDS: Record<RoomThemeId, readonly SurfaceGridConfig[]> = {
  starter_room: [
    {
      id: DEFAULT_SURFACE_ID,
      label: 'Wooden Desk',
      cols: 7,
      rows: 3,
      cellSize: 0.21,
      origin: [-0.25, 0.744, -1.55],
      rotationY: 0,
    },
  ],
  walnut_studio: [
    {
      id: DEFAULT_SURFACE_ID,
      label: 'Studio Desk',
      cols: 7,
      rows: 3,
      cellSize: 0.23,
      origin: [-1.44, 0.745, 0.02],
      rotationY: Math.PI / 2,
    },
  ],
  nyc_apartment: [
    {
      id: DEFAULT_SURFACE_ID,
      label: 'NYC Desk',
      cols: 7,
      rows: 3,
      cellSize: 0.23,
      origin: [-0.17, 0.743, -1.38],
      rotationY: 0,
    },
  ],
  indo_kos_rain: [
    {
      id: DEFAULT_SURFACE_ID,
      label: 'Meja Kos',
      cols: 7,
      rows: 3,
      cellSize: 0.21,
      origin: [-0.2, 0.745, -1.4],
      rotationY: 0,
    },
  ],
};

interface DeskSurfaceWingSpec {
  suffix: string;
  labelSuffix?: string;
  cols: number;
  rows: number;
  cellSize: number;
  localOffset: readonly [number, number, number];
}

const DESK_SURFACE_LAYOUTS: Record<string, readonly DeskSurfaceWingSpec[]> = {
  furn_desk_wood: [
    { suffix: '', cols: 7, rows: 3, cellSize: 0.21, localOffset: [0, 0.744, -0.05] },
  ],
  furn_desk_nyc: [
    { suffix: '', cols: 7, rows: 3, cellSize: 0.21, localOffset: [0, 0.744, -0.05] },
  ],
  furn_desk_kos: [
    { suffix: '', cols: 7, rows: 3, cellSize: 0.21, localOffset: [0, 0.744, -0.05] },
  ],
  furn_desk_walnut: [
    { suffix: '', cols: 7, rows: 3, cellSize: 0.24, localOffset: [0, 0.744, -0.05] },
  ],
  furn_desk_compact: [
    { suffix: '', cols: 5, rows: 3, cellSize: 0.19, localOffset: [0, 0.744, -0.08] },
  ],
  furn_desk_exec_curve: [
    { suffix: '', cols: 9, rows: 3, cellSize: 0.21, localOffset: [0, 0.744, -0.05] },
  ],
  furn_desk_l_left: [
    { suffix: '', cols: 7, rows: 3, cellSize: 0.21, localOffset: [-0.22, 0.744, -0.32] },
    {
      suffix: 'wing_r',
      labelSuffix: 'Right Wing',
      cols: 2,
      rows: 3,
      cellSize: 0.21,
      localOffset: [0.74, 0.744, 0.32],
    },
  ],
  furn_desk_l_right: [
    { suffix: '', cols: 7, rows: 3, cellSize: 0.21, localOffset: [0.22, 0.744, -0.32] },
    {
      suffix: 'wing_l',
      labelSuffix: 'Left Wing',
      cols: 2,
      rows: 3,
      cellSize: 0.21,
      localOffset: [-0.74, 0.744, 0.32],
    },
  ],
  furn_desk_corner: [
    { suffix: '', cols: 7, rows: 3, cellSize: 0.2, localOffset: [0, 0.744, -0.36] },
    {
      suffix: 'wing_l',
      labelSuffix: 'Left Wing',
      cols: 2,
      rows: 3,
      cellSize: 0.2,
      localOffset: [-0.48, 0.744, 0.36],
    },
  ],
  furn_desk_command: [
    { suffix: '', cols: 7, rows: 3, cellSize: 0.2, localOffset: [0, 0.744, -0.3] },
    {
      suffix: 'wing_l',
      labelSuffix: 'Left Wing',
      cols: 2,
      rows: 2,
      cellSize: 0.21,
      localOffset: [-0.74, 0.744, 0.34],
    },
    {
      suffix: 'wing_r',
      labelSuffix: 'Right Wing',
      cols: 2,
      rows: 2,
      cellSize: 0.21,
      localOffset: [0.74, 0.744, 0.34],
    },
  ],
};

export function getSurfaceGridsForRoom(
  roomId: RoomThemeId,
  placedItems?: readonly PlacedItem[],
): readonly SurfaceGridConfig[] {
  if (placedItems !== undefined) {
    const desks = placedItems.filter(
      (item) =>
        isDeskItemId(item.itemId) &&
        item.gridX !== undefined &&
        item.gridZ !== undefined,
    );
    if (desks.length === 0) {
      return [];
    }
    const surfaces: SurfaceGridConfig[] = [];
    desks.forEach((desk, deskIdx) => {
      const cat = getCatalogItem(desk.itemId);
      const footprint = cat?.footprint ?? [3, 2];
      const [dx, dz] = getFootprintWorldCenter(
        desk.gridX!,
        desk.gridZ!,
        footprint,
        desk.rotation,
      );
      const rotRad = (desk.rotation * Math.PI) / 180;
      const cos = Math.cos(rotRad);
      const sin = Math.sin(rotRad);
      const baseId = deskIdx === 0 ? DEFAULT_SURFACE_ID : `desk_${desk.instanceId}`;
      const baseLabel = cat?.name ?? 'Study Desk';
      const wings = DESK_SURFACE_LAYOUTS[desk.itemId] ?? [
        {
          suffix: '',
          cols: 7,
          rows: 3,
          cellSize: footprint[0] >= 4 ? 0.24 : 0.21,
          localOffset: [0, 0.744, -0.05] as const,
        },
      ];
      for (const wing of wings) {
        const [lx, ly, lz] = wing.localOffset;
        surfaces.push({
          id: wing.suffix ? `${baseId}_${wing.suffix}` : baseId,
          label: wing.labelSuffix ? `${baseLabel} (${wing.labelSuffix})` : baseLabel,
          cols: wing.cols,
          rows: wing.rows,
          cellSize: wing.cellSize,
          origin: [dx + lx * cos + lz * sin, ly, dz - lx * sin + lz * cos],
          rotationY: rotRad,
        });
      }
    });
    return surfaces;
  }
  return ROOM_SURFACE_GRIDS[roomId] ?? ROOM_SURFACE_GRIDS.starter_room;
}

export function getSurfaceGrid(
  roomId: RoomThemeId,
  surfaceId: string = DEFAULT_SURFACE_ID,
  placedItems?: readonly PlacedItem[],
): SurfaceGridConfig {
  const list = getSurfaceGridsForRoom(roomId, placedItems);
  return (
    list.find((s) => s.id === surfaceId) ??
    list[0] ??
    ROOM_SURFACE_GRIDS.starter_room[0]
  );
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
      return { surfaceId: DEFAULT_SURFACE_ID, surfaceX: 2, surfaceZ: 1 };
    case 'desk_back_center':
      return { surfaceId: DEFAULT_SURFACE_ID, surfaceX: 2, surfaceZ: 0 };
    case 'desk_back_left':
      return { surfaceId: DEFAULT_SURFACE_ID, surfaceX: 0, surfaceZ: 0 };
    case 'desk_back_right':
      return { surfaceId: DEFAULT_SURFACE_ID, surfaceX: 6, surfaceZ: 0 };
    case 'desk_front_left':
      return { surfaceId: DEFAULT_SURFACE_ID, surfaceX: 0, surfaceZ: 2 };
    case 'desk_front_right':
      return { surfaceId: DEFAULT_SURFACE_ID, surfaceX: 6, surfaceZ: 2 };
    case 'desk_side_shelf':
      return { surfaceId: DEFAULT_SURFACE_ID, surfaceX: 5, surfaceZ: 0 };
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
  occupiedOffsets?: readonly (readonly [number, number])[],
): GridCell[] {
  if (occupiedOffsets && occupiedOffsets.length > 0) {
    const [w, d] = footprint;
    return occupiedOffsets.map(([ox, oz]) => {
      if (rotation === 90) {
        return { gridX: gridX + oz, gridZ: gridZ + (w - 1 - ox) };
      }
      if (rotation === 180) {
        return { gridX: gridX + (w - 1 - ox), gridZ: gridZ + (d - 1 - oz) };
      }
      if (rotation === 270) {
        return { gridX: gridX + (d - 1 - oz), gridZ: gridZ + ox };
      }
      return { gridX: gridX + ox, gridZ: gridZ + oz };
    });
  }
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
  if (roomId !== undefined) return false;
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

  // Starter movable windows only apply to starter_room (other rooms have baked-in windows).
  if (isWindowItemId(candidate.itemId) && roomId && roomId !== 'starter_room') {
    return false;
  }

  const others = existingItems.filter(
    (item) => item.instanceId !== ignoreInstanceId && item.instanceId !== candidate.instanceId,
  );

  // Wall items use the 2D wall grid (8x4 on back wall and left wall).
  if (candidate.layer === 'wall') {
    if (
      !candidate.wallId ||
      candidate.wallX === undefined ||
      candidate.wallY === undefined
    ) {
      return false;
    }
    const baseWall = getWallGrid(roomId ?? 'starter_room', candidate.wallId);
    const wall =
      roomId === 'starter_room' && bounds
        ? {
            ...baseWall,
            cols: candidate.wallId === 'wall_back' ? bounds.cols : bounds.rows,
          }
        : baseWall;
    const [w, h] = catalogItem.footprint;
    const candidateWallCells: { wallX: number; wallY: number }[] = [];
    for (let dx = 0; dx < w; dx++) {
      for (let dy = 0; dy < h; dy++) {
        candidateWallCells.push({
          wallX: candidate.wallX + dx,
          wallY: candidate.wallY + dy,
        });
      }
    }
    if (
      !candidateWallCells.every(
        (c) =>
          isWallCellInBounds(wall, c.wallX, c.wallY) &&
          !isWallCellBlocked(wall, c.wallX, c.wallY),
      )
    ) {
      return false;
    }

    const occupiedWallKeys = new Set<string>();
    for (const item of others) {
      if (item.layer !== 'wall') continue;
      if (item.wallId !== candidate.wallId) continue;
      if (item.wallX === undefined || item.wallY === undefined) continue;
      const otherCatalog = getCatalogItem(item.itemId);
      if (!otherCatalog) continue;
      const [ow, oh] = otherCatalog.footprint;
      for (let dx = 0; dx < ow; dx++) {
        for (let dy = 0; dy < oh; dy++) {
          occupiedWallKeys.add(`${item.wallX + dx},${item.wallY + dy}`);
        }
      }
    }

    return candidateWallCells.every(
      (c) => !occupiedWallKeys.has(`${c.wallX},${c.wallY}`),
    );
  }

  // Surface items use the nested local sub-grid (e.g., 7x3 desk grid) with underlay vs prop sub-layers.
  if (candidate.layer === 'surface') {
    if (candidate.surfaceX === undefined || candidate.surfaceZ === undefined) {
      return false;
    }
    const targetSurfaceId = candidate.surfaceId ?? DEFAULT_SURFACE_ID;
    const surfaces = getSurfaceGridsForRoom(roomId ?? 'starter_room', existingItems);
    const surface = surfaces.find((s) => s.id === targetSurfaceId);
    if (!surface) return false;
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
    catalogItem.occupiedOffsets,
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
      otherCatalog.occupiedOffsets,
    )) {
      occupiedKeys.add(`${cell.gridX},${cell.gridZ}`);
    }
  }

  return candidateCells.every((cell) => !occupiedKeys.has(`${cell.gridX},${cell.gridZ}`));
}
