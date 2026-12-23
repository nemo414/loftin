import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CharacterState } from '../../types/loftin.ts';

const CHAIR_POSITION: readonly [number, number, number] = [-0.25, 0, -1.25];
const STAND_POSITION: readonly [number, number, number] = [-0.25, 0, -0.75];

interface CharacterProps {
  state?: CharacterState;
  position?: [number, number, number];
}

export function Character({
  state = 'Idle_Stand',
  position,
}: CharacterProps) {
  const rootRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const targetPosRef = useRef(new THREE.Vector3());

  const isSeated = state === 'Sit_Focus' || state === 'Sit_Break';
  const initialPos = position ?? (isSeated ? CHAIR_POSITION : STAND_POSITION);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = clock.elapsedTime;
    const breath = Math.sin(t * 1.5) * 0.008;

    if (torsoRef.current) {
      torsoRef.current.position.y = (isSeated ? 0.56 : 0.78) + breath;
      if (state === 'Sit_Focus') {
        torsoRef.current.rotation.x = -0.14 + Math.sin(t * 1.1) * 0.012;
      } else if (state === 'Sit_Break') {
        torsoRef.current.rotation.x = 0.05;
      } else if (state === 'Celebrate') {
        torsoRef.current.rotation.x = Math.sin(t * 5) * 0.04;
      } else {
        torsoRef.current.rotation.x = 0;
      }
    }

    if (headRef.current) {
      if (state === 'Sit_Focus') {
        headRef.current.rotation.x = -0.22 + Math.sin(t * 0.9) * 0.025;
        headRef.current.rotation.y = Math.sin(t * 0.45) * 0.06;
      } else if (state === 'Sit_Break' || state === 'Idle_Stand') {
        headRef.current.rotation.x = 0.05 + Math.sin(t * 0.6) * 0.03;
        headRef.current.rotation.y = Math.sin(t * 0.35) * 0.18;
      } else if (state === 'Celebrate') {
        headRef.current.rotation.x = -0.05;
        headRef.current.rotation.y = Math.sin(t * 4) * 0.12;
      } else {
        headRef.current.rotation.x = 0;
        headRef.current.rotation.y = 0;
      }
    }

    if (rightArmRef.current) {
      if (state === 'Sit_Focus') {
        // Gentle writing micro-motion over the open desk notebook
        rightArmRef.current.rotation.x = -0.92 + Math.sin(t * 5.2) * 0.035;
        rightArmRef.current.rotation.z = -0.18 + Math.cos(t * 3.8) * 0.04;
      } else if (state === 'Celebrate') {
        rightArmRef.current.rotation.x = -2.6 + Math.sin(t * 6) * 0.18;
        rightArmRef.current.rotation.z = -0.25;
      } else if (state === 'Walk') {
        rightArmRef.current.rotation.x = Math.sin(t * 5) * 0.45;
        rightArmRef.current.rotation.z = -0.08;
      } else {
        rightArmRef.current.rotation.x = isSeated ? -0.58 : -0.08;
        rightArmRef.current.rotation.z = -0.1;
      }
    }

    if (leftArmRef.current) {
      if (state === 'Sit_Focus') {
        leftArmRef.current.rotation.x = -0.88;
        leftArmRef.current.rotation.z = 0.2;
      } else if (state === 'Celebrate') {
        leftArmRef.current.rotation.x = -2.6 + Math.sin(t * 6 + Math.PI) * 0.18;
        leftArmRef.current.rotation.z = 0.25;
      } else if (state === 'Walk') {
        leftArmRef.current.rotation.x = -Math.sin(t * 5) * 0.45;
        leftArmRef.current.rotation.z = 0.08;
      } else {
        leftArmRef.current.rotation.x = isSeated ? -0.56 : -0.08;
        leftArmRef.current.rotation.z = 0.1;
      }
    }

    if (rootRef.current) {
      const target = position ?? (isSeated || state === 'Walk' ? CHAIR_POSITION : STAND_POSITION);
      const bounce =
        state === 'Celebrate'
          ? Math.abs(Math.sin(t * 5.5)) * 0.08
          : state === 'Walk'
            ? Math.abs(Math.sin(t * 7.5)) * 0.025
            : 0;
      targetPosRef.current.set(target[0], target[1] + bounce, target[2]);
      const moveAlpha = 1 - Math.exp(-dt * (state === 'Walk' ? 6.5 : 10));
      rootRef.current.position.lerp(targetPosRef.current, moveAlpha);
    }
  });

  return (
    <group ref={rootRef} name="character-avatar" position={[initialPos[0], initialPos[1], initialPos[2]]}>
      {/* Lower body: seated on chair (y = 0.44) or standing on floor (y = 0) */}
      {isSeated ? (
        <group name="legs-seated">
          {/* Hips / pelvis */}
          <mesh position={[0, 0.505, 0.03]} castShadow receiveShadow>
            <boxGeometry args={[0.26, 0.11, 0.2]} />
            <meshStandardMaterial color="#3B4252" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Left thigh extending toward desk (-Z) */}
          <mesh position={[-0.085, 0.495, -0.09]} castShadow receiveShadow>
            <boxGeometry args={[0.105, 0.095, 0.24]} />
            <meshStandardMaterial color="#3B4252" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Right thigh extending toward desk (-Z) */}
          <mesh position={[0.085, 0.495, -0.09]} castShadow receiveShadow>
            <boxGeometry args={[0.105, 0.095, 0.24]} />
            <meshStandardMaterial color="#3B4252" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Left shin & slipper */}
          <mesh position={[-0.085, 0.28, -0.18]} castShadow receiveShadow>
            <boxGeometry args={[0.092, 0.34, 0.095]} />
            <meshStandardMaterial color="#3B4252" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[-0.085, 0.085, -0.22]} castShadow receiveShadow>
            <boxGeometry args={[0.098, 0.065, 0.16]} />
            <meshStandardMaterial color="#E5DDD2" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Right shin & slipper */}
          <mesh position={[0.085, 0.28, -0.18]} castShadow receiveShadow>
            <boxGeometry args={[0.092, 0.34, 0.095]} />
            <meshStandardMaterial color="#3B4252" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[0.085, 0.085, -0.22]} castShadow receiveShadow>
            <boxGeometry args={[0.098, 0.065, 0.16]} />
            <meshStandardMaterial color="#E5DDD2" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
        </group>
      ) : (
        <group name="legs-standing">
          <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.25, 0.14, 0.18]} />
            <meshStandardMaterial color="#3B4252" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[-0.08, 0.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.1, 0.56, 0.11]} />
            <meshStandardMaterial color="#3B4252" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[0.08, 0.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.1, 0.56, 0.11]} />
            <meshStandardMaterial color="#3B4252" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[-0.08, 0.035, -0.03]} castShadow receiveShadow>
            <boxGeometry args={[0.1, 0.07, 0.16]} />
            <meshStandardMaterial color="#E5DDD2" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[0.08, 0.035, -0.03]} castShadow receiveShadow>
            <boxGeometry args={[0.1, 0.07, 0.16]} />
            <meshStandardMaterial color="#E5DDD2" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
        </group>
      )}

      {/* Upper Body — Sage green cozy oversized hoodie */}
      <group ref={torsoRef} position={[0, isSeated ? 0.56 : 0.78, 0.02]}>
        {/* Hoodie body */}
        <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.31, 0.36, 0.21]} />
          <meshStandardMaterial color="#7A9A7E" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        {/* Soft rounded shoulders */}
        <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.34, 0.07, 0.19]} />
          <meshStandardMaterial color="#7A9A7E" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        {/* Hoodie collar & resting hood fold on the back (+Z, clearly visible in Lock In view) */}
        <mesh position={[0, 0.375, 0.02]} castShadow receiveShadow>
          <cylinderGeometry args={[0.09, 0.11, 0.07, 16]} />
          <meshStandardMaterial color="#6D8C71" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        <mesh position={[0, 0.305, 0.115]} rotation={[0.45, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.21, 0.13, 0.07]} />
          <meshStandardMaterial color="#6D8C71" roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.19, 0.31, -0.01]}>
          <mesh position={[0, -0.15, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.09, 0.31, 0.095]} />
            <meshStandardMaterial color="#7A9A7E" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[0, -0.32, 0]} castShadow receiveShadow>
            <sphereGeometry args={[0.044, 14, 14]} />
            <meshStandardMaterial color="#EBC3A6" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
        </group>

        {/* Right Arm + Pencil */}
        <group ref={rightArmRef} position={[0.19, 0.31, -0.01]}>
          <mesh position={[0, -0.15, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.09, 0.31, 0.095]} />
            <meshStandardMaterial color="#7A9A7E" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[0, -0.32, 0]} castShadow receiveShadow>
            <sphereGeometry args={[0.044, 14, 14]} />
            <meshStandardMaterial color="#EBC3A6" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {state === 'Sit_Focus' && (
            <group position={[-0.015, -0.355, -0.035]} rotation={[0.85, 0.1, 0.35]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.006, 0.006, 0.14, 8]} />
                <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} flatShading={false} />
              </mesh>
              <mesh position={[0, -0.078, 0]}>
                <coneGeometry args={[0.006, 0.018, 8]} />
                <meshStandardMaterial color="#E5D0B1" roughness={0.85} metalness={0.05} flatShading={false} />
              </mesh>
            </group>
          )}
        </group>

        {/* Head, Hair & Cozy Over-Ear Headphones */}
        <group ref={headRef} position={[0, 0.415, -0.01]}>
          {/* Neck */}
          <mesh position={[0, 0.015, 0]} castShadow>
            <cylinderGeometry args={[0.048, 0.054, 0.06, 12]} />
            <meshStandardMaterial color="#EBC3A6" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Head */}
          <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
            <sphereGeometry args={[0.135, 22, 20]} />
            <meshStandardMaterial color="#EBC3A6" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Hair crown */}
          <mesh position={[0, 0.185, 0.022]} castShadow receiveShadow>
            <sphereGeometry args={[0.142, 20, 18]} />
            <meshStandardMaterial color="#2E2623" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Back hair fringe (visible from Lock In camera) */}
          <mesh position={[0, 0.105, 0.085]} castShadow receiveShadow>
            <boxGeometry args={[0.21, 0.11, 0.11]} />
            <meshStandardMaterial color="#2E2623" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Side hair locks */}
          <mesh position={[-0.105, 0.125, -0.02]} castShadow>
            <boxGeometry args={[0.055, 0.11, 0.1]} />
            <meshStandardMaterial color="#2E2623" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[0.105, 0.125, -0.02]} castShadow>
            <boxGeometry args={[0.055, 0.11, 0.1]} />
            <meshStandardMaterial color="#2E2623" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Cute tiny ahoge hair tuft */}
          <mesh position={[0.02, 0.315, 0.03]} rotation={[0.3, 0, -0.45]}>
            <coneGeometry args={[0.024, 0.065, 10]} />
            <meshStandardMaterial color="#2E2623" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>

          {/* Subtle face eyes on -Z side (visible in isometric / side glances) */}
          <mesh position={[-0.042, 0.145, -0.125]}>
            <sphereGeometry args={[0.011, 10, 10]} />
            <meshStandardMaterial color="#2C2A29" roughness={0.6} metalness={0.05} />
          </mesh>
          <mesh position={[0.042, 0.145, -0.125]}>
            <sphereGeometry args={[0.011, 10, 10]} />
            <meshStandardMaterial color="#2C2A29" roughness={0.6} metalness={0.05} />
          </mesh>

          {/* Over-ear headphones */}
          <mesh position={[0, 0.185, 0.005]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <torusGeometry args={[0.15, 0.016, 10, 24, Math.PI]} />
            <meshStandardMaterial color="#333740" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Left earcup */}
          <mesh position={[-0.148, 0.155, 0.005]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.052, 0.052, 0.038, 16]} />
            <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Right earcup */}
          <mesh position={[0.148, 0.155, 0.005]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.052, 0.052, 0.038, 16]} />
            <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
