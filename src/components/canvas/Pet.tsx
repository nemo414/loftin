import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';

export type PetMood = 'sleep' | 'awake' | 'celebrate';

interface PetProps {
  petId: string | null;
  mood: PetMood;
}

export function Pet({ petId, mood }: PetProps) {
  const bodyGroupRef = useRef<THREE.Group>(null);
  const headGroupRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;

    if (bodyGroupRef.current) {
      if (mood === 'celebrate') {
        bodyGroupRef.current.position.y = 0.055 + Math.abs(Math.sin(t * 6.5)) * 0.12;
        bodyGroupRef.current.scale.set(1, 1, 1);
      } else if (mood === 'sleep') {
        const breath = 1 + Math.sin(t * 1.6) * 0.04;
        bodyGroupRef.current.position.y = 0.045;
        bodyGroupRef.current.scale.set(1.06, 0.78 * breath, 1.06);
      } else {
        bodyGroupRef.current.position.y = 0.055 + Math.sin(t * 2) * 0.005;
        bodyGroupRef.current.scale.set(1, 1, 1);
      }
    }

    if (headGroupRef.current) {
      if (mood === 'sleep') {
        headGroupRef.current.position.y = 0.14;
        headGroupRef.current.rotation.x = 0.25;
        headGroupRef.current.rotation.y = 0.2;
      } else if (mood === 'celebrate') {
        headGroupRef.current.position.y = 0.22;
        headGroupRef.current.rotation.x = -0.15;
        headGroupRef.current.rotation.y = Math.sin(t * 5) * 0.25;
      } else {
        headGroupRef.current.position.y = 0.22;
        headGroupRef.current.rotation.x = 0;
        headGroupRef.current.rotation.y = Math.sin(t * 0.8) * 0.22;
      }
    }

    if (tailRef.current) {
      const wagSpeed = mood === 'celebrate' ? 11 : mood === 'awake' ? 4.5 : 0.8;
      const wagAmp = mood === 'celebrate' ? 0.45 : mood === 'awake' ? 0.25 : 0.05;
      tailRef.current.rotation.z = Math.sin(t * wagSpeed) * wagAmp;
    }
  });

  if (!petId) return null;

  const isCat = petId === 'pet_cat';
  const furPrimary = isCat ? '#E5B583' : '#C9824B';
  const furAccent = isCat ? '#F6EDE0' : '#F3E8D8';
  const earInner = '#E8A5A0';

  // Rests on a cozy cushion tucked safely at (-1.42, 0, -1.25) away from desk, chair & No-Block Zone.
  return (
    <group name="room-pet" position={[-1.42, 0, -1.25]} rotation={[0, 0.55, 0]}>
      {/* Cozy round pet bed cushion */}
      <mesh position={[0, 0.025, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.26, 0.05, 20]} />
        <meshStandardMaterial color="#7A9A7E" roughness={0.9} metalness={0.02} flatShading={false} />
      </mesh>
      <mesh position={[0, 0.045, 0]} receiveShadow>
        <cylinderGeometry args={[0.19, 0.2, 0.02, 20]} />
        <meshStandardMaterial color="#EAE1D3" roughness={0.92} metalness={0.02} flatShading={false} />
      </mesh>

      {/* Animated Pet Body */}
      <group ref={bodyGroupRef} position={[0, 0.055, 0]}>
        {/* Torso */}
        <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
          <sphereGeometry args={[0.13, 18, 16]} />
          <meshStandardMaterial color={furPrimary} roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        {/* Cream chest patch */}
        <mesh position={[0, 0.08, 0.085]}>
          <sphereGeometry args={[0.075, 14, 14]} />
          <meshStandardMaterial color={furAccent} roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>

        {/* Little paws */}
        <mesh position={[-0.06, 0.025, 0.1]} castShadow>
          <sphereGeometry args={[0.032, 10, 10]} />
          <meshStandardMaterial color={furAccent} roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>
        <mesh position={[0.06, 0.025, 0.1]} castShadow>
          <sphereGeometry args={[0.032, 10, 10]} />
          <meshStandardMaterial color={furAccent} roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>

        {/* Tail */}
        <mesh
          ref={tailRef}
          position={[0, 0.11, -0.13]}
          rotation={[isCat ? 0.5 : 0.9, 0, 0]}
          castShadow
        >
          <capsuleGeometry args={[0.024, isCat ? 0.14 : 0.09, 6, 10]} />
          <meshStandardMaterial color={furPrimary} roughness={0.85} metalness={0.05} flatShading={false} />
        </mesh>

        {/* Head */}
        <group ref={headGroupRef} position={[0, 0.22, 0.06]}>
          <mesh castShadow receiveShadow>
            <sphereGeometry args={[0.1, 18, 16]} />
            <meshStandardMaterial color={furPrimary} roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Snout */}
          <mesh position={[0, -0.02, 0.082]}>
            <sphereGeometry args={[isCat ? 0.035 : 0.048, 12, 12]} />
            <meshStandardMaterial color={furAccent} roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          {/* Nose */}
          <mesh position={[0, -0.006, isCat ? 0.112 : 0.126]}>
            <sphereGeometry args={[0.013, 8, 8]} />
            <meshStandardMaterial color="#2C2A29" roughness={0.6} metalness={0.05} />
          </mesh>
          {/* Eyes (closed lines when sleeping, cute dots when awake) */}
          {mood === 'sleep' ? (
            <>
              <mesh position={[-0.038, 0.015, 0.092]}>
                <boxGeometry args={[0.026, 0.005, 0.008]} />
                <meshStandardMaterial color="#2C2A29" roughness={0.7} metalness={0.05} />
              </mesh>
              <mesh position={[0.038, 0.015, 0.092]}>
                <boxGeometry args={[0.026, 0.005, 0.008]} />
                <meshStandardMaterial color="#2C2A29" roughness={0.7} metalness={0.05} />
              </mesh>
            </>
          ) : (
            <>
              <mesh position={[-0.038, 0.02, 0.09]}>
                <sphereGeometry args={[0.012, 10, 10]} />
                <meshStandardMaterial color="#2C2A29" roughness={0.5} metalness={0.05} />
              </mesh>
              <mesh position={[0.038, 0.02, 0.09]}>
                <sphereGeometry args={[0.012, 10, 10]} />
                <meshStandardMaterial color="#2C2A29" roughness={0.5} metalness={0.05} />
              </mesh>
            </>
          )}

          {/* Pointed ears */}
          <mesh position={[-0.062, 0.09, 0]} rotation={[0, 0, 0.28]} castShadow>
            <coneGeometry args={[0.034, 0.075, 4]} />
            <meshStandardMaterial color={furPrimary} roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[0.062, 0.09, 0]} rotation={[0, 0, -0.28]} castShadow>
            <coneGeometry args={[0.034, 0.075, 4]} />
            <meshStandardMaterial color={furPrimary} roughness={0.85} metalness={0.05} flatShading={false} />
          </mesh>
          <mesh position={[-0.06, 0.085, 0.014]} rotation={[0, 0, 0.28]}>
            <coneGeometry args={[0.018, 0.045, 4]} />
            <meshStandardMaterial color={earInner} roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh position={[0.06, 0.085, 0.014]} rotation={[0, 0, -0.28]}>
            <coneGeometry args={[0.018, 0.045, 4]} />
            <meshStandardMaterial color={earInner} roughness={0.85} metalness={0.05} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
