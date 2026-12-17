# CONTENT.md — how rounds are made

Rounds are written and checked when Tell is built, never generated while it runs. One agent can
add a round in one sitting by following this page; the tests catch everything mechanical, so the
effort goes into choosing well and checking facts.

The owner is also the player. Keep answers, and the ideas themselves, out of chat, commit
messages and docs. Name rounds and topics only. Never ask the owner to research or pre-read.

## 1. Find the round, then the idea

Start with something worth a minute of anyone's time, not with an idea that needs an example.

- **Would you tell it to a friend?** The obvious answer is wrong, the true story is stranger than
  the familiar one, or sensible people split on it.
- **Can the player do something before the reveal?** Predict, guess, order, choose a side, try it.
- **Is it true, and is there a source to prove it?** If the neat version falls apart when checked,
  the falling apart may be the better round.

Then see which idea in `src/content/ideas.ts` it really meets. The best addition is one where an
existing idea **bends or breaks**. A round that meets nothing is welcome if it's good enough. Add a
new idea only with two rounds to meet it. If the link needs explaining, it isn't there.

Reject artificial morals, hindsight ("they should have known"), causes nobody has shown, famous
stories that survive only by simplification, and anything that repeats a lesson Tell already has in
the same clothes. `FUTURE.md` lists candidates.

## 2. Write it

Add it to the newest `src/content/pack-N.ts` (types in `src/domain/types.ts`; copy the shape of a
neighbour), and put its id in `ORDER` in `src/content/index.ts` beside rounds unlike it.

- Setup about 70 words at most, reveal about 110. Concrete, short, dry, never preachy. Typographic
  quotes; `*italics*` for titles; a blank line between paragraphs.
- Wrong options should be what a sensible person would pick. A `reply` says why one tempts.
- The reveal never states the idea. `recap` says what happened, in words that stand alone a year
  later; `adds` says what this round does to the idea.
- `ask` (only where the idea bends or breaks) must be true beside *every* round where it holds.
- `claims` carry every fact with a status and an https source. `note` says what is invented or
  simplified. `checked` is the day the facts were verified.

## 3. Check it

Take each sentence a player reads, not only the claims, and find it in a source you have open now,
never in memory. Dates, numbers, names, quotations word for word, and above all *because*: if the
source doesn't say it, cut it or mark it as a reading. Look for the best case against the round
too, such as a newer study or a debunking. If something can't be confirmed, drop it.

Then read the whole thing as it will be played:

```bash
REVIEW_FILE=/tmp/review.txt npx vitest run tests/review.test.ts
```

It lists the first run and what returns after each round, every round in full, and every idea with
all its rounds together. Read that last part closely: it's where an `ask` that isn't true of some
pair shows up. (It spoils everything, so the owner shouldn't read it.)

For a large pack, or a subject where mistakes are easy, have a separate session with web access and
no part in the writing check it against this section. It found real errors in pack 1. It's
worth its cost for a pack, not for a single round.

## 4. Ship it

`npm test` checks structure, answers, meetings, sources, wording, length and order, and plays every
round in real browsers. No test needs editing. Bump `version` in `package.json` so About shows it.

## Changing a round later

Fix facts freely and update `checked`. Bump `v` when options or meaning change. Never reuse an id.
A round can be retired by deleting it, as long as each idea still has two rounds and holds in one.
