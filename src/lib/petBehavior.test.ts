import { describe, expect, it } from 'vitest';
import type { PlacedItem } from '../types/loftin.ts';
import {
  buildBlockedPetCellKeys,
  clampPetToRoomBounds,
  getPetVocalLabel,
  pickPetWanderTarget,
} from './petBehavior.ts';

describe('petBehavior helpers', () => {
  it('blocks main furniture cells while keeping cat bed walkable', () => {
    const items: PlacedItem[] = [
      {
        instanceId: 'desk_1',
        itemId: 'furn_desk_wood',
        layer: 'main',
        gridX: 2,
        gridZ: 0,
        rotation: 0,
      },
      {
        instanceId: 'bed_1',
        itemId: 'furn_cat_bed',
        layer: 'main',
        gridX: 5,
        gridZ: 5,
        rotation: 0,
      },
    ];
    const blocked = buildBlockedPetCellKeys(items);
    expect(blocked.has('2,0')).toBe(true);
    expect(blocked.has('5,5')).toBe(false);
  });

  it('picks valid open targets and clamps safely inside any room size', () => {
    const blocked = new Set(['0,0', '1,0', '2,0']);
    const target = pickPetWanderTarget(0, 0, { cols: 12, rows: 12 }, blocked, 7);
    expect(target.x).toBeGreaterThanOrEqual(-1.68);
    expect(target.x).toBeLessThanOrEqual(3.68);
    expect(target.z).toBeGreaterThanOrEqual(-1.68);
    expect(target.z).toBeLessThanOrEqual(3.68);

    const clamped = clampPetToRoomBounds(20, 20, { cols: 8, rows: 8 });
    expect(clamped.x).toBeCloseTo(1.68, 4);
    expect(clamped.z).toBeCloseTo(1.68, 4);
  });

  it('returns species-appropriate vocalization labels', () => {
    expect(getPetVocalLabel('pet_cat', 0)).toBe('Meow~');
    expect(getPetVocalLabel('pet_cat', 0, true)).toBe('Purr~ ♥');
    expect(getPetVocalLabel('pet_shiba', 0)).toBe('Woof!');
    expect(getPetVocalLabel('pet_shiba', 0, true)).toBe('Woof! ♥');
  });
});
