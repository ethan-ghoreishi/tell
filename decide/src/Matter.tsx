import { useEffect, useRef, useState } from 'react';
import { addsTo } from './match';
import { again, alsoCalled, answer, capital, clean, day, hold, ifNot, inTurn, last, offers, parts, put, question, rename, said, toFindOut, wanted, write, type Change, type Go, type Matter } from './model';
import { back, go, words } from './route';
import { store } from './store';
import { Also, Blank, dated, Lit, onDay, Screen, Sentence, useKeptFocus } from './ui';

/** Makes a change to these matters, then shows what it came to, with a way to take it back. */
export type Finish = (ids: string[], change: Change, line?: string, sentence?: string) => void;

const at = () => new Date().toISOString();

/** The words that led to a matter lead there next time, once its owner has done something with it. */
const tie = ({ id, names }: Matter, typed: string): Change => (addsTo(names, typed) ? alsoCalled(id, clean(typed)) : (doc) => doc);

/**
 * An answer already given, and the one thing that would reopen it. `typed` is what led back to it, if
 * words did. "Not that I know of" is enough to leave it standing, so nobody goes looking just to be sure.
 */
export function Answered({ matter, typed, finish }: { matter: Matter; typed: string; finish: Finish }) {
  const { id } = matter;
  const given = last(matter);
  const stands = () => finish([id], inTurn(tie(matter, typed), hold(id, at())), 'Nothing’s changed.');
  const reopen = () => {
    store.update(inTurn(tie(matter, typed), again(id, at())));
    go(`matter/${id}`);
  };
  return (
    <section className="answered">
      <p className="sentence">
        <Lit text={answer(given)} typed={typed} />.
      </p>
      <p className="soft">
        You said this {onDay(new Date(given.at))}.{given.held && ` Nothing had changed ${onDay(new Date(given.held))}.`} <Also matter={matter} typed={typed} />
      </p>
      <div className="check" role="group" aria-labelledby="check">
        <p id="check">{given.unless ? 'Is that the case now?' : 'You said nothing would change that.'}</p>
        <div className="choices">
          <button className="choice" onClick={stands}>
            {given.unless ? 'Not that I know of.' : 'That still holds.'}
          </button>
          {given.unless && (
            <button className="choice" onClick={reopen}>
              Yes
            </button>
          )}
        </div>
        <button className="link" onClick={reopen}>
          {given.unless ? 'Something else has changed' : 'Something has changed'}
        </button>
      </div>
    </section>
  );
}

