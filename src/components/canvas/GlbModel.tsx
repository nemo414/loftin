import { Component, Suspense, useEffect, useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useUserStore } from '../../store/useUserStore.ts';

interface ErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class GlbErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface LoadedGlbProps {
  url: string;
  onPrepare?: (scene: THREE.Group) => void;
}

const SKIP_SHADOW_PREFIXES = [
  'Cred_Book_',
  'Cred_ExtraBook_',
  'Alcove_Slat_',
  'Desk_Pencil_',
  'Desk_DrawerPull_',
  'KB_Keycaps',
  'Floor_',
  'Win_',
] as const;

interface SavedStandardMatProps {
  mat: THREE.MeshStandardMaterial;
  roughness: number;
  metalness: number;
  envMapIntensity: number;
  bumpMap: THREE.Texture | null;
  normalMap: THREE.Texture | null;
  roughnessMap: THREE.Texture | null;
  color: THREE.Color;
}

const _hsl = { h: 0, s: 0, l: 0 };

function LoadedGlb({ url, onPrepare }: LoadedGlbProps) {
  // Uses local offline Draco decoder from public/draco/ (zero CDN dependency)
  const gltf = useGLTF(url, '/draco/');
  const isPixelMode = useUserStore((s) => s.renderStyle === 'pixel');
  const invalidate = useThree((s) => s.invalidate);

  const { clonedScene, trackedMats } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const saved: SavedStandardMatProps[] = [];
    const seen = new Map<THREE.Material, THREE.Material>();

    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const skipShadow = SKIP_SHADOW_PREFIXES.some((prefix) =>
          child.name.startsWith(prefix),
        );
        child.castShadow = !skipShadow;
        child.receiveShadow = true;

        // Clone standard materials once so Pixel Mode matte cel-shading never mutates shared GLTF cache
        if (!child.name.startsWith('WinGlass')) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          const nextMats = mats.map((m) => {
            if (!(m instanceof THREE.MeshStandardMaterial)) return m;
            const existing = seen.get(m);
            if (existing) return existing;
            const copy = m.clone();
            seen.set(m, copy);
            saved.push({
              mat: copy,
              roughness: copy.roughness,
              metalness: copy.metalness,
              envMapIntensity: copy.envMapIntensity,
              bumpMap: copy.bumpMap,
              normalMap: copy.normalMap,
              roughnessMap: copy.roughnessMap,
              color: copy.color.clone(),
            });
            return copy;
          });
          child.material = Array.isArray(child.material) ? nextMats : nextMats[0];
        }
      }
    });
    onPrepare?.(clone);
    return { clonedScene: clone, trackedMats: saved };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gltf.scene]);

  useEffect(() => {
    for (const entry of trackedMats) {
      const { mat } = entry;
      if (isPixelMode) {
        mat.roughness = Math.max(0.84, entry.roughness);
        mat.metalness = Math.min(0.1, entry.metalness);
        mat.envMapIntensity = 0.35;
        mat.bumpMap = null;
        mat.normalMap = null;
        mat.roughnessMap = null;
        // Lift pitch-black furniture & give warm PTS color vibrancy
        mat.color.copy(entry.color);
        mat.color.getHSL(_hsl);
        const liftedL = _hsl.l < 0.16 ? 0.16 + (_hsl.l / 0.16) * 0.08 : _hsl.l;
        const boostedS = _hsl.s > 0.05 ? Math.min(1, _hsl.s * 1.08) : _hsl.s;
        mat.color.setHSL(_hsl.h, boostedS, liftedL);
      } else {
        mat.roughness = entry.roughness;
        mat.metalness = entry.metalness;
        mat.envMapIntensity = entry.envMapIntensity;
        mat.bumpMap = entry.bumpMap;
        mat.normalMap = entry.normalMap;
        mat.roughnessMap = entry.roughnessMap;
        mat.color.copy(entry.color);
      }
      mat.needsUpdate = true;
    }
    invalidate();
  }, [invalidate, isPixelMode, trackedMats]);

  useEffect(() => {
    return () => {
      for (const entry of trackedMats) {
        entry.mat.dispose();
      }
    };
  }, [trackedMats]);

  return <primitive object={clonedScene} />;
}

interface GlbModelProps {
  url: string;
  fallback: ReactNode;
  onPrepare?: (scene: THREE.Group) => void;
}

export function GlbModel({ url, fallback, onPrepare }: GlbModelProps) {
  return (
    <GlbErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <LoadedGlb url={url} onPrepare={onPrepare} />
      </Suspense>
    </GlbErrorBoundary>
  );
}
