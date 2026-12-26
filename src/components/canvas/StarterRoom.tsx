import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface StarterRoomProps {
  onPrepare?: (scene: THREE.Group) => void;
}

/**
 * Default Starter Room (Loftin Minimal Study Room).
 * Clean, calm, uncluttered room designed as the production starting point
 * before unlocking themed studios or decorating via the Shop.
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
      {/* Warm Light Oak Floor Slab */}
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[4.0, 0.1, 4.0]} />
        <meshStandardMaterial color="#D4B28C" roughness={0.72} metalness={0.02} />
      </mesh>

      {/* Subtle Floor Plank Seams */}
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

      {/* Back Wall (-Z) with 4-Segment Window Cutout (x: -0.95..0.55, y: 0.92..2.18) */}
      <mesh position={[-1.475, 1.35, -2.08]} receiveShadow>
        <boxGeometry args={[1.05, 2.7, 0.16]} />
        <meshStandardMaterial color="#EDE4D8" roughness={0.88} />
      </mesh>
      <mesh position={[1.275, 1.35, -2.08]} receiveShadow>
        <boxGeometry args={[1.45, 2.7, 0.16]} />
        <meshStandardMaterial color="#EDE4D8" roughness={0.88} />
      </mesh>
      <mesh position={[-0.2, 0.46, -2.08]} receiveShadow>
        <boxGeometry args={[1.5, 0.92, 0.16]} />
        <meshStandardMaterial color="#EDE4D8" roughness={0.88} />
      </mesh>
      <mesh position={[-0.2, 2.44, -2.08]} receiveShadow>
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
      <group position={[-0.2, 1.55, -2.0]}>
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

      {/* Minimal Woven Under-Desk Rug */}
      <mesh position={[-0.2, 0.008, -0.65]} receiveShadow>
        <boxGeometry args={[1.5, 0.016, 1.15]} />
        <meshStandardMaterial color="#E6DDD0" roughness={0.95} />
      </mesh>

      {/* Starter Wooden Study Desk */}
      <group position={[-0.2, 0, -1.42]}>
        {/* Tabletop */}
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.38, 0.045, 0.68]} />
          <meshStandardMaterial color="#C69D72" roughness={0.62} />
        </mesh>
        {/* 4 Tapered Minimalist Legs */}
        {(
          [
            [-0.62, -0.28],
            [0.62, -0.28],
            [-0.62, 0.28],
            [0.62, 0.28],
          ] as const
        ).map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 0.35, lz]} castShadow receiveShadow>
            <boxGeometry args={[0.05, 0.7, 0.05]} />
            <meshStandardMaterial color="#B0875E" roughness={0.68} />
          </mesh>
        ))}

        {/* Open Starter Laptop with Live Loftin OS Screen */}
        <group position={[0.02, 0.745, -0.08]}>
          {/* Laptop Base */}
          <mesh position={[0, 0.008, 0.04]} castShadow receiveShadow>
            <boxGeometry args={[0.36, 0.016, 0.24]} />
            <meshStandardMaterial color="#D5D7DC" roughness={0.35} metalness={0.45} />
          </mesh>
          {/* Keyboard Plate */}
          <mesh position={[0, 0.017, 0.02]}>
            <boxGeometry args={[0.31, 0.004, 0.12]} />
            <meshStandardMaterial color="#2C2F36" roughness={0.75} />
          </mesh>
          {/* Tilted Lid */}
          <group position={[0, 0.12, -0.095]} rotation={[-0.16, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.36, 0.23, 0.012]} />
              <meshStandardMaterial color="#D5D7DC" roughness={0.35} metalness={0.45} />
            </mesh>
            <mesh name="Monitor_Screen" position={[0, 0, 0.008]}>
              <planeGeometry args={[0.33, 0.2]} />
              <meshStandardMaterial
                color="#FFFFFF"
                emissive="#FFFFFF"
                emissiveIntensity={0.85}
                roughness={0.22}
              />
            </mesh>
          </group>
        </group>

        {/* Minimal Notebook & Pen */}
        <group position={[0.42, 0.748, 0.08]} rotation={[0, -0.18, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.18, 0.018, 0.23]} />
            <meshStandardMaterial color="#FAF6F0" roughness={0.9} />
          </mesh>
          <mesh position={[-0.085, 0.002, 0]}>
            <boxGeometry args={[0.015, 0.02, 0.232]} />
            <meshStandardMaterial color="#D97A54" roughness={0.75} />
          </mesh>
        </group>

        {/* Real-Time Digital Desk Clock */}
        <group position={[-0.32, 0.745, -0.18]} rotation={[0, 0.22, 0]}>
          <mesh position={[0, 0.036, 0]} castShadow>
            <boxGeometry args={[0.15, 0.072, 0.045]} />
            <meshStandardMaterial color="#2B2927" roughness={0.55} />
          </mesh>
          <mesh name="Desk_MiniClockFace" position={[0, 0.036, 0.024]}>
            <planeGeometry args={[0.132, 0.054]} />
            <meshStandardMaterial
              color="#FFFFFF"
              emissive="#FFFFFF"
              emissiveIntensity={0.9}
              roughness={0.2}
            />
          </mesh>
        </group>

        {/* Simple Starter Warm Desk Lamp */}
        <group position={[-0.54, 0.745, -0.18]}>
          <mesh position={[0, 0.015, 0]} castShadow>
            <cylinderGeometry args={[0.065, 0.075, 0.03, 16]} />
            <meshStandardMaterial color="#ECE6DC" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.16, -0.02]} rotation={[0.14, 0, 0]} castShadow>
            <cylinderGeometry args={[0.01, 0.012, 0.28, 10]} />
            <meshStandardMaterial color="#C8B9A6" roughness={0.4} metalness={0.35} />
          </mesh>
          <mesh position={[0.04, 0.3, 0.03]} rotation={[0.35, 0, -0.25]} castShadow>
            <coneGeometry args={[0.085, 0.12, 16, 1, true]} />
            <meshStandardMaterial color="#E5DCCF" roughness={0.5} side={THREE.DoubleSide} />
          </mesh>
          <mesh name="DeskLamp_Glow" position={[0.04, 0.27, 0.03]}>
            <sphereGeometry args={[0.036, 12, 12]} />
            <meshStandardMaterial
              color="#FFE2AD"
              emissive="#FFC470"
              emissiveIntensity={1.35}
              roughness={0.2}
            />
          </mesh>
        </group>
      </group>

      {/* Default Starter Wooden Chair (auto-hidden when Ergonomic Chair is equipped) */}
      <group name="Chair_Starter" position={[-0.2, 0, -0.78]}>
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
