import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { CameraMode } from '../../types/loftin.ts';

interface CameraPreset {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
  maxNarrowScale: number;
}

const CAMERA_PRESETS: Record<CameraMode, CameraPreset> = {
  isometric: {
    position: [5.8, 5.2, 5.8],
    target: [0.0, 0.55, 0.0],
    fov: 32,
    maxNarrowScale: 1.65,
  },
  topdown: {
    position: [0.0, 8.6, 0.85],
    target: [0.0, 0.0, 0.0],
    fov: 35,
    maxNarrowScale: 1.65,
  },
  lockin: {
    position: [0.85, 1.55, 0.15],
    target: [-0.1, 1.08, -1.85],
    fov: 42,
    maxNarrowScale: 1.35,
  },
};

function computeDesiredCamera(
  preset: CameraPreset,
  width: number,
  height: number,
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
}

interface CameraRigProps {
  cameraMode: CameraMode;
}

export function CameraRig({ cameraMode }: CameraRigProps) {
  const { camera, size } = useThree();
  const initializedRef = useRef(false);

  const desiredPositionRef = useRef(new THREE.Vector3());
  const desiredTargetRef = useRef(new THREE.Vector3());
  const offsetRef = useRef(new THREE.Vector3());
  const currentLookAtRef = useRef(new THREE.Vector3());

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const preset = CAMERA_PRESETS[cameraMode];
    computeDesiredCamera(
      preset,
      size.width,
      size.height,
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
  }, [camera, cameraMode, size.height, size.width]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = 1 - Math.exp(-dt * 5.5);
    const preset = CAMERA_PRESETS[cameraMode];

    computeDesiredCamera(
      preset,
      size.width,
      size.height,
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
