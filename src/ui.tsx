import { Fragment, createContext, useContext, useState, type ReactNode, type SVGProps } from 'react';
import { createPortal } from 'react-dom';

// Small shared pieces: the screen, icons, the content's plain text, file download.

const DockContext = createContext<HTMLElement | null>(null);

/**
 * A screen: a bar across the top, the part that scrolls, and the dock, where
 * the one next action always sits, under the thumb.
 */
export function Screen({ bar, tone, children }: { bar?: ReactNode; tone?: 'idea'; children: ReactNode }) {
  const [dock, setDock] = useState<HTMLElement | null>(null);
  return (
    <DockContext.Provider value={dock}>
      <div className={`app${tone ? ` tone-${tone}` : ''}`}>
        {bar && <header className="bar">{bar}</header>}
        <main className="main">
          <div className="main-inner">{children}</div>
        </main>
        <div className="dock" ref={setDock} />
      </div>
    </DockContext.Provider>
  );
}

/** Puts an action in the dock, from wherever on the screen it belongs. */
export function Dock({ children }: { children: ReactNode }) {
  const dock = useContext(DockContext);
  return dock && createPortal(children, dock);
}

export const Back = ({ to, children }: { to: string; children: ReactNode }) => (
  <a className="back" href={`#/${to}`}>
    <BackIcon />
    <span className="back-label">{children}</span>
  </a>
);

/** A new screen in place of the last one starts at the top, with its heading focused. */
export function toTop() {
  const main = document.querySelector('main');
  main?.scrollTo(0, 0);
  main?.querySelector<HTMLElement>('h1[tabindex="-1"]')?.focus({ preventScroll: true });
}

type IconProps = SVGProps<SVGSVGElement>;
const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const BackIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...p}>
    <path d="M14.5 5.5L8 12l6.5 6.5" {...stroke} />
  </svg>
);
export const CheckIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...p}>
    <path d="M5.5 12.5l4 4l9-9" {...stroke} strokeWidth={2.6} />
  </svg>
);
export const KeepIcon = ({ on, ...p }: IconProps & { on: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...p}>
    <path d="M7 4.5h10v15l-5-4l-5 4z" {...stroke} fill={on ? 'currentColor' : 'none'} />
  </svg>
);

/** Content text: paragraphs split by a blank line, *emphasis* for titles of works. */
export const Rich = ({ text }: { text: string }) =>
  text.split('\n\n').map((para, i) => (
    <p key={i}>
      <Inline text={para} />
    </p>
  ));

export const Inline = ({ text }: { text: string }): ReactNode => text.split('*').map((part, i) => (i % 2 ? <em key={i}>{part}</em> : <Fragment key={i}>{part}</Fragment>));

/** For an aria-label: the text without its markup. */
export const plain = (text: string) => text.replace(/\*/g, '');

export function download(filename: string, text: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The player's own calendar day, YYYY-MM-DD, for file names. */
export function localDay(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
