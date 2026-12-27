import { describe, expect, it } from 'vitest';
import {
  CHARACTER_LIST,
  DEFAULT_ROOM_ID,
  ROOM_THEME_LIST,
  isRoomUnlockedForUser,
} from './rooms.ts';

describe('Modular Room & Character Registry', () => {
  it('uses starter_room as the sole modular room shell and vroid_student as the sole 1:1 anime character', () => {
    expect(DEFAULT_ROOM_ID).toBe('starter_room');
    expect(ROOM_THEME_LIST).toHaveLength(1);
    expect(ROOM_THEME_LIST[0]?.id).toBe('starter_room');
    expect(CHARACTER_LIST).toHaveLength(1);
    expect(CHARACTER_LIST[0]?.id).toBe('vroid_student');
  });

  it('keeps starter_room unlocked for guest, regular, and admin accounts', () => {
    expect(isRoomUnlockedForUser('starter_room', false)).toBe(true);
    expect(isRoomUnlockedForUser('starter_room', true)).toBe(true);
  });
});
