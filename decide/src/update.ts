import { useEffect, useState } from 'react';

/**
 * Installs Tell 8's offline worker, and says when a new version is waiting. It never updates by
 * itself: the function returned does that, then reloads.
 *
 * What counts is whether THIS address already had a worker, not whether the page has a controller:
 * on a first visit the controller can be Tell 6's.
 */
export function useUpdate(): (() => void) | null {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    let registration: ServiceWorkerRegistration | undefined;
    const look = () => {
      if (registration?.waiting && registration.active) setWaiting(registration.waiting);
    };
    const follow = () => registration?.installing?.addEventListener('statechange', look);
    // An installed app can stay open for weeks, so it also looks when it's brought back to the front.
    const wake = () => {
      if (document.visibilityState === 'visible') registration?.update().catch(() => {}); // offline: next time
    };
    navigator.serviceWorker.register('./sw.js').then(
      (r) => {
        registration = r;
        look();
        follow();
        r.addEventListener('updatefound', follow);
        document.addEventListener('visibilitychange', wake);
      },
      () => {}, // no worker here: Tell still works, only not offline
    );
    return () => {
      registration?.removeEventListener('updatefound', follow);
      document.removeEventListener('visibilitychange', wake);
    };
  }, []);
  if (!waiting) return null;
  return () => {
    // Already running when another tab of Tell asked first.
    const reload = () => waiting.state === 'activated' && location.reload();
    waiting.addEventListener('statechange', reload);
    waiting.postMessage('update');
    reload();
  };
}
