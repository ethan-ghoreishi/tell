import { earlierName, type Archived } from './types';

// An earlier record as plain text: from Tell 5 (schema 7) the ideas kept, in
// the player's words, and the rounds played; from Tell 4 (schema 6) the real
// choices kept, with their label and note, and the stories played. Read only
// to print; nothing in an archived record is ever used by this Tell. Written
// defensively: an archive is kept exactly as it was, whatever it holds.

type Obj = Record<string, unknown>;
const obj = (x: unknown): Obj => (typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Obj) : {});
const arr = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const str = (x: unknown) => (typeof x === 'string' ? x : '');

export const hasText = (a: Archived) => a.schema === 6 || a.schema === 7;

export function archiveText(a: Archived): string {
  const head = [`Your record from ${earlierName(a.schema)}, kept ${a.at.slice(0, 10)}`, ''];
  return [...head, ...(a.schema === 7 ? bookLines(a.doc) : choiceLines(a.doc))].join('\n') + '\n';
}

function bookLines(doc: Obj): string[] {
  const book = arr(doc.book).map(obj);
  const lines = [book.length ? 'Ideas you kept' : 'No kept ideas.'];
  for (const i of book) {
    lines.push('', str(i.text));
    if (str(i.by)) lines.push(`  — ${str(i.by)}`);
    if (str(i.edited)) lines.push(`  (Edited. The round put it: ${str(i.original)})`);
    lines.push(`  From “${str(i.title)}”, kept ${str(i.at).slice(0, 10)}`);
  }
  const plays = arr(doc.plays).map(obj);
  lines.push('', plays.length ? 'Rounds you played' : 'No rounds played.');
  for (const p of plays) lines.push(`  ${str(p.round)} (${str(p.at).slice(0, 10)})`);
  return lines;
}

function choiceLines(doc: Obj): string[] {
  const lines: string[] = [];
  const choices = arr(doc.choices).map(obj);
  lines.push(choices.length ? 'Choices you kept' : 'No kept choices.');
  for (const c of choices) {
    lines.push('', `${str(c.label) || 'A choice'} (${str(c.day)})`);
    const shape = obj(c.shape);
    lines.push(`  Answers: ${Object.entries(shape).map(([k, v]) => `${k} ${Array.isArray(v) ? v.join(' + ') : String(v)}`).join('; ')}`);
    const trying = arr(c.trying).map(str);
    for (const line of arr(c.shown).map(obj)) {
      for (const m of arr(line.moves).map(obj)) {
        lines.push(`  - ${str(m.name)}${trying.includes(str(m.id)) ? ' (trying this)' : ''}: ${str(m.asks) || str(m.is)} ${str(m.because)}`.trimEnd());
      }
    }
    if (str(c.note)) lines.push(`  Note: ${str(c.note)}`);
  }
  const plays = arr(doc.plays).map(obj);
  lines.push('', plays.length ? 'Stories you played' : 'No stories played.');
  for (const p of plays) lines.push(`  ${str(obj(p.shown).title) || str(p.situation)} (${str(p.day)})`);
  return lines;
}
