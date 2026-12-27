import { describe, expect, it } from 'vitest';
import type { StorageAdapter } from '../services/storage.ts';
import {
  buildSpotifyEmbedUrl,
  formatSpotifyLabel,
  loadSavedSpotifyLinks,
  MAX_SAVED_SPOTIFY_LINKS,
  parseSpotifyInput,
  removeCustomSpotifyLink,
  saveCustomSpotifyLink,
  SPOTIFY_FOCUS_PRESETS,
  SPOTIFY_STORAGE_KEY,
} from './spotify.ts';

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe('spotify helpers', () => {
  it('parses standard Spotify web URLs and query parameters', () => {
    expect(
      parseSpotifyInput('https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn?si=abc123'),
    ).toEqual({
      type: 'playlist',
      resourceId: '37i9dQZF1DWWQRwui0ExPn',
      uri: 'spotify:playlist:37i9dQZF1DWWQRwui0ExPn',
    });

    expect(parseSpotifyInput('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT/')).toEqual({
      type: 'track',
      resourceId: '4cOdK2wGLETKBW3PvgPWqT',
      uri: 'spotify:track:4cOdK2wGLETKBW3PvgPWqT',
    });

    expect(parseSpotifyInput('https://open.spotify.com/album/1DFixLWuPkv3KT3TnV35m3')).toEqual({
      type: 'album',
      resourceId: '1DFixLWuPkv3KT3TnV35m3',
      uri: 'spotify:album:1DFixLWuPkv3KT3TnV35m3',
    });
  });

  it('parses intl locale prefixes, embed URLs, and spotify URIs', () => {
    expect(
      parseSpotifyInput('https://open.spotify.com/intl-id/playlist/37i9dQZF1DWZeKCadgRdKQ?si=99'),
    ).toEqual({
      type: 'playlist',
      resourceId: '37i9dQZF1DWZeKCadgRdKQ',
      uri: 'spotify:playlist:37i9dQZF1DWZeKCadgRdKQ',
    });

    expect(
      parseSpotifyInput('https://open.spotify.com/embed/episode/512ojhOuo1ktJprKbVcKyQ'),
    ).toEqual({
      type: 'episode',
      resourceId: '512ojhOuo1ktJprKbVcKyQ',
      uri: 'spotify:episode:512ojhOuo1ktJprKbVcKyQ',
    });

    expect(parseSpotifyInput('  spotify:show:4rOoJ6Egrf8K2IrywzwOMk  ')).toEqual({
      type: 'show',
      resourceId: '4rOoJ6Egrf8K2IrywzwOMk',
      uri: 'spotify:show:4rOoJ6Egrf8K2IrywzwOMk',
    });
  });

  it('rejects non-Spotify URLs, insecure schemes, XSS attempts, and invalid IDs', () => {
    const invalidInputs = [
      '',
      '   ',
      'http://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn',
      'https://evil.example/playlist/37i9dQZF1DWWQRwui0ExPn',
      'https://open.spotify.com.evil.example/playlist/37i9dQZF1DWWQRwui0ExPn',
      'javascript:alert(1)',
      'https://open.spotify.com/artist/37i9dQZF1DWWQRwui0ExPn',
      'https://open.spotify.com/playlist/short',
      'https://open.spotify.com/playlist/has-bad_chars!1234',
      'https://open.spotify.com/playlist/' + 'a'.repeat(33),
      'spotify:playlist:37i9dQZF1DWWQRwui0ExPn extra',
      'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn/extra',
    ];

    for (const input of invalidInputs) {
      expect(parseSpotifyInput(input)).toBeNull();
    }
  });

  it('builds official Spotify embed URLs with optional dark theme', () => {
    const preset = SPOTIFY_FOCUS_PRESETS[0];
    expect(buildSpotifyEmbedUrl(preset, true)).toBe(
      'https://open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0ExPn?utm_source=generator&theme=0',
    );
    expect(buildSpotifyEmbedUrl(preset, false)).toBe(
      'https://open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0ExPn?utm_source=generator',
    );
  });

  it('formats labels clearly', () => {
    expect(formatSpotifyLabel(SPOTIFY_FOCUS_PRESETS[0])).toBe('Lo-Fi Beats');
    expect(
      formatSpotifyLabel({
        type: 'playlist',
        resourceId: '37i9dQZF1DWWQRwui0ExPn',
        uri: 'spotify:playlist:37i9dQZF1DWWQRwui0ExPn',
      }),
    ).toBe('Playlist 37i9dQ');
  });

  it('persists custom links with deduplication and max-5 cap', () => {
    const storage = createMemoryStorage();
    expect(loadSavedSpotifyLinks(storage)).toEqual([]);

    for (let i = 0; i < 6; i++) {
      const resourceId = `1234567890ab${i}`;
      saveCustomSpotifyLink(
        {
          type: 'playlist',
          resourceId,
          uri: `spotify:playlist:${resourceId}`,
        },
        storage,
      );
    }

    const saved = loadSavedSpotifyLinks(storage);
    expect(saved).toHaveLength(MAX_SAVED_SPOTIFY_LINKS);
    expect(saved[0].resourceId).toBe('1234567890ab5');
    expect(saved[4].resourceId).toBe('1234567890ab1');

    // Re-saving an existing link moves it to the top without duplicating.
    const moved = saveCustomSpotifyLink(saved[3], storage);
    expect(moved).toHaveLength(MAX_SAVED_SPOTIFY_LINKS);
    expect(moved[0].uri).toBe(saved[3].uri);

    // Removing deletes only the matching URI.
    const afterRemove = removeCustomSpotifyLink(saved[3].uri, storage);
    expect(afterRemove).toHaveLength(MAX_SAVED_SPOTIFY_LINKS - 1);
    expect(afterRemove.some((item) => item.uri === saved[3].uri)).toBe(false);
  });

  it('recovers safely from corrupted storage entries', () => {
    const storage = createMemoryStorage();
    storage.setItem(SPOTIFY_STORAGE_KEY, '{not-json');
    expect(loadSavedSpotifyLinks(storage)).toEqual([]);

    storage.setItem(
      SPOTIFY_STORAGE_KEY,
      JSON.stringify([
        { type: 'invalid', resourceId: '1234567890ab', uri: 'spotify:invalid:1234567890ab' },
        {
          type: 'track',
          resourceId: '4cOdK2wGLETKBW3PvgPWqT',
          uri: 'spotify:track:4cOdK2wGLETKBW3PvgPWqT',
        },
        {
          type: 'track',
          resourceId: '4cOdK2wGLETKBW3PvgPWqT',
          uri: 'spotify:track:4cOdK2wGLETKBW3PvgPWqT',
        },
      ]),
    );
    expect(loadSavedSpotifyLinks(storage)).toEqual([
      {
        type: 'track',
        resourceId: '4cOdK2wGLETKBW3PvgPWqT',
        uri: 'spotify:track:4cOdK2wGLETKBW3PvgPWqT',
      },
    ]);
  });
});
