import { useState } from 'react';
import { Coins, Eye, Glasses, Home, Lock, Maximize2, PawPrint, RotateCcw, ShieldCheck, Sparkles, User, X } from 'lucide-react';
import { CHARACTER_LIST, DEFAULT_ROOM_ID, ROOM_THEME_LIST, isRoomUnlockedForUser } from '../../data/rooms.ts';
import {
  STARTER_ROOM_TIERS,
  computeRoomLevel,
  getNextStarterRoomTier,
  getStarterRoomTierMeta,
} from '../../lib/progression.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import { selectIsAdmin, useAuthStore } from '../../store/useAuthStore.ts';
import { useSessionStore } from '../../store/useSessionStore.ts';
import { DEFAULT_CHARACTER_STYLE, useUserStore } from '../../store/useUserStore.ts';
import type { RoomPreset, RoomThemeId, TimeOfDay } from '../../types/loftin.ts';

type InspectorTab = 'room' | 'avatar' | 'pet';

const INSPECTOR_TABS: readonly { value: InspectorTab; label: string }[] = [
  { value: 'room', label: 'Room' },
  { value: 'avatar', label: 'Avatar' },
  { value: 'pet', label: 'Pet' },
];

const ROOM_TAG_BY_ID: Record<string, string> = {
  starter_room: 'Modular',
  walnut_studio: 'Oak',
  nyc_apartment: 'Loft',
  indo_kos_rain: 'Indo',
};

const SWEATER_SWATCHES: readonly { label: string; tint: string; preview: string }[] = [
  { label: 'Lavender', tint: '#FFFFFF', preview: '#BFA9DC' },
  { label: 'Matcha', tint: '#BFDDC2', preview: '#8EAD92' },
  { label: 'Dusty Rose', tint: '#F2C6CE', preview: '#D99BA7' },
  { label: 'Oat Cream', tint: '#F8EEDB', preview: '#E4D5BC' },
  { label: 'Slate Blue', tint: '#AFC2E6', preview: '#7B92BD' },
];

const HAIR_SWATCHES: readonly { label: string; tint: string; preview: string }[] = [
  { label: 'Chestnut', tint: '#FFFFFF', preview: '#8A5232' },
  { label: 'Espresso', tint: '#846556', preview: '#42281C' },
  { label: 'Honey', tint: '#F2D29B', preview: '#C69554' },
  { label: 'Midnight', tint: '#62626C', preview: '#27262E' },
];

const GLASSES_SWATCHES: readonly { label: string; color: string }[] = [
  { label: 'Lavender', color: '#AE96E3' },
  { label: 'Tortoise', color: '#8C5B3E' },
  { label: 'Rose Gold', color: '#D89A9A' },
  { label: 'Charcoal', color: '#323640' },
];

interface WardrobeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenShop: () => void;
  onOpenAvatarStudio: () => void;
  onNotify: (msg: string) => void;
  timeOfDay: TimeOfDay;
  previewRoomId?: RoomThemeId | null;
  onPreviewRoom?: (roomId: RoomThemeId | null) => void;
}

