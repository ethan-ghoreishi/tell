import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { TestProject } from 'vitest/node';

const ROOT = resolve(import.meta.dirname, '../..');

declare module 'vitest' {
  export interface ProvidedContext {
    site: string;
  }
}

/** The whole site as it ships, both apps, built once by the commands `npm run build` runs, in a folder of its own. */
export default function setup({ provide }: TestProject) {
  const site = mkdtempSync(join(tmpdir(), 'tell-site-'));
  const vite = (...args: string[]) =>
    execFileSync(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'build', '--logLevel', 'error', '--emptyOutDir', ...args], {
      cwd: ROOT,
      env: { ...process.env, NODE_ENV: 'production' },
      stdio: 'inherit',
    });
  vite('--outDir', site);
  vite('--config', 'decide/vite.config.ts', '--outDir', join(site, 'decide'));
  provide('site', site);
  return () => rmSync(site, { recursive: true, force: true });
}
