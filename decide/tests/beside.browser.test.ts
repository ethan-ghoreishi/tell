import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import type { Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import { next, playRound } from '../../tests/play';
import { ENGINES, PHONE, serve, type Engine } from './site';

// Two apps at one address. Tell 6 is already installed on its owner's devices, its worker answers for
// everything under /tell/, and it isn't changing. These run the site as it ships, over HTTP, and take
// devices offline by stopping the server.

const SITE = inject('site');
const HERE = mkdtempSync(join(tmpdir(), 'tell-beside-'));
const ONLY_SIX = join(HERE, 'only-six');
const NEWER_EIGHT = join(HERE, 'newer-eight');
const NEWER_SIX = join(HERE, 'newer-six');
const HALF_THERE = join(HERE, 'half-there');
const HALF_NEWER = join(HERE, 'half-newer');

const sha256 = (file: string, as: 'hex' | 'base64' = 'hex') => createHash('sha256').update(readFileSync(file)).digest(as);
const edit = (file: string, change: (text: string) => string) => writeFileSync(file, change(readFileSync(file, 'utf8')));

beforeAll(() => {
  cpSync(SITE, ONLY_SIX, { recursive: true, filter: (from) => !relative(SITE, from).startsWith('decide') });
  cpSync(SITE, NEWER_EIGHT, { recursive: true });
  edit(join(NEWER_EIGHT, 'decide/index.html'), (html) => html.replace('<title>Tell Decide', '<title>Newer Tell Decide'));
  const integrity = sha256(join(NEWER_EIGHT, 'decide/index.html'), 'base64');
  edit(join(NEWER_EIGHT, 'decide/sw.js'), (worker) => worker.replace(/BUILD = "\w+"/, 'BUILD = "newer"').replace(/("index\.html","sha256-)[^"]+/, `$1${integrity}`));
  cpSync(NEWER_EIGHT, HALF_NEWER, { recursive: true });
  cpSync(join(SITE, 'decide/index.html'), join(HALF_NEWER, 'decide/index.html'));
  cpSync(SITE, NEWER_SIX, { recursive: true });
  edit(join(NEWER_SIX, 'sw.js'), (worker) => `${worker}\n// newer`);
  cpSync(SITE, HALF_THERE, { recursive: true, filter: (from) => relative(SITE, from) !== 'decide/index.html' });
});
afterAll(() => rmSync(HERE, { recursive: true, force: true }));

it('publishes Tell 6 exactly as it was released', () => {
  // Taken from https://ethan-ghoreishi.github.io/tell/. Its worker names every file Tell 6 has, each
  // with its fingerprint, so these stand for all of them. If Tell 6 is ever changed on purpose, change
  // these with it, and add its new entry script to decide/vite.config.ts.
  expect(sha256(join(SITE, 'index.html'))).toBe('aa59ce78b78c50233357918882ba8ec1f3cbd2ee541e11afcf7967bbd51399ae');
  expect(sha256(join(SITE, 'sw.js'))).toBe('0417f7d8a1ed08f3def8d8578d5cfecd0ac1291ab5718a60a47db600402047db');
  expect(sha256(join(SITE, 'manifest.webmanifest'))).toBe('342a46ba01d735b80e4ced57e6f271fb98a6e23f51497df3f9f093f41dcebb4c');
});

it('is another app to a phone: its own identity, name, start, scope and icons', () => {
  const app = (at: string) => {
    const from = new URL(at, 'https://example.org');
    const manifest = JSON.parse(readFileSync(join(SITE, at.slice('/tell/'.length), 'manifest.webmanifest'), 'utf8'));
    const start = new URL(manifest.start_url, from).pathname;
    return {
      id: new URL(manifest.id ?? start, from).pathname,
      start,
      scope: new URL(manifest.scope, from).pathname,
      names: [manifest.name, manifest.short_name],
      icons: manifest.icons.map((icon: { src: string }) => sha256(join(SITE, at.slice('/tell/'.length), icon.src))),
    };
  };
  const [six, eight] = [app('/tell/'), app('/tell/decide/')];
  expect(six).toMatchObject({ id: '/tell/', start: '/tell/', scope: '/tell/', names: ['Tell', 'Tell'] });
  expect(eight).toMatchObject({ id: '/tell/decide/', start: '/tell/decide/', scope: '/tell/decide/', names: ['Tell Decide', 'Decide'] });
  expect(eight.icons.filter((icon: string) => six.icons.includes(icon))).toEqual([]);
});

/** One phone, and a site for it to visit. */
async function phone(engine: Engine, folder: string) {
  const site = await serve(folder);
  const browser = await ENGINES[engine].launch();
  const context = await browser.newContext({ viewport: PHONE, hasTouch: true, acceptDownloads: true, locale: 'en-GB', timezoneId: 'Europe/London' });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    // Tell 6's page, answering for Tell 8's address once, asks there for its own stylesheet.
    if (m.type() === 'error' && !/\/tell\/decide\/assets\/index-[\w-]+\.css$/.test(m.location().url)) errors.push(`${m.text()} ${m.location().url}`);
  });
  return {
    site,
    page,
    errors,
    async close() {
      await browser.close();
      await site.stop();
    },
  };
}

