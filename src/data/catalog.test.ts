import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CATALOG, COSMETIC_CATALOG } from './catalog.ts';

describe('catalog integrity', () => {
  it('contains unique IDs across furniture and cosmetic catalogs', () => {
    const allIds = [...CATALOG.map((i) => i.id), ...COSMETIC_CATALOG.map((c) => c.id)];
    const unique = new Set(allIds);
    expect(unique.size).toBe(allIds.length);
  });

  it('has valid layers, positive footprints, and non-negative prices', () => {
    const validLayers = new Set(['flooring', 'main', 'surface', 'wall']);
    for (const item of CATALOG) {
      expect(validLayers.has(item.layer)).toBe(true);
      expect(item.footprint[0]).toBeGreaterThanOrEqual(1);
      expect(item.footprint[1]).toBeGreaterThanOrEqual(1);
      expect(item.price).toBeGreaterThanOrEqual(0);
    }
  });

  it('points every modelUrl to an existing .glb asset inside public/models/', () => {
    for (const item of CATALOG) {
      if (!item.modelUrl) continue;
      expect(item.modelUrl.startsWith('/models/')).toBe(true);
      expect(item.modelUrl.endsWith('.glb')).toBe(true);
      const diskPath = resolve(process.cwd(), 'public', item.modelUrl.slice(1));
      expect(existsSync(diskPath)).toBe(true);
    }
  });
});
