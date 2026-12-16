// Stream mode (?stream=1): the game plays itself, for a screen nobody's holding. It goes straight to the street
// with no start screen, the character walks the tour and rides the elevator, the computer plays ping pong and
// bocce against itself, a haiku and the latest build are written over the picture, nothing reaches it from the
// keyboard or the mouse, nothing's asked of any other site, and when the walker's stopped it finds another way
// or cuts to the next stop. Then: the files it reads being missing or broken, and the game without ?stream=1
// being just as it was.
//
//   node tests/stream-test.mjs [--url=…] [--skip=files,tour,bocce,down,broken,normal] [--shots] [--w=1920] [--h=1080]
//
// --shots saves a few 1920×1080 pictures of it into --out (screenshots/).
// Everything runs at ?pace=brisk (the walker sprints, stops are short, games are a couple of points).
import { launch, tally, enter, arg, has, sleep, URL, OUT, ROOT } from './env.mjs';
import { check as checkHaiku } from '../scripts/haiku-check.mjs';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

const skip = arg('skip', '').split(',');
const SHOTS = has('shots');
const W = Number(arg('w', '1920'));
const H = Number(arg('h', '1080'));
if (SHOTS) mkdirSync(OUT, { recursive: true });
const { check, done } = tally();
const ORIGIN = new globalThis.URL(URL).origin;
const read = (file) => JSON.parse(readFileSync(path.join(ROOT, 'public/stream', file), 'utf8'));

// ------------------------------------------------------------------ the files it reads

