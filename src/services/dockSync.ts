import type { DockPanelId, DockSyncMessage, WindowBounds } from '../types/layout';

const DOCK_CHANNEL = 'wow-studio-dock-sync-v1';

export function getCurrentMonitorSignature(): string {
  if (typeof window === 'undefined' || !window.screen) return 'primary';
  const scr = window.screen as Screen & { availLeft?: number; availTop?: number };
  const left = typeof scr.availLeft === 'number' ? scr.availLeft : 0;
  const top = typeof scr.availTop === 'number' ? scr.availTop : 0;
  return `${left},${top},${scr.availWidth}x${scr.availHeight}`;
}

export function captureCurrentWindowBounds(): WindowBounds {
  return {
    screenX: Math.round(window.screenX ?? window.screenLeft ?? 80),
    screenY: Math.round(window.screenY ?? window.screenTop ?? 80),
    width: Math.max(340, Math.round(window.outerWidth || window.innerWidth || 520)),
    height: Math.max(280, Math.round(window.outerHeight || window.innerHeight || 620)),
    monitorSignature: getCurrentMonitorSignature(),
  };
}

/**
 * Checks if saved window bounds are still plausible on the current screen topology.
 * If a secondary monitor was disconnected, returns null so the panel safely docks back.
 */
export function resolveSafeWindowBounds(bounds?: WindowBounds): WindowBounds | null {
  if (!bounds) return null;
  if (typeof window === 'undefined' || !window.screen) return null;
  const scr = window.screen as Screen & { availLeft?: number; availTop?: number };
  const minX = (typeof scr.availLeft === 'number' ? scr.availLeft : 0) - scr.availWidth * 2;
  const maxX = (typeof scr.availLeft === 'number' ? scr.availLeft : 0) + scr.availWidth * 3;
  const minY = (typeof scr.availTop === 'number' ? scr.availTop : 0) - scr.availHeight * 2;
  const maxY = (typeof scr.availTop === 'number' ? scr.availTop : 0) + scr.availHeight * 2;

  const outOfRange =
    bounds.screenX < minX ||
    bounds.screenX > maxX ||
    bounds.screenY < minY ||
    bounds.screenY > maxY;

  if (outOfRange) return null;

  return {
    screenX: Math.round(bounds.screenX),
    screenY: Math.round(bounds.screenY),
    width: Math.max(360, Math.min(2560, Math.round(bounds.width || 520))),
    height: Math.max(300, Math.min(1600, Math.round(bounds.height || 640))),
    monitorSignature: bounds.monitorSignature || getCurrentMonitorSignature(),
  };
}

export function openDetachedPanelWindow(
  panelId: DockPanelId,
  savedBounds?: WindowBounds,
): Window | null {
  const safe = resolveSafeWindowBounds(savedBounds);
  const width = safe?.width ?? (panelId === 'stage' || panelId === 'output' ? 960 : 480);
  const height = safe?.height ?? (panelId === 'stage' || panelId === 'output' ? 580 : 680);
  const left = safe?.screenX ?? Math.max(40, (window.screenX || 0) + 120);
  const top = safe?.screenY ?? Math.max(40, (window.screenY || 0) + 80);

  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('panel', panelId);

  const features = `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=no`;
  return window.open(url.toString(), `wow_studio_panel_${panelId}`, features);
}

export class DockSyncBus {
  private channel: BroadcastChannel | null = null;
  private onMessage?: (msg: DockSyncMessage) => void;
  private windowListener?: (ev: MessageEvent) => void;

  constructor(onMessage?: (msg: DockSyncMessage) => void) {
    this.onMessage = onMessage;
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(DOCK_CHANNEL);
      this.channel.onmessage = (ev: MessageEvent<DockSyncMessage>) => {
        if (ev.data && this.onMessage) {
          this.onMessage(ev.data);
        }
      };
    }

    if (typeof window !== 'undefined') {
      this.windowListener = (ev: MessageEvent) => {
        if (ev.origin !== window.location.origin) return;
        const payload = ev.data as { __wowDockSync?: boolean; msg?: DockSyncMessage } | null;
        if (payload?.__wowDockSync && payload.msg && this.onMessage) {
          this.onMessage(payload.msg);
        }
      };
      window.addEventListener('message', this.windowListener);
    }
  }

  public post(msg: DockSyncMessage, directTargets?: Iterable<Window | null>): void {
    try {
      this.channel?.postMessage(msg);
    } catch {
      // Ignore closed BroadcastChannel
    }
    if (directTargets && typeof window !== 'undefined') {
      for (const target of directTargets) {
        if (!target || target.closed) continue;
        try {
          target.postMessage({ __wowDockSync: true, msg }, window.location.origin);
        } catch {
          // Ignore cross-window closed error
        }
      }
    }
  }

  public postToOpener(msg: DockSyncMessage): void {
    this.post(msg);
    if (typeof window !== 'undefined' && window.opener && !window.opener.closed) {
      try {
        window.opener.postMessage({ __wowDockSync: true, msg }, window.location.origin);
      } catch {
        // Ignore
      }
    }
  }

  public dispose(): void {
    try {
      this.channel?.close();
    } catch {
      // Ignore
    }
    this.channel = null;
    if (this.windowListener && typeof window !== 'undefined') {
      window.removeEventListener('message', this.windowListener);
    }
    this.windowListener = undefined;
  }
}
