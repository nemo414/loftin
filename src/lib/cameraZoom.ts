import type { CameraMode } from '../types/loftin.ts';

export interface CameraZoomLimits {
  min: number;
  max: number;
}

export const CAMERA_ZOOM_LIMITS: Record<CameraMode, CameraZoomLimits> = {
  isometric: { min: 0.58, max: 1.48 },
  topdown: { min: 0.55, max: 1.38 },
  lockin: { min: 0.62, max: 1.45 },
};

const WHEEL_ZOOM_SENSITIVITY = 0.0016;
const MAX_WHEEL_DELTA_ABS = 120;

export function clampCameraZoom(zoom: number, mode: CameraMode): number {
  if (!Number.isFinite(zoom)) return 1;
  const { min, max } = CAMERA_ZOOM_LIMITS[mode];
  return Math.min(max, Math.max(min, zoom));
}

export function applyWheelZoomDelta(
  currentZoom: number,
  deltaY: number,
  mode: CameraMode,
): number {
  const base = clampCameraZoom(currentZoom, mode);
  if (!Number.isFinite(deltaY) || deltaY === 0) return base;
  const normalized = Math.sign(deltaY) * Math.min(Math.abs(deltaY), MAX_WHEEL_DELTA_ABS);
  return clampCameraZoom(base + normalized * WHEEL_ZOOM_SENSITIVITY, mode);
}

export function applyPinchZoomRatio(
  currentZoom: number,
  prevDist: number,
  nextDist: number,
  mode: CameraMode,
): number {
  const base = clampCameraZoom(currentZoom, mode);
  if (
    !Number.isFinite(prevDist) ||
    !Number.isFinite(nextDist) ||
    prevDist <= 0 ||
    nextDist <= 0
  ) {
    return base;
  }
  return clampCameraZoom(base * (prevDist / nextDist), mode);
}
