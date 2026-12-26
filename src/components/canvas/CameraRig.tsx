import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ROOM_THEMES } from '../../data/rooms.ts';
import {
  applyPinchZoomRatio,
  applyWheelZoomDelta,
  clampCameraZoom,
} from '../../lib/cameraZoom.ts';
import { getDynamicDeskLockInCamera } from '../../lib/gridUtils.ts';
import { useRoomStore } from '../../store/useRoomStore.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { CameraMode, PlacedItem, RoomThemeId } from '../../types/loftin.ts';

interface CameraPreset {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
  maxNarrowScale: number;
  parallaxStrength: number;
}

const CAMERA_PRESETS: Record<CameraMode, CameraPreset> = {
  isometric: {
    position: [5.35, 4.55, 5.35],
    target: [-0.08, 0.85, -0.08],
    fov: 30,
    maxNarrowScale: 1.62,
    parallaxStrength: 0.14,
  },
  topdown: {
    position: [0.0, 8.2, 0.65],
    target: [0.0, 0.0, 0.0],
    fov: 34,
    maxNarrowScale: 1.65,
    parallaxStrength: 0,
  },
  lockin: {
    position: [0.64, 1.52, 0.82],
    target: [-1.48, 1.02, -0.28],
    fov: 42,
    maxNarrowScale: 1.32,
    parallaxStrength: 0.05,
  },
};

function getTouchDistance(touches: TouchList): number | null {
  const first = touches[0];
  const second = touches[1];
  if (!first || !second) return null;
  return Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY);
}

function computeDesiredCamera(
  preset: CameraPreset,
  width: number,
  height: number,
  pointerX: number,
  pointerY: number,
  zoomScale: number,
  outPosition: THREE.Vector3,
  outTarget: THREE.Vector3,
  scratchOffset: THREE.Vector3,
): void {
  outTarget.set(preset.target[0], preset.target[1], preset.target[2]);
  scratchOffset.set(
    preset.position[0] - preset.target[0],
    preset.position[1] - preset.target[1],
    preset.position[2] - preset.target[2],
  );

  const aspect = width / Math.max(height, 1);
  if (aspect < 1) {
    const scale = Math.min(preset.maxNarrowScale, 1 / Math.max(aspect, 0.52));
    scratchOffset.multiplyScalar(scale);
  }

  scratchOffset.multiplyScalar(zoomScale);
  outPosition.copy(outTarget).add(scratchOffset);

  // Subtle organic pointer parallax for tactile diorama depth
  if (preset.parallaxStrength > 0) {
    outPosition.x += pointerX * preset.parallaxStrength;
    outPosition.y += pointerY * preset.parallaxStrength * 0.65;
  }
}

interface CameraRigProps {
  cameraMode: CameraMode;
}

function getActivePreset(
  cameraMode: CameraMode,
  activeRoomId: RoomThemeId,
  placedItems: readonly PlacedItem[],
): CameraPreset {
  const base = CAMERA_PRESETS[cameraMode];
  if (cameraMode !== 'lockin') return base;
  const dynamicCam =
    activeRoomId === 'starter_room' ? getDynamicDeskLockInCamera(placedItems) : null;
  const roomCam =
    dynamicCam ?? (ROOM_THEMES[activeRoomId] ?? ROOM_THEMES.starter_room).lockinCamera;
  return {
    ...base,
    position: roomCam.position,
    target: roomCam.target,
    fov: roomCam.fov,
  };
}

