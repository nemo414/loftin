import { describe, expect, it } from 'vitest';
import {
  canPlaceItem,
  getFootprintWorldCenter,
  getOccupiedCells,
  getRotatedFootprint,
  gridToWorld,
} from './gridUtils.ts';
import type { PlacedItem } from '../types/loftin.ts';

describe('gridUtils', () => {
  it('maps 8x8 grid coordinates to centered world coordinates', () => {
    expect(gridToWorld(0, 0)).toEqual([-1.75, -1.75]);
    expect(gridToWorld(7, 7)).toEqual([1.75, 1.75]);
    // Default desk 2x1 at (3,0)-(4,0) -> center (0, -1.75)
    expect(getFootprintWorldCenter(3, 0, [2, 1], 0)).toEqual([0, -1.75]);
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

    // Rug can cover (3,2) No-Block Zone and sit under a main stool
    expect(canPlaceItem(rug, [stool])).toBe(true);
    expect(canPlaceItem(stool, [rug])).toBe(true);

    // Second main item on same cell is blocked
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

  it('enforces dedicated surface/wall slots and rejects ergonomic chair on grid', () => {
    const matGood: PlacedItem = {
      instanceId: 'mat-1',
      itemId: 'prop_deskmat',
      layer: 'surface',
      slotId: 'desk_mat',
      rotation: 0,
    };
    const matWrongSlot: PlacedItem = {
      ...matGood,
      slotId: 'desk_back_left',
    };
    expect(canPlaceItem(matGood, [])).toBe(true);
    expect(canPlaceItem(matWrongSlot, [])).toBe(false);

    const monitorGood: PlacedItem = {
      instanceId: 'mon-1',
      itemId: 'prop_monitor_uw',
      layer: 'surface',
      slotId: 'desk_back_center',
      rotation: 0,
    };
    expect(canPlaceItem(monitorGood, [matGood])).toBe(true);
    expect(canPlaceItem({ ...monitorGood, slotId: 'desk_front_left' }, [])).toBe(false);

    const mug1: PlacedItem = {
      instanceId: 'mug-1',
      itemId: 'prop_mug',
      layer: 'surface',
      slotId: 'desk_front_right',
      rotation: 0,
    };
    const cactusSameSlot: PlacedItem = {
      instanceId: 'cac-1',
      itemId: 'prop_cactus',
      layer: 'surface',
      slotId: 'desk_front_right',
      rotation: 0,
    };
    expect(canPlaceItem(cactusSameSlot, [mug1])).toBe(false);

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
