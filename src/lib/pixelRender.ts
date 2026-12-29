import type { PixelPreset, PixelScale, TimeOfDay } from '../types/loftin.ts';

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

export function getPixelShaderConfig(
  preset: PixelPreset,
  timeOfDay: TimeOfDay,
): PixelShaderConfig {
  if (preset === 'kairosoft') {
    return {
      depthEdgeStrength: 0.92,
      normalEdgeStrength: 0.32,
      creaseStrength: 0.28,
      colorSteps: 8,
      ditherStrength: 0.22,
      saturationBoost: 1.18,
      outlineColor: timeOfDay === 'night' ? '#0B0D14' : '#121216',
    };
  }

  // Default: 'diorama' (Cozy Diorama with warm espresso outlines & softer Bayer dither)
  const outlineColor =
    timeOfDay === 'night'
      ? '#0E121C'
      : timeOfDay === 'afternoon'
        ? '#2A1C16'
        : '#231A15';

  return {
    depthEdgeStrength: 0.78,
    normalEdgeStrength: 0.24,
    creaseStrength: 0.22,
    colorSteps: 11,
    ditherStrength: 0.32,
    saturationBoost: 1.09,
    outlineColor,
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
  const effectivePixelSize = Math.max(2, Math.round(pixelScale * safeDpr));
  return {
    width: Math.max(64, Math.floor(safeW / effectivePixelSize)),
    height: Math.max(64, Math.floor(safeH / effectivePixelSize)),
    effectivePixelSize,
  };
}
