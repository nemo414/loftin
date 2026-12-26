export interface CameraOrbitState {
  azimuthDelta: number;
  polarDelta: number;
}

export interface SphericalCoords {
  radius: number;
  azimuth: number;
  polar: number;
}

export const CAMERA_POLAR_MIN = 0.05;
export const CAMERA_POLAR_MAX = Math.PI - 0.05;
export const ORBIT_DRAG_SENSITIVITY = 0.0068;
export const ORBIT_KEYBOARD_STEP = Math.PI / 12;
export const ORBIT_DRAG_THRESHOLD_PX = 5;

const DEFAULT_POLAR_FALLBACK = Math.PI / 3;

export function clampCameraPolar(polar: number): number {
  if (!Number.isFinite(polar)) return DEFAULT_POLAR_FALLBACK;
  return Math.min(CAMERA_POLAR_MAX, Math.max(CAMERA_POLAR_MIN, polar));
}

export function normalizeAngleSigned(angle: number): number {
  if (!Number.isFinite(angle)) return 0;
  let wrapped = angle % (Math.PI * 2);
  if (wrapped <= -Math.PI) wrapped += Math.PI * 2;
  if (wrapped > Math.PI) wrapped -= Math.PI * 2;
  return wrapped;
}

export function offsetToSpherical(x: number, y: number, z: number): SphericalCoords {
  const radius = Math.hypot(x, y, z);
  if (!Number.isFinite(radius) || radius < 1e-6) {
    return { radius: 1, azimuth: 0, polar: DEFAULT_POLAR_FALLBACK };
  }
  const cosPolar = Math.min(1, Math.max(-1, y / radius));
  return {
    radius,
    azimuth: Math.atan2(x, z),
    polar: Math.acos(cosPolar),
  };
}

export function sphericalToOffset(
  radius: number,
  azimuth: number,
  polar: number,
): [number, number, number] {
  const safeRadius = Number.isFinite(radius) && radius > 0 ? radius : 1;
  const safeAzimuth = Number.isFinite(azimuth) ? azimuth : 0;
  const safePolar = clampCameraPolar(polar);
  const sinPolar = Math.sin(safePolar);
  return [
    safeRadius * sinPolar * Math.sin(safeAzimuth),
    safeRadius * Math.cos(safePolar),
    safeRadius * sinPolar * Math.cos(safeAzimuth),
  ];
}

export function applyOrbitStep(
  current: CameraOrbitState,
  azimuthStep: number,
  polarStep: number,
  basePolar: number,
): CameraOrbitState {
  const safeAz = Number.isFinite(current.azimuthDelta) ? current.azimuthDelta : 0;
  const safePol = Number.isFinite(current.polarDelta) ? current.polarDelta : 0;
  const safeBasePolar = clampCameraPolar(basePolar);
  const safeAzStep = Number.isFinite(azimuthStep) ? azimuthStep : 0;
  const safePolStep = Number.isFinite(polarStep) ? polarStep : 0;

  const clampedAbsolutePolar = clampCameraPolar(safeBasePolar + safePol + safePolStep);
  return {
    azimuthDelta: safeAz + safeAzStep,
    polarDelta: clampedAbsolutePolar - safeBasePolar,
  };
}

export function applyOrbitDragDelta(
  current: CameraOrbitState,
  deltaX: number,
  deltaY: number,
  basePolar: number,
): CameraOrbitState {
  const safeDx = Number.isFinite(deltaX) ? deltaX : 0;
  const safeDy = Number.isFinite(deltaY) ? deltaY : 0;
  return applyOrbitStep(
    current,
    -safeDx * ORBIT_DRAG_SENSITIVITY,
    -safeDy * ORBIT_DRAG_SENSITIVITY,
    basePolar,
  );
}
