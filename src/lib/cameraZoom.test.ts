import { describe, expect, it } from 'vitest';
import {
  CAMERA_ZOOM_LIMITS,
  applyPinchZoomRatio,
  applyWheelZoomDelta,
  clampCameraZoom,
} from './cameraZoom.ts';
import type { CameraMode } from '../types/loftin.ts';

const MODES: CameraMode[] = ['isometric', 'topdown', 'lockin'];

describe('cameraZoom helpers', () => {
  it('clamps zoom within min and max bounds for every camera mode', () => {
    for (const mode of MODES) {
      const { min, max } = CAMERA_ZOOM_LIMITS[mode];
      expect(clampCameraZoom(0.1, mode)).toBe(min);
      expect(clampCameraZoom(min, mode)).toBe(min);
      expect(clampCameraZoom(1, mode)).toBe(1);
      expect(clampCameraZoom(max, mode)).toBe(max);
      expect(clampCameraZoom(5, mode)).toBe(max);
    }
  });

  it('falls back to neutral zoom 1 for non-finite values', () => {
    for (const mode of MODES) {
      expect(clampCameraZoom(Number.NaN, mode)).toBe(1);
      expect(clampCameraZoom(Number.POSITIVE_INFINITY, mode)).toBe(1);
      expect(clampCameraZoom(Number.NEGATIVE_INFINITY, mode)).toBe(1);
    }
  });

  it('applies wheel zoom in and out and caps oversized delta spikes', () => {
    const zoomedIn = applyWheelZoomDelta(1, -100, 'isometric');
    const zoomedOut = applyWheelZoomDelta(1, 100, 'isometric');
    expect(zoomedIn).toBeLessThan(1);
    expect(zoomedOut).toBeGreaterThan(1);
    expect(applyWheelZoomDelta(1, 0, 'isometric')).toBe(1);
    expect(applyWheelZoomDelta(1, Number.NaN, 'isometric')).toBe(1);

    // Oversized delta should be capped to a single normalized step (120 * 0.0016 = 0.192)
    expect(applyWheelZoomDelta(1, -9999, 'isometric')).toBeCloseTo(1 - 120 * 0.0016, 6);
    expect(applyWheelZoomDelta(1, 9999, 'isometric')).toBeCloseTo(1 + 120 * 0.0016, 6);

    // Still clamped at mode limits
    expect(applyWheelZoomDelta(CAMERA_ZOOM_LIMITS.topdown.min, -500, 'topdown')).toBe(
      CAMERA_ZOOM_LIMITS.topdown.min,
    );
    expect(applyWheelZoomDelta(CAMERA_ZOOM_LIMITS.lockin.max, 500, 'lockin')).toBe(
      CAMERA_ZOOM_LIMITS.lockin.max,
    );
  });

  it('applies pinch zoom ratio for spread and pinch gestures and guards invalid distances', () => {
    // Spreading fingers apart (distance grows) zooms in (smaller zoom scale)
    const spread = applyPinchZoomRatio(1, 100, 125, 'isometric');
    expect(spread).toBeCloseTo(0.8, 6);

    // Pinching fingers inward (distance shrinks) zooms out (larger zoom scale)
    const pinch = applyPinchZoomRatio(1, 100, 80, 'isometric');
    expect(pinch).toBeCloseTo(1.25, 6);

    // Respects bounds on extreme pinch gestures
    expect(applyPinchZoomRatio(1, 100, 500, 'lockin')).toBe(CAMERA_ZOOM_LIMITS.lockin.min);
    expect(applyPinchZoomRatio(1, 500, 50, 'topdown')).toBe(CAMERA_ZOOM_LIMITS.topdown.max);

    // Non-positive or non-finite distances leave zoom unchanged
    expect(applyPinchZoomRatio(1.1, 0, 100, 'isometric')).toBe(1.1);
    expect(applyPinchZoomRatio(1.1, 100, -10, 'isometric')).toBe(1.1);
    expect(applyPinchZoomRatio(1.1, Number.NaN, 100, 'isometric')).toBe(1.1);
  });
});
