import * as THREE from 'three';
import {
  createFloorFinishTexture,
  createWallFinishTexture,
  getFloorFinishSpec,
  getWallFinishSpec,
} from './surfaceFinishes.ts';

export type SurfacePbrGroup =
  | 'wood_parquet'
  | 'acoustic_slat'
  | 'masonry_stone'
  | 'marble_tile'
  | 'plaster'
  | 'green_wall'
  | 'curtain_glass';

export interface SurfacePbrProfile {
  group: SurfacePbrGroup;
  bumpScale: number;
  roughnessMin: number;
  roughnessMax: number;
  metalness: number;
}

export interface ProceduralSurfacePbrMaps {
  key: string;
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
  bumpScale: number;
  roughness: number;
  metalness: number;
  dispose(): void;
}

const MAX_LRU_ENTRIES = 4;

export function getSurfacePbrProfile(kind: 'floor' | 'wall', finishId: string): SurfacePbrProfile {
  if (finishId === 'wall_glass_curtain') {
    return {
      group: 'curtain_glass',
      bumpScale: 0.012,
      roughnessMin: 0.08,
      roughnessMax: 0.34,
      metalness: 0.85,
    };
  }
  if (finishId === 'wall_green_botanical') {
    return {
      group: 'green_wall',
      bumpScale: 0.024,
      roughnessMin: 0.82,
      roughnessMax: 0.94,
      metalness: 0.0,
    };
  }
  if (finishId === 'wall_cladding_slat') {
    return {
      group: 'acoustic_slat',
      bumpScale: 0.021,
      roughnessMin: 0.56,
      roughnessMax: 0.95,
      metalness: 0.02,
    };
  }
  if (
    finishId === 'wall_brick_red' ||
    finishId === 'wall_stone_stacked' ||
    finishId === 'wall_concrete_raw'
  ) {
    return {
      group: 'masonry_stone',
      bumpScale: 0.018,
      roughnessMin: 0.78,
      roughnessMax: 0.96,
      metalness: 0.02,
    };
  }
  if (finishId === 'wall_plaster_default') {
    return {
      group: 'plaster',
      bumpScale: 0.004,
      roughnessMin: 0.82,
      roughnessMax: 0.88,
      metalness: 0.01,
    };
  }
  if (
    finishId.includes('marble') ||
    finishId.includes('travertine') ||
    finishId === 'floor_checker_wood' ||
    finishId === 'floor_star_inlay'
  ) {
    const isMarble = finishId.includes('marble');
    return {
      group: 'marble_tile',
      bumpScale: 0.004,
      roughnessMin: isMarble ? 0.2 : 0.55,
      roughnessMax: isMarble ? 0.34 : 0.7,
      metalness: isMarble ? 0.09 : 0.04,
    };
  }
  const spec = kind === 'floor' ? getFloorFinishSpec(finishId) : getWallFinishSpec(finishId);
  return {
    group: 'wood_parquet',
    bumpScale: 0.008,
    roughnessMin: 0.54,
    roughnessMax: 0.88,
    metalness: spec.metalness,
  };
}

