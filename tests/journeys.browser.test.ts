import { readFileSync } from 'node:fs';
import type { Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CONTENT } from '../src/content';
import { begin, bookIdeas, emptyState, nextUp, reword } from '../src/domain/engine';
import type { TellState } from '../src/domain/types';
import { playAll } from './answers';
import { PHONE, SMALL_PHONE, openApp, overflowsSideways, pageScrolls, smallTargets, startApp, type Engine, type Session } from './browser';
import { answerStep, button, dock, heading, next, playRound, roundOnScreen, shown, wrongFor } from './play';
import { DESCRIBES_YOU, PRESSURE } from './wording';

// The real app in real engines at phone size, driven by role and name, with
// whatever is in the collection: no test names a round.

let app: Awaited<ReturnType<typeof startApp>>;
beforeAll(async () => {
  app = await startApp();
});
afterAll(async () => {
  await app?.close();
});

const now = new Date(Date.UTC(2026, 11, 17, 9, 0, 0));
const stored = async (page: Page): Promise<TellState> => JSON.parse((await page.evaluate(() => localStorage.getItem('tell')))!);
/** Screens other than Play have one way back, at the top. */
const back = (page: Page) => page.getByRole('banner').getByRole('link');
const fixture = (v: string) => readFileSync(new URL(`./fixtures/tell-${v}.json`, import.meta.url), 'utf8');
const ids = CONTENT.rounds.map((r) => r.id);
const open = (engine: Engine, opts: { scheme?: 'light' | 'dark'; viewport?: typeof PHONE } = {}) => openApp(engine, app.url, { time: now, colorScheme: opts.scheme, viewport: opts.viewport });
const load = async (page: Page, state: unknown, route = '') => {
  await page.evaluate((s) => localStorage.setItem('tell', s), typeof state === 'string' ? state : JSON.stringify(state));
  await page.goto(`${app.url}#/${route}`);
  await page.reload();
};

/** Every screen: nothing sideways, only <main> scrolls, 44px targets, and no word about the player or keeping score. */
async function sound(s: Session, name?: string) {
  expect(await overflowsSideways(s.page), name).toBe(false);
  expect(await pageScrolls(s.page), name).toBe(false);
  expect(await smallTargets(s.page), name).toEqual([]);
  const text = await s.page.locator('main').innerText();
  expect(text, name).not.toMatch(DESCRIBES_YOU);
  expect(text, name).not.toMatch(PRESSURE);
  if (name) await s.shot(name);
}
const atTop = (page: Page) => page.evaluate(() => document.querySelector('main')!.scrollTop);
const focused = (page: Page) => page.evaluate(() => document.activeElement?.textContent ?? '');

const CONFIGS: [Engine, 'light' | 'dark', typeof PHONE][] = [
  ['chromium', 'light', PHONE],
  ['webkit', 'dark', PHONE],
  ['chromium', 'dark', SMALL_PHONE],
  ['webkit', 'light', SMALL_PHONE],
];

