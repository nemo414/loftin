import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface StarterRoomProps {
  onPrepare?: (scene: THREE.Group) => void;
}

/**
 * Default Starter Room (Loftin Minimal Study Room).
 * Contains only the essentials: 8x8 floor, sunlit window, wooden study desk
 * (aligned to gridX 2..4, gridZ 0..1 -> 1.50m x 0.75m), and wooden chair.
 * The starter Study Notebook lives as a movable item on the 6x3 desk sub-grid.
 */
export function StarterRoom({ onPrepare }: StarterRoomProps) {
  const rootRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (rootRef.current && onPrepare) {
      onPrepare(rootRef.current);
    }
  }, [onPrepare]);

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

      {/* Left Wall (-X) */}
      <mesh position={[-2.08, 1.35, -0.08]} receiveShadow>
        <boxGeometry args={[0.16, 2.7, 4.16]} />
        <meshStandardMaterial color="#F2EAE0" roughness={0.88} />
      </mesh>

      {/* Back Wall (-Z) with 4-Segment Window Cutout (x: -1.00..0.50, y: 0.92..2.18) */}
      <mesh position={[-1.5, 1.35, -2.08]} receiveShadow>
        <boxGeometry args={[1.0, 2.7, 0.16]} />
        <meshStandardMaterial color="#EDE4D8" roughness={0.88} />
      </mesh>
      <mesh position={[1.25, 1.35, -2.08]} receiveShadow>
        <boxGeometry args={[1.5, 2.7, 0.16]} />
        <meshStandardMaterial color="#EDE4D8" roughness={0.88} />
      </mesh>
      <mesh position={[-0.25, 0.46, -2.08]} receiveShadow>
        <boxGeometry args={[1.5, 0.92, 0.16]} />
        <meshStandardMaterial color="#EDE4D8" roughness={0.88} />
      </mesh>
      <mesh position={[-0.25, 2.44, -2.08]} receiveShadow>
        <boxGeometry args={[1.5, 0.52, 0.16]} />
        <meshStandardMaterial color="#EDE4D8" roughness={0.88} />
      </mesh>

      {/* Clean Baseboards */}
      <mesh position={[-1.985, 0.055, 0]} receiveShadow>
        <boxGeometry args={[0.03, 0.11, 4.0]} />
        <meshStandardMaterial color="#DFD3C3" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.055, -1.985]} receiveShadow>
        <boxGeometry args={[4.0, 0.11, 0.03]} />
        <meshStandardMaterial color="#DFD3C3" roughness={0.8} />
      </mesh>

      {/* Clean Minimal Window Frame & Live Sky Pane */}
      <group position={[-0.25, 1.55, -2.0]}>
        <mesh position={[0, 0.63, 0]} castShadow>
          <boxGeometry args={[1.56, 0.06, 0.14]} />
          <meshStandardMaterial color="#C8A986" roughness={0.65} />
        </mesh>
        <mesh position={[0, -0.63, 0.03]} castShadow receiveShadow>
          <boxGeometry args={[1.62, 0.06, 0.2]} />
          <meshStandardMaterial color="#C8A986" roughness={0.65} />
        </mesh>
        <mesh position={[-0.75, 0, 0]} castShadow>
          <boxGeometry args={[0.06, 1.24, 0.14]} />
          <meshStandardMaterial color="#C8A986" roughness={0.65} />
        </mesh>
        <mesh position={[0.75, 0, 0]} castShadow>
          <boxGeometry args={[0.06, 1.24, 0.14]} />
          <meshStandardMaterial color="#C8A986" roughness={0.65} />
        </mesh>
        {/* Center Mullion */}
        <mesh position={[0, 0, 0]} castShadow>
          <boxGeometry args={[0.04, 1.22, 0.08]} />
          <meshStandardMaterial color="#D4B796" roughness={0.65} />
        </mesh>
        {/* Translucent Window Glass synced to time of day */}
        <mesh name="Win_GlowPane" position={[0, 0, -0.02]}>
          <planeGeometry args={[1.44, 1.2]} />
          <meshStandardMaterial
            color="#FFEED4"
            transparent
            opacity={0.14}
            roughness={0.12}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Minimal Wooden Study Desk (1.50m x 0.75m, top surface exact y = 0.7425) */}
      <group name="starter-wooden-desk" position={[-0.25, 0, -1.6]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.5, 0.045, 0.75]} />
          <meshStandardMaterial color="#C69D72" roughness={0.62} />
        </mesh>
        {(
          [
            [-0.68, -0.31],
            [0.68, -0.31],
            [-0.68, 0.31],
            [0.68, 0.31],
          ] as const
        ).map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 0.35, lz]} castShadow receiveShadow>
            <boxGeometry args={[0.05, 0.7, 0.05]} />
            <meshStandardMaterial color="#B0875E" roughness={0.68} />
          </mesh>
        ))}
      </group>

      {/* Default Starter Wooden Chair (auto-hidden when Ergonomic Chair is equipped) */}
      <group name="Chair_Starter" position={[-0.25, 0, -0.9]}>
        <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.045, 0.4]} />
          <meshStandardMaterial color="#C69D72" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.72, 0.18]} castShadow receiveShadow>
          <boxGeometry args={[0.4, 0.32, 0.04]} />
          <meshStandardMaterial color="#C69D72" roughness={0.68} />
        </mesh>
        {(
          [
            [-0.17, -0.16],
            [0.17, -0.16],
            [-0.17, 0.16],
            [0.17, 0.16],
          ] as const
        ).map(([cx, cz], i) => (
          <mesh key={i} position={[cx, 0.22, cz]} castShadow>
            <boxGeometry args={[0.04, 0.44, 0.04]} />
            <meshStandardMaterial color="#B0875E" roughness={0.72} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