const pool = read('haiku.json');
const feed = read('feed.json');
const approved = read('approved.json');
if (!skip.includes('files')) {
  const { wrong, total } = checkHaiku(pool);
  check(`[files] every haiku is 5-7-5, and none's there twice`, wrong.length === 0, wrong.slice(0, 4).join('; ') || `${total} haiku`);
  const places = ['office', 'spear', 'bocce', 'ferry', 'embarcadero', 'pier39'];
  const sizes = Object.fromEntries(places.map((p) => [p, pool.places?.[p]?.length ?? 0]));
  check(`[files] there are 40 to 60 of them, some for each place on the walk and some for builds`, total >= 40 && total <= 60 && places.every((p) => sizes[p] >= 4) && Object.keys(pool.themes ?? {}).length >= 5 && pool.themes.detail?.length >= 2, JSON.stringify({ total, ...sizes, themes: Object.keys(pool.themes ?? {}).length }));
  const bad = feed.entries.filter((e) => !e.id || !e.text?.trim() || Number.isNaN(Date.parse(e.time)) || !/^img\/[\w.-]+-change\.jpe?g$/.test(e.image) || !existsSync(path.join(ROOT, 'public/stream', e.image)));
  check(`[files] the feed has a few recent builds, each with what was done, when, and a picture that's there`, feed.entries.length >= 1 && feed.entries.length <= 10 && bad.length === 0, `${feed.entries.length} builds; bad: ${JSON.stringify(bad.map((e) => e.id))}`);
  const inside = (e, r) => !r || (r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= e.size[0] && r[1] + r[3] <= e.size[1] && r[2] > 100 && r[3] > 100);
  check(`[files] where a picture's two views are marked, they're inside it, side by side`, feed.entries.every((e) => inside(e, e.before) && inside(e, e.after) && (!e.before || e.before[0] + e.before[2] <= e.after[0])), JSON.stringify(feed.entries.filter((e) => e.before).length) + ' marked');
  check(`[files] every build names a kind of haiku there is`, feed.entries.every((e) => e.themes?.some((t) => pool.themes?.[t]?.length)), JSON.stringify(feed.entries.map((e) => e.themes?.[0])));
  // (Only Matt approves: the stream's copy of the list has nothing the queue's "Approved" section hasn't.)
  const queue = path.join(homedir(), 'codex-watch/idea-queue.md');
  const listed = existsSync(queue) ? [.../^## Approved[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(readFileSync(queue, 'utf8'))?.[1].matchAll(/^- (SF-\d+): /gm) ?? []].map((m) => m[1]) : null;
  check(`[files] approved.json has only what's under Approved in the idea queue`, Array.isArray(approved) && (listed ? approved.every((a) => listed.includes(a.id)) && approved.length === listed.length : approved.length === 0), `approved.json ${JSON.stringify(approved.map((a) => a.id))}, queue ${JSON.stringify(listed)}`);
}

// ------------------------------------------------------------------ a page

const browser = await launch();

/**
 * The game at `query`, watched from its first moment: whether the start screen's menu was ever shown, what was
 * asked for, and anything that went wrong. `routes`: files to answer with something else ({ pattern: reply }).
 */
async function open(query, { routes = {}, w = W, h = H, keep = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  const asked = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e).slice(0, 200)}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text().slice(0, 200)}`));
  page.on('request', (r) => asked.push(r.url()));
  for (const [pattern, reply] of Object.entries(routes)) await page.route(pattern, (route) => route.fulfill(reply));
  await page.addInitScript((keep) => {
    if (keep && !sessionStorage.getItem('kept')) {
      for (const [k, v] of Object.entries(keep)) localStorage.setItem(k, v);
      sessionStorage.setItem('kept', '1');
    }
    window.__seen = { menu: 0, back: 0 };
    const look = () => {
      if (document.querySelector('.lobby .card.menu')) window.__seen.menu++;
      const back = document.querySelector('.lobby [data-a=back]');
      if (back && back.offsetParent) window.__seen.back++;
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, keep);
  await page.goto(URL + (query ? `?${query}` : ''));
  return { ctx, page, errors, asked };
}

/** Waits for the stream to be going. */
const going = (page) => page.waitForFunction(() => window.stream && window.game && !game.curtain && !!stream.stop, null, { timeout: 180000 });

/** What the stream's doing, and what's on the screen. */
const look = (page) =>
  page.evaluate(() => {
    const s = window.stream;
    const g = window.game;
    const ex = g.explore;
    const w = g.players[g.localSide].walk;
    const shown = (sel) => {
      const e = document.querySelector(sel);
      return !!e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
    };
    const text = (sel) => document.querySelector(sel)?.textContent ?? '';
    return {
      state: s.state,
      stop: s.stop?.id,
      index: s.index,
      lap: s.lap,
      stats: { ...s.stats, errors: [...s.stats.errors], log: s.stats.log.slice(-6) },
      where: s.where,
      world: ex.world,
      active: ex.active,
      at: w ? [w.pos.x, w.pos.z] : null,
      speed: w?.speed ?? 0,
      looked: performance.now() - ex._lastLook,
      o: JSON.parse(JSON.stringify(s.overlay.state)),
      lines: [...document.querySelectorAll('.so-line')].map((e) => e.textContent),
      lineInk: [...document.querySelectorAll('.so-line')].map((e) => +getComputedStyle(e).opacity),
      place: text('.so-place'),
      build: { shown: shown('.so-build'), in: document.querySelector('.so-build')?.classList.contains('in'), what: text('.so-what'), when: text('.so-when'), prints: document.querySelectorAll('.so-print').length, chips: [...document.querySelectorAll('.so-print b')].map((e) => e.textContent), wide: document.querySelector('.so-print')?.getBoundingClientRect().width ?? 0, next: shown('.so-next'), nextText: text('.so-next') },
      hud: Object.fromEntries(['.hud .help', '.hud .explore-help', '.hud .prompt', '.hud .status', '.hud .hints-tip', '.narration', '.touch-ui', '.lobby'].map((sel) => [sel, shown(sel)])),
      body: document.body.className,
      frames: document.querySelectorAll('iframe, video').length,
      demo: g.demo,
      score: [...g.match.score],
      keys: ex.keys.size,
      lock: !!document.pointerLockElement,
    };
  });

const until = async (page, test, seconds, every = 250) => {
  const end = Date.now() + seconds * 1000;
  let s;
  for (;;) {
    s = await look(page);
    if (test(s) || Date.now() > end) return s;
    await sleep(every);
  }
};
const shot = (page, n, label) => SHOTS && page.screenshot({ path: path.join(OUT, `stream-${W}x${H}_${n}-${label}.jpg`), type: 'jpeg', quality: 88 });
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const outside = (asked) => asked.filter((u) => !u.startsWith(ORIGIN) && !/^(data|blob):/.test(u));
const fine = (errors) => errors.filter((e) => !/Failed to load resource/.test(e));

// ------------------------------------------------------------------ the tour, from the top

if (!skip.includes('tour')) {
  const t = await open('stream=1&pace=brisk', { keep: { start: 'office', character: 'deep' } });
  const { page } = t;
  await going(page);
  let s = await look(page);
  const seen = await page.evaluate(() => ({ ...window.__seen, start: localStorage.getItem('start'), character: localStorage.getItem('character'), url: location.search, name: game.players[game.localSide].def.name }));
  check(`[tour] straight to Spear St: no start screen, no Back on the loading card`, seen.menu === 0 && seen.back === 0 && s.world === 'lobby' && s.at && dist(s.at, [5.6, 12.3]) < 12 && !s.hud['.lobby'], JSON.stringify({ ...seen, world: s.world, at: s.at?.map((v) => +v.toFixed(1)) }));
  check(`[tour] nothing's remembered from it, and the address still says stream`, seen.start === 'office' && seen.character === 'deep' && /stream=1/.test(seen.url) && seen.name === 'Matt', JSON.stringify(seen));
  check(`[tour] the office isn't fetched for a start on the street`, !t.asked.some((u) => /\/assets\/office\/office\.glb/.test(u)), `${t.asked.length} requests`);
  check(`[tour] prompts, help and touch controls are put away`, /\bstream\b/.test(s.body) && !/\btouch\b/.test(s.body) && Object.values(s.hud).every((v) => !v), JSON.stringify(s.hud));

  // It walks.
  const first = s;
  s = await until(page, (x) => x.stats.stops >= 2 && x.state === 'walking' && x.speed > 1, 60);
  check(`[tour] the walker's walking the tour, and the camera's being turned for it`, s.stats.stops >= 2 && s.stats.walked > 5 && s.speed > 1 && s.looked < 200 && dist(s.at, first.at) > 2, JSON.stringify({ stops: s.stats.stops, walked: +s.stats.walked.toFixed(1), speed: +s.speed.toFixed(1), looked: Math.round(s.looked), stop: s.stop }));

  // Nobody's playing: keys, clicks and the wheel go nowhere.
  const before = await look(page);
  await page.keyboard.down('KeyA');
  await page.keyboard.press('KeyH');
  await page.keyboard.press('KeyP');
  await page.mouse.click(W / 2, H / 2);
  await page.mouse.wheel(0, 400);
  await sleep(300);
  s = await look(page);
  await page.keyboard.up('KeyA');
  check(`[tour] keys, clicks and the wheel don't reach the game`, s.keys === 0 && !s.lock && !/hints-off/.test(s.body) && s.demo === before.demo, JSON.stringify({ keys: s.keys, lock: s.lock, body: s.body, demo: s.demo }));

  // The words on the picture.
  s = await until(page, (x) => x.o.haiku && x.lineInk.every((v) => v > 0.95) && x.build.in, 30);
  const group = pool.places[s.o.group] ?? [];
  const mine = s.o.haiku && (s.o.haiku.theme ? pool.themes[s.o.haiku.theme] : group).some((h) => h.join('|') === s.o.haiku.lines.join('|'));
  check(`[tour] a haiku for where the walker is, three lines of it, faded in`, !!s.o.haiku && s.lines.length === 3 && s.lines.join('|') === s.o.haiku.lines.join('|') && mine && s.lineInk.every((v) => v > 0.95), JSON.stringify({ lines: s.lines, group: s.o.group, theme: s.o.haiku?.theme, ink: s.lineInk }));
  check(`[tour] and the name of the place under it`, s.place.length > 2 && s.place === s.o.place, JSON.stringify(s.place));
  const entry = feed.entries[s.o.build?.index ?? -1];
  check(`[tour] the build panel: what was built, when, and its picture`, s.build.shown && !!entry && s.build.what === entry.text && /^(Latest build,|Built) \w{3} \d{1,2} \w{3} at \d{1,2}:\d\d [ap]m$/.test(s.build.when) && s.build.wide > 100 && (entry.before ? s.build.prints === 2 && s.build.chips.join() === 'before,after' : s.build.prints === 1), JSON.stringify(s.build));
  check(`[tour] no "Up next" while nothing's approved`, approved.length ? s.build.next : !s.build.next && s.build.nextText === '', JSON.stringify({ next: s.build.next, text: s.build.nextText }));
  await shot(page, 1, 'spear-st');

  // Up in the elevator: the buttons are pressed for it, and the office is fetched on the way.
  s = await until(page, (x) => x.stats.rides >= 1 && x.world === 'office' && x.active, 200, 500);
  check(`[tour] it rides the elevator up to the office`, s.stats.rides === 1 && s.world === 'office' && s.active && s.stats.cuts === 0, JSON.stringify({ rides: s.stats.rides, world: s.world, cuts: s.stats.cuts, log: s.stats.log }));
  check(`[tour] nothing was played on the way: no video, nothing from another site`, s.frames === 0 && outside(t.asked).length === 0 && !t.asked.some((u) => /purz|youtube/i.test(u)), JSON.stringify({ frames: s.frames, outside: outside(t.asked).slice(0, 3) }));
  s = await until(page, (x) => /17th floor/.test(x.place) && x.o.group === 'office', 30);
  check(`[tour] the place and the haiku follow it there`, /17th floor/.test(s.place) && s.o.group === 'office', JSON.stringify({ place: s.place, group: s.o.group, haiku: s.o.haiku?.lines }));
  await shot(page, 2, 'office');

  // Ping pong, the computer on both sides.
  s = await until(page, (x) => x.state === 'pingpong' && x.demo && !x.active, 90);
  const playing = s;
  await sleep(2500);
  await shot(page, 3, 'ping-pong');
  s = await until(page, (x) => x.stats.pingpong >= 1 && x.active, 150, 500);
  check(`[tour] a game of ping pong against itself at the office table, then it walks on`, playing.state === 'pingpong' && playing.demo && s.stats.pingpong === 1 && s.active && !s.demo, JSON.stringify({ was: playing.state, demo: playing.demo, played: s.stats.pingpong, active: s.active, score: s.score }));

  // The words change.
  check(`[tour] the haiku and the build have each changed since`, s.o.haikus >= 2 && s.o.builds === feed.entries.length, JSON.stringify({ haikus: s.o.haikus, builds: s.o.builds }));

  // Stopped by something: it finds the way again from where it is.
  s = await until(page, (x) => x.state === 'walking' && x.speed > 1, 60);
  let was = s;
  await page.evaluate(() => stream.poke('stuck'));
  s = await until(page, (x) => x.stats.reroutes > was.stats.reroutes && x.stats.stops > was.stats.stops, 60);
  check(`[tour] stuck: it finds the way again and gets there on foot`, s.stats.reroutes === was.stats.reroutes + 1 && s.stats.stops > was.stats.stops && s.stats.cuts === was.stats.cuts, JSON.stringify({ reroutes: s.stats.reroutes, stops: s.stats.stops, cuts: s.stats.cuts, log: s.stats.log }));

  // No way there at all: a cut to the stop, and on it goes.
  s = await until(page, (x) => x.state === 'walking' && x.speed > 1, 60);
  was = s;
  const spot = await page.evaluate(() => {
    // (The route finder as it is, but finding nothing.)
    stream.__nav = stream._nav;
    stream._nav = (fine) => Object.assign(Object.create(stream.__nav(fine)), { route: () => ({ path: null, short: 0, length: 0, run: () => true }) });
    stream.poke('stuck');
    return stream._spot(stream.stop);
  });
  s = await until(page, (x) => x.stats.cuts > was.stats.cuts && x.state !== 'cut', 30, 50);
  const landed = s.at && dist(s.at, spot);
  await page.evaluate(() => (stream._nav = stream.__nav));
  check(`[tour] no way there: a cut, and the walker's stood at the stop it was going to`, s.stats.cuts === was.stats.cuts + 1 && landed < 2.5 && s.stop === was.stop, JSON.stringify({ cuts: s.stats.cuts, landed: landed && +landed.toFixed(2), stop: s.stop, was: was.stop, log: s.stats.log }));
  s = await until(page, (x) => x.stats.stops > was.stats.stops + 1 && x.state === 'walking', 90);
  check(`[tour] and the tour goes on from there`, s.stats.stops > was.stats.stops + 1, JSON.stringify({ stops: s.stats.stops, stop: s.stop, state: s.state }));

  check(`[tour] nothing went wrong on the way`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 5)));
  await t.ctx.close();
}

