import { describe, expect, it } from 'vitest';
import { answer, clean, day, EMPTY, hold, ifNot, inView, last, leave, offers, parts, put, question, rename, see, settle, soFar, wait, write, type Change, type Matter } from './model';

const [OCT, NOV, DEC] = ['2026-10-12T21:00:00.000Z', '2026-11-20T21:00:00.000Z', '2026-12-24T21:00:00.000Z'];
const TODAY = '2026-12-24';
const fresh: Matter = { id: 'a', name: 'Replace my headphones', goes: [{ is: 'open', at: OCT }] };
const KEEP = { call: 'keep them', unless: 'the pads stop being made' };
const settled: Matter = { ...fresh, goes: [{ is: 'stands', at: OCT, ...KEEP }] };
const waiting: Matter = { ...fresh, goes: [{ is: 'waiting', at: OCT, ...KEEP }] };
const after = (matter: Matter, ...changes: Change[]) => changes.reduce((doc, change) => change(doc), put('a', matter)(EMPTY)).matters[0];

describe('a matter', () => {
  it('has one sentence being written, and its history begins once that has come to something', () => {
    const m = after(fresh, write('a', { call: 'keep' }, OCT), write('a', { call: 'keep them', unless: ' ' }, NOV), settle('a', { call: 'keep them' }, NOV));
    expect(m.goes).toEqual([{ is: 'stands', at: NOV, call: 'keep them' }]);
  });

  it('is never rewritten once answered: whatever is said next is the next sentence, beneath the last', () => {
    expect(after(settled, write('a', { call: 'b' }, NOV), write('a', { call: 'buy the XM6' }, DEC)).goes).toEqual([settled.goes[0], { is: 'open', at: DEC, call: 'buy the XM6' }]);
    expect(after(settled, leave('a', DEC)).goes).toEqual([settled.goes[0], { is: 'left', at: DEC }]);
  });

  it('is as it was if every word of another go is taken out again, and only what can be history gets one', () => {
    for (const m of [settled, waiting]) expect(after(m, write('a', { call: 'b' }, NOV, true), write('a', { call: '' }, DEC, true))).toEqual(m);
    // Asked for in one tab, while another left it or took its answer back: this one carries on from there.
    const left = after(settled, leave('a', NOV));
    expect(after(left, write('a', { call: 'buy' }, DEC, true)).goes).toEqual([settled.goes[0], { is: 'open', at: DEC, call: 'buy' }]);
    expect(after(fresh, write('a', { call: '' }, DEC, true)).goes).toEqual([{ is: 'open', at: DEC }]);
  });

  it('can be left standing, keeping its words and the day it was looked at', () => {
    expect(last(after(settled, hold('a', DEC)))).toEqual({ ...settled.goes[0], held: DEC });
  });

  it('goes back to what was said before, when another go came to nothing', () => {
    expect(after(settled, write('a', { call: 'buy' }, NOV), hold('a', DEC)).goes).toEqual([{ ...settled.goes[0], held: DEC }]);
    expect(after(waiting, write('a', { call: 'buy' }, NOV, true), hold('a', DEC)).goes).toEqual(waiting.goes);
    expect(after(fresh, hold('a', DEC))).toEqual(fresh);
  });

  it('waits on one thing, which either settles it as it was said or starts it again', () => {
    expect(after(fresh, write('a', { need: 'the price' }, OCT), write('a', KEEP, OCT), wait('a', KEEP, NOV)).goes).toEqual([{ is: 'waiting', at: NOV, ...KEEP }]);
    // Found not to be so: it was one thing to find out, so it isn't asked about again.
    expect(after(waiting, settle('a', { call: 'keep them' }, DEC, true)).goes).toEqual([waiting.goes[0], { is: 'stands', at: DEC, call: 'keep them' }]);
    expect(after(waiting, write('a', { call: 'buy' }, DEC, true)).goes).toEqual([waiting.goes[0], { is: 'open', at: DEC, call: 'buy' }]);
    // Gone with, without knowing: that would still change it.
    expect(after(waiting, settle('a', KEEP, DEC)).goes).toEqual([{ is: 'stands', at: DEC, ...KEEP }]);
  });

  it('keeps its words when it’s left, and is taken up again by the first one written', () => {
    const left = after(fresh, write('a', { call: 'go with Hart' }, OCT), leave('a', NOV));
    expect(left.goes).toEqual([{ is: 'left', at: NOV, call: 'go with Hart' }]);
    expect(after(left, write('a', { call: 'go with Dave' }, DEC)).goes).toEqual([{ is: 'open', at: DEC, call: 'go with Dave' }]);
  });

  it('is in view until it’s answered, left or put away, and again from its day', () => {
    const views = (m: Matter) => [TODAY, '2026-12-31', '2027-01-01'].map((today) => inView(m, today));
    expect(views(fresh)).toEqual([true, true, true]);
    expect(views(waiting)).toEqual([true, true, true]);
    expect(views(settled)).toEqual([false, false, false]);
    expect(views(after(fresh, leave('a', DEC)))).toEqual([false, false, false]);
    for (const m of [waiting, after(fresh, leave('a', DEC))]) expect(views(after(m, see('a', '2026-12-31', DEC)))).toEqual([false, true, true]);
    // Left again on its day, it's left: an old day doesn't keep bringing it back.
    expect(views(after(fresh, leave('a', NOV), see('a', TODAY, NOV), leave('a', DEC)))).toEqual([false, false, false]);
    // Only something still to be answered has a day.
    for (const m of [fresh, settled]) expect(after(m, see('a', '2026-12-31', DEC))).toEqual(m);
  });

  it('can be renamed, put back as it was, or taken out', () => {
    expect([after(fresh, rename('a', 'The Sonys. ')).name, after(fresh, rename('a', ' … ')).name]).toEqual(['The Sonys', 'Replace my headphones']);
    const doc = put('a', settled)(EMPTY);
    expect(put('a', fresh)(doc).matters).toEqual([fresh]);
    expect(put('a', undefined)(doc).matters).toEqual([]);
    expect(put('b', undefined)(doc)).toBe(doc);
  });
});

