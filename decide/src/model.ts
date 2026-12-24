// A matter is something its owner keeps going back and forth on. Each go at settling it is one
// sentence, "Keep them, unless the pads stop being made", finished or not. The last go is where the
// matter stands, and the ones before it are its history.

export interface Go {
  /** When it was finished or left, or last changed. */
  at: string;
  /** "If I had to say now: …" */
  call?: string;
  /** The one thing that would change that. */
  unless?: string;
  /** Whether that's the case has to be known before the answer can stand. */
  first?: true;
  /** "All I need to know is …": what stands in for an answer that can't be given yet. */
  need?: string;
  /** Put away until this day of the owner's calendar, YYYY-MM-DD. */
  until?: string;
  /** Answered: it ends in a full stop. */
  done?: true;
  /** Let go without an answer. */
  left?: true;
  /** The last time its owner came back to it and nothing had changed. */
  held?: string;
}

export interface Matter {
  id: string;
  /** What it's been called, first name first. Finding it by other words adds them. */
  names: string[];
  /** "All I wanted was …". It belongs to the matter, so it outlasts any one answer. */
  aim?: string;
  goes: Go[];
}

export interface Doc {
  /** Never a number called `schema`: Tell 6 would take a backup for an earlier Tell and put it in place of the player's record. */
  app: 'tell-decide';
  version: 1;
  /** Newest first. */
  matters: Matter[];
}

export const EMPTY: Doc = { app: 'tell-decide', version: 1, matters: [] };

export const last = (matter: Matter): Go => matter.goes[matter.goes.length - 1];

/** The owner's own calendar day: something put away comes back on their day, not on UTC's. */
export function day(date: Date) {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** Still wants an answer, and hasn't been left or put away for later. */
export const isOpen = (matter: Matter, today: string) => {
  const { done, left, until = '' } = last(matter);
  return !done && !left && until <= today;
};

/* ---- Changes. Each takes a record and gives back a new one; `at` is always passed in. ---- */

export type Change = (doc: Doc) => Doc;

export const inTurn =
  (...changes: Change[]): Change =>
  (doc) =>
    changes.reduce((d, change) => change(d), doc);

/** Put a matter back exactly as given, or take it out: how anything is undone. */
export const put =
  (id: string, matter: Matter | undefined): Change =>
  (doc) => {
    const found = doc.matters.some((m) => m.id === id);
    if (!matter) return found ? { ...doc, matters: doc.matters.filter((m) => m.id !== id) } : doc;
    return { ...doc, matters: found ? doc.matters.map((m) => (m.id === id ? matter : m)) : [matter, ...doc.matters] };
  };

const change =
  (id: string, to: (matter: Matter) => Matter): Change =>
  (doc) => ({ ...doc, matters: doc.matters.map((m) => (m.id === id ? to(m) : m)) });

/** Change the sentence being written. A finished one is never rewritten: this starts the next. One that was left is taken up again. */
export const write = (id: string, words: Partial<Omit<Go, 'at'>>, at: string): Change =>
  change(id, (m) => {
    const now = last(m);
    return now.done ? { ...m, goes: [...m.goes, tidy({ ...words, at })] } : { ...m, goes: [...m.goes.slice(0, -1), tidy({ ...now, left: undefined, ...words, at })] };
  });

/** Something has changed: start again, with what was said before kept beneath. */
export const again = (id: string, at: string): Change => change(id, (m) => ({ ...m, goes: [...m.goes, { at }] }));

/** Nothing has changed: the answer stands. If a new sentence had been started, it goes. */
export const hold = (id: string, at: string): Change =>
  change(id, (m) => {
    const goes = last(m).done || m.goes.length === 1 ? m.goes : m.goes.slice(0, -1);
    const stands = goes[goes.length - 1];
    return { ...m, goes: stands.done ? [...goes.slice(0, -1), { ...stands, held: at }] : goes };
  });

export const wanted = (id: string, aim: string): Change => change(id, (m) => tidy({ ...m, aim }));

/** Correct what it's called. Nothing left of a name changes nothing. */
export const rename = (id: string, name: string): Change => change(id, (m) => (clean(name) ? { ...m, names: [clean(name), ...m.names.slice(1)] } : m));

export const alsoCalled = (id: string, name: string): Change =>
  change(id, (m) => (m.names.some((n) => n.toLowerCase() === name.toLowerCase()) ? m : { ...m, names: [...m.names, name] }));

/* ---- In words ---- */

/** Without the full stop, dots or spaces someone may have typed at the end. */
export const clean = (text: string) => text.trim().replace(/[\s.…,;:]+$/, '');
/** The same, for words that go into one of Tell's sentences: those end the way Tell ends them. */
export const said = (text = '') => text.trim().replace(/[\s.…,;:?!]+$/, '');
export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Someone may well write the whole sentence in the first blank. With something in both, each is kept as it is. */
export function parts({ call = '', unless = '' }: Go) {
  const whole = unless ? null : call.match(/^(.+?),?\s+unless\s+(.+)$/is);
  return { call: said(whole ? whole[1] : call), unless: said(whole ? whole[2] : unless).replace(/^unless\s+/i, '') };
}

/** An answer as it reads, without its full stop. */
export const answer = ({ call, unless }: Go) => capital(said(call)) + (call && unless ? `, unless ${said(unless)}` : '');

/** The one thing to find out, if it has come down to that. */
export const toFindOut = ({ call, unless, first, need }: Go) => (first ? `whether ${said(unless)}` : call ? '' : said(need));

/** What stands if the one thing to find out turns out not to be so. */
export const ifNot = ({ call }: Go) => `If not, ${/^(yes|no)$/i.test(said(call)) ? 'it’s a ' : ''}${said(call)}.`;

/** How a go reads, finished or not, without the full stop or dots it ends with. Nothing, if nothing's been said. */
export const soFar = (go: Go) => (toFindOut(go) ? `First find out ${toFindOut(go)}` : answer(go));

/** The two options, when that's how it was put: "Bosch or Dualit?" */
function options(name: string): string[] | null {
  const found = name.match(/^(?:.*[,;:.] *)?(?:(?:should|shall|do|will) (?:i|we) |whether to )?(.+?) or (?:just )?(?!not\b)([^,;:.?(]+)/i);
  return found && !/\byes$/i.test(found[1]) ? found.slice(1).map(clean) : null;
}

/** Answers to tap instead of type. */
export const offers = (name: string) => options(name) ?? (/^(which|what|who|when|where|how|why)\b/i.test(name) ? [] : ['yes', 'no']);

/**
 * For a friend or an assistant: one bounded question. The owner's leaning stays out of it, so it can't
 * lead the reply. With nothing to find out yet, it asks what that should be.
 */
export function question(matter: Matter) {
  const [name] = matter.names;
  const fact = toFindOut(last(matter));
  return [
    /[.?!]$/.test(name) ? name : `${name}.`,
    matter.aim && `All I wanted was ${said(matter.aim)}.`,
    fact
      ? `All I need to know is ${fact}. Help me find that out, and say how sure you are and why. Please don’t add other things to weigh up. If something else would clearly change the answer, name the one that matters most.`
      : 'What is the one thing this should depend on, that I could find out? Name only the one that matters most, and say why.',
    'I’ll decide.',
  ]
    .filter(Boolean)
    .join(' ');
}

/** Leaves out whatever has nothing in it: a blank holding only spaces is empty, and wouldn't be accepted back (validate.ts). */
const tidy = <T extends object>(from: T): T => Object.fromEntries(Object.entries(from).filter(([, v]) => v !== undefined && String(v).trim() !== '')) as T;
