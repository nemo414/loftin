import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import {
  Check,
  Crown,
  Glasses,
  Heart,
  Palette,
  RotateCcw,
  RotateCw,
  Shirt,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  BLUSH_OPTIONS,
  CURATED_PRESET_LOOKS,
  EYE_COLOR_OPTIONS,
  GLASSES_OPTIONS,
  HAIR_SHADES,
  HAT_OPTIONS,
  LIP_COLOR_OPTIONS,
  NECK_OPTIONS,
  OUTFIT_TONES,
  type AvatarStudioTab,
} from '../../data/avatarCatalog.ts';
import { CHARACTER_LIST } from '../../data/rooms.ts';
import { DEFAULT_DESK_CONTACT } from '../../lib/deskInteraction.ts';
import {
  DEFAULT_CHARACTER_STYLE,
  normalizeCharacterStyle,
  useUserStore,
} from '../../store/useUserStore.ts';
import type {
  AvatarHatId,
  AvatarNeckId,
  CharacterId,
  CharacterStyle,
  SavedOutfit,
} from '../../types/loftin.ts';
import { Character, type AvatarReactionClip } from '../canvas/Character.tsx';

const STUDIO_TABS: readonly {
  id: AvatarStudioTab;
  label: string;
  ribbon: string;
  Icon: typeof Shirt;
}[] = [
  { id: 'outfit', label: 'Outfit', ribbon: 'Pick Outfit', Icon: Shirt },
  { id: 'headwear', label: 'Hats', ribbon: 'Pick Headwear', Icon: Crown },
  { id: 'makeup', label: 'Makeup', ribbon: 'Pick Makeup', Icon: Sparkles },
  { id: 'hair', label: 'Hair', ribbon: 'Pick Hair', Icon: Palette },
  { id: 'accessories', label: 'Extras', ribbon: 'Pick Accessories', Icon: Glasses },
  { id: 'avatar', label: 'Avatar', ribbon: 'Pick Character', Icon: User },
];

const NO_DESK_STAGE_CONTACT = {
  ...DEFAULT_DESK_CONTACT,
  isAtDesk: false,
};

function HatSvgIcon({ hatId, color, accent }: { hatId: AvatarHatId; color: string; accent: string }) {
  switch (hatId) {
    case 'none':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11">
          <circle cx="32" cy="32" r="16" fill="none" stroke="#B6A898" strokeWidth="3" strokeDasharray="5 4" />
          <line x1="21" y1="43" x2="43" y2="21" stroke="#B6A898" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'bunny_beanie':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11">
          <rect x="19" y="10" width="9" height="22" rx="4.5" fill={color} transform="rotate(-12 23 21)" />
          <rect x="36" y="10" width="9" height="22" rx="4.5" fill={color} transform="rotate(12 40 21)" />
          <rect x="21.5" y="13" width="4" height="14" rx="2" fill="#9BB6DB" transform="rotate(-12 23 21)" />
          <rect x="38.5" y="13" width="4" height="14" rx="2" fill="#9BB6DB" transform="rotate(12 40 21)" />
          <path d="M14 44 C14 26, 50 26, 50 44 Z" fill={color} />
          <rect x="12" y="40" width="40" height="9" rx="4.5" fill="#4C6D9B" />
          <circle cx="24" cy="44.5" r="3" fill={accent} />
          <circle cx="40" cy="44.5" r="3" fill={accent} />
        </svg>
      );
    case 'witch_hat':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11">
          <ellipse cx="32" cy="46" rx="24" ry="7" fill={color} />
          <polygon points="18,45 34,11 46,45" fill={color} />
          <path d="M19 42 Q32 46 45 42" fill="none" stroke={accent} strokeWidth="4.5" />
          <rect x="29" y="40" width="6" height="5" rx="1" fill="#E6BE5A" />
        </svg>
      );
    case 'beret':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11">
          <line x1="34" y1="22" x2="36" y2="16" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="32" cy="36" rx="22" ry="12" fill={color} transform="rotate(-8 32 36)" />
          <path d="M15 41 Q32 47 49 40" fill="none" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'bucket_hat':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11">
          <path d="M20 22 L44 22 L47 38 L17 38 Z" fill={color} />
          <path d="M10 46 Q32 52 54 46 L47 37 L17 37 Z" fill="#D9C39D" />
          <rect x="17" y="34" width="30" height="4" fill={accent} />
        </svg>
      );
    case 'cat_ears':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11">
          <path d="M14 48 A18 18 0 0 1 50 48" fill="none" stroke={color} strokeWidth="4.5" strokeLinecap="round" />
          <polygon points="16,35 19,16 30,29" fill={color} />
          <polygon points="48,35 45,16 34,29" fill={color} />
          <polygon points="19,32 21,21 27,29" fill={accent} />
          <polygon points="45,32 43,21 37,29" fill={accent} />
        </svg>
      );
    case 'headphones':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11">
          <path d="M15 36 A17 17 0 0 1 49 36" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" />
          <rect x="10" y="32" width="10" height="18" rx="5" fill="#3B3736" />
          <rect x="44" y="32" width="10" height="18" rx="5" fill="#3B3736" />
          <rect x="11" y="35" width="5" height="12" rx="2.5" fill={accent} />
          <rect x="48" y="35" width="5" height="12" rx="2.5" fill={accent} />
        </svg>
      );
    case 'ribbon_bow':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11">
          <ellipse cx="21" cy="30" rx="12" ry="9" fill={color} transform="rotate(-12 21 30)" />
          <ellipse cx="43" cy="30" rx="12" ry="9" fill={color} transform="rotate(12 43 30)" />
          <polygon points="28,36 22,52 30,49" fill={color} />
          <polygon points="36,36 42,52 34,49" fill={color} />
          <circle cx="32" cy="32" r="5.5" fill={accent} />
        </svg>
      );
    case 'crown':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11">
          <polygon points="13,44 17,22 27,34 32,18 37,34 47,22 51,44" fill={color} stroke="#B88728" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="13" y="42" width="38" height="6" rx="2" fill="#D4A338" />
          <circle cx="32" cy="36" r="3" fill={accent} />
        </svg>
      );
  }
}

