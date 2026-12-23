import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Clock,
  Coins,
  Grid2x2,
  LampDesk,
  Menu,
  Moon,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import {
  TIME_OF_DAY_OPTIONS,
  TIME_OF_DAY_PRESETS,
  isDarkAtmosphere,
} from '../../lib/timeOfDay.ts';
import { useRoomStore } from '../../store/useRoomStore.ts';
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
}

export function TopBar({ timeOfDay }: TopBarProps) {
  const coins = useUserStore((s) => s.coins);
  const atmosphereLock = useUserStore((s) => s.atmosphereLock);
  const setAtmosphereLock = useUserStore((s) => s.setAtmosphereLock);
  const cameraMode = useRoomStore((s) => s.cameraMode);
  const setCameraMode = useRoomStore((s) => s.setCameraMode);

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
    ? 'bg-[#1E222B]/78 border border-white/10 text-[#F3EFE6] shadow-sm backdrop-blur-md'
    : 'bg-white/80 border border-black/5 text-[#2C2A29] shadow-sm backdrop-blur-md';
  const mutedTextClass = isDark ? 'text-[#B8B4AE]' : 'text-text-muted';
  const hoverItemClass = isDark ? 'hover:bg-white/10' : 'hover:bg-black/5';

  const ActiveTimeIcon = atmosphereLock ? TIME_ICONS[atmosphereLock] : TIME_ICONS[timeOfDay];
  const atmosphereLabel = atmosphereLock
    ? TIME_OF_DAY_PRESETS[atmosphereLock].label
    : 'Auto';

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
          aria-label={`Balance: ${coins} coins`}
        >
          <Coins className="h-4 w-4 text-accent-primary" aria-hidden="true" />
          <span className="font-mono tabular-nums">{coins}</span>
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
                onClick={() => setCameraMode(mode)}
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
            aria-label="Open view and atmosphere menu"
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors ${glassClass}`}
          >
            {isCompactMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {isCompactMenuOpen && (
            <div
              className={`absolute left-0 top-11 w-56 rounded-2xl p-2 ${glassClass}`}
            >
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
                        setCameraMode(mode);
                        setIsCompactMenuOpen(false);
                      }}
                      aria-pressed={isActive}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                        isActive
                          ? 'bg-accent-primary text-white'
                          : hoverItemClass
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
                        isActive
                          ? 'bg-accent-primary text-white'
                          : hoverItemClass
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{TIME_OF_DAY_PRESETS[option].label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Top-Right: Desktop Atmosphere Lock Selector (>= 600px) */}
      <div ref={atmosphereRef} className="pointer-events-auto relative hidden min-[600px]:block">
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
                    isActive
                      ? 'bg-accent-primary text-white'
                      : hoverItemClass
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
    </header>
  );
}
