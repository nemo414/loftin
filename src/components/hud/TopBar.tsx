import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Box,
  Clock,
  Coins,
  Grid2x2,
  Grid3x3,
  LampDesk,
  ListTodo,
  Lock,
  LogIn,
  LogOut,
  Menu,
  MessageSquareHeart,
  Moon,
  PencilRuler,
  Pin,
  Plus,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Unlock,
  User,
  UserX,
  Volume2,
  X,
} from 'lucide-react';
import {
  TIME_OF_DAY_OPTIONS,
  TIME_OF_DAY_PRESETS,
  isDarkAtmosphere,
} from '../../lib/timeOfDay.ts';
import { DEFAULT_ROOM_ID, isRoomUnlockedForUser } from '../../data/rooms.ts';
import { ROOM_LEVEL_NAMES, computeRoomLevel } from '../../lib/progression.ts';
import { selectIsAdmin, useAuthStore } from '../../store/useAuthStore.ts';
import { isDesktopApp, setDesktopMiniMode } from '../../services/desktopWindow.ts';
import { useRoomStore } from '../../store/useRoomStore.ts';
import {
  selectIsLockingIn,
  useSessionStore,
} from '../../store/useSessionStore.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { CameraMode, PixelPreset, PixelScale, TimeOfDay } from '../../types/loftin.ts';
import { CAMERA_RESET_EVENT } from '../canvas/CameraRig.tsx';

const CAMERA_OPTIONS: readonly {
  mode: CameraMode;
  label: string;
  shortcut: string;
  Icon: typeof Box;
}[] = [
  { mode: 'isometric', label: 'Isometric', shortcut: '1', Icon: Box },
  { mode: 'topdown', label: 'Top-Down', shortcut: '2', Icon: Grid2x2 },
  { mode: 'lockin', label: 'Lock In', shortcut: '3', Icon: LampDesk },
];

const TIME_ICONS: Record<TimeOfDay, typeof Sun> = {
  morning: Sunrise,
  noon: Sun,
  afternoon: Sunset,
  night: Moon,
};

interface TopBarProps {
  timeOfDay: TimeOfDay;
  isTasksOpen: boolean;
  isSoundOpen: boolean;
  hasActiveSound: boolean;
  onToggleTasks: () => void;
  onToggleSound: () => void;
  onOpenProfile: () => void;
  onOpenAuth: () => void;
  onOpenFeedback: () => void;
  onOpenCredits: () => void;
  onOpenAvatarStudio: () => void;
  onOpenShop: () => void;
  onOpenCoinStore: () => void;
  onToggleEditMode: () => void;
}

