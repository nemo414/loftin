import { Component, Suspense, useMemo, useRef, useState, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { playPetPurrChime } from '../../lib/soundEffects.ts';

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

function PetSparkles({ burstUntil }: { burstUntil: number }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const offsets: readonly [number, number, number][] = [
    [-0.08, 0.36, 0.04],
    [0.06, 0.42, -0.02],
    [0.0, 0.38, 0.08],
  ];

  useFrame(({ clock }) => {
    const now = Date.now();
    const remaining = Math.max(0, burstUntil - now);
    const active = remaining > 0;
    const progress = 1 - remaining / 1600;
    const t = clock.elapsedTime;

    refs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      mesh.visible = active;
      if (!active) return;
      const [ox, oy, oz] = offsets[idx];
      mesh.position.set(
        ox + Math.sin(t * 4 + idx * 2) * 0.03,
        oy + progress * 0.28 + idx * 0.03,
        oz,
      );
      const s = Math.sin(progress * Math.PI) * (idx === 1 ? 1.15 : 0.9);
      mesh.scale.setScalar(Math.max(0.01, s));
      mesh.rotation.y = t * 3 + idx;
    });
  });

  return (
    <group name="pet-sparkles">
      {offsets.map((_, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            refs.current[idx] = el;
          }}
          visible={false}
        >
          <octahedronGeometry args={[0.028, 0]} />
          <meshStandardMaterial
            color={idx === 1 ? '#FFD28E' : '#F48CA3'}
            emissive={idx === 1 ? '#FFBE72' : '#E86B88'}
            emissiveIntensity={1.2}
            roughness={0.35}
          />
        </mesh>
      ))}
    </group>
  );
}

function AnimatedGlbPersianCat({
  mood,
  position,
  rotationY,
  onPet,
}: {
  mood: PetMood;
  position: readonly [number, number, number];
  rotationY: number;
  onPet: () => void;
}) {
  const gltf = useGLTF(PET_CAT_GLB_URL, '/draco/');
  const [burstUntil, setBurstUntil] = useState(0);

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
    const isPetted = Date.now() < burstUntil;
    const effectiveMood: PetMood = isPetted ? 'celebrate' : mood;

    if (rig.body) {
      if (effectiveMood === 'celebrate') {
        rig.body.position.y = Math.abs(Math.sin(t * 7.2)) * 0.095;
        rig.body.scale.set(1, 1, 1);
      } else if (effectiveMood === 'sleep') {
        const breath = 1 + Math.sin(t * 1.5) * 0.04;
        rig.body.position.y = 0;
        rig.body.scale.set(1.06, 0.8 * breath, 1.06);
      } else {
        rig.body.position.y = Math.sin(t * 1.8) * 0.004;
        rig.body.scale.set(1, 1, 1);
      }
    }

    if (rig.head) {
      if (effectiveMood === 'sleep') {
        rig.head.position.y = rig.headBaseY - 0.05;
        rig.head.rotation.z = -0.22;
        rig.head.rotation.y = 0.15;
      } else if (effectiveMood === 'celebrate') {
        rig.head.position.y = rig.headBaseY;
        rig.head.rotation.z = 0.12;
        rig.head.rotation.y = Math.sin(t * 5.2) * 0.28;
      } else {
        rig.head.position.y = rig.headBaseY;
        rig.head.rotation.z = Math.sin(t * 0.7) * 0.04;
        rig.head.rotation.y = Math.sin(t * 0.65) * 0.24;
      }
    }

    if (rig.tail) {
      const wagSpeed = effectiveMood === 'celebrate' ? 11 : effectiveMood === 'awake' ? 3.8 : 0.7;
      const wagAmp = effectiveMood === 'celebrate' ? 0.42 : effectiveMood === 'awake' ? 0.2 : 0.04;
      rig.tail.rotation.y = Math.sin(t * wagSpeed) * wagAmp;
    }
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    setBurstUntil(Date.now() + 1600);
    playPetPurrChime();
    onPet();
  };

  return (
    <group
      name="room-pet-cat"
      position={[position[0], position[1], position[2]]}
      rotation={[0, rotationY, 0]}
      onClick={handleClick}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <primitive object={rig.scene} />
      <PetSparkles burstUntil={burstUntil} />
    </group>
  );
}

function ProceduralPetFallback({
  petId,
  mood,
  position,
  rotationY,
  onPet,
}: {
  petId: string;
  mood: PetMood;
  position: readonly [number, number, number];
  rotationY: number;
  onPet: () => void;
}) {
  const bodyGroupRef = useRef<THREE.Group>(null);
  const headGroupRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Mesh>(null);
  const [burstUntil, setBurstUntil] = useState(0);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const effectiveMood: PetMood = Date.now() < burstUntil ? 'celebrate' : mood;
    if (bodyGroupRef.current) {
      if (effectiveMood === 'celebrate') {
        bodyGroupRef.current.position.y = 0.055 + Math.abs(Math.sin(t * 6.5)) * 0.12;
        bodyGroupRef.current.scale.set(1, 1, 1);
      } else if (effectiveMood === 'sleep') {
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
      tailRef.current.rotation.z =
        Math.sin(t * (effectiveMood === 'celebrate' ? 10 : 4)) * 0.25;
    }
  });

  const isCat = petId === 'pet_cat';
  const furPrimary = isCat ? '#CFC8C0' : '#C9824B';
  const furAccent = '#F3ECE2';

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    setBurstUntil(Date.now() + 1600);
    playPetPurrChime();
    onPet();
  };

  return (
    <group
      name="room-pet-fallback"
      position={[position[0], position[1], position[2]]}
      rotation={[0, rotationY, 0]}
      onClick={handleClick}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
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
      <PetSparkles burstUntil={burstUntil} />
    </group>
  );
}

interface PetProps {
  petId: string | null;
  mood: PetMood;
  position?: readonly [number, number, number];
  rotationY?: number;
  onPetted?: (petName: string) => void;
}

export function Pet({
  petId,
  mood,
  position = [-0.22, 0.012, 0.58],
  rotationY = -0.45,
  onPetted,
}: PetProps) {
  if (!petId) return null;

  const petName = petId === 'pet_shiba' ? 'Kuro' : 'Mochi';
  const notify = () => onPetted?.(petName);

  if (petId === 'pet_cat') {
    return (
      <PetErrorBoundary
        fallback={
          <ProceduralPetFallback
            petId={petId}
            mood={mood}
            position={position}
            rotationY={rotationY}
            onPet={notify}
          />
        }
      >
        <Suspense
          fallback={
            <ProceduralPetFallback
              petId={petId}
              mood={mood}
              position={position}
              rotationY={rotationY}
              onPet={notify}
            />
          }
        >
          <AnimatedGlbPersianCat
            mood={mood}
            position={position}
            rotationY={rotationY}
            onPet={notify}
          />
        </Suspense>
      </PetErrorBoundary>
    );
  }

  return (
    <ProceduralPetFallback
      petId={petId}
      mood={mood}
      position={position}
      rotationY={rotationY}
      onPet={notify}
    />
  );
}
