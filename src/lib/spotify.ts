import { storageAdapter, type StorageAdapter } from '../services/storage.ts';

export type SpotifyResourceType = 'playlist' | 'album' | 'track' | 'episode' | 'show';

export interface SpotifyTrackRef {
  type: SpotifyResourceType;
  resourceId: string;
  uri: string;
  label?: string;
}

export const SPOTIFY_STORAGE_KEY = 'loftin-spotify-v1';
export const MAX_SAVED_SPOTIFY_LINKS = 5;

export const SPOTIFY_FOCUS_PRESETS: readonly SpotifyTrackRef[] = [
  {
    type: 'playlist',
    resourceId: '37i9dQZF1DWWQRwui0ExPn',
    uri: 'spotify:playlist:37i9dQZF1DWWQRwui0ExPn',
    label: 'Lo-Fi Beats',
  },
  {
    type: 'playlist',
    resourceId: '37i9dQZF1DWZeKCadgRdKQ',
    uri: 'spotify:playlist:37i9dQZF1DWZeKCadgRdKQ',
    label: 'Deep Focus',
  },
  {
    type: 'playlist',
    resourceId: '37i9dQZF1DX4sWSpwq3LiO',
    uri: 'spotify:playlist:37i9dQZF1DX4sWSpwq3LiO',
    label: 'Peaceful Piano',
  },
  {
    type: 'playlist',
    resourceId: '37i9dQZF1DX0SM0LYsmbMT',
    uri: 'spotify:playlist:37i9dQZF1DX0SM0LYsmbMT',
    label: 'Jazz Vibes',
  },
];

const VALID_TYPES = new Set<string>(['playlist', 'album', 'track', 'episode', 'show']);
const SPOTIFY_ID_REGEX = /^[A-Za-z0-9]{10,32}$/;
const SPOTIFY_URI_REGEX = /^spotify:(playlist|album|track|episode|show):([A-Za-z0-9]{10,32})$/i;
const SPOTIFY_PATH_REGEX =
  /^\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:embed\/)?(playlist|album|track|episode|show)\/([A-Za-z0-9]{10,32})\/?$/i;

function isValidResourceType(value: string): value is SpotifyResourceType {
  return VALID_TYPES.has(value);
}

function makeRef(type: SpotifyResourceType, resourceId: string, label?: string): SpotifyTrackRef {
  return {
    type,
    resourceId,
    uri: `spotify:${type}:${resourceId}`,
    ...(label ? { label } : {}),
  };
}

export function parseSpotifyInput(raw: string): SpotifyTrackRef | null {
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;

  const uriMatch = SPOTIFY_URI_REGEX.exec(trimmed);
  if (uriMatch) {
    const type = uriMatch[1].toLowerCase();
    const resourceId = uriMatch[2];
    if (!isValidResourceType(type) || !SPOTIFY_ID_REGEX.test(resourceId)) return null;
    return makeRef(type, resourceId);
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsedUrl.protocol !== 'https:') return null;
  if (parsedUrl.hostname.toLowerCase() !== 'open.spotify.com') return null;

  const pathMatch = SPOTIFY_PATH_REGEX.exec(parsedUrl.pathname);
  if (!pathMatch) return null;

  const type = pathMatch[1].toLowerCase();
  const resourceId = pathMatch[2];
  if (!isValidResourceType(type) || !SPOTIFY_ID_REGEX.test(resourceId)) return null;

  return makeRef(type, resourceId);
}

export function buildSpotifyEmbedUrl(
  ref: Pick<SpotifyTrackRef, 'type' | 'resourceId'>,
  darkTheme: boolean,
): string {
  const themeParam = darkTheme ? '&theme=0' : '';
  return `https://open.spotify.com/embed/${ref.type}/${ref.resourceId}?utm_source=generator${themeParam}`;
}

export function formatSpotifyLabel(ref: SpotifyTrackRef): string {
  if (ref.label) return ref.label;
  const kind = ref.type.charAt(0).toUpperCase() + ref.type.slice(1);
  return `${kind} ${ref.resourceId.slice(0, 6)}`;
}

function isSpotifyTrackRef(value: unknown): value is SpotifyTrackRef {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.type !== 'string' || !isValidResourceType(candidate.type)) return false;
  if (typeof candidate.resourceId !== 'string' || !SPOTIFY_ID_REGEX.test(candidate.resourceId)) {
    return false;
  }
  if (candidate.uri !== `spotify:${candidate.type}:${candidate.resourceId}`) return false;
  if (candidate.label !== undefined && typeof candidate.label !== 'string') return false;
  return true;
}

export function loadSavedSpotifyLinks(
  adapter: StorageAdapter = storageAdapter,
): SpotifyTrackRef[] {
  const raw = adapter.getItem(SPOTIFY_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const valid: SpotifyTrackRef[] = [];
    for (const item of parsed) {
      if (!isSpotifyTrackRef(item) || seen.has(item.uri)) continue;
      seen.add(item.uri);
      valid.push(item);
      if (valid.length >= MAX_SAVED_SPOTIFY_LINKS) break;
    }
    return valid;
  } catch {
    return [];
  }
}

export function saveCustomSpotifyLink(
  ref: SpotifyTrackRef,
  adapter: StorageAdapter = storageAdapter,
): SpotifyTrackRef[] {
  const existing = loadSavedSpotifyLinks(adapter);
  const next = [ref, ...existing.filter((item) => item.uri !== ref.uri)].slice(
    0,
    MAX_SAVED_SPOTIFY_LINKS,
  );
  adapter.setItem(SPOTIFY_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function removeCustomSpotifyLink(
  uri: string,
  adapter: StorageAdapter = storageAdapter,
): SpotifyTrackRef[] {
  const next = loadSavedSpotifyLinks(adapter).filter((item) => item.uri !== uri);
  adapter.setItem(SPOTIFY_STORAGE_KEY, JSON.stringify(next));
  return next;
}
