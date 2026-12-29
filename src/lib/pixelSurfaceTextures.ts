import * as THREE from 'three';
import type { TimeOfDay } from '../types/loftin.ts';
import { getPixelWindowSkyColor } from './pixelRender.ts';
import type { FloorFinishSpec, WallFinishSpec } from './surfaceFinishes.ts';

export type PixelSurfacePattern =
  | 'wood'
  | 'tile'
  | 'brick'
  | 'slat'
  | 'botanical'
  | 'plaster';

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function parseHex(
  hex: string,
  fallback: [number, number, number],
): [number, number, number] {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return fallback;
  const num = parseInt(m[1]!, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function toHex(r: number, g: number, b: number): string {
  const rh = clampByte(r).toString(16).padStart(2, '0');
  const gh = clampByte(g).toString(16).padStart(2, '0');
  const bh = clampByte(b).toString(16).padStart(2, '0');
  return `#${rh}${gh}${bh}`.toUpperCase();
}

function shadeHex(hex: string, factor: number, lift = 0): string {
  const [r, g, b] = parseHex(hex, [160, 150, 140]);
  return toHex(r * factor + lift, g * factor + lift, b * factor + lift);
}

/**
 * Keeps ultra-dark marble/espresso finishes rich and matte in 2D Pixel Mode
 * instead of crushing to noisy pitch-black voids.
 */
export function liftPixelSurfaceBaseColor(hex: string, minLuma = 58): string {
  const [r, g, b] = parseHex(hex, [140, 130, 120]);
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (luma >= minLuma) return toHex(r, g, b);
  const delta = minLuma - luma;
  return toHex(r + delta * 0.9, g + delta * 0.95, b + delta * 1.12);
}

export function resolvePixelSurfacePattern(finishId: string): PixelSurfacePattern {
  const id = finishId.toLowerCase();
  if (id.includes('brick')) return 'brick';
  if (id.includes('slat')) return 'slat';
  if (id.includes('botanical') || id.includes('green')) return 'botanical';
  if (
    id.includes('marble') ||
    id.includes('travertine') ||
    id.includes('stone') ||
    id.includes('glass')
  ) {
    return 'tile';
  }
  if (
    id.includes('wood') ||
    id.includes('oak') ||
    id.includes('walnut') ||
    id.includes('ash') ||
    id.includes('plank') ||
    id.includes('herringbone') ||
    id.includes('versailles') ||
    id.includes('basketweave') ||
    id.includes('checker') ||
    id.includes('star') ||
    id.includes('barn') ||
    id.includes('timber')
  ) {
    return 'wood';
  }
  return 'plaster';
}

export interface PixelCutawayPalette {
  wallTopCap: string;
  floorSlabSide: string;
  floorSlabLip: string;
  wallCornerSeam: string;
  leftWallTint: string;
  backWallTint: string;
}

export function getPixelRoomCutawayColors(
  wallFallbackHex: string,
  floorFallbackHex: string,
): PixelCutawayPalette {
  const liftedWall = liftPixelSurfaceBaseColor(wallFallbackHex, 64);
  const liftedFloor = liftPixelSurfaceBaseColor(floorFallbackHex, 56);
  return {
    wallTopCap: shadeHex(liftedWall, 0.78, 12),
    floorSlabSide: shadeHex(liftedFloor, 0.52, 8),
    floorSlabLip: shadeHex(liftedFloor, 0.78, 10),
    wallCornerSeam: shadeHex(liftedWall, 0.52, -4),
    leftWallTint: '#FFFFFF',
    backWallTint: '#ECE6DF',
  };
}

function drawCleanPixelSurface(
  ctx: CanvasRenderingContext2D,
  size: number,
  baseHex: string,
  pattern: PixelSurfacePattern,
): void {
  const base = liftPixelSurfaceBaseColor(baseHex, 60);
  const light = shadeHex(base, 1.07, 6);
  const dark = shadeHex(base, 0.9, -4);
  const seam = shadeHex(base, 0.8, -6);

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  if (pattern === 'wood') {
    // Clean horizontal matte planks with subtle 1px seams & delicate grain flecks
    const plankH = 8;
    for (let row = 0; row < size / plankH; row++) {
      const y = row * plankH;
      if (row % 2 === 1) {
        ctx.fillStyle = light;
        ctx.fillRect(0, y, size, plankH);
      }
      ctx.fillStyle = seam;
      ctx.fillRect(0, y + plankH - 1, size, 1);
      const jointX = ((row * 13) % (size - 4)) + 2;
      ctx.fillRect(jointX, y, 1, plankH);
      ctx.fillStyle = dark;
      ctx.fillRect((jointX + 7) % (size - 3), y + 3, 3, 1);
      ctx.fillRect((jointX + 19) % (size - 2), y + 5, 2, 1);
    }
    return;
  }

  if (pattern === 'tile') {
    // Soft low-noise matte pixel stone/marble tiles (zero chaotic diagonal stripes)
    const tile = 16;
    for (let ty = 0; ty < size; ty += tile) {
      for (let tx = 0; tx < size; tx += tile) {
        if (((tx / tile + ty / tile) & 1) === 1) {
          ctx.fillStyle = light;
          ctx.fillRect(tx, ty, tile, tile);
        }
        ctx.fillStyle = dark;
        ctx.fillRect(tx, ty + tile - 1, tile, 1);
        ctx.fillRect(tx + tile - 1, ty, 1, tile);
        // Tiny gentle matte stone flecks
        ctx.fillStyle = light;
        ctx.fillRect(tx + 3, ty + 4, 2, 1);
        ctx.fillStyle = dark;
        ctx.fillRect(tx + 10, ty + 10, 2, 1);
      }
    }
    return;
  }

  if (pattern === 'brick') {
    const bh = 8;
    const bw = 16;
    for (let row = 0; row < size / bh; row++) {
      const y = row * bh;
      const offset = row % 2 === 0 ? 0 : bw / 2;
      for (let bx = -bw; bx < size + bw; bx += bw) {
        const x = bx + offset;
        ctx.fillStyle = (bx / bw + row) % 2 === 0 ? base : light;
        ctx.fillRect(x, y, bw - 1, bh - 1);
        ctx.fillStyle = seam;
        ctx.fillRect(x, y + bh - 1, bw, 1);
        ctx.fillRect(x + bw - 1, y, 1, bh);
      }
    }
    return;
  }

  if (pattern === 'slat') {
    for (let x = 0; x < size; x += 4) {
      ctx.fillStyle = x % 8 === 0 ? light : base;
      ctx.fillRect(x, 0, 3, size);
      ctx.fillStyle = seam;
      ctx.fillRect(x + 3, 0, 1, size);
    }
    return;
  }

  if (pattern === 'botanical') {
    const spots: readonly [number, number, boolean][] = [
      [3, 4, true],
      [11, 2, false],
      [20, 6, true],
      [27, 10, false],
      [6, 15, false],
      [15, 13, true],
      [24, 19, true],
      [4, 25, true],
      [14, 27, false],
      [28, 28, false],
    ];
    for (const [x, y, isLight] of spots) {
      ctx.fillStyle = isLight ? light : dark;
      ctx.fillRect(x, y, 2, 2);
    }
    return;
  }

  // Default 'plaster': clean warm matte finish with delicate 1-2px flecks (Tuber Simulator walls)
  const flecks: readonly [number, number, boolean][] = [
    [4, 5, true],
    [19, 3, false],
    [26, 11, true],
    [9, 17, false],
    [22, 21, true],
    [5, 27, false],
    [15, 29, true],
  ];
  for (const [x, y, isLight] of flecks) {
    ctx.fillStyle = isLight ? light : dark;
    ctx.fillRect(x, y, 2, 1);
  }
}

const surfaceCache = new Map<string, THREE.CanvasTexture>();
const windowCache = new Map<TimeOfDay, THREE.CanvasTexture>();

function createPixelCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeat: boolean,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

export function getPixelFloorTexture(
  spec: FloorFinishSpec,
): THREE.CanvasTexture | null {
  const key = `floor:${spec.id}:${spec.fallbackColor}`;
  const cached = surfaceCache.get(key);
  if (cached) return cached;
  const pattern = resolvePixelSurfacePattern(spec.id);
  const tex = createPixelCanvasTexture(
    32,
    (ctx, s) => drawCleanPixelSurface(ctx, s, spec.fallbackColor, pattern),
    true,
  );
  if (tex) surfaceCache.set(key, tex);
  return tex;
}

export function getPixelWallTexture(
  spec: WallFinishSpec,
): THREE.CanvasTexture | null {
  const key = `wall:${spec.id}:${spec.fallbackColor}`;
  const cached = surfaceCache.get(key);
  if (cached) return cached;
  const pattern = resolvePixelSurfacePattern(spec.id);
  const tex = createPixelCanvasTexture(
    32,
    (ctx, s) => drawCleanPixelSurface(ctx, s, spec.fallbackColor, pattern),
    true,
  );
  if (tex) surfaceCache.set(key, tex);
  return tex;
}

/**
 * Crisp 16x16 pixel-art window sky pane with diagonal glass reflection sheen
 * (matching Tuber Simulator windows across morning, noon, afternoon, and night).
 */
export function getPixelWindowTexture(
  timeOfDay: TimeOfDay,
): THREE.CanvasTexture | null {
  const cached = windowCache.get(timeOfDay);
  if (cached) return cached;

  const skyHex = getPixelWindowSkyColor(timeOfDay);
  const sheenHex =
    timeOfDay === 'night'
      ? '#4A5F8C'
      : timeOfDay === 'afternoon'
        ? '#FFE1BF'
        : '#E6F8FF';
  const brightHex = timeOfDay === 'night' ? '#8EA8D8' : '#FFFFFF';

  const tex = createPixelCanvasTexture(
    16,
    (ctx, s) => {
      ctx.fillStyle = skyHex;
      ctx.fillRect(0, 0, s, s);

      // Subtle horizon gradient band
      ctx.fillStyle = shadeHex(skyHex, timeOfDay === 'night' ? 1.18 : 1.06, 6);
      ctx.fillRect(0, s - 5, s, 5);

      // Crisp diagonal glass reflection streaks
      ctx.fillStyle = sheenHex;
      for (let i = 0; i < s; i++) {
        const x1 = i - 3;
        const y1 = s - 1 - i;
        if (x1 >= 0 && x1 < s && y1 >= 0 && y1 < s) {
          ctx.fillRect(x1, y1, 2, 1);
        }
        const x2 = i + 4;
        if (x2 >= 0 && x2 < s && y1 >= 0 && y1 < s) {
          ctx.fillRect(x2, y1, 1, 1);
        }
      }

      // Delicate upper-left specular glint or night star pixel
      ctx.fillStyle = brightHex;
      if (timeOfDay === 'night') {
        ctx.fillRect(3, 3, 1, 1);
        ctx.fillRect(11, 5, 1, 1);
        ctx.fillRect(7, 2, 1, 1);
      } else {
        ctx.fillRect(2, 2, 2, 1);
        ctx.fillRect(2, 3, 1, 1);
      }
    },
    false,
  );
  if (tex) windowCache.set(timeOfDay, tex);
  return tex;
}
