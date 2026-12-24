import { useEffect, useRef, useState } from 'react';
import { answer, canFollow, capital, day, hold, ifNot, last, leave, offers, parts, put, question, rename, said, see, settle, toFindOut, wait, write, type Change, type Go, type Matter } from './model';
import { back } from './route';
import { store } from './store';
import { Blank, dated, dayOf, onDay, Screen, Sentence, useKeptFocus } from './ui';

/** Makes a change to these matters, then shows what it came to, with a way to take it back. Several come to one title, with the ones that were left. */
export type Finish = (ids: string[], change: Change, came?: { line?: string; title?: string; left?: string[] }) => void;

const at = () => new Date().toISOString();
const STANDS = { line: 'It stands.' };

export function MatterPage({ matter, finish }: { matter: Matter; finish: Finish }) {
  const { id } = matter;
  const now = last(matter);
  // Another go has been asked for. It begins with its first word, so only looking changes nothing.
  const [afresh, setAfresh] = useState(false);
  const [editing, setEditing] = useState(false);
  const beginning = afresh && canFollow(now);
  const before = beginning ? matter.goes : matter.goes.slice(0, -1);
  const [name, setName] = useState<{ was: string; text: string } | null>(null);
  const remove = () => {
    if (!confirm(`Delete “${matter.name}” and everything said about it? This can’t be undone.`)) return;
    store.update(put(id, undefined));
    back();
  };
  return (
    <Screen
      title={
        name ? (
          <Blank
            autoFocus
            aria-label="What it’s called"
            value={name.text}
            onChange={(text) => {
              setName({ ...name, text });
              store.update(rename(id, text.trim() ? text : name.was));
            }}
            onEnter={() => setName(null)}
            onBlur={() => setName(null)}
            enterKeyHint="done"
          />
        ) : (
          matter.name
        )
      }
      foot={
        <div className="choices links quiet">
          <button className="link" onClick={() => setName({ was: matter.name, text: matter.name })}>
            Rename
          </button>
          <button className="link" onClick={remove}>
            Delete
          </button>
        </div>
      }
    >
      {now.is === 'stands' && !afresh ? (
        <Answered id={id} given={now} finish={finish} anew={() => setAfresh(true)} />
      ) : now.is === 'waiting' && now.unless && !afresh && !editing ? (
        <Waiting id={id} now={now} finish={finish} anew={() => setAfresh(true)} edit={() => setEditing(true)} />
      ) : (
        <Say matter={matter} now={beginning ? { is: 'open', at: now.at } : now} afresh={afresh} finish={finish} />
      )}
      {before.length > 0 && (
        <section className="before">
          <h2>Before</h2>
          <ol>
            {before.toReversed().map((g, i) => (
              <li key={g.at}>
                <Sentence of={g} /> {g.is === 'waiting' && `${ifNot(g)} `}
                <span className="soft">You said this {onDay(new Date(g.at))}.</span>
                {i === 0 && (afresh || now.is !== 'stands') && (
                  <button className="link" onClick={() => (beginning && g.is === 'waiting' ? setAfresh(false) : finish([id], hold(id, at()), g.is === 'stands' ? STANDS : undefined))}>
                    {g.is === 'waiting' ? 'Go back to that' : 'That still holds.'}
                  </button>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
    </Screen>
  );
}

/**
 * An answer that stands. The only question is whether the one thing that would change it is so, and "Not
 * that I know of" is enough, so nobody goes looking just to be sure. Otherwise nothing is asked: there's
 * always something new to know, but it matters only to someone who'd now say something else.
 */
function Answered({ id, given, finish, anew }: { id: string; given: Go; finish: Finish; anew: () => void }) {
  return (
    <section className="answered">
      <p className="sentence">{answer(given)}.</p>
      <div className="check" role={given.unless && 'group'} aria-labelledby={given.unless && 'check'}>
        {given.unless && <p id="check">Is that the case now?</p>}
        <div className="choices">
          <button className="choice" onClick={() => finish([id], hold(id, at()), STANDS)}>
            {given.unless ? 'Not that I know of.' : 'That still holds.'}
          </button>
          {given.unless && (
            <button className="choice" onClick={anew}>
              Yes
            </button>
          )}
        </div>
        <button className="link" onClick={anew}>
          I’d say something else now
        </button>
      </div>
      <p className="soft">
        You said this {onDay(new Date(given.at))}.{given.held && ` You last came back to it ${onDay(new Date(given.held))}.`}
      </p>
    </section>
  );
}

/** An answer that depends on something to find out first. Finding out settles it in one press, without going over it again. */
function Waiting({ id, now, finish, anew, edit }: { id: string; now: Go; finish: Finish; anew: () => void; edit: () => void }) {
  return (
    <section className="say">
      <p className="sentence">First find out {toFindOut(now)}…</p>
      <p>{ifNot(now)}</p>
      <div className="check" role="group" aria-labelledby="check">
        <p id="check">Is that the case?</p>
        <div className="choices">
          <button className="choice" onClick={() => finish([id], settle(id, { call: now.call }, at(), true))}>
            No.
          </button>
          <button className="choice" onClick={anew}>
            Yes
          </button>
        </div>
        <div className="choices links">
          <button className="link" onClick={() => finish([id], wait(id, now, at()))}>
            Don’t know yet…
          </button>
          <button className="link" onClick={() => finish([id], settle(id, now, at()))}>
            Go with it anyway.
          </button>
          <button className="link" onClick={edit}>
            Change the words
          </button>
        </div>
      </div>
    </section>
  );
}

const next = () => document.getElementById('next')?.focus();

/** The sentence being written. Every word is saved as it's typed, so leaving at any point loses nothing. */
function Say({ matter, now, afresh, finish }: { matter: Matter; now: Go; afresh: boolean; finish: Finish }) {
  const { id, name } = matter;
  const [stuck, setStuck] = useState<'needs' | 'choosing' | null>(null);
  const { call, unless } = parts(now);
  const need = said(now.need);
  useKeptFocus();
  const set = (words: Partial<Go>) => store.update(write(id, words, at(), afresh));

  if (stuck === 'needs') {
    return (
      <section className="say">
        <label>
          To decide, I’d need to know
          <Blank autoFocus autoCapitalize="none" placeholder="what it costs, whether they’d mind" value={now.need ?? ''} onChange={(text) => set({ need: text, call: '', unless: '' })} onEnter={next} enterKeyHint="done" />
        </label>
        {need ? (
          <div className="check" role="group" aria-labelledby="check">
            <p id="check">Could you find that out, and would it settle this?</p>
            <div className="choices" id="next" tabIndex={-1}>
              <button className="choice" onClick={() => finish([id], wait(id, { need }, at()))}>
                Yes…
              </button>
              <button
                className="choice"
                onClick={() => {
                  set({ need: '' });
                  setStuck('choosing');
                }}
              >
                No
              </button>
            </div>
          </div>
        ) : (
          <div className="choices" id="next" tabIndex={-1}>
            <button className="choice" onClick={() => setStuck('choosing')}>
              I can’t name anything
            </button>
          </div>
        )}
        <Ask matter={matter} need={need} />
      </section>
    );
  }

  return (
    <section className="say">
      {now.is === 'left' && <p className="soft">You left this {onDay(new Date(now.at))}.</p>}
      <label>
        {stuck ? 'Then finding out more may not settle it. Which could you live with?' : 'If I had to say now:'}
        <Blank
          autoFocus={!need && now.is !== 'left' && (!now.call || now.is === 'waiting')}
          autoCapitalize="none"
          placeholder={stuck ? 'or a way to try one first' : undefined}
          value={now.call ?? ''}
          onChange={(text) => set({ call: text })}
          onEnter={() => document.getElementById('unless')?.focus()}
        />
      </label>
      {!call && (
        <div className="choices">
          {offers(name).map((text) => (
            <button key={text} className="choice" onClick={() => set({ call: text })}>
              {capital(text)}
            </button>
          ))}
        </div>
      )}
      {call && (
        <>
          <label>
            unless
            <Blank id="unless" autoCapitalize="none" placeholder="only if something comes to mind" value={now.unless ?? ''} onChange={(text) => set({ unless: text })} onEnter={next} enterKeyHint="done" />
          </label>
          <div className="choices" id="next" tabIndex={-1}>
            <button className={unless ? 'choice' : 'main'} onClick={() => finish([id], settle(id, { call, unless }, at()), { line: unless && 'Tell can’t watch for that. If it happens, come back.' })}>
              Go with that.
            </button>
            {unless && (
              <button className="choice" onClick={() => finish([id], wait(id, { call, unless }, at()))}>
                I need to know that first…
              </button>
            )}
          </div>
        </>
      )}
      {!call && need && !stuck && <p>You needed to know {need}.</p>}
      <div className="choices links">
        {!call && !stuck && (
          <button className="link" onClick={() => (need ? finish([id], wait(id, { need }, at())) : setStuck('needs'))}>
            {need ? 'I still don’t know…' : 'I can’t say…'}
          </button>
        )}
        {!call && !stuck && need && (
          <button className="link" onClick={() => setStuck('needs')}>
            Change the words
          </button>
        )}
        <button className="link" onClick={() => finish([id], leave(id, at(), afresh))}>
          Leave it for now
        </button>
      </div>
    </section>
  );
}

interface OutcomeProps {
  /** What it's about, unless there were several. */
  matter?: Matter;
  title?: string;
  line?: string;
  /** Those that were left, or are waiting: they can be given a day. */
  later: Matter[];
  undo: () => void;
  done: () => void;
}

/** What it came to, alone on the screen. Only an answer that stands gets the full stop. */
export function Outcome({ matter, title, line, later, undo, done }: OutcomeProps) {
  const now = matter && last(matter);
  const fact = now?.is === 'waiting' && toFindOut(now);
  return (
    <Screen
      foot={
        <div className="choices">
          <button className="main" onClick={done}>
            Done
          </button>
          <button className="link" onClick={undo}>
            Undo
          </button>
        </div>
      }
    >
      <section className="outcome">
        {matter && <p className="name">{matter.name}</p>}
        <h1 className="sentence" tabIndex={-1}>
          {fact ? (
            `First find out ${fact}…`
          ) : now?.is === 'stands' ? (
            <>
              {answer(now)}
              <span className="stop">.</span>
            </>
          ) : (
            (title ?? 'Left for now')
          )}
        </h1>
        {fact && now?.call && <p>{ifNot(now)}</p>}
        {line && <p>{line}</p>}
        {later.length > 0 && <Away matters={later} />}
        {matter && fact && <Ask matter={matter} need={fact} />}
      </section>
    </Screen>
  );
}

/** One question for a friend or an assistant, to read and change before it's copied. What comes back isn't kept here. */
function Ask({ matter, need }: { matter: Matter; need: string }) {
  const [open, setOpen] = useState(false);
  const [changed, setChanged] = useState<string | null>(null);
  const [told, setTold] = useState('');
  const shown = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) shown.current?.scrollIntoView({ block: 'nearest' });
  }, [open]);
  const text = changed ?? question(matter, need);
  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setTold('Copied.'),
      () => setTold('This browser won’t copy it. Select the words and copy them yourself.'),
    );
  return (
    <div className="ask">
      <button className="link" aria-expanded={open} onClick={() => setOpen(!open)}>
        {need ? 'Ask someone' : 'Ask someone what it depends on'}
      </button>
      {open && (
        <div ref={shown}>
          <label>
            This is everything they’ll see. Change what you like.
            <Blank
              value={text}
              onChange={(words) => {
                setChanged(words);
                setTold('');
              }}
            />
          </label>
          <div className="choices">
            <button className="choice" onClick={copy}>
              Copy
            </button>
            <p role="status">{told}</p>
          </div>
        </div>
      )}
    </div>
  );
}

const inDays = (n: number) => {
  const date = new Date();
  date.setDate(date.getDate() + n);
  return day(date);
};

/** When to see something again that has no answer yet. */
function Away({ matters }: { matters: Matter[] }) {
  const { is, until: chosen = '' } = last(matters[0]);
  const until = chosen > day(new Date()) ? chosen : '';
  const choose = (day: string) => store.update((doc) => matters.reduce((d, { id }) => see(id, day, at())(d), doc));
  const choices = [
    ['', is === 'waiting' ? 'Keep it in view' : matters.length > 1 ? 'If they come back to me' : 'If it comes back to me'],
    [inDays(1), 'Tomorrow'],
    [inDays(7), 'In a week'],
    [inDays(30), 'In a month'],
  ];
  const other = choices.every(([value]) => value !== until);
  return (
    <fieldset className="away">
      <legend>{matters.length > 1 ? 'See them again' : 'See it again'}</legend>
      <div className="choices">
        {choices.map(([value, label]) => (
          <label className="choice" key={label}>
            <input type="radio" name="until" checked={until === value} onChange={() => choose(value)} />
            {label}
          </label>
        ))}
        <label className={other ? 'choice chosen' : 'choice'}>
          {other ? dated(dayOf(until)) : 'Pick a day'}
          <input
            type="date"
            aria-label={other ? `Pick a day: ${dated(dayOf(until))}` : 'Pick a day'}
            min={inDays(1)}
            max="9999-12-31"
            onClick={(e) => e.currentTarget.showPicker?.()}
            onChange={(e) => e.target.value && e.target.validity.valid && choose(e.target.value)}
          />
        </label>
      </div>
      <p className="soft" role="status">
        {until
          ? `Back here from ${dated(dayOf(until))}. Tell can’t remind you, so a real deadline belongs in your calendar.`
          : is === 'left' && `Kept, without an answer. ${matters.length > 1 ? 'If one comes back to you, type it.' : 'If it comes back to you, type it.'}`}
      </p>
    </fieldset>
  );
}
