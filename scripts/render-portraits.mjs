/**
 * Draw the start menu's character portraits from the models → public/portraits/<id>.webp.
 * Run it again after changing a model or adding a character:
 *
 *   node scripts/render-portraits.mjs      # needs Chrome; set CHROME=<path> if it isn't found
 *
 * The drawing itself is tools/portraits/portraits.js (open it through the dev server to preview:
 * http://localhost:5173/tools/portraits/index.html).
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer } from 'vite';

const root = path.resolve(import.meta.dirname, '..');
const chrome = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => p && existsSync(p));
if (!chrome) throw new Error('Chrome not found: set CHROME to its path');

// The page posts its pictures back here (see the end of portraits.js).
let finish;
const result = new Promise((resolve) => (finish = resolve));
const receive = {
  name: 'portraits',
  configureServer(s) {
    s.middlewares.use('/__portraits', async (req, res) => {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      finish(JSON.parse(Buffer.concat(chunks)));
      res.end();
    });
  },
};
const server = await createServer({
  root,
  configFile: false,
  logLevel: 'warn',
  cacheDir: 'node_modules/.vite-portraits',
  plugins: [receive],
  server: { host: '127.0.0.1', port: 5199 },
});
const profile = await mkdtemp(path.join(tmpdir(), 'portraits-'));
let browser;
let timer;
try {
  await server.listen();
  const url = `${server.resolvedUrls.local[0]}tools/portraits/index.html?save`;
  browser = spawn(chrome, ['--headless=new', `--user-data-dir=${profile}`, '--no-first-run', url], { stdio: 'ignore' });
  const timeout = new Promise((_, reject) => (timer = setTimeout(() => reject(new Error('timed out drawing the portraits')), 90000)));
  const { error, portraits } = await Promise.race([result, timeout]);
  if (error) throw new Error(error);
  const out = path.join(root, 'public/portraits');
  await mkdir(out, { recursive: true });
  for (const [id, url] of Object.entries(portraits)) {
    const bytes = Buffer.from(url.split(',')[1], 'base64');
    await writeFile(path.join(out, `${id}.webp`), bytes);
    console.log(`public/portraits/${id}.webp  ${(bytes.length / 1024).toFixed(0)} KB`);
  }
} finally {
  clearTimeout(timer);
  if (browser?.exitCode === null) {
    browser.kill();
    await once(browser, 'exit');
  }
  await server.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
