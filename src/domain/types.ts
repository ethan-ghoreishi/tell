// What Tell is made of: rounds and ideas (content, written once, in
// src/content/) and the player's record. They never mix: the record names
// rounds and ideas by id, and copies words only where the player's own
// meaning depends on them (a kept idea).

// ---- Content ---------------------------------------------------------------

export const TOPICS = ['Science', 'Reasoning', 'Philosophy', 'Art', 'History', 'Culture', 'Language', 'Economics'] as const;
export type Topic = (typeof TOPICS)[number];

/** What sort of thing a round is, shown under its title, so a thought experiment never passes for history. */
export const FORMS = ['True story', 'Puzzle', 'Thought experiment', 'Old text', 'Fiction', 'True or not?', 'Open question', 'Try it'] as const;
export type Form = (typeof FORMS)[number];

/** How sure a claim is. Shown beside it, so fact, dispute and story stay apart. */
export const STATUSES = { established: 'Established', disputed: 'Disputed', interpretation: 'Interpretation', tradition: 'Tradition or legend', hypothetical: 'Hypothetical' } as const;
export type Status = keyof typeof STATUSES;

export interface Source {
  name: string;
  url: string;
}

/** A factual or interpretive claim the round makes, how sure it is, and where it was checked. */
export interface Claim {
  text: string;
  status: Status;
  sources: Source[];
}

/** One serious answer to a question that has several. */
export interface View {
  who: string;
  view: string;
}

/**
 * Text is plain: paragraphs split on blank lines, *emphasis* for titles of
 * works and the odd stressed word. Nothing else.
 */
interface Beat {
  id: string;
  /** What the player needs before answering. */
  setup?: string;
  prompt: string;
  /** Shown after answering. */
  reveal: string;
  views?: View[];
}

export interface Option {
  id: string;
  text: string;
  /** Shown first when this option is picked: a reply to that answer in particular. */
  reply?: string;
}

/** Things drawn for one step in particular. */
export type Figure = 'lines';

export type Step =
  /** Pick one. `answer` when one is right; without it, a question with no single answer. */
  | (Beat & { kind: 'choose'; options: Option[]; answer?: string })
  /** A number on a slider; `answer` is shown against the guess. With a `figure`, the slider moves the drawing instead of a number. */
  | (Beat & { kind: 'estimate'; min: number; max: number; step: number; answer: number; unit: string; figure?: Figure })
  /** Put items in order. Written in the right order; shown scrambled. `detail` is revealed with it. */
  | (Beat & { kind: 'order'; items: { id: string; text: string; detail: string }[]; first: string; last: string })
  /** A quick series of calls between two labels. `answer` is the label's index where one is right. */
  | (Beat & { kind: 'quickfire'; labels: [string, string]; items: { id: string; text: string; answer?: 0 | 1; note: string }[] })
  /** Stay quiet and tap at each sound. The answer is how many taps. */
  | (Beat & { kind: 'listen' });

export type StepKind = Step['kind'];

/** How an idea fares in a round: it holds, it needs a condition, or it fails. */
export const FARES = { holds: 'Held', bends: 'Bent', breaks: 'Broke' } as const;
export type Fares = keyof typeof FARES;

/**
 * A round meeting an idea. Nothing about it shows while the round is played;
 * it matters once another round has met the same idea, in whichever order the
 * player came to them. So every line must stand alone, and be true beside
 * every other round that meets the idea.
 */
export interface Meeting {
  idea: string;
  fares: Fares;
  /** What happened, in a line or two, for someone who has forgotten the round. Never names the idea. */
  recap: string;
  /** What this round does to the idea: a clause the idea gains in the Book. */
  adds: string;
  /**
   * For a round where the idea bends or breaks: what made the difference
   * between it and a round where the idea held. Asked when the player has met
   * one of each, whichever came last, so it names neither as the new one.
   */
  ask?: { prompt: string; options: Option[]; answer?: string; reveal: string };
  /** A choose step without a right answer, whose answer is worth setting beside another round's. */
  yours?: string;
}

/** An idea that turns up in more than one round. */
export interface Idea {
  id: string;
  /** The idea in a sentence, true of every round where it holds. */
  line: string;
  /** Other people's words for it, or against it: real, and sourced. */
  voices?: { text: string; by: string; source: Source }[];
}

export interface Round {
  /** Never reused for different content. */
  id: string;
  /** Bumped when a step, its options or its meaning change. */
  v: number;
  title: string;
  topic: Topic;
  form: Form;
  /** One line for the list of rounds; gives nothing away. */
  hook: string;
  steps: Step[];
  meets: Meeting[];
  claims: Claim[];
  /** What the round invents or simplifies, if anything. */
  note?: string;
  /** When its claims were last checked against their sources (YYYY-MM-DD). */
  checked: string;
}

// ---- Records ---------------------------------------------------------------

/** choose: option id; estimate: number; order: item ids as placed; quickfire: label index per item; listen: taps. */
export type Answer = string | number | string[] | number[];

/** A finished round, as answered. `v` says which wording the answers belong to. */
export interface Play {
  round: string;
  v: number;
  at: string;
  answers: Record<string, Answer>;
}

/** A round part-way, saved at every answer, so closing Tell or picking another round loses nothing. */
export interface Open {
  round: string;
  v: number;
  /** The step on screen; the number of steps once the round is over and an idea is returning. */
  at: number;
  answers: Record<string, Answer>;
  /** The answer to the returning idea's question; empty when shown without a guess. */
  back?: string;
}

/** An idea the player chose to keep, with the idea's wording then and their own, if they wrote any. */
export interface Kept {
  idea: string;
  line: string;
  at: string;
  words?: string;
}

/** Earlier versions of Tell, by the schema they saved. */
export const EARLIER: Record<number, string> = {
  1: 'the first version of Tell',
  2: 'Tell’s choice-experiments version',
  3: 'Tell 2.0',
  4: 'Tell 3.0',
  5: 'Tell 3.1',
  6: 'Tell 4',
  7: 'Tell 5',
};
export const earlierName = (schema: number) => EARLIER[schema] ?? `an earlier version of Tell (schema ${schema})`;

/** A document from an earlier version of Tell, kept exactly as it was. */
export interface Archived {
  schema: number;
  at: string;
  doc: Record<string, unknown>;
}

export const SCHEMA = 8;

export interface TellState {
  schema: typeof SCHEMA;
  plays: Play[];
  /** Rounds part-way, the one on the table first. */
  open: Open[];
  /** Rounds passed over, longest ago first; they come back once the rest are played. */
  skipped: string[];
  kept: Kept[];
  archive: Archived[];
}
