import { describe, expect, it } from 'vitest';
import tell41 from '../../tests/fixtures/tell-4.1.json';
import tell50 from '../../tests/fixtures/tell-5.0.json';
import { answerFor, playThrough } from '../../tests/answers';
import { CONTENT, roundById } from '../content';
import { archiveText, hasText } from './archive';
import { advance, amount, answer, answerBack, answerProblem, begin, bookIdeas, bookText, clear, emptyState, entry, hasPlayed, keep, letGo, matches, nextUp, onTable, places, played, returning, reword, saidAt, scrambled, skip, type Collection } from './engine';
import type { Meeting, Round, TellState } from './types';
import { archive } from './validate';

// A made-up collection, so the rules are tested on cases chosen for them and
// no test changes when a round does. The real one is swept at the end.

const round = (id: string, meets: Partial<Meeting>[] = [], more: Partial<Round> = {}): Round => ({
  id,
  v: 1,
  title: `Title ${id}`,
  topic: 'History',
  form: 'Puzzle',
  hook: '',
  steps: [
    { kind: 'choose', id: 'one', prompt: '', options: [{ id: 'a', text: `${id} says a` }, { id: 'b', text: 'b' }], answer: 'a', reveal: '' },
    { kind: 'choose', id: 'two', prompt: '', options: [{ id: 'x', text: `${id} says x` }, { id: 'y', text: `${id} says y` }], reveal: '' },
  ],
  meets: meets.map((m) => ({ idea: 'i', fares: 'holds', recap: `recap ${id}/${m.idea}`, adds: `adds ${id}`, ...m })),
  claims: [],
  checked: '2026-12-17',
  ...more,
});
const ask = { prompt: 'what made the difference?', options: [{ id: 'p', text: 'p' }, { id: 'q', text: 'q' }], answer: 'p', reveal: 'because' };
const A1 = round('a1', [{ idea: 'a', yours: 'two' }]);
const A2 = round('a2', [{ idea: 'a' }]);
const A3 = round('a3', [{ idea: 'a', fares: 'breaks', ask }]);
const B1 = round('b1', [{ idea: 'b' }]);
const B2 = round('b2', [{ idea: 'b' }]);
const AB = round('ab', [{ idea: 'a' }, { idea: 'b' }]);
const N = round('n');
const ideas = ['a', 'b', 'c'].map((id) => ({ id, line: `Line ${id}` }));
const C: Collection = { rounds: [A1, A2, B1, A3, N, AB, B2], ideas };
const at = (n: number) => new Date(Date.UTC(2026, 0, 1, 0, n));

/** Play a made-up round to its last answer, leaving it on the table. */
function finish(s: TellState, r: Round, n = s.plays.length, second = 'x'): TellState {
  let x = begin(s, r);
  x = answer(x, r, x.open[0], 'a', at(n));
  x = advance(x, x.open[0]);
  return answer(x, r, x.open[0], second, at(n));
}
const play = (s: TellState, ...rs: Round[]) => rs.reduce((x, r) => clear(finish(x, r), r.id), s);
const back = (s: TellState, r: Round) => returning(play(s, r), C, r);

describe('what Play offers next', () => {
  it('goes through the collection, holding back a round that shares an idea with the last one', () => {
    let s = emptyState();
    const seen: string[] = [];
    for (let r = nextUp(s, C); r; r = nextUp(s, C)) {
      seen.push(r.id);
      s = play(s, r);
    }
    expect(seen).toEqual(['a1', 'b1', 'a2', 'n', 'a3', 'b2', 'ab']);
    expect(nextUp(s, C)).toBeNull();
    expect(onTable(s, C)).toBeNull();
  });

  it('brings passed-over rounds back once the rest are played, longest ago first', () => {
    let s = skip(skip(skip(emptyState(), 'b1'), 'a1'), 'b1');
    expect(s.skipped).toEqual(['a1', 'b1']);
    s = play(s, A2, A3, N, AB, B2);
    expect(nextUp(s, C)?.id).toBe('a1');
    s = play(s, A1);
    expect(s.skipped).toEqual(['b1']);
    expect(nextUp(s, C)?.id).toBe('b1');
  });

  it('offers a single round left over even if it shares an idea, or was just skipped', () => {
    const s = play(emptyState(), A1, B1, A3, N, AB, B2);
    expect(nextUp(s, C)?.id).toBe('a2');
    expect(nextUp(skip(s, 'a2'), C)?.id).toBe('a2');
  });
});

