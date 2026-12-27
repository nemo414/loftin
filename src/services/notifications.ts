export type NotificationState = NotificationPermission | 'unsupported';

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.Notification === 'function';
}

export function getNotificationPermission(): NotificationState {
  if (!isNotificationSupported()) return 'unsupported';
  return window.Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationState> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    return await window.Notification.requestPermission();
  } catch {
    return window.Notification.permission;
  }
}

export function sendStudyNotification(
  title: string,
  body: string,
  enabled: boolean,
  onlyWhenHidden = true,
): boolean {
  if (!enabled || !isNotificationSupported()) return false;
  if (window.Notification.permission !== 'granted') return false;
  if (
    onlyWhenHidden &&
    typeof document !== 'undefined' &&
    document.visibilityState !== 'hidden'
  ) {
    return false;
  }

  try {
    new window.Notification(title, {
      body,
      icon: '/favicon.svg',
      silent: false,
    });
    return true;
  } catch {
    return false;
  }
}
