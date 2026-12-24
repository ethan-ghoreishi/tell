import { useState } from 'react';
import { day, EMPTY, isOpen, last, type Doc, type Matter } from './model';
import { store, type Snapshot } from './store';
import { dated, download, Row, Screen } from './ui';
import { read } from './validate';

export function saveCopy() {
  const saved = store.get();
  download(`tell-decide-${day(new Date())}.json`, 'doc' in saved ? JSON.stringify(saved.doc, null, 2) : saved.raw);
}

/** Everything that isn't open, and the one place its record can be copied or replaced. */
export function Finished({ matters, today }: { matters: Matter[]; today: string }) {
  const away = matters.filter((m) => !last(m).done && !last(m).left && !isOpen(m, today));
  const [finished, left] = (['done', 'left'] as const).map((how) => matters.filter((m) => last(m)[how]).sort((a, b) => last(b).at.localeCompare(last(a).at)));
  return (
    <Screen title="Finished">
      {!finished.length && <p className="soft">Nothing answered yet.</p>}
      <ul>
        {finished.map((m) => (
          <Row key={m.id} matter={m} note={dated(new Date(last(m).at))} />
        ))}
      </ul>
      {away.length > 0 && (
        <>
          <h2>Put away</h2>
          <ul>
            {away.map((m) => (
              <Row key={m.id} matter={m} note={`Until ${dated(new Date(`${last(m).until}T12:00`))}`} />
            ))}
          </ul>
        </>
      )}
      {left.length > 0 && (
        <>
          <h2>Left for now</h2>
          <ul>
            {left.map((m) => (
              <Row key={m.id} matter={m} note={dated(new Date(last(m).at))} />
            ))}
          </ul>
        </>
      )}
      <section className="keeping">
        <p>Kept only on this device.</p>
        <Kept copy />
        <Copies />
        <p className="soft">Tell Decide {__APP_VERSION__}</p>
      </section>
    </Screen>
  );
}

/**
 * Safari deletes what a page in a tab has kept after a week of use without a visit to it. One on the
 * Home Screen or in the Dock keeps its own (https://webkit.org/blog/10218). Answers are for weeks
 * later, so this says so before there's anything to lose. Only Safari has `standalone`.
 */
export function Kept({ copy }: { copy?: boolean }) {
  if ((navigator as { standalone?: boolean }).standalone !== false || matchMedia('(display-mode: standalone)').matches) return null;
  return (
    <p className="soft">
      In a browser tab, this can be cleared after a week without a visit.{' '}
      {copy ? 'Save a copy, add Tell to your Home Screen or Dock, then restore the copy there.' : 'Add Tell to your Home Screen or Dock first, and use it from there.'}
    </p>
  );
}

/** Save a copy, or put one back. A copy is checked completely before anything here changes. */
function Copies() {
  const [said, setSaid] = useState('');
  const restore = async (file: File) => {
    const found = read(await file.text());
    if ('error' in found) return setSaid(`That copy can’t be used: ${found.error}. Nothing has changed.`);
    if (!confirm(`Put this copy in place of what’s here? It holds ${count(found.doc)}. ${here()}`)) return;
    const problem = store.replace(found.doc);
    setSaid(problem ? `That couldn’t be saved on this device (${problem}). Nothing has changed.` : 'Restored.');
  };
  return (
    <>
      <div className="choices">
        <button className="choice" onClick={saveCopy}>
          Save a copy
        </button>
        <label className="choice">
          Restore a copy
          <input
            className="sr-only"
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void restore(file);
            }}
          />
        </label>
      </div>
      <p role="status">{said}</p>
    </>
  );
}

const count = ({ matters: { length } }: Doc) => (length === 1 ? 'one matter' : `${length} matters`);
const here = () => {
  const saved = store.get();
  return 'doc' in saved ? `What’s here now holds ${count(saved.doc)}, and will be replaced.` : 'What’s here now can’t be read, and will be replaced.';
};

/** Saved data that can't be read stays exactly as it is until its owner decides what to do. */
export function Unreadable({ refused, raw, newer }: Extract<Snapshot, { refused: string }>) {
  return (
    <Screen>
      <section className="keeping">
        <h1 tabIndex={-1}>Tell can’t open what’s saved here</h1>
        <p>
          {newer ? 'It was saved by a newer version. Reload to get it, or close other tabs of Tell first.' : `The problem: ${refused}.`} Nothing has been changed.
        </p>
        {newer && (
          <button className="main" onClick={() => location.reload()}>
            Reload
          </button>
        )}
        {raw ? <Copies /> : null}
        {raw && !newer && (
          <button className="link" onClick={() => confirm('Delete what’s saved here and start empty? Save a copy first if you might want it.') && store.replace(EMPTY)}>
            Start empty
          </button>
        )}
      </section>
    </Screen>
  );
}
