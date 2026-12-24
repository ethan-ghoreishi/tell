// A matter is something its owner keeps going back and forth on. Each go at it is one sentence, "Keep
// them, unless the pads stop being made". The last go is where the matter stands, and the ones before
// it are its history.

/**
 * Where a go stands. `open`: being written. `waiting`: on the one thing to find out first. `stands`: an
 * answer, until something changes it. `left`: let go for now, with no answer.
 */
export type Standing = 'open' | 'waiting' | 'stands' | 'left';

export interface Go {
  is: Standing;
  /** When it came to that, or last changed. */
  at: string;
  /** "If I had to say now: …" */
  call?: string;
  /** The one thing that would change that. While it's waiting, whether it's so has to be known first. */
  unless?: string;
  /** "To decide, I'd need to know …": what stands in for an answer that can't be given yet. */
  need?: string;
  /** Out of view until this day of the owner's calendar, YYYY-MM-DD. */
  until?: string;
  /** The last time its owner came back to it and let it stand. */
  held?: string;
}

/** What a go may hold, by where it stands. Every change here, and everything read in (validate.ts), goes by this. */
export const HOLDS = {
  open: ['call', 'unless', 'need'],
  waiting: ['call', 'unless', 'need', 'until'],
  stands: ['call', 'unless', 'held'],
  left: ['call', 'unless', 'need', 'until'],
} as const satisfies Record<Standing, readonly (keyof Go)[]>;

