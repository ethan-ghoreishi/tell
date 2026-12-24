import { useEffect } from 'react';
import { Kept } from './EverythingElse';
import type { Finish } from './Matter';
import { plain, recognise } from './match';
import { clean, inTurn, inView, last, leave, put, see, write, type Matter } from './model';
import { go } from './route';
import { store } from './store';
import { Blank, Lit, Row, Screen, Sentence, standing } from './ui';

const now = () => new Date().toISOString();

interface Props {
  matters: Matter[];
  today: string;
  typed: string;
  setTyped: (text: string) => void;
}

/** What's in the box, a matter to a line. */
export const linesIn = (typed: string) => [...new Map(typed.split('\n').map(clean).filter(Boolean).map((line) => [plain(line), line])).values()];

/** One box, and only what still wants something. What's typed is looked for before it's taken in, and anything found is only offered. */
export function Home({ matters, today, typed, setTyped }: Props) {
  const lines = linesIn(typed);
  // Shown for the sorting screen's address once there's nothing left to sort. Left like that, the next
  // several lines would open it at the first letter of the second.
  useEffect(() => {
    if (location.hash === '#/several') history.replaceState(history.state, '', '#/');
  });
  const begin = () => {
    if (lines.length > 1) return go('several');
    const id = crypto.randomUUID();
    store.update(put(id, { id, name: lines[0], goes: [{ is: 'open', at: now() }] }));
    setTyped('');
    go(`matter/${id}`);
  };
  const found = lines.length === 1 ? recognise(typed, matters).slice(0, 3) : [];
  // Words often miss, and sometimes find only the wrong one, so the rest are always there to look down.
  const rest = lines.length === 1 ? matters.filter((m) => !found.includes(m)) : [];
  const since = (m: Matter) => last(m).until ?? last(m).at;
  const open = matters.filter((m) => inView(m, today)).sort((a, b) => since(b).localeCompare(since(a)));

  return (
    <Screen
      foot={
        <a className="link" href="#/else">
          {matters.length ? 'Everything else' : 'Restore a copy'}
        </a>
      }
    >
      <p className="sr-only" role="status">
        {found.length ? `Found: ${found.map((m) => m.name).join(', ')}` : rest.length ? 'Nothing found by those words' : ''}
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
            {matters.length ? (
              <p className="sentence">Nothing here for now.</p>
            ) : (
              <>
                <p className="soft">You leave with an answer, one thing to find out, or neither for now.</p>
                <p className="sentence">Keep the old car, unless it fails its MOT.</p>
                <p className="sentence">First find out what the repair costs…</p>
                <Kept />
              </>
            )}
          </div>
        ))}
      {found.length > 0 && (
        <>
          <p className="soft">Is it one of these?</p>
          <ul>
            {found.map((m) => (
              <Row key={m.id} matter={m} typed={typed} note={standing(m, today)} />
            ))}
          </ul>
        </>
      )}
      {lines.length > 0 && (
        <button className={found.length ? 'choice' : 'main'} onClick={begin}>
          {found.length ? 'It’s something new' : 'Next'}
        </button>
      )}
      {rest.length > 0 && (
        <>
          <p className="soft">{found.length ? 'Or one of these?' : 'Nothing found by those words. Is it one of these?'}</p>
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

/** What's been said so far about several lines: which can't wait, and which aren't what Tell took them for. */
export const UNSORTED = { kept: [] as string[], turned: [] as string[] };

interface SeveralProps {
  lines: string[];
  matters: Matter[];
  today: string;
  sorted: typeof UNSORTED;
  setSorted: (sorted: typeof UNSORTED) => void;
  finish: Finish;
  done: () => void;
}

/**
 * Several at once: say which can't wait, and the rest are left for now, on purpose. A line is new
 * unless it's exactly what something here is called. Anything less is only pointed out, and one press
 * turns it round either way. What already has an answer is shown with it, and nothing here can reopen it.
 */
export function Several({ lines, matters, today, sorted, setSorted, finish, done }: SeveralProps) {
  const { kept, turned } = sorted;
  const turn = (list: string[], line: string) => (list.includes(line) ? list.filter((l) => l !== line) : [...list, line]);
  const answers = matters.filter((m) => last(m).is === 'stands');
  const items = lines.map((line) => {
    const same = matters.find((m) => plain(m.name) === plain(line));
    const like = same ?? recognise(line, answers)[0];
    const known = !!same !== turned.includes(line) ? like : undefined;
    return { line, like, known, keep: kept.includes(line) };
  });
  const unanswered = items.filter(({ known }) => !known || last(known).is !== 'stands');
  const keeping = unanswered.filter(({ keep }) => keep);
  const save = () => {
    const at = now();
    const each = unanswered.flatMap(({ line, known, keep }) => {
      const id = known?.id ?? crypto.randomUUID();
      if (!known) return { id, keep, change: put(id, { id, name: line, goes: [{ is: keep ? 'open' : 'left', at }] }) };
      // What's already left or put away stays exactly as it is, unless it can't wait.
      if (inView(known, today) === keep) return [];
      return { id, keep, change: !keep ? leave(id, at) : last(known).is === 'waiting' ? see(id, '', at) : write(id, {}, at) };
    });
    finish(
      each.map(({ id }) => id),
      inTurn(...each.map(({ change }) => change)),
      {
        title: keeping.length === unanswered.length ? 'All kept in view' : keeping.length ? 'The rest are left for now' : 'All left for now',
        left: each.filter(({ keep }) => !keep).map(({ id }) => id),
      },
    );
  };
  return (
    <Screen title="Which of these can’t wait?">
      <ul>
        {items.map(({ line, like, known, keep }) => {
          const answered = known && last(known).is === 'stands';
          return (
            <li key={line}>
              {answered ? (
                <p className="row">
                  <span className="name">{line}</span>
                  <span className="note">You’ve answered this:</span>
                  <Sentence of={last(known)} />
                </p>
              ) : (
                <label className="row tick">
                  <input type="checkbox" checked={keep} onChange={() => setSorted({ kept: turn(kept, line), turned })} />
                  <span className="name">{line}</span>
                  {known && <span className="note">{standing(known, today) ?? 'Already here'}</span>}
                </label>
              )}
              {like && !known && last(like).is === 'stands' && (
                <p className="like">
                  <span className="note">
                    You may have answered this: <Lit text={like.name} typed={line} />
                  </span>
                  <Sentence of={last(like)} typed={line} />
                </p>
              )}
              {like && (
                <button className="link" onClick={() => setSorted({ kept, turned: turn(turned, line) })}>
                  {known ? 'No, it’s something new' : 'It’s the same thing'}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <button className="main" onClick={unanswered.length ? save : done}>
        {!unanswered.length ? 'Done' : keeping.length === unanswered.length ? 'Keep them all in view' : keeping.length ? 'Leave the rest for now' : 'Leave them all for now'}
      </button>
    </Screen>
  );
}
