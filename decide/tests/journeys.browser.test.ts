import { readFileSync } from 'node:fs';
import type { Browser, BrowserContextOptions, Locator, Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import { DESCRIBES_YOU, PRESSURE } from '../../tests/wording';
import type { Doc } from '../src/model';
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
const HEADPHONES: Doc['matters'][number] = { id: 'headphones', names: ['Replace my headphones'], goes: [{ at: AT, call: 'keep them', unless: 'the ear pads stop being made', done: true }] };
const FLAT: Doc['matters'][number] = { id: 'flat', names: ['Give notice on the flat'], goes: [{ at: AT, call: 'give notice', done: true }] };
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

/** Through every screen there is, telling `each` about them. */
async function walk(page: Page, each: (screen: string) => Promise<void>) {
  await each('first run');
  await begin(page, 'Replace my headphones');
  await each('a new matter');
  await say(page).fill('keep them');
  await each('an answer');
  await button(page, 'Unless…').click();
  await unless(page).fill('the ear pads stop being made');
  await each('an answer and what would change it');
  await button(page, 'That settles it.').click();
  await each('settled');
  await button(page, 'Done').click();
  await each('nothing open');
  await box(page).fill('new earphones');
  await each('it comes back');
  await button(page, 'Something else has changed').click();
  await each('looking again');
  await say(page).fill('buy the newer pair');
  await button(page, 'Unless…').click();
  await unless(page).fill('they cost over £250');
  await button(page, 'I need to know that first…').click();
  await page.getByText('In a week').click();
  await button(page, 'Copy a question to ask someone').press('Enter');
  await page.getByText('to whoever you ask').waitFor();
  await each('one thing to find out');
  await button(page, 'Done').click();
  await begin(page, 'give notice on the flat by the 31st');
  await button(page, 'Can’t say yet…').click();
  await each('can’t say yet');
  await page.getByLabel('All I wanted was').fill('to stop being a landlord');
  await page.getByLabel('All I need to know is').fill('whether the tenants would buy it');
  await button(page, 'Copy a question to ask someone').press('Enter');
  await page.getByText('to whoever you ask').waitFor();
  await each('would it change anything');
  await button(page, 'Yes…').click();
  await each('one thing to know');
  await button(page, 'Done').click();
  await page.locator('.row').click();
  await each('an unfinished matter');
  await button(page, 'Yes').click();
  await button(page, 'Unless…').click();
  await unless(page).fill('the tenants would buy it');
  await button(page, 'I need to know that first…').click();
  await button(page, 'Done').click();
  await each('waiting to know');
  await page.locator('.row').click();
  await each('back to what was needed');
  await button(page, 'Back').click();
  await box(page).fill('sell the van\nboiler cover\nBosch or Dualit?\nheadphones');
  await each('several lines');
  await button(page, 'Next').click();
  await page.getByLabel('boiler cover').press('Space');
  await each('which can’t be left');
  await button(page, 'Leave the rest for now').click();
  await each('leave the rest');
  await button(page, 'Done').click();
  await each('home');
  await box(page).fill('sonys');
  await each('no words in common');
  await box(page).fill('van');
  await each('something that was left');
  await button(page, 'Clear').click();
  await page.getByRole('link', { name: 'Finished' }).click();
  await each('everything finished');
  await page.getByRole('link', { name: 'sell the van' }).click();
  await button(page, 'Rename').click();
  await each('something left, being renamed');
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

  it.concurrent('shows a settled answer before anything is pressed, in other words, and takes one tap to leave it settled', async () => {
    const { page, close } = await open(engine, record(HEADPHONES));
    await page.getByText('Nothing left open.').waitFor();
    await box(page).fill('new earphones');
    expect(await text(page.locator('.answered .sentence'))).toBe('Keep them, unless the ear pads stop being made.');
    expect(await text(page.locator('.answered .soft').first())).toBe('You said this on 12 November.');
    expect(await page.locator('mark').allInnerTexts()).toEqual(['headphones']);
    // Said to someone who can't see it appear.
    expect(await page.getByRole('status').allTextContents()).toEqual(['Found: Replace my headphones']);
    await button(page, 'Not that I know of.').click();
    expect(await outcome(page)).toBe('Keep them, unless the ear pads stop being made.');
    await page.getByText('Nothing’s changed.').waitFor();
    await button(page, 'Done').click();
    expect(await box(page).inputValue()).toBe('');
    const [matter] = (await saved(page)).matters;
    expect(matter.goes).toEqual([{ ...HEADPHONES.goes[0], held: expect.stringMatching(/^2026-12-24T/) }]);
    await close();
  });

  it.concurrent('keeps everything else in reach when the words miss, or find only the wrong one, and learns the new ones', async () => {
    const { page, close } = await open(engine, record(HEADPHONES, FLAT));
    await box(page).fill('sonys');
    await page.getByText('Nothing found by those words. Is it one of these?').waitFor();
    expect(await rows(page)).toEqual(['Replace my headphones', 'Give notice on the flat']);
    // Only the wrong one is found: the right one is still there to be seen.
    await box(page).fill('music in the apartment');
    expect(await text(page.locator('.answered .sentence'))).toBe('Give notice.');
    await page.getByText('Or is it one of these?').waitFor();
    await page.getByRole('link', { name: 'Replace my headphones' }).click();
    // Only looking ties nothing to it.
    await button(page, 'Back').click();
    await box(page).fill('sonys');
    await page.getByRole('link', { name: 'Replace my headphones' }).click();
    await button(page, 'Not that I know of.').click();
    await button(page, 'Done').click();
    await box(page).fill('the sonys again');
    expect(await text(page.locator('.answered .sentence'))).toBe('Keep them, unless the ear pads stop being made.');
    await page.getByText('Also called sonys').waitFor();
    // And something that only looks like it can still be new.
    await box(page).fill('headphones for Sam');
    await button(page, 'It’s something new').click();
    await say(page).waitFor();
    expect((await saved(page)).matters.map((m) => m.names)).toEqual([['headphones for Sam'], ['Replace my headphones', 'sonys'], ['Give notice on the flat']]);
    await close();
  });

  it.concurrent('settles a small thing in three taps, in its owner’s own words', async () => {
    const { page, close } = await open(engine);
    await begin(page, 'Bosch or Dualit?');
    await button(page, 'Bosch').click();
    await button(page, 'Nothing would change that.').click();
    expect(await outcome(page)).toBe('Bosch.');
    await button(page, 'Undo').click();
    await say(page).fill('the cheaper one, unless they’re the same');
    await button(page, 'That settles it.').click();
    expect(await outcome(page)).toBe('The cheaper one, unless they’re the same.');
    await button(page, 'Done').click();
    expect((await saved(page)).matters[0].goes).toEqual([{ at: expect.any(String), call: 'the cheaper one', unless: 'they’re the same', done: true }]);
    await box(page).fill('dualit');
    await button(page, 'Yes').click();
    await button(page, 'Dualit').click();
    await button(page, 'Nothing would change that.').click();
    await button(page, 'Done').click();
    await box(page).fill('dualit');
    await page.getByText('You said nothing would change that.').waitFor();
    await close();
  });

  it.concurrent('keeps an answer waiting on the one thing it depends on, and never calls that settled', async () => {
    const { page, close } = await open(engine);
    const answer = async () => {
      await say(page).fill('accept it');
      await button(page, 'Unless…').click();
      await page.keyboard.type('the survey finds damp');
    };
    await begin(page, 'Roof quote');
    await answer();
    await button(page, 'I need to know that first…').click();
    expect(await outcome(page)).toBe('First find out whether the survey finds damp…');
    await page.getByText('If not, accept it.').waitFor();
    await button(page, 'Done').click();
    expect(await rows(page)).toEqual(['Roof quote First find out whether the survey finds damp…']);

    await page.locator('.row').click();
    await button(page, 'Don’t know yet…').click();
    await button(page, 'Done').click();
    // A mistaken Yes can be taken back.
    await page.locator('.row').click();
    await button(page, 'Yes').click();
    await button(page, 'That still holds.').click();
    expect(await outcome(page)).toBe('First find out whether the survey finds damp…');
    await button(page, 'Done').click();
    await page.locator('.row').click();
    await button(page, 'No.').click();
    expect(await outcome(page)).toBe('Accept it, unless the survey finds damp.');
    await button(page, 'Undo').click();
    await button(page, 'Yes').click();
    // It never was settled, so its history doesn't say it was.
    expect(await text(page.locator('.before li'))).toBe('First find out whether the survey finds damp… If not, accept it. You said this today. That still holds.');
    await say(page).fill('get a second quote');
    await button(page, 'Nothing would change that.').click();
    expect(await outcome(page)).toBe('Get a second quote.');
    const [{ goes }] = (await saved(page)).matters;
    expect(goes).toMatchObject([{ call: 'accept it', unless: 'the survey finds damp', first: true }, { call: 'get a second quote', done: true }]);
    await close();
  });

  it.concurrent('comes down to one thing to know: put away until its day, and asked as one question', async () => {
    const { page, close } = await open(engine);
    await begin(page, 'give notice on the flat by the 31st');
    await button(page, 'Can’t say yet…').click();
    await page.keyboard.type('to stop being a landlord');
    await page.keyboard.press('Enter');
    await page.keyboard.type('what an agent costs');
    await page.keyboard.press('Enter');
    // Something that wouldn't change the answer isn't worth finding out.
    await button(page, 'No, I’d do the same').click();
    await page.getByText('Then you don’t need to know what an agent costs.').waitFor();
    expect((await saved(page)).matters[0].goes[0]).not.toHaveProperty('need');
    await button(page, 'Can’t say yet…').click();
    await page.getByLabel('All I need to know is').fill('whether the tenants would buy it');
    await button(page, 'Yes…').click();
    expect(await outcome(page)).toBe('First find out whether the tenants would buy it…');
    await button(page, 'Copy a question to ask someone').click();
    const asked = await text(page.locator('.ask .soft'));
    expect(asked).toMatch(/^give notice on the flat by the 31st\. All I wanted was to stop being a landlord\. All I need to know is whether the tenants would buy it\./);
    if (engine === 'chromium') expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(asked);
    await page.getByText('In a week').click();
    await page.getByText('Back here from 31 December. Tell can’t remind you').waitFor();
    await button(page, 'Done').click();
    expect(await rows(page)).toEqual([]);
    await page.getByRole('link', { name: 'Finished' }).click();
    await page.getByText('Until 31 December').click();
    // Back goes to whatever it was opened from.
    await button(page, 'Back').click();
    await page.getByRole('heading', { name: 'Finished' }).waitFor();
    await button(page, 'Back').click();
    await box(page).fill('the flat');
    await page.getByText('Put away until 31 December').waitFor();
    await button(page, 'Clear').click();

    await page.clock.setSystemTime(new Date('2026-12-31T08:00:00Z'));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await page.locator('.row').click();
    await page.getByText('All I need to know is whether the tenants would buy it.').waitFor();
    await button(page, 'No').click();
    await button(page, 'Unless…').click();
    await page.keyboard.type('they change their minds');
    await button(page, 'That settles it.').click();
    expect(await outcome(page)).toBe('No, unless they change their minds.');
    expect((await saved(page)).matters[0]).toEqual({ id: expect.any(String), names: ['give notice on the flat by the 31st'], aim: 'to stop being a landlord', goes: [{ at: expect.any(String), call: 'no', unless: 'they change their minds', done: true }] });
    await close();
  });

  it.concurrent('hands it back when nothing would tell, and asks someone what it should depend on', async () => {
    const { page, close } = await open(engine);
    await begin(page, 'move for the work');
    await button(page, 'Can’t say yet…').click();
    await button(page, 'Copy a question to ask someone').click();
    expect(await text(page.locator('.ask .soft'))).toMatch(/^move for the work\. What is the one thing this should depend on, /);
    await button(page, 'Nothing would tell me').click();
    await page.getByText('If nothing would tell you, more looking won’t help. It’s down to you.').waitFor();
    await button(page, 'Leave it.').click();
    expect(await outcome(page)).toBe('Leave it.');
    await button(page, 'Done').click();
    expect(await rows(page)).toEqual([]);
    await close();
  });

  it.concurrent('can wait for a day of its own choosing, and looking early doesn’t cancel it', async () => {
    const { page, close } = await open(engine, record({ ...HEADPHONES, goes: [{ at: AT, call: 'keep them', unless: 'the ear pads stop being made', first: true }] }));
    await page.locator('.row').click();
    await button(page, 'Don’t know yet…').click();
    await page.getByLabel('Pick a day').fill('2027-02-03');
    await page.getByText('Back here from 3 February 2027.').waitFor();
    await button(page, 'Done').click();
    await box(page).fill('headphones');
    await page.locator('.row').click();
    await button(page, 'Don’t know yet…').click();
    await page.getByText('Back here from 3 February 2027.').waitFor();
    expect((await saved(page)).matters[0].goes).toMatchObject([{ call: 'keep them', first: true, until: '2027-02-03' }]);
    await close();
  });

  it.concurrent('starts again when the one thing has happened, with the old answer still there to go back to', async () => {
    const { page, close } = await open(engine, record(HEADPHONES));
    await box(page).fill('headphones');
    await button(page, 'Yes').click();
    await say(page).waitFor();
    expect(await text(page.locator('.before li'))).toBe('Keep them, unless the ear pads stop being made. You said this on 12 November. That still holds.');
    await button(page, 'That still holds.').click();
    expect(await outcome(page)).toBe('Keep them, unless the ear pads stop being made.');
    await button(page, 'Undo').click();
    await say(page).fill('buy the same pair second-hand, unless they cost over £100');
    await button(page, 'That settles it.').click();
    expect(await outcome(page)).toBe('Buy the same pair second-hand, unless they cost over £100.');
    expect((await saved(page)).matters[0].goes).toEqual([HEADPHONES.goes[0], { at: expect.any(String), call: 'buy the same pair second-hand', unless: 'they cost over £100', done: true }]);
    await close();
  });

  it.concurrent('shows what something came to only once, so an old Undo can’t reach newer words', async () => {
    const { page, tab, close } = await open(engine);
    await begin(page, 'kettle');
    await say(page).fill('the cheaper one!');
    await button(page, 'Nothing would change that.').click();
    expect(await outcome(page)).toBe('The cheaper one.');
    await page.goBack();
    await box(page).fill('kettle');
    await page.getByRole('link', { name: 'Finished' }).click();
    await page.getByRole('link', { name: 'kettle' }).click();
    await button(page, 'That still holds.').waitFor();
    expect(await button(page, 'Undo').count()).toBe(0);
    // Nor what another tab has said since: that ends it here, and shows how things stand.
    await button(page, 'That still holds.').click();
    await button(page, 'Undo').waitFor();
    const other = await tab();
    await box(other).fill('kettle');
    await button(other, 'Something has changed').click();
    await say(other).fill('mend the old one');
    await button(page, 'Undo').waitFor({ state: 'detached' });
    expect(await say(page).inputValue()).toBe('mend the old one');
    expect((await saved(page)).matters[0].goes).toMatchObject([{ call: 'the cheaper one', done: true }, { call: 'mend the old one' }]);
    // Deleted in another tab, there's nothing left to show.
    await button(page, 'Nothing would change that.').click();
    await button(page, 'Undo').waitFor();
    await other.evaluate(() => localStorage.setItem('tell-decide', '{"app":"tell-decide","version":1,"matters":[]}'));
    await box(page).waitFor();
    await close();
  });

  it.concurrent('takes a head full at once, leaves what can be left, never as an answer, and can undo that', async () => {
    const { page, close } = await open(engine, record(HEADPHONES));
    await box(page).fill('sell the van\nboiler cover\n\nlearn Spanish \nheadphones\nboiler cover');
    await button(page, 'Next').click();
    expect(await rows(page)).toEqual(['sell the van', 'boiler cover', 'learn Spanish', 'headphones Same as Replace my headphones? Keep them, unless the ear pads stop being made.']);
    await page.getByText('boiler cover').click();
    await button(page, 'Leave the rest for now').click();
    expect(await outcome(page)).toBe('Leave the rest.');
    await button(page, 'Undo').click();
    expect(await saved(page)).toEqual(record(HEADPHONES));
    // Back goes where it does anywhere else, with the lines still in the box.
    await page.goBack();
    expect(await box(page).inputValue()).toMatch(/^sell the van\nboiler cover\n/);
    await button(page, 'Next').click();
    await page.getByText('boiler cover').click();
    await page.getByText('headphones').first().click();
    await button(page, 'Leave the rest for now').click();
    await button(page, 'Done').click();
    expect(await rows(page)).toEqual(['boiler cover', 'Replace my headphones']);
    await box(page).fill('spanish');
    expect(await rows(page)).toEqual(['learn Spanish You left this today', 'sell the van', 'boiler cover', 'Replace my headphones']);
    await page.getByRole('link', { name: 'learn Spanish' }).click();
    await page.getByText('You left this today.').waitFor();
    await say(page).fill('yes, in the spring');
    await button(page, 'Back').click();
    await button(page, 'Clear').click();
    expect(await rows(page)).toEqual(['learn Spanish Yes, in the spring…', 'boiler cover', 'Replace my headphones']);
    await close();
  });

  it.concurrent('only suggests that a line means something already here, and never loses the line or a day over it', async () => {
    const PLAN: Doc['matters'][number] = { id: 'plan', names: ['change phone plan'], goes: [{ at: AT, need: 'when the contract ends', until: '2027-01-15' }] };
    const { page, close } = await open(engine, record(PLAN, FLAT, { ...FLAT, id: 'hall', names: ['Paint the flat'] }));
    const LEFT = { goes: [{ at: expect.any(String), left: true }], id: expect.any(String) };
    await box(page).fill('phone\nsell the van');
    await button(page, 'Next').click();
    expect(await rows(page)).toEqual(['phone Same as change phone plan? First find out when the contract ends…', 'sell the van']);
    expect(await page.locator('mark').allInnerTexts()).toEqual(['phone']);
    // Put away already, so leaving it leaves it as it is.
    await button(page, 'Leave them all for now').click();
    await button(page, 'Undo').waitFor();
    expect((await saved(page)).matters.slice(0, 2)).toEqual([{ ...LEFT, names: ['sell the van'] }, PLAN]);
    await button(page, 'Undo').click();
    await button(page, 'No, it’s something new').click();
    expect(await page.evaluate(() => document.activeElement?.closest('li')?.innerText.trim())).toBe('phone');
    expect(await rows(page)).toEqual(['phone', 'sell the van']);
    await button(page, 'Leave them all for now').click();
    await button(page, 'Done').click();
    expect((await saved(page)).matters.slice(0, 3)).toEqual([{ ...LEFT, names: ['phone'] }, { ...LEFT, names: ['sell the van'] }, PLAN]);

    // It could mean either of two, so it isn't taken to mean one. And keeping everything can be undone too.
    await box(page).fill('flat\nboiler cover');
    await button(page, 'Next').click();
    expect(await rows(page)).toEqual(['flat', 'boiler cover']);
    const before = await saved(page);
    for (const line of ['flat', 'boiler cover']) await page.getByLabel(line).check();
    await button(page, 'Keep them all').click();
    expect(await outcome(page)).toBe('Keep them all.');
    await button(page, 'Undo').click();
    expect(await saved(page)).toEqual(before);
    await close();
  });

  it.concurrent('ties words only to the matter they were used to open', async () => {
    const { page, close } = await open(engine, record(HEADPHONES, FLAT));
    await page.getByRole('link', { name: 'Finished' }).click();
    await page.getByRole('link', { name: 'Give notice on the flat' }).click();
    await page.goBack();
    await page.goBack();
    await box(page).fill('sonys');
    // The phone's own Forward, to a page opened before anything was typed.
    await page.goForward();
    await page.goForward();
    await button(page, 'That still holds.').click();
    await button(page, 'Done').click();
    expect((await saved(page)).matters.map(({ names }) => names)).toEqual([['Replace my headphones'], ['Give notice on the flat']]);
    await close();
  });

  it.concurrent('keeps a matter two lines mean if either is ticked, and a listener’s place while they tick', async () => {
    const { page, close } = await open(engine, record({ id: 'boiler', names: ['Boiler cover'], goes: [{ at: AT }] }));
    await box(page).fill('boiler cover\nsell the van\nthe boiler cover thing');
    await button(page, 'Next').click();
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('H1');
    await page.getByText('the boiler cover thing').click();
    // On an iPhone a tapped box takes no focus. Moving it to the heading would send VoiceOver back there at every tick.
    expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe('H1');
    await button(page, 'Leave the rest for now').click();
    await button(page, 'Done').click();
    expect(await rows(page)).toEqual(['Boiler cover']);
    expect((await saved(page)).matters.map(({ names, goes }) => [names[0], goes.length, goes[0].left])).toEqual([['sell the van', 1, true], ['Boiler cover', 1, undefined]]);
    await close();
  });

  it.concurrent('says, in a tab of Safari, that what it keeps there won’t last', async () => {
    const { page, close } = await open(engine);
    const standalone = (value?: boolean) => page.addInitScript((v) => Object.defineProperty(navigator, 'standalone', { value: v, configurable: true }), value);
    const warning = page.getByText('this can be cleared after a week without a visit');
    await standalone(false);
    await page.reload();
    await warning.waitFor();
    await page.goto(`${site.url}decide/#/finished`);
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

  it.concurrent('loses nothing when it’s closed part-way', async () => {
    const { page, tab, close } = await open(engine);
    await begin(page, 'boiler cover');
    await page.keyboard.type('renew it');
    await page.keyboard.press('Enter');
    await page.keyboard.type('it costs more than');
    await page.reload();
    expect([await say(page).inputValue(), await unless(page).inputValue()]).toEqual(['renew it', 'it costs more than']);
    // Several lines are work; a single one was only a look.
    await button(page, 'Back').click();
    await box(page).fill('sell the van\nlearn Spanish');
    await page.close();
    const later = await tab();
    expect(await box(later).inputValue()).toBe('sell the van\nlearn Spanish');
    await box(later).fill('kettle');
    await later.reload();
    expect(await box(later).inputValue()).toBe('');
    await close();
  });

  it.concurrent('keeps two open tabs in step, and says so when something can’t be saved', async () => {
    const { page, tab, close } = await open(engine, record(HEADPHONES));
    const other = await tab();
    await begin(other, 'boiler cover');
    await page.getByRole('link', { name: 'boiler cover' }).waitFor();
    await page.evaluate(() => {
      const real = Storage.prototype.setItem;
      Object.assign(window, { mend: () => (Storage.prototype.setItem = real) });
      Storage.prototype.setItem = () => {
        throw new Error('The quota has been exceeded.');
      };
    });
    await begin(page, 'kettle');
    await page.getByText('That couldn’t be saved on this device (The quota has been exceeded). It’s here while Tell stays open.').waitFor();
    const [copy] = await Promise.all([page.waitForEvent('download'), button(page, 'Save a copy').click()]);
    expect(JSON.parse(readFileSync(await copy.path(), 'utf8')).matters.map((m: { names: string[] }) => m.names[0])).toEqual(['kettle', 'boiler cover', 'Replace my headphones']);
    await page.evaluate(() => (window as unknown as { mend: () => void }).mend());
    await say(page).fill('the cheaper one');
    await page.getByText('That couldn’t be saved').waitFor({ state: 'detached' });
    expect((await saved(other)).matters.map((m) => m.names[0])).toEqual(['kettle', 'boiler cover', 'Replace my headphones']);
    await close();
  });

  it.concurrent('saves a copy that restores exactly, and never touches a record it can’t read until told to', async () => {
    const { page, close } = await open(engine, record(HEADPHONES), { route: 'finished' });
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
      ['{"app":"tell-decide","version":1,"matters":[{"id":"x"}]}', 'the name of matter 1 isn’t a list'],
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
    const { page, close } = await open(engine, record(HEADPHONES, FLAT), { route: 'finished' });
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
    await button(page, 'Leave it.').click();
    await page.locator('.stop').waitFor();
    expect(await page.locator('.stop').evaluate((stop) => getComputedStyle(stop).animationName)).toBe('none');
    await close();
  });
});
