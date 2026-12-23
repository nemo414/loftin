import { useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CharacterState } from '../../types/loftin.ts';

const CHAIR_POSITION: readonly [number, number, number] = [-0.86, 0, -0.06];
const STAND_POSITION: readonly [number, number, number] = [-0.12, 0, 0.18];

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
    <group
      ref={rootRef}
      name="character-avatar"
      position={[initialPos[0], initialPos[1], initialPos[2]]}
      rotation={[0, Math.PI / 2, 0]}
    >
      {/* Lower body: smooth rounded pants & cozy slippers */}
      {isSeated ? (
        <group name="legs-seated">
          <RoundedBox args={[0.26, 0.11, 0.2]} radius={0.045} smoothness={3} position={[0, 0.505, 0.03]} castShadow receiveShadow>
            <meshStandardMaterial color="#3B4252" roughness={0.85} metalness={0.05} />
          </RoundedBox>
          <mesh position={[-0.085, 0.495, -0.09]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.048, 0.15, 8, 12]} />
            <meshStandardMaterial color="#3B4252" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[0.085, 0.495, -0.09]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.048, 0.15, 8, 12]} />
            <meshStandardMaterial color="#3B4252" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[-0.085, 0.28, -0.18]} castShadow receiveShadow>
            <capsuleGeometry args={[0.044, 0.24, 8, 12]} />
            <meshStandardMaterial color="#3B4252" roughness={0.85} metalness={0.05} />
          </mesh>
          <RoundedBox args={[0.096, 0.064, 0.16]} radius={0.028} smoothness={3} position={[-0.085, 0.085, -0.22]} castShadow>
            <meshStandardMaterial color="#EDE4D8" roughness={0.85} metalness={0.05} />
          </RoundedBox>
          <mesh position={[0.085, 0.28, -0.18]} castShadow receiveShadow>
            <capsuleGeometry args={[0.044, 0.24, 8, 12]} />
            <meshStandardMaterial color="#3B4252" roughness={0.85} metalness={0.05} />
          </mesh>
          <RoundedBox args={[0.096, 0.064, 0.16]} radius={0.028} smoothness={3} position={[0.085, 0.085, -0.22]} castShadow>
            <meshStandardMaterial color="#EDE4D8" roughness={0.85} metalness={0.05} />
          </RoundedBox>
        </group>
      ) : (
        <group name="legs-standing">
          <RoundedBox args={[0.25, 0.14, 0.18]} radius={0.055} smoothness={3} position={[0, 0.68, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#3B4252" roughness={0.85} metalness={0.05} />
          </RoundedBox>
          <mesh position={[-0.08, 0.34, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.048, 0.45, 8, 12]} />
            <meshStandardMaterial color="#3B4252" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[0.08, 0.34, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.048, 0.45, 8, 12]} />
            <meshStandardMaterial color="#3B4252" roughness={0.85} metalness={0.05} />
          </mesh>
          <RoundedBox args={[0.1, 0.068, 0.16]} radius={0.03} smoothness={3} position={[-0.08, 0.036, -0.03]} castShadow>
            <meshStandardMaterial color="#EDE4D8" roughness={0.85} metalness={0.05} />
          </RoundedBox>
          <RoundedBox args={[0.1, 0.068, 0.16]} radius={0.03} smoothness={3} position={[0.08, 0.036, -0.03]} castShadow>
            <meshStandardMaterial color="#EDE4D8" roughness={0.85} metalness={0.05} />
          </RoundedBox>
        </group>
      )}

      {/* Upper Body — Smooth cozy sage oversized hoodie */}
      <group ref={torsoRef} position={[0, isSeated ? 0.56 : 0.78, 0.02]}>
        <RoundedBox args={[0.32, 0.37, 0.22]} radius={0.085} smoothness={4} position={[0, 0.18, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#7A9A7E" roughness={0.88} metalness={0.02} />
        </RoundedBox>
        {/* Cozy resting hood fold on back */}
        <RoundedBox
          args={[0.22, 0.13, 0.085]}
          radius={0.04}
          smoothness={3}
          position={[0, 0.31, 0.11]}
          rotation={[0.45, 0, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#6A8B6E" roughness={0.88} metalness={0.02} />
        </RoundedBox>
        {/* Soft collar */}
        <mesh position={[0, 0.365, 0.01]} castShadow>
          <torusGeometry args={[0.082, 0.028, 10, 20]} />
          <meshStandardMaterial color="#6A8B6E" roughness={0.88} metalness={0.02} />
        </mesh>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.19, 0.3, -0.01]}>
          <mesh position={[0, -0.145, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.046, 0.22, 8, 12]} />
            <meshStandardMaterial color="#7A9A7E" roughness={0.88} metalness={0.02} />
          </mesh>
          <mesh position={[0, -0.31, 0]} castShadow>
            <sphereGeometry args={[0.044, 14, 14]} />
            <meshStandardMaterial color="#EBC3A6" roughness={0.85} metalness={0.05} />
          </mesh>
        </group>

        {/* Right Arm + Pencil */}
        <group ref={rightArmRef} position={[0.19, 0.3, -0.01]}>
          <mesh position={[0, -0.145, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.046, 0.22, 8, 12]} />
            <meshStandardMaterial color="#7A9A7E" roughness={0.88} metalness={0.02} />
          </mesh>
          <mesh position={[0, -0.31, 0]} castShadow>
            <sphereGeometry args={[0.044, 14, 14]} />
            <meshStandardMaterial color="#EBC3A6" roughness={0.85} metalness={0.05} />
          </mesh>
          {state === 'Sit_Focus' && (
            <group position={[-0.015, -0.345, -0.035]} rotation={[0.85, 0.1, 0.35]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.006, 0.006, 0.14, 8]} />
                <meshStandardMaterial color="#D96B43" roughness={0.85} metalness={0.05} />
              </mesh>
              <mesh position={[0, -0.078, 0]}>
                <coneGeometry args={[0.006, 0.018, 8]} />
                <meshStandardMaterial color="#E5D0B1" roughness={0.85} metalness={0.05} />
              </mesh>
            </group>
          )}
        </group>

        {/* Head, Soft Bob Hair & Over-Ear Headphones */}
        <group ref={headRef} position={[0, 0.415, -0.01]}>
          <mesh position={[0, 0.015, 0]} castShadow>
            <cylinderGeometry args={[0.046, 0.052, 0.06, 12]} />
            <meshStandardMaterial color="#EBC3A6" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
            <sphereGeometry args={[0.136, 24, 22]} />
            <meshStandardMaterial color="#EBC3A6" roughness={0.85} metalness={0.05} />
          </mesh>
          {/* Smooth rounded hair crown & bob */}
          <mesh position={[0, 0.185, 0.022]} castShadow receiveShadow>
            <sphereGeometry args={[0.144, 22, 20]} />
            <meshStandardMaterial color="#2E2623" roughness={0.85} metalness={0.05} />
          </mesh>
          <RoundedBox args={[0.21, 0.115, 0.115]} radius={0.045} smoothness={3} position={[0, 0.105, 0.082]} castShadow>
            <meshStandardMaterial color="#2E2623" roughness={0.85} metalness={0.05} />
          </RoundedBox>
          <mesh position={[-0.105, 0.125, -0.018]} castShadow>
            <capsuleGeometry args={[0.032, 0.065, 6, 10]} />
            <meshStandardMaterial color="#2E2623" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[0.105, 0.125, -0.018]} castShadow>
            <capsuleGeometry args={[0.032, 0.065, 6, 10]} />
            <meshStandardMaterial color="#2E2623" roughness={0.85} metalness={0.05} />
          </mesh>
          {/* Cute hair tuft */}
          <mesh position={[0.02, 0.315, 0.03]} rotation={[0.3, 0, -0.45]}>
            <coneGeometry args={[0.022, 0.062, 10]} />
            <meshStandardMaterial color="#2E2623" roughness={0.85} metalness={0.05} />
          </mesh>

          {/* Subtle eyes & rosy cheeks */}
          <mesh position={[-0.042, 0.145, -0.128]}>
            <sphereGeometry args={[0.011, 10, 10]} />
            <meshStandardMaterial color="#2C2A29" roughness={0.5} metalness={0.05} />
          </mesh>
          <mesh position={[0.042, 0.145, -0.128]}>
            <sphereGeometry args={[0.011, 10, 10]} />
            <meshStandardMaterial color="#2C2A29" roughness={0.5} metalness={0.05} />
          </mesh>
          <mesh position={[-0.068, 0.122, -0.115]}>
            <sphereGeometry args={[0.016, 10, 10]} />
            <meshStandardMaterial color="#E89D8B" roughness={0.9} metalness={0.0} />
          </mesh>
          <mesh position={[0.068, 0.122, -0.115]}>
            <sphereGeometry args={[0.016, 10, 10]} />
            <meshStandardMaterial color="#E89D8B" roughness={0.9} metalness={0.0} />
          </mesh>

          {/* Cozy over-ear headphones */}
          <mesh position={[0, 0.185, 0.005]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <torusGeometry args={[0.152, 0.016, 10, 24, Math.PI]} />
            <meshStandardMaterial color="#333740" roughness={0.8} metalness={0.08} />
          </mesh>
          <mesh position={[-0.148, 0.155, 0.005]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.054, 0.054, 0.04, 18]} />
            <meshStandardMaterial color="#D96B43" roughness={0.82} metalness={0.06} />
          </mesh>
          <mesh position={[0.148, 0.155, 0.005]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.054, 0.054, 0.04, 18]} />
            <meshStandardMaterial color="#D96B43" roughness={0.82} metalness={0.06} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
