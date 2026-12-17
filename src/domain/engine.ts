import { FARES, SCHEMA, type Answer, type Idea, type Kept, type Meeting, type Open, type Option, type Round, type Step, type TellState } from './types';

// Pure transitions on the player's record, and everything derived from it:
// the round on the table, the idea that returns when it ends, and the Book.
// Content comes in as an argument and time as an explicit `now`. Nothing here
// describes the player: plays decide only which round comes next and which
// ideas have been met twice.

export interface Collection {
  rounds: Round[];
  ideas: Idea[];
}

export const emptyState = (): TellState => ({ schema: SCHEMA, plays: [], open: [], skipped: [], kept: [], archive: [] });

export const hasPlayed = (s: TellState, id: string) => s.plays.some((p) => p.round === id);
export const lastPlay = (s: TellState, id: string) => s.plays.filter((p) => p.round === id).at(-1);

// ---- Playing ---------------------------------------------------------------

const sharesIdea = (a: Round, b: Round) => a.meets.some((m) => b.meets.some((n) => n.idea === m.idea));

/**
 * The round Play offers next: the first, in the collection's order, not yet
 * played. One that shares an idea with the round just played waits its turn,
 * so an idea never comes straight back undisguised. Passed-over rounds return
 * once the rest are played, longest ago first. Null when all are played.
 */
export function nextUp(s: TellState, { rounds }: Collection): Round | null {
  const unplayed = rounds.filter((r) => !hasPlayed(s, r.id));
  const fresh = unplayed.filter((r) => !s.skipped.includes(r.id));
  const last = rounds.find((r) => r.id === s.plays.at(-1)?.round);
  if (fresh.length) return fresh.find((r) => !last || !sharesIdea(r, last)) ?? fresh[0];
  const back = s.skipped.find((id) => unplayed.some((r) => r.id === id));
  return unplayed.find((r) => r.id === back) ?? null;
}

/** Whether a saved place still fits its round: the same wording, and a step that exists. */
const fits = (o: Open, r: Round) => o.round === r.id && o.v === r.v && o.at <= r.steps.length;

/** The round on the table: the latest one begun and not over, else the next. */
export function onTable(s: TellState, c: Collection): { round: Round; open: Open } | null {
  for (const open of s.open) {
    const round = c.rounds.find((r) => fits(open, r));
    if (round) return { round, open };
  }
  const round = nextUp(s, c);
  return round && { round, open: start(round) };
}

const start = (r: Round): Open => ({ round: r.id, v: r.v, at: 0, answers: {} });
const put = (s: TellState, open: Open): TellState => ({ ...s, open: [open, ...s.open.filter((o) => o.round !== open.round)] });

/** Put a round on the table: where it was left, if it was never finished, else from the top. Any other round part-way waits behind it. */
export const begin = (s: TellState, r: Round): TellState => put(s, (!hasPlayed(s, r.id) && s.open.find((o) => fits(o, r))) || start(r));

/** Take a round off the table: it's over. */
export const clear = (s: TellState, id: string): TellState => ({ ...s, open: s.open.filter((o) => o.round !== id) });

export const skip = (s: TellState, id: string): TellState => ({ ...clear(s, id), skipped: [...s.skipped.filter((x) => x !== id), id] });

/** Why an answer can't belong to a step, or null. The one check, used when recording. */
export function answerProblem(step: Step, a: unknown): string | null {
  switch (step.kind) {
    case 'choose':
      return typeof a === 'string' && step.options.some((o) => o.id === a) ? null : 'is not one of the options';
    case 'estimate':
      return typeof a === 'number' && Number.isFinite(a) && a >= step.min && a <= step.max ? null : 'is outside the range';
    case 'order': {
      const ids = step.items.map((i) => i.id);
      return Array.isArray(a) && a.length === ids.length && ids.every((id) => a.includes(id as never)) ? null : 'does not place every item once';
    }
    case 'quickfire':
      return Array.isArray(a) && a.length === step.items.length && a.every((x) => x === 0 || x === 1) ? null : 'does not answer every item';
    case 'listen':
      return typeof a === 'number' && Number.isInteger(a) && a >= 0 ? null : 'is not a count';
  }
}

/** Answer the step on screen. The last answer finishes the round, and records it. A bad answer is a bug, never stored. */
export function answer(s: TellState, r: Round, open: Open, a: Answer, now: Date): TellState {
  const step = r.steps[open.at];
  const problem = answerProblem(step, a);
  if (problem) throw new Error(`${r.id}/${step.id}: the answer ${problem}`);
  const answers = { ...open.answers, [step.id]: a };
  const next = put(s, { ...open, answers });
  if (open.at < r.steps.length - 1) return next;
  const missing = r.steps.find((st) => answerProblem(st, answers[st.id]));
  if (missing) throw new Error(`${r.id}/${missing.id}: never answered`);
  return { ...next, plays: [...s.plays, { round: r.id, v: r.v, at: now.toISOString(), answers }], skipped: s.skipped.filter((id) => id !== r.id) };
}

/** On to the next step or, after the last, to the returning idea. */
export const advance = (s: TellState, open: Open): TellState => put(s, { ...open, at: open.at + 1 });

