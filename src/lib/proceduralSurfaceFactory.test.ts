import { describe, expect, it } from 'vitest';
import {
  ProceduralSurfaceFactory,
  getSurfacePbrProfile,
} from './proceduralSurfaceFactory.ts';

describe('ProceduralSurfaceFactory', () => {
  it('maps each architectural finish group to calibrated bumpScale and roughness ranges', () => {
    const slat = getSurfacePbrProfile('wall', 'wall_cladding_slat');
    expect(slat.group).toBe('acoustic_slat');
    expect(slat.bumpScale).toBeGreaterThanOrEqual(0.018);

    const marble = getSurfacePbrProfile('floor', 'floor_marble_calacatta');
    expect(marble.group).toBe('marble_tile');
    expect(marble.roughnessMin).toBeLessThanOrEqual(0.25);

    const glass = getSurfacePbrProfile('wall', 'wall_glass_curtain');
    expect(glass.group).toBe('curtain_glass');
    expect(glass.metalness).toBe(0.85);

    const wood = getSurfacePbrProfile('floor', 'floor_herringbone_walnut');
    expect(wood.group).toBe('wood_parquet');
    expect(wood.bumpScale).toBeGreaterThanOrEqual(0.006);
  });

  it('evicts the least-recently-used finishes once max cache size (4) is exceeded', () => {
    const factory = new ProceduralSurfaceFactory(4);
    factory.acquire('floor', 'floor_oak_default');
    factory.acquire('floor', 'floor_herringbone_walnut');
    factory.acquire('wall', 'wall_plaster_default');
    factory.acquire('wall', 'wall_brick_red');
    expect(factory.getCacheSize()).toBe(4);

    // Touch oldest so floor_herringbone_walnut becomes LRU
    factory.acquire('floor', 'floor_oak_default');
    factory.acquire('wall', 'wall_cladding_slat');

    expect(factory.getCacheSize()).toBe(4);
    expect(factory.getCachedKeys()).toContain('floor:floor_oak_default:a4');
    expect(factory.getCachedKeys()).not.toContain('floor:floor_herringbone_walnut:a4');
    factory.clear();
    expect(factory.getCacheSize()).toBe(0);
  });
});
