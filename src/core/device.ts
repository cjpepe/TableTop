import { useEffect } from 'preact/hooks';

/**
 * Keep the screen on while mounted. The browser drops the lock whenever the page
 * is hidden, so it is re-requested each time the page becomes visible again.
 */
export function useWakeLock() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let active = true;

    const acquire = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (!active) lock.release();
      } catch {
        // Denied (e.g. battery saver). Not worth surfacing.
      }
    };
    const onVisible = () => document.visibilityState === 'visible' && acquire();

    acquire();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisible);
      lock?.release();
    };
  }, []);
}

const isStandalone = () =>
  matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches;

/**
 * Go fullscreen when playing in a browser tab. Must be called from a tap handler.
 * The installed app is already fullscreen via the manifest.
 */
export function enterFullscreen() {
  if (isStandalone() || document.fullscreenElement) return;
  document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
}
