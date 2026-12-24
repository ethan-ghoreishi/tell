import { useEffect, useRef, useState } from 'react';
import { EverythingElse, saveCopy, Unreadable } from './EverythingElse';
import { Home, linesIn, Several, UNSORTED } from './Home';
import { MatterPage, Outcome, type Finish } from './Matter';
import { day, last, put } from './model';
import { go, useRoute } from './route';
import { store, useStore } from './store';
import { useUpdate } from './update';

type Showing = { route: string; elsewhere: number; ids: string[]; title?: string; line?: string; left?: string[]; undo: () => void };

export default function App() {
  const saved = useStore();
  const unsaved = 'doc' in saved && saved.unsaved;
  const route = useRoute();
  const update = useUpdate();
  const today = useToday();
  const [typed, setTyped] = useTyped(today, !!unsaved);
  const [sorted, setSorted] = useState(UNSORTED);
  const [outcome, setOutcome] = useState<Showing | null>(null);
  // What something came to is shown once. Leaving it, by any way out, is the end of it and of its Undo.
  // So is a change made in another tab, which putting things back as they were would take away.
  const showing = outcome?.route === route && outcome.elsewhere === store.elsewhere() ? outcome : null;
  useEffect(() => {
    setOutcome(null);
    setSorted(UNSORTED);
  }, [today, route]);

  if ('refused' in saved) return <Unreadable {...saved} update={update} />;
  const { matters } = saved.doc;

  const finish: Finish = (ids, change, came = {}) => {
    const before = ids.map((id) => [id, matters.find((m) => m.id === id)] as const);
    const elsewhere = store.elsewhere();
    store.update(change);
    const undo = () => {
      store.sync();
      if (store.elsewhere() !== elsewhere) return;
      store.update((doc) => before.reduce((d, [id, was]) => put(id, was)(d), doc));
      setTyped(typed);
    };
    // Several lines have been dealt with now, not when Done is pressed: Tell can be closed before that.
    if (came.title) setTyped('');
    setOutcome({ route, elsewhere, ids, ...came, undo });
  };
  const home = () => {
    setOutcome(null);
    go('');
  };

  const [page, id] = route.split('/');
  const matter = page === 'matter' ? matters.find((m) => m.id === id) : undefined;
  const came = showing && !showing.title ? matters.find((m) => m.id === showing.ids[0]) : undefined;
  const later = showing?.title ? matters.filter((m) => showing.left?.includes(m.id)) : came && last(came).is !== 'stands' ? [came] : [];
  return (
    <>
      {/* Updating reloads, which would lose what couldn't be saved. It can wait. */}
      {update && !unsaved && (
        <p className="notice" role="status">
          A new version is ready.
          <button className="link" onClick={update}>
            Use it now
          </button>
        </p>
      )}
      {unsaved && (
        <p className="notice" role="alert">
          That couldn’t be saved on this device ({unsaved}). It’s here while Tell stays open.
          <button className="link" onClick={saveCopy}>
            Save a copy
          </button>
        </p>
      )}
      {showing && (came || showing.title) ? (
        <Outcome
          matter={came}
          title={showing.title}
          line={showing.line}
          later={later}
          undo={() => {
            showing.undo();
            setOutcome(null);
          }}
          done={() => {
            // Several lines still waiting to be sorted stay, whatever else has been settled meanwhile.
            setTyped((text) => (several(text) ? text : ''));
            home();
          }}
        />
      ) : matter ? (
        <MatterPage key={matter.id} matter={matter} finish={finish} />
      ) : page === 'several' && several(typed) ? (
        <Several
          lines={linesIn(typed)}
          matters={matters}
          today={today}
          sorted={sorted}
          setSorted={setSorted}
          finish={finish}
          done={() => {
            setTyped('');
            home();
          }}
        />
      ) : page === 'else' ? (
        <EverythingElse matters={matters} today={today} />
      ) : (
        <Home matters={matters} today={today} typed={typed} setTyped={setTyped} />
      )}
    </>
  );
}

const several = (text: string) => linesIn(text).length > 1;

/**
 * What's in the box. Several lines are kept until they've been dealt with, because losing those would
 * hurt. A single line is only a look for something, so it's gone the next time Tell is opened, or the next day.
 */
function useTyped(today: string, unsaved: boolean) {
  const key = 'tell-decide-typed';
  const [typed, setTyped] = useState(() => attempt(() => localStorage.getItem(key)) ?? '');
  const kept = useRef(typed);
  useEffect(() => {
    const lines = several(typed) ? typed : '';
    attempt(() => {
      // They're cleared only once what they became is saved, and never if another tab wrote them.
      if (!lines && (unsaved || localStorage.getItem(key) !== kept.current)) return;
      localStorage.setItem(key, lines);
      kept.current = lines;
    });
  }, [typed, unsaved]);
  useEffect(() => {
    setTyped((text) => (several(text) ? text : ''));
  }, [today]);
  return [typed, setTyped] as const;
}

/** A browser that won't let Tell store anything says so on its own screen (store.ts); this just doesn't add to it. */
function attempt<T>(use: () => T): T | undefined {
  try {
    return use();
  } catch {
    return undefined;
  }
}

/** Today, looked at again whenever Tell comes back to the front: an installed app can stay open for weeks. */
function useToday() {
  const [today, setToday] = useState(() => day(new Date()));
  useEffect(() => {
    const look = () => {
      setToday(day(new Date()));
      store.sync();
    };
    document.addEventListener('visibilitychange', look);
    window.addEventListener('storage', look);
    return () => {
      document.removeEventListener('visibilitychange', look);
      window.removeEventListener('storage', look);
    };
  }, []);
  return today;
}
