import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FLOOR_ID,
  DEFAULT_OWNED_ITEM_IDS,
  DEFAULT_WALL_ID,
  FLOOR_FINISH_IDS,
  WALL_FINISH_IDS,
  isFloorFinishId,
  isWallFinishId,
} from '../data/catalog.ts';
import {
  FLOOR_FINISH_SPECS,
  WALL_FINISH_SPECS,
  createWorldUvBoxGeometry,
  getFloorFinishSpec,
  getWallFinishSpec,
} from './surfaceFinishes.ts';

describe('surfaceFinishes catalog & specs', () => {
  it('registers all 14 floor finishes and 12 wall finishes with complete specs', () => {
    expect(FLOOR_FINISH_IDS.length).toBe(14);
    expect(WALL_FINISH_IDS.length).toBe(12);

    expect(DEFAULT_OWNED_ITEM_IDS).toContain(DEFAULT_FLOOR_ID);
    expect(DEFAULT_OWNED_ITEM_IDS).toContain(DEFAULT_WALL_ID);

    for (const id of FLOOR_FINISH_IDS) {
      expect(isFloorFinishId(id)).toBe(true);
      const spec = FLOOR_FINISH_SPECS[id];
      expect(spec).toBeDefined();
      expect(spec.tilesPerMeter).toBeGreaterThan(0);
      expect(spec.roughness).toBeGreaterThanOrEqual(0);
      expect(spec.roughness).toBeLessThanOrEqual(1);
    }

    for (const id of WALL_FINISH_IDS) {
      expect(isWallFinishId(id)).toBe(true);
      const spec = WALL_FINISH_SPECS[id];
      expect(spec).toBeDefined();
      expect(spec.baseboardColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(spec.tilesPerMeter).toBeGreaterThan(0);
    }
  });

  it('falls back safely to default oak floor and cream plaster wall for unknown IDs', () => {
    expect(getFloorFinishSpec(undefined).id).toBe(DEFAULT_FLOOR_ID);
    expect(getFloorFinishSpec('floor_nonexistent').id).toBe(DEFAULT_FLOOR_ID);
    expect(getWallFinishSpec(undefined).id).toBe(DEFAULT_WALL_ID);
    expect(getWallFinishSpec('wall_nonexistent').id).toBe(DEFAULT_WALL_ID);
  });

  it('produces seamless world-space UVs across adjacent wall segments and expanded floors', () => {
    const tilesPerMeter = 0.78;
    // Two back-wall segments meeting at world X = 0.0
    const leftSeg = createWorldUvBoxGeometry(2.0, 2.7, 0.16, -1.0, 1.35, -2.08, tilesPerMeter);
    const rightSeg = createWorldUvBoxGeometry(2.0, 2.7, 0.16, 1.0, 1.35, -2.08, tilesPerMeter);

    const findUvAtWorld = (
      geo: ReturnType<typeof createWorldUvBoxGeometry>,
      ox: number,
      oy: number,
      targetX: number,
      targetY: number,
    ): [number, number] | null => {
      const pos = geo.attributes.position;
      const norm = geo.attributes.normal;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        if (norm.getZ(i) > 0.5) {
          const wx = pos.getX(i) + ox;
          const wy = pos.getY(i) + oy;
          if (Math.abs(wx - targetX) < 1e-4 && Math.abs(wy - targetY) < 1e-4) {
            return [uv.getX(i), uv.getY(i)];
          }
        }
      }
      return null;
    };

    const uvLeftEdge = findUvAtWorld(leftSeg, -1.0, 1.35, 0.0, 2.7);
    const uvRightEdge = findUvAtWorld(rightSeg, 1.0, 1.35, 0.0, 2.7);
    expect(uvLeftEdge).not.toBeNull();
    expect(uvRightEdge).not.toBeNull();
    expect(uvLeftEdge![0]).toBeCloseTo(uvRightEdge![0], 5);
    expect(uvLeftEdge![1]).toBeCloseTo(uvRightEdge![1], 5);

    leftSeg.dispose();
    rightSeg.dispose();

    // Floor UV span scales proportionally from 4m (8x8) to 6m (12x12)
    const floor8 = createWorldUvBoxGeometry(4.0, 0.1, 4.0, 0, -0.05, 0, 0.5);
    const floor12 = createWorldUvBoxGeometry(6.0, 0.1, 6.0, 1, -0.05, 1, 0.5);
    const maxU = (geo: ReturnType<typeof createWorldUvBoxGeometry>) => {
      let min = Infinity;
      let max = -Infinity;
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        min = Math.min(min, uv.getX(i));
        max = Math.max(max, uv.getX(i));
      }
      return max - min;
    };
    expect(maxU(floor8)).toBeCloseTo(2.0, 5);
    expect(maxU(floor12)).toBeCloseTo(3.0, 5);
    floor8.dispose();
    floor12.dispose();
  });
});
