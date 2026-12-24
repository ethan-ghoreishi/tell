import { readFileSync } from 'node:fs';
import type { Browser, BrowserContextOptions, Locator, Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import { DESCRIBES_YOU, PRESSURE } from '../../tests/wording';
import type { Doc, Matter } from '../src/model';
import { ENGINES, PHONE, serve, SMALL_PHONE, type Engine } from './site';

// The app as it ships, driven by what is on the screen: what each kind of evening needs from it,
// and what every screen has to keep true.

let site: Awaited<ReturnType<typeof serve>>;
const browsers = {} as Record<Engine, Browser>;
beforeAll(async () => {
  site = await serve(inject('site'));
  await Promise.all((['chromium', 'webkit'] as const).map(async (engine) => (browsers[engine] = await ENGINES[engine].launch())));
});
afterAll(async () => {
  await Promise.all(Object.values(browsers).map((browser) => browser.close()));
  await site.stop();
});

const EVENING = new Date('2026-12-24T21:40:00Z');
const AT = '2026-11-12T22:40:00.000Z';
const HEADPHONES: Matter = { id: 'headphones', name: 'Replace my headphones', goes: [{ is: 'stands', at: AT, call: 'keep them', unless: 'the ear pads stop being made' }] };
const FLAT: Matter = { id: 'flat', name: 'Give notice on the flat', goes: [{ is: 'stands', at: AT, call: 'give notice' }] };
const ROOF: Matter = { id: 'roof', name: 'Who does the roof', goes: [{ is: 'waiting', at: AT, call: 'go with Hart', unless: 'Dave quotes under £4,000' }] };
const record = (...matters: Doc['matters']): Doc => ({ app: 'tell-decide', version: 1, matters });

/** Tell, open in a phone's browser with this already in it. `errors` includes anything its content policy refused. */
async function open(engine: Engine, saved?: Doc | string, options: BrowserContextOptions & { route?: string } = {}) {
  const context = await browsers[engine].newContext({ viewport: PHONE, hasTouch: true, acceptDownloads: true, locale: 'en-GB', timezoneId: 'Europe/London', ...options });
  if (engine === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors: string[] = [];
  const tab = async () => {
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.clock.install({ time: EVENING });
    await page.goto(`${site.url}decide/#/${options.route ?? ''}`);
    return page;
  };
  if (saved) {
    const page = await tab();
    await page.evaluate((text) => localStorage.setItem('tell-decide', text), typeof saved === 'string' ? saved : JSON.stringify(saved));
    await page.close();
  }
  const page = await tab();
  return { page, tab, errors, close: () => context.close() };
}

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const box = (page: Page) => page.locator('#box');
const saved = async (page: Page): Promise<Doc> => JSON.parse((await page.evaluate(() => localStorage.getItem('tell-decide'))) ?? '{"matters":[]}');
const text = (at: Locator) => at.innerText().then((t) => t.replace(/\s+/g, ' ').trim());
const rows = (page: Page) => page.locator('.row').allInnerTexts().then((all) => all.map((t) => t.replace(/\s+/g, ' ')));
const begin = async (page: Page, matter: string) => {
  await box(page).fill(matter);
  await button(page, 'Next').click();
};
const say = (page: Page) => page.getByLabel('If I had to say now');
const unless = (page: Page) => page.getByLabel('unless');
/** What it came to, alone on the screen. */
const outcome = (page: Page) => text(page.locator('.outcome h1'));
/** What someone comparing things may well paste: nothing in it to break a line at. */
const LINK = 'https://www.example.co.uk/dp/B0CHX9NXYZ/ref=sr_1_3?keywords=noise+cancelling+headphones&qid=1766600000&sr=8-3';

/** Through every screen there is, telling `each` about them. */
async function walk(page: Page, each: (screen: string) => Promise<void>) {
  await each('first run');
  await begin(page, 'Replace my headphones');
  await each('a new matter');
  await say(page).fill('keep them');
  await each('an answer');
  await unless(page).fill('the ear pads stop being made');
  await each('an answer and what would change it');
  await button(page, 'Go with that.').click();
  await each('it stands');
  await button(page, 'Done').click();
  await each('nothing in view');
  await box(page).fill('new headphones\nreplace my headphones');
  await button(page, 'Next').click();
  await each('lines that may be answered already');
  await button(page, 'Back').click();
  await button(page, 'Clear').click();
  await box(page).fill('new earphones');
  await each('it comes back');
  await page.locator('.row').click();
  await each('an answer that stands');
  await button(page, 'I’d say something else now').click();
  await each('saying something else');
  await say(page).fill('buy the newer pair');
  await unless(page).fill('they cost over £250');
  await button(page, 'I need to know that first…').click();
  await page.getByText('In a week').click();
  await button(page, 'Ask someone').press('Enter');
  await each('one thing to find out');
  await button(page, 'Done').click();
  await box(page).fill('headphones');
  await page.locator('.row').click();
  await each('waiting on one thing');
  await button(page, 'Back').click();
  await button(page, 'Clear').click();
  await begin(page, 'give notice on the flat by the 31st');
  await button(page, 'I can’t say…').click();
  await each('can’t say');
  await button(page, 'Ask someone what it depends on').press('Enter');
  await page.getByLabel('To decide, I’d need to know').fill('whether the tenants would buy it');
  await each('would it settle this');
  await button(page, 'No').click();
  await each('which could you live with');
  await button(page, 'Back').click();
  await page.locator('.row').click();
  await button(page, 'I can’t say…').click();
  await page.getByLabel('To decide, I’d need to know').fill('whether the tenants would buy it');
  await button(page, 'Yes…').click();
  await each('one thing to know');
  await button(page, 'Done').click();
  await page.locator('.row').click();
  await each('back to what was needed');
  await button(page, 'Leave it for now').click();
  await each('left for now');
  await button(page, 'Done').click();
  await box(page).fill(`sell the van\nboiler cover\nBosch or Dualit?\nthe headphones\nReplace my headphones\n${LINK}`);
  await each('several lines');
  await button(page, 'Next').click();
  await page.getByLabel('boiler cover').press('Space');
  await page.getByLabel(LINK).press('Space');
  await each('which can’t wait');
  await button(page, 'Leave the rest for now').click();
  await each('leave the rest');
  await button(page, 'Done').click();
  await each('home');
  await box(page).fill('sonys');
  await each('no words in common');
  await box(page).fill('van');
  await each('something that was left');
  await button(page, 'Clear').click();
  await page.getByRole('link', { name: 'Everything else' }).click();
  await each('everything else');
  await page.getByRole('link', { name: 'sell the van' }).click();
  await button(page, 'Rename').click();
  await each('something left, being renamed');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error('The quota has been exceeded.');
    };
  });
  await page.getByLabel('What it’s called').fill('sell the old van');
  await page.getByText('That couldn’t be saved').waitFor();
  await each('something that couldn’t be saved');
  await page.reload();
  await page.evaluate(() => localStorage.setItem('tell-decide', '{"app":"tell-decide","version":1,"matters":[{"id":"x"}]}'));
  await page.reload();
  await page.getByText('Tell can’t open').waitFor();
  await each('unreadable');
}