// ------------------------------------------------------------------ down again, from a stop upstairs

if (!skip.includes('down')) {
  // (?from= begins at a stop: here one on a floor that isn't there yet, so the office is fetched for it.)
  const t = await open('stream=1&pace=brisk&from=lounge', { w: 1280, h: 720 });
  const { page } = t;
  await going(page);
  let s = await until(page, (x) => x.world === 'office' && x.active && x.stats.stops >= 1, 200, 500);
  check(`[down] ?from=lounge begins upstairs, in the lounge`, s.world === 'office' && s.stats.cuts === 1 && /Lounge/.test(s.place), JSON.stringify({ world: s.world, cuts: s.stats.cuts, place: s.place, log: s.stats.log }));
  s = await until(page, (x) => x.stats.rides >= 1 && x.world === 'lobby' && x.active, 200, 500);
  check(`[down] it walks to the elevator and rides down to the street`, s.stats.rides === 1 && s.world === 'lobby' && s.active && s.stats.cuts === 1, JSON.stringify({ rides: s.stats.rides, world: s.world, cuts: s.stats.cuts, log: s.stats.log }));
  s = await until(page, (x) => x.stats.stops >= 4 && x.where?.zone === 'street', 90);
  check(`[down] and out through the doors onto Spear St`, s.where?.zone === 'street' && s.o.group === 'spear', JSON.stringify({ where: s.where, group: s.o.group }));
  check(`[down] nothing went wrong, nothing from another site`, fine(t.errors).length === 0 && s.stats.errors.length === 0 && outside(t.asked).length === 0 && s.frames === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors, ...outside(t.asked)].slice(0, 5)));
  await t.ctx.close();
}

