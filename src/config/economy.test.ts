import { describe, expect, it } from 'vitest';
import {
  COIN_PACKS,
  EXTRA_ROOM_SLOT_COINS,
  MAX_FREE_ROOM_SLOTS,
  MAX_NON_PRO_ROOM_SLOTS,
  MAX_PRO_ROOM_SLOTS,
  PET_COAT_VARIANTS,
  ROOM_EXPANSION_TIERS,
  getExpansionTier,
  getMaxRoomSlots,
  getNextExpansionTier,
  isBillingEnabled,
  isValidRoomGridSize,
  normalizeRoomGridSize,
} from './economy.ts';

describe('economy config', () => {
  it('defines 9 monotonic room expansion tiers from 8x8 to 50x50', () => {
    expect(ROOM_EXPANSION_TIERS).toHaveLength(9);
    expect(ROOM_EXPANSION_TIERS.map((t) => t.size)).toEqual([8, 10, 12, 16, 20, 24, 30, 40, 50]);
    expect(ROOM_EXPANSION_TIERS[0].priceCoins).toBe(0);
    expect(ROOM_EXPANSION_TIERS[8].priceCoins).toBe(12500);
    for (let i = 1; i < ROOM_EXPANSION_TIERS.length; i++) {
      expect(ROOM_EXPANSION_TIERS[i].priceCoins).toBeGreaterThan(
        ROOM_EXPANSION_TIERS[i - 1].priceCoins,
      );
    }
    expect(getNextExpansionTier(8)?.size).toBe(10);
    expect(getNextExpansionTier(50)).toBeNull();
    expect(getExpansionTier(20).meters).toBe(10);
    expect(isValidRoomGridSize(50)).toBe(true);
    expect(isValidRoomGridSize(15)).toBe(false);
    expect(normalizeRoomGridSize(15)).toBe(12);
  });

  it('enforces room slot caps for Free, Extra Slots, Pro, and Admin', () => {
    expect(getMaxRoomSlots({ isPro: false, extraRoomSlots: 0 })).toBe(MAX_FREE_ROOM_SLOTS);
    expect(getMaxRoomSlots({ isPro: false, extraRoomSlots: 2 })).toBe(4);
    expect(getMaxRoomSlots({ isPro: false, extraRoomSlots: 99 })).toBe(MAX_NON_PRO_ROOM_SLOTS);
    expect(getMaxRoomSlots({ isPro: true, extraRoomSlots: 0 })).toBe(MAX_PRO_ROOM_SLOTS);
    expect(getMaxRoomSlots({ isPro: false, extraRoomSlots: 0, isAdmin: true })).toBe(
      MAX_PRO_ROOM_SLOTS,
    );
    expect(EXTRA_ROOM_SLOT_COINS).toBe(1500);
  });

  it('provides 4 coin packs, 6 pet coat variants, and safe billing flag parsing', () => {
    expect(COIN_PACKS).toHaveLength(4);
    for (const pack of COIN_PACKS) {
      expect(pack.baseCoins + pack.bonusCoins).toBe(pack.totalCoins);
    }
    expect(PET_COAT_VARIANTS).toHaveLength(6);
    expect(PET_COAT_VARIANTS[0].priceCoins).toBe(0);
    expect(isBillingEnabled('false')).toBe(false);
    expect(isBillingEnabled('')).toBe(false);
    expect(isBillingEnabled('true')).toBe(true);
  });
});
