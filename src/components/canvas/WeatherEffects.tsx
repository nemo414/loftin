import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { WeatherType } from '../../types/loftin.ts';

interface ParticleData {
  x: number;
  y: number;
  z: number;
  speedY: number;
  speedX: number;
  phase: number;
  scale: number;
}

const PARTICLE_COUNT = 180;

// Deterministic PRNG so weather spawns cleanly without calling Math.random during render
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createExteriorParticles(weather: WeatherType): ParticleData[] {
  const rand = mulberry32(weather === 'rain' ? 101 : weather === 'snow' ? 202 : 303);
  const particles: ParticleData[] = [];

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    // 75% behind the back wall (visible through window & across sky), 25% outside the left wall.
    // Strictly outside the room interior (X in [-2.2, 2.2] && Z in [-2.2, 2.2]).
    const behindBackWall = i < PARTICLE_COUNT * 0.75;
    const x = behindBackWall ? (rand() - 0.5) * 16 : -2.9 - rand() * 7.5;
    const z = behindBackWall ? -2.7 - rand() * 11.5 : (rand() - 0.45) * 12;
    const y = -0.5 + rand() * 9.5;

    const speedY =
      weather === 'rain'
        ? 7.5 + rand() * 3.5
        : weather === 'snow'
          ? 0.75 + rand() * 0.65
          : 0.9 + rand() * 0.65;

    const speedX =
      weather === 'rain'
        ? -0.9
        : weather === 'snow'
          ? 0.25 + rand() * 0.25
          : 0.65 + rand() * 0.45;

    particles.push({
      x,
      y,
      z,
      speedY,
      speedX,
      phase: rand() * Math.PI * 2,
      scale: 0.75 + rand() * 0.55,
    });
  }

  return particles;
}

interface WeatherEffectsProps {
  weather: WeatherType | null;
}

export function WeatherEffects({ weather }: WeatherEffectsProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummyRef = useRef(new THREE.Object3D());

  const particles = useMemo(
    () => (weather ? createExteriorParticles(weather) : []),
    [weather],
  );

  const geometry = useMemo(() => {
    if (weather === 'rain') return new THREE.BoxGeometry(0.018, 0.36, 0.018);
    if (weather === 'snow') return new THREE.IcosahedronGeometry(0.048, 0);
    return new THREE.BoxGeometry(0.095, 0.014, 0.065);
  }, [weather]);

  const material = useMemo(() => {
    if (weather === 'rain') {
      return new THREE.MeshBasicMaterial({
        color: '#C7DDF7',
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      });
    }
    if (weather === 'snow') {
      return new THREE.MeshBasicMaterial({
        color: '#F5F9FF',
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
    }
    return new THREE.MeshBasicMaterial({
      color: '#F2B5C2',
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
  }, [weather]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(({ clock }, delta) => {
    if (!weather || !meshRef.current) return;
    const dt = Math.min(delta, 0.1);
    const t = clock.elapsedTime;
    const dummy = dummyRef.current;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.y -= p.speedY * dt;
      p.x += p.speedX * dt;

      if (p.y < -1.2) {
        p.y = 8.6;
      }
      if (p.x > 8.5) {
        p.x = -8.5;
      } else if (p.x < -10.5) {
        p.x = 7.5;
      }

      const swayX = weather === 'rain' ? 0 : Math.sin(t * 1.4 + p.phase) * 0.18;
      dummy.position.set(p.x + swayX, p.y, p.z);

      if (weather === 'rain') {
        dummy.rotation.set(0, 0, -0.11);
      } else if (weather === 'petals') {
        dummy.rotation.set(t * 1.1 + p.phase, t * 0.9, Math.sin(t + p.phase) * 0.6);
      } else {
        dummy.rotation.set(0, t * 0.4 + p.phase, 0);
      }

      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }

    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  if (!weather) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, PARTICLE_COUNT]}
      frustumCulled={false}
    />
  );
}