const overflows = (page: Page) =>
  page.evaluate(() => {
    const main = document.querySelector('main')!;
    return [
      document.documentElement.scrollWidth > innerWidth && 'sideways',
      main.scrollWidth > main.clientWidth && 'main, sideways',
      document.documentElement.scrollHeight > innerHeight && 'the page itself',
      [...document.querySelectorAll('textarea')].some((field) => getComputedStyle(field).overflowY === 'hidden' && field.scrollHeight > field.clientHeight + 1) && 'words cut off',
    ].filter(Boolean);
  });
const smallTargets = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button, a, textarea, label.choice, label.tick')]
      .map((el) => ({ name: el.textContent || el.ariaLabel || el.id, ...el.getBoundingClientRect().toJSON() }))
      .filter(({ width, height }) => width < 44 || height < 44)
      .map(({ name, width, height }) => `${name} ${Math.round(width)}×${Math.round(height)}`),
  );

describe.each<[Engine, typeof PHONE, 'light' | 'dark']>([
  ['chromium', PHONE, 'dark'],
  ['chromium', SMALL_PHONE, 'light'],
  ['webkit', PHONE, 'light'],
  ['webkit', SMALL_PHONE, 'dark'],
])('on a phone (%s, %o, %s)', (engine, viewport, colorScheme) => {
  it.concurrent('every screen fits, can be pressed, is headed, and says nothing about its owner', async () => {
    const { page, errors, close } = await open(engine, undefined, { viewport, colorScheme });
    await walk(page, async (screen) => {
      expect(await overflows(page), screen).toEqual([]);
      expect(await smallTargets(page), screen).toEqual([]);
      expect(await page.locator('h1').count(), screen).toBe(1);
      expect(await page.evaluate(() => document.activeElement !== document.body), `${screen}: a keyboard or screen reader has somewhere to be`).toBe(true);
      const words = await page.locator('main').innerText();
      expect(words, screen).not.toMatch(DESCRIBES_YOU);
      expect(words, screen).not.toMatch(PRESSURE);
    });
    expect(errors).toEqual([]);
    await close();
  });
});