export function CameraRig({ cameraMode }: CameraRigProps) {
  const { camera, gl, invalidate, size, pointer } = useThree();
  const activeRoomId = useUserStore((s) => s.activeRoomId) ?? 'starter_room';
  const placedItemsByRoom = useRoomStore((s) => s.placedItemsByRoom);
  const placedItems = placedItemsByRoom[activeRoomId] ?? [];
  const initializedRef = useRef(false);

  const desiredPositionRef = useRef(new THREE.Vector3());
  const desiredTargetRef = useRef(new THREE.Vector3());
  const offsetRef = useRef(new THREE.Vector3());
  const currentLookAtRef = useRef(new THREE.Vector3());
  const targetZoomRef = useRef(1);
  const currentZoomRef = useRef(1);
  const pinchDistRef = useRef<number | null>(null);

  useEffect(() => {
    targetZoomRef.current = 1;
    invalidate();
  }, [cameraMode, invalidate]);

  useEffect(() => {
    const domElement = gl.domElement;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      targetZoomRef.current = applyWheelZoomDelta(
        targetZoomRef.current,
        event.deltaY,
        cameraMode,
      );
      invalidate();
    };

    const handleTouchStart = (event: TouchEvent) => {
      pinchDistRef.current =
        event.touches.length === 2 ? getTouchDistance(event.touches) : null;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (event.touches.length !== 2 || pinchDistRef.current === null) return;
      const nextDist = getTouchDistance(event.touches);
      if (nextDist === null) return;
      event.preventDefault();
      targetZoomRef.current = applyPinchZoomRatio(
        targetZoomRef.current,
        pinchDistRef.current,
        nextDist,
        cameraMode,
      );
      pinchDistRef.current = nextDist;
      invalidate();
    };

    const handleTouchEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) {
        pinchDistRef.current = null;
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === '+' || event.key === '=') {
        targetZoomRef.current = clampCameraZoom(targetZoomRef.current - 0.12, cameraMode);
        invalidate();
      } else if (event.key === '-') {
        targetZoomRef.current = clampCameraZoom(targetZoomRef.current + 0.12, cameraMode);
        invalidate();
      } else if (event.key === '0') {
        targetZoomRef.current = 1;
        invalidate();
      }
    };

    domElement.addEventListener('wheel', handleWheel, { passive: false });
    domElement.addEventListener('touchstart', handleTouchStart, { passive: true });
    domElement.addEventListener('touchmove', handleTouchMove, { passive: false });
    domElement.addEventListener('touchend', handleTouchEnd, { passive: true });
    domElement.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      domElement.removeEventListener('wheel', handleWheel);
      domElement.removeEventListener('touchstart', handleTouchStart);
      domElement.removeEventListener('touchmove', handleTouchMove);
      domElement.removeEventListener('touchend', handleTouchEnd);
      domElement.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [cameraMode, gl, invalidate]);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const preset = getActivePreset(cameraMode, activeRoomId, placedItems);
    computeDesiredCamera(
      preset,
      size.width,
      size.height,
      0,
      0,
      currentZoomRef.current,
      desiredPositionRef.current,
      desiredTargetRef.current,
      offsetRef.current,
    );

    camera.position.copy(desiredPositionRef.current);
    currentLookAtRef.current.copy(desiredTargetRef.current);
    camera.lookAt(currentLookAtRef.current);

    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = preset.fov;
      camera.updateProjectionMatrix();
    }
  }, [activeRoomId, camera, cameraMode, placedItems, size.height, size.width]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = 1 - Math.exp(-dt * 5.2);
    const zoomT = 1 - Math.exp(-dt * 10);
    const preset = getActivePreset(cameraMode, activeRoomId, placedItems);

    currentZoomRef.current = THREE.MathUtils.lerp(
      currentZoomRef.current,
      targetZoomRef.current,
      zoomT,
    );
    if (Math.abs(currentZoomRef.current - targetZoomRef.current) > 0.0005) {
      invalidate();
    } else {
      currentZoomRef.current = targetZoomRef.current;
    }

    computeDesiredCamera(
      preset,
      size.width,
      size.height,
      pointer.x,
      pointer.y,
      currentZoomRef.current,
      desiredPositionRef.current,
      desiredTargetRef.current,
      offsetRef.current,
    );

    camera.position.lerp(desiredPositionRef.current, t);
    currentLookAtRef.current.lerp(desiredTargetRef.current, t);
    camera.lookAt(currentLookAtRef.current);

    if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - preset.fov) > 0.01) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, preset.fov, t);
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
