import { useState } from 'react';
import { Coffee, Droplets, Heart, Wind } from 'lucide-react';
import { playPetPurrChime, playSoftSwitchChime } from '../../lib/soundEffects.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { TimeOfDay } from '../../types/loftin.ts';

interface BreakRitualBarProps {
  timeOfDay: TimeOfDay;
  isCoffeeSteaming: boolean;
  onBrewCoffee: () => void;
  onNotify?: (message: string) => void;
}

export function BreakRitualBar({
  timeOfDay,
  isCoffeeSteaming,
  onBrewCoffee,
  onNotify,
}: BreakRitualBarProps) {
  const activePetId = useUserStore((s) => s.activePetId);
  const [hydrated, setHydrated] = useState(false);
  const [breathing, setBreathing] = useState(false);

  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark ? 'studio-glass-dark' : 'studio-glass-light';
  const mutedTextClass = isDark ? 'text-white/68' : 'text-[#5C5750]';
  const hoverItemClass = isDark ? 'hover:bg-white/14' : 'hover:bg-black/8';

  const petName = activePetId === 'pet_shiba' ? 'Kuro' : 'Mochi';

  return (
    <div
      role="region"
      aria-label="Break rituals"
      className={`animate-loftin-in pointer-events-auto flex max-w-[calc(100vw-1.5rem)] flex-wrap items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] ${glassClass}`}
    >
      <button
        type="button"
        onClick={() => {
          playSoftSwitchChime();
          onBrewCoffee();
        }}
        className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 font-medium transition-colors ${
          isCoffeeSteaming
            ? 'bg-accent-primary text-white'
            : `${mutedTextClass} ${hoverItemClass}`
        }`}
      >
        <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{isCoffeeSteaming ? 'Warm Coffee' : 'Brew Coffee'}</span>
      </button>

      <button
        type="button"
        onClick={() => {
          const next = !hydrated;
          setHydrated(next);
          if (next) {
            onNotify?.('Hydrated & shoulders relaxed');
          }
        }}
        className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 font-medium transition-colors ${
          hydrated
            ? 'bg-accent-secondary text-white'
            : `${mutedTextClass} ${hoverItemClass}`
        }`}
      >
        <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{hydrated ? 'Refreshed ✓' : 'Drink & Stretch'}</span>
      </button>

      {activePetId ? (
        <button
          type="button"
          onClick={() => {
            playPetPurrChime();
            onNotify?.(`${petName} loves the pets!`);
          }}
          className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 font-medium transition-colors ${mutedTextClass} ${hoverItemClass}`}
        >
          <Heart className="h-3.5 w-3.5 text-accent-primary" aria-hidden="true" />
          <span>Pet {petName}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setBreathing((b) => !b)}
          className={`flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 font-medium transition-colors ${
            breathing
              ? 'bg-accent-secondary/20 text-accent-secondary'
              : `${mutedTextClass} ${hoverItemClass}`
          }`}
        >
          <Wind className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{breathing ? 'Inhale 4s · Hold 4s · Exhale 4s' : 'Breathe 4-4-4'}</span>
        </button>
      )}
    </div>
  );
}
