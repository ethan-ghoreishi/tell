import { said, type Matter } from './model';

// Finding a matter again from words typed about it weeks later. This compares words, never meaning, so
// what it finds is only ever offered: nothing is shown as the answer to what was typed, or done to a
// matter, until its owner says which one they mean. On 107 invented matters, each worded twice by an
// assistant that wasn't told how it works, the right one came up in the first three for a little over
// half (match.test.ts). How its owner words things may differ, so every other name is always listed too.

/** Words that say how someone is deciding, or hold a sentence together, rather than what it's about. */
const SMALL = new Set(
  `a about actually after again ago all already also am an and another any anymore anyone anything are as ask at away back be because been
  before being best better between bother both but buy by call can cannot cant carry change choose choosing come could decide decision
  did different do does doing done dont down each either else enough even ever every feel few find finally first for from get getting
  give go going good got had half has have having he her here him his how i if im in instead into is isnt it its just keep know last
  later leave less let like little long look lot make many may maybe me might mine more most much must my need needs never new next no
  not now of off ok old on once one only or other our out over own pick please probably properly put quite rather really right same see
  set she should so some something soon sort start still stop stuff such sure take than that the their them then there these they thing
  things think this those though time to today together too try trying two up us use using very wait want wants wanting was way we well
  went were what whatever when where whether which while who why will with without wont worth would yes yet you your`.split(/\s+/),
);

/** Everyday words one person might swap for each other. */
const ALIKE = [
  'phone iphone mobile handset android', 'laptop macbook computer mac pc', 'headphones earphones earbuds airpods headset', 'tv television telly',
  'car vehicle', 'bike bicycle ebike cycling', 'flat apartment place property', 'house home place property', 'tenant renter lodger', 'job role position work career',
  'quit resign notice', 'holiday trip vacation travel break', 'flight fly plane', 'doctor gp', 'dentist teeth tooth dental',
  'gym fitness workout training exercise', 'sofa couch settee', 'fridge freezer', 'boiler heating radiator', 'broadband internet wifi router',
  'hoover vacuum', 'website site blog', 'price pricing charge cost fee', 'newsletter substack mailing', 'course class lesson',
  'mortgage remortgage loan', 'savings isa invest pension', 'mum mother', 'dad father', 'kids children', 'dog puppy', 'move relocate',
  'builder contractor', 'quote estimate', 'therapist therapy counselling', 'coat jacket', 'shoes trainers boots', 'glasses specs',
  'camera lens', 'cooker oven hob', 'subscription membership', 'insurance cover policy', 'garden yard', 'paint decorate painting',
].map((group) => new Set(group.split(' ').map(stem)));

function stem(word: string) {
  return word.replace(/(\w{3})(?:ing|ed|es|s|e)$/, '$1').replace(/([^aeiou])\1$/, '$1');
}

/** A word as it is compared: no case, accents, apostrophes or endings. Null when it says nothing about the subject. */
function subject(word: string): string | null {
  const plain = word.normalize('NFKD').replace(/[\p{M}’']/gu, '').toLowerCase();
  return SMALL.has(plain) || !/..|\d/u.test(plain) ? null : stem(plain);
}

const WORD = /[\p{L}\p{M}\p{N}’']+/gu;
const subjects = (texts: string[]) => texts.flatMap((text) => text.match(WORD) ?? []).flatMap((word) => subject(word) ?? []);

/** The same word, or its beginning ("register", "registration"), or an everyday word for the same thing. */
function alike(a: string, b: string) {
  let shared = 0;
  while (shared < a.length && a[shared] === b[shared]) shared++;
  return a === b || shared >= Math.min(6, Math.max(4, Math.min(a.length, b.length))) || ALIKE.some((group) => group.has(a) && group.has(b));
}

/** A name as it's compared with another, for being the very same one: no case, spacing or closing marks. */
export const plain = (name: string) => said(name).toLowerCase().replace(/\s+/g, ' ');

/**
 * Which matters share subject words with what was typed, likeliest first. A word few of them share
 * counts for more, and what a matter is called counts for twice what was said about it. One called
 * exactly that comes first, but not alone: it may have been jotted down with the answer under a longer name.
 */
export function recognise(typed: string, matters: Matter[]): Matter[] {
  const index = matters.map(({ name, goes }) => ({
    name: subjects([name]),
    said: subjects(goes.flatMap(({ call = '', unless = '', need = '' }) => [call, unless, need])),
  }));
  const score = matters.map(() => 0);
  for (const word of new Set(subjects([typed]))) {
    const hits = index.map(({ name, said }) => (name.some((w) => alike(w, word)) ? 2 : said.some((w) => alike(w, word)) ? 1 : 0));
    const rarity = Math.log(1 + matters.length / hits.filter(Boolean).length);
    hits.forEach((hit, i) => {
      if (hit) score[i] += hit * rarity;
    });
  }
  return matters
    .map((matter, i) => ({ matter, score: plain(matter.name) === plain(typed) ? Infinity : score[i] }))
    .filter((found) => found.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((found) => found.matter);
}

/** The text in pieces, each with whether it's one of the words that matched: that is all a match is, so it's shown. */
export function lit(text: string, typed: string): [piece: string, matched: boolean][] {
  const wanted = subjects([typed]);
  return text.split(new RegExp(`(${WORD.source})`, 'gu')).map((piece) => {
    const word = piece && subject(piece);
    return [piece, !!word && wanted.some((w) => alike(w, word))];
  });
}
