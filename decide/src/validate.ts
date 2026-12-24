import { canFollow, clean, day, HOLDS, said, type Doc, type Go, type Matter, type Standing } from './model';

// The one door for anything that comes in: this device's own saved record, and a copy being restored.
// It accepts a record completely or not at all, and says what is wrong with it. What it accepts, the
// app can show, open and change: every id works in an address, every go is in a state the app can put
// it in, and nothing is dropped without a word.

export type Read = { doc: Doc } | { error: string; newer: boolean };

class Refusal extends Error {}
const refuse = (problem: string): never => {
  throw new Refusal(problem);
};

type Loose = Record<string, unknown>;
const object = (v: unknown, where: string): Loose => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Loose) : refuse(`${where} isn’t a record`));
const list = (v: unknown, where: string): unknown[] => (Array.isArray(v) ? v : refuse(`${where} isn’t a list`));
const only = (from: Loose, keys: readonly string[], where: string) => {
  const extra = Object.keys(from).find((key) => !keys.includes(key));
  if (extra !== undefined) refuse(`${where} holds “${extra}”, which doesn’t belong there`);
};
const words = (v: unknown, where: string): string => (typeof v === 'string' && v.trim() ? v : refuse(`${where} has no words`));
/** Each must come back exactly as it was written: `Date` takes 31 February for the 3rd of March. */
const when = (v: unknown, where: string): string => {
  const date = new Date(typeof v === 'string' ? v : NaN);
  return !Number.isNaN(date.getTime()) && date.toISOString() === v ? v : refuse(`${where} has no date`);
};
const calendarDay = (v: unknown, where: string): string => (typeof v === 'string' && /^\d/.test(v) && day(new Date(`${v}T12:00`)) === v ? v : refuse(`${where} has a day that isn’t one`));

const CHECKS = { call: words, unless: words, need: words, until: calendarDay, held: when };

function go(value: unknown, where: string): Go {
  const g = object(value, where);
  if (typeof g.is !== 'string' || !Object.hasOwn(HOLDS, g.is)) refuse(`${where} doesn’t say where it stands`);
  const is = g.is as Standing;
  only(g, ['is', 'at', ...HOLDS[is]], where);
  const held = HOLDS[is].filter((key) => g[key] !== undefined).map((key) => [key, CHECKS[key](g[key], where)]);
  const read: Go = { is, at: when(g.at, where), ...Object.fromEntries(held) };
  const { call, unless, need } = read;
  if (is === 'stands' && !said(call)) refuse(`${where} stands without an answer`);
  if (is === 'waiting' && !(need ? said(need) && !call && !unless : said(call) && said(unless))) refuse(`${where} has nothing to find out first`);
  return read;
}

function matter(value: unknown, i: number): Matter {
  const where = `matter ${i + 1}`;
  const m = object(value, where);
  only(m, ['id', 'name', 'goes'], where);
  if (typeof m.id !== 'string' || !/^[\w-]+$/.test(m.id)) refuse(`${where} has an id that can’t be opened`);
  if (!clean(words(m.name, `the name of ${where}`))) refuse(`the name of ${where} has no words`);
  const goes = list(m.goes, `the history of ${where}`).map((g, j) => go(g, `${where}, answer ${j + 1},`));
  if (!goes.length) refuse(`${where} has no history`);
  if (!goes.slice(0, -1).every(canFollow)) refuse(`${where} has a history of something other than answers`);
  return { id: m.id as string, name: m.name as string, goes };
}

export function read(text: string): Read {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { error: 'it isn’t readable as JSON', newer: false };
  }
  try {
    const found = object(value, 'it');
    if (found.app !== 'tell-decide') refuse('schema' in found ? 'it belongs to the other Tell, the game' : 'it isn’t from Tell Decide');
    if (typeof found.version === 'number' && found.version > 1) return { error: 'it was saved by a newer version of this app', newer: true };
    if (found.version !== 1) refuse('it has no version');
    only(found, ['app', 'version', 'matters'], 'it');
    const matters = list(found.matters, 'its list of matters').map(matter);
    if (new Set(matters.map((m) => m.id)).size < matters.length) refuse('two of its matters have the same id');
    return { doc: { app: 'tell-decide', version: 1, matters } };
  } catch (e) {
    if (e instanceof Refusal) return { error: e.message, newer: false };
    throw e;
  }
}
