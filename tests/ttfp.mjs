// Time to the first playable frame: from asking for the page to the first picture drawn with you
// in control of your character, at the place you chose.
//
//   node tests/ttfp.mjs --url=… [--kinds=portrait,desktop] [--starts=office,street] [--runs=3] [--cpu=4] [--net=none|wifi|lte|flight] [--json=file]
//
// The clock is the page's own (performance.now(): zero is the moment the page was asked for), read
// inside the page every frame, so a slow round trip to this script isn't in it. The start screen is
// answered the frame it appears (a player who knew what they wanted and pressed at once), so the time is the game's
// alone: a real player adds however long they look at the menu. Each run is a new browser with nothing kept:
// no files, no built shaders.
//
// "Playable" is the same question on every build this has been pointed at: the menu and its cards are gone,
// you're walking (not held by anything scripted), you're in the world you asked for, and a frame has been
// drawn since. It's then checked the hard way: a push forward has to move you.
import { writeFileSync } from 'node:fs';
import { launch, context, arg, sleep, URL, KINDS, NETS } from './env.mjs';

const kinds = arg('kinds', 'portrait,desktop').split(',');
const starts = arg('starts', 'office,street').split(',');
const RUNS = Number(arg('runs', '3'));
const NET = arg('net', 'none');
const cpuFor = (kind) => Number(arg('cpu', KINDS[kind].phone ? '4' : '1'));

/** In the page, before anything of the game's runs. */
function watch(start) {
  const office = start === 'office';
  const m = (window.__ttfp = { marks: {}, start, frames: 0 });
  const mark = (k) => (m.marks[k] ??= performance.now());
  let pressed = false;
  let playable = 0;
  performance.setResourceTimingBufferSize(5000); // (the dev server sends every module by itself: more than the 250 it keeps by default)
  const tick = () => {
    m.frames++;
    const lobby = document.querySelector('.lobby');
    const place = document.querySelector(`.start[data-id="${start}"]`);
    const go = document.querySelector('[data-a=ai]');
    if (go && place) mark('menu');
    if (go && place && !pressed) {
      pressed = true;
      // (Counted from the frame after it's first there: that one has been drawn.)
      requestAnimationFrame(() => {
        mark('pressed');
        place.click();
        document.querySelector('[data-a=ai]').click();
      });
    }
    const g = window.game;
    if (g) mark('game');
    if (g?.explore?.active) mark('walking');
    if (pressed && g && g.explore?.active && lobby?.hidden && !g.explore.cinematic && g.explore.world === (office ? 'office' : 'lobby') && g.players[g.localSide]?.walk) {
      if (!playable) mark('ready');
      if (++playable === 2) {
        mark('playable'); // (a frame has been drawn since it was ready)
        const got = performance.getEntriesByType('resource');
        m.requests = got.length;
        m.bytes = got.reduce((a, r) => a + (r.transferSize || 0), 0);
        m.body = got.reduce((a, r) => a + (r.decodedBodySize || 0), 0);
        const kb = (re) => Math.round(got.filter((r) => re.test(r.name)).reduce((a, r) => a + (r.transferSize || 0), 0) / 1024);
        m.kb = { office: kb(/\/assets\/office\//), people: kb(/\/models\//), code: kb(/\.(js|mjs|css)(\?|$)|\/node_modules\/|\/src\//), street: kb(/\/assets\/view\/|\/assets\/street\//) };
        const w = g.players[g.localSide].walk;
        m.at = [+w.pos.x.toFixed(2), +w.pos.z.toFixed(2)];
        m.model = !!g.players[g.localSide].model;
        m.standIn = ['floor', 'table', 'net'].filter((k) => g.arena?.parts?.[k]?.some((o) => o.visible && o.parent?.visible !== false)).join(',');
        return;
      }
    } else playable = 0;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

async function once(kind, start) {
  const K = KINDS[kind];
  const browser = await launch();
  try {
    const ctx = await context(browser, kind);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
    const cdp = await ctx.newCDPSession(page);
    if (cpuFor(kind) > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpuFor(kind) });
    if (NETS[NET]) {
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', NETS[NET]);
    }
    await page.addInitScript(watch, start);
    await page.goto(URL, { timeout: 0, waitUntil: 'commit' });
    await page.waitForFunction(() => window.__ttfp?.marks.playable, null, { timeout: 600000, polling: 100 });
    const m = await page.evaluate(() => window.__ttfp);
    // And is it? A push forward (the stick, or W) has to move you.
    const before = await page.evaluate(() => { const w = game.players[game.localSide].walk; return [w.pos.x, w.pos.z]; });
    if (K.phone) {
      const b = await page.locator('.tc-stick').boundingBox();
      const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
      const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([px, py]) => ({ x: px, y: py, id: 1 })) });
      await touch('touchStart', [[x, y]]);
      await touch('touchMove', [[x, y - 60]]);
      await sleep(1500);
      await touch('touchEnd', []);
    } else {
      await page.keyboard.down('KeyW');
      await sleep(1500);
      await page.keyboard.up('KeyW');
    }
    const after = await page.evaluate(() => { const w = game.players[game.localSide].walk; return [w.pos.x, w.pos.z]; });
    m.moved = +Math.hypot(after[0] - before[0], after[1] - before[1]).toFixed(2);
    m.errors = errors;
    return m;
  } finally {
    await browser.close();
  }
}

const mid = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const s = (ms) => (ms / 1000).toFixed(2);
const out = [];
console.log(`== time to first playable frame · ${URL} · net=${NET} · ${RUNS} runs each (new browser, nothing kept)`);
for (const kind of kinds)
  for (const start of starts) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) runs.push(await once(kind, start));
    const of = (k) => runs.map((r) => r.marks[k]);
    const row = {
      kind, start, cpu: cpuFor(kind), net: NET,
      menu: mid(of('menu')), pressed: mid(of('pressed')), playable: mid(of('playable')),
      afterPress: mid(runs.map((r) => r.marks.playable - r.marks.pressed)),
      all: of('playable').map((v) => Math.round(v)),
      requests: mid(runs.map((r) => r.requests)), mb: +(mid(runs.map((r) => r.bytes)) / 1048576).toFixed(2), kb: runs[0].kb,
      moved: runs.map((r) => r.moved), model: runs.every((r) => r.model), standIn: runs.map((r) => r.standIn).join('|'), at: runs[0].at,
      errors: runs.flatMap((r) => r.errors),
    };
    out.push(row);
    console.log(
      `${KINDS[kind].name.padEnd(19)} cpu×${row.cpu} ${start.padEnd(7)} start screen ${s(row.menu)} s · playable ${s(row.playable)} s (runs ${row.all.map(s).join(', ')}) · ${s(row.afterPress)} s after the press · ` +
        `${row.requests} requests, ${row.mb} MB (office ${row.kb.office} kB, people ${row.kb.people} kB, code ${row.kb.code} kB) · moved ${row.moved.join('/')} m · at ${row.at}` +
        `${row.model ? '' : ' · NO MODEL'}${row.standIn.replace(/\|/g, '') ? ` · stand-ins showing: ${row.standIn}` : ''}${row.errors.length ? ` · ERRORS ${row.errors.slice(0, 2).join(' ; ')}` : ''}`
    );
  }
if (arg('json')) writeFileSync(arg('json'), JSON.stringify(out, null, 1));