function NeckSvgIcon({ neckId, color, accent }: { neckId: AvatarNeckId; color: string; accent: string }) {
  switch (neckId) {
    case 'none':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11">
          <circle cx="32" cy="32" r="16" fill="none" stroke="#B6A898" strokeWidth="3" strokeDasharray="5 4" />
          <line x1="21" y1="43" x2="43" y2="21" stroke="#B6A898" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'necktie':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11">
          <polygon points="20,16 32,24 44,16 40,26 24,26" fill={accent} stroke="#D4CCC0" strokeWidth="1.2" />
          <polygon points="28,22 36,22 35,28 29,28" fill={color} />
          <polygon points="29,28 35,28 38,48 32,54 26,48" fill={color} />
        </svg>
      );
    case 'pearl_necklace':
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
            const t = (i / 8) * Math.PI;
            const x = 32 - Math.cos(t) * 18;
            const y = 22 + Math.sin(t) * 22;
            return <circle key={i} cx={x} cy={y} r="4.2" fill={color} stroke={accent} strokeWidth="1.4" />;
          })}
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 64" className="h-11 w-11">
          <ellipse cx="32" cy="25" rx="18" ry="8" fill={color} />
          <circle cx="35" cy="31" r="6" fill={accent} />
          <polygon points="31,34 40,34 46,52 35,49" fill={color} />
          <polygon points="26,33 34,34 30,50 22,47" fill={accent} />
        </svg>
      );
  }
}

function StageCameraRig({ isStanding }: { isStanding: boolean }) {
  const { camera } = useThree();
  useEffect(() => {
    if (isStanding) {
      // Frame standing character at ~70-75% viewport height with ~14% headroom for tall hats
      camera.position.set(0, 1.12, 4.75);
      camera.lookAt(0, 1.06, 0);
    } else {
      camera.position.set(0, 1.04, 3.15);
      camera.lookAt(0, 0.68, 0);
    }
    camera.updateProjectionMatrix();
  }, [camera, isStanding]);
  return null;
}

function StudioPedestal({ showStool }: { showStool: boolean }) {
  return (
    <group position={[0, 0, 0]}>
      {/* Outer plush pastel rug */}
      <mesh receiveShadow position={[0, -0.02, 0]}>
        <cylinderGeometry args={[0.78, 0.81, 0.04, 40]} />
        <meshStandardMaterial color="#E6B2BC" roughness={0.92} />
      </mesh>
      {/* Inner cream ring trim */}
      <mesh receiveShadow position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.45, 0.6, 36]} />
        <meshStandardMaterial color="#FAF2E4" roughness={0.9} />
      </mesh>
      {/* Warm center pad */}
      <mesh receiveShadow position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.45, 36]} />
        <meshStandardMaterial color="#E8BAC3" roughness={0.92} />
      </mesh>

      {/* Cozy Round Studio Stool (shown for seated-only avatars so they rest naturally) */}
      {showStool && (
        <group position={[0, 0, -0.04]}>
          {/* Plush cream cushion */}
          <mesh castShadow receiveShadow position={[0, 0.405, 0]}>
            <cylinderGeometry args={[0.22, 0.21, 0.07, 28]} />
            <meshStandardMaterial color="#F7EFE2" roughness={0.86} />
          </mesh>
          {/* Warm oak seat rim */}
          <mesh castShadow receiveShadow position={[0, 0.36, 0]}>
            <cylinderGeometry args={[0.205, 0.195, 0.026, 28]} />
            <meshStandardMaterial color="#C89B6E" roughness={0.68} />
          </mesh>
          {/* 4 tapered wooden stool legs */}
          {[
            [-0.13, -0.13, 0.08, -0.08],
            [0.13, -0.13, 0.08, 0.08],
            [-0.13, 0.13, -0.08, -0.08],
            [0.13, 0.13, -0.08, 0.08],
          ].map(([lx, lz, rx, rz], idx) => (
            <mesh
              key={idx}
              castShadow
              receiveShadow
              position={[lx, 0.18, lz]}
              rotation={[rx, 0, rz]}
            >
              <cylinderGeometry args={[0.017, 0.013, 0.36, 10]} />
              <meshStandardMaterial color="#B98B5E" roughness={0.72} />
            </mesh>
          ))}
          {/* Footrest ring */}
          <mesh castShadow position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.145, 0.009, 8, 24]} />
            <meshStandardMaterial color="#D6B186" roughness={0.62} />
          </mesh>
        </group>
      )}
    </group>
  );
}

