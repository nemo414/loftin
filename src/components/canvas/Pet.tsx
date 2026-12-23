import { Component, Suspense, useMemo, useRef, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export type PetMood = 'sleep' | 'awake' | 'celebrate';

const PET_CAT_GLB_URL = '/models/loftin_pet_cat.glb';

interface PetErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface PetErrorBoundaryState {
  hasError: boolean;
}

class PetErrorBoundary extends Component<PetErrorBoundaryProps, PetErrorBoundaryState> {
  state: PetErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): PetErrorBoundaryState {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function AnimatedGlbPersianCat({ mood }: { mood: PetMood }) {
  const gltf = useGLTF(PET_CAT_GLB_URL, '/draco/');

  const rig = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    const body = clone.getObjectByName('Pet_Body') ?? null;
    const head = clone.getObjectByName('Pet_Head') ?? null;
    const tail = clone.getObjectByName('Pet_Tail') ?? null;
    return {
      scene: clone,
      body,
      head,
      tail,
      headBaseY: head ? head.position.y : 0.255,
    };
  }, [gltf.scene]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;

    if (rig.body) {
      if (mood === 'celebrate') {
        rig.body.position.y = Math.abs(Math.sin(t * 6.5)) * 0.11;
        rig.body.scale.set(1, 1, 1);
      } else if (mood === 'sleep') {
        const breath = 1 + Math.sin(t * 1.5) * 0.04;
        rig.body.position.y = 0;
        rig.body.scale.set(1.06, 0.8 * breath, 1.06);
      } else {
        rig.body.position.y = Math.sin(t * 1.8) * 0.004;
        rig.body.scale.set(1, 1, 1);
      }
    }

    if (rig.head) {
      if (mood === 'sleep') {
        rig.head.position.y = rig.headBaseY - 0.05;
        rig.head.rotation.z = -0.22;
        rig.head.rotation.y = 0.15;
      } else if (mood === 'celebrate') {
        rig.head.position.y = rig.headBaseY;
        rig.head.rotation.z = 0.12;
        rig.head.rotation.y = Math.sin(t * 5) * 0.28;
      } else {
        rig.head.position.y = rig.headBaseY;
        rig.head.rotation.z = Math.sin(t * 0.7) * 0.04;
        rig.head.rotation.y = Math.sin(t * 0.65) * 0.24;
      }
    }

    if (rig.tail) {
      const wagSpeed = mood === 'celebrate' ? 10 : mood === 'awake' ? 3.8 : 0.7;
      const wagAmp = mood === 'celebrate' ? 0.42 : mood === 'awake' ? 0.2 : 0.04;
      rig.tail.rotation.y = Math.sin(t * wagSpeed) * wagAmp;
    }
  });

  // Positioned right on the cream rug beside her chair (Blender (-0.22, -0.58, 0.012) -> Three.js (-0.22, 0.012, +0.58))
  return (
    <group name="room-pet-cat" position={[-0.22, 0.012, 0.58]} rotation={[0, -0.45, 0]}>
      <primitive object={rig.scene} />
    </group>
  );
}

function ProceduralPetFallback({ petId, mood }: { petId: string; mood: PetMood }) {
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
      headGroupRef.current.rotation.y = Math.sin(t * 0.8) * 0.22;
    }
    if (tailRef.current) {
      tailRef.current.rotation.z = Math.sin(t * (mood === 'celebrate' ? 10 : 4)) * 0.25;
    }
  });

  const isCat = petId === 'pet_cat';
  const furPrimary = isCat ? '#CFC8C0' : '#C9824B';
  const furAccent = '#F3ECE2';

  return (
    <group name="room-pet-fallback" position={[-0.22, 0.012, 0.58]} rotation={[0, -0.45, 0]}>
      <group ref={bodyGroupRef} position={[0, 0.055, 0]}>
        <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
          <sphereGeometry args={[0.13, 18, 16]} />
          <meshStandardMaterial color={furPrimary} roughness={0.85} />
        </mesh>
        <mesh ref={tailRef} position={[0, 0.11, -0.13]} rotation={[0.6, 0, 0]} castShadow>
          <capsuleGeometry args={[0.024, 0.12, 6, 10]} />
          <meshStandardMaterial color={furAccent} roughness={0.85} />
        </mesh>
        <group ref={headGroupRef} position={[0, 0.22, 0.06]}>
          <mesh castShadow receiveShadow>
            <sphereGeometry args={[0.1, 18, 16]} />
            <meshStandardMaterial color={furPrimary} roughness={0.85} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

interface PetProps {
  petId: string | null;
  mood: PetMood;
}

export function Pet({ petId, mood }: PetProps) {
  if (!petId) return null;

  if (petId === 'pet_cat') {
    return (
      <PetErrorBoundary fallback={<ProceduralPetFallback petId={petId} mood={mood} />}>
        <Suspense fallback={<ProceduralPetFallback petId={petId} mood={mood} />}>
          <AnimatedGlbPersianCat mood={mood} />
        </Suspense>
      </PetErrorBoundary>
    );
  }

  return <ProceduralPetFallback petId={petId} mood={mood} />;
}
