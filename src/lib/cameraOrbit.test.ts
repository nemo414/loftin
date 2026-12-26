import { describe, expect, it } from 'vitest';
import {
  CAMERA_POLAR_MAX,
  CAMERA_POLAR_MIN,
  ORBIT_DRAG_SENSITIVITY,
  ORBIT_KEYBOARD_STEP,
  applyOrbitDragDelta,
  applyOrbitStep,
  clampCameraPolar,
  normalizeAngleSigned,
  offsetToSpherical,
  sphericalToOffset,
} from './cameraOrbit.ts';

describe('cameraOrbit helpers', () => {
  it('round-trips offset vectors through spherical coordinates accurately', () => {
    const vectors: readonly [number, number, number][] = [
      [5.43, 3.7, 5.43], // isometric-like
      [0, 8.2, 0.65], // topdown-like
      [0, 2, 6], // front
      [0, 2, -6], // back
      [-6, 2, 0], // left
      [6, 2, 0], // right
      [0.4, 7.5, 0.4], // top
      [0.4, -7.5, 0.4], // bottom
    ];

    for (const [x, y, z] of vectors) {
      const sph = offsetToSpherical(x, y, z);
      const [rx, ry, rz] = sphericalToOffset(sph.radius, sph.azimuth, sph.polar);
      expect(rx).toBeCloseTo(x, 4);
      expect(ry).toBeCloseTo(y, 4);
      expect(rz).toBeCloseTo(z, 4);
    }

    // Zero-length vector falls back cleanly without NaN
    const zero = offsetToSpherical(0, 0, 0);
    expect(Number.isFinite(zero.radius)).toBe(true);
    expect(zero.radius).toBeGreaterThan(0);
  });

  it('clamps polar angle inside [CAMERA_POLAR_MIN, CAMERA_POLAR_MAX] and handles non-finite inputs', () => {
    expect(clampCameraPolar(-1)).toBe(CAMERA_POLAR_MIN);
    expect(clampCameraPolar(0)).toBe(CAMERA_POLAR_MIN);
    expect(clampCameraPolar(CAMERA_POLAR_MIN)).toBe(CAMERA_POLAR_MIN);
    expect(clampCameraPolar(Math.PI / 2)).toBeCloseTo(Math.PI / 2, 6);
    expect(clampCameraPolar(CAMERA_POLAR_MAX)).toBe(CAMERA_POLAR_MAX);
    expect(clampCameraPolar(Math.PI)).toBe(CAMERA_POLAR_MAX);
    expect(clampCameraPolar(9)).toBe(CAMERA_POLAR_MAX);

    expect(clampCameraPolar(Number.NaN)).toBeCloseTo(Math.PI / 3, 6);
    expect(clampCameraPolar(Number.POSITIVE_INFINITY)).toBeCloseTo(Math.PI / 3, 6);
  });

  it('normalizes signed angles into (-PI, PI] for shortest-arc reset', () => {
    expect(normalizeAngleSigned(0)).toBe(0);
    expect(normalizeAngleSigned(Math.PI)).toBeCloseTo(Math.PI, 6);
    expect(normalizeAngleSigned(-Math.PI)).toBeCloseTo(Math.PI, 6);
    expect(normalizeAngleSigned(Math.PI * 3)).toBeCloseTo(Math.PI, 6);
    expect(normalizeAngleSigned(-Math.PI * 5)).toBeCloseTo(Math.PI, 6);
    expect(normalizeAngleSigned(Math.PI * 2 + 0.5)).toBeCloseTo(0.5, 6);
    expect(normalizeAngleSigned(Number.NaN)).toBe(0);
  });

  it('supports unbounded 360-degree drag and clamps poles with zero dead slack', () => {
    const basePolar = Math.PI / 3;
    const start = { azimuthDelta: 0, polarDelta: 0 };

    // Drag right decreases azimuth
    const rightDrag = applyOrbitDragDelta(start, 100, 0, basePolar);
    expect(rightDrag.azimuthDelta).toBeCloseTo(-100 * ORBIT_DRAG_SENSITIVITY, 6);
    expect(rightDrag.polarDelta).toBeCloseTo(0, 6);

    // Drag down moves polar toward top (smaller polar)
    const downDrag = applyOrbitDragDelta(start, 0, 50, basePolar);
    expect(downDrag.polarDelta).toBeCloseTo(-50 * ORBIT_DRAG_SENSITIVITY, 6);

    // Drag up moves polar toward bottom (larger polar)
    const upDrag = applyOrbitDragDelta(start, 0, -50, basePolar);
    expect(upDrag.polarDelta).toBeCloseTo(50 * ORBIT_DRAG_SENSITIVITY, 6);

    // Multiple full horizontal rotations stay unbounded
    const spin = applyOrbitDragDelta(start, -2500, 0, basePolar);
    expect(Math.abs(spin.azimuthDelta)).toBeGreaterThan(Math.PI * 4);

    // Top pole clamp has zero dead slack when reversing immediately
    const atTopPole = applyOrbitDragDelta(start, 0, 10000, basePolar);
    expect(basePolar + atTopPole.polarDelta).toBeCloseTo(CAMERA_POLAR_MIN, 6);
    const reverseFromTop = applyOrbitDragDelta(atTopPole, 0, -20, basePolar);
    expect(reverseFromTop.polarDelta).toBeGreaterThan(atTopPole.polarDelta);

    // Bottom pole clamp has zero dead slack when reversing immediately
    const atBottomPole = applyOrbitDragDelta(start, 0, -10000, basePolar);
    expect(basePolar + atBottomPole.polarDelta).toBeCloseTo(CAMERA_POLAR_MAX, 6);
    const reverseFromBottom = applyOrbitDragDelta(atBottomPole, 0, 20, basePolar);
    expect(reverseFromBottom.polarDelta).toBeLessThan(atBottomPole.polarDelta);
  });

  it('applies discrete keyboard arrow steps and respects polar bounds', () => {
    const basePolar = Math.PI / 2;
    const start = { azimuthDelta: 0, polarDelta: 0 };

    const left = applyOrbitStep(start, ORBIT_KEYBOARD_STEP, 0, basePolar);
    expect(left.azimuthDelta).toBeCloseTo(ORBIT_KEYBOARD_STEP, 6);

    const up = applyOrbitStep(start, 0, -ORBIT_KEYBOARD_STEP, basePolar);
    expect(up.polarDelta).toBeCloseTo(-ORBIT_KEYBOARD_STEP, 6);

    const clampedDown = applyOrbitStep(start, 0, Math.PI * 2, basePolar);
    expect(basePolar + clampedDown.polarDelta).toBeCloseTo(CAMERA_POLAR_MAX, 6);
  });
});