export function MatterPage({ matter, finish }: { matter: Matter; finish: Finish }) {
  const typed = words();
  const { done, left, at: when } = last(matter);
  const before = matter.goes.slice(0, -1).filter((g) => g.call);
  const [name, setName] = useState<string | null>(null);
  const named = () => {
    if (name) store.update(rename(matter.id, name));
    setName(null);
  };
  const remove = () => {
    if (!confirm(`Delete “${matter.names[0]}” and everything said about it? This can’t be undone.`)) return;
    store.update(put(matter.id, undefined));
    back();
  };
  return (
    <Screen
      title={name === null ? matter.names[0] : <Blank autoFocus aria-label="What it’s called" value={name} onChange={setName} onEnter={named} onBlur={named} enterKeyHint="done" />}
      foot={
        <div className="choices links quiet">
          <button className="link" onClick={() => setName(matter.names[0])}>
            Rename
          </button>
          <button className="link" onClick={remove}>
            Delete
          </button>
        </div>
      }
    >
      {left && <p className="soft">You left this {onDay(new Date(when))}.</p>}
      {done ? <Answered matter={matter} typed={typed} finish={finish} /> : <Say matter={matter} typed={typed} finish={finish} />}
      {before.length > 0 && (
        <section className="before">
          <h2>Before</h2>
          <ol>
            {before.toReversed().map((g, i) => (
              <li key={g.at}>
                <Sentence of={g} /> {g.first && `${ifNot(g)} `}
                <span className="soft">You said this {onDay(new Date(g.at))}.</span>
                {i === 0 && !done && (
                  <button className="link" onClick={() => finish([matter.id], hold(matter.id, at()), 'Nothing’s changed.')}>
                    That still holds.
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

/** The sentence being written. Every word is saved as it's typed, so leaving at any point loses nothing. */
function Say({ matter, typed, finish }: { matter: Matter; typed: string; finish: Finish }) {
  const { id, aim, names } = matter;
  const now = last(matter);
  const [cantSay, setCantSay] = useState(false);
  const [why, setWhy] = useState('');
  const [adding, setAdding] = useState(!!now.unless);
  const { call, unless } = parts(now);
  const need = said(now.need);
  useKeptFocus();
  const set = (words: Partial<Go>) => store.update(write(id, words, at()));
  /** The sentence as it stands, and what that makes it. */
  const end = (words: Partial<Go>, line?: string) =>
    finish([id], inTurn(tie(matter, typed), write(id, { call, unless, first: undefined, ...words }, at())), line);
  const settle = (line?: string) => end({ need: '', done: true, until: undefined }, line);
  const sayNow = (because: string) => {
    set({ need: '' });
    setWhy(because);
    setCantSay(false);
  };

  if (now.first) {
    return (
      <section className="say">
        {aim && <p>All I wanted was {said(aim)}.</p>}
        <p className="sentence">First find out {toFindOut(now)}…</p>
        <p>{ifNot(now)}</p>
        <div className="check" role="group" aria-labelledby="check">
          <p id="check">Is that the case?</p>
          <div className="choices">
            <button className="choice" onClick={() => settle()}>
              No.
            </button>
            <button
              className="choice"
              onClick={() => {
                store.update(again(id, at()));
                setAdding(false);
              }}
            >
              Yes
            </button>
          </div>
          <div className="choices links">
            <button className="link" onClick={() => end({ first: true })}>
              Don’t know yet…
            </button>
            <button className="link" onClick={() => set({ first: undefined })}>
              Change the words
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (cantSay) {
    return (
      <section className="say">
        <label>
          All I wanted was
          <Blank autoFocus autoCapitalize="none" value={aim ?? ''} onChange={(text) => store.update(wanted(id, text))} onEnter={() => document.getElementById('need')?.focus()} />
        </label>
        <label>
          All I need to know is
          <Blank id="need" autoCapitalize="none" placeholder="what it costs, whether they’d mind" value={now.need ?? ''} onChange={(text) => set({ need: text })} onEnter={() => (document.activeElement as HTMLElement).blur()} enterKeyHint="done" />
        </label>
        {need ? (
          <div className="check" role="group" aria-labelledby="check">
            <p id="check">Would that change what you’d do?</p>
            <div className="choices">
              <button className="choice" onClick={() => end({ need })}>
                Yes…
              </button>
              <button className="choice" onClick={() => sayNow(`Then you don’t need to know ${need}.`)}>
                No, I’d do the same
              </button>
            </div>
          </div>
        ) : (
          <div className="choices">
            <button className="choice" onClick={() => sayNow('If nothing would tell you, more looking won’t help. It’s down to you.')}>
              Nothing would tell me
            </button>
          </div>
        )}
        <Ask matter={matter} />
      </section>
    );
  }

  return (
    <section className="say">
      {(aim || need) && (
        <p>
          {aim && `All I wanted was ${said(aim)}. `}
          {need && `All I need to know is ${need}.`}
        </p>
      )}
      {why && !call && <p>{why}</p>}
      <label>
        If I had to say now:
        <Blank autoFocus={!now.call && !now.left} autoCapitalize="none" value={now.call ?? ''} onChange={(text) => set({ call: text })} onEnter={() => call && !unless && setAdding(true)} />
      </label>
      {!call && (
        <>
          <div className="choices">
            {offers(names[0]).map((text) => (
              <button key={text} className="choice" onClick={() => set({ call: text })}>
                {capital(text)}
              </button>
            ))}
          </div>
          <div className="choices links">
            <button className="link" onClick={() => setCantSay(true)}>
              Can’t say yet…
            </button>
            <button className="link" onClick={() => end({ left: true, until: undefined }, 'It’s kept. If it comes back to you, type it.')}>
              Leave it.
            </button>
          </div>
        </>
      )}
      {call && adding && (
        <label>
          unless
          <Blank autoFocus={!now.unless} autoCapitalize="none" placeholder="it breaks, or they say no" value={now.unless ?? ''} onChange={(text) => set({ unless: text })} onEnter={() => (document.activeElement as HTMLElement).blur()} enterKeyHint="done" />
        </label>
      )}
      {call && unless && (
        <div className="choices">
          <button className="choice" onClick={() => settle('Tell can’t watch for that. If it happens, come back.')}>
            That settles it.
          </button>
          <button className="choice" onClick={() => end({ need: '', first: true })}>
            I need to know that first…
          </button>
        </div>
      )}
      {call && !unless && (
        <div className="choices">
          {!adding && (
            <button className="choice" onClick={() => setAdding(true)}>
              Unless…
            </button>
          )}
          <button className="choice" onClick={() => settle()}>
            Nothing would change that.
          </button>
        </div>
      )}
    </section>
  );
}

/** What it came to, alone on the screen: answered, left, or down to one thing to find out. */
export function Outcome({ matter, sentence, line, undo, done }: { matter?: Matter; sentence?: string; line?: string; undo: () => void; done: () => void }) {
  const now = matter && last(matter);
  const fact = now && !now.done && !now.left && toFindOut(now);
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
        {matter && <p className="name">{matter.names[0]}</p>}
        {matter && fact ? (
          <>
            {matter.aim && <p>All I wanted was {said(matter.aim)}.</p>}
            <h1 className="sentence" tabIndex={-1}>
              First find out {fact}…
            </h1>
            {now.first && <p>{ifNot(now)}</p>}
            <Away matter={matter} />
            <Ask matter={matter} />
          </>
        ) : (
          <>
            <h1 className="sentence" tabIndex={-1}>
              {sentence ?? (now?.left ? 'Leave it' : now && answer(now))}
              <span className="stop">.</span>
            </h1>
            {line && <p>{line}</p>}
          </>
        )}
      </section>
    </Screen>
  );
}

/** One question for a friend or an assistant, shown as it was copied, or to copy by hand where the browser won't. */
function Ask({ matter }: { matter: Matter }) {
  const [told, setTold] = useState('');
  const shown = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (told) shown.current?.scrollIntoView({ block: 'nearest' });
  }, [told]);
  const text = question(matter);
  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setTold('Copied. Paste it to whoever you ask.'),
      () => setTold('Copy this to whoever you ask.'),
    );
  return (
    <div className="ask">
      <button className="link" onClick={copy}>
        Copy a question to ask someone
      </button>
      <div role="status" ref={shown}>
        {told && (
          <>
            <p>
              {told}
              {last(matter).call && ' It doesn’t say which way you lean, so that can’t lead them.'}
            </p>
            <p className="soft">{text}</p>
          </>
        )}
      </div>
    </div>
  );
}

const inDays = (n: number) => {
  const date = new Date();
  date.setDate(date.getDate() + n);
  return day(date);
};

/** When to see an unfinished matter again. */
function Away({ matter }: { matter: Matter }) {
  const chosen = last(matter).until ?? '';
  const until = chosen > day(new Date()) ? chosen : '';
  const see = (day: string) => store.update(write(matter.id, { until: day }, at()));
  const choices = [
    ['', 'Keep it in view'],
    [inDays(1), 'Tomorrow'],
    [inDays(7), 'In a week'],
    [inDays(30), 'In a month'],
  ];
  const other = choices.every(([value]) => value !== until);
  return (
    <fieldset className="away">
      <legend>See it again</legend>
      <div className="choices">
        {choices.map(([value, label]) => (
          <label className="choice" key={label}>
            <input type="radio" name="until" checked={until === value} onChange={() => see(value)} />
            {label}
          </label>
        ))}
        <label className={other ? 'choice chosen' : 'choice'}>
          {other ? dated(new Date(`${until}T12:00`)) : 'Pick a day'}
          <input
            type="date"
            min={inDays(1)}
            max="9999-12-31"
            onClick={(e) => e.currentTarget.showPicker?.()}
            onChange={(e) => e.target.value && e.target.validity.valid && see(e.target.value)}
          />
        </label>
      </div>
      {until && <p className="soft">Back here from {dated(new Date(`${until}T12:00`))}. Tell can’t remind you, so a real deadline belongs in your calendar.</p>}
    </fieldset>
  );
}
