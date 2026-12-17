import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { roundById } from './content';
import { earlierName } from './domain/types';
import About, { RestoreButton } from './pages/About';
import { BookPage, IdeaPage } from './pages/Book';
import { PlayPage } from './pages/Play';
import { RoundPage, RoundsPage } from './pages/Rounds';
import { store, useTell, type Snapshot } from './store/store';
import { Back, Screen, download, toTop } from './ui';

// Play is the app; the Book is one step from it, and everything else one step
// from the Book. Each screen has one way back, at the top, to the screen it
// was opened from.

/** Hash routing: no server rewrites, works offline from any path. */
function useRoute() {
  const read = () => location.hash.replace(/^#\/?/, '');
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => setRoute(read());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

/** Where the way back leads: the screen before this one, since Play or the Book. */
function useTrail(route: string) {
  const trail = useRef<string[]>([]);
  const t = trail.current;
  if (route === '' || route === 'book') trail.current = [route];
  else if (t.at(-2) === route) t.pop();
  else if (t.at(-1) !== route) t.push(route);
  return trail.current.at(-2) ?? 'book';
}

const NAMES: Record<string, string> = { '': 'Play', book: 'My Book', rounds: 'All rounds', about: 'About' };
const nameOf = (route: string) => NAMES[route] ?? (route.startsWith('round/') ? roundById(route.slice(6))?.title : undefined) ?? 'Back';

export default function App() {
  const snapshot = useTell();
  const route = useRoute();
  const target = useTrail(route);

  // Only <main> scrolls; every screen opens at the top, its heading focused.
  useEffect(() => {
    toTop();
  }, [route]);

  if (snapshot.status === 'refused') return <Recovery snapshot={snapshot} />;
  const { state, saveError, archived } = snapshot;
  const [page, ...rest] = route.split('/');
  const arg = rest.join('/');
  const back = <Back to={target}>{nameOf(target)}</Back>;
  const failed = saveError && (
    <p className="notice" role="alert">
      {saveError}
    </p>
  );

  if (page === 'book') return <BookPage state={state} notices={failed} />;
  if (page === 'idea') return <IdeaPage key={arg} state={state} id={arg} back={back} />;
  if (page === 'round') return <RoundPage key={arg} state={state} id={arg} back={back} />;
  if (page === 'rounds') return <RoundsPage state={state} back={back} />;
  if (page === 'about') return <About state={state} back={back} notices={failed} />;
  return (
    <PlayPage
      state={state}
      notices={
        <>
          {failed}
          {archived && (
            <p className="notice" role="status">
              This is a new Tell. Your record from {earlierName(archived)} is kept exactly as it was, and you can download it from{' '}
              <a className="link" href="#/about">
                About
              </a>
              .
            </p>
          )}
          <UpdateNotice />
        </>
      }
    />
  );
}

/** The service worker never reloads the app by itself; it asks. */
function UpdateNotice() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();
  if (!needRefresh) return null;
  return (
    <div className="notice notice-row" role="status">
      <span>A new version of Tell is ready.</span>
      <span className="notice-actions">
        <button className="link" onClick={() => updateServiceWorker(true)}>
          Reload
        </button>
        <button className="link" onClick={() => setNeedRefresh(false)}>
          Later
        </button>
      </span>
    </div>
  );
}

/**
 * Saved data that can't be trusted is never overwritten. The only ways on:
 * download it as it is, restore a valid backup, or deliberately start fresh.
 */
function Recovery({ snapshot }: { snapshot: Extract<Snapshot, { status: 'refused' }> }): ReactNode {
  return (
    <Screen>
      <div className="stack">
        <h1 className="title">Tell couldn’t open your saved data</h1>
        <p className="prose">The reason: {snapshot.reason}. Nothing has been changed or deleted.</p>
        {snapshot.newer && <p className="prose">Update Tell to open it. Your data is waiting, untouched.</p>}
        {snapshot.raw && (
          <button className="btn" onClick={() => download('tell-saved-data.txt', snapshot.raw, 'text/plain')}>
            Download the saved data as it is
          </button>
        )}
        <RestoreButton />
        {!snapshot.newer && (
          <button
            className="btn btn-ghost"
            onClick={() => {
              if (window.confirm('Start fresh? This deletes the unreadable data on this device. Download it first if you might need it.')) store.erase();
            }}
          >
            Start fresh
          </button>
        )}
      </div>
    </Screen>
  );
}
