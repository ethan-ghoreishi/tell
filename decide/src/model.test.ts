import { describe, expect, it } from 'vitest';
import { again, alsoCalled, answer, clean, day, EMPTY, hold, ifNot, isOpen, last, offers, parts, put, question, soFar, wanted, write, type Matter } from './model';

const [OCT, NOV, DEC] = ['2026-10-12T21:00:00.000Z', '2026-11-20T21:00:00.000Z', '2026-12-24T21:00:00.000Z'];
const fresh: Matter = { id: 'a', names: ['Replace my headphones'], goes: [{ at: OCT }] };
const settled: Matter = { ...fresh, goes: [{ at: OCT, call: 'keep them', unless: 'the pads stop being made', done: true }] };
const after = (matter: Matter, ...changes: ReturnType<typeof put>[]) => changes.reduce((doc, change) => change(doc), put('a', matter)(EMPTY)).matters[0];

describe('a matter', () => {
  it('has one sentence being written, and its history begins once that is finished', () => {
    const m = after(fresh, write('a', { call: 'keep' }, OCT), write('a', { call: 'keep them', unless: '' }, NOV), write('a', { done: true }, NOV));
    expect(m.goes).toEqual([{ at: NOV, call: 'keep them', done: true }]);
  });

  it('is never rewritten once answered: looking again starts the next sentence beneath the last', () => {
    const m = after(settled, again('a', NOV), write('a', { call: 'buy the XM6' }, DEC));
    expect(m.goes).toEqual([settled.goes[0], { at: DEC, call: 'buy the XM6' }]);
    // Not sure any more: the same words, unfinished again.
    expect(after(settled, write('a', { call: 'keep them' }, DEC)).goes).toEqual([settled.goes[0], { at: DEC, call: 'keep them' }]);
  });

  it('can be left standing, keeping its words and the day it was checked', () => {
    expect(last(after(settled, hold('a', DEC)))).toEqual({ ...settled.goes[0], held: DEC });
  });

  it('goes back to its last answer when looking again changed nothing', () => {
    expect(after(settled, again('a', NOV), write('a', { call: 'buy' }, DEC), hold('a', DEC)).goes).toEqual([{ ...settled.goes[0], held: DEC }]);
    expect(after(fresh, hold('a', DEC))).toEqual(fresh);
  });

  it('is found under every name it has been called, each kept once, and remembers what was wanted from it', () => {
    const m = after(settled, alsoCalled('a', 'those sony ones'), alsoCalled('a', 'Those Sony ones'), wanted('a', 'music on the train'), write('a', {}, DEC));
    expect(m.names).toEqual(['Replace my headphones', 'those sony ones']);
    expect(m.aim).toBe('music on the train');
    expect(after(m, wanted('a', ''))).not.toHaveProperty('aim');
  });

  it('can be left without an answer, and is taken up again by the first word written', () => {
    const left = after(fresh, write('a', { left: true }, NOV));
    expect(left.goes).toEqual([{ at: NOV, left: true }]);
    expect(after(left, write('a', { call: 'k' }, DEC)).goes).toEqual([{ at: DEC, call: 'k' }]);
  });

  it('is open until it is finished, left or put away, and again from the day it was put away until', () => {
    const away = after(fresh, write('a', { until: '2026-12-25' }, DEC));
    expect(isOpen(fresh, '2026-12-24')).toBe(true);
    expect(isOpen(settled, '2026-12-24')).toBe(false);
    expect(isOpen(after(fresh, write('a', { left: true }, NOV)), '2026-12-24')).toBe(false);
    expect(isOpen(away, '2026-12-24')).toBe(false);
    expect(isOpen(away, '2026-12-25')).toBe(true);
  });

  it('can be put back as it was, or taken out', () => {
    const doc = put('a', settled)(EMPTY);
    expect(put('a', fresh)(doc).matters).toEqual([fresh]);
    expect(put('a', undefined)(doc).matters).toEqual([]);
    expect(put('b', undefined)(doc)).toBe(doc);
  });
});

