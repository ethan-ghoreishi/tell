import { describe, expect, it } from 'vitest';
import REWORDINGS from '../tests/fixtures/rewordings.json' with { type: 'json' };
import { lit, recognise } from './match';
import type { Matter } from './model';

const matter = (name: string, call: string, unless?: string): Matter => ({ id: name, name, goes: [{ is: 'stands', at: '2026-10-12T21:00:00.000Z', call, unless }] });
const HEADPHONES = matter('Replace my headphones?', 'Keep them', 'the ear pads stop being made');
const FLAT = matter('Give notice on the flat', 'Give notice');
const VAT = matter('vat registration voluntary or wait', 'Wait until I have to');

describe('recognise', () => {
  it('finds a matter from a different wording, a different ending, or what was said about it', () => {
    const all = [FLAT, HEADPHONES, VAT];
    expect(recognise('Should I buy new headphones', all)).toEqual([HEADPHONES]);
    expect(recognise('headphone', all)).toEqual([HEADPHONES]);
    expect(recognise('do I register for VAT', all)).toEqual([VAT]);
    expect(recognise('those worn-out pads', all)).toEqual([HEADPHONES]);
    expect(recognise('earphones?', all)).toEqual([HEADPHONES]);
    expect(recognise('the apartment', all)).toEqual([FLAT]);
  });

  it('puts the likelier one first, and says nothing when only small words are shared', () => {
    const phone = matter('new phone or repair it', 'Repair it');
    const plan = matter('change phone plan', 'Leave it');
    expect(recognise('phone plan again', [phone, plan])).toEqual([plan, phone]);
    expect(recognise('should I do it or not', [phone, plan, FLAT])).toEqual([]);
    expect(recognise('', [phone])).toEqual([]);
    expect(recognise('?', [phone])).toEqual([]);
  });

  it('shows which words matched', () => {
    const matched = (text: string, typed: string) => lit(text, typed).filter(([, m]) => m).map(([piece]) => piece);
    expect(matched('Replace my headphones, unless the ear pads stop', 'new earphones, or pads?')).toEqual(['headphones', 'pads']);
    expect(lit('Keep them', 'headphones').map(([piece]) => piece).join('')).toBe('Keep them');
  });

  it('puts a name typed exactly first, even when it’s all small words, and still shows an answer under a longer one', () => {
    const [phone, plan, call] = [matter('New phone', 'Keep this one'), matter('Change phone plan', 'Stay'), matter('Should I call her back?', 'No')];
    expect(recognise('new  phone?', [plan, phone, call])).toEqual([phone, plan]);
    expect(recognise('should I call her back', [plan, phone, call])).toEqual([call]);
  });

  it('doesn’t take a flat for a house, or one “another” for another', () => {
    expect(recognise('Buy a house?', [matter('Sell my flat?', 'No')])).toEqual([]);
    expect(recognise('another week in Cornwall', [matter('Another AI review?', 'No')])).toEqual([]);
  });

  it('finds matters worded another way by a writer that wasn’t told how it works', () => {
    // Invented by an assistant, each [first wording, answer, unless, later wording]: none is its owner's.
    const matters = REWORDINGS.map(([first, call, unless]) => matter(first, call, unless));
    const found = REWORDINGS.filter(([, , , later], i) => recognise(later, matters).slice(0, 3).includes(matters[i])).length;
    const literal = REWORDINGS.filter(([first, , , later]) => first.toLowerCase().includes(later.toLowerCase().replace(/[?!. ]+$/, ''))).length;
    expect(found / REWORDINGS.length).toBeGreaterThan(0.55);
    expect(literal / REWORDINGS.length).toBeLessThan(0.05);
  });
});
