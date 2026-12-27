import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SURFACE_ID,
  WINDOW_OPENING_HEIGHT,
  WINDOW_OPENING_WIDTH,
  canPlaceItem,
  computeWallSegmentsWithCutout,
  computeWallSegmentsWithCutouts,
  getDynamicChairTransform,
  getFootprintWorldCenter,
  getOccupiedCells,
  getChairTuckOffset,
  getRoomGridBounds,
  getRotatedFootprint,
  getSurfaceCellWorldCenter,
  getSurfaceGrid,
  getSurfaceGridsForRoom,
  getWallCellWorldCenter,
  getWallGrid,
  getWallOpeningsForRoom,
  gridToWorld,
  migrateLegacySurfaceSlot,
  migrateLegacyWallSlot,
} from './gridUtils.ts';
import type { PlacedItem } from '../types/loftin.ts';

describe('gridUtils', () => {
  it('maps 8x8 grid coordinates to centered world coordinates', () => {
    expect(gridToWorld(0, 0)).toEqual([-1.75, -1.75]);
    expect(gridToWorld(7, 7)).toEqual([1.75, 1.75]);
    // Default desk 2x1 at (3,0)-(4,0) -> center (0, -1.75)
    expect(getFootprintWorldCenter(3, 0, [2, 1], 0)).toEqual([0, -1.75]);
  });

  it('keeps (0,0) anchored and supports dynamic future room expansion bounds', () => {
    expect(gridToWorld(0, 0, 10, 10)).toEqual([-1.75, -1.75]);
    const expandedStool: PlacedItem = {
      instanceId: 'stool-exp',
      itemId: 'furn_stool',
      layer: 'main',
      gridX: 9,
      gridZ: 9,
      rotation: 0,
    };
    expect(canPlaceItem(expandedStool, [], undefined, 'starter_room')).toBe(false);
    expect(
      canPlaceItem(expandedStool, [], undefined, 'starter_room', { cols: 10, rows: 10 }),
    ).toBe(true);
  });

  it('swaps footprint dimensions on 90 and 270 degree rotations', () => {
    expect(getRotatedFootprint([2, 3], 0)).toEqual([2, 3]);
    expect(getRotatedFootprint([2, 3], 90)).toEqual([3, 2]);
    expect(getRotatedFootprint([2, 3], 180)).toEqual([2, 3]);
    expect(getRotatedFootprint([2, 3], 270)).toEqual([3, 2]);

    expect(getOccupiedCells(0, 0, [2, 1], 90)).toEqual([
      { gridX: 0, gridZ: 0 },
      { gridX: 0, gridZ: 1 },
    ]);
  });

  it('rejects out-of-bounds footprints including after rotation', () => {
    const bed: PlacedItem = {
      instanceId: 'bed-1',
      itemId: 'furn_bed_mod', // 2x3
      layer: 'main',
      gridX: 6,
      gridZ: 5,
      rotation: 0,
    };
    expect(canPlaceItem(bed, [])).toBe(true); // occupies X 6..7, Z 5..7

    // Rotating to 90deg makes footprint 3x2 -> X 6..8 (out of bounds!)
    expect(canPlaceItem({ ...bed, rotation: 90 }, [])).toBe(false);
    expect(canPlaceItem({ ...bed, gridX: -1 }, [])).toBe(false);
  });

  it('blocks main items on reserved desk, chair, and No-Block Zone cells', () => {
    const stoolOnNoBlock: PlacedItem = {
      instanceId: 'stool-1',
      itemId: 'furn_stool',
      layer: 'main',
      gridX: 3,
      gridZ: 2,
      rotation: 0,
    };
    expect(canPlaceItem(stoolOnNoBlock, [])).toBe(false);

    // 2x1 bookshelf overlapping default desk (3,0)
    const shelfOnDesk: PlacedItem = {
      instanceId: 'shelf-1',
      itemId: 'furn_shelf',
      layer: 'main',
      gridX: 2,
      gridZ: 0,
      rotation: 0,
    };
    expect(canPlaceItem(shelfOnDesk, [])).toBe(false);

    // Clear spot beside window
    expect(canPlaceItem({ ...shelfOnDesk, gridX: 0, gridZ: 0 }, [])).toBe(true);
  });

  it('allows flooring items underneath main items and No-Block Zone, while blocking same-layer collisions', () => {
    const rug: PlacedItem = {
      instanceId: 'rug-1',
      itemId: 'floor_rug_1', // 3x2 flooring
      layer: 'flooring',
      gridX: 2,
      gridZ: 2,
      rotation: 0,
    };
    const stool: PlacedItem = {
      instanceId: 'stool-1',
      itemId: 'furn_stool', // 1x1 main
      layer: 'main',
      gridX: 2,
      gridZ: 2,
      rotation: 0,
    };

    expect(canPlaceItem(rug, [stool])).toBe(true);
    expect(canPlaceItem(stool, [rug])).toBe(true);

    const plant: PlacedItem = {
      instanceId: 'plant-1',
      itemId: 'furn_plant_lg',
      layer: 'main',
      gridX: 2,
      gridZ: 2,
      rotation: 0,
    };
    expect(canPlaceItem(plant, [stool])).toBe(false);
  });

  it('supports free placement on the 7x3 nested desk sub-grid with underlay layering and collision checks', () => {
    const desk = getSurfaceGrid('starter_room', DEFAULT_SURFACE_ID);
    expect(desk.cols).toBe(7);
    expect(desk.rows).toBe(3);

    const [cx, cy, cz] = getSurfaceCellWorldCenter(desk, 0, 0);
    expect(cx).toBeCloseTo(-0.88, 3);
    expect(cy).toBeCloseTo(0.744, 3);
    expect(cz).toBeCloseTo(-1.76, 3);

    const [centerX, , centerZ] = getSurfaceCellWorldCenter(desk, 3, 1);
    expect(centerX).toBeCloseTo(-0.25, 3);
    expect(centerZ).toBeCloseTo(-1.55, 3);

    const starterDesk: PlacedItem = {
      instanceId: 'starter_desk_test',
      itemId: 'furn_desk_wood',
      layer: 'main',
      gridX: 2,
      gridZ: 0,
      rotation: 0,
    };

    // Desk mat (underlay, 3x2) centered at (2, 1) -> X 2..4, Z 1..2
    const mat: PlacedItem = {
      instanceId: 'mat-1',
      itemId: 'prop_deskmat',
      layer: 'surface',
      surfaceId: DEFAULT_SURFACE_ID,
      surfaceX: 2,
      surfaceZ: 1,
      rotation: 0,
    };
    expect(canPlaceItem(mat, [starterDesk], undefined, 'starter_room')).toBe(true);

    // Laptop (prop, 2x1) can sit directly ON TOP of desk mat
    const laptop: PlacedItem = {
      instanceId: 'lap-1',
      itemId: 'prop_laptop',
      layer: 'surface',
      surfaceId: DEFAULT_SURFACE_ID,
      surfaceX: 2,
      surfaceZ: 1,
      rotation: 0,
    };
    expect(canPlaceItem(laptop, [starterDesk, mat], undefined, 'starter_room')).toBe(true);

    // Mug (prop, 1x1) colliding with laptop at (3, 1) is blocked
    const mugCollide: PlacedItem = {
      instanceId: 'mug-1',
      itemId: 'prop_mug',
      layer: 'surface',
      surfaceId: DEFAULT_SURFACE_ID,
      surfaceX: 3,
      surfaceZ: 1,
      rotation: 0,
    };
    expect(canPlaceItem(mugCollide, [starterDesk, mat, laptop], undefined, 'starter_room')).toBe(false);

    // Mug adjacent at (4, 1) succeeds (and still sits on top of desk mat)
    const mugClear: PlacedItem = { ...mugCollide, surfaceX: 4 };
    expect(canPlaceItem(mugClear, [starterDesk, mat, laptop], undefined, 'starter_room')).toBe(true);

    // Ultrawide Monitor (3x2) fits centered at (2, 0) and right-aligned at (4, 0), rejects overflow at (5, 0) and 90deg overflow at (0, 1)
    const monitorOk: PlacedItem = {
      instanceId: 'mon-1',
      itemId: 'prop_monitor_uw',
      layer: 'surface',
      surfaceId: DEFAULT_SURFACE_ID,
      surfaceX: 2,
      surfaceZ: 0,
      rotation: 0,
    };
    expect(canPlaceItem(monitorOk, [starterDesk, mat], undefined, 'starter_room')).toBe(true);
    expect(canPlaceItem({ ...monitorOk, surfaceX: 4 }, [starterDesk], undefined, 'starter_room')).toBe(true);
    expect(canPlaceItem({ ...monitorOk, surfaceX: 5 }, [starterDesk], undefined, 'starter_room')).toBe(false);
    expect(
      canPlaceItem({ ...monitorOk, surfaceX: 0, surfaceZ: 1, rotation: 90 }, [starterDesk], undefined, 'starter_room'),
    ).toBe(false);

    // Second desk mat overlapping the first underlay is blocked
    const mat2: PlacedItem = { ...mat, instanceId: 'mat-2', surfaceX: 3, surfaceZ: 1 };
    expect(canPlaceItem(mat2, [starterDesk, mat], undefined, 'starter_room')).toBe(false);

    // Ergonomic chair is never placed on grid
    const ergoChair: PlacedItem = {
      instanceId: 'chair-1',
      itemId: 'furn_chair_ergo',
      layer: 'main',
      gridX: 0,
      gridZ: 5,
      rotation: 0,
    };
    expect(canPlaceItem(ergoChair, [])).toBe(false);
  });

  it('migrates legacy surface slotIds to valid 7x3 sub-grid coordinates', () => {
    expect(migrateLegacySurfaceSlot('desk_mat')).toEqual({
      surfaceId: DEFAULT_SURFACE_ID,
      surfaceX: 2,
      surfaceZ: 1,
    });
    expect(migrateLegacySurfaceSlot('desk_front_right')).toEqual({
      surfaceId: DEFAULT_SURFACE_ID,
      surfaceX: 6,
      surfaceZ: 2,
    });
    expect(migrateLegacySurfaceSlot(undefined)).toEqual({
      surfaceId: DEFAULT_SURFACE_ID,
      surfaceX: 0,
      surfaceZ: 0,
    });
  });

  it('reserves only architectural pillar cells for walnut_studio while keeping other room floors open', () => {
    const walnutPillar: PlacedItem = {
      instanceId: 'stool-pillar',
      itemId: 'furn_stool',
      layer: 'main',
      gridX: 0,
      gridZ: 0,
      rotation: 0,
    };
    expect(canPlaceItem(walnutPillar, [], undefined, 'walnut_studio')).toBe(false);
    expect(canPlaceItem(walnutPillar, [], undefined, 'nyc_apartment')).toBe(true);
    expect(canPlaceItem(walnutPillar, [], undefined, 'indo_kos_rain')).toBe(true);

    const walnutOpen: PlacedItem = { ...walnutPillar, gridX: 2, gridZ: 3 };
    expect(canPlaceItem(walnutOpen, [], undefined, 'walnut_studio')).toBe(true);
    expect(canPlaceItem({ ...walnutPillar, gridX: 3, gridZ: 3 }, [], undefined, 'nyc_apartment')).toBe(true);

    // 4x2 walnut desk yields a 7x3 surface sub-grid with cellSize 0.24
    const walnutDesk: PlacedItem = {
      instanceId: 'w-desk',
      itemId: 'furn_desk_walnut',
      layer: 'main',
      gridX: 0,
      gridZ: 2,
      rotation: 90,
    };
    const wSurfaces = getSurfaceGridsForRoom('walnut_studio', [walnutDesk]);
    expect(wSurfaces).toHaveLength(1);
    expect(wSurfaces[0]?.cols).toBe(7);
    expect(wSurfaces[0]?.rows).toBe(3);
    expect(wSurfaces[0]?.cellSize).toBeCloseTo(0.24, 3);

    // Dynamic chair transform recognizes theme chairs too
    const nycChair: PlacedItem = {
      instanceId: 'n-chair',
      itemId: 'furn_chair_nyc',
      layer: 'main',
      gridX: 3,
      gridZ: 2,
      rotation: 0,
    };
    expect(getDynamicChairTransform([nycChair])).not.toBeNull();
  });

  it('supports movable starter desk/chair, parent-child desk sub-grid, and dynamic chair transform', () => {
    const desk: PlacedItem = {
      instanceId: 'desk-1',
      itemId: 'furn_desk_wood',
      layer: 'main',
      gridX: 4,
      gridZ: 4,
      rotation: 90,
    };
    expect(canPlaceItem(desk, [], undefined, 'starter_room')).toBe(true);

    // Sub-grid moves and rotates dynamically with the desk
    const rotatedSurfaces = getSurfaceGridsForRoom('starter_room', [desk]);
    expect(rotatedSurfaces).toHaveLength(1);
    expect(rotatedSurfaces[0]?.rotationY).toBeCloseTo(Math.PI / 2, 4);

    // Storing desk removes its surface sub-grid and rejects surface placement
    expect(getSurfaceGridsForRoom('starter_room', [])).toEqual([]);
    const notebookNoDesk: PlacedItem = {
      instanceId: 'nb-1',
      itemId: 'prop_notebook',
      layer: 'surface',
      surfaceId: DEFAULT_SURFACE_ID,
      surfaceX: 0,
      surfaceZ: 0,
      rotation: 0,
    };
    expect(canPlaceItem(notebookNoDesk, [], undefined, 'starter_room')).toBe(false);
    expect(canPlaceItem(notebookNoDesk, [desk], undefined, 'starter_room')).toBe(true);

    // Dynamic chair transform follows position & rotation
    const chair0: PlacedItem = {
      instanceId: 'chair-0',
      itemId: 'furn_chair_wood',
      layer: 'main',
      gridX: 3,
      gridZ: 2,
      rotation: 0,
    };
    const t0 = getDynamicChairTransform([chair0]);
    expect(t0).not.toBeNull();
    expect(t0?.position[0]).toBeCloseTo(-0.25, 3);
    expect(t0?.position[2]).toBeCloseTo(-0.87, 3);
    expect(t0?.rotationY).toBeCloseTo(-Math.PI / 2, 4);

    const t90 = getDynamicChairTransform([{ ...chair0, rotation: 90 }]);
    expect(t90?.rotationY).toBeCloseTo(0, 4);
  });

  it('supports 8x4 2D wall grid with movable starter window, static non-starter blockedCells, multi-cell guitar, and legacy migration', () => {
    const backWall = getWallGrid('starter_room', 'wall_back');
    const [wx, wy, wz] = getWallCellWorldCenter(backWall, 0, 0);
    expect(wx).toBeCloseTo(-1.75, 3);
    expect(wy).toBeCloseTo(0.7, 3);
    expect(wz).toBeCloseTo(-1.985, 3);

    const starterWindow: PlacedItem = {
      instanceId: 'win-1',
      itemId: 'wall_window_wood',
      layer: 'wall',
      wallId: 'wall_back',
      wallX: 2,
      wallY: 1,
      rotation: 0,
    };

    // Starter room blocks cells dynamically via placed window, not static blockedCells
    const clockOk: PlacedItem = {
      instanceId: 'clk-1',
      itemId: 'wall_clock',
      layer: 'wall',
      wallId: 'wall_back',
      wallX: 1,
      wallY: 2,
      rotation: 0,
    };
    expect(canPlaceItem(clockOk, [starterWindow], undefined, 'starter_room')).toBe(true);
    expect(
      canPlaceItem({ ...clockOk, wallX: 3, wallY: 2 }, [starterWindow], undefined, 'starter_room'),
    ).toBe(false);

    // Moving the window to wall_left frees wall_back and blocks wall_left
    const movedWindow: PlacedItem = { ...starterWindow, wallId: 'wall_left', wallX: 2, wallY: 1 };
    expect(
      canPlaceItem({ ...clockOk, wallX: 3, wallY: 2 }, [movedWindow], undefined, 'starter_room'),
    ).toBe(true);
    expect(
      canPlaceItem(
        { ...clockOk, wallId: 'wall_left', wallX: 3, wallY: 2 },
        [movedWindow],
        undefined,
        'starter_room',
      ),
    ).toBe(false);

    // Non-starter rooms retain static window blockedCells and reject movable starter window
    expect(
      canPlaceItem({ ...clockOk, wallX: 3, wallY: 2 }, [], undefined, 'walnut_studio'),
    ).toBe(false);
    expect(canPlaceItem(starterWindow, [], undefined, 'walnut_studio')).toBe(false);
    expect(canPlaceItem(starterWindow, [], undefined, 'nyc_apartment')).toBe(false);
    expect(canPlaceItem(starterWindow, [], undefined, 'indo_kos_rain')).toBe(false);

    // Tall guitar (1x2) fits on left wall at (2, 2), rejects overflow at (2, 3), and rejects collision
    const guitarOk: PlacedItem = {
      instanceId: 'gtr-1',
      itemId: 'wall_guitar',
      layer: 'wall',
      wallId: 'wall_left',
      wallX: 2,
      wallY: 2,
      rotation: 0,
    };
    expect(canPlaceItem(guitarOk, [], undefined, 'starter_room')).toBe(true);
    expect(
      canPlaceItem({ ...guitarOk, wallY: 3 }, [], undefined, 'starter_room'),
    ).toBe(false);
    expect(
      canPlaceItem(
        { instanceId: 'pst-1', itemId: 'wall_poster_1', layer: 'wall', wallId: 'wall_left', wallX: 2, wallY: 3, rotation: 0 },
        [guitarOk],
        undefined,
        'starter_room',
      ),
    ).toBe(false);

    expect(migrateLegacyWallSlot('wall_back_left')).toEqual({
      wallId: 'wall_back',
      wallX: 1,
      wallY: 2,
    });
    expect(migrateLegacyWallSlot('wall_back_right')).toEqual({
      wallId: 'wall_back',
      wallX: 6,
      wallY: 2,
    });
    expect(migrateLegacyWallSlot('wall_left_center')).toEqual({
      wallId: 'wall_left',
      wallX: 3,
      wallY: 2,
    });
  });

  it('computes dynamic starter window openings and non-overlapping wall cutout segments', () => {
    const winBack: PlacedItem = {
      instanceId: 'starter_window_1',
      itemId: 'wall_window_wood',
      layer: 'wall',
      wallId: 'wall_back',
      wallX: 2,
      wallY: 1,
      rotation: 0,
    };
    const openingsBack = getWallOpeningsForRoom('starter_room', [winBack]);
    expect(openingsBack).toHaveLength(1);
    expect(openingsBack[0]?.wallId).toBe('wall_back');
    expect(openingsBack[0]?.uCenter).toBeCloseTo(-0.25, 3);
    expect(openingsBack[0]?.yCenter).toBeCloseTo(1.7, 3);
    expect(openingsBack[0]?.width).toBe(WINDOW_OPENING_WIDTH);
    expect(openingsBack[0]?.height).toBe(WINDOW_OPENING_HEIGHT);

    const openingsLeft = getWallOpeningsForRoom('starter_room', [
      { ...winBack, wallId: 'wall_left', wallX: 3, wallY: 1 },
    ]);
    expect(openingsLeft).toHaveLength(1);
    expect(openingsLeft[0]?.wallId).toBe('wall_left');
    expect(openingsLeft[0]?.uCenter).toBeCloseTo(0.25, 3);

    expect(getWallOpeningsForRoom('starter_room', [])).toEqual([]);
    expect(getWallOpeningsForRoom('walnut_studio', [winBack])).toEqual([]);

    // Solid panel when no cutout is provided
    const solid = computeWallSegmentsWithCutout(-2, 2, 0, 2.7, null);
    expect(solid).toEqual([{ uCenter: 0, yCenter: 1.35, width: 4, height: 2.7 }]);

    // 4 non-overlapping panels whose area + opening area equals full wall area
    const split = computeWallSegmentsWithCutout(-2, 2, 0, 2.7, openingsBack[0] ?? null);
    expect(split).toHaveLength(4);
    const segmentsArea = split.reduce((sum, s) => sum + s.width * s.height, 0);
    const openingArea = WINDOW_OPENING_WIDTH * WINDOW_OPENING_HEIGHT;
    expect(segmentsArea + openingArea).toBeCloseTo(4 * 2.7, 5);
  });

  it('expands starter_room bounds and walls without shifting existing coordinates', () => {
    expect(getRoomGridBounds('starter_room', 0)).toEqual({ cols: 8, rows: 8 });
    expect(getRoomGridBounds('starter_room', 1)).toEqual({ cols: 10, rows: 10 });
    expect(getRoomGridBounds('starter_room', 2)).toEqual({ cols: 12, rows: 12 });
    expect(getRoomGridBounds('walnut_studio', 2)).toEqual({ cols: 8, rows: 8 });

    const wall8 = getWallGrid('starter_room', 'wall_back', 0);
    const wall10 = getWallGrid('starter_room', 'wall_back', 1);
    const wall12 = getWallGrid('starter_room', 'wall_back', 2);
    expect(wall8.cols).toBe(8);
    expect(wall10.cols).toBe(10);
    expect(wall12.cols).toBe(12);

    // Existing wallX=0 and floor (0,0) keep identical world coordinates across tiers
    expect(getWallCellWorldCenter(wall12, 0, 0)).toEqual(getWallCellWorldCenter(wall8, 0, 0));
    expect(gridToWorld(0, 0, 12, 12)).toEqual(gridToWorld(0, 0, 8, 8));

    const clockAt9: PlacedItem = {
      instanceId: 'clk-9',
      itemId: 'wall_clock',
      layer: 'wall',
      wallId: 'wall_back',
      wallX: 9,
      wallY: 2,
      rotation: 0,
    };
    expect(canPlaceItem(clockAt9, [], undefined, 'starter_room', { cols: 8, rows: 8 })).toBe(false);
    expect(canPlaceItem(clockAt9, [], undefined, 'starter_room', { cols: 10, rows: 10 })).toBe(true);
  });

  it('handles non-rectangular occupiedOffsets across rotations and inner bay chair seating', () => {
    // furn_desk_l_left: [4, 3] with right return wing only at [3, 2]
    const lOffsets = [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [3, 2],
    ] as const;

    // 0 deg: wing at (3, 2)
    expect(getOccupiedCells(0, 0, [4, 3], 0, lOffsets)).toContainEqual({ gridX: 3, gridZ: 2 });
    expect(getOccupiedCells(0, 0, [4, 3], 0, lOffsets)).not.toContainEqual({ gridX: 1, gridZ: 2 });
    // 90 deg: [ox, oz] -> [oz, W - 1 - ox] => (3, 2) -> (2, 0)
    expect(getOccupiedCells(0, 0, [4, 3], 90, lOffsets)).toContainEqual({ gridX: 2, gridZ: 0 });
    expect(getOccupiedCells(0, 0, [4, 3], 90, lOffsets)).not.toContainEqual({ gridX: 2, gridZ: 2 });
    // 180 deg: [ox, oz] -> [W - 1 - ox, D - 1 - oz] => (3, 2) -> (0, 0)
    expect(getOccupiedCells(0, 0, [4, 3], 180, lOffsets)).toContainEqual({ gridX: 0, gridZ: 0 });
    expect(getOccupiedCells(0, 0, [4, 3], 180, lOffsets)).not.toContainEqual({ gridX: 2, gridZ: 0 });
    // 270 deg: [ox, oz] -> [D - 1 - oz, ox] => (3, 2) -> (0, 3)
    expect(getOccupiedCells(0, 0, [4, 3], 270, lOffsets)).toContainEqual({ gridX: 0, gridZ: 3 });
    expect(getOccupiedCells(0, 0, [4, 3], 270, lOffsets)).not.toContainEqual({ gridX: 0, gridZ: 1 });

    const lDesk: PlacedItem = {
      instanceId: 'l-desk-1',
      itemId: 'furn_desk_l_left',
      layer: 'main',
      gridX: 2,
      gridZ: 0,
      rotation: 0,
    };
    const chairInBay: PlacedItem = {
      instanceId: 'chair-bay',
      itemId: 'furn_chair_wood',
      layer: 'main',
      gridX: 3,
      gridZ: 2,
      rotation: 0,
    };
    const chairOnWing: PlacedItem = { ...chairInBay, gridX: 5, gridZ: 2 };
    expect(canPlaceItem(chairInBay, [lDesk], undefined, 'starter_room')).toBe(true);
    expect(canPlaceItem(chairOnWing, [lDesk], undefined, 'starter_room')).toBe(false);

    // Command Cockpit Desk: U-shaped with open bay at (1,2) & (2,2), wings at (0,2) & (3,2)
    const cmdDesk: PlacedItem = {
      instanceId: 'cmd-1',
      itemId: 'furn_desk_command',
      layer: 'main',
      gridX: 2,
      gridZ: 0,
      rotation: 0,
    };
    expect(canPlaceItem({ ...chairInBay, gridX: 3, gridZ: 2 }, [cmdDesk], undefined, 'starter_room')).toBe(true);
    expect(canPlaceItem({ ...chairInBay, gridX: 4, gridZ: 2 }, [cmdDesk], undefined, 'starter_room')).toBe(true);
    expect(canPlaceItem({ ...chairInBay, gridX: 2, gridZ: 2 }, [cmdDesk], undefined, 'starter_room')).toBe(false);
    expect(canPlaceItem({ ...chairInBay, gridX: 5, gridZ: 2 }, [cmdDesk], undefined, 'starter_room')).toBe(false);
  });

  it('emits multi-wing surface sub-grids and supports prop placement on desk wings', () => {
    const lDeskLeft: PlacedItem = {
      instanceId: 'l-left',
      itemId: 'furn_desk_l_left',
      layer: 'main',
      gridX: 2,
      gridZ: 0,
      rotation: 0,
    };
    const lSurfaces = getSurfaceGridsForRoom('starter_room', [lDeskLeft]);
    expect(lSurfaces.map((s) => s.id)).toEqual([DEFAULT_SURFACE_ID, `${DEFAULT_SURFACE_ID}_wing_r`]);

    const lDeskRight: PlacedItem = {
      instanceId: 'l-right',
      itemId: 'furn_desk_l_right',
      layer: 'main',
      gridX: 2,
      gridZ: 0,
      rotation: 0,
    };
    expect(getSurfaceGridsForRoom('starter_room', [lDeskRight]).map((s) => s.id)).toEqual([
      DEFAULT_SURFACE_ID,
      `${DEFAULT_SURFACE_ID}_wing_l`,
    ]);

    const cornerDesk: PlacedItem = {
      instanceId: 'corner-1',
      itemId: 'furn_desk_corner',
      layer: 'main',
      gridX: 2,
      gridZ: 0,
      rotation: 0,
    };
    expect(getSurfaceGridsForRoom('starter_room', [cornerDesk]).map((s) => s.id)).toEqual([
      DEFAULT_SURFACE_ID,
      `${DEFAULT_SURFACE_ID}_wing_l`,
    ]);

    const cmdDesk: PlacedItem = {
      instanceId: 'cmd-1',
      itemId: 'furn_desk_command',
      layer: 'main',
      gridX: 2,
      gridZ: 0,
      rotation: 0,
    };
    expect(getSurfaceGridsForRoom('starter_room', [cmdDesk]).map((s) => s.id)).toEqual([
      DEFAULT_SURFACE_ID,
      `${DEFAULT_SURFACE_ID}_wing_l`,
      `${DEFAULT_SURFACE_ID}_wing_r`,
    ]);

    const mugOnRightWing: PlacedItem = {
      instanceId: 'mug-r',
      itemId: 'prop_mug',
      layer: 'surface',
      surfaceId: `${DEFAULT_SURFACE_ID}_wing_r`,
      surfaceX: 1,
      surfaceZ: 1,
      rotation: 0,
    };
    const mugOnLeftWing: PlacedItem = {
      ...mugOnRightWing,
      instanceId: 'mug-l',
      surfaceId: `${DEFAULT_SURFACE_ID}_wing_l`,
    };
    expect(canPlaceItem(mugOnRightWing, [lDeskLeft], undefined, 'starter_room')).toBe(true);
    expect(canPlaceItem(mugOnLeftWing, [lDeskLeft], undefined, 'starter_room')).toBe(false);
    expect(canPlaceItem(mugOnRightWing, [cmdDesk], undefined, 'starter_room')).toBe(true);
    expect(canPlaceItem(mugOnLeftWing, [cmdDesk], undefined, 'starter_room')).toBe(true);
    expect(
      canPlaceItem({ ...mugOnRightWing, surfaceX: 2 }, [cmdDesk], undefined, 'starter_room'),
    ).toBe(false);
  });

  it('fits monitor setup rigs onto compatible desk surface widths and blocks overflow', () => {
    const compactDesk: PlacedItem = {
      instanceId: 'd-compact',
      itemId: 'furn_desk_compact',
      layer: 'main',
      gridX: 0,
      gridZ: 0,
      rotation: 0,
    };
    const stdDesk: PlacedItem = {
      instanceId: 'd-std',
      itemId: 'furn_desk_wood',
      layer: 'main',
      gridX: 2,
      gridZ: 0,
      rotation: 0,
    };
    const execDesk: PlacedItem = {
      instanceId: 'd-exec',
      itemId: 'furn_desk_exec_curve',
      layer: 'main',
      gridX: 2,
      gridZ: 0,
      rotation: 0,
    };
    const cmdDesk: PlacedItem = {
      instanceId: 'd-cmd',
      itemId: 'furn_desk_command',
      layer: 'main',
      gridX: 2,
      gridZ: 0,
      rotation: 0,
    };

    const mkMon = (itemId: string, surfaceX: number): PlacedItem => ({
      instanceId: `mon-${itemId}-${surfaceX}`,
      itemId,
      layer: 'surface',
      surfaceId: DEFAULT_SURFACE_ID,
      surfaceX,
      surfaceZ: 0,
      rotation: 0,
    });

    // [2, 2] setups fit on 5x3 compact desk
    expect(canPlaceItem(mkMon('prop_monitor_single', 1), [compactDesk], undefined, 'starter_room')).toBe(true);
    expect(canPlaceItem(mkMon('prop_monitor_stacked_laptop', 2), [compactDesk], undefined, 'starter_room')).toBe(true);
    expect(canPlaceItem(mkMon('prop_monitor_single', 4), [compactDesk], undefined, 'starter_room')).toBe(false);

    // [3, 2] setups fit centered on 7x3 desks
    expect(canPlaceItem(mkMon('prop_monitor_dual', 2), [stdDesk], undefined, 'starter_room')).toBe(true);
    expect(canPlaceItem(mkMon('prop_monitor_dev', 2), [stdDesk], undefined, 'starter_room')).toBe(true);
    expect(canPlaceItem(mkMon('prop_monitor_dual_arm', 2), [stdDesk], undefined, 'starter_room')).toBe(true);
    expect(canPlaceItem(mkMon('prop_monitor_dual_arm', 5), [stdDesk], undefined, 'starter_room')).toBe(false);

    // [4, 2] setups fit on 7x3 standard / Command Cockpit and 9x3 Executive Curved, reject overflow on 5x3 compact
    expect(canPlaceItem(mkMon('prop_monitor_hex', 1), [stdDesk], undefined, 'starter_room')).toBe(true);
    expect(canPlaceItem(mkMon('prop_monitor_tie', 2), [cmdDesk], undefined, 'starter_room')).toBe(true);
    expect(canPlaceItem(mkMon('prop_monitor_hex', 4), [execDesk], undefined, 'starter_room')).toBe(true);
    expect(canPlaceItem(mkMon('prop_monitor_hex', 2), [compactDesk], undefined, 'starter_room')).toBe(false);
    expect(canPlaceItem(mkMon('prop_monitor_tie', 2), [compactDesk], undefined, 'starter_room')).toBe(false);
  });

  it('cuts multiple dynamic window openings sized per footprint and rejects them in non-starter rooms', () => {
    const winRound: PlacedItem = {
      instanceId: 'w-round',
      itemId: 'wall_window_round', // [2, 2] -> 0.94 x 0.90
      layer: 'wall',
      wallId: 'wall_back',
      wallX: 5,
      wallY: 1,
      rotation: 0,
    };
    const winArch: PlacedItem = {
      instanceId: 'w-arch',
      itemId: 'wall_window_arch', // [2, 3] -> 0.94 x 1.40
      layer: 'wall',
      wallId: 'wall_left',
      wallX: 2,
      wallY: 1,
      rotation: 0,
    };
    const winAwning: PlacedItem = {
      instanceId: 'w-awning',
      itemId: 'wall_window_awning', // [3, 2] -> 1.44 x 0.90
      layer: 'wall',
      wallId: 'wall_back',
      wallX: 0,
      wallY: 1,
      rotation: 0,
    };
    const winBay: PlacedItem = {
      instanceId: 'w-bay',
      itemId: 'wall_window_bay', // [4, 3] -> 1.94 x 1.40
      layer: 'wall',
      wallId: 'wall_back',
      wallX: 2,
      wallY: 1,
      rotation: 0,
    };

    const roundOpen = getWallOpeningsForRoom('starter_room', [winRound]);
    expect(roundOpen[0]?.width).toBeCloseTo(0.94, 4);
    expect(roundOpen[0]?.height).toBeCloseTo(0.9, 4);

    const archOpen = getWallOpeningsForRoom('starter_room', [winArch]);
    expect(archOpen[0]?.width).toBeCloseTo(0.94, 4);
    expect(archOpen[0]?.height).toBeCloseTo(1.4, 4);

    const awningOpen = getWallOpeningsForRoom('starter_room', [winAwning]);
    expect(awningOpen[0]?.width).toBeCloseTo(1.44, 4);
    expect(awningOpen[0]?.height).toBeCloseTo(0.9, 4);

    const bayOpen = getWallOpeningsForRoom('starter_room', [winBay]);
    expect(bayOpen[0]?.width).toBeCloseTo(1.94, 4);
    expect(bayOpen[0]?.height).toBeCloseTo(1.4, 4);

    // Two windows on the same back wall conserve total area without overlapping panels
    const dualOpenings = getWallOpeningsForRoom('starter_room', [winAwning, winRound]);
    expect(dualOpenings).toHaveLength(2);
    const segments = computeWallSegmentsWithCutouts(-2, 2, 0, 2.7, dualOpenings);
    const segArea = segments.reduce((sum, s) => sum + s.width * s.height, 0);
    const openArea = dualOpenings.reduce((sum, o) => sum + o.width * o.height, 0);
    expect(segArea + openArea).toBeCloseTo(4 * 2.7, 5);
    for (let i = 0; i < segments.length; i++) {
      for (let j = i + 1; j < segments.length; j++) {
        const a = segments[i]!;
        const b = segments[j]!;
        const overlapU = Math.min(a.uCenter + a.width / 2, b.uCenter + b.width / 2) - Math.max(a.uCenter - a.width / 2, b.uCenter - b.width / 2);
        const overlapY = Math.min(a.yCenter + a.height / 2, b.yCenter + b.height / 2) - Math.max(a.yCenter - a.height / 2, b.yCenter - b.height / 2);
        expect(overlapU > 1e-4 && overlapY > 1e-4).toBe(false);
      }
    }

    // All non-starter rooms reject movable architectural windows
    expect(canPlaceItem(winRound, [], undefined, 'walnut_studio')).toBe(false);
    expect(canPlaceItem(winBay, [], undefined, 'nyc_apartment')).toBe(false);
    expect(canPlaceItem(winGardenOrFallback(), [], undefined, 'indo_kos_rain')).toBe(false);
  });

  it('fits the 2x2 CEO Boss Chair cleanly inside Command Cockpit Desk across all 4 rotations', () => {
    expect(getChairTuckOffset('furn_chair_wood')).toBe(0.12);
    expect(getChairTuckOffset('furn_chair_boss')).toBe(0.37);

    const cases: readonly {
      rotation: 0 | 90 | 180 | 270;
      deskGrid: readonly [number, number];
      chairGrid: readonly [number, number];
    }[] = [
      { rotation: 0, deskGrid: [2, 0], chairGrid: [3, 2] },
      { rotation: 90, deskGrid: [2, 2], chairGrid: [4, 3] },
      { rotation: 180, deskGrid: [2, 2], chairGrid: [3, 1] },
      { rotation: 270, deskGrid: [2, 2], chairGrid: [1, 3] },
    ];

    for (const tc of cases) {
      const desk: PlacedItem = {
        instanceId: 'cmd-desk',
        itemId: 'furn_desk_command',
        layer: 'main',
        gridX: tc.deskGrid[0],
        gridZ: tc.deskGrid[1],
        rotation: tc.rotation,
      };
      const bossChair: PlacedItem = {
        instanceId: 'boss-chair',
        itemId: 'furn_chair_boss',
        layer: 'main',
        gridX: tc.chairGrid[0],
        gridZ: tc.chairGrid[1],
        rotation: tc.rotation,
      };
      expect(canPlaceItem(bossChair, [desk], undefined, 'starter_room'), `rot=${tc.rotation}`).toBe(true);
      const t = getDynamicChairTransform([desk, bossChair]);
      expect(t, `rot=${tc.rotation}`).not.toBeNull();
      const [dx, dz] = getFootprintWorldCenter(tc.deskGrid[0], tc.deskGrid[1], [4, 3], tc.rotation);
      expect(Math.hypot(t!.position[0] - dx, t!.position[2] - dz), `rot=${tc.rotation}`).toBeCloseTo(0.38, 2);
    }

    // Prefers non-starter Boss Chair over default wooden chair if both exist
    const both = getDynamicChairTransform([
      { instanceId: 'w', itemId: 'furn_chair_wood', layer: 'main', gridX: 0, gridZ: 0, rotation: 0 },
      { instanceId: 'b', itemId: 'furn_chair_boss', layer: 'main', gridX: 3, gridZ: 2, rotation: 0 },
    ]);
    expect(both?.position[0]).toBeCloseTo(0.0, 3);
    expect(both?.position[2]).toBeCloseTo(-0.87, 3);
  });
});

function winGardenOrFallback(): PlacedItem {
  return {
    instanceId: 'w-garden',
    itemId: 'wall_window_garden',
    layer: 'wall',
    wallId: 'wall_back',
    wallX: 2,
    wallY: 1,
    rotation: 0,
  };
}