interface AvatarStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveComplete: (message: string) => void;
}

export function AvatarStudioModal({
  isOpen,
  onClose,
  onSaveComplete,
}: AvatarStudioModalProps) {
  const storedCharacterId = useUserStore((s) => s.activeCharacterId) ?? 'vroid_student';
  const storedStyle = useUserStore((s) => s.characterStyle) ?? DEFAULT_CHARACTER_STYLE;
  const favoriteOutfits = useUserStore((s) => s.favoriteOutfits) ?? [];
  const setActiveCharacterId = useUserStore((s) => s.setActiveCharacterId);
  const setCharacterStyle = useUserStore((s) => s.setCharacterStyle);
  const saveFavoriteOutfit = useUserStore((s) => s.saveFavoriteOutfit);
  const removeFavoriteOutfit = useUserStore((s) => s.removeFavoriteOutfit);

  const [activeTab, setActiveTab] = useState<AvatarStudioTab>('outfit');
  const [draftCharacterId, setDraftCharacterId] = useState<CharacterId>(storedCharacterId);
  const [draftStyle, setDraftStyle] = useState<CharacterStyle>(() =>
    normalizeCharacterStyle(storedStyle),
  );
  const [spinAngle, setSpinAngle] = useState(0);
  const [isCelebratingPreview, setIsCelebratingPreview] = useState(false);
  const [reactionClip, setReactionClip] = useState<AvatarReactionClip | null>(null);
  const [reactionNonce, setReactionNonce] = useState(0);
  const [isFavoritesOpen, setIsFavoritesOpen] = useState(false);
  const [newOutfitName, setNewOutfitName] = useState('');

  const dragStartRef = useRef<{ x: number; startAngle: number } | null>(null);
  const celebrateTimerRef = useRef<number | null>(null);

  // Sync draft state whenever the studio opens
  useEffect(() => {
    if (!isOpen) return;
    setDraftCharacterId(storedCharacterId);
    setDraftStyle(normalizeCharacterStyle(storedStyle));
    setSpinAngle(0);
    setIsFavoritesOpen(false);
  }, [isOpen, storedCharacterId, storedStyle]);

  // Keyboard shortcuts: Escape closes, Q/E cycles category tabs
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key.toLowerCase() === 'q') {
        setActiveTab((prev) => {
          const idx = STUDIO_TABS.findIndex((t) => t.id === prev);
          return STUDIO_TABS[(idx - 1 + STUDIO_TABS.length) % STUDIO_TABS.length].id;
        });
      } else if (e.key.toLowerCase() === 'e') {
        setActiveTab((prev) => {
          const idx = STUDIO_TABS.findIndex((t) => t.id === prev);
          return STUDIO_TABS[(idx + 1) % STUDIO_TABS.length].id;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (celebrateTimerRef.current !== null) {
        window.clearTimeout(celebrateTimerRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const triggerJoyBounce = (clip: AvatarReactionClip = 'Stand_React_Outfit') => {
    setIsCelebratingPreview(true);
    setReactionClip(clip);
    setReactionNonce((n) => n + 1);
    if (celebrateTimerRef.current !== null) {
      window.clearTimeout(celebrateTimerRef.current);
    }
    celebrateTimerRef.current = window.setTimeout(() => {
      setIsCelebratingPreview(false);
      setReactionClip(null);
      celebrateTimerRef.current = null;
    }, 1150);
  };

  const patchDraftStyle = (patch: Partial<CharacterStyle>, bounce = false) => {
    setDraftStyle((prev) => ({ ...prev, ...patch }));
    if (bounce) {
      triggerJoyBounce(patch.hatId !== undefined ? 'Stand_React_Hat' : 'Stand_React_Outfit');
    }
  };

  const handleStagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragStartRef.current = { x: e.clientX, startAngle: spinAngle };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    setSpinAngle(dragStartRef.current.startAngle + dx * 0.012);
  };

  const handleStagePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      dragStartRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleSave = () => {
    setActiveCharacterId(draftCharacterId);
    setCharacterStyle(draftStyle);
    onSaveComplete('Avatar look saved!');
    onClose();
  };

  const handleSaveFavorite = () => {
    const saved = saveFavoriteOutfit(newOutfitName, draftCharacterId, draftStyle);
    setNewOutfitName('');
    onSaveComplete(`Saved "${saved.name}" to Favorite Outfits`);
  };

  const handleApplyFavorite = (outfit: SavedOutfit) => {
    setDraftCharacterId(outfit.characterId);
    setDraftStyle(normalizeCharacterStyle(outfit.style));
    setIsFavoritesOpen(false);
    triggerJoyBounce();
  };

  const currentTabMeta = STUDIO_TABS.find((t) => t.id === activeTab) ?? STUDIO_TABS[0];
  const totalOutfitsCount = favoriteOutfits.length + CURATED_PRESET_LOOKS.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Avatar Styling Studio"
      className="pointer-events-auto fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#2B2723]/55 backdrop-blur-md"
    >
      {/* Warm Cozy Studio Backdrop Glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 28% 48%, rgba(247, 244, 238, 0.24) 0%, rgba(43, 39, 35, 0.22) 60%, rgba(26, 23, 20, 0.5) 100%)',
        }}
      />

      {/* Top Header Strip */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-3 sm:px-6 sm:pt-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#DFD8CA] bg-[#F7F4EE] px-3.5 py-1.5 text-[12px] font-bold text-[#2B2723] shadow-sm">
          <Sparkles className="h-3.5 w-3.5 text-[#B86B4B]" aria-hidden="true" />
          <span>Avatar Studio</span>
          <span className="rounded-full bg-[#EFEAE0] px-1.5 py-0.5 font-mono text-[10.5px] text-[#756E65] tabular-nums">
            {totalOutfitsCount}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close avatar studio"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#DFD8CA] bg-[#F7F4EE] text-[#2B2723] shadow-sm transition-colors hover:bg-[#EFEAE0]"
        >
          <X className="h-4.5 w-4.5" aria-hidden="true" />
        </button>
      </div>

      {/* Main Split Body: <600px vertical split (46vh stage / 54vh panel) | >=768px horizontal split */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col gap-0 pt-1 md:flex-row md:gap-4 md:px-6 md:pb-6">
        {/* Left / Top: Live 3D Avatar Turntable Stage */}
        <div
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          className="relative h-[46vh] min-h-[210px] w-full shrink-0 cursor-grab select-none active:cursor-grabbing md:h-full md:flex-1"
        >
          <Canvas
            dpr={[1, 1.5]}
            shadows
            camera={{ position: [0, 1.12, 4.75], fov: 32 }}
            gl={{ antialias: true, alpha: true }}
          >
            <StageCameraRig isStanding />
            <ambientLight intensity={0.92} color="#FFF4E6" />
            <hemisphereLight args={['#FFF6EA', '#D4A57E', 0.65]} />
            <directionalLight
              position={[2.4, 3.8, 2.8]}
              intensity={1.35}
              color="#FFF0D8"
              castShadow
              shadow-mapSize-width={1024}
              shadow-mapSize-height={1024}
            />
            <directionalLight position={[-2.2, 2.2, -1.8]} intensity={0.55} color="#FFD8B2" />

            <group position={[0, 0, 0]} rotation={[0, spinAngle, 0]}>
              <StudioPedestal showStool={false} />
              <Character
                characterId={draftCharacterId}
                state={isCelebratingPreview ? 'Celebrate' : 'Sit_Break'}
                position={[0, 0.01, 0]}
                rotationY={Math.PI / 2}
                deskContact={NO_DESK_STAGE_CONTACT}
                styleOverride={draftStyle}
                poseMode="standing"
                reactionClip={reactionClip}
                reactionNonce={reactionNonce}
              />
            </group>
          </Canvas>

          {/* Bottom-Left Turntable Controls (exact reference placement) */}
          <div className="pointer-events-auto absolute bottom-2 left-2 flex flex-col gap-2 sm:bottom-3 sm:left-3">
            <button
              type="button"
              onClick={() => setSpinAngle((a) => a - Math.PI / 4)}
              aria-label="Rotate character left"
              title="Rotate left"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#FAF4EB]/92 text-[#4B3F36] shadow-md transition-transform hover:scale-105 hover:bg-white"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setSpinAngle((a) => a + Math.PI / 4)}
              aria-label="Rotate character right"
              title="Rotate right"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#FAF4EB]/92 text-[#4B3F36] shadow-md transition-transform hover:scale-105 hover:bg-white"
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSpinAngle(0);
                triggerJoyBounce();
              }}
              aria-label="Reset view and pose"
              title="Center & pose"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#FAF4EB]/92 text-[#4B3F36] shadow-md transition-transform hover:scale-105 hover:bg-white"
            >
              <Sparkles className="h-4 w-4 text-[#D4983D]" aria-hidden="true" />
            </button>
          </div>

          <span className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-black/28 px-2.5 py-1 text-[10px] font-medium text-white/85 backdrop-blur-xs md:bottom-3">
            Drag to rotate 360°
          </span>
        </div>

        {/* Right / Bottom: Layer B Cozy Catalog Dressing Panel (54vh on <600px) */}
        <div className="catalog-surface relative flex min-h-0 flex-1 flex-col rounded-t-3xl p-4 md:max-w-[500px] md:rounded-3xl md:p-5 lg:max-w-[540px]">
          {/* Category Icon Tabs Row (Q/E hints) */}
          <div className="mb-3 flex items-center justify-between gap-1.5">
            <span className="hidden rounded-md border border-[#DFD8CA] bg-[#EFEAE0] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#756E65] sm:inline">
              Q
            </span>
            <div className="studio-scroll-hidden flex flex-1 items-center justify-center gap-1.5 overflow-x-auto sm:gap-2">
              {STUDIO_TABS.map((tab) => {
                const active = activeTab === tab.id;
                const Icon = tab.Icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setIsFavoritesOpen(false);
                    }}
                    aria-pressed={active}
                    title={tab.label}
                    className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all sm:h-11 sm:w-11 ${
                      active
                        ? 'scale-105 border-[#B86B4B] bg-[#B86B4B] text-[#F7F4EE] shadow-sm'
                        : 'border-[#DFD8CA] bg-[#EFEAE0] text-[#756E65] hover:text-[#2B2723]'
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5 sm:h-5 sm:w-5" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
            <span className="hidden rounded-md border border-[#DFD8CA] bg-[#EFEAE0] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#756E65] sm:inline">
              E
            </span>
          </div>

          {/* Section Title + Subtle Divider */}
          <div className="mb-3 flex items-center gap-3">
            <div className="rounded-lg bg-[#4E6E5D] px-3 py-1 text-[11.5px] font-bold tracking-wide text-[#F7F4EE]">
              {isFavoritesOpen ? 'Favorite Outfits' : currentTabMeta.ribbon}
            </div>
            <div className="h-px flex-1 border-b border-dashed border-[#DFD8CA]" />
            <button
              type="button"
              onClick={() => {
                setDraftStyle({ ...DEFAULT_CHARACTER_STYLE });
                triggerJoyBounce();
              }}
              className="cursor-pointer rounded-full border border-[#DFD8CA] bg-[#EFEAE0] px-2.5 py-1 text-[10.5px] font-semibold text-[#756E65] transition-colors hover:text-[#2B2723]"
            >
              Reset
            </button>
          </div>

          {/* Scrollable Item Grid or Favorite Outfits Drawer */}
          <div className="studio-scroll min-h-0 flex-1 overflow-y-auto pr-1">
            {isFavoritesOpen ? (
              <div className="space-y-3 pb-2">
                {/* Save Current Look Input */}
                <div className="flex gap-2 rounded-2xl bg-[#FAF3E8]/92 p-2.5 shadow-sm">
                  <input
                    type="text"
                    value={newOutfitName}
                    onChange={(e) => setNewOutfitName(e.target.value)}
                    placeholder="Name this outfit (e.g. Cozy Night)..."
                    maxLength={28}
                    className="min-w-0 flex-1 rounded-xl bg-white px-3 py-1.5 text-[12px] text-[#2F2A26] placeholder:text-[#9A9086] focus:outline-none focus:ring-2 focus:ring-[#6B8AC0]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveFavorite}
                    className="cursor-pointer rounded-xl bg-[#6B7EC2] px-3.5 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#5C6EB2]"
                  >
                    + Save Look
                  </button>
                </div>

                {/* User's Saved Favorite Looks */}
                {favoriteOutfits.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-white/80">
                      My Saved Looks ({favoriteOutfits.length})
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {favoriteOutfits.map((outfit) => (
                        <div
                          key={outfit.id}
                          className="flex items-center justify-between gap-2 rounded-2xl bg-[#FAF3E8]/92 p-2.5 text-[#362F2A] shadow-sm"
                        >
                          <button
                            type="button"
                            onClick={() => handleApplyFavorite(outfit)}
                            className="min-w-0 flex-1 cursor-pointer text-left"
                          >
                            <p className="truncate text-[12px] font-bold">{outfit.name}</p>
                            <p className="truncate text-[10px] text-[#7A6F65]">
                              {CHARACTER_LIST.find((c) => c.id === outfit.characterId)?.name ??
                                'Avatar'}
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFavoriteOutfit(outfit.id)}
                            aria-label={`Delete ${outfit.name}`}
                            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-black/6 text-[#7A6F65] hover:bg-danger/15 hover:text-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Curated Starter Presets */}
                <div className="space-y-1.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-white/80">
                    Studio Curated Looks
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {CURATED_PRESET_LOOKS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          patchDraftStyle(preset.style, true);
                          setIsFavoritesOpen(false);
                        }}
                        className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl bg-[#FAF3E8]/92 p-3 text-center text-[#362F2A] shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-white"
                      >
                        <Sparkles className="h-5 w-5 text-[#6B8AC0]" aria-hidden="true" />
                        <span className="text-[11px] font-bold leading-tight">{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : activeTab === 'outfit' ? (
              <div className="grid grid-cols-3 gap-2.5 pb-2 sm:grid-cols-4">
                {OUTFIT_TONES.map((item) => {
                  const active = draftStyle.sweaterTint === item.value;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => patchDraftStyle({ sweaterTint: item.value }, true)}
                      aria-pressed={active}
                      className={`relative flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl p-2.5 text-center transition-all ${
                        active
                          ? 'bg-[#FFFDF8] ring-2 ring-[#FFFDF8] shadow-md'
                          : 'bg-[#F6EDE0]/88 hover:bg-[#FFFBF2]'
                      }`}
                    >
                      {active && (
                        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#9EC45B] text-white shadow-xs">
                          <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                        </span>
                      )}
                      <svg viewBox="0 0 64 64" className="h-11 w-11">
                        <path
                          d="M21 15 L10 25 L16 33 L21 29 L21 51 L43 51 L43 29 L48 33 L54 25 L43 15 L37 19 Q32 23 27 19 Z"
                          fill={item.preview}
                          stroke="rgba(40,30,20,0.18)"
                          strokeWidth="1.8"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span className="line-clamp-1 text-[10.5px] font-bold text-[#3D342D]">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : activeTab === 'headwear' ? (
              <div className="grid grid-cols-3 gap-2.5 pb-2 sm:grid-cols-4">
                {HAT_OPTIONS.map((hat) => {
                  const active = draftStyle.hatId === hat.id;
                  return (
                    <button
                      key={hat.id}
                      type="button"
                      onClick={() => patchDraftStyle({ hatId: hat.id }, true)}
                      aria-pressed={active}
                      className={`relative flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl p-2.5 text-center transition-all ${
                        active
                          ? 'bg-[#FFFDF8] ring-2 ring-[#FFFDF8] shadow-md'
                          : 'bg-[#F6EDE0]/88 hover:bg-[#FFFBF2]'
                      }`}
                    >
                      {active && (
                        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#9EC45B] text-white shadow-xs">
                          <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                        </span>
                      )}
                      <HatSvgIcon hatId={hat.id} color={hat.color} accent={hat.accent} />
                      <span className="line-clamp-1 text-[10.5px] font-bold text-[#3D342D]">
                        {hat.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : activeTab === 'makeup' ? (
              <div className="space-y-3.5 pb-2">
                {/* Cheek Blush */}
                <div>
                  <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-white/85">
                    Cheek Blush
                  </p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {BLUSH_OPTIONS.map((blush) => {
                      const active = draftStyle.blushStyle === blush.id;
                      return (
                        <button
                          key={blush.id}
                          type="button"
                          onClick={() => patchDraftStyle({ blushStyle: blush.id })}
                          aria-pressed={active}
                          className={`relative flex cursor-pointer flex-col items-center gap-1 rounded-2xl p-2 text-center transition-all ${
                            active
                              ? 'bg-[#FFFDF8] ring-2 ring-[#FFFDF8] shadow-md'
                              : 'bg-[#F6EDE0]/88 hover:bg-[#FFFBF2]'
                          }`}
                        >
                          {active && (
                            <span className="absolute -right-1 -top-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#9EC45B] text-white">
                              <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                            </span>
                          )}
                          <span
                            className="h-7 w-7 rounded-full border border-black/12"
                            style={{
                              backgroundColor: blush.color,
                              opacity: blush.id === 'none' ? 0.35 : 0.9,
                            }}
                          />
                          <span className="line-clamp-1 text-[9.5px] font-bold text-[#3D342D]">
                            {blush.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Eye Color */}
                <div>
                  <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-white/85">
                    Eye Lenses
                  </p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {EYE_COLOR_OPTIONS.map((eye) => {
                      const active = draftStyle.eyeColor === eye.value;
                      return (
                        <button
                          key={eye.id}
                          type="button"
                          onClick={() => patchDraftStyle({ eyeColor: eye.value })}
                          aria-pressed={active}
                          className={`relative flex cursor-pointer flex-col items-center gap-1 rounded-2xl p-2 text-center transition-all ${
                            active
                              ? 'bg-[#FFFDF8] ring-2 ring-[#FFFDF8] shadow-md'
                              : 'bg-[#F6EDE0]/88 hover:bg-[#FFFBF2]'
                          }`}
                        >
                          {active && (
                            <span className="absolute -right-1 -top-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#9EC45B] text-white">
                              <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                            </span>
                          )}
                          <span
                            className="flex h-7 w-7 items-center justify-center rounded-full border border-black/15"
                            style={{ backgroundColor: eye.preview }}
                          >
                            <span className="h-2 w-2 rounded-full bg-white/85" />
                          </span>
                          <span className="line-clamp-1 text-[9.5px] font-bold text-[#3D342D]">
                            {eye.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Lip Tint */}
                <div>
                  <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-white/85">
                    Lip Tint
                  </p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {LIP_COLOR_OPTIONS.map((lip) => {
                      const active = draftStyle.lipColor === lip.value;
                      return (
                        <button
                          key={lip.id}
                          type="button"
                          onClick={() => patchDraftStyle({ lipColor: lip.value })}
                          aria-pressed={active}
                          className={`relative flex cursor-pointer flex-col items-center gap-1 rounded-2xl p-2 text-center transition-all ${
                            active
                              ? 'bg-[#FFFDF8] ring-2 ring-[#FFFDF8] shadow-md'
                              : 'bg-[#F6EDE0]/88 hover:bg-[#FFFBF2]'
                          }`}
                        >
                          {active && (
                            <span className="absolute -right-1 -top-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#9EC45B] text-white">
                              <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                            </span>
                          )}
                          <span
                            className="h-6 w-8 rounded-full border border-black/12"
                            style={{ backgroundColor: lip.preview }}
                          />
                          <span className="line-clamp-1 text-[9.5px] font-bold text-[#3D342D]">
                            {lip.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Cute Freckles Toggle */}
                <button
                  type="button"
                  onClick={() =>
                    patchDraftStyle({ frecklesEnabled: !draftStyle.frecklesEnabled })
                  }
                  aria-pressed={draftStyle.frecklesEnabled}
                  className="flex w-full cursor-pointer items-center justify-between rounded-2xl bg-[#F6EDE0]/92 px-3.5 py-2.5 text-[#3D342D] shadow-xs transition-colors hover:bg-[#FFFBF2]"
                >
                  <span className="text-[11.5px] font-bold">Cute Cheek Freckles</span>
                  <span
                    className={`rounded-full px-3 py-0.5 text-[10.5px] font-bold ${
                      draftStyle.frecklesEnabled
                        ? 'bg-[#9EC45B] text-white'
                        : 'bg-black/10 text-[#6A6056]'
                    }`}
                  >
                    {draftStyle.frecklesEnabled ? 'On' : 'Off'}
                  </span>
                </button>
              </div>
            ) : activeTab === 'hair' ? (
              <div className="grid grid-cols-3 gap-2.5 pb-2 sm:grid-cols-4">
                {HAIR_SHADES.map((hair) => {
                  const active = draftStyle.hairTint === hair.value;
                  return (
                    <button
                      key={hair.id}
                      type="button"
                      onClick={() => patchDraftStyle({ hairTint: hair.value }, true)}
                      aria-pressed={active}
                      className={`relative flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl p-2.5 text-center transition-all ${
                        active
                          ? 'bg-[#FFFDF8] ring-2 ring-[#FFFDF8] shadow-md'
                          : 'bg-[#F6EDE0]/88 hover:bg-[#FFFBF2]'
                      }`}
                    >
                      {active && (
                        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#9EC45B] text-white shadow-xs">
                          <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                        </span>
                      )}
                      <svg viewBox="0 0 64 64" className="h-11 w-11">
                        <path
                          d="M16 44 C14 22, 22 12, 32 12 C42 12, 50 22, 48 44 C45 36, 40 31, 32 31 C24 31, 19 36, 16 44 Z"
                          fill={hair.preview}
                          stroke="rgba(35,25,18,0.18)"
                          strokeWidth="1.6"
                        />
                      </svg>
                      <span className="line-clamp-1 text-[10.5px] font-bold text-[#3D342D]">
                        {hair.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : activeTab === 'accessories' ? (
              <div className="space-y-3.5 pb-2">
                <div>
                  <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-white/85">
                    Neckwear &amp; Scarves
                  </p>
                  <div className="grid grid-cols-3 gap-2.5">
                    {NECK_OPTIONS.map((neck) => {
                      const active = draftStyle.neckId === neck.id;
                      return (
                        <button
                          key={neck.id}
                          type="button"
                          onClick={() => patchDraftStyle({ neckId: neck.id }, true)}
                          aria-pressed={active}
                          className={`relative flex cursor-pointer flex-col items-center gap-1 rounded-2xl p-2.5 text-center transition-all ${
                            active
                              ? 'bg-[#FFFDF8] ring-2 ring-[#FFFDF8] shadow-md'
                              : 'bg-[#F6EDE0]/88 hover:bg-[#FFFBF2]'
                          }`}
                        >
                          {active && (
                            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#9EC45B] text-white shadow-xs">
                              <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                            </span>
                          )}
                          <NeckSvgIcon neckId={neck.id} color={neck.color} accent={neck.accent} />
                          <span className="line-clamp-1 text-[10.5px] font-bold text-[#3D342D]">
                            {neck.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-white/85">
                    Eyewear
                  </p>
                  <div className="grid grid-cols-3 gap-2.5">
                    {GLASSES_OPTIONS.map((opt) => {
                      const active = opt.enabled
                        ? draftStyle.glassesEnabled && draftStyle.glassesColor === opt.color
                        : !draftStyle.glassesEnabled;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            patchDraftStyle({
                              glassesEnabled: opt.enabled,
                              ...(opt.enabled ? { glassesColor: opt.color } : {}),
                            })
                          }
                          aria-pressed={active}
                          className={`relative flex cursor-pointer flex-col items-center gap-1 rounded-2xl p-2.5 text-center transition-all ${
                            active
                              ? 'bg-[#FFFDF8] ring-2 ring-[#FFFDF8] shadow-md'
                              : 'bg-[#F6EDE0]/88 hover:bg-[#FFFBF2]'
                          }`}
                        >
                          {active && (
                            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#9EC45B] text-white shadow-xs">
                              <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                            </span>
                          )}
                          <svg viewBox="0 0 64 64" className="h-10 w-10">
                            {opt.enabled ? (
                              <>
                                <circle cx="21" cy="34" r="9.5" fill="rgba(255,255,255,0.45)" stroke={opt.color} strokeWidth="3" />
                                <circle cx="43" cy="34" r="9.5" fill="rgba(255,255,255,0.45)" stroke={opt.color} strokeWidth="3" />
                                <line x1="30.5" y1="34" x2="33.5" y2="34" stroke={opt.color} strokeWidth="3" />
                              </>
                            ) : (
                              <>
                                <circle cx="32" cy="32" r="14" fill="none" stroke="#B6A898" strokeWidth="2.8" strokeDasharray="4 4" />
                                <line x1="22" y1="42" x2="42" y2="22" stroke="#B6A898" strokeWidth="2.8" strokeLinecap="round" />
                              </>
                            )}
                          </svg>
                          <span className="line-clamp-1 text-[10.5px] font-bold text-[#3D342D]">
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 pb-2">
                {CHARACTER_LIST.map((char) => {
                  const active = draftCharacterId === char.id;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      onClick={() => {
                        setDraftCharacterId(char.id);
                        triggerJoyBounce();
                      }}
                      aria-pressed={active}
                      className={`relative flex cursor-pointer flex-col items-center gap-2 rounded-2xl p-4 text-center transition-all ${
                        active
                          ? 'bg-[#FFFDF8] ring-2 ring-[#FFFDF8] shadow-md'
                          : 'bg-[#F6EDE0]/88 hover:bg-[#FFFBF2]'
                      }`}
                    >
                      {active && (
                        <span className="absolute -right-1 -top-1 flex h-5.5 w-5.5 items-center justify-center rounded-full bg-[#9EC45B] text-white shadow-xs">
                          <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                        </span>
                      )}
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E9DFD1] text-[#57493E]">
                        <User className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-[12.5px] font-bold text-[#362F2A]">{char.name}</p>
                        <p className="mt-0.5 text-[10.5px] text-[#7A6F65]">{char.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bottom Action Bar: Favorite Outfits + Save */}
          <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#DFD8CA] pt-3">
            <button
              type="button"
              onClick={() => setIsFavoritesOpen((v) => !v)}
              className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#DFD8CA] bg-[#EFEAE0] px-4 text-[12.5px] font-bold text-[#2B2723] transition-colors hover:bg-white"
            >
              <Heart className="h-4 w-4 text-[#B86B4B]" aria-hidden="true" />
              <span>{isFavoritesOpen ? 'Back to Items' : 'Favorite Outfits'}</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#4E6E5D] px-4 text-[12.5px] font-bold text-[#F7F4EE] shadow-sm transition-opacity hover:opacity-90"
            >
              <Check className="h-4 w-4 stroke-[2.6]" aria-hidden="true" />
              <span>Save Look</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
