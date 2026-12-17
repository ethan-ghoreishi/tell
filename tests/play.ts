import type { Page } from 'playwright';
import { CONTENT } from '../src/content';
import type { Answer, Round, Step } from '../src/domain/types';
import { answerFor } from './answers';

// Plays whatever round is on the screen, finding it in the collection by its
// title, so no browser test names a round or breaks when one is added.

export const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
export const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
export const dock = (page: Page) => page.locator('.dock .btn-primary');
/** Text as it's shown: without the marks for emphasis. */
export const shown = (text: string) => text.replace(/\*/g, '');

export async function roundOnScreen(page: Page): Promise<Round> {
  const title = await page.locator('#round-title').innerText();
  return CONTENT.rounds.find((r) => r.title === title)!;
}

const exact = (text: string) => new RegExp(`^${shown(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);

/** An answer that isn't the right one, for a step that has one. */
export const wrongFor = (s: Step): Answer => {
  if (s.kind === 'choose') return s.options.find((o) => o.id !== s.answer)!.id;
  if (s.kind === 'estimate') return s.answer === s.max ? s.min + s.step : s.max;
  if (s.kind === 'order') return [...s.items.map((i) => i.id)].reverse();
  if (s.kind === 'quickfire') return s.items.map((i) => 1 - (i.answer ?? 0));
  return 0;
};

/** Answer one step through its own controls. */
export async function answerStep(page: Page, s: Step, a: Answer = answerFor(s)) {
  const at = page.locator('.step').last();
  if (s.kind === 'choose') await at.locator('.option', { has: page.locator('.option-text', { hasText: exact(s.options.find((o) => o.id === a)!.text) }) }).click();
  if (s.kind === 'estimate') {
    await at.getByRole('slider').fill(String(a));
    await dock(page).click();
  }
  if (s.kind === 'order') {
    for (const id of a as string[]) await at.locator('.option', { has: page.locator('.option-text', { hasText: exact(s.items.find((i) => i.id === id)!.text) }) }).click();
    await dock(page).click();
  }
  if (s.kind === 'quickfire') for (const n of a as number[]) await at.locator('.call-buttons .btn').nth(n).click();
  if (s.kind === 'listen') {
    await dock(page).click();
    for (let i = 0; i < (a as number); i++) await at.locator('.listen-pad').click();
    await dock(page).click();
  }
  await at.locator('.reveal').waitFor();
}

/** Play the round on screen to its last reveal. `each` sees every screen of it. */
export async function playRound(page: Page, opts: { wrong?: boolean; each?: (what: string) => Promise<void> } = {}): Promise<Round> {
  const r = await roundOnScreen(page);
  for (const [i, s] of r.steps.entries()) {
    await opts.each?.(`${r.id}-${s.id}`);
    await answerStep(page, s, opts.wrong ? wrongFor(s) : answerFor(s));
    await opts.each?.(`${r.id}-${s.id}-answered`);
    if (i < r.steps.length - 1) await button(page, 'Continue').click();
  }
  return r;
}

/** Leave a finished round: past the idea that returns, if one does. True if one did. */
export async function next(page: Page, opts: { pick?: number; each?: (what: string) => Promise<void> } = {}): Promise<boolean> {
  const was = await page.locator('#round-title').innerText();
  await button(page, 'Next').click();
  await page.waitForFunction((t) => document.querySelector('#round-title')?.textContent !== t, was);
  if (!(await page.locator('.returning').count())) return false;
  await opts.each?.('returning');
  if (await button(page, 'Show me').count()) {
    if (opts.pick === undefined) await button(page, 'Show me').click();
    else await page.locator('.returning .option').nth(opts.pick).click();
    await page.locator('.returning h1.idea-line').waitFor();
    await opts.each?.('returned');
  }
  await button(page, 'Next round').click();
  await page.locator('.returning').waitFor({ state: 'detached' });
  return true;
}
