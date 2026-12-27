import { describe, expect, it, vi } from 'vitest';
import { countFocusingPeers, subscribeCoworkingFocus } from './coworkingPresence.ts';
import * as supabaseClient from './supabaseClient.ts';

describe('coworkingPresence', () => {
  it('counts unique actively focusing peers accurately', () => {
    expect(countFocusingPeers({})).toBe(0);
    expect(
      countFocusingPeers({
        'peer-1': [{ focusing: true }],
        'peer-2': [{ focusing: true }, { focusing: true }],
        'peer-3': [{ focusing: false }],
        'peer-4': [{}],
      }),
    ).toBe(3);
  });

  it('degrades gracefully when not focusing or when Supabase is unconfigured', () => {
    const spy = vi.spyOn(supabaseClient, 'getSupabaseClient').mockReturnValue(null);
    try {
      const onCount = vi.fn();
      const cleanupIdle = subscribeCoworkingFocus(false, onCount);
      expect(onCount).toHaveBeenCalledWith(0);
      cleanupIdle();

      const onCountFocus = vi.fn();
      const cleanupFocus = subscribeCoworkingFocus(true, onCountFocus);
      expect(onCountFocus).toHaveBeenCalledWith(0);
      cleanupFocus();
    } finally {
      spy.mockRestore();
    }
  });
});
