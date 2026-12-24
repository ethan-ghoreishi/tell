# Tell

Two small apps for one person. Each stands on its own, with its own address, icon, offline copy and
record. No accounts, analytics or AI. No scores or streaks. Everything stays on your device.

| | | |
| --- | --- | --- |
| **Tell** 6.0 | A game where ideas return in disguise | https://ethan-ghoreishi.github.io/tell/ |
| **Tell Decide** 8.0 | Does this need more thought? | https://ethan-ghoreishi.github.io/tell/decide/ |

## Tell Decide

Type what you're going back and forth on. You leave with an answer, one thing to find out, or neither for
now:

> Keep the old car, unless it fails its MOT.

When it comes back to you weeks later, type it again and pick it out. Your answer is there, and the only
question is whether that one thing is so.

If you can't answer yet, Tell asks for the one thing you'd need to know, and whether you could find it out
and it would settle this. If not, it asks which you could live with. You can copy one bounded question for
a friend or an assistant, or leave it, until a day you choose if you like. It compares words, not
meaning, and it can't remind you.

What it's for, and the rules for changing it: [decide/AGENTS.md](decide/AGENTS.md).

## Tell

**A game where ideas return in disguise.**

Short rounds, a minute or two each: a rat bounty in 1902 Hanoi, a ship rebuilt plank by plank, a
piece of music you can perform on the spot, a fish that stopped turning up. Each one asks something,
then shows what happened, what's true, or how people have argued about it. Some questions have
right answers; some don't.

Now and then a round turns out to share an idea with one played before. Tell asks which, or why it
went differently this time, and then sets the two side by side. **My Book** fills itself with the
ideas met twice, and every later round adds to them. Every fact names its sources and says how sure
it is.

Why it exists: [CHARTER.md](CHARTER.md). Rules for changing it: [AGENTS.md](AGENTS.md). How
rounds are researched and checked: [CONTENT.md](CONTENT.md).

For both apps, the dated why is in [DECISIONS.md](DECISIONS.md) and what isn't built yet in
[FUTURE.md](FUTURE.md).

## Run it

```bash
npm install
npm run dev          # Tell: http://tell.localhost:5291
npm run dev:decide   # Tell Decide: http://decide.localhost:5292
npm test             # both apps: unit and content checks, contrast, browser journeys (Chromium + WebKit), production builds
npm run build        # type-check and build both into dist/
npm run preview      # serve the build: http://tell.localhost:4291, and /decide/ under it
```

The browser journeys need Playwright's Chromium and WebKit (`npx playwright install chromium webkit`).
They fail, rather than skip, if a browser is missing. Use a `*.localhost` origin of its own in a
browser you also use for other local apps: storage is per origin.

Tell's content review (spoils every round; for whoever checks the facts):

```bash
REVIEW_FILE=/tmp/review.txt npx vitest run tests/review.test.ts
```

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`: both test suites, then the build, then
GitHub Pages (switched on by the repository variable `DEPLOY_PAGES=true`). Both apps are published
together, but Tell's files don't change unless Tell does, so its installed copies see no update. A pull
request runs the same checks and publishes nothing (`check.yml`). Both builds use relative paths and
hash routing. Each installed app asks before updating.

Tell Decide sits under Tell's address, where Tell's offline worker also answers. How the two are kept
apart is in [decide/AGENTS.md](decide/AGENTS.md).

## How Tell is built

| Concern | Choice |
| --- | --- |
| UI | React 19, TypeScript, Vite, hand-written CSS (`src/styles/global.css`) |
| PWA | `vite-plugin-pwa`, prompts before updating, CSP `connect-src 'self'` |
| Content | Typed rounds and ideas in `src/content/`, checked by `content.test.ts` |
| Type | Commissioner and Brygada 1918, bundled (both SIL Open Font License) |
| Data | One validated JSON document in localStorage; backup, restore, plain text |
| Logic | Pure domain in `src/domain/` with an explicit clock |
| Tests | Vitest, plus Playwright driven as a library at phone sizes |

```
src/
  content/       the rounds (pack-N.ts), the ideas they share (ideas.ts), their order (index.ts)
  domain/        types, engine (what's next, what returns, the Book), validate (the one door),
                 archive (earlier records as text)
  round.tsx      a round: steps, reveals, sources
  steps.tsx      the five step controls
  returning.tsx  an idea coming back
  discs.tsx      the overlapping discs
  store/         persistence and data safety
  pages/         Play, Book (ideas, an idea), Rounds (all, and a finished one), About
  styles/        design tokens and components
tests/           journeys, production build, contrast, wording rules, review dump, real records
                 from Tell 2.0, 3.0, 3.1, 4.1 and 5.0
```

## How Tell Decide is built

React and TypeScript with no other runtime code, hand-written CSS, and Besley and Instrument Sans,
bundled (both SIL Open Font License). Everything is in `decide/`:

```
decide/
  src/
    model.ts     a matter, the changes that can be made to it, and how it reads as a sentence
    match.ts     finding a matter again from other words
    validate.ts  the one door for anything loaded, restored or saved
    store.ts     one document in localStorage, kept in step between tabs
    App, Home, Matter, EverythingElse, ui (.tsx) and route.ts   the screens
    sw.js, bridge.js, update.ts   working offline, and beside Tell
  tests/         journeys, both apps on one device, contrast
```

Icons are generated from `public/icon.svg` with `npm run icons`, and from `decide/public/icon.svg` with
`npm run icons -- decide/public`.