export interface Matter {
  id: string;
  name: string;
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

/** Whether it still wants something from its owner today. What's left without a day comes back only when it's typed. */
export function inView(matter: Matter, today: string) {
  const { is, until } = last(matter);
  return is !== 'stands' && (until ? until <= today : is !== 'left');
}

/* ---- Changes. Each takes a record and gives back a new one; `at` is always passed in. ---- */

export type Change = (doc: Doc) => Doc;
type Words = Partial<Pick<Go, 'call' | 'unless' | 'need'>>;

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

/** Whether another go can follow this one, leaving it as history: an answer, or one that was waiting. */
export const canFollow = ({ is, call }: Go) => !!call && (is === 'stands' || is === 'waiting');

/**
 * The go being written comes to this. An answer is never rewritten: what follows one is the next go, and
 * so is anything said `afresh`, unless another tab has moved the matter on. A blank holding only spaces is
 * empty, and isn't kept.
 */
const come = (id: string, is: Standing, words: Partial<Go>, at: string, afresh = false) =>
  change(id, (m) => {
    const next = last(m).is === 'stands' || (afresh && canFollow(last(m)));
    const earlier = next ? m.goes : m.goes.slice(0, -1);
    const from: Partial<Go> = { ...(next ? {} : last(m)), ...words };
    const held = HOLDS[is].filter((key) => from[key]?.trim()).map((key) => [key, from[key]]);
    // Another go with every word of it taken out again never happened.
    if (afresh && is === 'open' && !held.length && earlier.length) return { ...m, goes: earlier };
    return { ...m, goes: [...earlier, { is, at, ...Object.fromEntries(held) }] };
  });

/** Words, as they're typed. They take up again whatever was left or put away. */
export const write = (id: string, words: Words, at: string, afresh?: boolean) => come(id, 'open', words, at, afresh);
/** The answer, as it was read when it was agreed to. */
export const settle = (id: string, { call, unless }: Words, at: string, afresh?: boolean) => come(id, 'stands', { call, unless }, at, afresh);
/** One thing to find out first: whether what would change the answer is so, or what's needed for there to be one. */
export const wait = (id: string, { call, unless, need }: Words, at: string) => come(id, 'waiting', { call, unless, need }, at);
/** Let go for now, keeping any words. */
export const leave = (id: string, at: string, afresh?: boolean) => come(id, 'left', { until: undefined }, at, afresh);

/** The day to see it again, or none. Only something waiting or left has one. */
export const see =
  (id: string, until: string, at: string): Change =>
  (doc) => {
    const is = doc.matters.filter((m) => m.id === id).map((m) => last(m).is)[0];
    return is === 'waiting' || is === 'left' ? come(id, is, { until }, at)(doc) : doc;
  };

/** What was said before still holds. If another go had been begun, it goes. */
export const hold = (id: string, at: string): Change =>
  change(id, (m) => {
    const goes = last(m).is === 'stands' || m.goes.length === 1 ? m.goes : m.goes.slice(0, -1);
    const stands = goes[goes.length - 1];
    return { ...m, goes: stands.is === 'stands' ? [...goes.slice(0, -1), { ...stands, held: at }] : goes };
  });

/** Correct what it's called. Nothing left of a name changes nothing. */
export const rename = (id: string, name: string): Change => change(id, (m) => (clean(name) ? { ...m, name: clean(name) } : m));

/* ---- In words ---- */

/** Without the full stop, dots or spaces someone may have typed at the end. */
export const clean = (text: string) => text.trim().replace(/[\s.…,;:]+$/, '');
/** The same, for words that go into one of Tell's sentences: those end the way Tell ends them. */
export const said = (text = '') => text.trim().replace(/[\s.…,;:?!]+$/, '');
export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Someone may well write the whole sentence in the first blank. With something in both, each is kept as it is. */
export function parts({ call = '', unless = '' }: Words) {
  const whole = unless ? null : call.match(/^(.+?),?\s+unless\s+(.+)$/is);
  return {
    call: said(whole ? whole[1].replace(/^not$/i, 'no') : call),
    unless: said(whole ? whole[2] : unless).replace(/^(?:unless|if)\s+/i, ''),
  };
}

/** An answer as it reads, without its full stop. */
export const answer = ({ call, unless }: Words) => capital(said(call)) + (call && unless ? `, unless ${said(unless)}` : '');

/** The one thing to find out, if it has come down to that. */
export const toFindOut = ({ is, call, unless, need }: Go) => (is === 'waiting' && unless ? `whether ${said(unless)}` : call ? '' : said(need));

/** What stands if the one thing to find out turns out not to be so. */
export const ifNot = ({ call }: Go) => `If not: ${capital(said(call))}.`;

/** How a go reads, finished or not, without the full stop or dots it ends with. Nothing, if nothing's been said. */
export const soFar = (go: Go) => (toFindOut(go) ? `First find out ${toFindOut(go)}` : answer(go));

/** The two options, where that's plainly how it was put: "Bosch or Dualit?" */
const EITHER = /^(?:(?:should|shall|do|will) (?:i|we) |whether to )?([^,;:]+?) or (?:just )?([^,;:?(]+)\??$/i;
const PART_OF_A_QUESTION = /^(?:is|are|am|was|would|should|could|can|do|does|will|either|maybe|if|which|what|who|when|where|how|why)\b/i;

/**
 * Answers to tap instead of type. Where it can't be sure of both options, it offers none: a list that
 * left one out would be choosing for its owner.
 */
export function offers(name: string): string[] {
  if (/ or (?!not?\b)/i.test(name)) {
    const either = name.match(EITHER)?.slice(1).map(clean) ?? [];
    return either.some((option) => PART_OF_A_QUESTION.test(option) || / or /i.test(option)) ? [] : either;
  }
  return /^(which|what|who|when|where|how|why|between)\b|\b(vs|versus)\b/i.test(name) ? [] : ['yes', 'no'];
}

/** For a friend or an assistant: one bounded question, for its owner to read and change before it goes anywhere. */
export function question({ name }: Matter, need: string) {
  return [
    /[.?!]$/.test(name) ? name : `${name}.`,
    need
      ? `All I need to know is ${need}. Help me find that out, and say how sure you are and why. Please don’t add other things to weigh up. If something else would clearly change the answer, name the one that matters most.`
      : 'What is the one thing this should depend on, that I could find out? Name only the one that matters most, and say why.',
    'I’ll decide.',
  ].join(' ');
}
