import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Box,
  Clock,
  Coins,
  Grid2x2,
  LampDesk,
  ListTodo,
  LogOut,
  Menu,
  Moon,
  PencilRuler,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  X,
} from 'lucide-react';
import {
  TIME_OF_DAY_OPTIONS,
  TIME_OF_DAY_PRESETS,
  isDarkAtmosphere,
} from '../../lib/timeOfDay.ts';
import { useAuthStore } from '../../store/useAuthStore.ts';
import { useRoomStore } from '../../store/useRoomStore.ts';
import {
  selectIsLockingIn,
  useSessionStore,
} from '../../store/useSessionStore.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { CameraMode, TimeOfDay } from '../../types/loftin.ts';

const CAMERA_OPTIONS: readonly {
  mode: CameraMode;
  label: string;
  Icon: typeof Box;
}[] = [
  { mode: 'isometric', label: 'Isometric', Icon: Box },
  { mode: 'topdown', label: 'Top-Down', Icon: Grid2x2 },
  { mode: 'lockin', label: 'Lock In', Icon: LampDesk },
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
  onOpenWardrobe: () => void;
  onOpenShop: () => void;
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
  onOpenWardrobe,
  onOpenShop,
  onToggleEditMode,
}: TopBarProps) {
  const coins = useUserStore((s) => s.coins);
  const atmosphereLock = useUserStore((s) => s.atmosphereLock);
  const setAtmosphereLock = useUserStore((s) => s.setAtmosphereLock);
  const setFocusCamera = useUserStore((s) => s.setFocusCamera);

  const currentUser = useAuthStore((s) => s.currentUser);
  const logout = useAuthStore((s) => s.logout);
  const isAdmin = currentUser?.role === 'admin';

  const cameraMode = useRoomStore((s) => s.cameraMode);
  const isEditMode = useRoomStore((s) => s.isEditMode);
  const setCameraMode = useRoomStore((s) => s.setCameraMode);

  const isLockingIn = useSessionStore(selectIsLockingIn);
  const pendingTaskCount = useSessionStore(
    (s) => s.tasks.filter((t) => !t.isCompleted).length,
  );

  const [isAtmosphereOpen, setIsAtmosphereOpen] = useState(false);
  const [isCompactMenuOpen, setIsCompactMenuOpen] = useState(false);

  const atmosphereRef = useRef<HTMLDivElement>(null);
  const compactMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (atmosphereRef.current && !atmosphereRef.current.contains(target)) {
        setIsAtmosphereOpen(false);
      }
      if (compactMenuRef.current && !compactMenuRef.current.contains(target)) {
        setIsCompactMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsAtmosphereOpen(false);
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
  const glassClass = isDark
    ? 'bg-[#1B1F29]/74 border border-white/12 text-[#F3EFE6] shadow-md backdrop-blur-lg'
    : 'bg-white/74 border border-black/[0.06] text-[#2C2A29] shadow-md backdrop-blur-lg';
  const mutedTextClass = isDark ? 'text-[#B8B4AE]' : 'text-text-muted';
  const hoverItemClass = isDark ? 'hover:bg-white/10' : 'hover:bg-black/5';

  const ActiveTimeIcon = atmosphereLock ? TIME_ICONS[atmosphereLock] : TIME_ICONS[timeOfDay];
  const atmosphereLabel = atmosphereLock
    ? TIME_OF_DAY_PRESETS[atmosphereLock].label
    : `Auto · ${TIME_OF_DAY_PRESETS[timeOfDay].label}`;

  const handleCameraSelect = (mode: CameraMode) => {
    setCameraMode(mode);
    if (isLockingIn) {
      setFocusCamera(mode);
    }
  };

  const selectAtmosphere = (value: TimeOfDay | null) => {
    setAtmosphereLock(value);
    setIsAtmosphereOpen(false);
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between p-3 sm:p-4">
      {/* Top-Left: Coin Badge + Desktop Camera Switcher / Compact Menu */}
      <div className="pointer-events-auto flex items-center gap-2">
        <div
          className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ${glassClass}`}
          aria-label={isAdmin ? 'Balance: Unlimited admin coins' : `Balance: ${coins} coins`}
        >
          <Coins className="h-4 w-4 text-accent-primary" aria-hidden="true" />
          <span className="font-mono tabular-nums">{isAdmin ? '∞' : coins}</span>
          {isAdmin && (
            <span className="rounded-full bg-accent-secondary/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-accent-secondary">
              Admin
            </span>
          )}
        </div>

        {/* Desktop Camera Switcher (>= 600px) */}
        <nav
          aria-label="Camera angle"
          className={`hidden h-9 items-center gap-0.5 rounded-full p-1 min-[600px]:flex ${glassClass}`}
        >
          {CAMERA_OPTIONS.map(({ mode, label, Icon }) => {
            const isActive = cameraMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => handleCameraSelect(mode)}
                aria-pressed={isActive}
                className={`flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-accent-primary text-white shadow-xs'
                    : `${mutedTextClass} ${hoverItemClass}`
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Compact Menu Toggle (< 600px) */}
        <div ref={compactMenuRef} className="relative min-[600px]:hidden">
          <button
            type="button"
            onClick={() => setIsCompactMenuOpen((open) => !open)}
            aria-expanded={isCompactMenuOpen}
            aria-label="Open menu"
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors ${glassClass}`}
          >
            {isCompactMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {isCompactMenuOpen && (
            <div className={`absolute left-0 top-11 w-56 rounded-2xl p-2 ${glassClass}`}>
              <p className={`px-2 pb-1.5 pt-0.5 text-[11px] font-semibold uppercase tracking-wide ${mutedTextClass}`}>
                Camera
              </p>
              <div className="flex flex-col gap-1">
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
                      className={`flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                        isActive ? 'bg-accent-primary text-white' : hoverItemClass
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              <div className={`my-2 border-t ${isDark ? 'border-white/10' : 'border-black/5'}`} />

              <p className={`px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wide ${mutedTextClass}`}>
                Study Tools
              </p>
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onToggleTasks();
                    setIsCompactMenuOpen(false);
                  }}
                  className={`flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${hoverItemClass}`}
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
                  className={`flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${hoverItemClass}`}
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
                  className={`flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${hoverItemClass}`}
                >
                  <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Study Profile</span>
                </button>
                {!isLockingIn && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenWardrobe();
                        setIsCompactMenuOpen(false);
                      }}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${hoverItemClass}`}
                    >
                      <Shirt className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Style & Pet</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenShop();
                        setIsCompactMenuOpen(false);
                      }}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${hoverItemClass}`}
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
                      className={`flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                        isEditMode ? 'bg-accent-primary text-white' : hoverItemClass
                      }`}
                    >
                      <PencilRuler className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isEditMode ? 'Done Editing' : 'Edit Room'}</span>
                    </button>
                  </>
                )}
              </div>

              <div className={`my-2 border-t ${isDark ? 'border-white/10' : 'border-black/5'}`} />

              <p className={`px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wide ${mutedTextClass}`}>
                Atmosphere
              </p>
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => {
                    selectAtmosphere(null);
                    setIsCompactMenuOpen(false);
                  }}
                  aria-pressed={atmosphereLock === null}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                    atmosphereLock === null
                      ? 'bg-accent-secondary text-white'
                      : hoverItemClass
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Auto (Clock)</span>
                </button>
                {TIME_OF_DAY_OPTIONS.map((option) => {
                  const Icon = TIME_ICONS[option];
                  const isActive = atmosphereLock === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        selectAtmosphere(option);
                        setIsCompactMenuOpen(false);
                      }}
                      aria-pressed={isActive}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                        isActive ? 'bg-accent-primary text-white' : hoverItemClass
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{TIME_OF_DAY_PRESETS[option].label}</span>
                    </button>
                  );
                })}
              </div>

              {currentUser && (
                <>
                  <div className={`my-2 border-t ${isDark ? 'border-white/10' : 'border-black/5'}`} />
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setIsCompactMenuOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium text-danger transition-colors hover:bg-danger/10`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">Logout ({currentUser.displayName})</span>
                    </span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Top-Right: Desktop Study Controls, Focus-Locked Room Tools & Atmosphere (>= 600px) */}
      <div className="pointer-events-auto hidden items-center gap-2 min-[600px]:flex">
        <button
          type="button"
          onClick={onToggleTasks}
          aria-pressed={isTasksOpen}
          className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
            isTasksOpen
              ? 'bg-accent-primary text-white shadow-sm'
              : glassClass
          }`}
        >
          <ListTodo className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tasks</span>
          {pendingTaskCount > 0 && (
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                isTasksOpen
                  ? 'bg-white/20 text-white'
                  : 'bg-accent-secondary/20 text-accent-secondary'
              }`}
            >
              {pendingTaskCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={isSoundOpen}
          aria-label="Ambient sound mixer and battery saver"
          className={`relative flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
            isSoundOpen
              ? 'bg-accent-primary text-white shadow-sm'
              : glassClass
          }`}
        >
          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden xl:inline">Sound</span>
          {hasActiveSound && !isSoundOpen && (
            <span
              className="h-1.5 w-1.5 rounded-full bg-accent-secondary"
              aria-hidden="true"
            />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenProfile}
          className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${glassClass}`}
        >
          <BarChart3 className="h-3.5 w-3.5 text-accent-primary" aria-hidden="true" />
          <span>Profile</span>
        </button>

        {/* Focus Lock: hidden whenever isLockingIn === true */}
        {!isLockingIn && (
          <>
            <button
              type="button"
              onClick={onOpenWardrobe}
              aria-label="Character wardrobe, pet, and room mode"
              className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${glassClass}`}
            >
              <Shirt className="h-3.5 w-3.5 text-accent-primary" aria-hidden="true" />
              <span className="hidden lg:inline">Style</span>
            </button>

            <button
              type="button"
              onClick={onOpenShop}
              className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${glassClass}`}
            >
              <ShoppingBag className="h-3.5 w-3.5 text-accent-primary" aria-hidden="true" />
              <span className="hidden lg:inline">Shop</span>
            </button>

            <button
              type="button"
              onClick={onToggleEditMode}
              aria-pressed={isEditMode}
              className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
                isEditMode
                  ? 'bg-accent-primary text-white shadow-sm'
                  : glassClass
              }`}
            >
              <PencilRuler className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">{isEditMode ? 'Done' : 'Edit'}</span>
            </button>
          </>
        )}

        <div ref={atmosphereRef} className="relative">
          <button
            type="button"
            onClick={() => setIsAtmosphereOpen((open) => !open)}
            aria-expanded={isAtmosphereOpen}
            aria-label="Atmosphere time of day"
            className={`flex h-9 cursor-pointer items-center gap-2 rounded-full px-3 text-xs font-medium transition-colors ${glassClass}`}
          >
            <ActiveTimeIcon
              className={`h-3.5 w-3.5 ${isDark ? 'text-[#FFD28E]' : 'text-accent-primary'}`}
              aria-hidden="true"
            />
            <span>{atmosphereLabel}</span>
          </button>

          {isAtmosphereOpen && (
            <div className={`absolute right-0 top-11 w-44 rounded-2xl p-1.5 ${glassClass}`}>
              <button
                type="button"
                onClick={() => selectAtmosphere(null)}
                aria-pressed={atmosphereLock === null}
                className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                  atmosphereLock === null
                    ? 'bg-accent-secondary text-white'
                    : hoverItemClass
                }`}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Auto (Clock)</span>
              </button>

              <div className={`my-1 border-t ${isDark ? 'border-white/10' : 'border-black/5'}`} />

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
                      isActive ? 'bg-accent-primary text-white' : hoverItemClass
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

        {currentUser && (
          <button
            type="button"
            onClick={logout}
            title={`Signed in as ${currentUser.displayName} (@${currentUser.username}) — click to logout`}
            aria-label={`Logout ${currentUser.displayName}`}
            className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${glassClass}`}
          >
            {isAdmin && (
              <ShieldCheck className="h-3.5 w-3.5 text-accent-secondary" aria-hidden="true" />
            )}
            <span className="hidden max-w-20 truncate xl:inline">
              {currentUser.displayName}
            </span>
            <LogOut className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
          </button>
        )}
      </div>
    </header>
  );
}
