import { useEffect, useRef, useState } from 'react';
import {
  BatteryCharging,
  CloudRain,
  Flower2,
  Grid3x3,
  Snowflake,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import { PIXEL_MODE_ITEM_ID } from '../../data/catalog.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import {
  selectIsLockingIn,
  useSessionStore,
} from '../../store/useSessionStore.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { TimeOfDay } from '../../types/loftin.ts';

type SoundChannelId = 'rain' | 'brown' | 'white' | 'snow' | 'petals';

type ChannelVolumes = Record<SoundChannelId, number>;

interface AudioEngine {
  ctx: AudioContext;
  gains: Record<SoundChannelId, GainNode>;
}

const CHANNEL_CONFIG: readonly {
  id: SoundChannelId;
  label: string;
  hint: string;
  maxGain: number;
  requiredOwnedId?: string;
  Icon: typeof CloudRain;
}[] = [
  { id: 'rain', label: 'Window Rain', hint: 'Soft steady rainfall', maxGain: 0.34, Icon: CloudRain },
  { id: 'brown', label: 'Brown Noise', hint: 'Deep warm low-end hum', maxGain: 0.42, Icon: Waves },
  { id: 'white', label: 'White Noise', hint: 'Airy focus static', maxGain: 0.18, Icon: Wind },
  {
    id: 'snow',
    label: 'Winter Wind',
    hint: 'Cozy snowfall breeze',
    maxGain: 0.28,
    requiredOwnedId: 'weather_snow',
    Icon: Snowflake,
  },
  {
    id: 'petals',
    label: 'Sakura Breeze',
    hint: 'Gentle spring wind',
    maxGain: 0.24,
    requiredOwnedId: 'weather_petals',
    Icon: Flower2,
  },
];

function createNoiseBuffer(
  ctx: AudioContext,
  type: SoundChannelId,
  durationSec = 4,
): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'brown') {
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = Math.max(-1, Math.min(1, lastOut * 3.4));
      } else {
        data[i] = white;
      }
    }
  }
  return buffer;
}

function initAudioEngine(): AudioEngine | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  const gains = {} as Record<SoundChannelId, GainNode>;

  // Rain channel: bandpass + warm lowpass + slow subtle amplitude LFO
  const rainSource = ctx.createBufferSource();
  rainSource.buffer = createNoiseBuffer(ctx, 'rain', 4);
  rainSource.loop = true;

  const rainBand = ctx.createBiquadFilter();
  rainBand.type = 'bandpass';
  rainBand.frequency.value = 980;
  rainBand.Q.value = 0.65;

  const rainLowpass = ctx.createBiquadFilter();
  rainLowpass.type = 'lowpass';
  rainLowpass.frequency.value = 2600;

  const rainModGain = ctx.createGain();
  rainModGain.gain.value = 0.85;

  const rainLfo = ctx.createOscillator();
  rainLfo.type = 'sine';
  rainLfo.frequency.value = 0.18;
  const rainLfoDepth = ctx.createGain();
  rainLfoDepth.gain.value = 0.14;
  rainLfo.connect(rainLfoDepth);
  rainLfoDepth.connect(rainModGain.gain);
  rainLfo.start();

  const rainGain = ctx.createGain();
  rainGain.gain.value = 0;

  rainSource.connect(rainBand);
  rainBand.connect(rainLowpass);
  rainLowpass.connect(rainModGain);
  rainModGain.connect(rainGain);
  rainGain.connect(ctx.destination);
  rainSource.start();
  gains.rain = rainGain;

  // Brown noise channel: warm lowpass
  const brownSource = ctx.createBufferSource();
  brownSource.buffer = createNoiseBuffer(ctx, 'brown', 5);
  brownSource.loop = true;

  const brownLowpass = ctx.createBiquadFilter();
  brownLowpass.type = 'lowpass';
  brownLowpass.frequency.value = 420;

  const brownGain = ctx.createGain();
  brownGain.gain.value = 0;

  brownSource.connect(brownLowpass);
  brownLowpass.connect(brownGain);
  brownGain.connect(ctx.destination);
  brownSource.start();
  gains.brown = brownGain;

  // White noise channel: softened high end
  const whiteSource = ctx.createBufferSource();
  whiteSource.buffer = createNoiseBuffer(ctx, 'white', 4);
  whiteSource.loop = true;

  const whiteLowpass = ctx.createBiquadFilter();
  whiteLowpass.type = 'lowpass';
  whiteLowpass.frequency.value = 5200;

  const whiteGain = ctx.createGain();
  whiteGain.gain.value = 0;

  whiteSource.connect(whiteLowpass);
  whiteLowpass.connect(whiteGain);
  whiteGain.connect(ctx.destination);
  whiteSource.start();
  gains.white = whiteGain;

  // Winter wind channel (snow weather): sweeping low-mid bandpass
  const snowSource = ctx.createBufferSource();
  snowSource.buffer = createNoiseBuffer(ctx, 'brown', 5);
  snowSource.loop = true;

  const snowBand = ctx.createBiquadFilter();
  snowBand.type = 'bandpass';
  snowBand.frequency.value = 520;
  snowBand.Q.value = 1.6;

  const snowLfo = ctx.createOscillator();
  snowLfo.type = 'sine';
  snowLfo.frequency.value = 0.12;
  const snowLfoDepth = ctx.createGain();
  snowLfoDepth.gain.value = 180;
  snowLfo.connect(snowLfoDepth);
  snowLfoDepth.connect(snowBand.frequency);
  snowLfo.start();

  const snowGain = ctx.createGain();
  snowGain.gain.value = 0;

  snowSource.connect(snowBand);
  snowBand.connect(snowGain);
  snowGain.connect(ctx.destination);
  snowSource.start();
  gains.snow = snowGain;

  // Sakura breeze channel (petals weather): gentle airy high-mid rustle
  const petalsSource = ctx.createBufferSource();
  petalsSource.buffer = createNoiseBuffer(ctx, 'white', 4);
  petalsSource.loop = true;

  const petalsBand = ctx.createBiquadFilter();
  petalsBand.type = 'bandpass';
  petalsBand.frequency.value = 1450;
  petalsBand.Q.value = 1.2;

  const petalsGain = ctx.createGain();
  petalsGain.gain.value = 0;

  petalsSource.connect(petalsBand);
  petalsBand.connect(petalsGain);
  petalsGain.connect(ctx.destination);
  petalsSource.start();
  gains.petals = petalsGain;

  return { ctx, gains };
}