/** The answer to the returning idea's question. */
export const answerBack = (s: TellState, open: Open, back: string): TellState => put(s, { ...open, back });

// ---- An idea returns ---------------------------------------------------------

export interface Place {
  round: Round;
  meeting: Meeting;
  /** When the round was first played. */
  at: string;
}

/** The played rounds that meet an idea, in the order first played. */
export function places(s: TellState, { rounds }: Collection, idea: string): Place[] {
  const out: Place[] = [];
  for (const p of s.plays) {
    const round = rounds.find((r) => r.id === p.round);
    const meeting = round?.meets.find((m) => m.idea === idea);
    if (round && meeting && !out.some((x) => x.round.id === round.id)) out.push({ round, meeting, at: p.at });
  }
  return out;
}

export interface Return {
  idea: Idea;
  here: Place;
  /** The earlier round set beside this one. */
  there: Place;
  /** True when the idea was already in the Book: met in two rounds before this one. */
  known: boolean;
  /**
   * How it's put to the player:
   * round: which earlier round had the same idea in it?
   * idea: which idea from the Book was in this one?
   * contrast: it held in one and not in the other; what made the difference?
   * shown: nothing to choose between yet, so it's simply shown.
   */
  ask: 'round' | 'idea' | 'contrast' | 'shown';
  prompt?: string;
  options: Option[];
  answer?: string;
  reveal?: string;
  /** Other ideas this round shares with earlier ones, added to the Book without a question. */
  also: Place[];
}

const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
/** A fixed order that depends on the seed, so a question looks the same after a reload. */
const shuffled = <T>(xs: T[], seed: string, id: (x: T) => string) => [...xs].sort((a, b) => hash(seed + id(a)) - hash(seed + id(b)));

/**
 * The idea that returns as a round ends, if any round played before met one of
 * its ideas. One at most is asked about: first one whose other side has just
 * been met (it held in one round and not in the other), then one met for the
 * second time, then any other.
 */
export function returning(s: TellState, c: Collection, round: Round): Return | null {
  const at = lastPlay(s, round.id)?.at ?? '';
  const found = round.meets.flatMap((meeting) => {
    const idea = c.ideas.find((i) => i.id === meeting.idea);
    const before = places(s, c, meeting.idea).filter((p) => p.round.id !== round.id);
    if (!idea || !before.length) return [];
    const here: Place = { round, meeting, at };
    const held = before.filter((p) => p.meeting.fares === 'holds');
    const turned = before.filter((p) => p.meeting.ask);
    // The contrast belongs to the round where the idea didn't simply hold; it's asked once both sides are met.
    const pair = meeting.ask && held.length ? { there: held.at(-1)!, ask: meeting.ask } : meeting.fares === 'holds' && !held.length && turned.length ? { there: turned.at(-1)!, ask: turned.at(-1)!.meeting.ask! } : null;
    return [{ idea, here, before, pair }];
  });
  if (!found.length) return null;
  const main = found.find((f) => f.pair) ?? found.find((f) => f.before.length === 1) ?? found[0];
  const { idea, here, before, pair } = main;
  const also = found.filter((f) => f !== main).map((f) => f.before.at(-1)!);
  const known = before.length > 1;
  const base = { idea, here, known, also };
  if (pair) return { ...base, there: pair.there, ask: 'contrast', ...pair.ask };

  const there = before.filter((p) => p.meeting.fares === here.meeting.fares).at(-1) ?? before.at(-1)!;
  const mine = round.meets.map((m) => m.idea);
  if (known) {
    const others = c.ideas.filter((i) => !mine.includes(i.id) && places(s, c, i.id).length > 1);
    if (others.length) {
      const options = [idea, ...shuffled(others, round.id, (i) => i.id).slice(0, 2)].map((i) => ({ id: i.id, text: i.line }));
      return { ...base, there, ask: 'idea', answer: idea.id, options: shuffled(options, round.id, (o) => o.id) };
    }
  }
  const played = c.rounds.filter((r) => r.meets.length && hasPlayed(s, r.id) && !r.meets.some((m) => mine.includes(m.idea)));
  if (!played.length) return { ...base, there, ask: 'shown', options: [] };
  const options = [
    { id: there.round.id, text: there.meeting.recap },
    ...shuffled(played, round.id, (r) => r.id)
      .slice(0, 2)
      .map((r) => ({ id: r.id, text: r.meets[0].recap })),
  ];
  return { ...base, there, ask: 'round', answer: there.round.id, options: shuffled(options, round.id, (o) => o.id) };
}

/** The player's own answer at a place, in words: only for the wording it was given to. */
export function saidAt(s: TellState, { round, meeting }: Place): string | null {
  const step = round.steps.find((st) => st.id === meeting.yours);
  const play = lastPlay(s, round.id);
  if (step?.kind !== 'choose' || !play || play.v !== round.v) return null;
  return step.options.find((o) => o.id === play.answers[step.id])?.text ?? null;
}

// ---- The Book ----------------------------------------------------------------