export function WardrobeModal({
  isOpen,
  onClose,
  onOpenShop,
  onOpenAvatarStudio,
  onNotify,
  timeOfDay,
  previewRoomId = null,
  onPreviewRoom,
}: WardrobeModalProps) {
  const coins = useUserStore((s) => s.coins);
  const characterStyle = useUserStore((s) => s.characterStyle) ?? DEFAULT_CHARACTER_STYLE;
  const setCharacterStyle = useUserStore((s) => s.setCharacterStyle);
  const activePetId = useUserStore((s) => s.activePetId);
  const setActivePetId = useUserStore((s) => s.setActivePetId);
  const ownedItemIds = useUserStore((s) => s.ownedItemIds);
  const unlockedRooms = useUserStore((s) => s.unlockedRooms);
  const starterRoomTier = useUserStore((s) => s.starterRoomTier) ?? 0;
  const roomPreset = useUserStore((s) => s.roomPreset) ?? 'starter';
  const setRoomPreset = useUserStore((s) => s.setRoomPreset);
  const activeRoomId = useUserStore((s) => s.activeRoomId) ?? DEFAULT_ROOM_ID;
  const setActiveRoomId = useUserStore((s) => s.setActiveRoomId);
  const unlockRoom = useUserStore((s) => s.unlockRoom);
  const expandStarterRoom = useUserStore((s) => s.expandStarterRoom);
  const activeCharacterId = useUserStore((s) => s.activeCharacterId) ?? 'anime_girl';
  const setActiveCharacterId = useUserStore((s) => s.setActiveCharacterId);
  const isAdmin = useAuthStore(selectIsAdmin);
  const totalFocusMinutes = useSessionStore((s) =>
    s.sessionLogs.reduce((acc, log) => acc + log.durationMinutes, 0),
  );
  const roomLevel = computeRoomLevel(totalFocusMinutes, ownedItemIds.length);
  const currentTierMeta = getStarterRoomTierMeta(starterRoomTier);
  const nextTierMeta = getNextStarterRoomTier(starterRoomTier);

  const [activeTab, setActiveTab] = useState<InspectorTab>('room');

  if (!isOpen) return null;

  const isDark = isDarkAtmosphere(timeOfDay);
  const sheetClass = isDark ? 'studio-glass-dark' : 'studio-glass-light';
  const mutedText = isDark ? 'text-white/60' : 'text-[#6A655E]';
  const dividerClass = isDark ? 'border-white/12' : 'border-black/8';
  const segWrapClass = isDark ? 'bg-white/10' : 'bg-black/[0.06]';
  const segActiveClass = isDark
    ? 'bg-white text-[#181C24] shadow-xs'
    : 'bg-[#242220] text-[#FAF8F4] shadow-xs';
  const segIdleClass = isDark
    ? 'text-white/75 hover:text-white'
    : 'text-[#5C5750] hover:text-[#242220]';
  const rowIdleClass = isDark
    ? 'border-white/10 bg-white/[0.08] hover:bg-white/[0.14]'
    : 'border-black/[0.07] bg-white/45 hover:bg-white/70';
  const rowActiveClass = isDark
    ? 'border-white/45 bg-white/[0.22]'
    : 'border-[#242220]/35 bg-white/85';
  const iconBtnClass = isDark
    ? 'bg-white/12 text-white/85 hover:bg-white/22'
    : 'bg-black/[0.06] text-[#242220]/80 hover:bg-black/12';

  const canUseCat = roomPreset === 'showcase' || ownedItemIds.includes('pet_cat');
  const canUseShiba = ownedItemIds.includes('pet_shiba');

  const selectedSweaterLabel =
    SWEATER_SWATCHES.find((s) => s.tint === characterStyle.sweaterTint)?.label ?? 'Custom';
  const selectedHairLabel =
    HAIR_SWATCHES.find((s) => s.tint === characterStyle.hairTint)?.label ?? 'Custom';

  const handleRoomMode = (preset: RoomPreset) => {
    setRoomPreset(preset);
    onNotify(
      preset === 'showcase'
        ? 'Showcase studio mode active'
        : 'Minimal starter room preview active',
    );
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-40 bg-transparent"
      role="dialog"
      aria-modal="true"
      aria-label="Studio Inspector"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        className={`animate-studio-sheet fixed bottom-4 right-3 top-14 flex w-[308px] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-[26px] p-4 sm:bottom-5 sm:right-5 sm:top-16 ${sheetClass}`}
      >
        {/* Header */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-[14px] font-semibold tracking-[-0.01em]">
            Studio Inspector
          </h2>
          <div className="flex items-center gap-1.5">
            {activeTab === 'avatar' && (
              <button
                type="button"
                onClick={() => {
                  setCharacterStyle({ ...DEFAULT_CHARACTER_STYLE });
                  onNotify('Character style reset');
                }}
                title="Reset character colors"
                aria-label="Reset character colors"
                className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors ${iconBtnClass}`}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close studio inspector"
              className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors ${iconBtnClass}`}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 3-Way Segmented Pill Bar */}
        <div className={`mb-4 grid grid-cols-3 gap-1 rounded-full p-1 ${segWrapClass}`}>
          {INSPECTOR_TABS.map((tab) => {
            const active = activeTab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setActiveTab(tab.value)}
                aria-pressed={active}
                className={`cursor-pointer rounded-full py-1.5 text-[11px] font-semibold transition-all ${
                  active ? segActiveClass : segIdleClass
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="studio-scroll flex-1 space-y-4 overflow-y-auto pr-0.5 text-xs">
          {activeTab === 'room' && (
            <>
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] ${mutedText}`}>
                    <Home className="h-3 w-3" aria-hidden="true" />
                    <span>Room Theme</span>
                  </p>
                  {isAdmin && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent-secondary/20 px-2 py-0.5 text-[9.5px] font-semibold text-accent-secondary">
                      <ShieldCheck className="h-2.5 w-2.5" aria-hidden="true" />
                      All Unlocked
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  {ROOM_THEME_LIST.map((room) => {
                    const active = activeRoomId === room.id;
                    const isPreviewing = previewRoomId === room.id;
                    const unlocked = isRoomUnlockedForUser(room.id, isAdmin, unlockedRooms);
                    const meetsLevel = isAdmin || roomLevel >= room.requiredLevel;
                    const canAfford = isAdmin || coins >= room.unlockPrice;
                    const tag = ROOM_TAG_BY_ID[room.id] ?? 'Room';
                    return (
                      <div
                        key={room.id}
                        className={`rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                          active
                            ? rowActiveClass
                            : isPreviewing
                              ? 'border-accent-primary/55 bg-accent-primary/14'
                              : rowIdleClass
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (!unlocked) {
                              onPreviewRoom?.(isPreviewing ? null : room.id);
                              return;
                            }
                            onPreviewRoom?.(null);
                            setActiveRoomId(room.id);
                            onNotify(`Switched to ${room.name}`);
                          }}
                          className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[12px] font-semibold">{room.name}</p>
                            <p className={`truncate text-[10px] ${mutedText}`}>
                              {room.subtitle}
                            </p>
                          </div>
                          {unlocked ? (
                            <span className={`shrink-0 text-[10px] font-medium ${active ? '' : mutedText}`}>
                              {active ? 'Active' : tag}
                            </span>
                          ) : (
                            <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${mutedText} ${segWrapClass}`}>
                              <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                              Lv.{room.requiredLevel}
                            </span>
                          )}
                        </button>

                        {!unlocked && (
                          <div className="mt-2 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onPreviewRoom?.(isPreviewing ? null : room.id)}
                              className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[10.5px] font-medium transition-colors ${
                                isPreviewing
                                  ? 'bg-accent-primary text-white'
                                  : `${segWrapClass} ${segIdleClass}`
                              }`}
                            >
                              <Eye className="h-3 w-3" aria-hidden="true" />
                              <span>{isPreviewing ? 'Stop Preview' : 'Preview'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={!meetsLevel || !canAfford}
                              onClick={() => {
                                const ok = unlockRoom(room.id, roomLevel);
                                if (ok) {
                                  onPreviewRoom?.(null);
                                  onNotify(`${room.name} unlocked!`);
                                } else if (!meetsLevel) {
                                  onNotify(`Butuh Room Lv.${room.requiredLevel}`);
                                } else {
                                  onNotify(`Koin belum cukup (${room.unlockPrice})`);
                                }
                              }}
                              className="flex h-7 flex-1 cursor-pointer items-center justify-center gap-1 rounded-full bg-accent-secondary px-2.5 text-[10.5px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              <Coins className="h-3 w-3" aria-hidden="true" />
                              <span className="font-mono">{room.unlockPrice}</span>
                              <span>Unlock</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Starter Room Size Expansion (8x8 -> 10x10 -> 12x12) */}
              <section className={`space-y-2 border-t pt-3.5 ${dividerClass}`}>
                <div className="flex items-center justify-between">
                  <p className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] ${mutedText}`}>
                    <Maximize2 className="h-3 w-3" aria-hidden="true" />
                    <span>Starter Room Size</span>
                  </p>
                  <span className="font-mono text-[10.5px] font-semibold text-accent-primary">
                    {currentTierMeta.cols}x{currentTierMeta.rows}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1">
                  {STARTER_ROOM_TIERS.map((tier) => {
                    const reached = starterRoomTier >= tier.tier;
                    return (
                      <div
                        key={tier.tier}
                        className={`rounded-xl px-2 py-1.5 text-center text-[10px] font-semibold ${
                          reached
                            ? 'bg-accent-secondary/18 text-accent-secondary'
                            : `${segWrapClass} ${mutedText}`
                        }`}
                      >
                        {tier.cols}x{tier.rows}
                      </div>
                    );
                  })}
                </div>

                {nextTierMeta ? (
                  <button
                    type="button"
                    disabled={
                      !isAdmin &&
                      (roomLevel < nextTierMeta.requiredLevel || coins < nextTierMeta.price)
                    }
                    onClick={() => {
                      const ok = expandStarterRoom(roomLevel);
                      if (ok) {
                        onNotify(`Starter Room diperluas ke ${nextTierMeta.cols}x${nextTierMeta.rows}!`);
                      } else if (roomLevel < nextTierMeta.requiredLevel) {
                        onNotify(`Butuh Room Lv.${nextTierMeta.requiredLevel} untuk perluasan`);
                      } else {
                        onNotify(`Koin belum cukup (${nextTierMeta.price})`);
                      }
                    }}
                    className="flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-accent-primary px-3 text-[11px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Maximize2 className="h-3 w-3" aria-hidden="true" />
                    <span>
                      Expand ke {nextTierMeta.cols}x{nextTierMeta.rows}
                    </span>
                    <span className="font-mono">
                      ({isAdmin ? 'Free' : `${nextTierMeta.price} · Lv.${nextTierMeta.requiredLevel}`})
                    </span>
                  </button>
                ) : (
                  <p className={`text-center text-[10.5px] font-medium text-accent-secondary`}>
                    Ukuran maksimal 12x12 tercapai
                  </p>
                )}
              </section>

              {isAdmin && (
                <section className={`space-y-2 border-t pt-3.5 ${dividerClass}`}>
                  <p className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] ${mutedText}`}>
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>Room Mode (Admin)</span>
                  </p>
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => handleRoomMode('showcase')}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                        roomPreset === 'showcase' ? rowActiveClass : rowIdleClass
                      }`}
                    >
                      <div>
                        <p className="text-[12px] font-semibold">Dream Showcase</p>
                        <p className={`text-[10px] ${mutedText}`}>Full decor & Mochi active</p>
                      </div>
                      <span className={`text-[10px] font-medium ${roomPreset === 'showcase' ? '' : mutedText}`}>
                        {roomPreset === 'showcase' ? 'Active' : 'Use'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRoomMode('starter')}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                        roomPreset === 'starter' ? rowActiveClass : rowIdleClass
                      }`}
                    >
                      <div>
                        <p className="text-[12px] font-semibold">Starter Default</p>
                        <p className={`text-[10px] ${mutedText}`}>Minimal room, unlock decor in Shop</p>
                      </div>
                      <span className={`text-[10px] font-medium ${roomPreset === 'starter' ? '' : mutedText}`}>
                        {roomPreset === 'starter' ? 'Active' : 'Use'}
                      </span>
                    </button>
                  </div>
                </section>
              )}
            </>
          )}

          {activeTab === 'avatar' && (
            <>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAvatarStudio();
                }}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#6B7EC2] px-4 py-2.5 text-[12px] font-semibold text-white shadow-sm transition-colors hover:bg-[#5B6EB2]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Full 3D Avatar Studio</span>
              </button>

              <section className="space-y-2">
                <p className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] ${mutedText}`}>
                  <User className="h-3 w-3" aria-hidden="true" />
                  <span>Character</span>
                </p>
                <div className="space-y-1.5">
                  {CHARACTER_LIST.map((char) => {
                    const active = activeCharacterId === char.id;
                    return (
                      <button
                        key={char.id}
                        type="button"
                        onClick={() => {
                          setActiveCharacterId(char.id);
                          onNotify(`Character: ${char.name}`);
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                          active ? rowActiveClass : rowIdleClass
                        }`}
                      >
                        <div>
                          <p className="text-[12px] font-semibold">{char.name}</p>
                          <p className={`text-[10px] ${mutedText}`}>{char.subtitle}</p>
                        </div>
                        <span className={`text-[10px] font-medium ${active ? '' : mutedText}`}>
                          {active ? 'Active' : 'Select'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className={`text-[10px] font-semibold uppercase tracking-[0.06em] ${mutedText}`}>
                    Outfit Tone
                  </p>
                  <span className="text-[10.5px] font-medium">{selectedSweaterLabel}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {SWEATER_SWATCHES.map((swatch) => {
                    const active = characterStyle.sweaterTint === swatch.tint;
                    return (
                      <button
                        key={swatch.label}
                        type="button"
                        title={swatch.label}
                        aria-label={`Sweater ${swatch.label}`}
                        aria-pressed={active}
                        onClick={() => setCharacterStyle({ sweaterTint: swatch.tint })}
                        className={`h-7 w-7 cursor-pointer rounded-full border border-black/15 transition-transform hover:scale-105 ${
                          active
                            ? isDark
                              ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1D222E]'
                              : 'ring-2 ring-[#242220] ring-offset-2 ring-offset-[#F5F1EB]'
                            : ''
                        }`}
                        style={{ backgroundColor: swatch.preview }}
                      />
                    );
                  })}
                </div>
              </section>

              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className={`text-[10px] font-semibold uppercase tracking-[0.06em] ${mutedText}`}>
                    Hair Shade
                  </p>
                  <span className="text-[10.5px] font-medium">{selectedHairLabel}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {HAIR_SWATCHES.map((swatch) => {
                    const active = characterStyle.hairTint === swatch.tint;
                    return (
                      <button
                        key={swatch.label}
                        type="button"
                        title={swatch.label}
                        aria-label={`Hair ${swatch.label}`}
                        aria-pressed={active}
                        onClick={() => setCharacterStyle({ hairTint: swatch.tint })}
                        className={`h-7 w-7 cursor-pointer rounded-full border border-black/15 transition-transform hover:scale-105 ${
                          active
                            ? isDark
                              ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1D222E]'
                              : 'ring-2 ring-[#242220] ring-offset-2 ring-offset-[#F5F1EB]'
                            : ''
                        }`}
                        style={{ backgroundColor: swatch.preview }}
                      />
                    );
                  })}
                </div>
              </section>

              <section className={`space-y-2.5 border-t pt-3.5 ${dividerClass}`}>
                <div className="flex items-center justify-between">
                  <p className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] ${mutedText}`}>
                    <Glasses className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Round Glasses</span>
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setCharacterStyle({ glassesEnabled: !characterStyle.glassesEnabled })
                    }
                    aria-pressed={characterStyle.glassesEnabled}
                    className={`cursor-pointer rounded-full px-3 py-1 text-[10.5px] font-semibold transition-colors ${
                      characterStyle.glassesEnabled ? segActiveClass : `${segWrapClass} ${segIdleClass}`
                    }`}
                  >
                    {characterStyle.glassesEnabled ? 'Wearing' : 'Off'}
                  </button>
                </div>
                {characterStyle.glassesEnabled && (
                  <div className="flex flex-wrap items-center gap-2.5">
                    {GLASSES_SWATCHES.map((swatch) => {
                      const active = characterStyle.glassesColor === swatch.color;
                      return (
                        <button
                          key={swatch.label}
                          type="button"
                          title={swatch.label}
                          aria-label={`Glasses ${swatch.label}`}
                          aria-pressed={active}
                          onClick={() => setCharacterStyle({ glassesColor: swatch.color })}
                          className={`h-6 w-6 cursor-pointer rounded-full border border-black/15 transition-transform hover:scale-105 ${
                            active
                              ? isDark
                                ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1D222E]'
                                : 'ring-2 ring-[#242220] ring-offset-2 ring-offset-[#F5F1EB]'
                              : ''
                          }`}
                          style={{ backgroundColor: swatch.color }}
                        />
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}

          {activeTab === 'pet' && (
            <section className="space-y-2">
              <p className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] ${mutedText}`}>
                <PawPrint className="h-3 w-3" aria-hidden="true" />
                <span>Study Companion</span>
              </p>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (!canUseCat) {
                      onClose();
                      onOpenShop();
                      return;
                    }
                    setActivePetId('pet_cat');
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                    activePetId === 'pet_cat' ? rowActiveClass : rowIdleClass
                  }`}
                >
                  <div>
                    <p className="text-[12px] font-semibold">Mochi Cat</p>
                    <p className={`text-[10px] ${mutedText}`}>Persian 3D · Click pet to interact</p>
                  </div>
                  <span className={`text-[10px] font-medium ${activePetId === 'pet_cat' ? '' : mutedText}`}>
                    {activePetId === 'pet_cat' ? 'Active' : canUseCat ? 'Ready' : 'Shop'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!canUseShiba) {
                      onClose();
                      onOpenShop();
                      return;
                    }
                    setActivePetId('pet_shiba');
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                    activePetId === 'pet_shiba' ? rowActiveClass : rowIdleClass
                  }`}
                >
                  <div>
                    <p className="text-[12px] font-semibold">Kuro Shiba</p>
                    <p className={`text-[10px] ${mutedText}`}>Loyal study pup beside desk</p>
                  </div>
                  <span className={`text-[10px] font-medium ${activePetId === 'pet_shiba' ? '' : mutedText}`}>
                    {activePetId === 'pet_shiba' ? 'Active' : canUseShiba ? 'Ready' : 'Shop'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActivePetId(null)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                    activePetId === null ? rowActiveClass : rowIdleClass
                  }`}
                >
                  <div>
                    <p className="text-[12px] font-semibold">No Pet</p>
                    <p className={`text-[10px] ${mutedText}`}>Quiet solo focus</p>
                  </div>
                  <span className={`text-[10px] font-medium ${activePetId === null ? '' : mutedText}`}>
                    {activePetId === null ? 'Active' : 'Use'}
                  </span>
                </button>
              </div>
            </section>
          )}
        </div>
      </aside>
    </div>
  );
}
