import { createReadStream, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { chromium, webkit } from 'playwright';

export type Engine = 'chromium' | 'webkit';
export const ENGINES = { chromium, webkit };

/** The phones Tell is designed for: a standard iPhone and the small iPhone SE. */
export const PHONE = { width: 390, height: 844 };
export const SMALL_PHONE = { width: 375, height: 667 };

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

/**
 * GitHub Pages, near enough: a folder under /tell/, a ten-minute browser cache, a redirect to the
 * closing slash, 404 for anything else. Change `folder` to publish a different version; `stop` it to
 * take the device offline (Playwright can't do that to a WebKit service worker).
 */
export async function serve(folder: string) {
  let server: Server;
  let port = 0;
  const site = {
    folder,
    asked: [] as string[],
    get url() {
      return `http://localhost:${port}/tell/`;
    },
    async start() {
      server = createServer((req, res) => {
        const { pathname } = new URL(req.url!, site.url);
        site.asked.push(pathname);
        const path = normalize(decodeURIComponent(pathname));
        let file = join(site.folder, path.slice('/tell'.length));
        try {
          if (!path.startsWith('/tell/')) throw new Error('outside the site');
          if (statSync(file).isDirectory()) {
            if (!path.endsWith('/')) return void res.writeHead(301, { Location: `${path}/` }).end();
            file = join(file, 'index.html');
            statSync(file);
          }
        } catch {
          return void res.writeHead(404, { 'Content-Type': 'text/html' }).end('<!doctype html><title>404</title>');
        }
        res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'max-age=600' });
        createReadStream(file).pipe(res);
      });
      await new Promise<void>((done) => server.listen(port, 'localhost', done));
      port = (server.address() as { port: number }).port;
    },
    async stop() {
      server.closeAllConnections();
      await new Promise((done) => server.close(done));
    },
  };
  await site.start();
  return site;
}
