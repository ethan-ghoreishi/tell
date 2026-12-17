import { CONTENT, roundById } from '../src/content';
import { advance, answer, answerBack, begin, clear, emptyState, returning } from '../src/domain/engine';
import type { Answer, Round, Step, TellState } from '../src/domain/types';

// Valid ways through a round, made from the round itself, so tests that need
// real records never name what's in the content.

/** The right answer where there is one, else the first option. */
export function answerFor(s: Step): Answer {
  switch (s.kind) {
    case 'choose':
      return s.answer ?? s.options[0].id;
    case 'estimate':
      return s.answer;
    case 'order':
      return s.items.map((i) => i.id);
    case 'quickfire':
      return s.items.map((i) => i.answer ?? 0);
    case 'listen':
      return 3;
  }
}

/** Play a round to its end, the returning idea's question included, as the app does. */
export function playThrough(s: TellState, id: string, now: Date): TellState {
  const round: Round = roundById(id)!;
  let next = begin(s, round);
  for (const [i, step] of round.steps.entries()) {
    next = answer(next, round, next.open[0], answerFor(step), now);
    if (i < round.steps.length - 1) next = advance(next, next.open[0]);
  }
  if (returning(next, CONTENT, round)) next = answerBack(advance(next, next.open[0]), advance(next, next.open[0]).open[0], '');
  return clear(next, id);
}

export const playAll = (ids: string[], now: Date, s = emptyState()) => ids.reduce((x, id) => playThrough(x, id, now), s);
