import { useEffect, useLayoutEffect, useRef, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { lit } from './match';
import { day, inView, last, soFar, type Go, type Matter } from './model';
import { back, go } from './route';

/** One screen: its heading, with a way back beside it, what it holds, and what stays in view at its foot. */
export function Screen({ title, foot, children }: { title?: ReactNode; foot?: ReactNode; children: ReactNode }) {
  useKeptFocus();
  const main = useRef<HTMLElement>(null);
  // Back to where someone was in a list they're looking down (route.ts).
  useLayoutEffect(() => {
    if (history.state?.top) main.current!.scrollTop = history.state.top;
  }, []);
  return (
    <div className="screen">
      <main ref={main}>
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

/** A blank that opens with the keyboard has its caret after what's there, not before it. Setting that stops WebKit bringing it into view. */
const caretLast = (field: HTMLTextAreaElement | null) => {
  if (!field || field !== document.activeElement) return;
  field.setSelectionRange(field.value.length, field.value.length);
  field.scrollIntoView({ block: 'center' });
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

/** A sentence with its ending: a full stop once it's an answer that stands, and three dots while it isn't. */
export const Sentence = ({ of, typed = '' }: { of: Go; typed?: string }) => (
  <span className="said">
    <Lit text={soFar(of)} typed={typed} />
    {of.is === 'stands' ? '.' : '…'}
  </span>
);

/** A matter in a list: its name and what it has come to, or its name alone in a list to look down. */
export function Row({ matter, typed = '', note, brief }: { matter: Matter; typed?: string; note?: string; brief?: boolean }) {
  const now = last(matter);
  // Looked at again, with nothing said yet: what was said before is still worth seeing.
  const before = matter.goes[matter.goes.length - 2];
  return (
    <li>
      <a
        className="row"
        href={`#/matter/${matter.id}`}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          go(`matter/${matter.id}`);
        }}
      >
        <span className="name">
          <Lit text={matter.name} typed={typed} />
        </span>
        {!brief && (
          <>
            {soFar(now) ? (
              <Sentence of={now} typed={typed} />
            ) : (
              before && (
                <span className="note">
                  Before: <Sentence of={before} typed={typed} />
                </span>
              )
            )}
            {note && <span className="note">{note}</span>}
          </>
        )}
      </a>
    </li>
  );
}

/** Where a matter that isn't in view stands, and since when. */
export function standing(matter: Matter, today: string) {
  const { is, until, at } = last(matter);
  if (is === 'stands') return `You said this ${onDay(new Date(at))}`;
  if (inView(matter, today)) return undefined;
  return until ? `Back on ${dated(dayOf(until))}` : `You left this ${onDay(new Date(at))}`;
}

const DAY_MONTH = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' });
const DAY_MONTH_YEAR = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export const dated = (date: Date) => (date.getFullYear() === new Date().getFullYear() ? DAY_MONTH : DAY_MONTH_YEAR).format(date);
/** A calendar day as a date, at noon so that no change of clocks can move it. */
export const dayOf = (until: string) => new Date(`${until}T12:00`);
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
