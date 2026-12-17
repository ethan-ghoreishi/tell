import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONTENT } from '../src/content';
import { emptyState, nextUp, returning, scrambled } from '../src/domain/engine';
import { FARES, STATUSES, type Round } from '../src/domain/types';
import { playThrough } from './answers';

// The editorial review: every round and idea written out in full, answers and
// sources included, for whoever checks the facts and reads for quality
// (CONTENT.md). It spoils everything, so it is written only when asked:
//   REVIEW_FILE=/tmp/review.txt npx vitest run tests/review.test.ts

function roundText(r: Round, n: number): string[] {
  const out = [`${'='.repeat(72)}`, `${n + 1}. ${r.title}  [${r.id} v${r.v}] ${r.topic}, ${r.form} (checked ${r.checked})`, `Hook: ${r.hook}`, ''];
  for (const s of r.steps) {
    out.push(`-- ${s.id} (${s.kind})`);
    if (s.setup) out.push(s.setup);
    out.push(`Q: ${s.prompt}`);
    if (s.kind === 'choose') for (const o of s.options) out.push(`  ${o.id === s.answer ? '*' : '-'} ${o.text}${o.reply ? `  → ${o.reply}` : ''}`);
    if (s.kind === 'estimate') out.push(`  slider ${s.min}–${s.max} by ${s.step} ${s.unit}; answer ${s.answer}`);
    if (s.kind === 'order') out.push(`  shown as: ${scrambled(s.items).map((i) => i.text).join(' | ')}`, ...s.items.map((i) => `  ${i.text}: ${i.detail}`));
    if (s.kind === 'quickfire') for (const i of s.items) out.push(`  [${i.answer === undefined ? '?' : s.labels[i.answer]}] ${i.text}  → ${i.note}`);
    out.push(`Reveal: ${s.reveal}`, ...(s.views ?? []).map((v) => `  View, ${v.who}: ${v.view}`), '');
  }
  if (r.note) out.push(`Note: ${r.note}`);
  out.push('Claims:');
  for (const c of r.claims) out.push(`  [${STATUSES[c.status]}] ${c.text}`, ...c.sources.map((s) => `      ${s.name} <${s.url}>`));
  return [...out, ''];
}

/** Every round that meets an idea, together: each recap must stand alone, and each question must be true of every pair it can be asked about. */
function ideasText(): string[] {
  return CONTENT.ideas.flatMap((i) => [
    `${'='.repeat(72)}`,
    `${i.id}: ${i.line}`,
    ...(i.voices ?? []).map((v) => `  “${v.text}” ${v.by} <${v.source.url}>`),
    ...CONTENT.rounds.flatMap((r) =>
      r.meets
        .filter((m) => m.idea === i.id)
        .flatMap((m) => [`  ${FARES[m.fares]} (${r.id})${m.yours ? ` shows the answer to ${m.yours}` : ''}: ${m.recap}`, `      ${m.adds}`, ...(m.ask ? [`      Q: ${m.ask.prompt}`, ...m.ask.options.map((o) => `        ${o.id === m.ask!.answer ? '*' : '-'} ${o.text}${o.reply ? `  → ${o.reply}` : ''}`), `      Reveal: ${m.ask.reveal}`] : [])]),
    ),
    '',
  ]);
}

/** A first run in the order Play offers: what returns after each round, and how it's asked. */
function firstRun(): string[] {
  const out: string[] = [];
  let s = emptyState();
  let last: Round | undefined;
  for (let r = nextUp(s, CONTENT), n = 1; r; r = nextUp(s, CONTENT), n++) {
    s = playThrough(s, r.id, new Date(2026, 0, 1, 0, n));
    const back = returning(s, CONTENT, r);
    const alike = [last?.topic === r.topic && 'same topic as the last', last?.form === r.form && 'same form as the last'].filter(Boolean).join(', ');
    out.push(`${n}. ${r.id} (${r.topic}, ${r.form})${alike ? ` [${alike}]` : ''}: ${back ? `${back.idea.id} returns, asked as “${back.ask}”, beside ${back.there.round.id}${back.also.length ? ', and another goes to the Book' : ''}` : 'no idea returns'}`);
    last = r;
  }
  return out;
}

describe('editorial review', () => {
  it('writes the whole collection out when REVIEW_FILE is set', () => {
    const text = ['FIRST RUN', ...firstRun(), '', 'ROUNDS', ...CONTENT.rounds.flatMap(roundText), 'IDEAS', ...ideasText()].join('\n');
    for (const r of CONTENT.rounds) expect(text).toContain(r.title);
    if (process.env.REVIEW_FILE) writeFileSync(process.env.REVIEW_FILE, text);
  });
});
