import { useSyncExternalStore } from 'react';

// Which screen is open, kept in the address after the #, so Back works as it does anywhere.

const listeners = new Set<() => void>();
const here = () => location.hash.replace(/^#\/?/, '');

// The screen a tab opens on has nothing of Tell's behind it. Every later one has. Each also keeps how far
// down it was when it was left, for going back to.
if (history.state === null) history.replaceState({ first: true }, '');

/**
 * Opens a screen, telling React at once rather than waiting for the browser's own event: a phone
 * brings up its keyboard only for a field that takes focus during the tap itself.
 */
export function go(to: string) {
  if (to !== here()) {
    history.replaceState({ ...history.state, top: document.querySelector('main')?.scrollTop }, '');
    history.pushState({}, '', `#/${to}`);
  }
  listeners.forEach((listener) => listener());
}

/** To whatever this was opened from, as the phone's own Back does. */
export const back = () => (history.state?.first ? go('') : history.back());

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