describe('a round on the table', () => {
  it('saves each answer as it is given, records the play with the last, and stays until cleared', () => {
    let s = begin(emptyState(), A1);
    s = answer(s, A1, s.open[0], 'b', at(0));
    expect(s).toMatchObject({ plays: [], open: [{ round: 'a1', at: 0, answers: { one: 'b' } }] });
    s = advance(s, s.open[0]);
    expect(onTable(s, C)).toMatchObject({ round: { id: 'a1' }, open: { at: 1 } });
    s = answer(s, A1, s.open[0], 'y', at(0));
    expect(s.plays).toEqual([{ round: 'a1', v: 1, at: at(0).toISOString(), answers: { one: 'b', two: 'y' } }]);
    expect(s.open).toHaveLength(1);
    expect(clear(s, 'a1').open).toEqual([]);
  });

  it('puts an unfinished round back where it was left, behind any round begun since', () => {
    let s = begin(emptyState(), A1);
    s = advance(answer(s, A1, s.open[0], 'a', at(0)), answer(s, A1, s.open[0], 'a', at(0)).open[0]);
    s = begin(s, B1);
    expect(s.open.map((o) => o.round)).toEqual(['b1', 'a1']);
    expect(onTable(clear(s, 'b1'), C)).toMatchObject({ round: { id: 'a1' }, open: { at: 1, answers: { one: 'a' } } });
    expect(begin(s, A1).open[0]).toMatchObject({ round: 'a1', at: 1 });
  });

  it('starts again if the round has been revised, or has left the collection', () => {
    const s: TellState = { ...emptyState(), open: [{ round: 'a1', v: 1, at: 1, answers: { one: 'a' } }, { round: 'gone', v: 1, at: 0, answers: {} }] };
    const revised = { ...C, rounds: C.rounds.map((r) => (r.id === 'a1' ? { ...r, v: 2 } : r)) };
    expect(onTable(s, revised)).toMatchObject({ round: { id: 'a1' }, open: { v: 2, at: 0, answers: {} } });
  });

  it('replays from the top, adding a play and keeping the first', () => {
    const s = play(emptyState(), A1, B1);
    expect(begin(s, A1).open[0]).toMatchObject({ at: 0, answers: {} });
    expect(play(s, A1).plays.map((p) => p.round)).toEqual(['a1', 'b1', 'a1']);
    expect(played(play(s, A1), C).map((r) => r.id)).toEqual(['a1', 'b1']);
  });

  it('refuses an answer that can’t belong to the step', () => {
    const s = begin(emptyState(), A1);
    expect(() => answer(s, A1, s.open[0], 'nope', at(0))).toThrow(/a1\/one: the answer is not one of the options/);
    const skipped = advance(s, s.open[0]);
    expect(() => answer(skipped, A1, skipped.open[0], 'x', at(0))).toThrow(/a1\/one: never answered/);
    const est = { kind: 'estimate' as const, id: 'e', prompt: '', reveal: '', min: 1, max: 9, step: 1, unit: '', answer: 5 };
    const items = ['1', '2', '3'].map((id) => ({ id, text: '', detail: '', note: '' }));
    const ord = { kind: 'order' as const, id: 'o', prompt: '', reveal: '', first: '', last: '', items };
    const qf = { kind: 'quickfire' as const, id: 'q', prompt: '', reveal: '', labels: ['', ''] as [string, string], items };
    expect([answerProblem(est, 10), answerProblem(est, Number.NaN), answerProblem(est, '5')]).toEqual(Array(3).fill('is outside the range'));
    expect([answerProblem(ord, ['1', '2']), answerProblem(ord, ['1', '1', '2'])]).toEqual(Array(2).fill('does not place every item once'));
    expect([answerProblem(qf, [0, 1, 2]), answerProblem(qf, [0, 1])]).toEqual(Array(2).fill('does not answer every item'));
    expect([answerProblem(est, 5), answerProblem(ord, ['3', '1', '2']), answerProblem(qf, [0, 1, 1])]).toEqual([null, null, null]);
  });
});

