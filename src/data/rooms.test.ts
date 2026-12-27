import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ROOM_ID,
  ROOM_THEME_LIST,
  isRoomUnlockedForUser,
} from './rooms.ts';

describe('Room Theme Access Control', () => {
  it('uses starter_room as the default room theme', () => {
    expect(DEFAULT_ROOM_ID).toBe('starter_room');
    expect(ROOM_THEME_LIST[0]?.id).toBe('starter_room');
  });

  it('locks all non-starter rooms for regular and guest users', () => {
    expect(isRoomUnlockedForUser('starter_room', false)).toBe(true);
    expect(isRoomUnlockedForUser('walnut_studio', false)).toBe(false);
    expect(isRoomUnlockedForUser('nyc_apartment', false)).toBe(false);
    expect(isRoomUnlockedForUser('indo_kos_rain', false)).toBe(false);
  });

  it('unlocks all room themes for admin accounts', () => {
    for (const room of ROOM_THEME_LIST) {
      expect(isRoomUnlockedForUser(room.id, true)).toBe(true);
    }
  });

  it('respects user-unlocked room themes and progression metadata', () => {
    expect(isRoomUnlockedForUser('indo_kos_rain', false, ['starter_room', 'indo_kos_rain'])).toBe(true);
    expect(isRoomUnlockedForUser('walnut_studio', false, ['starter_room', 'indo_kos_rain'])).toBe(false);
    expect(ROOM_THEME_LIST.every((room) => room.unlockPrice >= 0 && room.requiredLevel >= 1)).toBe(true);
  });
});