const six = {
  open: async (page: Page, url: string) => {
    await page.goto(url);
    await page.locator('#round-title').waitFor();
  },
  record: (page: Page) => page.evaluate(() => localStorage.getItem('tell')),
};

const eight = {
  open: async (page: Page, url: string) => {
    await page.goto(`${url}decide/`);
    await page.locator('#box').waitFor();
  },
  record: (page: Page) => page.evaluate(() => localStorage.getItem('tell-decide')),
  /** Answer something, all the way to its full stop. */
  settle: async (page: Page, matter: string, answer: string) => {
    await page.locator('#box').fill(matter);
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.getByLabel('If I had to say now').fill(answer);
    await page.getByRole('button', { name: 'Go with that.' }).click();
    await page.getByRole('button', { name: 'Done' }).click();
  },
  find: async (page: Page, matter: string, answer: string) => {
    await page.locator('#box').fill(matter);
    await page.locator('.row .said', { hasText: answer }).waitFor();
    await page.getByRole('button', { name: 'Clear' }).click();
  },
};

/** Wait until the app at exactly this address has its own worker ready. (`waitForFunction` can't wait on a promise.) */
const installed = (page: Page, scope: string) =>
  page.evaluate(async (path) => {
    for (;;) {
      const registration = await navigator.serviceWorker.getRegistration(path);
      if (registration && new URL(registration.scope).pathname === path && registration.active?.state === 'activated') return;
      await new Promise((again) => setTimeout(again, 25));
    }
  }, scope);
const controller = (page: Page) => page.evaluate(() => new URL(navigator.serviceWorker.controller?.scriptURL ?? 'none:').pathname);
const caches = (page: Page) => page.evaluate(async () => (await window.caches.keys()).map((name) => name.replace(/https?:.*/, '')).sort());
/** Look for a new version of this app now, rather than whenever the browser gets round to it. */
const look = (page: Page, scope: string) =>
  page.evaluate(async (path) => {
    const registration = (await navigator.serviceWorker.getRegistration(path))!;
    await registration.update();
    const worker = registration.installing;
    if (worker) await new Promise((done) => worker.addEventListener('statechange', done, { once: true }));
    return registration.waiting ? 'waiting' : 'nothing new';
  }, scope);