describe.each(CONFIGS)('Tell in %s (%s, %o)', (engine, scheme, viewport) => {
  const t = `${viewport === SMALL_PHONE ? 'small' : 'phone'}`;

  it('opens into a round, brings an idea back, and fills the Book by itself', async () => {
    const s = await open(engine, { scheme, viewport });
    const { page } = s;
    try {
      // First launch: straight into the first round, with nothing to read first.
      await heading(page, CONTENT.rounds[0].title).waitFor();
      expect(await page.evaluate(() => localStorage.getItem('tell'))).toBeNull();
      await sound(s, `${t}-first`);

      // Skipping offers another, and loses nothing.
      await button(page, 'Skip').click();
      await heading(page, nextUp({ ...emptyState(), skipped: [ids[0]] }, CONTENT)!.title).waitFor();
      expect((await stored(page)).skipped).toEqual([ids[0]]);
      await load(page, emptyState());

      // A wrong answer stays beside the right one; nothing is recorded until the round ends.
      const first = await roundOnScreen(page);
      await answerStep(page, first.steps[0], wrongFor(first.steps[0]));
      expect(await button(page, 'Skip').count()).toBe(0);
      expect(await page.locator('.step .option').count()).toBe(2);
      for (const tag of ['Your answer', 'The answer']) expect(await page.getByText(tag, { exact: true }).count()).toBe(1);
      expect((await stored(page)).plays).toEqual([]);
      await sound(s, `${t}-wrong`);

      // Closed part-way, it opens where it was left.
      await page.reload();
      await heading(page, first.title).waitFor();
      expect(await page.locator('.step .option').count()).toBe(2);
      if (first.steps.length > 1) await button(page, 'Continue').click();
      for (const [i, step] of first.steps.entries()) {
        if (i === 0) continue;
        await answerStep(page, step);
        if (i < first.steps.length - 1) await button(page, 'Continue').click();
      }
      expect((await stored(page)).plays.map((p) => p.round)).toEqual([first.id]);
      await page.getByText('Sources', { exact: true }).click();
      expect(await page.locator('.source-links a').first().getAttribute('target')).toBe('_blank');
      await sound(s, `${t}-sources`);

      // The Book before any idea has come back.
      await page.getByRole('link', { name: 'My Book' }).click();
      await page.getByText('the Book fills itself', { exact: false }).waitFor();
      await sound(s, `${t}-book-empty`);
      await back(page).click();

      // On until an idea comes back: one tap answers, then the two rounds are set side by side.
      let returned = await next(page);
      expect(returned).toBe(false);
      expect(await atTop(page)).toBe(0);
      expect(await focused(page)).toBe((await roundOnScreen(page)).title);
      let n = 1;
      while (!returned) {
        await playRound(page, { wrong: n % 2 === 0 });
        n++;
        returned = await next(page, { pick: 0, each: (what) => sound(s, `${t}-${what}`) });
        expect(n).toBeLessThan(6);
      }
      const state = await stored(page);
      const [idea] = bookIdeas(state, CONTENT);

      // The idea has its page, with both rounds and what each did to it.
      await page.getByRole('link', { name: 'My Book' }).click();
      await sound(s, `${t}-book`);
      await page.getByRole('link', { name: idea.line }).click();
      await heading(page, idea.line).waitFor();
      expect(await page.getByRole('list', { name: 'Where you met it' }).getByRole('listitem').count()).toBe(2);
      await sound(s, `${t}-idea`);

      // Keeping is one tap; so are own words, and going back to Tell's.
      await button(page, 'Keep').click();
      await button(page, 'Kept').waitFor();
      await button(page, 'In my words').click();
      await page.getByRole('textbox').fill('What I would say');
      await sound(s, `${t}-words`);
      await button(page, 'Save').click();
      await heading(page, 'What I would say').waitFor();
      expect((await stored(page)).kept).toMatchObject([{ idea: idea.id, line: idea.line, words: 'What I would say' }]);

      // From the idea to a round as it was played, and back the way we came.
      await page.locator('.places a').first().click();
      await heading(page, idea.places[0].round.title).waitFor();
      await page.getByRole('link', { name: 'What I would say' }).waitFor();
      await sound(s, `${t}-played`);
      await back(page).click();
      await heading(page, 'What I would say').waitFor();
      await back(page).click();
      await heading(page, 'My Book').waitFor();
      await page.getByRole('link', { name: 'All rounds' }).click();
      await heading(page, 'All rounds').waitFor();
      await sound(s, `${t}-rounds`);
      await back(page).click();
      await page.getByRole('link', { name: 'About Tell and your data' }).click();
      await sound(s, `${t}-about`);
      expect(s.errors).toEqual([]);
    } finally {
      await s.close();
    }
  });

  it('sets a round where an idea didn’t hold beside one where it did', async () => {
    const s = await open(engine, { scheme, viewport });
    const { page } = s;
    try {
      const turned = CONTENT.rounds.find((r) => r.meets.some((m) => m.ask?.answer))!;
      const meeting = turned.meets.find((m) => m.ask?.answer)!;
      const held = CONTENT.rounds.find((r) => r.meets.some((m) => m.idea === meeting.idea && m.fares === 'holds'))!;
      await load(page, begin(playAll([held.id], now), turned));
      await playRound(page);
      await button(page, 'Next').click();
      await page.getByRole('heading', { name: shown(meeting.ask!.prompt) }).waitFor();
      expect(await atTop(page)).toBe(0);
      await sound(s, `${t}-contrast`);
      // Closed here, the question is still waiting, and the Book doesn't give it away.
      await page.reload();
      await page.getByRole('heading', { name: shown(meeting.ask!.prompt) }).waitFor();
      await page.getByRole('link', { name: 'My Book' }).click();
      await page.getByText('the Book fills itself', { exact: false }).waitFor();
      await back(page).click();
      const i = meeting.ask!.options.findIndex((o) => o.id === meeting.ask!.answer);
      await page.locator('.returning .option').nth(i).click();
      await heading(page, CONTENT.ideas.find((x) => x.id === meeting.idea)!.line).waitFor();
      await sound(s, `${t}-contrasted`);
      await button(page, 'Next round').click();
      await page.locator('#round-title').waitFor();
      expect(s.errors).toEqual([]);
    } finally {
      await s.close();
    }
  });

  it('plays one of every kind of step, wrong answers included', async () => {
    const s = await open(engine, { scheme, viewport });
    const { page } = s;
    try {
      for (const kind of ['estimate', 'order', 'quickfire', 'listen'] as const) {
        const r = CONTENT.rounds.find((x) => x.steps.some((st) => st.kind === kind))!;
        await load(page, begin(emptyState(), r));
        await playRound(page, { wrong: true, each: (what) => sound(s, `${t}-${kind}-${what.slice(r.id.length + 1)}`) });
        expect((await stored(page)).plays.map((p) => p.round)).toEqual([r.id]);
      }
      const figure = CONTENT.rounds.find((r) => r.steps.some((st) => st.kind === 'estimate' && st.figure))!;
      await load(page, begin(emptyState(), figure));
      await playRound(page, { each: (what) => sound(s, `${t}-figure-${what.slice(figure.id.length + 1)}`) });
      expect(s.errors).toEqual([]);
    } finally {
      await s.close();
    }
  });
});

