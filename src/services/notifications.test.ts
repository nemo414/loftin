import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendStudyNotification } from './notifications.ts';

describe('notifications service', () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true });
    Object.defineProperty(globalThis, 'document', { value: originalDocument, configurable: true });
  });

  function setupMockEnv(permission: NotificationPermission, visibilityState: DocumentVisibilityState) {
    const notifySpy = vi.fn();
    class MockNotification {
      static permission = permission;
      constructor(title: string, options?: NotificationOptions) {
        notifySpy(title, options);
      }
    }
    Object.defineProperty(globalThis, 'window', {
      value: { Notification: MockNotification },
      configurable: true,
    });
    Object.defineProperty(globalThis, 'document', {
      value: { visibilityState },
      configurable: true,
    });
    return notifySpy;
  }

  it('does not fire when disabled or permission is denied', () => {
    const deniedSpy = setupMockEnv('denied', 'hidden');
    expect(sendStudyNotification('Loftin', 'Done', true, true)).toBe(false);
    expect(deniedSpy).not.toHaveBeenCalled();

    const grantedSpy = setupMockEnv('granted', 'hidden');
    expect(sendStudyNotification('Loftin', 'Done', false, true)).toBe(false);
    expect(grantedSpy).not.toHaveBeenCalled();
  });

  it('suppresses notifications when tab is visible and onlyWhenHidden is true', () => {
    const spy = setupMockEnv('granted', 'visible');
    expect(sendStudyNotification('Loftin', 'Done', true, true)).toBe(false);
    expect(spy).not.toHaveBeenCalled();

    expect(sendStudyNotification('Loftin', 'Done', true, false)).toBe(true);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('fires notification when tab is hidden, enabled, and granted', () => {
    const spy = setupMockEnv('granted', 'hidden');
    const sent = sendStudyNotification('Loftin', 'Time to switch topics!', true, true);
    expect(sent).toBe(true);
    expect(spy).toHaveBeenCalledWith(
      'Loftin',
      expect.objectContaining({ body: 'Time to switch topics!', icon: '/favicon.svg' }),
    );
  });
});
