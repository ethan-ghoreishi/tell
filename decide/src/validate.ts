import type { Doc, Go, Matter } from './model';

// The one door for anything that comes in: this device's own saved record, and a backup being
// restored. It accepts a record completely or not at all, and says what is wrong with it.

export type Read = { doc: Doc } | { error: string; newer: boolean };

class Refusal extends Error {}
const refuse = (problem: string): never => {
  throw new Refusal(problem);
};

type Loose = Record<string, unknown>;
const object = (v: unknown, where: string): Loose => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Loose) : refuse(`${where} isn’t a record`));
const list = (v: unknown, where: string): unknown[] => (Array.isArray(v) ? v : refuse(`${where} isn’t a list`));
const words = (v: unknown, where: string): string => (typeof v === 'string' && v.trim() ? v : refuse(`${where} has no words`));
const when = (v: unknown, where: string): string => (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) && !Number.isNaN(Date.parse(v)) ? v : refuse(`${where} has no date`));
const dayIn = (v: unknown, where: string): string =>
  typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : refuse(`${where} has a day that isn’t one`);

/** Only the keys that are there, each checked. */
const some = <K extends string>(from: Loose, keys: readonly K[], check: (v: unknown, where: string) => string, where: string) =>
  Object.fromEntries(keys.filter((k) => from[k] !== undefined).map((k) => [k, check(from[k], where)])) as { [k in K]?: string };

function go(value: unknown, where: string): Go {
  const g = object(value, where);
  const marks = (['first', 'done', 'left'] as const).filter((k) => g[k] !== undefined);
  if (marks.some((k) => g[k] !== true)) refuse(`${where} has a mark that isn’t one`);
  if (g.done && (!g.call || g.first || g.left)) refuse(`${where} is finished without an answer`);
  if (g.first && !(g.call && g.unless)) refuse(`${where} has nothing to find out first`);
  return {
    at: when(g.at, where),
    ...some(g, ['call', 'unless', 'need'], words, where),
    ...some(g, ['until'], dayIn, where),
    ...some(g, ['held'], when, where),
    ...(Object.fromEntries(marks.map((k) => [k, true])) as Pick<Go, 'first' | 'done' | 'left'>),
  };
}

function matter(value: unknown, i: number): Matter {
  const where = `matter ${i + 1}`;
  const m = object(value, where);
  const names = list(m.names, `the name of ${where}`).map((n) => words(n, `the name of ${where}`));
  const goes = list(m.goes, `the history of ${where}`).map((g, j) => go(g, `${where}, answer ${j + 1},`));
  if (!names.length) refuse(`${where} has no name`);
  if (!goes.length) refuse(`${where} has no history`);
  return { id: words(m.id, `the id of ${where}`), names, ...some(m, ['aim'], words, where), goes };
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
    const matters = list(found.matters, 'its list of matters').map(matter);
    if (new Set(matters.map((m) => m.id)).size < matters.length) refuse('two of its matters have the same id');
    return { doc: { app: 'tell-decide', version: 1, matters } };
  } catch (e) {
    if (e instanceof Refusal) return { error: e.message, newer: false };
    throw e;
  }
}
