import { Glasses, Home, Lock, PawPrint, RotateCcw, ShieldCheck, Shirt, Sparkles, User, X } from 'lucide-react';
import { CHARACTER_LIST, DEFAULT_ROOM_ID, ROOM_THEME_LIST, isRoomUnlockedForUser } from '../../data/rooms.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import { selectIsAdmin, useAuthStore } from '../../store/useAuthStore.ts';
import { DEFAULT_CHARACTER_STYLE, useUserStore } from '../../store/useUserStore.ts';
import type { RoomPreset, TimeOfDay } from '../../types/loftin.ts';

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
  onNotify: (msg: string) => void;
  timeOfDay: TimeOfDay;
}

export function WardrobeModal({
  isOpen,
  onClose,
  onOpenShop,
  onNotify,
  timeOfDay,
}: WardrobeModalProps) {
  const characterStyle = useUserStore((s) => s.characterStyle) ?? DEFAULT_CHARACTER_STYLE;
  const setCharacterStyle = useUserStore((s) => s.setCharacterStyle);
  const activePetId = useUserStore((s) => s.activePetId);
  const setActivePetId = useUserStore((s) => s.setActivePetId);
  const ownedItemIds = useUserStore((s) => s.ownedItemIds);
  const roomPreset = useUserStore((s) => s.roomPreset) ?? 'starter';
  const setRoomPreset = useUserStore((s) => s.setRoomPreset);
  const activeRoomId = useUserStore((s) => s.activeRoomId) ?? DEFAULT_ROOM_ID;
  const setActiveRoomId = useUserStore((s) => s.setActiveRoomId);
  const activeCharacterId = useUserStore((s) => s.activeCharacterId) ?? 'anime_girl';
  const setActiveCharacterId = useUserStore((s) => s.setActiveCharacterId);
  const isAdmin = useAuthStore(selectIsAdmin);

  if (!isOpen) return null;

  const isDark = isDarkAtmosphere(timeOfDay);
  const cardClass = isDark
    ? 'bg-[#1D212B]/96 border border-white/12 text-[#F3EFE6] shadow-2xl'
    : 'bg-[#FBF9F6]/97 border border-black/8 text-[#2C2A29] shadow-2xl';
  const subtleClass = isDark ? 'bg-white/6 border border-white/10' : 'bg-black/[0.03] border border-black/6';
  const mutedText = isDark ? 'text-[#B8B4AE]' : 'text-text-muted';

  const canUseCat = roomPreset === 'showcase' || ownedItemIds.includes('pet_cat');
  const canUseShiba = ownedItemIds.includes('pet_shiba');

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
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/35 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Character wardrobe, pet, and room mode"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`animate-loftin-in flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-3xl ${cardClass}`}>
        <div className="flex items-center justify-between border-b border-current/8 px-5 py-4">
          <div className="flex items-center gap-2">
            <Shirt className="h-4 w-4 text-accent-primary" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Style, Pet & Room Mode</h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setCharacterStyle({ ...DEFAULT_CHARACTER_STYLE });
                onNotify('Character style reset');
              }}
              title="Reset character colors"
              className={`flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium transition-colors ${mutedText} hover:bg-current/10`}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close wardrobe"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full hover:bg-current/10"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 text-xs">
          {/* Room Theme Switcher (Starter Default + Locked Premium Themes) */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <p className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide ${mutedText}`}>
                <Home className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Room Theme</span>
              </p>
              {isAdmin && (
                <span className="inline-flex items-center gap-1 rounded-full bg-accent-secondary/15 px-2 py-0.5 text-[10px] font-semibold text-accent-secondary">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  All Unlocked
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {ROOM_THEME_LIST.map((room) => {
                const active = activeRoomId === room.id;
                const unlocked = isRoomUnlockedForUser(room.id, isAdmin);
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => {
                      if (!unlocked) {
                        onNotify(`${room.name} terkunci — khusus akun Admin`);
                        return;
                      }
                      setActiveRoomId(room.id);
                      onNotify(`Switched to ${room.name}`);
                    }}
                    className={`flex cursor-pointer flex-col items-start gap-0.5 rounded-2xl p-3 text-left transition-all ${
                      active
                        ? 'ring-2 ring-accent-primary bg-accent-primary/12'
                        : unlocked
                          ? `${subtleClass} hover:bg-current/8`
                          : `${subtleClass} opacity-60 hover:opacity-75`
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="truncate font-semibold">{room.name}</span>
                      {!unlocked && (
                        <span className={`inline-flex shrink-0 items-center gap-0.5 rounded-full bg-current/10 px-1.5 py-0.5 text-[9px] font-semibold ${mutedText}`}>
                          <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                          Locked
                        </span>
                      )}
                    </div>
                    <span className={`text-[10px] leading-snug ${mutedText}`}>
                      {room.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Character Switcher (Anime Girl vs NYC Creator) */}
          <section className="space-y-2">
            <p className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide ${mutedText}`}>
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Character</span>
            </p>
            <div className="grid grid-cols-2 gap-2">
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
                    className={`flex cursor-pointer flex-col items-start gap-0.5 rounded-2xl p-2.5 text-left transition-all ${
                      active
                        ? 'ring-2 ring-accent-primary bg-accent-primary/12'
                        : `${subtleClass} hover:bg-current/8`
                    }`}
                  >
                    <span className="font-semibold">{char.name}</span>
                    <span className={`text-[10px] ${mutedText}`}>{char.subtitle}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Sweater Color */}
          <section className="space-y-2">
            <p className={`text-[11px] font-semibold uppercase tracking-wide ${mutedText}`}>
              Chunky Knit Sweater
            </p>
            <div className="grid grid-cols-5 gap-2">
              {SWEATER_SWATCHES.map((swatch) => {
                const active = characterStyle.sweaterTint === swatch.tint;
                return (
                  <button
                    key={swatch.label}
                    type="button"
                    onClick={() => setCharacterStyle({ sweaterTint: swatch.tint })}
                    className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl p-2 transition-all ${
                      active
                        ? 'ring-2 ring-accent-primary bg-accent-primary/12'
                        : `${subtleClass} hover:bg-current/8`
                    }`}
                  >
                    <span
                      className="h-6 w-6 rounded-full border border-black/15 shadow-xs"
                      style={{ backgroundColor: swatch.preview }}
                    />
                    <span className="truncate text-[10px] font-medium">{swatch.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Hair Color */}
          <section className="space-y-2">
            <p className={`text-[11px] font-semibold uppercase tracking-wide ${mutedText}`}>
              Hair Shade
            </p>
            <div className="grid grid-cols-4 gap-2">
              {HAIR_SWATCHES.map((swatch) => {
                const active = characterStyle.hairTint === swatch.tint;
                return (
                  <button
                    key={swatch.label}
                    type="button"
                    onClick={() => setCharacterStyle({ hairTint: swatch.tint })}
                    className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl p-2 transition-all ${
                      active
                        ? 'ring-2 ring-accent-primary bg-accent-primary/12'
                        : `${subtleClass} hover:bg-current/8`
                    }`}
                  >
                    <span
                      className="h-6 w-6 rounded-full border border-black/15 shadow-xs"
                      style={{ backgroundColor: swatch.preview }}
                    />
                    <span className="text-[10px] font-medium">{swatch.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Glasses Toggle + Frame Color */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <p className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide ${mutedText}`}>
                <Glasses className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Round Glasses</span>
              </p>
              <button
                type="button"
                onClick={() =>
                  setCharacterStyle({ glassesEnabled: !characterStyle.glassesEnabled })
                }
                aria-pressed={characterStyle.glassesEnabled}
                className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                  characterStyle.glassesEnabled
                    ? 'bg-accent-secondary text-white'
                    : subtleClass
                }`}
              >
                {characterStyle.glassesEnabled ? 'Wearing' : 'Off'}
              </button>
            </div>
            {characterStyle.glassesEnabled && (
              <div className="grid grid-cols-4 gap-2">
                {GLASSES_SWATCHES.map((swatch) => {
                  const active = characterStyle.glassesColor === swatch.color;
                  return (
                    <button
                      key={swatch.label}
                      type="button"
                      onClick={() => setCharacterStyle({ glassesColor: swatch.color })}
                      className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-1.5 transition-all ${
                        active
                          ? 'ring-2 ring-accent-primary bg-accent-primary/12 font-semibold'
                          : `${subtleClass} hover:bg-current/8`
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: swatch.color }}
                      />
                      <span className="text-[10px]">{swatch.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Study Pet Switcher */}
          <section className="space-y-2">
            <p className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide ${mutedText}`}>
              <PawPrint className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Study Companion (Click pet to interact!)</span>
            </p>
            <div className="grid grid-cols-3 gap-2">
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
                className={`flex cursor-pointer flex-col items-center gap-1 rounded-2xl p-2.5 text-center transition-all ${
                  activePetId === 'pet_cat'
                    ? 'ring-2 ring-accent-primary bg-accent-primary/12 font-semibold'
                    : `${subtleClass} hover:bg-current/8`
                }`}
              >
                <span>Mochi Cat</span>
                <span className={`text-[10px] ${mutedText}`}>
                  {canUseCat ? 'Persian 3D' : 'Unlock in Shop'}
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
                className={`flex cursor-pointer flex-col items-center gap-1 rounded-2xl p-2.5 text-center transition-all ${
                  activePetId === 'pet_shiba'
                    ? 'ring-2 ring-accent-primary bg-accent-primary/12 font-semibold'
                    : `${subtleClass} hover:bg-current/8`
                }`}
              >
                <span>Kuro Shiba</span>
                <span className={`text-[10px] ${mutedText}`}>
                  {canUseShiba ? 'Ready' : 'Unlock in Shop'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActivePetId(null)}
                className={`flex cursor-pointer flex-col items-center gap-1 rounded-2xl p-2.5 text-center transition-all ${
                  activePetId === null
                    ? 'ring-2 ring-accent-primary bg-accent-primary/12 font-semibold'
                    : `${subtleClass} hover:bg-current/8`
                }`}
              >
                <span>No Pet</span>
                <span className={`text-[10px] ${mutedText}`}>Solo focus</span>
              </button>
            </div>
          </section>

          {/* Room Preset Mode (Admin only: Showcase vs Starter) */}
          {isAdmin && (
            <section className="space-y-2 border-t border-current/10 pt-4">
              <p className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide ${mutedText}`}>
                <Home className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Room Mode (Admin)</span>
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleRoomMode('showcase')}
                  className={`flex cursor-pointer flex-col items-start gap-0.5 rounded-2xl p-3 text-left transition-all ${
                    roomPreset === 'showcase'
                      ? 'ring-2 ring-accent-primary bg-accent-primary/12'
                      : `${subtleClass} hover:bg-current/8`
                  }`}
                >
                  <span className="flex items-center gap-1 font-semibold">
                    <Sparkles className="h-3.5 w-3.5 text-accent-primary" aria-hidden="true" />
                    Dream Showcase
                  </span>
                  <span className={`text-[10px] ${mutedText}`}>
                    Full custom studio & Mochi active
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRoomMode('starter')}
                  className={`flex cursor-pointer flex-col items-start gap-0.5 rounded-2xl p-3 text-left transition-all ${
                    roomPreset === 'starter'
                      ? 'ring-2 ring-accent-secondary bg-accent-secondary/14'
                      : `${subtleClass} hover:bg-current/8`
                  }`}
                >
                  <span className="font-semibold">Starter Default</span>
                  <span className={`text-[10px] ${mutedText}`}>
                    Minimal room, unlock decor in Shop
                  </span>
                </button>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
