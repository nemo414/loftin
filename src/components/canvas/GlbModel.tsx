import { Component, Suspense, useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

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

function LoadedGlb({ url, onPrepare }: LoadedGlbProps) {
  // Uses local offline Draco decoder from public/draco/ (zero CDN dependency)
  const gltf = useGLTF(url, '/draco/');

  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const skipShadow = SKIP_SHADOW_PREFIXES.some((prefix) =>
          child.name.startsWith(prefix),
        );
        child.castShadow = !skipShadow;
        child.receiveShadow = true;
      }
    });
    onPrepare?.(clone);
    return clone;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gltf.scene]);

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
