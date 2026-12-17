import { describe, expect, it } from 'vitest';
import { DESCRIBES_YOU, PRESSURE } from '../../tests/wording';
import { scrambled } from '../domain/engine';
import { FARES, FORMS, STATUSES, TOPICS, type Round, type Step } from '../domain/types';
import { CONTENT } from './index';

// The whole collection, checked automatically: structure, the ideas the rounds
// share, sources, wording and length. A person still reads every round
// (CONTENT.md), but nothing here relies on that read to be sound.

const { rounds: ROUNDS, ideas: IDEAS } = CONTENT;
const meeting = (idea: string) => ROUNDS.flatMap((r) => r.meets.filter((m) => m.idea === idea).map((m) => ({ round: r, m })));

/** What a player reads while playing. */
function playing(r: Round): string[] {
  const step = (s: Step): string[] => {
    const base = [s.setup ?? '', s.prompt, s.reveal, ...(s.views ?? []).flatMap((v) => [v.who, v.view])];
    if (s.kind === 'choose') return [...base, ...s.options.flatMap((o) => [o.text, o.reply ?? ''])];
    if (s.kind === 'estimate') return [...base, s.unit];
    if (s.kind === 'order') return [...base, s.first, s.last, ...s.items.flatMap((i) => [i.text, i.detail])];
    if (s.kind === 'quickfire') return [...base, ...s.labels, ...s.items.flatMap((i) => [i.text, i.note])];
    return base;
  };
  return r.steps.flatMap(step).filter(Boolean);
}
const meets = (r: Round) => r.meets.flatMap((m) => [m.recap, m.adds, ...(m.ask ? [m.ask.prompt, m.ask.reveal, ...m.ask.options.flatMap((o) => [o.text, o.reply ?? ''])] : [])]).filter(Boolean);
const words = (texts: string[]) => texts.join(' ').split(/\s+/).filter(Boolean).length;
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