function buildDerivedBumpAndRoughness(
  albedoTex: THREE.CanvasTexture,
  profile: SurfacePbrProfile,
  anisotropy: number,
): { bumpMap: THREE.CanvasTexture | null; roughnessMap: THREE.CanvasTexture | null } {
  if (typeof document === 'undefined') {
    return { bumpMap: null, roughnessMap: null };
  }
  const srcImage = albedoTex.image as HTMLCanvasElement | undefined;
  if (!srcImage || !srcImage.width || !srcImage.height) {
    return { bumpMap: null, roughnessMap: null };
  }

  const w = srcImage.width;
  const h = srcImage.height;
  const srcCtx = srcImage.getContext('2d');
  if (!srcCtx) {
    return { bumpMap: null, roughnessMap: null };
  }
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bumpCtx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const roughCtx = roughCanvas.getContext('2d');

  if (!bumpCtx || !roughCtx) {
    return { bumpMap: null, roughnessMap: null };
  }

  const bumpImg = bumpCtx.createImageData(w, h);
  const roughImg = roughCtx.createImageData(w, h);
  const bOut = bumpImg.data;
  const rOut = roughImg.data;

  const rRange = profile.roughnessMax - profile.roughnessMin;

  for (let i = 0; i < srcData.length; i += 4) {
    const lum = (0.299 * srcData[i] + 0.587 * srcData[i + 1] + 0.114 * srcData[i + 2]) / 255;

    // Darker seams/grout/slat gaps become recessed (low bump) and rougher (high roughness)
    const bumpByte = Math.max(0, Math.min(255, Math.round(lum * 255)));
    const roughVal = profile.roughnessMax - lum * rRange;
    const roughByte = Math.max(0, Math.min(255, Math.round(roughVal * 255)));

    bOut[i] = bumpByte;
    bOut[i + 1] = bumpByte;
    bOut[i + 2] = bumpByte;
    bOut[i + 3] = 255;

    rOut[i] = roughByte;
    rOut[i + 1] = roughByte;
    rOut[i + 2] = roughByte;
    rOut[i + 3] = 255;
  }

  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = anisotropy;
  bumpMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = anisotropy;
  roughnessMap.needsUpdate = true;

  return { bumpMap, roughnessMap };
}

export class ProceduralSurfaceFactory {
  private readonly maxEntries: number;
  private readonly cache = new Map<string, ProceduralSurfacePbrMaps>();

  constructor(maxEntries = MAX_LRU_ENTRIES) {
    this.maxEntries = Math.max(1, maxEntries);
  }

  getCacheSize(): number {
    return this.cache.size;
  }

  getCachedKeys(): string[] {
    return Array.from(this.cache.keys());
  }

  acquire(
    kind: 'floor' | 'wall',
    finishId: string,
    opts?: { lowPower?: boolean; viewportWidth?: number },
  ): ProceduralSurfacePbrMaps {
    const anisotropy =
      opts?.lowPower || (opts?.viewportWidth !== undefined && opts.viewportWidth < 600) ? 2 : 4;
    const key = `${kind}:${finishId}:a${anisotropy}`;
    const existing = this.cache.get(key);
    if (existing) {
      // Refresh LRU position
      this.cache.delete(key);
      this.cache.set(key, existing);
      return existing;
    }

    const profile = getSurfacePbrProfile(kind, finishId);
    const spec = kind === 'floor' ? getFloorFinishSpec(finishId) : getWallFinishSpec(finishId);
    const albedo =
      kind === 'floor' ? createFloorFinishTexture(finishId) : createWallFinishTexture(finishId);
    if (albedo) {
      albedo.anisotropy = anisotropy;
    }
    const derived = albedo
      ? buildDerivedBumpAndRoughness(albedo, profile, anisotropy)
      : { bumpMap: null, roughnessMap: null };

    const entry: ProceduralSurfacePbrMaps = {
      key,
      map: albedo,
      bumpMap: derived.bumpMap,
      roughnessMap: derived.roughnessMap,
      bumpScale: profile.bumpScale,
      roughness: derived.roughnessMap ? 1.0 : spec.roughness,
      metalness: profile.metalness,
      dispose() {
        albedo?.dispose();
        derived.bumpMap?.dispose();
        derived.roughnessMap?.dispose();
      },
    };

    this.cache.set(key, entry);
    while (this.cache.size > this.maxEntries) {
      const oldestKey = this.cache.keys().next().value;
      if (!oldestKey) break;
      const evicted = this.cache.get(oldestKey);
      this.cache.delete(oldestKey);
      evicted?.dispose();
    }

    return entry;
  }

  clear(): void {
    for (const entry of this.cache.values()) {
      entry.dispose();
    }
    this.cache.clear();
  }
}

export const sharedSurfaceFactory = new ProceduralSurfaceFactory(MAX_LRU_ENTRIES);
