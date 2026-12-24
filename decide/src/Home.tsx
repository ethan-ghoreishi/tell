import { useState } from 'react';
import { Kept } from './Finished';
import { Answered, type Finish } from './Matter';
import { addsTo, recognise } from './match';
import { again, clean, inTurn, isOpen, last, put, write, type Change, type Matter } from './model';
import { go } from './route';
import { store } from './store';
import { Also, Blank, dated, Lit, onDay, Row, Screen, Sentence } from './ui';

const now = () => new Date().toISOString();

interface Props {
  matters: Matter[];
  today: string;
  typed: string;
  setTyped: (text: string) => void;
  finish: Finish;
}

/** What's in the box, a matter to a line. */
export const linesIn = (typed: string) => [...new Set(typed.split('\n').map(clean).filter(Boolean))];

/** One box, and only what still wants an answer. What's typed is looked for before it's taken in. */
export function Home({ matters, today, typed, setTyped, finish }: Props) {
  const lines = linesIn(typed);
  const begin = () => {
    if (lines.length > 1) return go('several');
    const id = crypto.randomUUID();
    store.update(put(id, { id, names: lines, goes: [{ at: now() }] }));
    setTyped('');
    go(`matter/${id}`);
  };
  const found = lines.length === 1 ? recognise(typed, matters).slice(0, 4) : [];
  const answered = found[0] && last(found[0]).done ? found[0] : undefined;
  // Words often miss, and sometimes find only the wrong one, so the rest are always there to look down.
  const rest = lines.length === 1 ? matters.filter((m) => !found.includes(m)) : [];
  const open = matters.filter((m) => isOpen(m, today)).sort((a, b) => (last(b).until ?? last(b).at).localeCompare(last(a).until ?? last(a).at));

  return (
    <Screen
      foot={
        <a className="link" href="#/finished">
          {matters.length ? 'Finished' : 'Restore a copy'}
        </a>
      }
    >
      <p className="sr-only" role="status">
        {found.length ? `Found: ${found.map((m) => m.names[0]).join(', ')}` : rest.length ? 'Nothing found by those words' : ''}
      </p>
      <div className={typed ? 'title typing' : 'title'}>
        <h1 tabIndex={-1}>
          <label htmlFor="box">What are you going back and forth on?</label>
        </h1>
      </div>
      <div className="box">
        <Blank id="box" value={typed} onChange={setTyped} placeholder="A few words. One per line if there are several." />
        {typed && (
          <button
            className="clear"
            aria-label="Clear"
            onClick={() => {
              setTyped('');
              document.getElementById('box')?.focus();
            }}
          >
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M1 1l10 10M11 1L1 11" />
            </svg>
          </button>
        )}
      </div>
      {!lines.length &&
        (open.length ? (
          <ul>
            {open.map((m) => (
              <Row key={m.id} matter={m} />
            ))}
          </ul>
        ) : (
          <div className="rest">
            {!matters.length && <p className="soft">You leave with an answer, like</p>}
            <p className="sentence">{matters.length ? 'Nothing left open.' : 'Keep the old car, unless it fails its MOT.'}</p>
            {!matters.length && <Kept />}
          </div>
        ))}
      {answered && (
        <>
          <h2 className="name found">
            <Lit text={answered.names[0]} typed={typed} />
          </h2>
          <Answered matter={answered} typed={typed} finish={finish} />
        </>
      )}
      {found.length > (answered ? 1 : 0) && (
        <ul>
          {found.slice(answered ? 1 : 0).map((m) => (
            <Row key={m.id} matter={m} typed={typed} note={standing(m, today)} />
          ))}
        </ul>
      )}
      {lines.length > 0 && (
        <button className={found.length ? 'choice' : 'main'} onClick={begin}>
          {found.length ? 'It’s something new' : 'Next'}
        </button>
      )}
      {rest.length > 0 && (
        <>
          <p className="soft">{found.length ? 'Or is it one of these?' : 'Nothing found by those words. Is it one of these?'}</p>
          <ul>
            {rest.map((m) => (
              <Row key={m.id} matter={m} typed={typed} brief />
            ))}
          </ul>
        </>
      )}
    </Screen>
  );
}

/** Where a matter that's been found stands, when that isn't simply open. */
function standing(matter: Matter, today: string) {
  const { done, left, until = '', at } = last(matter);
  if (done) return `You said this ${onDay(new Date(at))}`;
  if (left) return `You left this ${onDay(new Date(at))}`;
  return until > today ? `Put away until ${dated(new Date(`${until}T12:00`))}` : undefined;
}

/** Several at once: say which can't be left, and the rest are let go for now, on purpose. */
export function Several({ lines, matters, today, finish }: { lines: string[]; matters: Matter[]; today: string; finish: Finish }) {
  const [kept, setKept] = useState<string[]>([]);
  const [fresh, setFresh] = useState<string[]>([]);
  // A line that says nothing new about just one thing already here is taken to mean that. It's a guess
  // from the words, so it's shown as one, and one press makes the line something new.
  const items = lines.map((line) => {
    const same = fresh.includes(line) ? [] : recognise(line, matters).filter((m) => !addsTo(m.names, line));
    const known = same.length === 1 ? same[0] : undefined;
    return { line, known, id: known?.id ?? crypto.randomUUID() };
  });
  const leaving = kept.length < lines.length;
  const save = () => {
    const at = now();
    // Two lines can mean the same matter. It's dealt with once, and kept if either is ticked.
    const each = [...new Map(items.toReversed().map((item) => [item.id, item])).values()];
    const changes = each.map(({ line, known, id }): Change => {
      const keep = items.some((item) => item.id === id && kept.includes(item.line));
      if (!known) return put(id, { id, names: [line], goes: [keep ? { at } : { at, left: true }] });
      // What's already answered, left or put away stays exactly as it is, unless it can't be left.
      if (!keep && !isOpen(known, today)) return (doc) => doc;
      return last(known).done ? again(id, at) : write(id, { left: keep ? undefined : true, until: undefined }, at);
    });
    finish(
      each.map(({ id }) => id),
      inTurn(...changes),
      leaving ? 'They’re kept. If one comes back to you, type it.' : undefined,
      !leaving ? 'Keep them all' : kept.length ? 'Leave the rest' : 'Leave them all',
    );
  };
  return (
    <Screen title="Which of these can’t be left?">
      <ul>
        {items.map(({ line, known }) => (
          <li key={line}>
            <label className="row tick">
              <input type="checkbox" checked={kept.includes(line)} onChange={(e) => setKept(e.target.checked ? [...kept, line] : kept.filter((k) => k !== line))} />
              <span className="name">{line}</span>
              {known && (
                <>
                  <span className="note">
                    Same as <Lit text={known.names[0]} typed={line} />?
                  </span>
                  <Also matter={known} typed={line} />
                  <Sentence of={last(known)} typed={line} />
                </>
              )}
            </label>
            {known && (
              <button
                className="link"
                onClick={(e) => {
                  setFresh([...fresh, line]);
                  // This button is about to go, so whoever pressed it stays on its line.
                  e.currentTarget.closest('li')!.querySelector('input')!.focus();
                }}
              >
                No, it’s something new
              </button>
            )}
          </li>
        ))}
      </ul>
      <button className="main" onClick={save}>
        {!leaving ? 'Keep them all' : kept.length ? 'Leave the rest for now' : 'Leave them all for now'}
      </button>
    </Screen>
  );
}