describe('in words', () => {
  it('reads as one sentence, whatever was typed at its end', () => {
    expect(answer(KEEP)).toBe('Keep them, unless the pads stop being made');
    expect(answer({ call: 'keep them!', unless: 'they break?' })).toBe('Keep them, unless they break');
    expect(['keep them. ', 'keep them…', 'keep them', 'over £2.50.', 'Why not?'].map(clean)).toEqual(['keep them', 'keep them', 'keep them', 'over £2.50', 'Why not?']);
  });

  it('takes the whole sentence in the first blank, but never at the cost of something in the second', () => {
    expect(parts({ call: 'keep them, unless the pads go.' })).toEqual({ call: 'keep them', unless: 'the pads go' });
    expect(parts({ call: 'keep them', unless: 'unless the pads go' })).toEqual({ call: 'keep them', unless: 'the pads go' });
    expect(parts({ call: 'not unless it finds something new', unless: '' })).toEqual({ call: 'no', unless: 'it finds something new' });
    expect(parts({ call: 'buy it', unless: 'if it costs over £400' })).toEqual({ call: 'buy it', unless: 'it costs over £400' });
    expect(parts({ call: 'keep them unless they hurt', unless: 'the pads go' })).toEqual({ call: 'keep them unless they hurt', unless: 'the pads go' });
  });

  it('says what one has come down to', () => {
    expect(soFar(last(fresh))).toBe('');
    expect(soFar({ is: 'open', at: OCT, ...KEEP })).toBe('Keep them, unless the pads stop being made');
    expect(soFar(last(waiting))).toBe('First find out whether the pads stop being made');
    expect(soFar({ is: 'waiting', at: OCT, need: 'who does repairs' })).toBe('First find out who does repairs');
    expect([{ call: 'Keep the old phone.' }, { call: 'yes' }].map((g) => ifNot({ is: 'waiting', at: OCT, ...g }))).toEqual(['If not: Keep the old phone.', 'If not: Yes.']);
    // Once there's an answer, what was needed for one no longer stands in its place.
    expect(soFar({ is: 'open', at: OCT, need: 'who does repairs', call: 'accept it' })).toBe('Accept it');
  });

  it('offers answers to tap where both options are plain, and none where it might leave one out', () => {
    expect(offers('Bosch or Dualit?')).toEqual(['Bosch', 'Dualit']);
    expect(offers('should i get the m5 macbook pro or hang on to the m1')).toEqual(['get the m5 macbook pro', 'hang on to the m1']);
    expect(offers('Pay £2.50 or £3.50?')).toEqual(['Pay £2.50', '£3.50']);
    for (const name of ['give up coffee', 'give up coffee or not', 'grade 8 exam yes or no', 'move for the work', 'Buy a house?', 'Take a month off between jobs?']) expect(offers(name)).toEqual(['yes', 'no']);
    for (const name of ['which kettle', 'Bosch, Dualit or Smeg?', 'Tell, Strata or the flat first?', 'Laptop: repair, replace or wait?', 'Bosch or Dualit or Smeg', 'ask for £2,000 or £2,500', 'Is Tuesday or Wednesday better?', 'Should Dave or Hart do the roof', 'which is better, gas or electric', 'Sony vs Bose', 'between Sony and Bose']) {
      expect(offers(name), name).toEqual([]);
    }
  });

  it('asks someone else one bounded question', () => {
    // Word for word: it's sent as its owner's own, and mustn't claim anything about what it gives away.
    expect(question(fresh, 'who does repairs')).toBe(
      'Replace my headphones. All I need to know is who does repairs. Help me find that out, and say how sure you are and why. Please don’t add other things to weigh up. If something else would clearly change the answer, name the one that matters most. I’ll decide.',
    );
    expect(question({ ...fresh, name: 'Bosch or Dualit?' }, '')).toMatch(/^Bosch or Dualit\? What is the one thing this should depend on, /);
  });
});

it('a day is the owner’s, not UTC’s', () => {
  expect(day(new Date(2026, 11, 5, 0, 30))).toBe('2026-12-05');
});
