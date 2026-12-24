import { useEffect, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { lit } from './match';
import { answer, day, last, soFar, type Matter } from './model';
import { back, go } from './route';

/** One screen: its heading, with a way back beside it, what it holds, and what stays in view at its foot. */
export function Screen({ title, foot, children }: { title?: ReactNode; foot?: ReactNode; children: ReactNode }) {
  useKeptFocus();
  return (
    <div className="screen">
      <main>
        <div className="column">
          {title && (
            <div className="top">
              <button className="back" aria-label="Back" onClick={back}>
                <svg viewBox="0 0 12 20" aria-hidden="true">
                  <path d="M10 2L2 10l8 8" />
                </svg>
              </button>
              <h1 tabIndex={-1}>{title}</h1>
            </div>
          )}
          {children}
        </div>
      </main>
      {foot && <footer className="column">{foot}</footer>}
    </div>
  );
}

/** The last thing pressed or focused. */
let used: Node | null = null;
for (const type of ['click', 'focusin']) document.addEventListener(type, (e) => void (used = e.target as Node), true);

/**
 * When what was just used has gone, a keyboard or screen reader picks up from the heading. Only then:
 * a phone gives a tapped button no focus, so doing it every time would lose a listener's place.
 */
export const useKeptFocus = () =>
  useEffect(() => {
    if (document.activeElement === document.body && !used?.isConnected) document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  });

type BlankProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> & { value: string; onChange: (text: string) => void; onEnter?: () => void };

/** A blank that opens with the keyboard has its caret after what's there, not before it. */
const caretLast = (field: HTMLTextAreaElement | null) => {
  if (field && field === document.activeElement) field.setSelectionRange(field.value.length, field.value.length);
};

/** A blank to write in, as tall as what's in it: the same words, or its hint, stand unseen behind it. With `onEnter`, it holds one line of thought and Return moves on. */
export const Blank = ({ value, onChange, onEnter, ...rest }: BlankProps) => (
  <span className="blank">
    <span aria-hidden="true" className={value ? undefined : 'hint'}>
      {value || rest.placeholder}{' '}
    </span>
    <textarea
      ref={caretLast}
      rows={1}
      enterKeyHint={onEnter && 'next'}
      value={value}
      onChange={(e) => onChange(onEnter ? e.target.value.replace(/\s*\n\s*/g, ' ') : e.target.value)}
      onKeyDown={(e) => {
        if (!onEnter || e.key !== 'Enter' || e.nativeEvent.isComposing) return;
        e.preventDefault();
        onEnter();
      }}
      {...rest}
    />
  </span>
);

/** Text with the words that matched what was typed marked, which is all a match is. */
export const Lit = ({ text, typed }: { text: string; typed: string }) => lit(text, typed).map(([piece, matched], i) => (matched ? <mark key={i}>{piece}</mark> : piece));

/** A sentence with its ending: three dots while it's unfinished, and a full stop once it isn't. */
export const Sentence = ({ matter, typed = '' }: { matter: Matter; typed?: string }) => {
  const now = last(matter);
  const text = now.done ? answer(now) : soFar(now);
  return (
    text && (
      <span className="said">
        <Lit text={text} typed={typed} />
        {now.done ? '.' : '…'}
      </span>
    )
  );
};

/** Another name it has been called, when that's what matched and its own name doesn't show why it was found. */
export const Also = ({ matter, typed }: { matter: Matter; typed: string }) => {
  const matches = (text: string) => lit(text, typed).some(([, matched]) => matched);
  const [name, ...others] = matter.names;
  const other = !matches(name) && others.find(matches);
  return (
    other && (
      <span className="note">
        Also called <Lit text={other} typed={typed} />
      </span>
    )
  );
};

/** A matter in a list. `brief` is its name alone, for a list to look down. */
export const Row = ({ matter, typed = '', note, brief }: { matter: Matter; typed?: string; note?: string; brief?: boolean }) => (
  <li>
    <a
      className="row"
      href={`#/matter/${matter.id}`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        go(`matter/${matter.id}`, typed);
      }}
    >
      <span className="name">
        <Lit text={matter.names[0]} typed={typed} />
      </span>
      {!brief && (
        <>
          <Also matter={matter} typed={typed} />
          <Sentence matter={matter} typed={typed} />
          {note && <span className="note">{note}</span>}
        </>
      )}
    </a>
  </li>
);

const DAY_MONTH = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' });
const DAY_MONTH_YEAR = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export const dated = (date: Date) => (date.getFullYear() === new Date().getFullYear() ? DAY_MONTH : DAY_MONTH_YEAR).format(date);
export const onDay = (date: Date) => (day(date) === day(new Date()) ? 'today' : `on ${dated(date)}`);

export function download(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  // A phone may ask before it saves, so what it's saving stays there while someone reads the question.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