describe('in words', () => {
  it('reads as one sentence, whatever was typed at its end', () => {
    expect(answer({ at: OCT, call: 'keep them', unless: 'the pads stop being made' })).toBe('Keep them, unless the pads stop being made');
    expect(answer({ at: OCT, call: 'keep them!', unless: 'they break?' })).toBe('Keep them, unless they break');
    expect(['keep them. ', 'keep them…', 'keep them', 'over £2.50.', 'Why not?'].map(clean)).toEqual(['keep them', 'keep them', 'keep them', 'over £2.50', 'Why not?']);
  });

  it('takes the whole sentence in the first blank, but never at the cost of something in the second', () => {
    expect(parts({ at: OCT, call: 'keep them, unless the pads go.' })).toEqual({ call: 'keep them', unless: 'the pads go' });
    expect(parts({ at: OCT, call: 'keep them', unless: 'unless the pads go' })).toEqual({ call: 'keep them', unless: 'the pads go' });
    expect(parts({ at: OCT, call: 'keep them unless they hurt', unless: 'the pads go' })).toEqual({ call: 'keep them unless they hurt', unless: 'the pads go' });
  });

  it('says what an unfinished one has come down to', () => {
    expect(soFar({ at: OCT })).toBe('');
    expect(soFar({ at: OCT, call: 'accept it' })).toBe('Accept it');
    expect(soFar({ at: OCT, call: 'accept it', unless: 'there’s damp' })).toBe('Accept it, unless there’s damp');
    expect(soFar({ at: OCT, call: 'accept it', unless: 'there’s damp', first: true })).toBe('First find out whether there’s damp');
    expect(soFar({ at: OCT, need: 'who does repairs' })).toBe('First find out who does repairs');
    expect([{ call: 'accept it.' }, { call: 'yes' }].map((said) => ifNot({ at: OCT, ...said }))).toEqual(['If not, accept it.', 'If not, it’s a yes.']);
    // Once there's an answer, what was needed for one no longer stands in its place.
    expect(soFar({ at: OCT, need: 'who does repairs', call: 'accept it' })).toBe('Accept it');
  });

  it('offers answers to tap, in the owner’s own words where they named the options', () => {
    expect(offers('Bosch or Dualit?')).toEqual(['Bosch', 'Dualit']);
    expect(offers('should i get the m5 macbook pro or hang on to the m1')).toEqual(['get the m5 macbook pro', 'hang on to the m1']);
    expect(offers('learn spanish properly, evening class or duolingo')).toEqual(['evening class', 'duolingo']);
    expect(offers('violin or football for sam, cant do both on saturdays')).toEqual(['violin', 'football for sam']);
    for (const name of ['give up coffee', 'give up coffee or not', 'grade 8 exam yes or no', 'move for the work']) expect(offers(name)).toEqual(['yes', 'no']);
    expect(offers('which kettle')).toEqual([]);
  });

  it('asks someone else one bounded question, and leaves out which way its owner leans', () => {
    const m = after(fresh, wanted('a', 'music on the train'), write('a', { call: 'keep them', unless: 'the pads stop being made', first: true }, OCT));
    expect(question(m)).toMatch(/^Replace my headphones\. All I wanted was music on the train\. All I need to know is whether the pads stop being made\. /);
    expect(question(m)).not.toContain('keep them');
    expect(question(after(fresh, write('a', { need: 'who does repairs' }, OCT)))).toMatch(/^Replace my headphones\. All I need to know is who does repairs\. /);
    expect(question({ ...fresh, names: ['Bosch or Dualit?'] })).toMatch(/^Bosch or Dualit\? What is the one thing this should depend on, /);
  });
});

it('a day is the owner’s, not UTC’s', () => {
  expect(day(new Date(2026, 11, 5, 0, 30))).toBe('2026-12-05');
});