export function TopBar({
  timeOfDay,
  isTasksOpen,
  isSoundOpen,
  hasActiveSound,
  onToggleTasks,
  onToggleSound,
  onOpenProfile,
  onOpenAuth,
  onOpenFeedback,
  onOpenCredits,
  onOpenAvatarStudio,
  onOpenShop,
  onOpenCoinStore,
  onToggleEditMode,
}: TopBarProps) {
  const coins = useUserStore((s) => s.coins);
  const ownedCount = useUserStore((s) => s.ownedItemIds.length);
  const atmosphereLock = useUserStore((s) => s.atmosphereLock);
  const setAtmosphereLock = useUserStore((s) => s.setAtmosphereLock);
  const setFocusCamera = useUserStore((s) => s.setFocusCamera);

  const currentUser = useAuthStore((s) => s.currentUser);
  const isAdmin = useAuthStore(selectIsAdmin);
  const logout = useAuthStore((s) => s.logout);

  const cameraMode = useRoomStore((s) => s.cameraMode);
  const isEditMode = useRoomStore((s) => s.isEditMode);
  const setCameraMode = useRoomStore((s) => s.setCameraMode);
  const showCharacter = useUserStore((s) => s.showCharacter ?? true);
  const isCameraLocked = useUserStore((s) => s.isCameraLocked ?? false);
  const isPixelMode = useUserStore((s) => s.renderStyle === 'pixel');
  const setRenderStyle = useUserStore((s) => s.setRenderStyle);
  const pixelPreset = useUserStore((s) => s.pixelPreset ?? 'diorama');
  const pixelScale = useUserStore((s) => s.pixelScale ?? 3);
  const setPixelPreset = useUserStore((s) => s.setPixelPreset);
  const setPixelScale = useUserStore((s) => s.setPixelScale);
  const toggleShowCharacter = useUserStore((s) => s.toggleShowCharacter);
  const toggleCameraLocked = useUserStore((s) => s.toggleCameraLocked);
  const togglePixelMode = () => setRenderStyle(isPixelMode ? 'flat3d' : 'pixel');

  const isLockingIn = useSessionStore(selectIsLockingIn);
  const totalFocusMinutes = useSessionStore((s) =>
    s.sessionLogs.reduce((acc, log) => acc + log.durationMinutes, 0),
  );
  const roomLevel = computeRoomLevel(totalFocusMinutes, ownedCount);
  const pendingTaskCount = useSessionStore(
    (s) => s.tasks.filter((t) => !t.isCompleted).length,
  );

  const [isAtmosphereOpen, setIsAtmosphereOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isCompactMenuOpen, setIsCompactMenuOpen] = useState(false);
  const [isMiniPinned, setIsMiniPinned] = useState(false);
  const desktopMode = isDesktopApp();

  const atmosphereRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const compactMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (atmosphereRef.current && !atmosphereRef.current.contains(target)) {
        setIsAtmosphereOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(target)) {
        setIsAccountOpen(false);
      }
      if (compactMenuRef.current && !compactMenuRef.current.contains(target)) {
        setIsCompactMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsAtmosphereOpen(false);
        setIsAccountOpen(false);
        setIsCompactMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const isDark = isDarkAtmosphere(timeOfDay);
  const cozySurface = isDark ? 'studio-glass-dark' : 'studio-glass-light';
  const popoverSurface = isDark ? 'studio-glass-dark' : 'studio-glass-light';
  const tooltipSurface = isDark
    ? 'bg-[#11141C]/92 border border-white/14 text-[#FBF9F6]'
    : 'bg-[#242220]/92 text-[#FAF8F4]';
  const mutedText = isDark ? 'text-white/62' : 'text-[#6A655E]';
  const hoverItem = isDark ? 'hover:bg-white/14' : 'hover:bg-black/8';
  const dividerColor = isDark ? 'bg-white/18' : 'bg-black/12';

  const ActiveTimeIcon = atmosphereLock ? TIME_ICONS[atmosphereLock] : TIME_ICONS[timeOfDay];
  const atmosphereLabel = atmosphereLock
    ? TIME_OF_DAY_PRESETS[atmosphereLock].label
    : `Auto · ${TIME_OF_DAY_PRESETS[timeOfDay].label}`;

  const handleCameraSelect = (mode: CameraMode) => {
    setCameraMode(mode);
    window.dispatchEvent(new CustomEvent(CAMERA_RESET_EVENT));
    if (isLockingIn) {
      setFocusCamera(mode);
    }
  };

  const selectAtmosphere = (value: TimeOfDay | null) => {
    setAtmosphereLock(value);
    setIsAtmosphereOpen(false);
  };

  const handleLogout = () => {
    void logout();
    const currentRoom = useUserStore.getState().activeRoomId;
    if (!isRoomUnlockedForUser(currentRoom, false, useUserStore.getState().unlockedRooms)) {
      useUserStore.setState({ activeRoomId: DEFAULT_ROOM_ID });
    }
  };

  const userInitial = (currentUser?.displayName?.trim()[0] ?? 'L').toUpperCase();

  return (
    <>
      {/* Minimal 3-Cluster Top Header (48px compact on < 600px) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex h-12 items-center justify-between gap-2 px-2.5 min-[600px]:h-auto min-[600px]:items-start min-[600px]:p-4 sm:p-5">
        {/* Left Cluster: Logo + Time Atmosphere + Coin Chip (+ Compact Menu on < 600px) */}
        <div className="pointer-events-auto flex min-w-0 items-center gap-1.5 min-[600px]:gap-2">
          <div ref={atmosphereRef} className="relative">
            <div className={`flex h-9 items-center rounded-full px-1.5 ${cozySurface}`}>
              <span className="hidden pl-2 pr-1 text-xs font-extrabold tracking-tight min-[600px]:inline">
                Loftin
              </span>
              <span className={`mx-1 hidden h-4 w-px min-[600px]:block ${dividerColor}`} aria-hidden="true" />
              <div
                className="flex items-center gap-1.5 px-1.5 text-xs font-semibold min-[600px]:px-2"
                aria-label={isAdmin ? 'Balance: Unlimited admin coins' : `Balance: ${coins} coins`}
              >
                <Coins className="h-3.5 w-3.5 text-accent-primary" aria-hidden="true" />
                <span className="font-mono text-[12.5px] tabular-nums min-[600px]:text-[13px]">
                  {isAdmin ? '∞' : coins}
                </span>
                {isAdmin && (
                  <span className="hidden rounded-full bg-accent-secondary/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-accent-secondary sm:inline">
                    Admin
                  </span>
                )}
                {!isLockingIn && (
                  <button
                    type="button"
                    onClick={onOpenCoinStore}
                    title="Coin Store & Loftin Pro"
                    aria-label="Open Coin Store"
                    className="ml-0.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-[#B86B4B]/20 text-[#B86B4B] transition-colors hover:bg-[#B86B4B] hover:text-white"
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>

              <span className={`mx-0.5 h-4 w-px min-[600px]:mx-1 ${dividerColor}`} aria-hidden="true" />

              <button
                type="button"
                onClick={() => setIsAtmosphereOpen((open) => !open)}
                aria-expanded={isAtmosphereOpen}
                aria-label="Atmosphere time of day"
                className={`flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-2 text-xs font-medium transition-colors min-[600px]:px-2.5 ${hoverItem}`}
              >
                <ActiveTimeIcon
                  className={`h-3.5 w-3.5 ${isDark ? 'text-[#FFD28E]' : 'text-accent-primary'}`}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">{atmosphereLabel}</span>
              </button>
            </div>

            {isAtmosphereOpen && (
              <div className={`animate-loftin-in absolute left-0 top-11 w-44 rounded-2xl p-1.5 ${popoverSurface}`}>
                <button
                  type="button"
                  onClick={() => selectAtmosphere(null)}
                  aria-pressed={atmosphereLock === null}
                  className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                    atmosphereLock === null
                      ? 'bg-accent-secondary text-white'
                      : hoverItem
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Auto (Clock)</span>
                </button>

                <div className={`my-1 h-px w-full ${dividerColor}`} />

                {TIME_OF_DAY_OPTIONS.map((option) => {
                  const Icon = TIME_ICONS[option];
                  const isActive = atmosphereLock === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => selectAtmosphere(option)}
                      aria-pressed={isActive}
                      className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                        isActive ? 'bg-accent-primary text-white' : hoverItem
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{TIME_OF_DAY_PRESETS[option].label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mobile 1-Tap 2D Pixel / 3D Toggle (< 600px) */}
          <button
            type="button"
            onClick={togglePixelMode}
            aria-pressed={isPixelMode}
            aria-label={isPixelMode ? 'Switch to 3D Mode' : 'Switch to 2D Pixel Mode'}
            title={isPixelMode ? 'Switch to 3D Mode' : 'Switch to 2D Pixel Mode'}
            className={`flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-bold transition-colors min-[600px]:hidden ${
              isPixelMode
                ? 'bg-accent-primary text-white shadow-xs'
                : cozySurface
            }`}
          >
            <Grid3x3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isPixelMode ? '2D' : '3D'}</span>
          </button>

          {/* Compact Menu Toggle (< 600px) */}
          <div ref={compactMenuRef} className="relative min-[600px]:hidden">
            <button
              type="button"
              onClick={() => setIsCompactMenuOpen((open) => !open)}
              aria-expanded={isCompactMenuOpen}
              aria-label="Open menu"
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors ${cozySurface}`}
            >
              {isCompactMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {isCompactMenuOpen && (
              <div className={`animate-loftin-in absolute left-0 top-11 w-56 rounded-2xl p-2 ${popoverSurface}`}>
                <p className={`px-2 pb-1.5 pt-0.5 text-[10px] font-semibold uppercase tracking-wider ${mutedText}`}>
                  View Mode & Camera
                </p>
                <button
                  type="button"
                  onClick={togglePixelMode}
                  aria-pressed={isPixelMode}
                  className={`mb-1.5 flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-[11px] font-semibold transition-colors ${
                    isPixelMode
                      ? 'bg-accent-primary text-white shadow-xs'
                      : hoverItem
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Grid3x3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>2D Pixel Mode</span>
                  </span>
                  <span className="rounded-full bg-black/15 px-1.5 py-0.5 text-[9px] font-bold uppercase">
                    {isPixelMode ? 'ON' : 'OFF'}
                  </span>
                </button>
                {isPixelMode ? (
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-2 gap-1">
                      {(
                        [
                          { id: 'diorama', label: 'Cozy' },
                          { id: 'kairosoft', label: 'Retro' },
                        ] as const satisfies readonly { id: PixelPreset; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPixelPreset(opt.id)}
                          aria-pressed={pixelPreset === opt.id}
                          className={`cursor-pointer rounded-xl py-1.5 text-[10px] font-semibold transition-colors ${
                            pixelPreset === opt.id
                              ? 'bg-accent-primary/20 text-accent-primary'
                              : hoverItem
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { scale: 2, label: 'Fine' },
                          { scale: 3, label: 'Classic' },
                          { scale: 4, label: 'Chunky' },
                        ] as const satisfies readonly { scale: PixelScale; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.scale}
                          type="button"
                          onClick={() => setPixelScale(opt.scale)}
                          aria-pressed={pixelScale === opt.scale}
                          className={`cursor-pointer rounded-xl py-1 text-[10px] font-semibold transition-colors ${
                            pixelScale === opt.scale
                              ? 'bg-accent-secondary text-white'
                              : hoverItem
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        toggleShowCharacter();
                      }}
                      aria-pressed={!showCharacter}
                      className={`flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-1.5 text-[10px] font-medium transition-colors ${
                        !showCharacter ? 'bg-accent-secondary text-white' : hoverItem
                      }`}
                    >
                      {showCharacter ? (
                        <User className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <UserX className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{showCharacter ? 'Hide Avatar' : 'Show Avatar'}</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-1">
                      {CAMERA_OPTIONS.map(({ mode, label, Icon }) => {
                        const isActive = cameraMode === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => {
                              handleCameraSelect(mode);
                              setIsCompactMenuOpen(false);
                            }}
                            aria-pressed={isActive}
                            className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-medium transition-colors ${
                              isActive ? 'bg-accent-primary text-white' : hoverItem
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-1.5 grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          toggleCameraLocked();
                        }}
                        aria-pressed={isCameraLocked}
                        className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-1.5 text-[10px] font-medium transition-colors ${
                          isCameraLocked ? 'bg-accent-primary text-white' : hoverItem
                        }`}
                      >
                        {isCameraLocked ? (
                          <Lock className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Unlock className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{isCameraLocked ? 'Camera Locked' : 'Lock Camera'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          toggleShowCharacter();
                        }}
                        aria-pressed={!showCharacter}
                        className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-1.5 text-[10px] font-medium transition-colors ${
                          !showCharacter ? 'bg-accent-secondary text-white' : hoverItem
                        }`}
                      >
                        {showCharacter ? (
                          <User className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <UserX className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{showCharacter ? 'Hide Avatar' : 'Show Avatar'}</span>
                      </button>
                    </div>
                  </>
                )}

                <div className={`my-2 h-px w-full ${dividerColor}`} />

                <p className={`px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider ${mutedText}`}>
                  Studio Tools
                </p>
                <div className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleTasks();
                      setIsCompactMenuOpen(false);
                    }}
                    className={`flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium ${hoverItem}`}
                  >
                    <span className="flex items-center gap-2">
                      <ListTodo className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tasks</span>
                    </span>
                    {pendingTaskCount > 0 && (
                      <span className="rounded-full bg-accent-secondary/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-accent-secondary">
                        {pendingTaskCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleSound();
                      setIsCompactMenuOpen(false);
                    }}
                    className={`flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium ${hoverItem}`}
                  >
                    <span className="flex items-center gap-2">
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sound & Battery</span>
                    </span>
                    {hasActiveSound && (
                      <span className="h-2 w-2 rounded-full bg-accent-secondary" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenProfile();
                      setIsCompactMenuOpen(false);
                    }}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium ${hoverItem}`}
                  >
                    <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Study Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenCredits();
                      setIsCompactMenuOpen(false);
                    }}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium ${hoverItem}`}
                  >
                    <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Privacy & Credits</span>
                  </button>
                  {desktopMode && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = !isMiniPinned;
                        setIsMiniPinned(next);
                        void setDesktopMiniMode(next);
                        setIsCompactMenuOpen(false);
                      }}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium ${
                        isMiniPinned ? 'bg-accent-primary text-white' : hoverItem
                      }`}
                    >
                      <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isMiniPinned ? 'Restore Full Window' : 'Mini Companion Mode'}</span>
                    </button>
                  )}
                  {!isLockingIn && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onOpenAvatarStudio();
                          setIsCompactMenuOpen(false);
                        }}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium ${hoverItem}`}
                      >
                        <Sparkles className="h-3.5 w-3.5 text-accent-primary" aria-hidden="true" />
                        <span>Avatar Studio</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onOpenShop();
                          setIsCompactMenuOpen(false);
                        }}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium ${hoverItem}`}
                      >
                        <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Shop</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onToggleEditMode();
                          setIsCompactMenuOpen(false);
                        }}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium ${
                          isEditMode ? 'bg-accent-primary text-white' : hoverItem
                        }`}
                      >
                        <PencilRuler className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isEditMode ? 'Done Editing' : 'Edit Room'}</span>
                      </button>
                    </>
                  )}
                </div>

                {currentUser ? (
                  <>
                    <div className={`my-2 h-px w-full ${dividerColor}`} />
                    <button
                      type="button"
                      onClick={() => {
                        handleLogout();
                        setIsCompactMenuOpen(false);
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-danger hover:bg-danger/10"
                    >
                      <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">Logout ({currentUser.displayName})</span>
                    </button>
                  </>
                ) : (
                  <>
                    <div className={`my-2 h-px w-full ${dividerColor}`} />
                    <button
                      type="button"
                      onClick={() => {
                        onOpenAuth();
                        setIsCompactMenuOpen(false);
                      }}
                      className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-accent-primary ${hoverItem}`}
                    >
                      <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Sign In / Register</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Center Cluster: Active Mode Badge (Edit Mode or Focus Lock) */}
        {(isEditMode || isLockingIn) && (
          <div className="pointer-events-auto hidden items-center min-[600px]:flex">
            <span
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11px] font-bold tracking-wide text-[#F7F4EE] shadow-sm ${
                isLockingIn ? 'bg-[#4E6E5D]' : 'bg-[#B86B4B]'
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#F7F4EE]" aria-hidden="true" />
              <span>{isLockingIn ? 'Focus Lock' : 'Edit Mode'}</span>
            </span>
          </div>
        )}

        {/* Top-Right (>= 600px): Ultra-clean icon-only Camera Pill + Account Avatar */}
        <div className="pointer-events-auto hidden items-center gap-2 min-[600px]:flex">
          <nav
            aria-label="Camera angle"
            className={`flex h-9 items-center gap-0.5 rounded-full p-1 ${cozySurface}`}
          >
            {isPixelMode ? (
              <button
                type="button"
                onClick={togglePixelMode}
                aria-pressed={true}
                className="flex h-7 cursor-pointer items-center gap-1 rounded-full bg-accent-primary px-2.5 text-[11px] font-bold text-white shadow-xs transition-opacity hover:opacity-90"
                title="2D Pixel Mode active (Click to switch to 3D)"
              >
                <Grid3x3 className="h-3 w-3" aria-hidden="true" />
                <span>2D</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={togglePixelMode}
                  aria-pressed={false}
                  title="Switch to 2D Pixel Mode"
                  aria-label="Switch to 2D Pixel Mode"
                  className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2 text-[11px] font-bold transition-colors ${mutedText} ${hoverItem}`}
                >
                  <Grid3x3 className="h-3 w-3" aria-hidden="true" />
                  <span>2D</span>
                </button>
                <span className={`mx-0.5 h-4 w-px ${dividerColor}`} aria-hidden="true" />
                {CAMERA_OPTIONS.map(({ mode, label, shortcut, Icon }) => {
                  const isActive = cameraMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      title={`${label} (Shortcut ${shortcut})`}
                      aria-label={label}
                      onClick={() => handleCameraSelect(mode)}
                      aria-pressed={isActive}
                      className={`flex h-7 w-8 cursor-pointer items-center justify-center rounded-full transition-colors ${
                        isActive
                          ? isDark
                            ? 'bg-white text-[#181C24] shadow-xs'
                            : 'bg-[#242220] text-[#FAF8F4] shadow-xs'
                          : `${mutedText} ${hoverItem}`
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  );
                })}
                <span className={`mx-0.5 h-4 w-px ${dividerColor}`} aria-hidden="true" />
                <button
                  type="button"
                  onClick={toggleCameraLocked}
                  aria-pressed={isCameraLocked}
                  title={isCameraLocked ? 'Unlock camera movement' : 'Lock camera angle'}
                  aria-label={isCameraLocked ? 'Unlock camera' : 'Lock camera'}
                  className={`flex h-7 w-8 cursor-pointer items-center justify-center rounded-full transition-colors ${
                    isCameraLocked
                      ? 'bg-accent-primary text-white shadow-xs'
                      : `${mutedText} ${hoverItem}`
                  }`}
                >
                  {isCameraLocked ? (
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </>
            )}
            <span className={`mx-0.5 h-4 w-px ${dividerColor}`} aria-hidden="true" />
            <button
              type="button"
              onClick={toggleShowCharacter}
              aria-pressed={!showCharacter}
              title={showCharacter ? 'Hide 3D character' : 'Show 3D character'}
              aria-label={showCharacter ? 'Hide character' : 'Show character'}
              className={`flex h-7 w-8 cursor-pointer items-center justify-center rounded-full transition-colors ${
                !showCharacter
                  ? 'bg-accent-secondary text-white shadow-xs'
                  : `${mutedText} ${hoverItem}`
              }`}
            >
              {showCharacter ? (
                <User className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <UserX className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </nav>

          {/* Desktop Tauri Always-On-Top Mini Window toggle */}
          {desktopMode && (
            <button
              type="button"
              onClick={() => {
                const next = !isMiniPinned;
                setIsMiniPinned(next);
                void setDesktopMiniMode(next);
              }}
              aria-pressed={isMiniPinned}
              title={isMiniPinned ? 'Restore full window' : 'Pin mini companion window'}
              aria-label="Toggle mini always-on-top window"
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors ${
                isMiniPinned ? 'bg-accent-primary text-white' : cozySurface
              }`}
            >
              <Pin className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          {/* Clean Account Avatar Menu (Profile + Logout) */}
          <div ref={accountRef} className="relative">
            <button
              type="button"
              onClick={() => setIsAccountOpen((open) => !open)}
              aria-expanded={isAccountOpen}
              aria-label="Account and study profile"
              className={`flex h-9 cursor-pointer items-center gap-2 rounded-full pl-1.5 pr-3 text-xs font-medium transition-colors ${cozySurface}`}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-primary/18 text-[11px] font-bold text-accent-primary">
                {isAdmin ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-accent-secondary" aria-hidden="true" />
                ) : (
                  userInitial
                )}
              </span>
              <span className="max-w-20 truncate">
                {currentUser?.displayName ?? 'Guest'}
              </span>
            </button>

            {isAccountOpen && (
              <div className={`animate-loftin-in absolute right-0 top-11 w-52 rounded-2xl p-1.5 ${popoverSurface}`}>
                <div className="px-2.5 py-1.5">
                  <p className="truncate text-xs font-semibold">
                    {currentUser?.displayName ?? 'Guest Learner'}
                  </p>
                  <p className={`truncate text-[10px] ${mutedText}`}>
                    Lv.{roomLevel} · {ROOM_LEVEL_NAMES[roomLevel]}
                    {isAdmin ? ' · Admin ∞' : ''}
                  </p>
                </div>
                <div className={`my-1 h-px w-full ${dividerColor}`} />
                <button
                  type="button"
                  onClick={() => {
                    onOpenProfile();
                    setIsAccountOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${hoverItem}`}
                >
                  <BarChart3 className="h-3.5 w-3.5 text-accent-primary" aria-hidden="true" />
                  <span>Study Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenFeedback();
                    setIsAccountOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${hoverItem}`}
                >
                  <MessageSquareHeart className="h-3.5 w-3.5 text-accent-secondary" aria-hidden="true" />
                  <span>Send Feedback</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenCredits();
                    setIsAccountOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${hoverItem}`}
                >
                  <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Privacy & Credits</span>
                </button>
                {currentUser ? (
                  <button
                    type="button"
                    onClick={() => {
                      handleLogout();
                      setIsAccountOpen(false);
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-danger transition-colors hover:bg-danger/10"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Logout</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAuth();
                      setIsAccountOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-accent-primary transition-colors ${hoverItem}`}
                  >
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign In / Register</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Right-Edge Floating Cozy Tool Dock (>= 600px, Spirit City-style) */}
      <aside
        aria-label="Studio tools"
        className="pointer-events-none fixed right-4 top-1/2 z-20 hidden -translate-y-1/2 min-[600px]:flex"
      >
        <div className={`pointer-events-auto flex flex-col items-center gap-1 rounded-2xl p-1.5 ${cozySurface}`}>
          {/* Tasks */}
          <button
            type="button"
            onClick={onToggleTasks}
            aria-pressed={isTasksOpen}
            aria-label="Tasks"
            className={`group relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl transition-colors ${
              isTasksOpen
                ? isDark
                  ? 'bg-white text-[#181C24] shadow-xs'
                  : 'bg-[#242220] text-[#FAF8F4] shadow-xs'
                : `${mutedText} ${hoverItem}`
            }`}
          >
            <ListTodo className="h-4 w-4" aria-hidden="true" />
            {pendingTaskCount > 0 && !isTasksOpen && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent-secondary" />
            )}
            <span
              className={`pointer-events-none absolute right-12 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-medium opacity-0 shadow-md transition-opacity group-hover:opacity-100 ${tooltipSurface}`}
            >
              Tasks{pendingTaskCount > 0 ? ` (${pendingTaskCount})` : ''}
            </span>
          </button>

          {/* Sound & Battery */}
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={isSoundOpen}
            aria-label="Sound and battery"
            className={`group relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl transition-colors ${
              isSoundOpen
                ? isDark
                  ? 'bg-white text-[#181C24] shadow-xs'
                  : 'bg-[#242220] text-[#FAF8F4] shadow-xs'
                : `${mutedText} ${hoverItem}`
            }`}
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            {hasActiveSound && !isSoundOpen && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent-secondary" />
            )}
            <span
              className={`pointer-events-none absolute right-12 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-medium opacity-0 shadow-md transition-opacity group-hover:opacity-100 ${tooltipSurface}`}
            >
              Ambience
            </span>
          </button>

          {/* Focus-Locked Room Customization Tools */}
          {!isLockingIn && (
            <>
              <span className={`my-0.5 h-px w-5 ${dividerColor}`} aria-hidden="true" />

              <button
                type="button"
                onClick={onOpenAvatarStudio}
                aria-label="Avatar Styling Studio"
                className={`group relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl transition-colors ${mutedText} ${hoverItem}`}
              >
                <Sparkles className="h-4 w-4 text-accent-primary" aria-hidden="true" />
                <span
                  className={`pointer-events-none absolute right-12 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-medium opacity-0 shadow-md transition-opacity group-hover:opacity-100 ${tooltipSurface}`}
                >
                  Avatar Studio
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenShop}
                aria-label="Room Shop"
                className={`group relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl transition-colors ${mutedText} ${hoverItem}`}
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span
                  className={`pointer-events-none absolute right-12 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-medium opacity-0 shadow-md transition-opacity group-hover:opacity-100 ${tooltipSurface}`}
                >
                  Room Shop
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleEditMode}
                aria-pressed={isEditMode}
                aria-label={isEditMode ? 'Done editing room' : 'Edit room'}
                className={`group relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl transition-colors ${
                  isEditMode
                    ? isDark
                      ? 'bg-white text-[#181C24] shadow-xs'
                      : 'bg-[#242220] text-[#FAF8F4] shadow-xs'
                    : `${mutedText} ${hoverItem}`
                }`}
              >
                <PencilRuler className="h-4 w-4" aria-hidden="true" />
                <span
                  className={`pointer-events-none absolute right-12 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-medium opacity-0 shadow-md transition-opacity group-hover:opacity-100 ${tooltipSurface}`}
                >
                  {isEditMode ? 'Done Editing' : 'Edit Room'}
                </span>
              </button>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