describe.each(['chromium', 'webkit'] as const)('Tell 8 (%s)', (engine) => {
  it.concurrent.each([17, 32, 53])('still fits with the phone’s text at %ipx', async (size) => {
    const { page, errors, close } = await open(engine, undefined, { viewport: SMALL_PHONE });
    const enlarge = () => page.evaluate((px) => (document.documentElement.style.fontSize = `${px}px`), size);
    await enlarge();
    await walk(page, async (screen) => {
      await enlarge();
      expect(await overflows(page), screen).toEqual([]);
    });
    expect(errors).toEqual([]);
    await close();
  });

  it.concurrent('offers what was said before, in other words, and never as the answer to what was typed', async () => {
    const { page, close } = await open(engine, record(HEADPHONES, FLAT));
    await page.getByText('Nothing here for now.').waitFor();
    await box(page).fill('new earphones');
    await page.getByText('Is it one of these?').waitFor();
    expect(await rows(page)).toEqual(['Replace my headphones Keep them, unless the ear pads stop being made. You said this on 12 November', 'Give notice on the flat']);
    expect(await page.locator('mark').allInnerTexts()).toEqual(['headphones']);
    // Said to someone who can't see it appear.
    expect(await page.getByRole('status').allTextContents()).toEqual(['Found: Replace my headphones']);
    await page.getByRole('link', { name: 'Replace my headphones' }).click();
    expect(await text(page.locator('.answered'))).toBe('Keep them, unless the ear pads stop being made. Is that the case now? Not that I know of. Yes I’d say something else now You said this on 12 November.');
    await button(page, 'Not that I know of.').click();
    expect(await outcome(page)).toBe('Keep them, unless the ear pads stop being made.');
    await page.getByText('It stands.').waitFor();
    await button(page, 'Done').click();
    expect(await box(page).inputValue()).toBe('');
    expect((await saved(page)).matters).toEqual([{ ...HEADPHONES, goes: [{ ...HEADPHONES.goes[0], held: expect.stringMatching(/^2026-12-24T/) }] }, FLAT]);

    // One word in common isn't the same matter, and words that miss leave everything in reach.
    await box(page).fill('Buy a flat?');
    expect((await rows(page))[0]).toMatch(/^Give notice on the flat Give notice\. /);
    await button(page, 'It’s something new').click();
    await say(page).waitFor();
    await button(page, 'Back').click();
    await box(page).fill('sonys');
    await page.getByText('Nothing found by those words. Is it one of these?').waitFor();
    expect(await rows(page)).toEqual(['Buy a flat?', 'Replace my headphones', 'Give notice on the flat']);
    expect((await saved(page)).matters.map(({ name, goes }) => [name, goes.length])).toEqual([['Buy a flat?', 1], ['Replace my headphones', 1], ['Give notice on the flat', 1]]);
    await close();
  });

  it.concurrent('settles a small thing in three taps, claiming no more certainty than that', async () => {
    const { page, close } = await open(engine);
    await begin(page, 'Bosch or Dualit?');
    await button(page, 'Bosch').click();
    await button(page, 'Go with that.').click();
    expect(await outcome(page)).toBe('Bosch.');
    await button(page, 'Undo').click();
    await say(page).fill('the cheaper one, unless they’re the same');
    await button(page, 'Go with that.').click();
    expect(await outcome(page)).toBe('The cheaper one, unless they’re the same.');
    await button(page, 'Done').click();
    expect((await saved(page)).matters[0].goes).toEqual([{ is: 'stands', at: expect.any(String), call: 'the cheaper one', unless: 'they’re the same' }]);
    await close();
  });

  it.concurrent('asks nothing of an answer with no unless, and only a different answer reopens it', async () => {
    const { page, close } = await open(engine, record(FLAT));
    await box(page).fill('the flat');
    await page.locator('.row').click();
    expect(await text(page.locator('.answered'))).toBe('Give notice. That still holds. I’d say something else now You said this on 12 November.');
    // Looking again, and going away with nothing said, leaves it answered.
    await button(page, 'I’d say something else now').click();
    await say(page).waitFor();
    expect(await text(page.locator('.before li'))).toBe('Give notice. You said this on 12 November. That still holds.');
    await button(page, 'Back').click();
    expect(await saved(page)).toEqual(record(FLAT));
    await button(page, 'Clear').click();
    await page.getByText('Nothing here for now.').waitFor();
    // Nor does a word typed and taken out again.
    await box(page).fill('the flat');
    await page.locator('.row').click();
    await button(page, 'I’d say something else now').click();
    await page.keyboard.type('k');
    await page.keyboard.press('Backspace');
    await say(page).waitFor();
    expect(await saved(page)).toEqual(record(FLAT));
    await button(page, 'Back').click();
    await button(page, 'Clear').click();
    // The first word begins the next answer, with the last one kept beneath.
    await box(page).fill('the flat');
    await page.locator('.row').click();
    await button(page, 'I’d say something else now').click();
    await page.keyboard.type('stay');
    await page.reload();
    expect(await say(page).inputValue()).toBe('stay');
    await button(page, 'That still holds.').click();
    expect(await outcome(page)).toBe('Give notice.');
    await button(page, 'Undo').click();
    await button(page, 'Go with that.').click();
    expect((await saved(page)).matters[0].goes).toEqual([FLAT.goes[0], { is: 'stands', at: expect.any(String), call: 'stay' }]);
    await close();
  });

  it.concurrent('keeps an answer waiting on the one thing it depends on, then settles it in one press', async () => {
    const { page, close } = await open(engine);
    await begin(page, 'Roof quote');
    await page.keyboard.type('Accept it');
    await page.keyboard.press('Enter');
    await page.keyboard.type('the survey finds damp');
    await page.keyboard.press('Enter');
    // Return moves on to the choices, and presses none of them.
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.textContent)).toBe('Go with that.');
    await button(page, 'I need to know that first…').click();
    expect(await outcome(page)).toBe('First find out whether the survey finds damp…');
    await page.getByText('If not: Accept it.').waitFor();
    await button(page, 'Done').click();
    expect(await rows(page)).toEqual(['Roof quote First find out whether the survey finds damp…']);

    // Looking at the words, or saying Yes by mistake, changes nothing until something else is said.
    const before = await saved(page);
    await page.locator('.row').click();
    await button(page, 'Change the words').click();
    await say(page).waitFor();
    await button(page, 'Back').click();
    await page.locator('.row').click();
    await button(page, 'Yes').click();
    expect(await say(page).inputValue()).toBe('');
    expect(await text(page.locator('.before li'))).toBe('First find out whether the survey finds damp… If not: Accept it. You said this today. Go back to that');
    await button(page, 'Go back to that').click();
    expect(await saved(page)).toEqual(before);
    // Nor does taking back what was begun, and neither makes it an answer.
    await button(page, 'Yes').click();
    await page.keyboard.type('hm');
    await button(page, 'Go back to that').click();
    expect(await text(page.locator('.outcome'))).toMatch(/^Roof quote First find out whether the survey finds damp… If not: Accept it\. See it again /);
    expect(await saved(page)).toEqual(before);
    await button(page, 'Done').click();
    await page.locator('.row').click();

    await button(page, 'Don’t know yet…').click();
    await page.getByText('In a week').click();
    await button(page, 'Undo').click();
    await button(page, 'No.').click();
    expect(await outcome(page)).toBe('Accept it.');
    await button(page, 'Undo').click();
    await button(page, 'Go with it anyway.').click();
    expect(await outcome(page)).toBe('Accept it, unless the survey finds damp.');
    await button(page, 'Undo').click();
    expect(await saved(page)).toEqual(before);
    await button(page, 'Yes').click();
    await say(page).fill('get a second quote');
    await button(page, 'Go with that.').click();
    expect(await outcome(page)).toBe('Get a second quote.');
    expect((await saved(page)).matters[0].goes).toMatchObject([{ is: 'waiting', call: 'Accept it', unless: 'the survey finds damp' }, { is: 'stands', call: 'get a second quote' }]);
    await close();
  });

  it.concurrent('comes down to one thing to know, out of view until its day', async () => {
    const { page, close } = await open(engine);
    await begin(page, 'Use Dave for the roof?');
    await button(page, 'I can’t say…').click();
    await page.keyboard.type('whether his insurance has lapsed');
    await page.getByText('Could you find that out, and would it settle this?').waitFor();
    await button(page, 'Yes…').click();
    expect(await outcome(page)).toBe('First find out whether his insurance has lapsed…');
    await page.getByText('In a week').click();
    await page.getByText('Back here from 31 December. Tell can’t remind you').waitFor();
    await button(page, 'Done').click();
    expect(await rows(page)).toEqual([]);
    await page.getByText('Nothing here for now.').waitFor();
    await page.getByRole('link', { name: 'Everything else' }).click();
    expect(await page.locator('h2').allInnerTexts()).toEqual(['Not answered']);
    await page.getByText('Back on 31 December').click();
    // Back goes to whatever it was opened from.
    await button(page, 'Back').click();
    await page.getByRole('heading', { name: 'Everything else' }).waitFor();
    await button(page, 'Back').click();

    await page.clock.setSystemTime(new Date('2026-12-31T08:00:00Z'));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await page.locator('.row').click();
    // Yes answers what it's called, right above it, and not what was to be found out.
    expect(await text(page.locator('.say'))).toMatch(/^If I had to say now: .*Yes No You needed to know whether his insurance has lapsed\. I still don’t know… Change the words Leave it for now$/);
    // What was needed can be put another way, and is asked about again.
    await button(page, 'Change the words').click();
    await page.getByLabel('To decide, I’d need to know').fill('whether his insurance lapsed in May');
    await button(page, 'Yes…').click();
    expect(await outcome(page)).toBe('First find out whether his insurance lapsed in May…');
    await button(page, 'Undo').click();
    await button(page, 'Back').click();
    await page.locator('.row').click();
    await button(page, 'I still don’t know…').click();
    await page.getByLabel('Pick a day').fill('2027-02-03');
    await page.getByText('Back here from 3 February 2027.').waitFor();
    await button(page, 'Undo').click();
    await button(page, 'No').click();
    await button(page, 'Go with that.').click();
    expect(await outcome(page)).toBe('No.');
    expect((await saved(page)).matters).toEqual([{ id: expect.any(String), name: 'Use Dave for the roof?', goes: [{ is: 'stands', at: expect.any(String), call: 'no' }] }]);
    await close();
  });

  it.concurrent('hands it back when nothing would settle it, and never goes round in a circle', async () => {
    const { page, close } = await open(engine);
    await begin(page, 'Sell the flat or keep letting it');
    await button(page, 'I can’t say…').click();
    await page.keyboard.type('what prices will do');
    await button(page, 'No').click();
    await page.getByText('Then finding out more may not settle it. Which could you live with?').waitFor();
    expect(await button(page, 'I can’t say…').count()).toBe(0);
    expect((await saved(page)).matters[0].goes[0]).toEqual({ is: 'open', at: expect.any(String) });
    await button(page, 'Keep letting it').click();
    await button(page, 'Go with that.').click();
    expect(await outcome(page)).toBe('Keep letting it.');
    await button(page, 'Done').click();
    await begin(page, 'something’s off about work');
    await button(page, 'I can’t say…').click();
    await button(page, 'I can’t name anything').click();
    await page.getByText('Which could you live with?').waitFor();
    await button(page, 'Leave it for now').click();
    expect(await outcome(page)).toBe('Left for now');
    await close();
  });

  it.concurrent('leaves something too early to call until a day, with no reason asked, and keeps the words', async () => {
    const { page, close } = await open(engine);
    await begin(page, 'Renew the shop lease?');
    await say(page).fill('go with Hart');
    await button(page, 'Leave it for now').click();
    expect(await outcome(page)).toBe('Left for now');
    await page.getByText('Kept, without an answer. If it comes back to you, type it.').waitFor();
    await page.getByText('In a month').click();
    await page.getByText('Back here from 23 January 2027.').waitFor();
    await button(page, 'Done').click();
    await page.getByRole('link', { name: 'Everything else' }).click();
    expect(await rows(page)).toEqual(['Renew the shop lease? Go with Hart… Back on 23 January 2027']);
    await button(page, 'Back').click();
    await page.clock.setSystemTime(new Date('2027-01-23T08:00:00Z'));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await page.locator('.row').click();
    expect(await say(page).inputValue()).toBe('go with Hart');
    // Left again on its day, it's left.
    await button(page, 'Leave it for now').click();
    await button(page, 'Done').click();
    expect(await rows(page)).toEqual([]);
    await close();
  });

  it.concurrent('shows exactly what someone else would see before it’s copied, to be changed first', async () => {
    const { page, close } = await open(engine, record({ ...ROOF, name: 'Hart for the roof? leaning yes, £5k in savings' }));
    await page.locator('.row').click();
    await button(page, 'Don’t know yet…').click();
    if (engine === 'chromium') await page.evaluate(() => navigator.clipboard.writeText('something else'));
    await button(page, 'Ask someone').click();
    const theirs = page.getByLabel('This is everything they’ll see. Change what you like.');
    expect(await theirs.inputValue()).toMatch(/^Hart for the roof\? leaning yes, £5k in savings\. All I need to know is whether Dave quotes under £4,000\. /);
    // Nothing is copied by looking, and nothing is claimed about what the words give away.
    if (engine === 'chromium') expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('something else');
    await theirs.fill('Is £4,000 fair for a slate roof?');
    await button(page, 'Copy').click();
    if (engine === 'chromium') {
      await page.getByText('Copied.').waitFor();
      expect(await text(page.locator('.ask'))).toBe('Ask someone This is everything they’ll see. Change what you like. Copy Copied.');
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Is £4,000 fair for a slate roof?');
    }
    await close();
  });

  it.concurrent('shows what something came to only once, so an old Undo can’t reach newer words', async () => {
    const { page, tab, close } = await open(engine);
    await begin(page, 'kettle');
    await say(page).fill('the cheaper one!');
    await button(page, 'Go with that.').click();
    expect(await outcome(page)).toBe('The cheaper one.');
    await page.goBack();
    await page.getByRole('link', { name: 'Everything else' }).click();
    await page.getByRole('link', { name: 'kettle' }).click();
    await button(page, 'That still holds.').waitFor();
    expect(await button(page, 'Undo').count()).toBe(0);
    // Nor what another tab has said since: that ends it here, and shows how things stand.
    await button(page, 'That still holds.').click();
    await button(page, 'Undo').waitFor();
    const other = await tab();
    await other.getByRole('link', { name: 'Everything else' }).click();
    await other.getByRole('link', { name: 'kettle' }).click();
    await button(other, 'I’d say something else now').click();
    await say(other).fill('mend the old one');
    await button(page, 'Undo').waitFor({ state: 'detached' });
    expect(await say(page).inputValue()).toBe('mend the old one');
    expect((await saved(page)).matters[0].goes).toMatchObject([{ is: 'stands', call: 'the cheaper one' }, { is: 'open', call: 'mend the old one' }]);
    // Deleted in another tab, there's nothing left to show.
    await button(page, 'Go with that.').click();
    await button(page, 'Undo').waitFor();
    await other.evaluate(() => localStorage.setItem('tell-decide', '{"app":"tell-decide","version":1,"matters":[]}'));
    await box(page).waitFor();
    await close();
  });

  it.concurrent('carries on from what another tab did with the same matter, and saves everything after', async () => {
    const { page, tab, close } = await open(engine, record(HEADPHONES), { route: 'matter/headphones' });
    const other = await tab();
    for (const one of [page, other]) await button(one, 'I’d say something else now').click();
    await button(other, 'Leave it for now').click();
    await page.getByText('You left this today.').waitFor();
    await say(page).fill('buy the newer pair');
    await button(page, 'Go with that.').click();
    expect(await page.getByText('couldn’t be saved').count()).toBe(0);
    expect((await saved(page)).matters[0].goes).toMatchObject([{ is: 'stands', call: 'keep them' }, { is: 'stands', call: 'buy the newer pair' }]);
    await close();
  });

  it.concurrent('takes the next several lines whole after the last, and keeps its place in a long list', async () => {
    const many = Array.from({ length: 40 }, (_, i): Matter => ({ ...FLAT, id: `m${i}`, name: `Matter ${i}` }));
    const { page, close } = await open(engine, record(...many));
    await box(page).fill(many.map(({ name }) => name).join('\n'));
    // The box stops growing, and nothing blank is left to scroll into beneath it.
    expect(await page.locator('main').evaluate((main) => main.scrollHeight - main.clientHeight)).toBe(0);
    await button(page, 'Next').click();
    await button(page, 'Done').click();
    await page.goBack();
    await box(page).click();
    await page.keyboard.type('sell the van');
    await page.keyboard.press('Enter');
    await page.keyboard.type('buy a flat');
    expect(await box(page).inputValue()).toBe('sell the van\nbuy a flat');
    await box(page).fill('sonys');
    const row = page.getByRole('link', { name: 'Matter 30', exact: true });
    await row.scrollIntoViewIfNeeded();
    const was = await row.boundingBox();
    await row.click();
    await button(page, 'Back').click();
    expect(await row.boundingBox()).toEqual(was);
    await close();
  });

  it.concurrent('takes a head full at once, and no guess touches an answer or loses a line', async () => {
    const SELL: Matter = { id: 'sell', name: 'Sell my flat?', goes: [{ is: 'stands', at: AT, call: 'no', unless: 'the tenants leave' }] };
    const { page, close } = await open(engine, record(SELL, HEADPHONES));
    const typed = 'Buy a house?\nBuy a flat?\n\nboiler cover\nnew headphones \nBoiler cover.\nsell my flat';
    await box(page).fill(typed);
    await button(page, 'Next').click();
    expect(await page.locator('main li').allInnerTexts().then((all) => all.map((t) => t.replace(/\s+/g, ' ').trim()))).toEqual([
      'Buy a house?',
      'Buy a flat? You may have answered this: Sell my flat? No, unless the tenants leave. It’s the same thing',
      'Boiler cover',
      'new headphones You may have answered this: Replace my headphones Keep them, unless the ear pads stop being made. It’s the same thing',
      'sell my flat You’ve answered this: No, unless the tenants leave. No, it’s something new',
    ]);
    await page.getByLabel('Buy a house?').check();
    await page.getByLabel('Buy a flat?').check();
    await page.locator('li', { hasText: 'new headphones' }).getByRole('button').click();
    await page.locator('li', { hasText: 'new headphones' }).getByText('You’ve answered this:').waitFor();
    await button(page, 'Leave the rest for now').click();
    expect(await outcome(page)).toBe('The rest are left for now');
    // Undo puts everything back as it was, the ticks as well.
    await button(page, 'Undo').click();
    expect(await saved(page)).toEqual(record(SELL, HEADPHONES));
    expect(await page.getByRole('checkbox').evaluateAll((all) => all.map((one) => (one as HTMLInputElement).checked))).toEqual([true, true, false]);
    await button(page, 'Leave the rest for now').click();
    await page.getByText('In a week').click();
    // They've been dealt with, so closing Tell here doesn't bring them back.
    await page.reload();
    expect(await box(page).inputValue()).toBe('');
    expect(await rows(page)).toEqual(['Buy a flat?', 'Buy a house?']);
    expect((await saved(page)).matters).toEqual([
      { id: expect.any(String), name: 'Boiler cover', goes: [{ is: 'left', at: expect.any(String), until: '2026-12-31' }] },
      { id: expect.any(String), name: 'Buy a flat?', goes: [{ is: 'open', at: expect.any(String) }] },
      { id: expect.any(String), name: 'Buy a house?', goes: [{ is: 'open', at: expect.any(String) }] },
      SELL,
      HEADPHONES,
    ]);
    await close();
  });

  it.concurrent('leaves what’s here already as it is, unless it can’t wait, and says when all of it is answered', async () => {
    const PLAN: Matter = { id: 'plan', name: 'change phone plan', goes: [{ is: 'waiting', at: AT, need: 'when the contract ends', until: '2027-01-15' }] };
    const SPANISH: Matter = { id: 'spanish', name: 'learn Spanish', goes: [{ is: 'left', at: AT }] };
    const { page, close } = await open(engine, record(PLAN, SPANISH, FLAT));
    const sort = async (...ticked: string[]) => {
      await box(page).fill('Change phone plan\nLearn Spanish\ngive notice on the flat');
      await button(page, 'Next').click();
      for (const line of ticked) await page.getByLabel(line).check();
    };
    await sort();
    await button(page, 'Leave them all for now').click();
    await button(page, 'Done').click();
    expect(await saved(page)).toEqual(record(PLAN, SPANISH, FLAT));
    await sort('Change phone plan', 'Learn Spanish');
    await button(page, 'Keep them all in view').click();
    expect(await outcome(page)).toBe('All kept in view');
    await button(page, 'Done').click();
    expect((await rows(page)).toSorted()).toEqual(['change phone plan First find out when the contract ends…', 'learn Spanish']);
    await box(page).fill('give notice on the flat\nGIVE NOTICE on the flat?\n the flat');
    await button(page, 'Next').click();
    await button(page, 'It’s the same thing').click();
    await button(page, 'Done').click();
    expect(await box(page).inputValue()).toBe('');
    expect((await saved(page)).matters).toHaveLength(3);
    // A name that's exactly the same can still be something else.
    await box(page).fill('give notice on the flat\nkettle');
    await button(page, 'Next').click();
    await button(page, 'No, it’s something new').click();
    await page.getByLabel('give notice on the flat').check();
    await button(page, 'Leave the rest for now').click();
    expect((await saved(page)).matters.map(({ name }) => name).toSorted()).toEqual(['Give notice on the flat', 'change phone plan', 'give notice on the flat', 'kettle', 'learn Spanish']);
    await close();
  });

  it.concurrent('shows everything it holds in exactly one place, and opens all of it', async () => {
    const more: Matter[] = [
      { id: 'open', name: 'Open', goes: [{ is: 'open', at: AT }] },
      { id: 'need', name: 'Needs a fact', goes: [{ is: 'waiting', at: AT, need: 'the price' }] },
      { id: 'away', name: 'Away', goes: [{ is: 'waiting', at: AT, need: 'the price', until: '2027-01-15' }] },
      { id: 'due', name: 'Due', goes: [{ is: 'left', at: AT, until: '2026-12-24' }] },
      { id: 'left', name: 'Left', goes: [{ is: 'left', at: AT, call: 'maybe' }] },
      { id: 'again', name: 'Left after an answer', goes: [{ is: 'stands', at: AT, call: 'no' }, { is: 'left', at: AT }] },
    ];
    const { page, close } = await open(engine, record(HEADPHONES, FLAT, ROOF, ...more));
    const names = () => page.locator('.row .name').allInnerTexts();
    const home = await names();
    expect(home.toSorted()).toEqual(['Due', 'Needs a fact', 'Open', 'Who does the roof']);
    await page.getByRole('link', { name: 'Everything else' }).click();
    const [answered, not] = await Promise.all([0, 1].map((n) => page.locator('section:has(> h2)').nth(n).locator('.name').allInnerTexts()));
    expect(answered.toSorted()).toEqual(['Give notice on the flat', 'Replace my headphones']);
    expect(not.toSorted()).toEqual(['Away', 'Left', 'Left after an answer']);
    await page.getByText('Before: No.').waitFor();
    for (const { id, name } of [HEADPHONES, FLAT, ROOF, ...more]) {
      await page.goto(`${site.url}decide/#/matter/${id}`);
      await page.getByRole('heading', { level: 1, name, exact: true }).waitFor();
    }
    await close();
  });

  it.concurrent('keeps a new name as it’s typed, and what’s under it in place', async () => {
    const { page, close } = await open(engine, record({ ...ROOF, goes: [{ is: 'open', at: AT }] }));
    await page.locator('.row').click();
    const yes = button(page, 'I can’t say…');
    const was = await yes.boundingBox();
    await button(page, 'Rename').click();
    expect(await yes.boundingBox()).toEqual(was);
    const field = page.getByLabel('What it’s called');
    await field.fill('');
    expect((await saved(page)).matters[0].name).toBe('Who does the roof');
    // Long enough to wrap: all of it can be seen, whatever the width.
    for (const width of [360, 375, 390, 412]) {
      await page.setViewportSize({ width, height: 844 });
      for (const name of ['Should I accept the job in Leeds or wait for Hart to come back to me', 'Whether to renew the lease on the shop or give it up at the end of March']) {
        await field.fill(name);
        expect(await field.evaluate((f) => f.scrollHeight - f.clientHeight), `${name}, at ${width}px`).toBeLessThanOrEqual(1);
      }
    }
    await field.fill('Hart or Dave?');
    await page.goBack();
    expect(await rows(page)).toEqual(['Hart or Dave?']);
    await close();
  });

  it.concurrent('says, in a tab of Safari, that what it keeps there won’t last', async () => {
    const { page, close } = await open(engine);
    const standalone = (value?: boolean) => page.addInitScript((v) => Object.defineProperty(navigator, 'standalone', { value: v, configurable: true }), value);
    const warning = page.getByText('this can be cleared after a week without a visit');
    await standalone(false);
    await page.reload();
    await warning.waitFor();
    await page.goto(`${site.url}decide/#/else`);
    await page.getByText('Save a copy, add Tell to your Home Screen or Dock, then restore the copy there.').waitFor();
    const quiet = async () => {
      await page.reload();
      await button(page, 'Save a copy').waitFor();
      expect(await warning.count()).toBe(0);
    };
    for (const elsewhere of [true, undefined]) {
      await standalone(elsewhere);
      await quiet();
    }
    // An app in the Dock may only say so the standard way.
    await standalone(false);
    await page.addInitScript(() => (window.matchMedia = () => ({ matches: true }) as MediaQueryList));
    await quiet();
    await close();
  });

  it.concurrent('loses nothing when it’s closed part-way, or when another tab is typed in', async () => {
    const { page, tab, close } = await open(engine);
    await begin(page, 'boiler cover');
    await page.keyboard.type('renew it');
    await page.keyboard.press('Enter');
    await page.keyboard.type('it costs more than');
    await page.reload();
    expect([await say(page).inputValue(), await unless(page).inputValue()]).toEqual(['renew it', 'it costs more than']);
    // Several lines are work; a single one was only a look.
    await button(page, 'Back').click();
    const other = await tab();
    await box(page).fill('sell the van\nlearn Spanish');
    await box(other).fill('k');
    await page.close();
    const later = await tab();
    expect(await box(later).inputValue()).toBe('sell the van\nlearn Spanish');
    await box(later).fill('kettle');
    await later.reload();
    expect(await box(later).inputValue()).toBe('');
    await close();
  });

  it.concurrent('keeps two open tabs in step, and what can’t be saved in sight until it is', async () => {
    const { page, tab, close } = await open(engine, record(HEADPHONES));
    const other = await tab();
    await begin(other, 'boiler cover');
    await page.getByRole('link', { name: 'boiler cover' }).waitFor();
    await box(page).fill('kettle\nsell the van');
    await button(page, 'Next').click();
    await page.evaluate(() => {
      const real = Storage.prototype.setItem;
      Object.assign(window, { mend: () => (Storage.prototype.setItem = real) });
      Storage.prototype.setItem = function (key, value) {
        if (key === 'tell-decide') throw new Error('The quota has been exceeded.');
        real.call(this, key, value);
      };
    });
    await button(page, 'Leave them all for now').click();
    await page.getByText('That couldn’t be saved on this device (The quota has been exceeded). It’s here while Tell stays open.').waitFor();
    const [copy] = await Promise.all([page.waitForEvent('download'), button(page, 'Save a copy').click()]);
    expect(JSON.parse(readFileSync(await copy.path(), 'utf8')).matters.map((m: Matter) => m.name)).toEqual(['sell the van', 'kettle', 'boiler cover', 'Replace my headphones']);
    // Until they're saved as something, the lines themselves are still kept.
    expect(await page.evaluate(() => localStorage.getItem('tell-decide-typed'))).toBe('kettle\nsell the van');
    await page.evaluate(() => (window as unknown as { mend: () => void }).mend());
    await page.getByText('In a week').click();
    await page.getByText('That couldn’t be saved').waitFor({ state: 'detached' });
    expect(await page.evaluate(() => localStorage.getItem('tell-decide-typed'))).toBe('');
    expect((await saved(other)).matters.map((m) => m.name)).toEqual(['sell the van', 'kettle', 'boiler cover', 'Replace my headphones']);
    await close();
  });

  it.concurrent('saves a copy that restores exactly, and never touches a record it can’t read until told to', async () => {
    const { page, close } = await open(engine, record(HEADPHONES), { route: 'else' });
    const dialogs: string[] = [];
    page.on('dialog', (d) => {
      dialogs.push(d.message());
      void d.accept();
    });
    const copied = async () => {
      const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Save a copy').click()]);
      return { name: download.suggestedFilename(), mimeType: 'application/json', buffer: readFileSync(await download.path()) };
    };
    const good = await copied();
    expect(good.name).toBe('tell-decide-2026-12-24.json');
    const restore = (buffer: Buffer | string) => page.locator('input[type=file]').setInputFiles({ ...good, buffer: Buffer.from(buffer) });

    for (const [bad, why] of [
      ['{"app":', 'it isn’t readable as JSON'],
      ['{"app":"tell-decide","version":1,"matters":[{"id":"x"}]}', 'the name of matter 1 has no words'],
      [JSON.stringify(record({ ...HEADPHONES, id: 'a/b' })), 'matter 1 has an id that can’t be opened'],
      ['{"schema":8,"plays":[]}', 'it belongs to the other Tell, the game'],
    ]) {
      await restore(bad);
      await page.getByText(`That copy can’t be used: ${why}. Nothing has changed.`).waitFor();
      expect(await saved(page)).toEqual(record(HEADPHONES));
    }
    expect(dialogs).toEqual([]);

    for (const [broken, startEmpty] of [['{"app":"tell-decide","version":1,"matters":[{"id":"x"}]}', 1], ['{"app":"tell-decide","version":2,"matters":[]}', 0]] as const) {
      await page.evaluate((raw) => localStorage.setItem('tell-decide', raw), broken);
      await page.reload();
      await page.getByRole('heading', { name: 'Tell can’t open what’s saved here' }).waitFor();
      expect(await button(page, 'Start empty').count()).toBe(startEmpty);
      expect((await copied()).buffer.toString()).toBe(broken);
      expect(await page.evaluate(() => localStorage.getItem('tell-decide'))).toBe(broken);
      await restore(good.buffer);
      await page.getByRole('link', { name: 'Replace my headphones' }).waitFor();
      expect(await saved(page)).toEqual(record(HEADPHONES));
    }
    expect(dialogs).toHaveLength(2);

    // On a new phone there's nothing yet, and a copy to bring over.
    await page.evaluate(() => localStorage.clear());
    await page.goto(`${site.url}decide/`);
    await page.reload();
    await page.getByRole('link', { name: 'Restore a copy' }).click();
    await restore(good.buffer);
    await page.getByText('Restored.').waitFor();
    expect(await saved(page)).toEqual(record(HEADPHONES));
    await close();
  });

  it.concurrent('takes no for an answer before anything is deleted or replaced', async () => {
    const { page, close } = await open(engine, record(HEADPHONES, FLAT), { route: 'else' });
    const kept = () => page.evaluate(() => localStorage.getItem('tell-decide'));
    const sayNo = async (press: () => Promise<unknown>) => {
      const before = await kept();
      const [question] = await Promise.all([page.waitForEvent('dialog').then((d) => d.dismiss().then(() => d.message())), press()]);
      expect(await kept()).toBe(before);
      return question;
    };
    const copy = { name: 'copy.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(record(FLAT))) };
    expect(await sayNo(() => page.locator('input[type=file]').setInputFiles(copy))).toBe(
      'Put this copy in place of what’s here? It holds one matter. What’s here now holds 2 matters, and will be replaced.',
    );
    await page.getByRole('link', { name: 'Replace my headphones' }).click();
    expect(await sayNo(() => button(page, 'Delete').click())).toBe('Delete “Replace my headphones” and everything said about it? This can’t be undone.');
    await page.evaluate(() => localStorage.setItem('tell-decide', '{"app":'));
    await page.reload();
    expect(await sayNo(() => button(page, 'Start empty').click())).toBe('Delete what’s saved here and start empty? Save a copy first if you might want it.');
    await close();
  });

  it.concurrent('doesn’t move for someone who has asked for less motion', async () => {
    const { page, close } = await open(engine, undefined, { reducedMotion: 'reduce' });
    await begin(page, 'kettle');
    await say(page).fill('the cheaper one');
    await button(page, 'Go with that.').click();
    await page.locator('.stop').waitFor();
    expect(await page.locator('.stop').evaluate((stop) => getComputedStyle(stop).animationName)).toBe('none');
    await close();
  });
});
