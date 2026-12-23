import { Component, Suspense, useMemo, useRef, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CharacterState } from '../../types/loftin.ts';

const CHARACTER_GLB_URL = '/models/loftin_character.glb';
const CHAIR_POSITION: readonly [number, number, number] = [-0.78, 0, 0.02];

interface CharErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface CharErrorBoundaryState {
  hasError: boolean;
}

class CharErrorBoundary extends Component<CharErrorBoundaryProps, CharErrorBoundaryState> {
  state: CharErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): CharErrorBoundaryState {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

interface AnimatedGlbCharacterProps {
  state: CharacterState;
  position: readonly [number, number, number];
}

function AnimatedGlbCharacter({ state, position }: AnimatedGlbCharacterProps) {
  const gltf = useGLTF(CHARACTER_GLB_URL, '/draco/');
  const rootRef = useRef<THREE.Group>(null);

  const rig = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    const torso = clone.getObjectByName('Char_Torso') ?? null;
    const head = clone.getObjectByName('Char_Head') ?? null;
    const armL = clone.getObjectByName('Char_ArmL') ?? null;
    const armR = clone.getObjectByName('Char_ArmR') ?? null;

    return {
      scene: clone,
      torso,
      head,
      armL,
      armR,
      torsoBaseY: torso ? torso.position.y : 0.58,
    };
  }, [gltf.scene]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const breath = Math.sin(t * 1.55) * 0.007;

    if (rig.torso) {
      rig.torso.position.y = rig.torsoBaseY + breath;
      if (state === 'Sit_Focus') {
        rig.torso.rotation.z = 0.06 + Math.sin(t * 1.2) * 0.012;
      } else if (state === 'Celebrate') {
        rig.torso.rotation.z = Math.sin(t * 5.5) * 0.05;
      } else {
        rig.torso.rotation.z = -0.02 + Math.sin(t * 0.8) * 0.01;
      }
    }

    if (rig.head) {
      if (state === 'Sit_Focus') {
        rig.head.rotation.z = 0.08 + Math.sin(t * 0.9) * 0.025;
        rig.head.rotation.y = Math.sin(t * 0.5) * 0.06;
      } else if (state === 'Celebrate') {
        rig.head.rotation.z = -0.04;
        rig.head.rotation.y = Math.sin(t * 4.5) * 0.16;
      } else {
        // Relaxed glance between monitor & sunlit window
        rig.head.rotation.z = -0.02 + Math.sin(t * 0.55) * 0.025;
        rig.head.rotation.y = Math.sin(t * 0.35) * 0.18;
      }
    }

    if (rig.armL) {
      if (state === 'Sit_Focus') {
        rig.armL.rotation.z = Math.sin(t * 6.4) * 0.035;
      } else if (state === 'Celebrate') {
        rig.armL.rotation.z = -0.55 + Math.sin(t * 6.5) * 0.18;
      } else {
        rig.armL.rotation.z = Math.sin(t * 1.1) * 0.015;
      }
    }

    if (rig.armR) {
      if (state === 'Sit_Focus') {
        rig.armR.rotation.z = Math.cos(t * 5.8) * 0.04;
      } else if (state === 'Celebrate') {
        rig.armR.rotation.z = -0.55 + Math.sin(t * 6.5 + Math.PI) * 0.18;
      } else {
        rig.armR.rotation.z = Math.cos(t * 1.0) * 0.015;
      }
    }

    if (rootRef.current) {
      rootRef.current.position.y =
        state === 'Celebrate' ? position[1] + Math.abs(Math.sin(t * 5.5)) * 0.05 : position[1];
    }
  });

  return (
    <group
      ref={rootRef}
      name="character-avatar"
      position={[position[0], position[1], position[2]]}
    >
      <primitive object={rig.scene} />
    </group>
  );
}

function CharacterFallback({ position }: { position: readonly [number, number, number] }) {
  return (
    <group position={[position[0], position[1], position[2]]}>
      <mesh position={[0, 0.72, 0]} castShadow>
        <capsuleGeometry args={[0.14, 0.3, 8, 12]} />
        <meshStandardMaterial color="#7A9A7E" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.12, 0]} castShadow>
        <sphereGeometry args={[0.13, 16, 16]} />
        <meshStandardMaterial color="#EBC3A6" roughness={0.85} />
      </mesh>
    </group>
  );
}

interface CharacterProps {
  state?: CharacterState;
  position?: [number, number, number];
}

export function Character({
  state = 'Sit_Break',
  position = [CHAIR_POSITION[0], CHAIR_POSITION[1], CHAIR_POSITION[2]],
}: CharacterProps) {
  return (
    <CharErrorBoundary fallback={<CharacterFallback position={position} />}>
      <Suspense fallback={<CharacterFallback position={position} />}>
        <AnimatedGlbCharacter state={state} position={position} />
      </Suspense>
    </CharErrorBoundary>
  );
}
