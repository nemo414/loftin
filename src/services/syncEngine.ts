import { storageAdapter, type StorageAdapter } from './storage.ts';

export type SyncEventType =
  | 'session_completed'
  | 'item_bought'
  | 'room_layout_saved'
  | 'profile_updated'
  | 'review_topic_upserted'
  | 'review_topic_deleted';

export interface SyncEvent {
  id: string;
  type: SyncEventType;
  payload: Record<string, unknown>;
  createdAt: number;
}

export type SyncTransport = (events: readonly SyncEvent[]) => Promise<{ syncedIds: string[] }>;

const SYNC_QUEUE_KEY = 'loftin-sync-queue-v1';

export function isCloudSyncConfigured(): boolean {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  return Boolean(typeof url === 'string' && url.trim() && typeof key === 'string' && key.trim());
}

export function getPendingSyncQueue(adapter: StorageAdapter = storageAdapter): SyncEvent[] {
  const raw = adapter.getItem(SYNC_QUEUE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SyncEvent[]) : [];
  } catch {
    return [];
  }
}

function saveSyncQueue(events: SyncEvent[], adapter: StorageAdapter = storageAdapter): void {
  adapter.setItem(SYNC_QUEUE_KEY, JSON.stringify(events));
}

export function enqueueSyncEvent(
  type: SyncEventType,
  payload: Record<string, unknown>,
  adapter: StorageAdapter = storageAdapter,
): SyncEvent {
  const event: SyncEvent = {
    id: `sync_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    payload,
    createdAt: Date.now(),
  };
  const queue = getPendingSyncQueue(adapter);
  saveSyncQueue([...queue, event], adapter);
  return event;
}

export function clearSyncQueue(adapter: StorageAdapter = storageAdapter): void {
  adapter.removeItem(SYNC_QUEUE_KEY);
}

/**
 * Flushes pending offline events through the provided cloud transport.
 * Leaves failed events safely in queue for the next online retry.
 */
export async function flushSyncQueue(
  transport: SyncTransport,
  adapter: StorageAdapter = storageAdapter,
): Promise<number> {
  const queue = getPendingSyncQueue(adapter);
  if (queue.length === 0) return 0;

  try {
    const { syncedIds } = await transport(queue);
    const syncedSet = new Set(syncedIds);
    const remaining = queue.filter((event) => !syncedSet.has(event.id));
    saveSyncQueue(remaining, adapter);
    return syncedIds.length;
  } catch {
    return 0;
  }
}
