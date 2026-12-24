# AGENTS.md — rules for anyone extending Tell

The contract for humans and AI agents. `CHARTER.md` says why Tell exists; this file says what
the code must keep true, and where each rule is enforced. Current rules only, each once. The
why goes in a dated `DECISIONS.md` entry; deferred ideas go in `FUTURE.md`; how content is made
is in `CONTENT.md`.

**Two apps live here, and neither needs the other.** Tell 6, the game, is everything outside `decide/`,
and this file, `CHARTER.md` and `CONTENT.md` are about it. It's published exactly as released, and a
test holds it to that, so change it only when the owner asks. Tell Decide (Tell 8) is in `decide/`,
published at `/tell/decide/`, with its own rules in `decide/AGENTS.md`.

## Hard do-nots (only an owner decision recorded in DECISIONS.md changes one)

- **No runtime AI, accounts, analytics or third-party network.** The build ships a CSP with
  `connect-src 'self'` (`vite.config.ts`, checked by `tests/pwa.browser.test.ts`). Nothing is
  shared except files the player downloads. Sources open as links; fonts are bundled.
- **No pressure.** No streaks, scores, tallies of right answers, points, levels, notifications,
  reminders, daily locks, expiry, autoplay or counts of what's left. (`PRESSURE` in
  `tests/wording.ts`, applied to every screen in the journeys and to all content.)
- **No inference about the player.** Never describe the person, infer a trait, belief, motive or
  preference from their answers, or say whether they've changed. Plays decide only which round
  comes next and which ideas have been met twice. An earlier answer may be quoted ("You said: …")
  only where that question had no right answer, and only beside the wording it was given to.
  (`DESCRIBES_YOU` in `tests/wording.ts`; `saidAt` in `src/domain/engine.ts`.)
- **No invented authority.** Every factual claim in a round is sourced and marked how sure it is;
  a saying is attributed only with a source. Whether an idea held, bent or broke is presented as
  Tell's reading. (`src/content/content.test.ts`; the check in `CONTENT.md`.)
- **Phone first.** Designed and verified at 390×844 and 375×667 in Chromium and WebKit
  (`tests/journeys.browser.test.ts`). Wider screens show the same centred column.

## The screens (`src/App.tsx`, `src/pages/`, `src/returning.tsx`)

- **Play is the app**, with My Book one tap away at the top. It opens on the round on the table:
  the one left part-way, else the next. There is no menu and no tab bar. The one next action sits
  in the dock at the bottom.
- **What comes next** (`nextUp`): the collection's order, except that a round sharing an idea with
  the one just played waits, so an idea never comes straight back undisguised. Skipped rounds
  return once the rest are played. When all are played, Play says so and offers the one played
  longest ago.
- **An idea returns** (`returning`) after a round that shares one with any earlier round. Nothing
  announces it beforehand. It is asked one of four ways: which earlier round, which idea from the
  Book, what made the difference (when it held in one and not in the other), or, with nothing to
  choose between, simply shown. "Show me" always answers it without a guess. One idea at most is
  asked about per round; a second goes to the Book with a line saying so.
- **My Book** keeps itself: an idea has a page once two rounds have met it. It never gives away an
  idea whose question is still waiting. Keep and "In my words" are optional, anywhere an idea is
  named.
- Everything else (an idea, a finished round, All rounds, About) has one way back at the top, to
  the screen it was opened from.

## Rounds and ideas (`src/content/`, `src/domain/types.ts`; `content.test.ts`)

- A round is one to three steps (`choose`, `estimate`, `order`, `quickfire`, `listen`), each with a
  prompt and a reveal. A round never names its idea or states a moral. Add a step kind only when a
  round genuinely needs it.
- A step has a right answer only when one exists. An estimate starts unset and its minimum is
  never the answer; an order step is shown in a fixed scramble that is never the answer.
- **`meets`** ties a round to an idea, two at most: how the idea `fares` (holds, bends, breaks), a
  `recap` that stands alone and doesn't name the idea, and what the round `adds`. A round where the
  idea doesn't hold carries an `ask`: what made the difference? It must be true beside every round
  that holds, whichever was played last, so it calls neither of them the new one.
- Every idea is met by two rounds or more and holds in at least one. A round may meet none.
- Ids of rounds and ideas are never reused. Bump a round's `v` when its meaning or options change:
  answers are shown only beside the version they were given to. A round or idea can be retired;
  plays and kept ideas that name it stay valid.
- The order in `src/content/index.ts` is the first run: an idea returns by the third round and
  first bends or breaks by the sixth; no two neighbours share both topic and form.

## Records and data safety (`store.ts`, `validate.ts`; `store.test.ts`)

- One validated JSON document in localStorage (schema 8): plays, rounds part-way, skipped rounds,
  kept ideas (with the line as it was), and an archive. Content is never stored; the Book is
  worked out from plays, so it can't fall out of step with them.
- Every answer is saved as it's given. The last one records the play; the round stays on the table
  until it's left, so closing Tell at any point loses nothing.
- Every inbound document (load, restore) passes `validateState`; a refusal names the problem and
  changes nothing. Unreadable or newer data is refused with memory and disk untouched. The only
  ways on: download it as it is, restore a valid backup, or an explicit Start fresh (never for
  newer data).
- A document from an earlier Tell (schemas 1–7) is kept whole in `archive`, with anything it had
  archived lifted beside it, downloadable from About. Tested against real 2.0, 3.0, 3.1, 4.1 and
  5.0 documents (`tests/fixtures`). From schema 8 on, a newer schema migrates plays and kept ideas
  rather than archiving them.
- A failed write is shown, never swallowed, and the state stays in memory. An unchanged state
  isn't rewritten.

## Design (`src/styles/global.css`)

- Two inks: blue is the player's, yellow is the answer's, green is where they meet. The discs are
  the same picture for an idea met twice. Colour is never the only sign: words say it too.
- Every colour pair is checked against the shipped stylesheet in all four palettes
  (`tests/contrast.test.ts`). Motion answers an action, and reduced motion is respected.

## Architecture and tests

- `src/domain/` is pure, React-free and takes an explicit `now`. Only `store.ts` persists;
  components change state through `store.update(pureTransition)`.
- Effect bodies are wrapped in braces: Chromium's `scrollTo` returns a Promise.
- `npm test` must pass: unit tests, the content checks, contrast, browser journeys in Chromium and
  WebKit at both phone sizes, and the production build under its CSP, offline (Chromium) and
  through Export → Restore (both). A missing browser fails, never skips. It then runs Tell Decide's
  suite, which also checks that the two apps leave each other alone. Pull requests run all of it
  (`.github/workflows/check.yml`) and publish nothing.
- **No browser test names a round.** They play whatever is on the screen (`tests/play.ts`), so
  adding content never means editing a test. One journey plays the whole collection.
- Every journey screen is checked for sideways overflow, page scrolling (only `<main>` scrolls),
  controls under 44px and the wording rules.
