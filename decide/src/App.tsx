import { useEffect, useState } from 'react';
import { Finished, Unreadable, saveCopy } from './Finished';
import { Home, linesIn, Several } from './Home';
import { MatterPage, Outcome, type Finish } from './Matter';
import { day, put } from './model';
import { go, useRoute } from './route';
import { store, useStore } from './store';
import { useUpdate } from './update';

type Showing = { route: string; elsewhere: number; id?: string; sentence?: string; line?: string; undo: () => void };

export default function App() {
  const saved = useStore();
  const route = useRoute();
  const update = useUpdate();
  const today = useToday();
  const [typed, setTyped] = useTyped(today);
  const [outcome, setOutcome] = useState<Showing | null>(null);
  // What something came to is shown once. Leaving it, by any way out, is the end of it and of its Undo.
  // So is a change made in another tab, which putting things back as they were would take away.
  const showing = outcome?.route === route && outcome.elsewhere === store.elsewhere() ? outcome : null;
  useEffect(() => {
    setOutcome(null);
  }, [today, route]);

  if ('refused' in saved) return <Unreadable {...saved} />;
  const { matters } = saved.doc;

  const finish: Finish = (ids, change, line, sentence) => {
    const before = ids.map((id) => [id, matters.find((m) => m.id === id)] as const);
    const elsewhere = store.elsewhere();
    store.update(change);
    const undo = () => {
      store.sync();
      if (store.elsewhere() === elsewhere) store.update((doc) => before.reduce((d, [id, was]) => put(id, was)(d), doc));
    };
    setOutcome({ route, elsewhere, id: sentence ? undefined : ids[0], sentence, line, undo });
  };

  const [page, id] = route.split('/');
  const matter = page === 'matter' ? matters.find((m) => m.id === id) : undefined;
  const settled = showing?.id ? matters.find((m) => m.id === showing.id) : undefined;
  return (
    <>
      {update && (
        <p className="notice" role="status">
          A new version is ready.
          <button className="link" onClick={update}>
            Use it now
          </button>
        </p>
      )}
      {saved.unsaved && (
        <p className="notice" role="alert">
          That couldn’t be saved on this device ({saved.unsaved}). It’s here while Tell stays open.
          <button className="link" onClick={saveCopy}>
            Save a copy
          </button>
        </p>
      )}
      {showing && (settled || showing.sentence) ? (
        <Outcome
          matter={settled}
          sentence={showing.sentence}
          line={showing.line}
          undo={() => {
            showing.undo();
            setOutcome(null);
          }}
          done={() => {
            setOutcome(null);
            // Several lines still waiting to be sorted stay, whatever else has been settled meanwhile.
            setTyped((text) => (showing.id && several(text) ? text : ''));
            go('');
          }}
        />
      ) : matter ? (
        <MatterPage key={matter.id} matter={matter} finish={finish} />
      ) : page === 'several' && several(typed) ? (
        <Several lines={linesIn(typed)} matters={matters} today={today} finish={finish} />
      ) : page === 'finished' ? (
        <Finished matters={matters} today={today} />
      ) : (
        <Home matters={matters} today={today} typed={typed} setTyped={setTyped} finish={finish} />
      )}
    </>
  );
}

const several = (text: string) => linesIn(text).length > 1;

/**
 * What's in the box. Several lines are kept until they've been dealt with, because losing those would
 * hurt. A single line is only a look for something, so it's gone the next time Tell is opened, or the next day.
 */
function useTyped(today: string) {
  const key = 'tell-decide-typed';
  const [typed, setTyped] = useState(() => attempt(() => localStorage.getItem(key)) ?? '');
  useEffect(() => {
    attempt(() => localStorage.setItem(key, several(typed) ? typed : ''));
  }, [typed]);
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
