import { getSupabaseClient } from './supabaseClient.ts';

const COWORKING_CHANNEL = 'loftin-quiet-coworking';

export type PresenceStateMap = Record<string, readonly { focusing?: boolean }[]>;

export function countFocusingPeers(state: PresenceStateMap): number {
  let count = 0;
  for (const entries of Object.values(state)) {
    if (Array.isArray(entries) && entries.some((entry) => entry?.focusing !== false)) {
      count += 1;
    }
  }
  return count;
}

function createEphemeralPresenceKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `peer-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `peer-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Joins an anonymous zero-chat Supabase Realtime presence channel while actively focusing.
 * Returns a cleanup callback and safely degrades to 0 when offline or unconfigured.
 */
export function subscribeCoworkingFocus(
  isFocusing: boolean,
  onCountChange: (count: number) => void,
): () => void {
  if (!isFocusing) {
    onCountChange(0);
    return () => {};
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    onCountChange(0);
    return () => {};
  }

  const channel = supabase.channel(COWORKING_CHANNEL, {
    config: {
      presence: {
        key: createEphemeralPresenceKey(),
      },
    },
  });

  const syncCount = () => {
    const state = channel.presenceState() as PresenceStateMap;
    onCountChange(countFocusingPeers(state));
  };

  channel
    .on('presence', { event: 'sync' }, syncCount)
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        void channel.track({ focusing: true });
      }
    });

  return () => {
    void channel.untrack();
    void supabase.removeChannel(channel);
    onCountChange(0);
  };
}
