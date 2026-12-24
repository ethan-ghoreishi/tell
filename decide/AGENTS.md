# AGENTS.md — rules for Tell Decide (Tell 8)

A separate app from Tell 6, published at `/tell/decide/`. This file says what it's for and what the
code must keep true: current rules only, each once. The why is in `../DECISIONS.md` (2026-12-24), and
ideas not built are in `../FUTURE.md`. The rules in the root `AGENTS.md`, `CHARTER.md` and
`CONTENT.md` are Tell 6's.

## What it's for

**Judge whether something deserves more thought, and let it stand when it doesn't.** Its owner goes back
and forth, asks one more assistant, and reopens what was closed without anything having changed. Tell
brings each matter to one of three places: an answer (*Keep them, unless the pads stop being made*), one
thing to find out first, or left for now. When it comes back, whatever was said last is there, and the
only question is whether the one thing that would change it is so.

Strata is for understanding: research, evidence, comparisons, assistants' replies, outcomes. Tell holds
an answer and what would change it, never the case for it. Neither needs the other.

**The feature test.** Does this help its owner stop, or find the one thing worth finding out, with less to
write, read and look after than without it?

## Never

- **No AI, accounts, analytics or network at run time.** The build's content policy lets it reach only
  its own files (`vite.config.ts`). Nothing leaves except what its owner copies or saves.
- **No pressure.** No scores, streaks, badges, reminders, counts of what's open or anything overdue. (`PRESSURE` in
  `../tests/wording.ts`, on every screen.)
- **Nothing about its owner.** No trait, pattern or tally drawn from what they've settled.
  (`DESCRIBES_YOU`, likewise.)
- **No guess shown as a fact.** It compares words, not meaning. A match is offered, with the words that
  matched marked and every other name listed under it, and does nothing until its owner picks it. It can't
  watch for anything or remind anyone, and says so where someone might expect it to.
- **No certainty that wasn't given.** "Go with that" is enough to answer. What's left or waiting never
  looks or reads like an answer.
- **Nothing to keep up.** No categories, priorities, options, criteria or reviews. Everything after a
  matter's name is optional.

## How it works (`src/Home.tsx`, `src/Matter.tsx`, `src/EverythingElse.tsx`)

- **One box.** What's typed is looked for before it's taken in. Up to three matters are
  offered, one called exactly that first, then "It's something new", then every other name.
- **"If I had to say now"** is the way in. *Unless* is asked for only once there's an answer, and is
  optional. "Go with that." settles it. "I need to know that first…" makes the *unless* the one thing to
  find out, with the answer kept as what stands if it isn't so.
- **"I can't say…"** asks what they'd need to know, and whether they could find it out and it would settle
  this. If not, or if nothing comes to mind, more finding out may not help, so it asks which they could
  live with. It never goes round again.
- **Coming back** asks one question of an answer with an *unless*, "Is that the case now?", and "Not that I
  know of" is enough. Without an *unless* it asks nothing. A different answer reopens it, not mere news.
- **Looking changes nothing.** A new go at a matter begins with its first word, and is gone again if every
  word is taken out on the same visit. The ones before it are kept beneath, with a way back to the last.
- **Leaving** asks for no reason. What's left, or waiting, can be given a day, and
  comes back then. Otherwise what's left comes back when it's typed.
- **Several lines get one question**, "Which of these can't wait?", and the rest are left together. A line
  is new unless it's exactly what something is called. A likely answer is pointed out, and one press says
  it's the same thing. Nothing here reopens an answer.
- **Asking someone else** is one bounded question, shown whole and editable before it's copied, with no
  claim about what it gives away. What comes back isn't kept: that's Strata's.
- **What something came to is shown once, with an Undo**, until it's left or another tab changes the
  record. Deleting asks first.

## Its record (`src/model.ts`, `src/validate.ts`, `src/store.ts`; `store.test.ts`)

- One JSON document in localStorage, under `tell-decide`. `model.ts` is pure and is always given the
  time.
- A matter is a name and its goes. Each go says where it stands (`open`, `waiting`, `stands`, `left`), and
  `HOLDS` says what each of those may hold. Both the changes and `read()` go by it.
- Every word is saved as it's typed. Whatever is loaded, restored or about to be saved passes `read()`,
  which takes a record whole or refuses it and says why. What it takes, the app can show, open and change:
  that's the test for a new check.
- `read()` refuses keys it doesn't know, so a new field needs a new `version` and a migration.
- A change is a function from one record to the next, applied to whatever is on the device now, so two
  tabs can't undo each other's work. One that couldn't be saved is shown, kept, and tried again.
- Several lines being sorted are kept under `tell-decide-typed` until what they became is saved, then
  cleared at once, not when Done is pressed.
- A record that can't be read is replaced only on purpose: save it as it is, restore a copy, or start
  empty (not offered for a newer version's).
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
- The address ends in a slash. Without it, `/tell/decide` opens Tell 6 on a device that has it installed.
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
- A new screen joins `walk()` in `tests/journeys.browser.test.ts`, which checks each screen it reaches for fit,
  size, a heading, focus and wording.
- `tests/fixtures/rewordings.json` measures `src/match.ts`. Don't tune the word lists to it, or it stops
  measuring anything.
