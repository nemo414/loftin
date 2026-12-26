import { beforeEach, describe, expect, it } from 'vitest';
import type { StorageAdapter } from './storage.ts';
import {
  clearSyncQueue,
  enqueueSyncEvent,
  flushSyncQueue,
  getPendingSyncQueue,
} from './syncEngine.ts';

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe('syncEngine', () => {
  let mem: StorageAdapter;

  beforeEach(() => {
    mem = createMemoryStorage();
    clearSyncQueue(mem);
  });

  it('queues offline events and removes only successfully synced IDs on flush', async () => {
    const e1 = enqueueSyncEvent('session_completed', { durationMinutes: 25 }, mem);
    const e2 = enqueueSyncEvent('item_bought', { itemId: 'prop_mug' }, mem);

    expect(getPendingSyncQueue(mem)).toHaveLength(2);

    const syncedCount = await flushSyncQueue(
      async (events) => ({ syncedIds: [events[0].id] }),
      mem,
    );

    expect(syncedCount).toBe(1);
    const remaining = getPendingSyncQueue(mem);
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe(e2.id);
    expect(remaining[0].id).not.toBe(e1.id);
  });

  it('preserves queue safely when transport fails offline', async () => {
    enqueueSyncEvent('room_layout_saved', { roomId: 'walnut_studio' }, mem);
    const count = await flushSyncQueue(async () => {
      throw new Error('Network offline');
    }, mem);
    expect(count).toBe(0);
    expect(getPendingSyncQueue(mem)).toHaveLength(1);
  });
});