describe.each(['chromium', 'webkit'] as const)('the rest, in %s', (engine) => {
  it('plays the whole collection through, then says so and offers it again', async () => {
    const s = await open(engine, { viewport: SMALL_PHONE });
    const { page } = s;
    try {
      let returns = 0;
      for (let n = 0; n < ids.length; n++) {
        await playRound(page, { wrong: n % 3 === 0, each: () => sound(s) });
        const title = await page.locator('#round-title').innerText();
        await button(page, 'Next').click();
        await page.waitForFunction((was) => document.querySelector('#round-title')?.textContent !== was, title);
        if (!(await page.locator('.returning').count())) continue;
        returns++;
        await sound(s);
        const options = page.locator('.returning .option');
        if (await options.count()) await options.nth(n % (await options.count())).click();
        await page.locator('.returning h1.idea-line').waitFor();
        await sound(s);
        await button(page, 'Next round').click();
        await page.locator('.returning').waitFor({ state: 'detached' });
      }
      expect(returns).toBeGreaterThan(ids.length / 2);
      await heading(page, 'You’ve played every round').waitFor();
      await sound(s, 'all-played');
      const state = await stored(page);
      expect(state.plays.map((p) => p.round).sort()).toEqual([...ids].sort());
      expect(state.open).toEqual([]);

      // Again: the one played longest ago, from the top; Skip is the way out of it.
      await button(page, /again/).click();
      expect((await roundOnScreen(page)).id).toBe(state.plays[0].round);
      await button(page, 'Skip').click();
      await heading(page, 'You’ve played every round').waitFor();

      // The full Book: every idea, found by search, and downloaded as text.
      await page.getByRole('link', { name: 'My Book' }).click();
      await heading(page, 'My Book').waitFor();
      expect(await page.locator('.ideas li').count()).toBe(CONTENT.ideas.length);
      await sound(s, 'book-full');
      await page.getByRole('searchbox').fill(CONTENT.rounds[0].title.toUpperCase());
      expect(await page.locator('.round-row').count()).toBe(1);
      await page.getByRole('searchbox').fill('zzz');
      await page.getByText('Nothing in the Book matches “zzz”.').waitFor();
      await page.getByRole('searchbox').fill('');
      const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Download my Book as text').click()]);
      const text = readFileSync((await download.path())!, 'utf8');
      for (const i of CONTENT.ideas) expect(text).toContain(i.line);
      for (const i of CONTENT.ideas) {
        await page.goto(`${app.url}#/idea/${i.id}`);
        await heading(page, i.line).waitFor();
        await sound(s);
      }
      for (const r of CONTENT.rounds) {
        await page.goto(`${app.url}#/round/${r.id}`);
        await heading(page, r.title).waitFor();
        await sound(s);
      }
      expect(s.errors).toEqual([]);
    } finally {
      await s.close();
    }
  });

  it('lets a round be picked from the list, a place be held in another, and a finished round be replayed', async () => {
    const s = await open(engine);
    const { page } = s;
    try {
      const [first] = CONTENT.rounds;
      await answerStep(page, first.steps[0]);
      const other = CONTENT.rounds.at(-1)!;
      await page.getByRole('link', { name: 'My Book' }).click();
      await page.getByRole('link', { name: 'All rounds' }).click();
      await page.locator('.round-row', { hasText: other.title }).click();
      expect((await roundOnScreen(page)).id).toBe(other.id);
      await playRound(page);
      await next(page);
      // The first one is where it was left.
      expect((await roundOnScreen(page)).id).toBe(first.id);
      expect(await page.locator('.step').first().locator('.reveal').count()).toBe(1);
      // A finished round opens from the Book as it was played, and plays again from the top.
      await page.goto(`${app.url}#/round/${other.id}`);
      await button(page, 'Play it again').click();
      await button(page, 'Skip').waitFor();
      expect((await roundOnScreen(page)).id).toBe(other.id);
      expect(await page.locator('.reveal').count()).toBe(0);
      await playRound(page, { wrong: true });
      expect((await stored(page)).plays.map((p) => p.round)).toEqual([other.id, other.id]);
      // A page for a round not played yet gives nothing away.
      await page.goto(`${app.url}#/round/${CONTENT.rounds[3].id}`);
      await page.getByText(CONTENT.rounds[3].hook).waitFor();
      expect(await page.locator('.reveal').count()).toBe(0);
      expect(s.errors).toEqual([]);
    } finally {
      await s.close();
    }
  });

  it('never writes over unreadable data, and starts fresh only when asked', async () => {
    const s = await open(engine);
    const { page } = s;
    try {
      await load(page, '{ broken');
      await heading(page, 'Tell couldn’t open your saved data').waitFor();
      await sound(s, 'recovery');
      expect(await page.evaluate(() => localStorage.getItem('tell'))).toBe('{ broken');
      const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Download the saved data as it is').click()]);
      expect(readFileSync((await download.path())!, 'utf8')).toBe('{ broken');
      page.once('dialog', (d) => void d.dismiss());
      await button(page, 'Start fresh').click();
      expect(await page.evaluate(() => localStorage.getItem('tell'))).toBe('{ broken');
      page.once('dialog', (d) => void d.accept());
      await button(page, 'Start fresh').click();
      await heading(page, CONTENT.rounds[0].title).waitFor();

      const newer = JSON.stringify({ ...emptyState(), schema: 99 });
      await load(page, newer);
      await page.getByText('Update Tell to open it', { exact: false }).waitFor();
      expect(await button(page, 'Start fresh').count()).toBe(0);
      expect(await page.evaluate(() => localStorage.getItem('tell'))).toBe(newer);
    } finally {
      await s.close();
    }
  });

  it.each(['5.0', '4.1'])('keeps a real Tell %s record whole, says so, and offers it as data and plain text', async (v) => {
    const s = await open(engine);
    const { page } = s;
    try {
      const doc = JSON.parse(fixture(v));
      await load(page, fixture(v));
      await heading(page, CONTENT.rounds[0].title).waitFor();
      await page.getByText('This is a new Tell.', { exact: false }).waitFor();
      await sound(s, `upgraded-${v}`);
      await page.locator('.notice').getByRole('link', { name: 'About' }).click();
      const record = page.locator('.record').last();
      const save = async (name: string) => {
        const [d] = await Promise.all([page.waitForEvent('download'), record.getByRole('button', { name }).click()]);
        return readFileSync((await d.path())!, 'utf8');
      };
      expect(JSON.parse(await save('Download it as data'))).toEqual(doc);
      expect((await save('Download it as plain text')).length).toBeGreaterThan(200);
      await sound(s, `archive-${v}`);
      expect((await stored(page)).archive.at(-1)!.doc).toEqual(doc);
      expect(s.errors).toEqual([]);
    } finally {
      await s.close();
    }
  });

  it('restores a backup only once the player confirms, and refuses one that isn’t Tell’s', async () => {
    const s = await open(engine);
    const { page } = s;
    try {
      const backup = reword(playAll(ids.slice(0, 3), now), CONTENT.ideas[0], 'Mine', now);
      const file = (text: string) => ({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(text) });
      await answerStep(page, CONTENT.rounds[0].steps[0]);
      const before = await stored(page);
      await page.goto(`${app.url}#/about`);
      const input = page.getByLabel('Backup file');
      await input.setInputFiles(file('{"hello":1}'));
      await page.locator('.notice').waitFor();
      // The question comes once the file has been read, so each answer waits for its own.
      const restore = (answer: 'dismiss' | 'accept') =>
        Promise.all([
          page.waitForEvent('dialog').then((d) => {
            expect(d.message()).toContain('3 plays');
            return d[answer]();
          }),
          input.setInputFiles(file(JSON.stringify(backup))),
        ]);
      await restore('dismiss');
      expect(await stored(page)).toEqual(before);
      await restore('accept');
      await page.getByText('Restored.').waitFor();
      expect(await stored(page)).toEqual(backup);
      await page.goto(`${app.url}#/idea/${CONTENT.ideas[0].id}`);
      await heading(page, 'Mine').waitFor();
    } finally {
      await s.close();
    }
  });

  it('shows when it can’t save, and carries on', async () => {
    const s = await open(engine);
    const { page } = s;
    try {
      await page.evaluate(() => {
        Storage.prototype.setItem = () => {
          throw new Error('full');
        };
      });
      await answerStep(page, CONTENT.rounds[0].steps[0]);
      await page.getByRole('alert').waitFor();
      expect(await dock(page).count()).toBe(1);
    } finally {
      await s.close();
    }
  });
});