// ------------------------------------------------------------------ bocce

if (!skip.includes('bocce')) {
  const t = await open('stream=1&pace=brisk&from=bocce');
  const { page } = t;
  await going(page);
  let s = await until(page, (x) => x.state === 'bocce', 60);
  // Both sides throw, and nobody's asked to.
  const game = await page.evaluate(
    () =>
      new Promise((done) => {
        const seen = { turns: new Set(), phases: new Set(), thrown: 0, mine: 0, name: '', hint: false, t0: performance.now() };
        const tick = () => {
          const b = window.game.bocce;
          const p = b.play;
          if (p) {
            seen.turns.add(p.turn);
            seen.phases.add(p.phase);
            seen.thrown = Math.max(seen.thrown, p.balls.length);
            seen.mine = Math.max(seen.mine, p.balls.filter((x) => x.side === 0).length);
            seen.name = b.panel.querySelector('.you .nm')?.textContent ?? '';
            for (const sel of ['.bocce .bc-turn', '.bocce .bc-hint']) {
              const e = document.querySelector(sel);
              if (e && getComputedStyle(e).display !== 'none' && e.textContent.trim()) seen.hint = true;
            }
          }
          if (stream.stats.bocce >= 1 || performance.now() - seen.t0 > 280000) return done({ ...seen, turns: [...seen.turns], phases: [...seen.phases], played: stream.stats.bocce, score: p?.score, left: !b.play, auto: b.auto });
          requestAnimationFrame(tick);
        };
        tick();
      }),
  );
  check(`[bocce] a frame of bocce at the courts, the computer throwing for both sides`, s.state === 'bocce' && game.played === 1 && game.turns.includes(0) && game.turns.includes(1) && game.mine >= 1 && game.thrown >= 4 && game.phases.includes('frameEnd'), JSON.stringify(game));
  check(`[bocce] the board says who's throwing, and nobody's told to press anything`, game.name === 'Matt' && !game.hint, JSON.stringify({ name: game.name, hint: game.hint }));
  await shot(page, 4, 'bocce');
  s = await until(page, (x) => x.active && x.state === 'walking' && x.stop !== 'bocce', 60);
  const after = await page.evaluate(() => ({ play: !!game.bocce.play, auto: game.bocce.auto }));
  check(`[bocce] then it leaves the court and walks on toward the Ferry Building`, s.active && s.stop === 'harry-bridges' && !after.play && !after.auto, JSON.stringify({ stop: s.stop, state: s.state, ...after }));
  s = await until(page, (x) => x.stop === 'ferry-portico' && x.o.group === 'ferry', 120, 500);
  check(`[bocce] and the haiku are the Ferry Building's once it's there`, s.o.group === 'ferry' && /Harry Bridges|Ferry/.test(s.place), JSON.stringify({ place: s.place, group: s.o.group }));
  await shot(page, 5, 'ferry-building');
  check(`[bocce] nothing went wrong`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 5)));
  // The haiku that name one spot are kept to it. (The overlay asked directly, the walker's own whereabouts held off: this page is done with.)
  const kept = await page.evaluate(() => {
    const o = stream.overlay;
    stream._where = () => {};
    let now = performance.now() / 1000;
    const draw = (place, n) => {
      o.setPlace(place, 'embarcadero');
      const got = [];
      for (let i = 0; i < n; i++) {
        o._tick((now += 1e4)); // (long after the last one, each time)
        if (!o.state.haiku.theme) got.push(o.state.haiku.lines[0]);
      }
      return got;
    };
    return { pier9: draw('Pier 9, The Embarcadero', 30), pier7: draw('Pier 7, Fishing Pier', 3), pier33: draw('Pier 33, Alcatraz Landing', 1) };
  });
  const spots = Object.keys(pool.where ?? {});
  const general = pool.places.embarcadero.map((h) => h[0]).filter((f) => !spots.includes(f));
  check(`[bocce] a haiku that names one pier isn't shown at another, and none comes straight round again`, kept.pier9.length >= 15 && kept.pier9.every((f) => general.includes(f)) && general.every((f) => kept.pier9.includes(f)) && kept.pier9.every((f, i) => f !== kept.pier9[i - 1]), JSON.stringify(kept.pier9.slice(0, 10)));
  check(`[bocce] and is the first shown when the walker gets to its own`, pool.where[kept.pier7[0]]?.includes('Pier 7') && pool.where[kept.pier7[1]]?.includes('Pier 7') && kept.pier7[0] !== kept.pier7[1] && pool.where[kept.pier33[0]]?.includes('Pier 33'), JSON.stringify({ pier7: kept.pier7, pier33: kept.pier33 }));
  await t.ctx.close();
}

