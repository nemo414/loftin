import { useState, type FormEvent } from 'react';
import { Disc3, Link2, Power, X } from 'lucide-react';
import {
  formatSpotifyLabel,
  parseSpotifyInput,
  SPOTIFY_FOCUS_PRESETS,
  type SpotifyTrackRef,
} from '../../lib/spotify.ts';

interface SpotifyPanelProps {
  activeTrack: SpotifyTrackRef | null;
  savedLinks: readonly SpotifyTrackRef[];
  isDark: boolean;
  onSelectTrack: (track: SpotifyTrackRef) => void;
  onSaveCustomLink: (track: SpotifyTrackRef) => void;
  onRemoveCustomLink: (uri: string) => void;
  onStop: () => void;
}

export function SpotifyPanel({
  activeTrack,
  savedLinks,
  isDark,
  onSelectTrack,
  onSaveCustomLink,
  onRemoveCustomLink,
  onStop,
}: SpotifyPanelProps) {
  const [linkInput, setLinkInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const mutedTextClass = isDark ? 'text-white/62' : 'text-[#6A655E]';
  const cardBgClass = isDark ? 'bg-white/[0.08]' : 'bg-white/45';
  const hoverItemClass = isDark ? 'hover:bg-white/14' : 'hover:bg-black/8';
  const inputClass = isDark
    ? 'border-white/12 bg-white/[0.06] text-white placeholder:text-white/40 focus:border-[#D96B43]/70'
    : 'border-black/10 bg-white/70 text-[#2E2A26] placeholder:text-[#6A655E]/70 focus:border-[#D96B43]/70';

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = parseSpotifyInput(linkInput);
    if (!parsed) {
      setError('Link tidak valid. Gunakan link https://open.spotify.com/... atau spotify:...');
      return;
    }
    setError(null);
    setLinkInput('');
    onSaveCustomLink(parsed);
    onSelectTrack(parsed);
  };

  return (
    <div className="space-y-2.5">
      {/* Curated Focus Presets */}
      <div>
        <p className={`mb-1.5 text-[10px] font-medium uppercase tracking-wider ${mutedTextClass}`}>
          Focus Playlists
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {SPOTIFY_FOCUS_PRESETS.map((preset) => {
            const isActive = activeTrack?.uri === preset.uri;
            return (
              <button
                key={preset.uri}
                type="button"
                onClick={() => onSelectTrack(preset)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-2 text-left text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'bg-accent-primary text-white'
                    : `${cardBgClass} ${hoverItemClass}`
                }`}
              >
                <Disc3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Spotify URL / URI Input */}
      <form onSubmit={handleSubmit} className="space-y-1.5">
        <div className="flex items-center gap-1.5">
          <div className="relative min-w-0 flex-1">
            <Link2
              className={`pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${mutedTextClass}`}
              aria-hidden="true"
            />
            <input
              type="text"
              value={linkInput}
              onChange={(e) => {
                setLinkInput(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Paste link playlist / lagu Spotify..."
              aria-label="Spotify playlist or track link"
              className={`w-full rounded-xl border py-1.5 pl-8 pr-2.5 text-[11px] outline-none transition-colors ${inputClass}`}
            />
          </div>
          <button
            type="submit"
            className="shrink-0 cursor-pointer rounded-xl bg-accent-primary px-3 py-1.5 text-[11px] font-semibold text-white transition-opacity hover:opacity-90"
          >
            Load
          </button>
        </div>
        {error && (
          <p role="alert" className="text-[10px] leading-snug text-[#E06C4F]">
            {error}
          </p>
        )}
      </form>

      {/* Saved Custom Links */}
      {savedLinks.length > 0 && (
        <div className="space-y-1">
          <p className={`text-[10px] font-medium uppercase tracking-wider ${mutedTextClass}`}>
            Saved Links
          </p>
          <div className="studio-scroll max-h-24 space-y-1 overflow-y-auto pr-0.5">
            {savedLinks.map((item) => {
              const isActive = activeTrack?.uri === item.uri;
              return (
                <div
                  key={item.uri}
                  className={`flex items-center gap-1 rounded-xl px-2 py-1 ${
                    isActive ? 'bg-accent-primary/20' : cardBgClass
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTrack(item)}
                    className="min-w-0 flex-1 cursor-pointer truncate text-left text-[11px] font-medium hover:underline"
                  >
                    {formatSpotifyLabel(item)}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveCustomLink(item.uri)}
                    aria-label={`Remove ${formatSpotifyLabel(item)}`}
                    className={`shrink-0 cursor-pointer rounded-full p-0.5 ${mutedTextClass} ${hoverItemClass}`}
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Playback Controls */}
      {activeTrack ? (
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <p className={`text-[10px] leading-tight ${mutedTextClass}`}>
            Tips: pindah ke tab Ambience untuk mix dengan suara hujan
          </p>
          <button
            type="button"
            onClick={onStop}
            className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium transition-colors ${cardBgClass} ${hoverItemClass}`}
          >
            <Power className="h-3 w-3" aria-hidden="true" />
            <span>Matikan Spotify</span>
          </button>
        </div>
      ) : (
        <p className={`text-[10px] leading-snug ${mutedTextClass}`}>
          Pilih playlist atau tempel link Spotify untuk mulai. Audio tetap jalan saat panel ditutup.
        </p>
      )}
    </div>
  );
}