export interface Entry {
  id: string;
  line: string;
  idea?: Idea;
  places: Place[];
  kept?: Kept;
}

/** The record without any round whose returning idea is still to be asked about, so the Book never gives it away. */
function settled(s: TellState, { rounds }: Collection): TellState {
  const pending = s.open.filter((o) => o.back === undefined && rounds.find((r) => fits(o, r))?.steps.every((st) => st.id in o.answers));
  return pending.length ? { ...s, plays: s.plays.filter((p) => !pending.some((o) => o.round === p.round && lastPlay(s, p.round) === p)) } : s;
}

/** An idea's page: any idea met in two rounds, or kept. */
export function entry(s: TellState, c: Collection, id: string): Entry | null {
  const idea = c.ideas.find((i) => i.id === id);
  const kept = s.kept.find((k) => k.idea === id);
  const at = places(settled(s, c), c, id);
  if (!kept && (!idea || at.length < 2)) return null;
  return { id, line: idea?.line ?? kept!.line, idea, places: at, kept };
}

/** The ideas in the Book: kept ones first, then by the latest round to meet them. */
export function bookIdeas(s: TellState, c: Collection): Entry[] {
  const ids = new Set([...c.ideas.map((i) => i.id), ...s.kept.map((k) => k.idea)]);
  const latest = (e: Entry) => e.places.at(-1)?.at ?? e.kept?.at ?? '';
  return [...ids]
    .map((id) => entry(s, c, id))
    .filter((e) => e !== null)
    .sort((a, b) => Number(!!b.kept) - Number(!!a.kept) || latest(b).localeCompare(latest(a)));
}

/** The rounds played, the latest first. */
export const played = (s: TellState, { rounds }: Collection): Round[] => [...new Set(s.plays.map((p) => p.round).reverse())].map((id) => rounds.find((r) => r.id === id)).filter((r) => r !== undefined);

const tidy = (text: string) => text.trim().replace(/\s+/g, ' ');

export const keep = (s: TellState, idea: Pick<Idea, 'id' | 'line'>, now: Date): TellState => (s.kept.some((k) => k.idea === idea.id) ? s : { ...s, kept: [...s.kept, { idea: idea.id, line: idea.line, at: now.toISOString() }] });

export const letGo = (s: TellState, id: string): TellState => ({ ...s, kept: s.kept.filter((k) => k.idea !== id) });

/** The player's own words for an idea, which keeps it. Empty words go back to the idea's own line. */
export function reword(s: TellState, idea: Pick<Idea, 'id' | 'line'>, text: string, now: Date): TellState {
  const words = tidy(text);
  const { words: _, ...was }: Kept = s.kept.find((k) => k.idea === idea.id) ?? { idea: idea.id, line: idea.line, at: now.toISOString() };
  const next: Kept = words && words !== idea.line ? { ...was, words } : was;
  return s.kept.some((k) => k.idea === idea.id) ? { ...s, kept: s.kept.map((k) => (k.idea === idea.id ? next : k)) } : { ...s, kept: [...s.kept, next] };
}

/** Whether any text holds every word of the query. */
export const matches = (query: string, ...texts: (string | undefined)[]) => {
  const hay = texts.join(' ').toLowerCase();
  return query.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
};

/** The Book as plain text, to read or print anywhere. */
export function bookText(s: TellState, c: Collection): string {
  const lines = ['My Book, from Tell', ''];
  const ideas = bookIdeas(s, c);
  const plain = (text: string) => text.replace(/\*/g, '');
  if (ideas.length) lines.push('IDEAS', '');
  for (const e of ideas) {
    lines.push(e.kept?.words ?? e.line);
    if (e.kept?.words) lines.push(`(In Tell’s words: ${e.line})`);
    for (const p of e.places) lines.push(`  ${FARES[p.meeting.fares]}: ${plain(p.meeting.recap)}`, `    ${plain(p.meeting.adds)}`);
    for (const v of e.idea?.voices ?? []) lines.push(`  “${plain(v.text)}” (${plain(v.by)})`);
    lines.push('');
  }
  const rounds = played(s, c);
  if (rounds.length) lines.push('ROUNDS PLAYED', '');
  for (const r of rounds) lines.push(`${r.title} (${r.form}, last played ${lastPlay(s, r.id)!.at.slice(0, 10)})`, ...r.meets.slice(0, 1).map((m) => `  ${plain(m.recap)}`));
  if (!ideas.length && !rounds.length) lines.push('Nothing here yet.');
  return lines.join('\n') + '\n';
}

// ---- Steps -------------------------------------------------------------------

/**
 * The order an order step's items are shown in: fixed, so a replay looks the
 * same, and never the answer. Items are written in the right order.
 */
export function scrambled<T extends { id: string }>(items: T[]): T[] {
  const out = shuffled(items, '', (i) => i.id);
  return out.every((x, i) => x === items[i]) ? out.reverse() : out;
}

/** "2%", "250,000 stadia". */
export function amount(n: number, unit: string): string {
  const num = n.toLocaleString('en-GB');
  return /^[%°]/.test(unit) ? `${num}${unit}` : `${num} ${unit}`;
}