// ------------------------------------------------------------------ its files missing, broken, or odd

if (!skip.includes('broken')) {
  const gone = { status: 404, contentType: 'text/plain', body: 'Not found' };
  let t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': gone, '**/stream/haiku.json': { status: 200, contentType: 'application/json', body: '{ not json' }, '**/stream/approved.json': { status: 200, contentType: 'text/html', body: '<!doctype html><p>hello' } } });
  await going(t.page);
  await sleep(4000);
  let s = await until(t.page, (x) => x.stats.stops >= 2, 60);
  check(`[broken] no feed, haiku that won't read: no build panel, no haiku, and the tour goes on`, !s.build.shown && s.lines.every((l) => l === '') && s.o.haiku === null && s.o.builds === 0 && s.stats.stops >= 2 && s.place.length > 2, JSON.stringify({ build: s.build.shown, lines: s.lines, stops: s.stats.stops, place: s.place }));
  check(`[broken] and nothing's thrown`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 5)));
  await t.ctx.close();

  // An empty feed; then one whose first picture is missing, a haiku pool with one place in it, and an idea approved.
  const real = feed.entries[0];
  const odd = { entries: [{ ...real, id: 'nopic', image: 'img/not-there-change.jpg' }, { id: 'notext', time: real.time, image: real.image }, { ...real, before: null, after: null }, null, 7] };
  const json = (body) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': json(odd), '**/stream/img/not-there-change.jpg': gone, '**/stream/haiku.json': json({ places: { ferry: [['one', 'two', 'three']], spear: 'no' }, themes: null }), '**/stream/approved.json': json([{ id: 'SF-99', title: 'Sea lions on the floats at Pier 39' }, { id: 'SF-98' }]) } });
  await going(t.page);
  s = await until(t.page, (x) => x.build.in && x.o.haiku && x.o.builds === 1, 40);
  check(`[broken] a build whose picture is missing is passed over; one without its views marked is shown whole`, s.o.builds === 1 && s.build.shown && s.build.what === real.text && s.build.prints === 1 && s.build.chips.length === 0, JSON.stringify({ builds: s.o.builds, ...s.build }));
  check(`[broken] with no haiku for this place, one from another is shown`, s.lines.join('|') === 'one|two|three', JSON.stringify(s.lines));
  check(`[broken] an approved idea shows as "Up next" (text only)`, s.build.next && s.build.nextText === 'Up next: Sea lions on the floats at Pier 39', JSON.stringify(s.build.nextText));
  check(`[broken] and nothing's thrown`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 5)));
  await t.ctx.close();

  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': json({ entries: [] }), '**/stream/approved.json': json([]) } });
  await going(t.page);
  s = await until(t.page, (x) => !!x.o.haiku, 30);
  await sleep(1500);
  s = await look(t.page);
  check(`[broken] an empty feed: the haiku's there, the build panel isn't`, !!s.o.haiku && !s.build.shown && !s.build.next && fine(t.errors).length === 0, JSON.stringify({ haiku: s.lines, build: s.build.shown }));
  await t.ctx.close();
}

