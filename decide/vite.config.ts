/// <reference types="vitest/config" />
import { createHash } from 'node:crypto';
import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// Tell 8, a separate app at /tell/decide/ under Tell 6 at /tell/. Its version lives here because
// Tell 6 compiles the root package.json's version into its own files, which must not change.
const VERSION = '8.0.0';

// Nothing leaves the device: the shipped app may reach only its own files. GitHub Pages can't set
// headers, so the policy ships as a meta tag (build only: the dev server needs an inline preamble).
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

// The entry script of every Tell ever deployed at /tell/, oldest first (each rebuilt from its commit;
// the last also matched the live site). A device that has one installed gets that Tell's page at this
// address on its first visit, and the page asks for its own script here. See src/bridge.js.
const TELL_ENTRIES = [
  'index-QKwjIZcC.js', // 2.0.0
  'index-DNvjI_bm.js', // 3.0.0
  'index-whYNLKn4.js', // 3.0.0
  'index-BTk5aBly.js', // 3.1.0
  'index-TbiSkakD.js', // 4.0.0
  'index-BhSt8Em2.js', // 4.1.0
  'index-BVHQLyIO.js', // 4.1.0
  'index-BUku1Mwo.js', // 5.0.0
  'index-u9DWcjBO.js', // 6.0.0
];

/** What lets Tell 8 live under Tell 6's address: a way past Tell 6's worker, and an offline worker of its own. */
function besideTell(): Plugin {
  const src = join(import.meta.dirname, 'src');
  let out: string;
  return {
    name: 'beside-tell',
    apply: 'build',
    configResolved(config) {
      out = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const files = readdirSync(out, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile())
        .map((f) => join(f.parentPath, f.name).slice(out.length + 1).replaceAll('\\', '/'))
        .sort()
        .map((path) => [path, `sha256-${createHash('sha256').update(readFileSync(join(out, path))).digest('base64')}`]);
      const build = createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 12);
      const worker = readFileSync(join(src, 'sw.js'), 'utf8');
      writeFileSync(join(out, 'sw.js'), `const BUILD = ${JSON.stringify(build)};\nconst FILES = ${JSON.stringify(files)};\n${worker}`);

      const entry = readFileSync(join(out, '../index.html'), 'utf8').match(/assets\/(index-[\w-]+\.js)/)?.[1];
      if (!entry || !TELL_ENTRIES.includes(entry)) {
        throw new Error(`Tell at /tell/ now starts from ${entry ?? 'an unknown script'}: add it to TELL_ENTRIES in decide/vite.config.ts, or devices with it installed can't open Tell 8.`);
      }
      for (const name of TELL_ENTRIES) copyFileSync(join(src, 'bridge.js'), join(out, 'assets', name));
    },
  };
}

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  define: { __APP_VERSION__: JSON.stringify(VERSION) },
  // Built after Tell 6, which empties dist/ and lists what it finds there for offline use.
  build: { outDir: '../dist/decide', emptyOutDir: true },
  server: { port: 5292 },
  plugins: [
    react(),
    {
      name: 'inject-csp',
      apply: 'build',
      transformIndexHtml: () => [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
      ],
    },
    besideTell(),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    globalSetup: ['tests/build.ts'],
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
});