describe('an idea returning', () => {
  it('needs an earlier round with the same idea', () => {
    expect(back(emptyState(), A1)).toBeNull();
    expect(back(play(emptyState(), B1), A1)).toBeNull();
    expect(back(play(emptyState(), A1), N)).toBeNull();
  });

  it('is simply shown when there is nothing to choose between, else asked as a round to recognise', () => {
    expect(back(play(emptyState(), A1), A2)).toMatchObject({ ask: 'shown', idea: { id: 'a' }, there: { round: { id: 'a1' } }, known: false, options: [] });
    const r = back(play(emptyState(), A1, B1), A2)!;
    expect(r).toMatchObject({ ask: 'round', answer: 'a1' });
    expect(r.options.map((o) => o.id).sort()).toEqual(['a1', 'b1']);
    expect(r.options.map((o) => o.text)).toContain('recap a1/a');
  });

  it('works in whichever order the rounds were played', () => {
    expect(back(play(emptyState(), A2, B1), A1)).toMatchObject({ ask: 'round', there: { round: { id: 'a2' } } });
  });

  it('never offers as a wrong answer a round that shares an idea with this one', () => {
    const r = back(play(emptyState(), A1, A3, B1), A2)!;
    expect(r.options.map((o) => o.id).filter((id) => id === 'a3')).toEqual([]);
  });

  it('asks what made the difference when the two sides have just met, from either end', () => {
    expect(back(play(emptyState(), A1), A3)).toMatchObject({ ask: 'contrast', prompt: ask.prompt, answer: 'p', there: { round: { id: 'a1' } } });
    expect(back(play(emptyState(), A3), A1)).toMatchObject({ ask: 'contrast', prompt: ask.prompt, there: { round: { id: 'a3' } } });
    // Already contrasted: from here on the idea is recognised like any other.
    expect(back(play(emptyState(), A1, A3, B1), A2)!.ask).not.toBe('contrast');
  });

  it('asks which idea, once two or more are in the Book', () => {
    const r = back(play(emptyState(), A1, A3, B1, B2), A2)!;
    expect(r).toMatchObject({ ask: 'idea', answer: 'a', known: true });
    expect(r.options.map((o) => o.text).sort()).toEqual(['Line a', 'Line b']);
  });

  it('asks about one idea, and passes on the other', () => {
    const r = back(play(emptyState(), A1, B1), AB)!;
    expect([r.idea.id, ...r.also.map((p) => p.meeting.idea)].sort()).toEqual(['a', 'b']);
  });

  it('can come at the end of a replay, with rounds played since', () => {
    expect(back(play(emptyState(), A1, B1, A2), A1)).toMatchObject({ there: { round: { id: 'a2' } } });
  });

  it('shows an earlier answer only beside the wording it was given to', () => {
    const s = clear(finish(emptyState(), A1, 0, 'y'), 'a1');
    const [p] = places(s, C, 'a');
    expect(saidAt(s, p)).toBe('a1 says y');
    expect(saidAt(s, { ...p, round: { ...A1, v: 2 } })).toBeNull();
    // The latest answer, after a replay.
    expect(saidAt(play(s, A1), p)).toBe('a1 says x');
  });
});