// ------------------------------------------------------------------ without ?stream=1

if (!skip.includes('normal')) {
  const t = await open('', { w: 1280, h: 800 });
  const { page } = t;
  await enter(page, { start: 'street' });
  await sleep(500);
  const n = await page.evaluate(() => ({
    menu: window.__seen.menu,
    stream: typeof window.stream,
    game: typeof game.stream,
    body: document.body.className,
    tv: typeof game.tv?.update,
    narrator: !!game.narrator,
    auto: game.bocce.auto,
    over: !!document.querySelector('.stream-over, .stream-shield'),
    help: getComputedStyle(document.querySelector('.hud .explore-help') ?? document.body).display,
    start: localStorage.getItem('start'),
  }));
  check(`[normal] without ?stream=1: the start screen, your choice remembered, and no stream`, n.menu > 0 && n.stream === 'undefined' && n.game === 'undefined' && !/\bstream\b/.test(n.body) && !n.over && n.start === 'street', JSON.stringify(n));
  check(`[normal] the TV and the narrator are there, and bocce is yours to throw`, n.tv === 'function' && n.narrator && n.auto === false, JSON.stringify(n));
  check(`[normal] none of the stream's code or files is fetched`, !t.asked.some((u) => /\/stream\/|\/Stream[-.]|stream\.css|Overlay|Tour[-.]|Nav[-.]/.test(u.slice(ORIGIN.length))), JSON.stringify(t.asked.filter((u) => /stream/i.test(u.slice(ORIGIN.length))).slice(0, 4)));
  // And the keys are yours.
  const at = await page.evaluate(() => [game.players[game.localSide].walk.pos.x, game.players[game.localSide].walk.pos.z]);
  await page.keyboard.down('KeyW');
  await sleep(900);
  const held = await page.evaluate(() => game.explore.keys.has('KeyW'));
  await page.keyboard.up('KeyW');
  const now = await page.evaluate(() => [game.players[game.localSide].walk.pos.x, game.players[game.localSide].walk.pos.z]);
  check(`[normal] and W walks you`, held && dist(at, now) > 0.5, `moved ${dist(at, now).toFixed(2)} m`);
  check(`[normal] nothing went wrong`, fine(t.errors).length === 0, JSON.stringify(fine(t.errors).slice(0, 5)));
  await t.ctx.close();
}

await browser.close();
done();
