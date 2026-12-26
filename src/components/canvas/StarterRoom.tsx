import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  computeWallSegmentsWithCutout,
  type WallOpening,
} from '../../lib/gridUtils.ts';

interface StarterRoomProps {
  openings?: readonly WallOpening[];
  onPrepare?: (scene: THREE.Group) => void;
}

/**
 * Default Starter Room (Loftin Minimal Study Room).
 * Clean empty 8x8 architectural shell (oak floor, plaster walls with dynamic window cutouts).
 * The Wooden Desk, Wooden Chair, Study Notebook, and Wooden Window are movable grid items.
 */
export function StarterRoom({ openings = [], onPrepare }: StarterRoomProps) {
  const rootRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (rootRef.current && onPrepare) {
      onPrepare(rootRef.current);
    }
  }, [onPrepare]);

  const leftSegments = useMemo(() => {
    const leftOpening = openings.find((o) => o.wallId === 'wall_left') ?? null;
    return computeWallSegmentsWithCutout(-2.16, 2.0, 0, 2.7, leftOpening);
  }, [openings]);

  const backSegments = useMemo(() => {
    const backOpening = openings.find((o) => o.wallId === 'wall_back') ?? null;
    return computeWallSegmentsWithCutout(-2.0, 2.0, 0, 2.7, backOpening);
  }, [openings]);

  return (
    <group ref={rootRef} name="starter-room-root">
      {/* Warm Light Oak 8x8 Floor Slab (4.0m x 4.0m) */}
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[4.0, 0.1, 4.0]} />
        <meshStandardMaterial color="#D4B28C" roughness={0.72} metalness={0.02} />
      </mesh>

      {/* Subtle Floor Plank Seams matching 0.5m grid */}
      {[-1.5, -1.0, -0.5, 0, 0.5, 1.0, 1.5].map((x) => (
        <mesh key={x} position={[x, 0.002, 0]} receiveShadow>
          <boxGeometry args={[0.012, 0.002, 3.96]} />
          <meshStandardMaterial color="#BA956E" roughness={0.85} />
        </mesh>
      ))}

      {/* Left Wall (-X) split dynamically around any movable window opening */}
      {leftSegments.map((seg, idx) => (
        <mesh
          key={`left-${idx}`}
          position={[-2.08, seg.yCenter, seg.uCenter]}
          receiveShadow
        >
          <boxGeometry args={[0.16, seg.height, seg.width]} />
          <meshStandardMaterial color="#F2EAE0" roughness={0.88} />
        </mesh>
      ))}

      {/* Back Wall (-Z) split dynamically around any movable window opening */}
      {backSegments.map((seg, idx) => (
        <mesh
          key={`back-${idx}`}
          position={[seg.uCenter, seg.yCenter, -2.08]}
          receiveShadow
        >
          <boxGeometry args={[seg.width, seg.height, 0.16]} />
          <meshStandardMaterial color="#EDE4D8" roughness={0.88} />
        </mesh>
      ))}

      {/* Clean Baseboards */}
      <mesh position={[-1.985, 0.055, 0]} receiveShadow>
        <boxGeometry args={[0.03, 0.11, 4.0]} />
        <meshStandardMaterial color="#DFD3C3" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.055, -1.985]} receiveShadow>
        <boxGeometry args={[4.0, 0.11, 0.03]} />
        <meshStandardMaterial color="#DFD3C3" roughness={0.8} />
      </mesh>
    </group>
  );
}
