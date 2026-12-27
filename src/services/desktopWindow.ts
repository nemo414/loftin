interface TauriInternals {
  invoke?: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;
}

function getTauriInvoke(): TauriInternals['invoke'] | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { __TAURI_INTERNALS__?: TauriInternals })
    .__TAURI_INTERNALS__?.invoke;
}

export function isDesktopApp(): boolean {
  return typeof getTauriInvoke() === 'function';
}

export async function setDesktopAlwaysOnTop(pinned: boolean): Promise<boolean> {
  const invoke = getTauriInvoke();
  if (!invoke) return false;
  try {
    await invoke('set_always_on_top', { pinned });
    return true;
  } catch {
    return false;
  }
}

export async function setDesktopMiniMode(mini: boolean): Promise<boolean> {
  const invoke = getTauriInvoke();
  if (!invoke) return false;
  try {
    await invoke('set_mini_mode', { mini });
    return true;
  } catch {
    return false;
  }
}

export async function hideDesktopToTray(): Promise<boolean> {
  const invoke = getTauriInvoke();
  if (!invoke) return false;
  try {
    await invoke('hide_to_tray');
    return true;
  } catch {
    return false;
  }
}
