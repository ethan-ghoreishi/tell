import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { CONTENT } from '../content';
import { archiveText, hasText } from '../domain/archive';
import { bookIdeas } from '../domain/engine';
import { STATUSES, earlierName, type TellState } from '../domain/types';
import { store } from '../store/store';
import { Screen, download, localDay } from '../ui';

// What Tell is, how its rounds are checked, and the player's control over
// their data: backup, restore, earlier records, erasure.

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export default function About({ state, back, notices }: { state: TellState; back: ReactNode; notices?: ReactNode }) {
  const ideas = bookIdeas(state, CONTENT).length;
  return (
    <Screen bar={back}>
      <div className="stack">
        {notices}
        <h1 className="title" tabIndex={-1}>
          About Tell
        </h1>
        <div className="prose">
          <p>One story is a story. When the same idea turns up in a second one, dressed differently, it starts to look like an idea. Tell is a game of noticing when that happens, and of finding out where an idea stops being true.</p>
          <p>Rounds come first and stand on their own. When one shares an idea with a round played before, Tell asks about it, in whichever order they came. The Book keeps every idea met twice, and what each round did to it.</p>
          <p>Whether an idea held, bent or broke is Tell’s reading of a round. It’s there to be argued with.</p>
        </div>

        <h2 className="section-title">How the rounds are checked</h2>
        <div className="prose">
          <p>Every fact is checked against the sources each round lists, and marked with how sure it is: {Object.values(STATUSES).join(', ').toLowerCase()}. Rounds are written and checked when Tell is made, never while it’s played. New ones come with updates.</p>
        </div>

        <h2 className="section-title">Your data</h2>
        <div className="prose">
          <p>
            Everything stays in this browser: {plural(state.plays.length, 'play')} and {plural(ideas, 'idea')} in the Book. No accounts, no analytics, no AI, and no connections to anywhere else.
          </p>
        </div>
        <button className="btn" onClick={() => download(`tell-backup-${localDay(new Date())}.json`, store.exportText())}>
          Export a backup
        </button>
        <RestoreButton current={state.plays.length + state.kept.length} />
        {state.archive.map((a) => (
          <div key={`${a.schema}-${a.at}`} className="record stack">
            <p>
              Your record from {earlierName(a.schema)}, kept exactly as it was on {shortDate.format(new Date(a.at))}. This Tell is a different game, so it doesn’t use it.
            </p>
            {hasText(a) && (
              <button className="btn" onClick={() => download(`tell-schema-${a.schema}-record.txt`, archiveText(a), 'text/plain')}>
                Download it as plain text
              </button>
            )}
            <button className={hasText(a) ? 'btn btn-ghost' : 'btn'} onClick={() => download(`tell-schema-${a.schema}-record.json`, JSON.stringify(a.doc, null, 2))}>
              Download it as data
            </button>
          </div>
        ))}
        <button
          className="btn btn-ghost"
          onClick={() => {
            if (window.confirm('Delete everything Tell has kept on this device, earlier records included? This can’t be undone. Export a backup first if you might want it back.')) store.erase();
          }}
        >
          Delete everything
        </button>
        <p className="dim small">Tell {__APP_VERSION__}</p>
      </div>
    </Screen>
  );
}

/** Restore from a backup file: validated in full before anything is replaced. */
export function RestoreButton({ current }: { current?: number }) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const backup = store.inspect(text);
    if (!backup.ok) return setMessage(backup.error);
    const s = backup.state;
    const replacing = current ? ' This replaces what is on this device.' : '';
    const what =
      s.archive.length && !s.plays.length && !s.kept.length
        ? `a record from ${earlierName(s.archive.at(-1)!.schema)}, to be kept as it was`
        : `${plural(s.plays.length, 'play')} and ${plural(bookIdeas(s, CONTENT).length, 'idea')} in the Book`;
    if (!window.confirm(`Restore this backup of ${what}?${replacing}`)) return;
    const result = store.importText(text);
    setMessage(result.ok ? 'Restored.' : result.error);
  }

  return (
    <>
      <button className="btn" onClick={() => input.current?.click()}>
        Restore from a backup
      </button>
      <input ref={input} type="file" accept="application/json,.json" hidden aria-label="Backup file" onChange={onFile} />
      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}
    </>
  );
}
