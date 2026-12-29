import { useEffect, useRef, useState } from 'react';
import {
  BatteryCharging,
  Bell,
  CloudRain,
  Disc3,
  Flower2,
  Grid3x3,
  Music2,
  Snowflake,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import { PIXEL_MODE_ITEM_ID } from '../../data/catalog.ts';
import {
  buildSpotifyEmbedUrl,
  loadSavedSpotifyLinks,
  removeCustomSpotifyLink,
  saveCustomSpotifyLink,
  type SpotifyTrackRef,
} from '../../lib/spotify.ts';
import { isDarkAtmosphere } from '../../lib/timeOfDay.ts';
import {
  getNotificationPermission,
  isNotificationSupported,
  requestNotificationPermission,
} from '../../services/notifications.ts';
import {
  selectIsLockingIn,
  useSessionStore,
} from '../../store/useSessionStore.ts';
import { useUserStore } from '../../store/useUserStore.ts';
import type { PixelPreset, PixelScale, TimeOfDay } from '../../types/loftin.ts';
import { SpotifyPanel } from './SpotifyPanel.tsx';

type SoundChannelId = 'lofi' | 'rain' | 'brown' | 'white' | 'snow' | 'petals';

type ChannelVolumes = Record<SoundChannelId, number>;

interface AudioEngine {
  ctx: AudioContext;
  gains: Record<SoundChannelId, GainNode>;
  stopLofiTimer: () => void;
}

const SOUND_PRESETS: readonly { label: string; volumes: Partial<ChannelVolumes> }[] = [
  { label: 'Rainy Night', volumes: { lofi: 45, rain: 55, brown: 20, white: 0, snow: 0, petals: 0 } },
  { label: 'Warm Café', volumes: { lofi: 60, brown: 30, rain: 0, white: 0, snow: 0, petals: 0 } },
  { label: 'Deep Focus', volumes: { brown: 50, white: 15, lofi: 0, rain: 0, snow: 0, petals: 0 } },
];

const CHANNEL_CONFIG: readonly {
  id: SoundChannelId;
  label: string;
  hint: string;
  maxGain: number;
  requiredOwnedId?: string;
  Icon: typeof CloudRain;
}[] = [
  { id: 'lofi', label: 'Cozy Lofi Chords', hint: 'Warm Rhodes-style focus loop', maxGain: 0.22, Icon: Music2 },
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

  // Generative Cozy Lofi Rhodes Chords (Fmaj7 -> Em7 -> Dm7 -> Cmaj7)
  const lofiGain = ctx.createGain();
  lofiGain.gain.value = 0;
  const lofiFilter = ctx.createBiquadFilter();
  lofiFilter.type = 'lowpass';
  lofiFilter.frequency.value = 1150;
  lofiFilter.connect(lofiGain);
  lofiGain.connect(ctx.destination);
  gains.lofi = lofiGain;

  const chords: readonly number[][] = [
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [164.81, 196.0, 246.94, 293.66], // Em7
    [146.83, 174.61, 220.0, 261.63], // Dm7
    [130.81, 164.81, 196.0, 246.94], // Cmaj7
  ];
  let chordIndex = 0;

  const triggerChord = () => {
    if (ctx.state !== 'running' || lofiGain.gain.value < 0.002) return;
    const now = ctx.currentTime;
    const notes = chords[chordIndex % chords.length];
    chordIndex += 1;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      noteGain.gain.setValueAtTime(0.0001, now + idx * 0.045);
      noteGain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.045 + 0.18);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
      osc.connect(noteGain);
      noteGain.connect(lofiFilter);
      osc.start(now + idx * 0.045);
      osc.stop(now + 3.5);
    });
  };

  const lofiInterval = window.setInterval(triggerChord, 3600);
  const stopLofiTimer = () => window.clearInterval(lofiInterval);

  return { ctx, gains, stopLofiTimer };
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
  const notificationsEnabled = useUserStore((s) => s.notificationsEnabled);
  const setNotificationsEnabled = useUserStore((s) => s.setNotificationsEnabled);
  const ownedItemIds = useUserStore((s) => s.ownedItemIds);
  const renderStyle = useUserStore((s) => s.renderStyle);
  const setRenderStyle = useUserStore((s) => s.setRenderStyle);
  const pixelPreset = useUserStore((s) => s.pixelPreset ?? 'diorama');
  const pixelScale = useUserStore((s) => s.pixelScale ?? 3);
  const setPixelPreset = useUserStore((s) => s.setPixelPreset);
  const setPixelScale = useUserStore((s) => s.setPixelScale);
  const isLockingIn = useSessionStore(selectIsLockingIn);
  const [notifHint, setNotifHint] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'ambience' | 'spotify'>('ambience');
  const [activeSpotify, setActiveSpotify] = useState<SpotifyTrackRef | null>(null);
  const [savedSpotifyLinks, setSavedSpotifyLinks] = useState<SpotifyTrackRef[]>(() =>
    loadSavedSpotifyLinks(),
  );

  const [volumes, setVolumes] = useState<ChannelVolumes>({
    lofi: 0,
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
    onActiveChange?.(hasActiveSound || activeSpotify !== null);
  }, [hasActiveSound, activeSpotify, onActiveChange]);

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
        engineRef.current.stopLofiTimer();
        void engineRef.current.ctx.close();
        engineRef.current = null;
      }
    };
  }, []);

  if (!isOpen && !activeSpotify) return null;

  const isDark = isDarkAtmosphere(timeOfDay);
  const glassClass = isDark ? 'studio-glass-dark' : 'studio-glass-light';
  const mutedTextClass = isDark ? 'text-white/62' : 'text-[#6A655E]';
  const cardBgClass = isDark ? 'bg-white/[0.08]' : 'bg-white/45';
  const hoverItemClass = isDark ? 'hover:bg-white/14' : 'hover:bg-black/8';

  const setChannelVolume = (id: SoundChannelId, value: number) => {
    setVolumes((prev) => ({ ...prev, [id]: Math.max(0, Math.min(100, value)) }));
  };

  const toggleChannel = (id: SoundChannelId) => {
    setVolumes((prev) => ({ ...prev, [id]: prev[id] > 0 ? 0 : 45 }));
  };

  const muteAll = () => {
    setVolumes({ lofi: 0, rain: 0, brown: 0, white: 0, snow: 0, petals: 0 });
  };

  const applyPreset = (presetVolumes: Partial<ChannelVolumes>) => {
    setVolumes((prev) => ({ ...prev, ...presetVolumes }));
  };

  const handleSaveCustomLink = (track: SpotifyTrackRef) => {
    setSavedSpotifyLinks(saveCustomSpotifyLink(track));
  };

  const handleRemoveCustomLink = (uri: string) => {
    setSavedSpotifyLinks(removeCustomSpotifyLink(uri));
  };

  const activeFps = batterySaver || isLockingIn ? 28 : 60;
  const isSpotifyVisible = isOpen && activeTab === 'spotify';

  return (
    <aside
      aria-label={isOpen ? 'Ambient sound mixer and Spotify player' : undefined}
      aria-hidden={!isOpen || undefined}
      className={
        isOpen
          ? `animate-loftin-in studio-scroll pointer-events-auto fixed inset-x-0 bottom-[52px] z-30 max-h-[50vh] w-full overflow-y-auto rounded-t-2xl p-4 min-[600px]:inset-x-auto min-[600px]:top-16 min-[600px]:right-4 min-[600px]:bottom-auto min-[600px]:max-h-[calc(100vh-4.5rem)] min-[600px]:w-76 min-[600px]:rounded-[24px] ${glassClass}`
          : 'pointer-events-none fixed -left-[9999px] top-0 h-[152px] w-76 opacity-0'
      }
    >
      {isOpen && (
        <div key="mixer-ui">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Audio source"
              className={`flex items-center gap-0.5 rounded-full p-0.5 ${cardBgClass}`}
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'ambience'}
                onClick={() => setActiveTab('ambience')}
                className={`flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  activeTab === 'ambience'
                    ? isDark
                      ? 'bg-white text-[#181C24] shadow-xs'
                      : 'bg-[#242220] text-[#FAF8F4] shadow-xs'
                    : `${mutedTextClass} ${hoverItemClass}`
                }`}
              >
                <Volume2 className="h-3 w-3" aria-hidden="true" />
                <span>Ambience</span>
                {hasActiveSound && activeTab !== 'ambience' && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-accent-secondary"
                    aria-hidden="true"
                  />
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'spotify'}
                onClick={() => setActiveTab('spotify')}
                className={`flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  activeTab === 'spotify'
                    ? isDark
                      ? 'bg-white text-[#181C24] shadow-xs'
                      : 'bg-[#242220] text-[#FAF8F4] shadow-xs'
                    : `${mutedTextClass} ${hoverItemClass}`
                }`}
              >
                <Disc3 className="h-3 w-3" aria-hidden="true" />
                <span>Spotify</span>
                {activeSpotify && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-emerald-400"
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {hasActiveSound && (
                <button
                  type="button"
                  onClick={muteAll}
                  title="Mute ambient sounds"
                  aria-label="Mute ambient sounds"
                  className={`cursor-pointer rounded-full p-1 ${mutedTextClass} ${hoverItemClass}`}
                >
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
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

          {activeTab === 'ambience' ? (
            <>
              {/* Quick Atmosphere Presets */}
      <div className="mb-2.5 flex flex-wrap gap-1.5">
        {SOUND_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => applyPreset(preset.volumes)}
            className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${cardBgClass} ${hoverItemClass}`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Procedural Sound Channels */}
      <div className="studio-scroll max-h-60 space-y-2.5 overflow-y-auto pr-0.5">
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

      {/* Desktop Notifications */}
      <div className={`mt-2 flex items-center justify-between gap-3 rounded-xl p-2.5 ${cardBgClass}`}>
        <div className="flex items-center gap-2">
          <Bell
            className={`h-4 w-4 ${notificationsEnabled ? 'text-accent-secondary' : mutedTextClass}`}
            aria-hidden="true"
          />
          <div>
            <p className="text-xs font-semibold leading-tight">Desktop Notifications</p>
            <p className={`text-[10px] ${mutedTextClass}`}>
              {notifHint ??
                (!isNotificationSupported()
                  ? 'Not supported in this browser'
                  : getNotificationPermission() === 'denied'
                    ? 'Blocked in browser settings'
                    : 'Alert when tab is hidden')}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={notificationsEnabled}
          aria-label="Toggle desktop notifications"
          onClick={async () => {
            if (notificationsEnabled) {
              setNotificationsEnabled(false);
              setNotifHint(null);
              return;
            }
            const perm = await requestNotificationPermission();
            if (perm === 'granted') {
              setNotificationsEnabled(true);
              setNotifHint('Enabled for hidden tabs');
            } else if (perm === 'denied') {
              setNotificationsEnabled(false);
              setNotifHint('Blocked in browser settings');
            } else {
              setNotificationsEnabled(false);
              setNotifHint('Not supported here');
            }
          }}
          className={`relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors ${
            notificationsEnabled
              ? 'bg-accent-secondary'
              : isDark
                ? 'bg-white/20'
                : 'bg-black/15'
          }`}
        >
          <span
            className={`block h-4 w-4 translate-y-0.5 rounded-full bg-white shadow-xs transition-transform ${
              notificationsEnabled ? 'translate-x-4.5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      {/* Pixel Mode Quick Toggle (once owned in Shop) */}
      {ownsPixelMode && (
        <div className={`mt-2 space-y-2.5 rounded-xl p-2.5 ${cardBgClass}`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Grid3x3
                className={`h-4 w-4 ${renderStyle === 'pixel' ? 'text-accent-primary' : mutedTextClass}`}
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-semibold leading-tight">Pixel Mode</p>
                <p className={`text-[10px] ${mutedTextClass}`}>Fixed 2D isometric pixel art</p>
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

          {renderStyle === 'pixel' && (
            <div className="space-y-2 border-t border-black/8 pt-2 dark:border-white/10">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[10px] font-medium ${mutedTextClass}`}>Style</span>
                <div className="flex gap-1">
                  {(
                    [
                      { id: 'diorama', label: 'Cozy Diorama' },
                      { id: 'kairosoft', label: 'Retro Office' },
                    ] as const satisfies readonly { id: PixelPreset; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPixelPreset(opt.id)}
                      aria-pressed={pixelPreset === opt.id}
                      className={`cursor-pointer rounded-lg px-2 py-1 text-[10px] font-semibold transition-colors ${
                        pixelPreset === opt.id
                          ? 'bg-accent-primary text-white'
                          : isDark
                            ? 'bg-white/10 text-white/75 hover:bg-white/16'
                            : 'bg-black/6 text-[#4A453F] hover:bg-black/12'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className={`text-[10px] font-medium ${mutedTextClass}`}>Pixel Size</span>
                <div className="flex gap-1">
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
                      className={`cursor-pointer rounded-lg px-2 py-1 text-[10px] font-semibold transition-colors ${
                        pixelScale === opt.scale
                          ? 'bg-accent-secondary text-white'
                          : isDark
                            ? 'bg-white/10 text-white/75 hover:bg-white/16'
                            : 'bg-black/6 text-[#4A453F] hover:bg-black/12'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
            </>
          ) : (
            <SpotifyPanel
              activeTrack={activeSpotify}
              savedLinks={savedSpotifyLinks}
              isDark={isDark}
              onSelectTrack={setActiveSpotify}
              onSaveCustomLink={handleSaveCustomLink}
              onRemoveCustomLink={handleRemoveCustomLink}
              onStop={() => setActiveSpotify(null)}
            />
          )}
        </div>
      )}

      {activeSpotify && (
        <div
          key="spotify-embed"
          className={
            isSpotifyVisible
              ? 'mt-2.5 h-[152px] w-full overflow-hidden rounded-2xl'
              : !isOpen
                ? 'h-[152px] w-full'
                : 'pointer-events-none h-0 overflow-hidden opacity-0'
          }
        >
          <iframe
            title="Spotify Study Player"
            src={buildSpotifyEmbedUrl(activeSpotify, true)}
            width="100%"
            height="152"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className="block border-0"
          />
        </div>
      )}
    </aside>
  );
}
