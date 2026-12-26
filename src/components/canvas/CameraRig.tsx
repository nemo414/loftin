import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ROOM_THEMES } from '../../data/rooms.ts';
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

function computeDesiredCamera(
  preset: CameraPreset,
  width: number,
  height: number,
  pointerX: number,
  pointerY: number,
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
  const { camera, size, pointer } = useThree();
  const activeRoomId = useUserStore((s) => s.activeRoomId) ?? 'starter_room';
  const placedItemsByRoom = useRoomStore((s) => s.placedItemsByRoom);
  const placedItems = placedItemsByRoom[activeRoomId] ?? [];
  const initializedRef = useRef(false);

  const desiredPositionRef = useRef(new THREE.Vector3());
  const desiredTargetRef = useRef(new THREE.Vector3());
  const offsetRef = useRef(new THREE.Vector3());
  const currentLookAtRef = useRef(new THREE.Vector3());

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
    const preset = getActivePreset(cameraMode, activeRoomId, placedItems);

    computeDesiredCamera(
      preset,
      size.width,
      size.height,
      pointer.x,
      pointer.y,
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
