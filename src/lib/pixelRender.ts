import type { PixelPreset, PixelScale, TimeOfDay } from '../types/loftin.ts';
import { CELL_SIZE } from './gridUtils.ts';

export interface PixelShaderConfig {
  depthEdgeStrength: number;
  normalEdgeStrength: number;
  creaseStrength: number;
  colorSteps: number;
  ditherStrength: number;
  saturationBoost: number;
  outlineColor: string;
}

export interface PixelRenderResolution {
  width: number;
  height: number;
  effectivePixelSize: number;
}

export interface Pixel2DCameraTransform {
  position: [number, number, number];
  target: [number, number, number];
  zoom: number;
  near: number;
  far: number;
  elevation: number;
  azimuth: number;
}

export function getPixelShaderConfig(
  preset: PixelPreset,
  timeOfDay: TimeOfDay,
): PixelShaderConfig {
  if (preset === 'kairosoft') {
    return {
      depthEdgeStrength: 0.94,
      normalEdgeStrength: 0.3,
      creaseStrength: 0.44,
      colorSteps: 8,
      ditherStrength: 0.06,
      saturationBoost: 1.22,
      outlineColor: timeOfDay === 'night' ? '#0B0D14' : '#111116',
    };
  }

  // Default: 'diorama' (Cozy Diorama with clean Tuber-grade cel bands and warm ink outlines)
  const outlineColor =
    timeOfDay === 'night'
      ? '#0E121C'
      : timeOfDay === 'afternoon'
        ? '#2A1B15'
        : '#1F1815';

  return {
    depthEdgeStrength: 0.88,
    normalEdgeStrength: 0.24,
    creaseStrength: 0.34,
    colorSteps: 10,
    ditherStrength: 0.07,
    saturationBoost: 1.15,
    outlineColor,
  };
}

export function getPixelBackdropColor(
  preset: PixelPreset,
  timeOfDay: TimeOfDay,
): string {
  if (preset === 'kairosoft') {
    switch (timeOfDay) {
      case 'morning':
        return '#DCE7EE';
      case 'noon':
        return '#E4EDF2';
      case 'afternoon':
        return '#DFCDBF';
      case 'night':
        return '#1E2438';
    }
  }

  switch (timeOfDay) {
    case 'morning':
      return '#7498BD';
    case 'noon':
      return '#82A8CE';
    case 'afternoon':
      return '#C89B7B';
    case 'night':
      return '#222844';
  }
}

export function getPixelWindowSkyColor(timeOfDay: TimeOfDay): string {
  switch (timeOfDay) {
    case 'morning':
      return '#B8E5FA';
    case 'noon':
      return '#9CD8F7';
    case 'afternoon':
      return '#F5B484';
    case 'night':
      return '#1A2544';
  }
}

export function computePixel2DCameraTransform(
  roomCenterX: number,
  roomCenterZ: number,
  gridSize: number,
  viewportWidth: number,
  viewportHeight: number,
): Pixel2DCameraTransform {
  const floorSpan = Math.max(4, gridSize * CELL_SIZE);
  const distance = Math.max(28, floorSpan * 4.5);
  const elevation = Math.PI / 6; // Exact 30 deg -> sin(30) = 0.5 (true 2:1 pixel isometric slopes)
  const azimuth = Math.PI / 4; // 45 deg diagonal isometric view
  const targetY = 0.98;

  const target: [number, number, number] = [roomCenterX, targetY, roomCenterZ];
  const position: [number, number, number] = [
    roomCenterX + distance * Math.cos(elevation) * Math.cos(azimuth),
    targetY + distance * Math.sin(elevation),
    roomCenterZ + distance * Math.cos(elevation) * Math.sin(azimuth),
  ];

  const worldW = floorSpan * Math.SQRT2 + 0.25;
  const worldH = floorSpan * Math.SQRT2 * 0.5 + 2.7 * Math.cos(elevation) + 0.25;
  const safeW = Math.max(240, viewportWidth);
  const safeH = Math.max(240, viewportHeight);
  const usableW = safeW * (safeW < 600 ? 0.96 : 0.92);
  const usableH = safeH * (safeW < 600 ? 0.72 : 0.88);
  const zoom = Math.max(8, Math.min(usableW / worldW, usableH / worldH));

  return {
    position,
    target,
    zoom,
    near: 0.1,
    far: Math.max(80, distance * 3),
    elevation,
    azimuth,
  };
}

export interface PixelSpriteWorldSize {
  worldW: number;
  worldH: number;
  texelScale: number;
}

export function computePixelSpriteWorldSize(
  spriteW: number,
  spriteH: number,
  orthoWorldWidth: number,
  rtWidth: number,
  desiredWorldHeight: number,
): PixelSpriteWorldSize {
  const texelWorldSize = orthoWorldWidth / Math.max(64, rtWidth);
  const nativeH = spriteH * texelWorldSize;
  // On large expanded rooms (e.g. 16x16..50x50), cap world size to desiredWorldHeight
  // so the character never balloons taller than chairs or walls.
  if (nativeH > desiredWorldHeight * 1.15) {
    return {
      worldW: desiredWorldHeight * (spriteW / Math.max(1, spriteH)),
      worldH: desiredWorldHeight,
      texelScale: 1,
    };
  }
  const texelScale = nativeH < desiredWorldHeight * 0.56 ? 2 : 1;
  return {
    worldW: spriteW * texelScale * texelWorldSize,
    worldH: spriteH * texelScale * texelWorldSize,
    texelScale,
  };
}

export function computePixelRenderResolution(
  drawingWidth: number,
  drawingHeight: number,
  pixelScale: PixelScale,
  dpr: number,
): PixelRenderResolution {
  const safeDpr = Number.isFinite(dpr) && dpr > 0 ? Math.max(1, dpr) : 1;
  const safeW = Number.isFinite(drawingWidth) && drawingWidth > 0 ? drawingWidth : 640;
  const safeH = Number.isFinite(drawingHeight) && drawingHeight > 0 ? drawingHeight : 480;
  const effectivePixelSize =
    pixelScale === 2
      ? Math.max(1, Math.floor(1.35 * safeDpr))
      : pixelScale === 3
        ? Math.max(2, Math.round(2.0 * safeDpr))
        : Math.max(3, Math.round(3.0 * safeDpr));
  return {
    width: Math.max(64, Math.floor(safeW / effectivePixelSize)),
    height: Math.max(64, Math.floor(safeH / effectivePixelSize)),
    effectivePixelSize,
  };
}
