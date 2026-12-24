import { useSyncExternalStore } from 'react';

// Which screen is open, kept in the address after the #, so Back works as it does anywhere.

const listeners = new Set<() => void>();
const here = () => location.hash.replace(/^#\/?/, '');

// The screen a tab opens on has nothing of Tell's behind it. Every later one has.
if (history.state === null) history.replaceState('first', '');

/**
 * Opens a screen, telling React at once rather than waiting for the browser's own event: a phone
 * brings up its keyboard only for a field that takes focus during the tap itself. `words` are what was
 * typed to find it. They stay with this visit, so no other screen can mistake them for its own.
 */
export function go(to: string, words = '') {
  if (to !== here()) history.pushState({ words }, '', `#/${to}`);
  listeners.forEach((listener) => listener());
}

/** What was typed to find the screen that's open, if anything was. */
export const words = (): string => history.state?.words ?? '';

/** To whatever this was opened from, as the phone's own Back does. */
export const back = () => (history.state === 'first' ? go('') : history.back());

export const useRoute = () =>
  useSyncExternalStore((listener) => {
    listeners.add(listener);
    window.addEventListener('popstate', listener);
    window.addEventListener('hashchange', listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('popstate', listener);
      window.removeEventListener('hashchange', listener);
    };
  }, here);
