import { useSyncExternalStore } from 'react';
import { EMPTY, type Doc } from './model';
import { read } from './validate';

// One JSON document in localStorage, under a name of Tell 8's own: Tell 6, at the same origin, keeps
// its record under 'tell', and neither app reads, writes or clears the other's.
// shortcut: localStorage holds about 5 MB and a matter is a few hundred bytes, so this lasts for
// thousands of them. Move to IndexedDB if a record ever gets near that.

export const KEY = 'tell-decide';

type Change = (doc: Doc) => Doc;
export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;
/** The record, or saved data that couldn't be read: that is only ever replaced on purpose. */
export type Snapshot = { doc: Doc; unsaved?: string } | { refused: string; raw: string; newer: boolean };

const message = (e: unknown) => (e instanceof Error ? e.message : String(e)).replace(/\.$/, '');

export function createStore(storage: StorageLike) {
  const listeners = new Set<() => void>();
  let raw: string | null | undefined;
  let elsewhere = 0;
  let saved: Snapshot;
  let unsaved: Change[] = [];
  let snapshot = look();

  /** What is on this device now, read again only if it has changed. */
  function look(): Snapshot {
    try {
      const now = storage.getItem(KEY);
      if (now !== raw) {
        const found = now === null ? { doc: EMPTY } : read(now);
        saved = 'doc' in found ? found : { refused: found.error, raw: now!, newer: found.newer };
        if (raw !== undefined) elsewhere++;
        raw = now;
      }
      return saved;
    } catch (e) {
      return { refused: `this browser wouldn’t let Tell read its storage (${message(e)})`, raw: '', newer: false };
    }
  }

  function write(doc: Doc) {
    const text = JSON.stringify(doc);
    // Whatever goes wrong above this line, what's on the device stays something Tell can open.
    const back = read(text);
    if ('error' in back) throw new Error(back.error);
    storage.setItem(KEY, text);
    raw = text;
    saved = { doc };
    unsaved = [];
    show(saved);
  }

  function show(next: Snapshot) {
    if (next === snapshot) return;
    snapshot = next;
    listeners.forEach((listener) => listener());
  }

  /**
   * Take in what another tab saved, then put on top of it anything this one hasn't managed to save.
   * Nothing is written from a stale copy, so two tabs can't undo each other's work.
   */
  function sync() {
    const now = look();
    if ('refused' in now) return show(now);
    const doc = unsaved.reduce((d, change) => change(d), now.doc);
    if (doc === now.doc) {
      unsaved = [];
      return show(now);
    }
    try {
      write(doc);
    } catch (e) {
      show({ doc, unsaved: message(e) });
    }
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    get: () => snapshot,
    sync,
    /** How many times another tab has changed the record since this one opened. */
    elsewhere: () => elsewhere,

    /** Make a change. It must depend on nothing but the record it's given: it may run again. */
    update(change: Change) {
      unsaved.push(change);
      sync();
    },

    /** Put this in place of everything, readable or not. Says why if it couldn't, and then nothing has changed. */
    replace(doc: Doc): string | null {
      try {
        write(doc);
        return null;
      } catch (e) {
        return message(e);
      }
    },
  };
}

function browserStorage(): StorageLike {
  try {
    return window.localStorage;
  } catch (e) {
    const refuse = () => {
      throw e;
    };
    return { getItem: refuse, setItem: refuse };
  }
}

export const store = createStore(typeof window === 'undefined' ? { getItem: () => null, setItem() {} } : browserStorage());
export const useStore = () => useSyncExternalStore(store.subscribe, store.get);
