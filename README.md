# Tell

**A game where ideas return in disguise.**

Short rounds, a minute or two each: a rat bounty in 1902 Hanoi, a ship rebuilt plank by plank, a
piece of music you can perform on the spot, a fish that stopped turning up. Each one asks something,
then shows what happened, what's true, or how people have argued about it. Some questions have
right answers; some don't.

Now and then a round turns out to share an idea with one played before. Tell asks which, or why it
went differently this time, and then sets the two side by side. **My Book** fills itself with the
ideas met twice, and every later round adds to them. Every fact names its sources and says how sure
it is.

No accounts, analytics or AI. No scores or streaks. Everything stays on your device.

Why it exists: [CHARTER.md](CHARTER.md). Rules for changing it: [AGENTS.md](AGENTS.md). How
rounds are researched and checked: [CONTENT.md](CONTENT.md). The dated why:
[DECISIONS.md](DECISIONS.md). Not yet built: [FUTURE.md](FUTURE.md).

## Run it

```bash
npm install
npm run dev        # http://tell.localhost:5291
npm test           # unit and content checks, contrast, browser journeys (Chromium + WebKit), production build
npm run build      # type-check and build the PWA into dist/
npm run preview    # serve the build on http://tell.localhost:4291
```

The browser journeys need Playwright's Chromium and WebKit (`npx playwright install chromium webkit`).
They fail, rather than skip, if a browser is missing. Use a `*.localhost` origin of its own in a
browser you also use for other local apps: storage is per origin.

The content review (spoils every round; for whoever checks the facts):

```bash
REVIEW_FILE=/tmp/review.txt npx vitest run tests/review.test.ts
```

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`: the full test suite, then the build, then
GitHub Pages (switched on by the repository variable `DEPLOY_PAGES=true`):
https://ethan-ghoreishi.github.io/tell/. The build uses relative paths and hash routing, so it
runs from any static host or sub-path. An installed copy asks before updating.

## How it's built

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

Icons are generated from `public/icon.svg` with `npm run icons`.
