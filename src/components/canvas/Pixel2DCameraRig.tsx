import { useLayoutEffect, useRef, type MutableRefObject } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { computePixel2DCameraTransform } from '../../lib/pixelRender.ts';

interface Pixel2DCameraRigProps {
  roomCenterX: number;
  roomCenterZ: number;
  gridSize: number;
  targetRef?: MutableRefObject<THREE.Vector3>;
}

/**
 * Locked 2D isometric orthographic camera (exact 2:1 pixel slopes, zero drag/pan/zoom listeners).
 * Automatically restores the previous PerspectiveCamera when unmounted.
 */
export function Pixel2DCameraRig({
  roomCenterX,
  roomCenterZ,
  gridSize,
  targetRef,
}: Pixel2DCameraRigProps) {
  const size = useThree((s) => s.size);
  const set = useThree((s) => s.set);
  const get = useThree((s) => s.get);
  const invalidate = useThree((s) => s.invalidate);
  const camRef = useRef<THREE.OrthographicCamera | null>(null);

  useLayoutEffect(() => {
    const cam = camRef.current;
    if (!cam) return;
    const prevCamera = get().camera;
    set({ camera: cam });
    invalidate();
    return () => {
      set({ camera: prevCamera });
      invalidate();
    };
  }, [get, invalidate, set]);

  useLayoutEffect(() => {
    const cam = camRef.current;
    if (!cam) return;
    const transform = computePixel2DCameraTransform(
      roomCenterX,
      roomCenterZ,
      gridSize,
      size.width,
      size.height,
    );
    cam.left = -size.width / 2;
    cam.right = size.width / 2;
    cam.top = size.height / 2;
    cam.bottom = -size.height / 2;
    cam.near = transform.near;
    cam.far = transform.far;
    cam.zoom = transform.zoom;
    cam.position.set(
      transform.position[0],
      transform.position[1],
      transform.position[2],
    );
    cam.lookAt(transform.target[0], transform.target[1], transform.target[2]);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    targetRef?.current.set(
      transform.target[0],
      transform.target[1],
      transform.target[2],
    );
    invalidate();
  }, [gridSize, invalidate, roomCenterX, roomCenterZ, size.height, size.width, targetRef]);

  return (
    <orthographicCamera
      ref={camRef}
      left={-size.width / 2}
      right={size.width / 2}
      top={size.height / 2}
      bottom={-size.height / 2}
      near={0.1}
      far={120}
    />
  );
}
