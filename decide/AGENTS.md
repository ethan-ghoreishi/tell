# AGENTS.md — rules for Tell Decide (Tell 8)

A separate app from Tell 6, published at `/tell/decide/`. This file says what it's for and what the
code must keep true: current rules only, each once. The why is in `../DECISIONS.md` (2026-12-24), and
ideas not built are in `../FUTURE.md`. The rules in the root `AGENTS.md`, `CHARTER.md` and
`CONTENT.md` are Tell 6's.

## What it's for

**Settle it, and keep it settled.** Its owner carries decisions that stay open too long, and reopens
ones that were closed. Tell gets each one down to a sentence: *Keep them, unless the pads stop being
made.* When the matter comes back, in whatever words, that sentence answers first, and the only
question left is whether the one thing that would change it has happened.

Strata is for understanding: research, comparisons, reasoning, assistants, outcomes. Tell is for
finishing. It holds an answer and what would change it, never the case for it. Neither needs the other.

**The feature test.** Does this help its owner finish something, or leave it finished, with less to
write, read and look after than without it?

## Never

- **No AI, accounts, analytics or network at run time.** The build's content policy lets it reach only
  its own files (`vite.config.ts`). Nothing leaves except what its owner copies or saves.
- **No pressure.** No scores, streaks, badges, reminders, counts of what's open or anything overdue. (`PRESSURE` in
  `../tests/wording.ts`, on every screen.)
- **Nothing about its owner.** No trait, pattern or tally drawn from what they've settled.
  (`DESCRIBES_YOU`, likewise.)
- **No claim it can't keep.** It compares words, not meaning: a match shows the words that matched, and
  every other name is listed under it. It can't watch for anything or remind anyone, and says so where
  someone might expect it to.
- **Nothing to keep up.** No categories, priorities, options, criteria or reviews. Everything after a
  matter's name is optional.

## How it works (`src/Home.tsx`, `src/Matter.tsx`, `src/Finished.tsx`)

- **One box.** What's typed is looked for before it's taken in. If it's settled, the whole answer shows
  before anything is pressed.
- **A matter is one sentence**: an answer ("If I had to say now"), and at most one thing that would
  change it ("unless"). A full stop means settled. Three dots mean it isn't: it has come down to one
  thing to find out first. The two are never confused.
- **Coming back asks one question**, "Is that the case now?", and "Not that I know of" is answer enough,
  so nobody goes looking just to be sure. Anything else starts a new sentence, with the old ones kept
  beneath it and a way back to the last.
- **With no answer yet**, there are two blanks: what was wanted, and the one thing to know. If knowing it
  wouldn't change the answer, it isn't worth finding out. If nothing would tell, it's down to them.
- **Left isn't answered.** What's let go is never shown as a decision. It comes back when it's typed.
- **Several lines get one question**, "Which of these can't be left?", and the rest are left together. A
  line whose words could only mean one thing already here is offered as that, never stated, and one
  press makes it new. What's already answered, left or put away changes only if it's ticked.
- **Words become another name for a matter** only if they were typed to open it and something was then
  done with it (`words` in `src/route.ts`).
- **Asking someone else** is one bounded question to copy. It carries what was wanted, never which way
  its owner leans, and ends "I'll decide."
- **What something came to is shown once, with an Undo**, until it's left or another tab changes the
  record. Deleting asks first.

## Its record (`src/model.ts`, `src/validate.ts`, `src/store.ts`; `store.test.ts`)

- One JSON document in localStorage, under `tell-decide`. `model.ts` is pure and is always given the
  time.
- Every word is saved as it's typed. Whatever is loaded, restored or about to be saved passes `read()`,
  which takes a record whole or refuses it and says why.
- A change is a function from one record to the next, applied to whatever is on the device now, so two
  tabs can't undo each other's work. One that couldn't be saved is shown, kept, and tried again.
- A record that can't be read is replaced only on purpose: save it as it is, restore a copy, or start
  empty (not offered for a newer version's).
- `read()` drops keys it doesn't know, so a new field needs a new `version` and a migration. An older
  Tell then refuses the record instead of quietly losing the field.
- Never give the document a number called `schema`: Tell 6 would take a copy of it for an earlier Tell.

## Beside Tell 6 (`vite.config.ts`, `src/sw.js`, `src/bridge.js`; `tests/beside.browser.test.ts`)

- Tell 6 is published byte for byte as it was released, and its fingerprints are pinned. `../src`,
  `../public`, `../index.html`, `../vite.config.ts` and the version in `../package.json` all reach its
  files. So does `../package-lock.json`: upgrading React, Vite or the PWA plugin for Tell 8 changes Tell 6
  too, and the pins fail. That's a choice to release Tell 6 again, for its owner to make. Tell 8's
  version is `VERSION` in `vite.config.ts`.
- Tell 6's worker covers this address too. On a first visit it answers with Tell 6's page, which then
  asks for its own script under `decide/assets/`. The build leaves `bridge.js` there, under the name of
  every Tell entry script ever deployed (`TELL_ENTRIES`). If Tell 6 is released again, add its new one:
  the build fails until it's there.
- Caches are called `tell-decide@…`. Tell 6's worker deletes any under this address that are named the
  way Workbox names them.
- The two share an origin. Never clear storage or caches wholesale.

## Design (`src/style.css`)

- Phone first: 375×667 and 390×844, up to the largest text sizes. Only `<main>` scrolls, everything
  pressed is at least 44px, and what to press next sits right under what was typed, clear of the
  keyboard.
- Besley sets its owner's words and Instrument Sans sets Tell's. Buttons say what their owner would say.
- Every colour pair is checked in both palettes (`tests/contrast.test.ts`), and colour is never the only
  sign. Motion answers a tap, and reduced motion is respected.
- Focus moves to the heading only when what was used has gone (`useKeptFocus`).

## Tests

- `npx vitest run --config decide/vite.config.ts` runs this app's suite; `npm test` runs both. It builds
  both apps and serves them as GitHub Pages does. A missing browser fails, never skips.
- A new screen joins `walk()` in `tests/journeys.browser.test.ts`, which checks every screen for fit,
  size, a heading, focus and wording.
- `tests/fixtures/rewordings.json` measures `src/match.ts`. Don't tune the word lists to it, or it stops
  measuring anything.
