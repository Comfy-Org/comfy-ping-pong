// What every check here shares: a browser, where the game is, where screenshots go.
//
//   --url=http://127.0.0.1:5173/   (or GAME_URL)   the game: `npm run dev`, or `npm run build && npm run preview`
//   --out=…/screenshots            (or SHOTS_DIR)  where screenshots are saved
//
// Playwright isn't one of the game's own packages. It's looked for next to this folder (after
// `npm i --no-save playwright`), then in PLAYWRIGHT_DIR, then in whatever `npx playwright` has
// already fetched (~/.npm/_npx).
import { createRequire } from 'node:module';
import { readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '..');
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=').slice(1).join('=') ?? d;
export const has = (k) => process.argv.includes(`--${k}`);

export const URL = arg('url', process.env.GAME_URL ?? 'http://127.0.0.1:5173/');
export const OUT = arg('out', process.env.SHOTS_DIR ?? path.join(ROOT, 'screenshots'));

function findPlaywright() {
  const places = [import.meta.url];
  if (process.env.PLAYWRIGHT_DIR) places.push(path.join(process.env.PLAYWRIGHT_DIR, 'x.js'));
  try {
    const npx = path.join(homedir(), '.npm', '_npx');
    for (const d of readdirSync(npx)) places.push(path.join(npx, d, 'node_modules', 'x.js'));
  } catch {}
  for (const from of places) {
    try {
      return createRequire(from)('playwright');
    } catch {}
  }
  throw new Error('Playwright not found: `npm i --no-save playwright`, or set PLAYWRIGHT_DIR to a node_modules folder that has it.');
}
export const { chromium } = findPlaywright();

/** Chromium with the real graphics card (the checks time frames; a software renderer says nothing about them). */
export const launch = (extra = []) => chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', ...extra] });

/** A phone's user agent: with a touch screen, the game takes it for a phone (render/Quality.js, ui/TouchControls.js). */
export const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';

/** The layouts checked: the Surface Duo open (two screens as one), upright and on its side, and a desktop window. */
export const KINDS = {
  portrait: { name: 'duo-open-portrait', w: 626, h: 890, phone: true },
  landscape: { name: 'duo-open-landscape', w: 890, h: 626, phone: true },
  desktop: { name: 'desktop', w: 1280, h: 800, phone: false },
};

export const context = (browser, kind) => {
  const K = KINDS[kind];
  return browser.newContext(K.phone ? { viewport: { width: K.w, height: K.h }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, userAgent: UA } : { viewport: { width: K.w, height: K.h }, deviceScaleFactor: 1 });
};

/** Network conditions to try a load under (Chrome's own throttle). */
export const NETS = {
  none: null,
  wifi: { offline: false, latency: 20, downloadThroughput: (30000 * 1024) / 8, uploadThroughput: (10000 * 1024) / 8 }, // 30 Mbit/s, 20 ms
  lte: { offline: false, latency: 70, downloadThroughput: (9000 * 1024) / 8, uploadThroughput: (3000 * 1024) / 8 }, // 9 Mbit/s, 70 ms
  flight: { offline: false, latency: 700, downloadThroughput: (1500 * 1024) / 8, uploadThroughput: (500 * 1024) / 8 }, // in-flight Wi-Fi: 1.5 Mbit/s, 700 ms
};

/** The world a place on the start screen is in (src/game/Places.js). */
export const WORLD = { office: 'office', street: 'lobby', bocce: 'lobby', ferry: 'lobby', pier39: 'lobby' };

/**
 * From the start screen into the game: picks `start` (a place: src/game/Places.js), presses the button, and
 * waits until you're let in: the card's gone, you're stood in the place, and nothing's holding you still.
 * `tap`: how to press (a finger on a phone; a click otherwise).
 */
export async function enter(page, { start = 'office', tap = (sel) => page.click(sel), timeout = 0 } = {}) {
  await page.waitForSelector('.lobby .card.menu', { timeout });
  await tap(`.start[data-id=${start}]`);
  await tap('[data-a=ai]');
  await page.waitForFunction((world) => window.game && !game.curtain && document.querySelector('.lobby').hidden && game.explore.active && !game.explore.cinematic && game.explore.world === world, WORLD[start], { timeout });
}

/** Passes and failures, counted and printed. `done()` prints the total and sets the exit code. */
export function tally() {
  let passed = 0, failed = 0;
  const check = (name, ok, detail = '') => {
    ok ? passed++ : failed++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
    return !!ok;
  };
  const done = () => {
    console.log(`\n${passed} passed, ${failed} failed`);
    if (failed) process.exitCode = 1;
    return { passed, failed };
  };
  return { check, done };
}
