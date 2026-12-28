import { useCallback, useEffect, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ROOM_THEMES } from '../../data/rooms.ts';
import {
  ORBIT_DRAG_THRESHOLD_PX,
  ORBIT_KEYBOARD_STEP,
  applyOrbitDragDelta,
  applyOrbitStep,
  clampCameraPolar,
  normalizeAngleSigned,
  offsetToSpherical,
  sphericalToOffset,
} from '../../lib/cameraOrbit.ts';
import {
  applyPinchZoomRatio,
  applyWheelZoomDelta,
  clampCameraZoom,
} from '../../lib/cameraZoom.ts';
import { CELL_SIZE, getDynamicDeskLockInCamera } from '../../lib/gridUtils.ts';
import { selectActiveRoomSlot, useRoomStore } from '../../store/useRoomStore.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { CameraMode, PlacedItem, RoomThemeId } from '../../types/loftin.ts';

export const CAMERA_RESET_EVENT = 'loftin:camera-reset';

interface CameraPreset {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
  maxNarrowScale: number;
  parallaxStrength: number;
}

interface ActiveDragState {
  pointerId: number;
  isTouch: boolean;
  mode: 'orbit' | 'pan';
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  hasDragged: boolean;
}

const CAMERA_PRESETS: Record<CameraMode, CameraPreset> = {
  isometric: {
    position: [5.35, 4.55, 5.35],
    target: [-0.08, 0.85, -0.08],
    fov: 30,
    maxNarrowScale: 2.05,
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
  azimuthDelta: number,
  polarDelta: number,
  panX: number,
  panZ: number,
  outPosition: THREE.Vector3,
  outTarget: THREE.Vector3,
  scratchOffset: THREE.Vector3,
): number {
  outTarget.set(preset.target[0] + panX, preset.target[1], preset.target[2] + panZ);
  const dx = preset.position[0] - preset.target[0];
  const dy = preset.position[1] - preset.target[1];
  const dz = preset.position[2] - preset.target[2];

  const baseSpherical = offsetToSpherical(dx, dy, dz);
  let effectiveRadius = baseSpherical.radius;

  const aspect = width / Math.max(height, 1);
  if (aspect < 1) {
    const scale = Math.min(preset.maxNarrowScale, 1 / Math.max(aspect, 0.42));
    effectiveRadius *= scale;
  }

  effectiveRadius *= zoomScale;
  const azimuth = baseSpherical.azimuth + azimuthDelta;
  const polar = clampCameraPolar(baseSpherical.polar + polarDelta);
  const [ox, oy, oz] = sphericalToOffset(effectiveRadius, azimuth, polar);

  scratchOffset.set(ox, oy, oz);
  outPosition.copy(outTarget).add(scratchOffset);

  // Fade pointer parallax to 0 as user orbits or pans away so rear/side views stay natural
  if (preset.parallaxStrength > 0) {
    const orbitFade = Math.max(
      0,
      1 - (Math.abs(azimuthDelta) + Math.abs(polarDelta) + Math.hypot(panX, panZ) * 0.25) * 3,
    );
    if (orbitFade > 0) {
      outPosition.x += pointerX * preset.parallaxStrength * orbitFade;
      outPosition.y += pointerY * preset.parallaxStrength * 0.65 * orbitFade;
    }
  }

  return baseSpherical.polar;
}

interface CameraRigProps {
  cameraMode: CameraMode;
  targetRef?: MutableRefObject<THREE.Vector3>;
}

function getActivePreset(
  cameraMode: CameraMode,
  activeRoomId: RoomThemeId,
  placedItems: readonly PlacedItem[],
  gridSize: number,
): CameraPreset {
  const base = CAMERA_PRESETS[cameraMode];
  if (cameraMode === 'lockin') {
    const dynamicCam = getDynamicDeskLockInCamera(placedItems);
    const roomCam =
      dynamicCam ?? (ROOM_THEMES[activeRoomId] ?? ROOM_THEMES.starter_room).lockinCamera;
    return {
      ...base,
      position: roomCam.position,
      target: roomCam.target,
      fov: roomCam.fov,
    };
  }

  const floorSpan = gridSize * CELL_SIZE;
  const centerX = -2.0 + floorSpan / 2;
  const centerZ = -2.0 + floorSpan / 2;
  const radiusScale = gridSize > 8 ? Math.min(3.4, 1 + (gridSize - 8) * 0.055) : 1;

  if (cameraMode === 'topdown') {
    return {
      ...base,
      target: [centerX, 0.0, centerZ],
      position: [centerX, 8.2 * radiusScale, centerZ + 0.65 * radiusScale],
    };
  }

  return {
    ...base,
    target: [centerX - 0.08, 0.85, centerZ - 0.08],
    position: [
      centerX - 0.08 + 5.43 * radiusScale,
      0.85 + 3.7 * radiusScale,
      centerZ - 0.08 + 5.43 * radiusScale,
    ],
  };
}

export function CameraRig({ cameraMode, targetRef }: CameraRigProps) {
  const { camera, gl, invalidate, size, pointer } = useThree();
  const activeRoomId = useUserStore((s) => s.activeRoomId) ?? 'starter_room';
  const starterRoomTier = useUserStore((s) => s.starterRoomTier) ?? 0;
  const isCameraLocked = useUserStore((s) => s.isCameraLocked ?? false);
  const activeSlot = useRoomStore(selectActiveRoomSlot);
  const placedItemsByRoom = useRoomStore((s) => s.placedItemsByRoom);
  const placedItems = placedItemsByRoom[activeRoomId] ?? [];
  const gridSize = Math.max(
    activeSlot.gridSize,
    starterRoomTier === 2 ? 12 : starterRoomTier === 1 ? 10 : 8,
  );
  const floorSpan = gridSize * CELL_SIZE;
  const maxPanOffset = Math.max(1.5, floorSpan / 2);
  const initializedRef = useRef(false);

  const desiredPositionRef = useRef(new THREE.Vector3());
  const desiredTargetRef = useRef(new THREE.Vector3());
  const offsetRef = useRef(new THREE.Vector3());
  const currentLookAtRef = useRef(new THREE.Vector3());
  const targetZoomRef = useRef(1);
  const currentZoomRef = useRef(1);
  const targetAzimuthDeltaRef = useRef(0);
  const currentAzimuthDeltaRef = useRef(0);
  const targetPolarDeltaRef = useRef(0);
  const currentPolarDeltaRef = useRef(0);
  const targetPanXRef = useRef(0);
  const targetPanZRef = useRef(0);
  const currentPanXRef = useRef(0);
  const currentPanZRef = useRef(0);
  const basePolarRef = useRef(1.0);
  const isDraggingRef = useRef(false);
  const dragStateRef = useRef<ActiveDragState | null>(null);
  const activeTouchIdsRef = useRef<Set<number>>(new Set());
  const suppressNextClickRef = useRef(false);
  const suppressClickTimerRef = useRef<number | null>(null);
  const pinchDistRef = useRef<number | null>(null);

  const resetView = useCallback(() => {
    currentAzimuthDeltaRef.current = normalizeAngleSigned(currentAzimuthDeltaRef.current);
    targetAzimuthDeltaRef.current = 0;
    targetPolarDeltaRef.current = 0;
    targetZoomRef.current = 1;
    targetPanXRef.current = 0;
    targetPanZRef.current = 0;
    invalidate();
  }, [invalidate]);

  useEffect(() => {
    dragStateRef.current = null;
    isDraggingRef.current = false;
    gl.domElement.style.cursor = '';
    resetView();
  }, [cameraMode, gl, resetView]);

  useEffect(() => {
    if (!isCameraLocked) return;
    dragStateRef.current = null;
    isDraggingRef.current = false;
    pinchDistRef.current = null;
    gl.domElement.style.cursor = '';
    invalidate();
  }, [isCameraLocked, gl, invalidate]);

  useEffect(() => {
    const domElement = gl.domElement;
    const clickRoot = domElement.parentElement ?? domElement;

    const clearActiveDrag = () => {
      dragStateRef.current = null;
      isDraggingRef.current = false;
      domElement.style.cursor = '';
    };

    const handleResetEvent = () => {
      resetView();
    };

    const handleWheel = (event: WheelEvent) => {
      if (useUserStore.getState().isCameraLocked) return;
      event.preventDefault();
      targetZoomRef.current = applyWheelZoomDelta(
        targetZoomRef.current,
        event.deltaY,
        cameraMode,
        gridSize,
      );
      invalidate();
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (useUserStore.getState().isCameraLocked) return;
      if (event.pointerType === 'mouse' && event.button !== 0 && event.button !== 1 && event.button !== 2) {
        return;
      }
      if (event.pointerType === 'touch') {
        activeTouchIdsRef.current.add(event.pointerId);
        if (activeTouchIdsRef.current.size >= 2 || pinchDistRef.current !== null) {
          clearActiveDrag();
          return;
        }
      }
      const isPanGesture =
        cameraMode !== 'lockin' &&
        (event.button === 1 || event.button === 2 || (event.button === 0 && event.shiftKey));
      dragStateRef.current = {
        pointerId: event.pointerId,
        isTouch: event.pointerType === 'touch',
        mode: isPanGesture ? 'pan' : 'orbit',
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        hasDragged: false,
      };
    };

    const handlePointerMove = (event: PointerEvent) => {
      const drag = dragStateRef.current;
      if (!drag || drag.pointerId !== event.pointerId || pinchDistRef.current !== null) {
        return;
      }

      if (!drag.hasDragged) {
        const dist = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
        if (dist < ORBIT_DRAG_THRESHOLD_PX) return;
        drag.hasDragged = true;
        isDraggingRef.current = true;
        domElement.style.cursor = drag.mode === 'pan' ? 'move' : 'grabbing';
        drag.lastX = event.clientX;
        drag.lastY = event.clientY;
        return;
      }

      const dx = event.clientX - drag.lastX;
      const dy = event.clientY - drag.lastY;
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;

      if (drag.mode === 'pan') {
        const panSpeed = 0.009 * Math.max(1, (floorSpan / 4) * currentZoomRef.current);
        const forward = new THREE.Vector3();
        camera.getWorldDirection(forward);
        forward.y = 0;
        if (forward.lengthSq() < 1e-4) forward.set(0, 0, -1);
        forward.normalize();
        const right = new THREE.Vector3(-forward.z, 0, forward.x).normalize();
        const moveX = (-dx * right.x + dy * forward.x) * panSpeed;
        const moveZ = (-dx * right.z + dy * forward.z) * panSpeed;
        targetPanXRef.current = THREE.MathUtils.clamp(
          targetPanXRef.current + moveX,
          -maxPanOffset,
          maxPanOffset,
        );
        targetPanZRef.current = THREE.MathUtils.clamp(
          targetPanZRef.current + moveZ,
          -maxPanOffset,
          maxPanOffset,
        );
        invalidate();
        return;
      }

      const next = applyOrbitDragDelta(
        {
          azimuthDelta: targetAzimuthDeltaRef.current,
          polarDelta: targetPolarDeltaRef.current,
        },
        dx,
        dy,
        basePolarRef.current,
      );
      targetAzimuthDeltaRef.current = next.azimuthDelta;
      targetPolarDeltaRef.current = next.polarDelta;
      invalidate();
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        activeTouchIdsRef.current.delete(event.pointerId);
      }
      const drag = dragStateRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      if (drag.hasDragged) {
        suppressNextClickRef.current = true;
        if (suppressClickTimerRef.current !== null) {
          window.clearTimeout(suppressClickTimerRef.current);
        }
        suppressClickTimerRef.current = window.setTimeout(() => {
          suppressNextClickRef.current = false;
          suppressClickTimerRef.current = null;
        }, 120);
      }
      clearActiveDrag();
    };

    const handleClickCapture = (event: MouseEvent) => {
      if (suppressNextClickRef.current && event.target === domElement) {
        event.stopPropagation();
        event.preventDefault();
        suppressNextClickRef.current = false;
        if (suppressClickTimerRef.current !== null) {
          window.clearTimeout(suppressClickTimerRef.current);
          suppressClickTimerRef.current = null;
        }
      }
    };

    const handleContextMenu = (event: MouseEvent) => {
      event.preventDefault();
    };

    const handleDoubleClick = () => {
      if (useUserStore.getState().isCameraLocked) return;
      if (!useRoomStore.getState().isEditMode) {
        resetView();
      }
    };

    const handleTouchStart = (event: TouchEvent) => {
      if (useUserStore.getState().isCameraLocked) return;
      if (event.touches.length >= 2) {
        clearActiveDrag();
        pinchDistRef.current = getTouchDistance(event.touches);
      } else {
        pinchDistRef.current = null;
      }
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (useUserStore.getState().isCameraLocked) return;
      if (
        event.touches.length === 1 &&
        dragStateRef.current?.isTouch &&
        dragStateRef.current.hasDragged
      ) {
        event.preventDefault();
        return;
      }
      if (event.touches.length !== 2 || pinchDistRef.current === null) return;
      const nextDist = getTouchDistance(event.touches);
      if (nextDist === null) return;
      event.preventDefault();
      targetZoomRef.current = applyPinchZoomRatio(
        targetZoomRef.current,
        pinchDistRef.current,
        nextDist,
        cameraMode,
        gridSize,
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
      if (useUserStore.getState().isCameraLocked) return;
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
        targetZoomRef.current = clampCameraZoom(targetZoomRef.current - 0.12, cameraMode, gridSize);
        invalidate();
      } else if (event.key === '-') {
        targetZoomRef.current = clampCameraZoom(targetZoomRef.current + 0.12, cameraMode, gridSize);
        invalidate();
      } else if (event.key === '0') {
        resetView();
      } else if (
        cameraMode !== 'lockin' &&
        (event.key === 'w' ||
          event.key === 'W' ||
          event.key === 's' ||
          event.key === 'S' ||
          event.key === 'a' ||
          event.key === 'A' ||
          event.key === 'd' ||
          event.key === 'D')
      ) {
        const step = Math.max(0.45, floorSpan * 0.06);
        const forward = new THREE.Vector3();
        camera.getWorldDirection(forward);
        forward.y = 0;
        if (forward.lengthSq() < 1e-4) forward.set(0, 0, -1);
        forward.normalize();
        const right = new THREE.Vector3(-forward.z, 0, forward.x).normalize();
        const k = event.key.toLowerCase();
        const dirF = k === 'w' ? 1 : k === 's' ? -1 : 0;
        const dirR = k === 'd' ? 1 : k === 'a' ? -1 : 0;
        targetPanXRef.current = THREE.MathUtils.clamp(
          targetPanXRef.current + (forward.x * dirF + right.x * dirR) * step,
          -maxPanOffset,
          maxPanOffset,
        );
        targetPanZRef.current = THREE.MathUtils.clamp(
          targetPanZRef.current + (forward.z * dirF + right.z * dirR) * step,
          -maxPanOffset,
          maxPanOffset,
        );
        invalidate();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        const next = applyOrbitStep(
          { azimuthDelta: targetAzimuthDeltaRef.current, polarDelta: targetPolarDeltaRef.current },
          ORBIT_KEYBOARD_STEP,
          0,
          basePolarRef.current,
        );
        targetAzimuthDeltaRef.current = next.azimuthDelta;
        targetPolarDeltaRef.current = next.polarDelta;
        invalidate();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        const next = applyOrbitStep(
          { azimuthDelta: targetAzimuthDeltaRef.current, polarDelta: targetPolarDeltaRef.current },
          -ORBIT_KEYBOARD_STEP,
          0,
          basePolarRef.current,
        );
        targetAzimuthDeltaRef.current = next.azimuthDelta;
        targetPolarDeltaRef.current = next.polarDelta;
        invalidate();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        const next = applyOrbitStep(
          { azimuthDelta: targetAzimuthDeltaRef.current, polarDelta: targetPolarDeltaRef.current },
          0,
          -ORBIT_KEYBOARD_STEP,
          basePolarRef.current,
        );
        targetAzimuthDeltaRef.current = next.azimuthDelta;
        targetPolarDeltaRef.current = next.polarDelta;
        invalidate();
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        const next = applyOrbitStep(
          { azimuthDelta: targetAzimuthDeltaRef.current, polarDelta: targetPolarDeltaRef.current },
          0,
          ORBIT_KEYBOARD_STEP,
          basePolarRef.current,
        );
        targetAzimuthDeltaRef.current = next.azimuthDelta;
        targetPolarDeltaRef.current = next.polarDelta;
        invalidate();
      }
    };

    domElement.addEventListener('wheel', handleWheel, { passive: false });
    domElement.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    clickRoot.addEventListener('click', handleClickCapture, { capture: true });
    domElement.addEventListener('contextmenu', handleContextMenu);
    domElement.addEventListener('dblclick', handleDoubleClick);
    domElement.addEventListener('touchstart', handleTouchStart, { passive: true });
    domElement.addEventListener('touchmove', handleTouchMove, { passive: false });
    domElement.addEventListener('touchend', handleTouchEnd, { passive: true });
    domElement.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener(CAMERA_RESET_EVENT, handleResetEvent);

    return () => {
      if (suppressClickTimerRef.current !== null) {
        window.clearTimeout(suppressClickTimerRef.current);
        suppressClickTimerRef.current = null;
      }
      domElement.style.cursor = '';
      domElement.removeEventListener('wheel', handleWheel);
      domElement.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      clickRoot.removeEventListener('click', handleClickCapture, { capture: true });
      domElement.removeEventListener('contextmenu', handleContextMenu);
      domElement.removeEventListener('dblclick', handleDoubleClick);
      domElement.removeEventListener('touchstart', handleTouchStart);
      domElement.removeEventListener('touchmove', handleTouchMove);
      domElement.removeEventListener('touchend', handleTouchEnd);
      domElement.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener(CAMERA_RESET_EVENT, handleResetEvent);
    };
  }, [camera, cameraMode, floorSpan, gl, gridSize, invalidate, maxPanOffset, resetView]);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const preset = getActivePreset(cameraMode, activeRoomId, placedItems, gridSize);
    basePolarRef.current = computeDesiredCamera(
      preset,
      size.width,
      size.height,
      0,
      0,
      currentZoomRef.current,
      currentAzimuthDeltaRef.current,
      currentPolarDeltaRef.current,
      currentPanXRef.current,
      currentPanZRef.current,
      desiredPositionRef.current,
      desiredTargetRef.current,
      offsetRef.current,
    );

    camera.position.copy(desiredPositionRef.current);
    currentLookAtRef.current.copy(desiredTargetRef.current);
    targetRef?.current.copy(currentLookAtRef.current);
    camera.lookAt(currentLookAtRef.current);

    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = preset.fov;
      camera.far = Math.max(120, floorSpan * 8);
      camera.updateProjectionMatrix();
    }
  }, [activeRoomId, camera, cameraMode, floorSpan, gridSize, placedItems, size.height, size.width, targetRef]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = 1 - Math.exp(-dt * 5.2);
    const zoomT = 1 - Math.exp(-dt * 10);
    const orbitT = 1 - Math.exp(-dt * 12);
    const preset = getActivePreset(cameraMode, activeRoomId, placedItems, gridSize);

    targetPanXRef.current = THREE.MathUtils.clamp(targetPanXRef.current, -maxPanOffset, maxPanOffset);
    targetPanZRef.current = THREE.MathUtils.clamp(targetPanZRef.current, -maxPanOffset, maxPanOffset);

    currentZoomRef.current = THREE.MathUtils.lerp(
      currentZoomRef.current,
      targetZoomRef.current,
      zoomT,
    );
    const isZoomMoving = Math.abs(currentZoomRef.current - targetZoomRef.current) > 0.0005;
    if (!isZoomMoving) {
      currentZoomRef.current = targetZoomRef.current;
    }

    currentAzimuthDeltaRef.current = THREE.MathUtils.lerp(
      currentAzimuthDeltaRef.current,
      targetAzimuthDeltaRef.current,
      orbitT,
    );
    const isAzMoving =
      Math.abs(currentAzimuthDeltaRef.current - targetAzimuthDeltaRef.current) > 0.0005;
    if (!isAzMoving) {
      currentAzimuthDeltaRef.current = targetAzimuthDeltaRef.current;
    }

    currentPolarDeltaRef.current = THREE.MathUtils.lerp(
      currentPolarDeltaRef.current,
      targetPolarDeltaRef.current,
      orbitT,
    );
    const isPolMoving =
      Math.abs(currentPolarDeltaRef.current - targetPolarDeltaRef.current) > 0.0005;
    if (!isPolMoving) {
      currentPolarDeltaRef.current = targetPolarDeltaRef.current;
    }

    currentPanXRef.current = THREE.MathUtils.lerp(currentPanXRef.current, targetPanXRef.current, orbitT);
    currentPanZRef.current = THREE.MathUtils.lerp(currentPanZRef.current, targetPanZRef.current, orbitT);
    const isPanMoving =
      Math.abs(currentPanXRef.current - targetPanXRef.current) > 0.001 ||
      Math.abs(currentPanZRef.current - targetPanZRef.current) > 0.001;
    if (!isPanMoving) {
      currentPanXRef.current = targetPanXRef.current;
      currentPanZRef.current = targetPanZRef.current;
    }

    const isOrbitSettling =
      isZoomMoving || isAzMoving || isPolMoving || isPanMoving || isDraggingRef.current;

    basePolarRef.current = computeDesiredCamera(
      preset,
      size.width,
      size.height,
      isCameraLocked ? 0 : pointer.x,
      isCameraLocked ? 0 : pointer.y,
      currentZoomRef.current,
      currentAzimuthDeltaRef.current,
      currentPolarDeltaRef.current,
      cameraMode === 'lockin' ? 0 : currentPanXRef.current,
      cameraMode === 'lockin' ? 0 : currentPanZRef.current,
      desiredPositionRef.current,
      desiredTargetRef.current,
      offsetRef.current,
    );

    const posT = isOrbitSettling ? 1 - Math.exp(-dt * 16) : t;
    camera.position.lerp(desiredPositionRef.current, posT);
    currentLookAtRef.current.lerp(desiredTargetRef.current, posT);
    targetRef?.current.copy(currentLookAtRef.current);
    camera.lookAt(currentLookAtRef.current);

    if (
      isOrbitSettling ||
      camera.position.distanceToSquared(desiredPositionRef.current) > 0.0001
    ) {
      invalidate();
    }

    if (camera instanceof THREE.PerspectiveCamera) {
      const desiredFar = Math.max(120, floorSpan * 8);
      let needsProj = false;
      if (Math.abs(camera.fov - preset.fov) > 0.01) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, preset.fov, t);
        needsProj = true;
      }
      if (Math.abs(camera.far - desiredFar) > 1) {
        camera.far = desiredFar;
        needsProj = true;
      }
      if (needsProj) {
        camera.updateProjectionMatrix();
      }
    }
  });

  return null;
}
