import { storageAdapter, type StorageAdapter } from './storage.ts';

export type TelemetryEventName =
  | 'session_started'
  | 'session_completed'
  | 'method_selected'
  | 'room_switched'
  | 'room_expanded'
  | 'webgl_context_lost';

export interface DiagnosticEntry {
  message: string;
  stack?: string;
  context?: Record<string, string | number | boolean>;
  timestamp: number;
}

export interface ParsedSentryDsn {
  endpointUrl: string;
  publicKey: string;
  dsn: string;
}

const DIAGNOSTICS_KEY = 'loftin-diagnostics-v1';
const ANALYTICS_KEY = 'loftin-analytics-v1';
const MAX_DIAGNOSTIC_ENTRIES = 25;

export function parseSentryDsn(rawDsn: string): ParsedSentryDsn | null {
  try {
    const url = new URL(rawDsn.trim());
    const publicKey = url.username;
    const projectId = url.pathname.replace(/^\/+/, '');
    if (!publicKey || !projectId) return null;
    const endpointUrl = `${url.protocol}//${url.host}/api/${projectId}/envelope/`;
    return { endpointUrl, publicKey, dsn: rawDsn.trim() };
  } catch {
    return null;
  }
}

export function getStoredDiagnostics(
  adapter: StorageAdapter = storageAdapter,
): DiagnosticEntry[] {
  const raw = adapter.getItem(DIAGNOSTICS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as DiagnosticEntry[]) : [];
  } catch {
    return [];
  }
}

export function captureError(
  error: unknown,
  context?: Record<string, string | number | boolean>,
  adapter: StorageAdapter = storageAdapter,
): DiagnosticEntry {
  const normalized =
    error instanceof Error
      ? { message: error.message || 'Unknown Error', stack: error.stack }
      : { message: String(error ?? 'Unknown Error'), stack: undefined };

  const entry: DiagnosticEntry = {
    message: normalized.message,
    stack: normalized.stack,
    context,
    timestamp: Date.now(),
  };

  const next = [entry, ...getStoredDiagnostics(adapter)].slice(0, MAX_DIAGNOSTIC_ENTRIES);
  adapter.setItem(DIAGNOSTICS_KEY, JSON.stringify(next));

  const dsnRaw =
    typeof import.meta !== 'undefined' ? (import.meta.env?.VITE_SENTRY_DSN as string | undefined) : undefined;
  const parsed = dsnRaw ? parseSentryDsn(dsnRaw) : null;
  if (parsed && typeof fetch === 'function') {
    try {
      const header = JSON.stringify({ dsn: parsed.dsn, sent_at: new Date().toISOString() });
      const itemHeader = JSON.stringify({ type: 'event' });
      const payload = JSON.stringify({
        platform: 'javascript',
        level: 'error',
        message: entry.message,
        extra: context ?? {},
      });
      void fetch(parsed.endpointUrl, {
        method: 'POST',
        keepalive: true,
        body: `${header}\n${itemHeader}\n${payload}`,
      }).catch(() => {
        // Ignore network errors during error reporting
      });
    } catch {
      // Never throw from telemetry
    }
  }

  return entry;
}

export function getAnalyticsCounters(
  adapter: StorageAdapter = storageAdapter,
): Record<string, number> {
  const raw = adapter.getItem(ANALYTICS_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function trackStudyEvent(
  event: TelemetryEventName,
  meta?: Record<string, string | number | boolean>,
  adapter: StorageAdapter = storageAdapter,
): void {
  const counters = getAnalyticsCounters(adapter);
  counters[event] = (counters[event] ?? 0) + 1;
  adapter.setItem(ANALYTICS_KEY, JSON.stringify(counters));

  const endpoint =
    typeof import.meta !== 'undefined'
      ? (import.meta.env?.VITE_ANALYTICS_ENDPOINT as string | undefined)
      : undefined;
  if (endpoint && endpoint.trim() && typeof fetch === 'function') {
    try {
      void fetch(endpoint.trim(), {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event, meta: meta ?? {}, ts: Date.now() }),
      }).catch(() => {
        // Ignore optional analytics network failure
      });
    } catch {
      // Never throw from analytics
    }
  }
}

export function initTelemetry(): () => void {
  if (typeof window === 'undefined') return () => {};

  const onError = (ev: ErrorEvent) => {
    captureError(ev.error ?? ev.message, { source: ev.filename || 'window' });
  };
  const onRejection = (ev: PromiseRejectionEvent) => {
    captureError(ev.reason, { source: 'unhandledrejection' });
  };

  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  return () => {
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onRejection);
  };
}