describe.each(['chromium', 'webkit'] as const)('beside each other (%s)', (engine) => {
  it.concurrent('Tell 8 arrives where Tell 6 is installed: Tell 6 notices nothing, and each works offline with its own record', async () => {
    const { site, page, errors, close } = await phone(engine, ONLY_SIX);
    try {
      await six.open(page, site.url);
      await installed(page, '/tell/');
      await page.reload();
      expect(await controller(page)).toBe('/tell/sw.js');
      await playRound(page);
      await next(page);
      const played = await six.record(page);
      const [title, workbox] = [await page.locator('#round-title').innerText(), await caches(page)];

      site.folder = SITE;
      await page.reload();
      expect(await look(page, '/tell/')).toBe('nothing new');
      expect(await page.getByText('A new version').count()).toBe(0);

      // The first visit is answered by Tell 6's worker, and still opens Tell 8.
      await eight.open(page, site.url);
      expect(await page.title()).toBe('Tell Decide');
      expect(await controller(page)).toBe('/tell/sw.js');
      await installed(page, '/tell/decide/');
      expect(await page.getByText('A new version').count()).toBe(0);
      await eight.settle(page, 'Replace my headphones', 'keep them');
      await page.reload();
      expect(await controller(page)).toBe('/tell/decide/sw.js');
      expect(await caches(page)).toEqual([expect.stringMatching(/^tell-decide@/), ...workbox].sort());

      await site.stop();
      await page.reload();
      await eight.find(page, 'headphones', 'Keep them.');
      expect(await page.evaluate(() => document.fonts.ready.then(() => [...document.fonts].filter((f) => f.status === 'loaded').length))).toBeGreaterThan(1);
      const settled = await eight.record(page);
      await six.open(page, site.url);
      expect(await page.locator('#round-title').innerText()).toBe(title);
      expect(await six.record(page)).toBe(played);
      expect(await eight.record(page)).toBe(settled);
      await site.start();
      expect(errors).toEqual([]);
    } finally {
      await close();
    }
  });

  it.concurrent('says so when Tell 8 can’t be loaded the first time, and opens once it can', async () => {
    const { site, page, close } = await phone(engine, HALF_THERE);
    try {
      await six.open(page, site.url);
      await installed(page, '/tell/');
      await page.goto(`${site.url}decide/`);
      await page.getByText('Tell Decide couldn’t be loaded.').waitFor();
      site.folder = SITE;
      await page.reload();
      await page.locator('#box').waitFor();
    } finally {
      await close();
    }
  });

  it.concurrent('Tell 6 arrives where Tell 8 is installed, and both work offline', async () => {
    const { site, page, errors, close } = await phone(engine, SITE);
    try {
      await eight.open(page, site.url);
      await installed(page, '/tell/decide/');
      await eight.settle(page, 'Replace my headphones', 'keep them');
      await six.open(page, site.url);
      await installed(page, '/tell/');
      await site.stop();
      await eight.open(page, site.url);
      expect(await controller(page)).toBe('/tell/decide/sw.js');
      await eight.find(page, 'headphones', 'Keep them.');
      await six.open(page, site.url);
      expect(await controller(page)).toBe('/tell/sw.js');
      await site.start();
      expect(errors).toEqual([]);
    } finally {
      await close();
    }
  });

  it.concurrent('Tell 8 updates only when asked, keeps its record, and clears away only its own old version', async () => {
    const { site, page, errors, close } = await phone(engine, SITE);
    try {
      await six.open(page, site.url);
      await installed(page, '/tell/');
      await eight.open(page, site.url);
      await installed(page, '/tell/decide/');
      await page.reload();
      await eight.settle(page, 'Replace my headphones', 'keep them');
      const [settled, before] = [await eight.record(page), await caches(page)];

      // Half published, with the new worker beside the old page: that isn't taken in.
      site.folder = HALF_NEWER;
      expect(await look(page, '/tell/decide/')).toBe('nothing new');
      site.folder = NEWER_EIGHT;
      expect(await look(page, '/tell/decide/')).toBe('waiting');
      await page.getByText('A new version is ready.').waitFor();
      await page.reload();
      expect(await page.title()).toBe('Tell Decide');
      await page.getByRole('button', { name: 'Use it now' }).click();
      await page.waitForFunction(() => document.title === 'Newer Tell Decide');
      await eight.find(page, 'headphones', 'Keep them.');
      expect(await eight.record(page)).toBe(settled);
      expect(await page.getByText('A new version').count()).toBe(0);
      expect(await caches(page)).toEqual(['tell-decide@newer', ...before.filter((name) => !name.startsWith('tell-decide@'))].sort());

      await site.stop();
      await six.open(page, site.url);
      await site.start();
      expect(errors).toEqual([]);
    } finally {
      await close();
    }
  });

  it.concurrent('a new worker for Tell 6 leaves Tell 8 working offline', async () => {
    const { site, page, errors, close } = await phone(engine, SITE);
    try {
      await eight.open(page, site.url);
      await installed(page, '/tell/decide/');
      await eight.settle(page, 'Replace my headphones', 'keep them');
      await six.open(page, site.url);
      await installed(page, '/tell/');
      await page.reload();
      const before = await caches(page);
      site.folder = NEWER_SIX;
      expect(await look(page, '/tell/')).toBe('waiting');
      await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Reload' }).click()]);
      await page.locator('#round-title').waitFor();
      expect(await caches(page)).toEqual(before);
      await site.stop();
      await eight.open(page, site.url);
      await eight.find(page, 'headphones', 'Keep them.');
      await site.start();
      expect(errors).toEqual([]);
    } finally {
      await close();
    }
  });

  it.concurrent('neither app accepts, changes or deletes the other’s record', async () => {
    const { site, page, errors, close } = await phone(engine, SITE);
    const asked: string[] = [];
    page.on('dialog', (d) => {
      asked.push(d.message());
      void d.accept();
    });
    const saved = async (name: string) => {
      const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name }).click()]);
      return { name: download.suggestedFilename(), mimeType: 'application/json', buffer: readFileSync(await download.path()) };
    };
    try {
      await six.open(page, site.url);
      await playRound(page);
      await next(page);
      await eight.open(page, site.url);
      await eight.settle(page, 'Replace my headphones', 'keep them');
      const [played, settled] = [await six.record(page), await eight.record(page)];
      const same = async () => expect([await six.record(page), await eight.record(page)]).toEqual([played, settled]);

      await page.goto(`${site.url}decide/#/else`);
      const from8 = await saved('Save a copy');
      await page.goto(`${site.url}#/about`);
      const from6 = await saved('Export a backup');
      expect([from6.name, from8.name]).toEqual([expect.stringMatching(/^tell-backup-/), expect.stringMatching(/^tell-decide-/)]);

      await page.getByLabel('Backup file').setInputFiles(from8);
      await page.locator('.notice[role=status]').waitFor();
      await same();
      await page.goto(`${site.url}decide/#/else`);
      await page.locator('input[type=file]').setInputFiles(from6);
      await page.getByText('it belongs to the other Tell, the game').waitFor();
      await same();
      expect(asked).toEqual([]);

      // Each app's most drastic button reaches only its own record.
      await page.goto(`${site.url}#/about`);
      await page.getByRole('button', { name: 'Delete everything' }).click();
      await page.waitForFunction(() => !localStorage.getItem('tell')?.includes('"plays":[{'));
      expect(await eight.record(page)).toBe(settled);
      await page.getByLabel('Backup file').setInputFiles(from6);
      await page.getByText('Restored.').waitFor();
      const restored = await six.record(page);
      await page.goto(`${site.url}decide/#/else`);
      await page.getByRole('link', { name: 'Replace my headphones' }).click();
      await page.getByRole('button', { name: 'Delete' }).click();
      await page.waitForFunction(() => !localStorage.getItem('tell-decide')!.includes('headphones'));
      await page.goto(`${site.url}decide/#/else`);
      await page.locator('input[type=file]').setInputFiles(from8);
      await page.getByText('Restored.').waitFor();
      expect(await eight.record(page)).toBe(settled);
      expect(await six.record(page)).toBe(restored);
      expect(errors).toEqual([]);
    } finally {
      await close();
    }
  });
});