function wellWritten(texts: string[]) {
  for (const s of texts) {
    expect(s, s).not.toMatch(DESCRIBES_YOU);
    expect(s, s).not.toMatch(PRESSURE);
    expect(s, s).not.toMatch(/['"]/);
    // Paragraphs are split by one blank line; nothing else is whitespace but single spaces.
    expect(s, s).not.toMatch(/ {2,}|^\s|\s$|[^\n]\n[^\n]|\n{3,}|\t/);
    expect((s.match(/\*/g) ?? []).length % 2, s).toBe(0);
    expect(s, s).not.toMatch(/TODO|TK|lorem/i);
  }
}

describe('the collection', () => {
  it('has twenty rounds or more, ids unique and lower-case, every one given a place in the order', () => {
    expect(ROUNDS.length).toBeGreaterThanOrEqual(20);
    const ids = ROUNDS.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
  });

  it('is varied: every topic, form and kind of step, questions with and without right answers, and no two alike in a row', () => {
    expect(new Set(ROUNDS.map((r) => r.topic)).size).toBe(TOPICS.length);
    expect(new Set(ROUNDS.map((r) => r.form)).size).toBe(FORMS.length);
    const steps = ROUNDS.flatMap((r) => r.steps);
    expect([...new Set(steps.map((s) => s.kind))].sort()).toEqual(['choose', 'estimate', 'listen', 'order', 'quickfire']);
    const open = steps.filter((s) => s.kind === 'choose' && !s.answer).length;
    expect(open).toBeGreaterThanOrEqual(ROUNDS.length / 3);
    for (let i = 1; i < ROUNDS.length; i++) expect(ROUNDS[i].topic === ROUNDS[i - 1].topic && ROUNDS[i].form === ROUNDS[i - 1].form, ROUNDS[i].id).toBe(false);
  });

  it('brings an idea back by the third round, and turns one over by the sixth', () => {
    const shared = (n: number) => ROUNDS.slice(0, n).flatMap((r) => r.meets);
    const back = (n: number) => IDEAS.filter((i) => shared(n).filter((m) => m.idea === i.id).length > 1);
    expect(back(2)).toEqual([]);
    expect(back(3).length).toBeGreaterThan(0);
    expect(shared(6).some((m) => m.fares !== 'holds' && back(6).some((i) => i.id === m.idea))).toBe(true);
  });
});

describe.each(IDEAS.map((i) => [i.id, i] as const))('idea %s', (id, idea) => {
  it('is met by two rounds or more, and holds in at least one', () => {
    expect(meeting(id).length).toBeGreaterThanOrEqual(2);
    expect(meeting(id).some((x) => x.m.fares === 'holds')).toBe(true);
    expect(idea.line.length).toBeLessThanOrEqual(80);
    wellWritten([idea.line, ...(idea.voices ?? []).flatMap((v) => [v.text, v.by])]);
    for (const v of idea.voices ?? []) expect(v.source.url).toMatch(/^https:\/\/[^\s]+$/);
  });
});

describe.each(ROUNDS.map((r) => [r.id, r] as const))('round %s', (_, r) => {
  it('is well formed', () => {
    expect(r.v).toBeGreaterThanOrEqual(1);
    expect(TOPICS).toContain(r.topic);
    expect(FORMS).toContain(r.form);
    expect(r.title.length).toBeLessThanOrEqual(34);
    expect(r.hook.length).toBeLessThanOrEqual(90);
    expect(r.steps.length).toBeGreaterThanOrEqual(1);
    expect(r.steps.length).toBeLessThanOrEqual(3);
    expect(new Set(r.steps.map((s) => s.id)).size).toBe(r.steps.length);
    expect(isDay(r.checked)).toBe(true);
  });

  it.each(r.steps.map((s) => [s.id, s] as const))('step %s is playable and its answer is possible', (_, s) => {
    expect(s.prompt.trim()).not.toBe('');
    expect(s.reveal.trim()).not.toBe('');
    if (s.kind === 'choose') {
      expect(s.options.length).toBeGreaterThanOrEqual(2);
      expect(s.options.length).toBeLessThanOrEqual(4);
      expect(new Set(s.options.map((o) => o.id)).size).toBe(s.options.length);
      if (s.answer) expect(s.options.map((o) => o.id)).toContain(s.answer);
      // A reply to the right answer would repeat the reveal.
      if (s.answer) expect(s.options.find((o) => o.id === s.answer)!.reply).toBeUndefined();
    }
    if (s.kind === 'estimate') {
      expect(s.min).toBeLessThan(s.max);
      // The slider starts at its minimum, which must never be the answer.
      expect(s.answer).toBeGreaterThan(s.min);
      expect(s.answer).toBeLessThanOrEqual(s.max);
      expect((s.answer - s.min) % s.step).toBe(0);
      expect((s.max - s.min) % s.step).toBe(0);
      expect((s.max - s.min) / s.step).toBeLessThanOrEqual(200);
    }
    if (s.kind === 'order' || s.kind === 'quickfire') {
      expect(s.items.length).toBeGreaterThanOrEqual(3);
      expect(s.items.length).toBeLessThanOrEqual(6);
      expect(new Set(s.items.map((i) => i.id)).size).toBe(s.items.length);
    }
    if (s.kind === 'order') expect(scrambled(s.items).map((i) => i.id)).not.toEqual(s.items.map((i) => i.id));
    if (s.kind === 'quickfire') {
      // Not every call goes the same way.
      const answers = s.items.map((i) => i.answer).filter((a) => a !== undefined);
      if (answers.length) expect(new Set(answers).size).toBe(2);
    }
  });

  it('meets ideas that exist, each once, two at most', () => {
    expect(r.meets.length).toBeLessThanOrEqual(2);
    expect(new Set(r.meets.map((m) => m.idea)).size).toBe(r.meets.length);
    for (const m of r.meets) {
      expect(IDEAS.map((i) => i.id)).toContain(m.idea);
      expect(Object.keys(FARES)).toContain(m.fares);
      expect(words([m.recap]), m.recap).toBeLessThanOrEqual(34);
      expect(words([m.adds]), m.adds).toBeLessThanOrEqual(28);
      // A round that only bears an idea out has nothing to ask; one that doesn't must say what made the difference.
      expect(!!m.ask, `${r.id}/${m.idea}`).toBe(m.fares !== 'holds');
      if (m.ask) {
        expect(m.ask.options.length).toBeGreaterThanOrEqual(2);
        expect(m.ask.options.length).toBeLessThanOrEqual(4);
        if (m.ask.answer) expect(m.ask.options.map((o) => o.id)).toContain(m.ask.answer);
        // It's asked whichever round came last, so it can't call either the new one.
        expect(m.ask.prompt).not.toMatch(/\b(this round|that round|just now|earlier|before this)\b/i);
      }
      if (m.yours) {
        const step = r.steps.find((s) => s.id === m.yours);
        expect(step?.kind, `${r.id}: ${m.yours}`).toBe('choose');
        expect(step?.kind === 'choose' && step.answer, 'only an answer that can’t be wrong is shown again').toBeFalsy();
      }
    }
  });

  it('grounds its claims in sources, each marked how sure it is', () => {
    expect(r.claims.length).toBeGreaterThanOrEqual(1);
    for (const c of r.claims) {
      expect(Object.keys(STATUSES)).toContain(c.status);
      expect(c.sources.length).toBeGreaterThanOrEqual(1);
      for (const src of c.sources) {
        expect(src.name.trim()).not.toBe('');
        expect(src.url).toMatch(/^https:\/\/[^\s]+$/);
      }
    }
  });

  it('keeps the wording rules, typographic quotes and simple markup', () => {
    wellWritten([r.title, r.hook, ...playing(r), ...meets(r), ...r.claims.map((c) => c.text), ...(r.note ? [r.note] : [])]);
  });

  it('fits in a few minutes of reading', () => {
    expect(words(playing(r))).toBeLessThanOrEqual(430);
  });
});
