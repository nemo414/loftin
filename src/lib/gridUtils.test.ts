import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SURFACE_ID,
  canPlaceItem,
  getFootprintWorldCenter,
  getOccupiedCells,
  getRotatedFootprint,
  getSurfaceCellWorldCenter,
  getSurfaceGrid,
  gridToWorld,
  migrateLegacySurfaceSlot,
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

  it('supports free placement on the 6x3 nested desk sub-grid with underlay layering and collision checks', () => {
    const desk = getSurfaceGrid('starter_room', DEFAULT_SURFACE_ID);
    expect(desk.cols).toBe(6);
    expect(desk.rows).toBe(3);

    const [cx, cy, cz] = getSurfaceCellWorldCenter(desk, 0, 0);
    expect(cx).toBeCloseTo(-0.875, 3);
    expect(cy).toBeCloseTo(0.744, 3);
    expect(cz).toBeCloseTo(-1.85, 3);

    // Desk mat (underlay, 3x2) placed at (1, 1) -> X 1..3, Z 1..2
    const mat: PlacedItem = {
      instanceId: 'mat-1',
      itemId: 'prop_deskmat',
      layer: 'surface',
      surfaceId: DEFAULT_SURFACE_ID,
      surfaceX: 1,
      surfaceZ: 1,
      rotation: 0,
    };
    expect(canPlaceItem(mat, [], undefined, 'starter_room')).toBe(true);

    // Laptop (prop, 2x1) can sit directly ON TOP of desk mat
    const laptop: PlacedItem = {
      instanceId: 'lap-1',
      itemId: 'prop_laptop',
      layer: 'surface',
      surfaceId: DEFAULT_SURFACE_ID,
      surfaceX: 1,
      surfaceZ: 1,
      rotation: 0,
    };
    expect(canPlaceItem(laptop, [mat], undefined, 'starter_room')).toBe(true);

    // Mug (prop, 1x1) colliding with laptop at (2, 1) is blocked
    const mugCollide: PlacedItem = {
      instanceId: 'mug-1',
      itemId: 'prop_mug',
      layer: 'surface',
      surfaceId: DEFAULT_SURFACE_ID,
      surfaceX: 2,
      surfaceZ: 1,
      rotation: 0,
    };
    expect(canPlaceItem(mugCollide, [mat, laptop], undefined, 'starter_room')).toBe(false);

    // Mug adjacent at (3, 1) succeeds (and still sits on top of desk mat)
    const mugClear: PlacedItem = { ...mugCollide, surfaceX: 3 };
    expect(canPlaceItem(mugClear, [mat, laptop], undefined, 'starter_room')).toBe(true);

    // Ultrawide Monitor (3x2) fits at (0, 0), rejects overflow at (4, 0) and 90deg overflow at (0, 1)
    const monitorOk: PlacedItem = {
      instanceId: 'mon-1',
      itemId: 'prop_monitor_uw',
      layer: 'surface',
      surfaceId: DEFAULT_SURFACE_ID,
      surfaceX: 0,
      surfaceZ: 0,
      rotation: 0,
    };
    expect(canPlaceItem(monitorOk, [mat], undefined, 'starter_room')).toBe(true);
    expect(canPlaceItem({ ...monitorOk, surfaceX: 4 }, [], undefined, 'starter_room')).toBe(false);
    expect(
      canPlaceItem({ ...monitorOk, surfaceX: 0, surfaceZ: 1, rotation: 90 }, [], undefined, 'starter_room'),
    ).toBe(false);

    // Second desk mat overlapping the first underlay is blocked
    const mat2: PlacedItem = { ...mat, instanceId: 'mat-2', surfaceX: 2, surfaceZ: 1 };
    expect(canPlaceItem(mat2, [mat], undefined, 'starter_room')).toBe(false);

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

  it('migrates legacy surface slotIds to valid 6x3 sub-grid coordinates', () => {
    expect(migrateLegacySurfaceSlot('desk_mat')).toEqual({
      surfaceId: DEFAULT_SURFACE_ID,
      surfaceX: 1,
      surfaceZ: 1,
    });
    expect(migrateLegacySurfaceSlot('desk_front_right')).toEqual({
      surfaceId: DEFAULT_SURFACE_ID,
      surfaceX: 5,
      surfaceZ: 2,
    });
    expect(migrateLegacySurfaceSlot(undefined)).toEqual({
      surfaceId: DEFAULT_SURFACE_ID,
      surfaceX: 0,
      surfaceZ: 0,
    });
  });

  it('enforces distinct per-room No-Block Zones for walnut_studio and nyc_apartment', () => {
    const walnutWalkway: PlacedItem = {
      instanceId: 'stool-w',
      itemId: 'furn_stool',
      layer: 'main',
      gridX: 2,
      gridZ: 3,
      rotation: 0,
    };
    expect(canPlaceItem(walnutWalkway, [], undefined, 'walnut_studio')).toBe(false);
    expect(canPlaceItem(walnutWalkway, [], undefined, 'nyc_apartment')).toBe(true);

    const nycWalkway: PlacedItem = {
      instanceId: 'stool-n',
      itemId: 'furn_stool',
      layer: 'main',
      gridX: 3,
      gridZ: 3,
      rotation: 0,
    };
    expect(canPlaceItem(nycWalkway, [], undefined, 'nyc_apartment')).toBe(false);
    expect(canPlaceItem(nycWalkway, [], undefined, 'walnut_studio')).toBe(true);
  });
});
