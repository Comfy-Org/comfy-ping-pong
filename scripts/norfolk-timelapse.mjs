#!/usr/bin/env node
/**
 * Norfolk's picture of the day: the same three views of ?city=norfolk, taken the same way every
 * time, so the days can be laid end to end and watched as the city's built.
 *
 *   node scripts/norfolk-timelapse.mjs               # day 0, of the commit that's checked out
 *   node scripts/norfolk-timelapse.mjs --day=3       # → timelapse/norfolk/day3-<shortsha>/
 *   node scripts/norfolk-timelapse.mjs --no-build    # what's in dist/ already
 *   node scripts/norfolk-timelapse.mjs --port=5196   # where to start looking for a free port
 *
 * It builds the game, serves the build on a port of its own (5195, or the next that's free; never
 * the stream's: SKIP), opens it in headless Chromium at 1920×1080 with the graphics card (found as
 * the checks find it: tests/env.mjs), walks in through the start screen as you would, and takes:
 *
 *   01-scope-hero.png        Scope Plaza, wide: the arena's dome on its struts, Chrysler Hall beside it
 *   02-plaza-walk.png        on the paving at eye height, with the walker in front of the arena
 *   03-aerial-overview.png   high up, looking down across the blocks OpenStreetMap gave
 *
 * into timelapse/norfolk/day<N>-<shortsha>/ (not kept in git: .gitignore), with shots.json beside
 * them saying what they're of. Where each view is taken from is the city's own business
 * (src/cities/norfolk/index.js: `shots`), and holding the camera there with nothing over the picture
 * is the scene's (src/cities/norfolk/Ground.js: photo). Those views don't move: a day's picture is
 * only worth having beside the day before's.
 *
 * Nothing's fetched from anywhere but this machine. It stops what it started, and nothing else.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import path from 'node:path';
import { build, preview } from 'vite';
import { launch, ROOT, arg, has, sleep } from '../tests/env.mjs';

/** Ports that are somebody else's, whether or not they're in use just now: the live stream's pages, and its chat service. */
const SKIP = new Set([5180, 5181, 8017, 5173, 5174]);
const SIZE = { width: 1920, height: 1080 };

const free = (port) =>
  new Promise((resolve) => {
    const s = createServer();
    s.once('error', () => resolve(false));
    s.listen(port, '127.0.0.1', () => s.close(() => resolve(true)));
  });

async function freePort(from) {
  for (let port = from; port < from + 100; port++) if (!SKIP.has(port) && (await free(port))) return port;
  throw new Error(`no free port from ${from}`);
}

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();

/** A PNG's size, from its header. */
function sizeOf(file) {
  const b = readFileSync(file);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), bytes: b.length };
}

const day = arg('day', '0');
const sha = git('rev-parse', '--short', 'HEAD');
const dirty = git('status', '--porcelain', '--untracked-files=no') !== '';
const out = path.join(ROOT, 'timelapse', 'norfolk', `day${day}-${sha}`);

process.chdir(ROOT); // (vite reads its config, and writes dist/, where it's run from)
if (!has('no-build')) {
  console.log('building…');
  await build({ logLevel: 'warn' });
}
const port = await freePort(Number(arg('port', '5195')));
const server = await preview({ logLevel: 'warn', preview: { port, strictPort: true, host: '127.0.0.1', open: false } });
const url = `http://127.0.0.1:${port}/?city=norfolk&quality=high`;
console.log(`serving the build on ${port}`);

let browser;
let failed = false;
try {
  browser = await launch();
  const context = await browser.newContext({ viewport: SIZE, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(`${e.message}`));

  await page.goto(url);
  await page.waitForSelector('.lobby .card.menu');
  await page.click('.char[data-id=matt]'); // (it's Matt who's in every day's picture)
  await page.click('[data-a=ai]');
  await page.waitForFunction(() => window.game && !game.curtain && document.querySelector('.lobby').hidden && game.explore.active && !game.explore.cinematic && game.explore.world === 'lobby', null, { timeout: 120000 });
  const { shots, stats } = await page.evaluate(() => ({ shots: game.city.shots, stats: game.explore.lobby.stats }));

  mkdirSync(out, { recursive: true });
  const taken = [];
  for (const [id, shot] of Object.entries(shots)) {
    const held = await page.evaluate((id) => game.explore.lobby.photo(id), id);
    if (!held) throw new Error(`the view "${id}" couldn't be held`);
    // The walker settles onto their feet where they've been stood, and the shadows are drawn for this view.
    await sleep(1500);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const file = path.join(out, `${shot.file}.png`);
    await page.screenshot({ path: file, type: 'png' });
    const size = sizeOf(file);
    if (size.width !== SIZE.width || size.height !== SIZE.height) throw new Error(`${shot.file}.png is ${size.width}×${size.height}, not ${SIZE.width}×${SIZE.height}`);
    taken.push({ id, file: `${shot.file}.png`, ...size, from: shot.from, to: shot.to, fov: shot.fov });
    console.log(`  ${path.relative(ROOT, file)}  ${size.width}×${size.height}, ${(size.bytes / 1024).toFixed(0)} KB`);
  }
  await page.evaluate(() => game.explore.lobby.photo(null));

  writeFileSync(path.join(out, 'shots.json'), `${JSON.stringify({ city: 'norfolk', day: Number(day), commit: sha, dirty, taken: new Date().toISOString(), size: SIZE, scene: stats, shots: taken }, null, 2)}\n`);
  if (errors.length) {
    failed = true;
    console.error(`the page said:\n  ${errors.join('\n  ')}`);
  }
  console.log(`${failed ? 'taken, with errors on the page' : 'done'}: ${path.relative(ROOT, out)}/${dirty ? '  (with changes that aren’t committed)' : ''}`);
} catch (e) {
  failed = true;
  console.error(e);
} finally {
  await browser?.close();
  await new Promise((done) => server.httpServer.close(done));
}
process.exit(failed ? 1 : 0);