describe('the Book', () => {
  it('gives an idea a page once two rounds have met it, and not before its question is asked', () => {
    let s = play(emptyState(), A1);
    expect(bookIdeas(s, C)).toEqual([]);
    expect(entry(s, C, 'a')).toBeNull();
    s = finish(s, A2);
    expect(bookIdeas(s, C)).toEqual([]);
    s = advance(s, s.open[0]);
    expect(bookIdeas(s, C)).toEqual([]);
    s = answerBack(s, s.open[0], '');
    expect(bookIdeas(s, C).map((e) => [e.id, e.places.map((p) => p.round.id)])).toEqual([['a', ['a1', 'a2']]]);
    expect(clear(s, 'a2')).toMatchObject({ open: [] });
  });

  it('doesn’t count a replay as a second meeting', () => {
    expect(bookIdeas(play(emptyState(), A1, A1), C)).toEqual([]);
  });

  it('keeps, rewords and lets go', () => {
    let s = keep(emptyState(), ideas[0], at(1));
    expect(keep(s, ideas[0], at(2))).toBe(s);
    expect(s.kept).toEqual([{ idea: 'a', line: 'Line a', at: at(1).toISOString() }]);
    s = reword(s, ideas[0], '  My   own\nwords ', at(2));
    expect(s.kept).toEqual([{ idea: 'a', line: 'Line a', at: at(1).toISOString(), words: 'My own words' }]);
    expect(reword(s, ideas[0], '  ', at(3)).kept[0].words).toBeUndefined();
    expect(reword(s, ideas[0], 'Line a', at(3)).kept[0].words).toBeUndefined();
    expect(reword(emptyState(), ideas[1], 'Mine', at(3)).kept).toEqual([{ idea: 'b', line: 'Line b', at: at(3).toISOString(), words: 'Mine' }]);
    expect(letGo(s, 'a').kept).toEqual([]);
  });

  it('puts kept ideas first, then the latest met, and keeps one whose rounds or idea have gone', () => {
    const s = play(emptyState(), A1, A2, B1, B2);
    expect(bookIdeas(s, C).map((e) => e.id)).toEqual(['b', 'a']);
    expect(bookIdeas(keep(s, ideas[0], at(9)), C).map((e) => e.id)).toEqual(['a', 'b']);
    const gone = keep(emptyState(), { id: 'old', line: 'An old line' }, at(9));
    expect(bookIdeas(gone, C)).toMatchObject([{ id: 'old', line: 'An old line', places: [] }]);
  });

  it('downloads as plain text, with no marks', () => {
    const s = reword(play(emptyState(), A1, A2), ideas[0], 'Mine', at(9));
    const text = bookText(s, C);
    expect(text).toContain('Mine\n(In Tell’s words: Line a)\n  Held: recap a1/a');
    expect(text).toContain('Title a2 (Puzzle, last played 2026-01-01)');
    expect(bookText(emptyState(), C)).toContain('Nothing here yet.');
    expect(matches('OWN mine', 'Mine', undefined, 'my own')).toBe(true);
  });
});

describe('the real collection', () => {
  it('can be played through from any starting point, backwards too, with every returning idea well formed', () => {
    const { rounds } = CONTENT;
    for (const list of [rounds, [...rounds].reverse(), ...rounds.map((_, i) => [...rounds.slice(i), ...rounds.slice(0, i)])]) {
      let s = emptyState();
      for (const [n, r] of list.entries()) {
        s = playThrough(s, r.id, at(n));
        expect(s.open).toEqual([]);
        const b = returning(s, CONTENT, r);
        if (!b) continue;
        expect(b.there.round.id).not.toBe(r.id);
        expect(new Set(b.options.map((o) => o.text)).size).toBe(b.options.length);
        if (b.ask === 'round' || b.ask === 'idea') expect(b.options.map((o) => o.id)).toContain(b.answer);
        if (b.ask === 'contrast') expect(new Set([b.here.meeting.fares, b.there.meeting.fares]).size, r.id).toBe(2);
      }
      // Every idea ends up with a page that holds every round that meets it.
      for (const i of CONTENT.ideas) expect(entry(s, CONTENT, i.id)?.places).toHaveLength(rounds.filter((r) => r.meets.some((m) => m.idea === i.id)).length);
      expect(nextUp(s, CONTENT)).toBeNull();
      expect(bookText(s, CONTENT)).not.toContain('*');
    }
  });

  it('scrambles an order step the same way each time, never into the answer', () => {
    for (const s of CONTENT.rounds.flatMap((r) => r.steps)) {
      if (s.kind !== 'order') continue;
      expect(scrambled(s.items)).toEqual(scrambled(s.items));
      expect(scrambled(s.items).map((i) => i.id)).not.toEqual(answerFor(s));
    }
    expect(hasPlayed(emptyState(), CONTENT.rounds[0].id)).toBe(false);
    expect(roundById('nope')).toBeUndefined();
  });

  it('writes amounts with their units', () => {
    expect(amount(30, '%')).toBe('30%');
    expect(amount(250000, 'stadia')).toBe('250,000 stadia');
  });
});

describe('earlier records', () => {
  it('reads Tell 4’s and Tell 5’s as plain text', () => {
    for (const doc of [tell41, tell50]) {
      const a = archive(doc as unknown as Record<string, unknown>, at(0)).archive.at(-1)!;
      expect(hasText(a)).toBe(true);
      expect(archiveText(a).length).toBeGreaterThan(200);
      expect(archiveText(a)).not.toContain('undefined');
    }
    const text = archiveText(archive(tell50 as unknown as Record<string, unknown>, at(0)).archive.at(-1)!);
    for (const i of tell50.book) expect(text).toContain(i.text);
  });
});
