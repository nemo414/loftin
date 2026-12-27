import { describe, expect, it } from 'vitest';
import type { StorageAdapter } from './storage.ts';
import {
  captureError,
  getAnalyticsCounters,
  getStoredDiagnostics,
  parseSentryDsn,
  trackStudyEvent,
} from './telemetry.ts';

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, val) => {
      map.set(key, val);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe('telemetry service', () => {
  it('parses valid Sentry DSNs and rejects malformed ones', () => {
    const parsed = parseSentryDsn('https://abc123@o12345.ingest.sentry.io/67890');
    expect(parsed).toEqual({
      endpointUrl: 'https://o12345.ingest.sentry.io/api/67890/envelope/',
      publicKey: 'abc123',
      dsn: 'https://abc123@o12345.ingest.sentry.io/67890',
    });

    expect(parseSentryDsn('not-a-dsn')).toBeNull();
    expect(parseSentryDsn('https://example.com/no-key')).toBeNull();
  });

  it('caps stored diagnostic entries at 25 in a ring buffer', () => {
    const mem = createMemoryStorage();
    for (let i = 0; i < 32; i++) {
      captureError(new Error(`err-${i}`), { index: i }, mem);
    }

    const stored = getStoredDiagnostics(mem);
    expect(stored).toHaveLength(25);
    expect(stored[0]?.message).toBe('err-31');
    expect(stored[24]?.message).toBe('err-7');
  });

  it('increments privacy-first analytics counters cleanly', () => {
    const mem = createMemoryStorage();
    trackStudyEvent('session_started', { method: 'pomodoro' }, mem);
    trackStudyEvent('session_started', { method: 'sq3r' }, mem);
    trackStudyEvent('room_expanded', { tier: 1 }, mem);

    expect(getAnalyticsCounters(mem)).toEqual({
      session_started: 2,
      room_expanded: 1,
    });
  });
});