interface SoundMixerProps {
  isOpen: boolean;
  onClose: () => void;
  timeOfDay: TimeOfDay;
  onActiveChange?: (hasActiveSound: boolean) => void;
}

export function SoundMixer({
  isOpen,
  onClose,
  timeOfDay,
  onActiveChange,
}: SoundMixerProps) {
  const batterySaver = useUserStore((s) => s.batterySaver);
  const toggleBatterySaver = useUserStore((s) => s.toggleBatterySaver);
  const ownedItemIds = useUserStore((s) => s.ownedItemIds);
  const renderStyle = useUserStore((s) => s.renderStyle);
  const setRenderStyle = useUserStore((s) => s.setRenderStyle);
  const isLockingIn = useSessionStore(selectIsLockingIn);

  const [volumes, setVolumes] = useState<ChannelVolumes>({
    rain: 0,
    brown: 0,
    white: 0,
    snow: 0,
    petals: 0,
  });

  const engineRef = useRef<AudioEngine | null>(null);

  const hasActiveSound = Object.values(volumes).some((v) => v > 0);
  const ownsPixelMode = ownedItemIds.includes(PIXEL_MODE_ITEM_ID);
  const visibleChannels = CHANNEL_CONFIG.filter(
    (ch) => !ch.requiredOwnedId || ownedItemIds.includes(ch.requiredOwnedId),
  );

  useEffect(() => {
    onActiveChange?.(hasActiveSound);
  }, [hasActiveSound, onActiveChange]);

  // Apply volume updates smoothly and suspend AudioContext when silent.
  useEffect(() => {
    if (!hasActiveSound) {
      const engine = engineRef.current;
      if (engine) {
        const now = engine.ctx.currentTime;
        for (const ch of CHANNEL_CONFIG) {
          engine.gains[ch.id].gain.setTargetAtTime(0, now, 0.08);
        }
        if (engine.ctx.state === 'running') {
          void engine.ctx.suspend();
        }
      }
      return;
    }

    if (!engineRef.current) {
      engineRef.current = initAudioEngine();
    }
    const engine = engineRef.current;
    if (!engine) return;

    if (engine.ctx.state === 'suspended') {
      void engine.ctx.resume();
    }

    const now = engine.ctx.currentTime;
    for (const ch of CHANNEL_CONFIG) {
      const targetGain = (volumes[ch.id] / 100) * ch.maxGain;
      engine.gains[ch.id].gain.setTargetAtTime(targetGain, now, 0.08);
    }
  }, [hasActiveSound, volumes]);

  // Clean up Web Audio context on unmount.
  useEffect(() => {
    return () => {
      if (engineRef.current) {
        void engineRef.current.ctx.close();
        engineRef.current = null;
      }
    };
  }, []);

  if (!isOpen) return null;

  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark
    ? 'bg-[#1E222B]/88 border border-white/10 text-[#F3EFE6] shadow-md backdrop-blur-md'
    : 'bg-white/88 border border-black/5 text-[#2C2A29] shadow-md backdrop-blur-md';
  const mutedTextClass = isDark ? 'text-[#B8B4AE]' : 'text-text-muted';
  const cardBgClass = isDark ? 'bg-white/5' : 'bg-black/[0.03]';
  const hoverItemClass = isDark ? 'hover:bg-white/10' : 'hover:bg-black/5';

  const setChannelVolume = (id: SoundChannelId, value: number) => {
    setVolumes((prev) => ({ ...prev, [id]: Math.max(0, Math.min(100, value)) }));
  };

  const toggleChannel = (id: SoundChannelId) => {
    setVolumes((prev) => ({ ...prev, [id]: prev[id] > 0 ? 0 : 45 }));
  };

  const muteAll = () => {
    setVolumes({ rain: 0, brown: 0, white: 0, snow: 0, petals: 0 });
  };

  const activeFps = batterySaver || isLockingIn ? 28 : 60;

  return (
    <aside
      aria-label="Ambient sound mixer and performance settings"
      className={`animate-loftin-in pointer-events-auto fixed right-3 top-14 z-30 w-76 max-w-[calc(100vw-1.5rem)] rounded-2xl p-4 sm:right-4 sm:top-16 ${glassClass}`}
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-accent-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold">Ambient Sound</h2>
        </div>

        <div className="flex items-center gap-1">
          {hasActiveSound && (
            <button
              type="button"
              onClick={muteAll}
              className={`flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${mutedTextClass} ${hoverItemClass}`}
            >
              <VolumeX className="h-3 w-3" aria-hidden="true" />
              <span>Mute</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sound mixer"
            className={`cursor-pointer rounded-full p-1 ${mutedTextClass} ${hoverItemClass}`}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Procedural Sound Channels */}
      <div className="max-h-60 space-y-2.5 overflow-y-auto pr-0.5">
        {visibleChannels.map(({ id, label, hint, Icon }) => {
          const vol = volumes[id];
          const active = vol > 0;
          return (
            <div key={id} className={`rounded-xl p-2.5 ${cardBgClass}`}>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleChannel(id)}
                  className="flex cursor-pointer items-center gap-2 text-left"
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full transition-colors ${
                      active
                        ? 'bg-accent-primary text-white'
                        : isDark
                          ? 'bg-white/10 text-[#B8B4AE]'
                          : 'bg-black/5 text-text-muted'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold leading-tight">{label}</p>
                    <p className={`text-[10px] ${mutedTextClass}`}>{hint}</p>
                  </div>
                </button>
                <span className={`font-mono text-[11px] tabular-nums ${mutedTextClass}`}>
                  {vol}%
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={100}
                value={vol}
                aria-label={`${label} volume`}
                onChange={(e) => setChannelVolume(id, Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-[#D96B43]"
              />
            </div>
          );
        })}
      </div>

      <div className={`my-3 border-t ${isDark ? 'border-white/10' : 'border-black/5'}`} />

      {/* Battery Saver & Adaptive FPS */}
      <div className={`flex items-center justify-between gap-3 rounded-xl p-2.5 ${cardBgClass}`}>
        <div className="flex items-center gap-2">
          <BatteryCharging
            className={`h-4 w-4 ${batterySaver ? 'text-accent-secondary' : mutedTextClass}`}
            aria-hidden="true"
          />
          <div>
            <p className="text-xs font-semibold leading-tight">Battery Saver</p>
            <p className={`text-[10px] ${mutedTextClass}`}>
              {activeFps} FPS {isLockingIn && !batterySaver ? '(Lock In eco)' : '• DPR cap 1x'}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={batterySaver}
          onClick={toggleBatterySaver}
          className={`relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors ${
            batterySaver
              ? 'bg-accent-secondary'
              : isDark
                ? 'bg-white/20'
                : 'bg-black/15'
          }`}
        >
          <span
            className={`block h-4 w-4 translate-y-0.5 rounded-full bg-white shadow-xs transition-transform ${
              batterySaver ? 'translate-x-4.5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      {/* Pixel Mode Quick Toggle (once owned in Shop) */}
      {ownsPixelMode && (
        <div className={`mt-2 flex items-center justify-between gap-3 rounded-xl p-2.5 ${cardBgClass}`}>
          <div className="flex items-center gap-2">
            <Grid3x3
              className={`h-4 w-4 ${renderStyle === 'pixel' ? 'text-accent-primary' : mutedTextClass}`}
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-semibold leading-tight">Pixel Mode</p>
              <p className={`text-[10px] ${mutedTextClass}`}>Low-res 3D, sharp HUD</p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={renderStyle === 'pixel'}
            onClick={() => setRenderStyle(renderStyle === 'pixel' ? 'flat3d' : 'pixel')}
            className={`relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors ${
              renderStyle === 'pixel'
                ? 'bg-accent-primary'
                : isDark
                  ? 'bg-white/20'
                  : 'bg-black/15'
            }`}
          >
            <span
              className={`block h-4 w-4 translate-y-0.5 rounded-full bg-white shadow-xs transition-transform ${
                renderStyle === 'pixel' ? 'translate-x-4.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      )}
    </aside>
  );
}
