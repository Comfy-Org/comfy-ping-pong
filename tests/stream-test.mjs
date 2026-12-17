// Stream mode (?stream=1): the game plays itself, for a screen nobody's holding. It goes straight in with no
// start screen, the character starts in the building's lobby and walks out along the water (no elevator, no office),
// the computer plays bocce against itself, what's recently been built is shown beside the walk as a before and an
// after with their dates, and every so often "Recently changed" has the whole screen. Along the top of the walk is a
// line that says what this is, and in its corner a round map with the walker in the middle; both go while "Recently
// changed" has the screen. Nothing on the screen says which building it is (no address, in the overlays, the feed
// or the street's own signs), and nothing's shown of upstairs. Nothing reaches it from the
// keyboard or the mouse, nothing's asked of any other site, and when the walker's stopped it finds another way or
// cuts to the next stop. A page that's loaded again (because a new build is being served, say) carries on from the
// stop it had got to, and a new feed is shown with no reload at all. Then: the files it reads being missing or
// broken, and the game without ?stream=1 being just as it was.
//
//   node tests/stream-test.mjs [--url=…] [--skip=files,tour,bocce,loop,update,broken,normal] [--shots] [--w=1920] [--h=1080]
//
// --shots saves a few pictures of it into --out (screenshots/).
// Everything runs at ?pace=brisk (the walker sprints, stops are short, bocce is one frame, the screen changes sooner).
import { launch, tally, enter, arg, has, sleep, URL, OUT, ROOT } from './env.mjs';
import { TOUR } from '../src/stream/Tour.js';
import { STREAM_BANNER_TEXT } from '../src/stream/Overlay.js';
import { discreet, plainSign, addressed, upstairs, numbered, showable } from '../src/stream/Discreet.js';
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
/** "Wed 16 Dec, 2:55 am" */
const DATE = /^\w{3} \d{1,2} \w{3}, \d{1,2}:\d\d [ap]m$/;

// ------------------------------------------------------------------ the files it reads

const feed = read('feed.json');
const approved = read('approved.json');
if (!skip.includes('files')) {
  const bad = feed.entries.filter((e) => !e.id || !e.text?.trim() || Number.isNaN(Date.parse(e.time)) || !/^img\/[\w.-]+-(change|before)\.jpe?g$/.test(e.image) || !existsSync(path.join(ROOT, 'public/stream', e.image)));
  check(`[files] the feed has a few recent builds, each with what was done, when, and a picture that's there`, feed.entries.length >= 3 && feed.entries.length <= 10 && bad.length === 0, `${feed.entries.length} builds; bad: ${JSON.stringify(bad.map((e) => e.id))}`);
  const undated = feed.entries.filter((e) => !e.previous?.id || Number.isNaN(Date.parse(e.previous?.time)) || Date.parse(e.previous.time) > Date.parse(e.time));
  check(`[files] each has the date of what was there before, and it's no later than the change`, undated.length === 0, `undated: ${JSON.stringify(undated.map((e) => e.id))}`);
  const inside = (e, r) => Array.isArray(r) && r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= e.size[0] && r[1] + r[3] <= e.size[1] && r[2] > 100 && r[3] > 100;
  check(`[files] every picture's two views are marked, inside it, side by side (so none is shown whole, with its page's own words)`, feed.entries.every((e) => inside(e, e.before) && inside(e, e.after) && e.before[0] + e.before[2] <= e.after[0]), JSON.stringify(feed.entries.filter((e) => e.before).length) + ' marked');

  // No address, anywhere in the feed: not the building's, and not any other building's number.
  const raw = readFileSync(path.join(ROOT, 'public/stream/feed.json'), 'utf8');
  const said = feed.entries.map((e) => `${e.text} ${e.image} ${e.place ?? ''}`);
  const found = [/201\s*Spear/i.exec(raw)?.[0], /\b\d+\s+Spear\b/i.exec(raw)?.[0], /\b\d+\s+(Howard|Steuart|Main|Market|Mission)\s+(St|Street)\b/i.exec(raw)?.[0], /\bone\s+market\b/i.exec(raw)?.[0], ...said.map((t) => addressed(t))].filter(Boolean);
  check(`[files] no "201 Spear" in feed.json, and no building's number in front of a street ("<number> Spear")`, found.length === 0 && feed.entries.every((e) => discreet(e.text) === e.text), JSON.stringify(found));
  // Nothing from upstairs: the 17th floor, the office, the ping pong room, the inside of the elevator.
  const UP = /\b17th\b|seventeenth|\boffices?\b|ping[\s-]?pong|table[\s-]tennis|game[\s-]?room|\belevators?\b|\blift\s+(cab|car|interior)\b|upstairs|rooftop|conference|workspace/i;
  const up = feed.entries.filter((e) => UP.test(`${e.text} ${e.image}`) || upstairs(e.text) || !['street', 'lobby'].includes(e.place) || !showable(e));
  check(`[files] no build of the office in feed.json (17th floor, office, ping pong room, elevator interior): each is the street's or the lobby's`, up.length === 0 && feed.entries.length > 0, JSON.stringify(up.map((e) => `${e.id} ${e.place}: ${e.text}`)));
  const carries = feed.entries.filter((e) => numbered(e.text));
  check(`[files] and none of something that has the building's number on it (the mat, the canopy's address, a plate)`, carries.length === 0, JSON.stringify(carries.map((e) => e.text)));

  // The rules themselves (src/stream/Discreet.js).
  const rules = [
    [discreet('Match the honed limestone and fine joints in the 201 Spear lobby'), 'Match the honed limestone and fine joints in the lobby'],
    [discreet('Straighten the 201 Spear paving, drain and granite border along the curb'), 'Straighten the paving, drain and granite border along the curb'],
    [discreet('Place the two parked scooters beside the sedan at 201 Spear'), 'Place the two parked scooters beside the sedan at the lobby'],
    [discreet('201 Spear St: polish the brass'), 'The lobby: polish the brass'],
    [discreet('Match the smoked glass of 211 Main through the window'), 'Match the smoked glass of Main St through the window'],
    [discreet('Fit the white hydrant along the One Market curb'), 'Fit the white hydrant along the Market St curb'],
    [discreet('Extend the Pier 39 boardwalk to Pier Market'), 'Extend the Pier 39 boardwalk to Pier Market'],
    [discreet('Model the Pier 39 Market awning'), 'Model the Pier 39 Market awning'],
    [plainSign('201 SPEAR'), 'SPEAR'],
    [plainSign('201'), ''],
    [plainSign('201 TENANT LOUNGE'), 'TENANT LOUNGE'],
    [plainSign('88    THE TOWERS AT RINCON    88'), 'THE TOWERS AT RINCON'],
    [plainSign('155'), ''],
    [plainSign('188 The Embarcadero'), 'The Embarcadero'],
    [plainSign('PIER 39'), 'PIER 39'],
    [plainSign('39'), '39'],
    [plainSign('1008'), '1008'],
    [plainSign('1   Main Prison / Cellhouse'), '1   Main Prison / Cellhouse'],
    [plainSign('S P E A R'), 'S P E A R'],
    [addressed('Outside 201 Spear'), '201'],
    [addressed('the door of 88 Howard'), '88 Howard'],
    [addressed('Rincon Hill to Pier 39'), ''],
    [addressed(STREAM_BANNER_TEXT), ''],
    [!!upstairs('Match 17th-floor reception and corridor seating'), true],
    [!!upstairs('Fit the ping pong room lights'), true],
    [!!upstairs('Match the brushed steel inside the elevator'), true],
    [!!upstairs('Fit the poster wall at the office corridor turn'), true],
    [!!upstairs('Fit the low bound charcoal runner along the lift bank'), false],
    [!!upstairs('Model the recessed Spear tree wells and broken lower bark'), false],
    [showable({ text: 'Hang the lanterns along Pier 7', place: 'street' }), true],
    [showable({ text: 'Hang the lanterns along Pier 7', place: 'office' }), false],
    [showable({ text: 'Match the raised canopy address' }), false],
  ];
  const wrong = rules.filter(([got, want]) => got !== want);
  check(`[files] the rules: an address is taken out of a line and off a sign (pier and streetcar numbers stay), and upstairs is known by its words`, wrong.length === 0, JSON.stringify(wrong));
  // (Only Matt approves: the stream's copy of the list has nothing the queue's "Approved" section hasn't.)
  const queue = path.join(homedir(), 'codex-watch/idea-queue.md');
  const listed = existsSync(queue) ? [.../^## Approved[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(readFileSync(queue, 'utf8'))?.[1].matchAll(/^- (SF-\d+): /gm) ?? []].map((m) => m[1]) : null;
  check(`[files] approved.json has only what's under Approved in the idea queue`, Array.isArray(approved) && (listed ? approved.every((a) => listed.includes(a.id)) && approved.length === listed.length : approved.length === 0), `approved.json ${JSON.stringify(approved.map((a) => a.id))}, queue ${JSON.stringify(listed)}`);
  const stops = TOUR.map((s) => s.id);
  check(
    `[files] the walk is lobby to lobby by the street: no elevator, no office, bocce on the way`,
    stops[0] === 'lobby' && stops.at(-1) === 'spear-door' && new Set(stops).size === stops.length && TOUR.every((s) => (Array.isArray(s.at) && s.at.length === 2) || s.at === 'bocce') && TOUR.every((s) => !s.act || s.act === 'bocce') && TOUR.some((s) => s.act === 'bocce') && !stops.some((id) => /lift|elevator|office|table|reception|lounge|kitchen|roof|floor|upstairs/.test(id)),
    `${stops.length} stops, ${stops[0]} … ${stops.at(-1)}`,
  );
  const names = TOUR.map((t) => t.name).filter(Boolean);
  const odd = names.filter((n) => addressed(n) || upstairs(n) || (/\d/.test(n) && !/^Pier \d+$/.test(n)));
  check(`[files] the map's names for the stops are plain ones (Lobby, Spear St, Bocce courts, Ferry Building, Pier 39): never a building's number`, names.length >= 30 && odd.length === 0 && ['Lobby', 'Spear St', 'Howard St', 'Bocce courts', 'Ferry Building', 'Pier 39'].every((n) => names.includes(n)), JSON.stringify(odd));
  check(`[files] the banner's words are in one constant, with no address in them`, STREAM_BANNER_TEXT === 'San Francisco, rebuilt live by AI, one detail at a time · Rincon Hill to Pier 39' && !addressed(STREAM_BANNER_TEXT), STREAM_BANNER_TEXT);
  check(`[files] the haiku are gone`, !existsSync(path.join(ROOT, 'public/stream/haiku.json')) && !existsSync(path.join(ROOT, 'scripts/haiku-check.mjs')), '');
}

// ------------------------------------------------------------------ a page

const browser = await launch();

/**
 * The game at `query`, watched from its first moment: whether the start screen's menu was ever shown, what was
 * asked for, and anything that went wrong. `routes`: files to answer with something else ({ pattern: reply, or a
 * function that makes one }). `keep`: what's in localStorage before the page first loads.
 */
async function open(query, { routes = {}, w = W, h = H, keep = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  const asked = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e).slice(0, 200)}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text().slice(0, 200)}`));
  page.on('request', (r) => asked.push(r.url()));
  for (const [pattern, reply] of Object.entries(routes)) await page.route(pattern, (route) => route.fulfill(typeof reply === 'function' ? reply() : reply));
  await page.addInitScript((keep) => {
    if (keep && !sessionStorage.getItem('kept')) {
      for (const [k, v] of Object.entries(keep)) localStorage.setItem(k, v);
      sessionStorage.setItem('kept', '1');
    }
    window.__seen = { menu: 0, back: 0, said: '', worlds: {}, rides: 0 };
    // (Every piece of text painted on a canvas, as it's painted: the street's signs are, and the map's names.)
    window.__drawn = new Set();
    for (const C of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) {
      if (!C) continue;
      for (const name of ['fillText', 'strokeText']) {
        const draw = C.prototype[name];
        C.prototype[name] = function (text, ...rest) {
          if (window.__drawn.size < 20000) window.__drawn.add(String(text));
          return draw.call(this, text, ...rest);
        };
      }
    }
    const look = () => {
      // (Where the walk is, each frame it's on the screen. Before that the loading card is up, and the game's 'office'
      // is only the name it starts with: nothing of it is fetched. A ride is the elevator having the walker.)
      const ex = window.game?.explore;
      const on = window.stream && window.stream.state && window.stream.state !== 'starting';
      if (ex && on) {
        window.__seen.worlds[ex.world] = (window.__seen.worlds[ex.world] ?? 0) + 1;
        if (ex.cinematic) window.__seen.rides++;
      }
      if (document.querySelector('.lobby .card.menu')) window.__seen.menu++;
      const back = document.querySelector('.lobby [data-a=back]');
      if (back && back.offsetParent) window.__seen.back++;
      const said = document.querySelector('.lobby .card')?.textContent.trim();
      if (said) window.__seen.said = said.slice(0, 80);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, keep);
  await page.goto(URL + (query ? `?${query}` : ''));
  return { ctx, page, errors, asked };
}

/** Waits for the stream to be going. */
const going = (page) => page.waitForFunction(() => window.stream && window.game && !game.curtain && !!stream.stop && stream.state !== 'starting' && stream.state !== 'cut', null, { timeout: 180000 });

/** What the stream's doing, and what's on the screen. */
const look = (page) =>
  page.evaluate(() => {
    const s = window.stream;
    const g = window.game;
    const ex = g.explore;
    const w = g.players[g.localSide].walk;
    const shown = (e) => !!e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
    const box = (e) => {
      if (!shown(e)) return null;
      const r = e.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height };
    };
    const px = (e) => (e ? parseFloat(getComputedStyle(e).fontSize) : 0);
    /** A build as it's drawn in `root` (the panel, or the whole screen). */
    const build = (root) => {
      const q = (sel) => root?.querySelector(sel);
      const all = (sel) => [...(root?.querySelectorAll(sel) ?? [])];
      return {
        box: box(root),
        ink: root ? +getComputedStyle(root).opacity : 0,
        in: !!q('.so-build')?.classList.contains('in'),
        title: q('.so-title')?.textContent ?? '',
        what: q('.so-what')?.textContent ?? '',
        prints: all('.so-print').map((p) => ({ kind: p.className.replace('so-print', '').trim(), mat: box(p.querySelector('.so-mat')) })),
        dates: all('.so-date').map((d) => ({ tag: d.querySelector('b')?.textContent ?? '', when: d.querySelector('time')?.textContent ?? '', box: box(d) })),
        type: { title: px(q('.so-title')), date: px(q('.so-date')), what: px(q('.so-what')) },
      };
    };
    const next = document.querySelector('.so-next');
    /** There to be seen: laid out, and not put away. */
    const seen = (e) => shown(e) && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.05;
    const strip = document.querySelector('.so-banner');
    const corner = document.querySelector('.so-map');
    return {
      banner: { box: box(strip), seen: seen(strip), text: strip?.textContent ?? '', type: px(strip?.querySelector('p')), line: strip?.querySelector('p')?.getBoundingClientRect().right ?? 0 },
      map: { ...JSON.parse(JSON.stringify(s.map.state)), box: box(corner), seen: seen(corner), round: corner ? getComputedStyle(corner).borderTopLeftRadius : '', tab: corner?.querySelector('.so-north')?.textContent ?? '' },
      yaw: w?.yaw ?? 0,
      worlds: Object.keys(window.__seen?.worlds ?? {}),
      rides: window.__seen?.rides ?? 0,
      state: s.state,
      stop: s.stop?.id,
      index: s.index,
      lap: s.lap,
      resumed: s.resumed,
      waiting: s.build.waiting,
      build: { ...s.build },
      shows: window.__shows ?? [],
      lens: g.camera.fov,
      stats: { ...s.stats, errors: [...s.stats.errors], log: s.stats.log.slice(-6) },
      where: s.where,
      world: ex.world,
      active: ex.active,
      at: w ? [w.pos.x, w.pos.z] : null,
      speed: w?.speed ?? 0,
      looked: performance.now() - ex._lastLook,
      o: JSON.parse(JSON.stringify(s.overlay.state)),
      side: build(document.querySelector('.so-side')),
      show: build(document.querySelector('.so-show')),
      next: { shown: shown(next), text: next?.textContent ?? '' },
      canvas: box(g.renderer.domElement),
      board: box(document.querySelector('.bocce')),
      old: document.querySelectorAll('.so-verse, .so-line, .so-place').length,
      hud: Object.fromEntries(['.hud .help', '.hud .explore-help', '.hud .prompt', '.hud .status', '.hud .hints-tip', '.narration', '.touch-ui', '.lobby'].map((sel) => [sel, shown(document.querySelector(sel))])),
      body: document.body.className,
      frames: document.querySelectorAll('iframe, video').length,
      keys: ex.keys.size,
      lock: !!document.pointerLockElement,
      kept: localStorage.getItem('stream-walk'),
      mark: window.__mark ?? null,
    };
  });

/** What the map's canvas has on it: how much of it is drawn on, how many colours, and whether its middle is the arrow's pale fog. */
const mapInk = (page) =>
  page.evaluate(() => {
    const c = document.querySelector('.so-map canvas');
    if (!c?.width) return null;
    const n = c.width;
    const d = c.getContext('2d').getImageData(0, 0, n, n).data;
    let drawn = 0;
    const colours = new Set();
    for (let i = 0; i < d.length; i += 4 * 7) {
      if (d[i + 3] > 200) drawn++;
      colours.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4},${d[i + 3] >> 6}`);
    }
    const mid = (Math.floor(n / 2) * n + Math.floor(n / 2)) * 4;
    return { size: n, drawn: drawn / (d.length / 28), colours: colours.size, middle: [d[mid], d[mid + 1], d[mid + 2], d[mid + 3]] };
  });
/** Every word on the screen: the page's own text, what's been painted on any canvas, and what the loading card said. */
const words = (page) => page.evaluate(() => ({ page: document.body.innerText, drawn: [...window.__drawn], said: window.__seen.said, title: document.title, hush: window.__hush?.changed ?? null }));
/**
 * A door number on a sign (written out here, apart from the stream's own rule): the building's, three figures and
 * nothing else, a number in front of a street, or the same number either side of a name. A pier's number, a
 * streetcar's four figures and the "1   Main Prison" of a map's key are none of them.
 */
const DOORS = [/\b201\b/, /^\s*\d{3}\s*$/, /\b\d{2,5} (?:the )?(?:spear|howard|steuart|main|market|mission|folsom|beale|fremont|embarcadero)\b/i, /^\s*(\d{1,5})\s.*\s\1\s*$/, /\bone\s+market\b/i];
const door = (t) => DOORS.map((d) => d.exec(t)?.[0]).find(Boolean) ?? '';
/** The addresses in them (there should be none). */
const addresses = (w) => [...[...w.page.split('\n'), w.said].map((t) => [addressed(t), t]), ...w.drawn.map((t) => [door(t), t])].filter(([found]) => found).map(([found, t]) => `${found.trim()} (in "${t.trim().slice(0, 60)}")`);
/** The arrow's heading on the map, from the walker's own (Explore's yaw is 0 along +z, and the street's frame is turned 44° from north). */
const compass = (yaw) => ((180 - (yaw * 180) / Math.PI + 44) % 360 + 360) % 360;
const turn = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

const until = async (page, test, seconds, every = 250) => {
  const end = Date.now() + seconds * 1000;
  let s;
  for (;;) {
    s = await look(page);
    if (test(s) || Date.now() > end) return s;
    await sleep(every);
  }
};
const shot = (page, n, label) => SHOTS && page.screenshot({ path: path.join(OUT, `stream-brisk-${W}x${H}_${n}-${label}.jpg`), type: 'jpeg', quality: 88 });
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const near = (a, b, by) => Math.abs(a - b) <= by;
const outside = (asked) => asked.filter((u) => !u.startsWith(ORIGIN) && !/^(data|blob):/.test(u));
const fine = (errors) => errors.filter((e) => !/Failed to load resource/.test(e));
const json = (body) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
const gone = { status: 404, contentType: 'text/plain', body: 'Not found' };
const order = (id) => TOUR.findIndex((s) => s.id === id);

// ------------------------------------------------------------------ the walk, from the lobby

if (!skip.includes('tour')) {
  const t = await open('stream=1&pace=brisk', { keep: { start: 'office', character: 'deep' } });
  const { page } = t;
  await going(page);
  // (What has the whole screen, and when, is written down as it happens: nothing's missed between two looks.)
  await page.evaluate(() => {
    window.__shows = [];
    let was = '';
    let round = -1;
    const tick = () => {
      const show = stream.overlay.state.show;
      const now = show ? `${show.id} ${show.n}` : '';
      if (now && now !== was) {
        if (show.n === 1) round++;
        window.__shows.push({ id: show.id, n: show.n, of: show.of, round, state: stream.state, stop: stream.stop?.id });
      }
      was = now;
      requestAnimationFrame(tick);
    };
    tick();
  });
  let s = await look(page);
  const seen = await page.evaluate(() => ({ ...window.__seen, start: localStorage.getItem('start'), character: localStorage.getItem('character'), url: location.search, name: game.players[game.localSide].def.name }));
  check(`[tour] straight in: no start screen, no Back on the loading card`, seen.menu === 0 && seen.back === 0 && !s.hud['.lobby'] && /Setting out from the lobby/.test(seen.said) && !addressed(seen.said), JSON.stringify(seen));
  check(`[tour] it begins in the building's lobby`, s.stop === 'lobby' && s.resumed === '' && s.world === 'lobby' && s.where?.zone === 'lobby' && s.at && dist(s.at, [6.0, 7.4]) < 2.5 && s.stats.cuts === 1 && s.stats.stops === 0, JSON.stringify({ stop: s.stop, where: s.where, at: s.at?.map((v) => +v.toFixed(1)), cuts: s.stats.cuts }));
  check(`[tour] your own choices aren't touched, and the address still says stream`, seen.start === 'office' && seen.character === 'deep' && /stream=1/.test(seen.url) && seen.name === 'Matt', JSON.stringify(seen));
  check(`[tour] prompts, help and touch controls are put away`, /\bstream\b/.test(s.body) && !/\btouch\b/.test(s.body) && Object.values(s.hud).every((v) => !v), JSON.stringify(s.hud));
  await sleep(1200);
  await shot(page, 1, 'lobby');

  // What's recently been built, beside the walk.
  s = await until(page, (x) => x.o.build && x.side.in && x.side.prints.length === 2 && x.side.prints.every((p) => p.mat), 30);
  const entry = feed.entries[s.o.build?.index ?? -1];
  const side = s.side;
  check(`[tour] the panel is the right-hand third of the screen, top to bottom, and the game draws itself in the rest`, !!side.box && near(side.box.x, (W * 2) / 3, 2) && near(side.box.w, W / 3, 2) && near(side.box.h, H, 1) && near(s.canvas.w, (W * 2) / 3, 2) && near(s.canvas.x, 0, 1) && near(s.canvas.h, H, 1) && /\bstream-side\b/.test(s.body) && s.lens > 50, JSON.stringify({ side: side.box, canvas: s.canvas, lens: s.lens }));
  const [before, after] = side.prints;
  check(
    `[tour] in it: "Recently changed", the before above the after, both large`,
    side.title === 'Recently changed' && before?.kind === 'before' && after?.kind === 'after' && before.mat.y + before.mat.h <= after.mat.y && [before, after].every((p) => p.mat.h >= H * 0.13 && p.mat.w >= (W / 3) * 0.3 && (p.mat.h >= H * 0.27 || p.mat.w >= (W / 3) * 0.85) && p.mat.x >= side.box.x && p.mat.x + p.mat.w <= W),
    JSON.stringify({ title: side.title, prints: side.prints }),
  );
  check(
    `[tour] the date under each, and what was done`,
    !!entry && side.what === entry.text && s.o.build.id === entry.id && side.dates.length === 2 && side.dates[0].tag === 'before' && side.dates[1].tag === 'after' && side.dates.every((d) => DATE.test(d.when)) && side.dates[0].when === s.o.build.before && side.dates[1].when === s.o.build.after && side.dates[0].box.y >= before.mat.y + before.mat.h - 1 && side.dates[0].box.y < after.mat.y && side.dates[1].box.y >= after.mat.y + after.mat.h - 1,
    JSON.stringify({ what: side.what, dates: side.dates.map((d) => `${d.tag} ${d.when}`) }),
  );
  // (Watched on a phone held upright, a 1920-wide picture is about 400 wide: 0.02 of the width is 38px here and 8px there.)
  const foot = side.dates.length && side.what ? await page.evaluate(() => document.querySelector('.so-side .so-what').getBoundingClientRect().bottom) : Infinity;
  check(`[tour] the words are big enough to read on a phone, and it all fits`, side.type.date >= W * 0.02 && side.type.what >= W * 0.022 && side.type.title >= W * 0.026 && foot <= H - 8 && side.box.y + side.box.h <= H && side.dates.every((d) => d.box.x + d.box.w <= W - 8), JSON.stringify(side.type));
  check(`[tour] no haiku, and no place name, anywhere`, s.old === 0 && !t.asked.some((u) => /haiku/.test(u)), `${s.old} of the old overlay's elements`);
  check(`[tour] no "Up next" while nothing's approved`, approved.length ? s.next.shown : !s.next.shown && s.next.text === '', JSON.stringify(s.next));

  // Along the top of the walk: what this is.
  const strip = s.banner;
  check(
    `[tour] a slim strip along the top of the walk says what this is, in one line that fits, clear of the panel`,
    strip.seen && strip.text === STREAM_BANNER_TEXT && near(strip.box.x, 0, 1) && near(strip.box.y, 0, 1) && near(strip.box.w, (W * 2) / 3, 2) && strip.box.h >= H * 0.04 && strip.box.h <= H * 0.075 && strip.type >= W * 0.014 && strip.type < side.type.title && strip.line <= strip.box.x + strip.box.w - 8 && strip.box.x + strip.box.w <= side.box.x + 1,
    JSON.stringify(strip),
  );
  // In its bottom left corner: the map.
  let chart = s.map;
  let ink = await mapInk(page);
  check(
    `[tour] a round map sits in the bottom left corner of the walk, about 300px across at 1080p, clear of the panel and the strip`,
    chart.seen && !!chart.box && near(chart.box.w, chart.box.h, 1) && chart.box.w >= W * 0.146 && chart.box.w <= W * 0.167 && chart.box.x >= 8 && chart.box.x <= W * 0.04 && chart.box.y + chart.box.h <= H - 8 && chart.box.y + chart.box.h >= H * 0.95 && chart.box.x + chart.box.w <= side.box.x - W * 0.3 && chart.box.y >= strip.box.y + strip.box.h + H * 0.3 && chart.round === '50%' && chart.tab === 'N' && chart.north === 'up' && chart.span >= 100 && chart.span <= 260,
    JSON.stringify({ box: chart.box, round: chart.round, tab: chart.tab, north: chart.north, span: chart.span, seen: chart.seen }),
  );
  check(
    `[tour] it's drawn from the game's own ground, with the walker an arrow in the middle of it, where the walker is`,
    !!ink && ink.drawn > 0.03 && ink.drawn < 0.9 && ink.colours >= 4 && ink.middle[0] > 180 && ink.middle[1] > 180 && ink.middle[3] > 200 && dist([chart.x, chart.z], s.at) < 1 && chart.kept >= 1 && chart.drawn > 5,
    JSON.stringify({ ink, at: [chart.x, chart.z], walker: s.at }),
  );

  // It walks: out of the doors and down the street.
  const first = s;
  s = await until(page, (x) => x.stats.stops >= 1 && x.state === 'walking' && x.speed > 1 && x.where?.zone !== 'lobby' && dist(x.at, first.at) > 4, 60, 100);
  check(`[tour] the walker walks out of the lobby into the street, and the camera's being turned for it`, s.stats.stops >= 1 && s.speed > 1 && s.looked < 200 && dist(s.at, first.at) > 4 && s.where?.zone !== 'lobby' && s.stats.cuts === 1, JSON.stringify({ stops: s.stats.stops, moved: +dist(s.at, first.at).toFixed(1), speed: +s.speed.toFixed(1), looked: Math.round(s.looked), stop: s.stop, zone: s.where?.zone }));
  await shot(page, 2, 'street');
  // The map goes with it: the arrow is where the walker is, pointing the way the walker faces; the way round is a line on it, and the stops have their names.
  chart = s.map;
  const named = TOUR.map((t) => t.name).filter(Boolean);
  check(`[tour] on the map the arrow moves with the walker, and points the way it's facing (north is up)`, chart.seen && dist([chart.x, chart.z], s.at) < 1.5 && dist([chart.x, chart.z], [first.map.x, first.map.z]) > 3 && turn(chart.heading, compass(s.yaw)) < 3 && chart.north === 'up', JSON.stringify({ at: [chart.x, chart.z], walker: s.at, heading: Math.round(chart.heading), facing: Math.round(compass(s.yaw)) }));
  s = await until(page, (x) => x.map.legs >= 3 && x.map.labels.length >= 1 && x.state === 'walking', 30, 100);
  chart = s.map;
  check(`[tour] the way round is on it (found ahead of the walker), and the stops by their plain names, the one being walked to among them`, chart.legs >= 3 && chart.labels.length >= 1 && chart.labels.every((n) => named.includes(n) && !addressed(n)) && chart.target === (TOUR[s.index].name ?? '') && s.stats.planned >= 3, JSON.stringify({ legs: chart.legs, labels: chart.labels, target: chart.target, stop: s.stop }));
  const facing = s;
  let shownWords = await words(page);
  check(`[tour] nothing on the screen has an address in it: not the page, not the loading card, not a sign painted in the street`, addresses(shownWords).length === 0 && shownWords.page.includes(STREAM_BANNER_TEXT) && !/201/.test(shownWords.title), JSON.stringify(addresses(shownWords).slice(0, 5)));
  check(`[tour] the street's own signs are painted without the door number (the game tried to paint it; the stream didn't let it)`, Array.isArray(shownWords.hush) && shownWords.hush.some(([was]) => /201/.test(was)) && shownWords.hush.every(([, now]) => !addressed(now)) && !shownWords.drawn.some((t) => /\b201\b/.test(t)) && shownWords.drawn.some((t) => /PIER/.test(t)), JSON.stringify({ changed: shownWords.hush?.slice(0, 8), left: shownWords.drawn.filter((t) => /\b201\b/.test(t)) }));

  // "Recently changed" takes the whole screen, goes through a few builds, and gives the walk back.
  s = await until(page, (x) => !!x.o.show && x.show.in && x.show.ink > 0.95 && x.show.prints.length === 2, 60, 100);
  const [left, right] = s.show.prints;
  check(`[tour] "Recently changed" takes the whole screen when the walker reaches a stop`, s.state === 'showing' && !!s.show.box && near(s.show.box.x, 0, 1) && near(s.show.box.y, 0, 1) && near(s.show.box.w, W, 1) && near(s.show.box.h, H, 1) && s.show.title === 'Recently changed' && s.speed < 0.2 && s.shows[0]?.state === 'showing', JSON.stringify({ state: s.state, box: s.show.box, title: s.show.title, speed: +s.speed.toFixed(2), shows: s.shows }));
  check(
    `[tour] before on the left half and after on the right, both large`,
    left?.kind === 'before' && right?.kind === 'after' && left.mat.x + left.mat.w <= W / 2 && right.mat.x >= W / 2 && [left, right].every((p) => p.mat.w >= W * 0.2 && (p.mat.h >= H * 0.5 || p.mat.w >= W * 0.4)) && near(left.mat.w, right.mat.w, W * 0.03) && near(left.mat.x + left.mat.w / 2, W - (right.mat.x + right.mat.w / 2), W * 0.03),
    JSON.stringify(s.show.prints),
  );
  const shownEntry = feed.entries.find((e) => e.id === s.o.show.id);
  check(
    `[tour] a date under each, and the one line of what was done`,
    !!shownEntry && s.show.what === shownEntry.text && s.show.dates.length === 2 && s.show.dates[0].tag === 'before' && s.show.dates[1].tag === 'after' && s.show.dates.every((d) => DATE.test(d.when)) && s.show.dates[0].when === s.o.show.before && s.show.dates[1].when === s.o.show.after && s.show.dates[0].box.y >= left.mat.y + left.mat.h - 1 && s.show.dates[1].box.y >= right.mat.y + right.mat.h - 1 && s.show.dates[0].box.x < W / 2 && s.show.dates[1].box.x >= W / 2 && s.show.type.date >= W * 0.024 && s.show.type.what >= W * 0.027,
    JSON.stringify({ what: s.show.what, dates: s.show.dates.map((d) => `${d.tag} ${d.when}`), type: s.show.type }),
  );
  check(`[tour] while it has the screen, the strip along the top and the map are put away`, !s.banner.seen && !s.map.seen, JSON.stringify({ banner: s.banner.seen, map: s.map.seen }));
  shownWords = await words(page);
  check(`[tour] and nothing in it has an address either`, addresses(shownWords).length === 0 && shownWords.page.includes('Recently changed'), JSON.stringify(addresses(shownWords).slice(0, 5)));
  await shot(page, 3, 'recently-changed');
  s = await until(page, (x) => x.o.shows >= 1 && !x.o.show, 40, 100);
  const per = Math.min(3, feed.entries.length);
  const round = s.shows.filter((x) => x.round === 0);
  check(`[tour] it goes through the newest few builds, one after another`, round.map((x) => x.id).join() === feed.entries.slice(0, per).map((e) => e.id).join() && round.every((x, i) => x.n === i + 1 && x.of === per), JSON.stringify(round));
  s = await until(page, (x) => !x.show.box && x.state !== 'showing' && x.speed > 1, 30, 100);
  check(`[tour] then it's back to the walk, the strip and the map with it`, !s.show.box && s.o.show === null && s.stats.shows === 1 && s.o.shows === 1 && s.state !== 'showing' && s.speed > 1 && !!s.side.box && s.banner.seen && s.map.seen, JSON.stringify({ state: s.state, shows: s.stats.shows, speed: +s.speed.toFixed(1), banner: s.banner.seen, map: s.map.seen }));
  // (Round a corner or two since: the arrow has turned with the walker.)
  s = await until(page, (x) => x.state === 'walking' && x.speed > 1 && turn(compass(x.yaw), compass(facing.yaw)) > 25, 60, 100);
  check(`[tour] and the arrow turns as the walker does`, turn(compass(s.yaw), compass(facing.yaw)) > 25 && turn(s.map.heading, compass(s.yaw)) < 3 && turn(s.map.heading, facing.map.heading) > 20, JSON.stringify({ was: Math.round(facing.map.heading), now: Math.round(s.map.heading), facing: Math.round(compass(s.yaw)) }));
  // (The panel goes round the builds by itself meanwhile.)
  s = await until(page, (x) => x.o.build && x.o.build.id !== first.o.build.id && x.side.in, 15, 100);
  check(`[tour] and the panel beside it goes round the builds too`, s.o.build && s.o.build.id !== first.o.build.id && s.o.builds === feed.entries.length && s.side.what === s.o.build.text, JSON.stringify({ was: first.o.build.id, now: s.o.build?.id }));

  // Nobody's playing: keys, clicks and the wheel go nowhere.
  await page.keyboard.down('KeyA');
  await page.keyboard.press('KeyH');
  await page.keyboard.press('KeyP');
  await page.mouse.click(W / 3, H / 2);
  await page.mouse.wheel(0, 400);
  await sleep(300);
  s = await look(page);
  await page.keyboard.up('KeyA');
  check(`[tour] keys, clicks and the wheel don't reach the game`, s.keys === 0 && !s.lock && !/hints-off/.test(s.body), JSON.stringify({ keys: s.keys, lock: s.lock, body: s.body }));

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
  // (If that stop was the courts, there's a frame of bocce first.)
  s = await until(page, (x) => x.stats.stops > was.stats.stops && x.stop !== was.stop && x.state === 'walking' && x.speed > 1, 240);
  check(`[tour] and the walk goes on from there`, s.stats.stops > was.stats.stops && s.stop !== was.stop && s.speed > 1 && s.stats.walked > 50, JSON.stringify({ stops: s.stats.stops, was: was.stats.stops, walked: Math.round(s.stats.walked), stop: s.stop, state: s.state }));

  // "Recently changed" has come round again meanwhile, or soon does.
  if (feed.entries.length > 3) {
    s = await until(page, (x) => x.shows.some((y) => y.round === 1), 90, 100);
    check(`[tour] the next time "Recently changed" comes, it carries on with the builds after those`, s.shows.find((y) => y.round === 1)?.id === feed.entries[3].id, JSON.stringify({ shows: s.shows.map((y) => `${y.round}:${y.id}`), want: feed.entries[3].id }));
    s = await until(page, (x) => !x.o.show && x.state !== 'showing', 40);
  }

  check(`[tour] it never left the street: no elevator, no office (not for a frame, and not fetched), no video, nothing from another site`, s.world === 'lobby' && s.worlds.join() === 'lobby' && s.rides === 0 && !t.asked.some((u) => /\/assets\/office\/office\.glb|purz|youtube/i.test(u)) && s.frames === 0 && outside(t.asked).length === 0 && !('rides' in s.stats) && !('pingpong' in s.stats), JSON.stringify({ world: s.world, worlds: s.worlds, rides: s.rides, frames: s.frames, outside: outside(t.asked).slice(0, 3), office: t.asked.filter((u) => /office/.test(u)).slice(0, 2) }));
  s = await until(page, (x) => x.map.legs === TOUR.length, 60);
  check(`[tour] by now the map has the whole way round, lobby to lobby`, s.map.legs === TOUR.length && s.stats.planned >= TOUR.length, `${s.map.legs} of ${TOUR.length} legs`);
  check(`[tour] nothing went wrong on the way`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 5)));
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
            const r = b.panel.getBoundingClientRect();
            if (r.width) seen.board = [r.left, r.width];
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
  check(`[bocce] ?from=bocce begins at the courts, and there's a frame of bocce, the computer throwing for both sides`, s.state === 'bocce' && s.resumed === '' && game.played === 1 && game.turns.includes(0) && game.turns.includes(1) && game.mine >= 1 && game.thrown >= 4 && game.phases.includes('frameEnd'), JSON.stringify(game));
  check(`[bocce] the board says who's throwing, and nobody's told to press anything`, game.name === 'Matt' && !game.hint, JSON.stringify({ name: game.name, hint: game.hint }));
  check(`[bocce] the score is over the middle of the walk, not under the panel, and below the strip along the top`, !!game.board && near(game.board[0] + game.board[1] / 2, W / 3, W * 0.02) && game.board[0] + game.board[1] < (W * 2) / 3 && !!s.board && !!s.banner.box && s.board.y >= s.banner.box.y + s.banner.box.h, JSON.stringify({ board: game.board, y: s.board?.y, strip: s.banner.box?.h }));
  check(`[bocce] the map stays, with the courts on it`, s.map.seen && dist([s.map.x, s.map.z], s.at ?? [s.map.x, s.map.z]) < 12 && s.map.target === 'Bocce courts', JSON.stringify({ seen: s.map.seen, at: [s.map.x, s.map.z], target: s.map.target }));
  await shot(page, 4, 'bocce');
  s = await until(page, (x) => x.active && x.state === 'walking' && x.stop !== 'bocce', 60);
  const after = await page.evaluate(() => ({ play: !!game.bocce.play, auto: game.bocce.auto }));
  check(`[bocce] then it leaves the court and walks on toward the Ferry Building`, s.active && s.stop === 'harry-bridges' && !after.play && !after.auto, JSON.stringify({ stop: s.stop, state: s.state, ...after }));
  check(`[bocce] nothing went wrong`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 5)));
  await t.ctx.close();
}

// ------------------------------------------------------------------ round again

if (!skip.includes('loop')) {
  const t = await open('stream=1&pace=brisk&from=back-howard', { w: 1280, h: 720 });
  const { page } = t;
  await going(page);
  let s = await until(page, (x) => x.lap === 1 && x.stop === 'lobby' && (x.state === 'lingering' || x.state === 'showing'), 120);
  check(`[loop] the walk ends back in the lobby`, s.lap === 1 && s.stop === 'lobby' && s.where?.zone === 'lobby' && dist(s.at, [6.0, 7.4]) < 2.5 && s.stats.cuts === 1 && s.world === 'lobby', JSON.stringify({ lap: s.lap, stop: s.stop, where: s.where, cuts: s.stats.cuts, log: s.stats.log }));
  s = await until(page, (x) => x.lap === 1 && order(x.stop) >= 2 && x.where?.zone !== 'lobby' && x.state === 'walking', 90);
  check(`[loop] and sets out again from there, never having gone upstairs`, s.lap === 1 && order(s.stop) >= 2 && s.where?.zone !== 'lobby' && s.stats.cuts === 1 && s.worlds.join() === 'lobby' && s.rides === 0 && !t.asked.some((u) => /\/assets\/office\/office\.glb/.test(u)), JSON.stringify({ lap: s.lap, stop: s.stop, zone: s.where?.zone, cuts: s.stats.cuts, worlds: s.worlds }));
  check(`[loop] at 720p the strip and the map are the same picture, smaller`, s.banner.seen && near(s.banner.box.w, (1280 * 2) / 3, 2) && s.banner.line <= s.banner.box.w - 5 && s.map.seen && s.map.box.w >= 1280 * 0.146 && s.map.box.w <= 1280 * 0.167 && s.map.box.x + s.map.box.w < (1280 * 2) / 3, JSON.stringify({ banner: s.banner.box, map: s.map.box }));
  check(`[loop] nothing went wrong, nothing from another site`, fine(t.errors).length === 0 && s.stats.errors.length === 0 && outside(t.asked).length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors, ...outside(t.asked)].slice(0, 5)));
  await t.ctx.close();
}

// ------------------------------------------------------------------ carrying on: a new build, a page loaded again, a new feed

if (!skip.includes('update')) {
  // A new build of the game is being served: it's loaded at the next stop, and the walk carries on from that stop.
  let t = await open('stream=1&pace=brisk', { w: 1280, h: 720 });
  let { page } = t;
  await going(page);
  let s = await until(page, (x) => x.stats.stops >= 3 && x.state === 'walking', 90);
  const was = s;
  check(`[update] the stop the walk has got to is kept as it goes`, !!s.kept && order(JSON.parse(s.kept).stop) >= 2 && Date.now() - JSON.parse(s.kept).time < 60000, String(s.kept));
  // (The page asks for its own address to see what's being served: that's answered with another build's page, until the page itself
  // is loaded again. The asking is done from here, not by the page's own timer, so it's known how many times it's been asked.)
  await page.evaluate(() => clearInterval(stream._asking));
  let faking = true;
  let loads = 0;
  await page.route(
    (url) => url.origin === ORIGIN && url.pathname === new globalThis.URL(URL).pathname,
    (route) => {
      if (route.request().resourceType() === 'document') {
        faking = false;
        loads++;
      }
      return faking ? route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>A new build</title><div id="app"></div><script type="module" crossorigin src="/assets/index-NEWBUILD.js"></script>' }) : route.continue();
    },
  );
  await page.route('**/assets/index-NEWBUILD.js', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await page.evaluate(() => (window.__mark = 'before the new build'));
  const once = await page.evaluate(() => stream.checkBuild());
  s = await look(page);
  const still = s.mark === 'before the new build' && loads === 0;
  const twice = await page.evaluate(() => stream.checkBuild());
  check(`[update] a new build being served is noticed (once it's been seen twice), and nothing's loaded yet`, once === false && twice === true && still, JSON.stringify({ once, twice, still }));
  // It's loaded when the walker next reaches a stop.
  const end = Date.now() + 90000;
  let last = was;
  while (loads === 0 && Date.now() < end) {
    last = await look(page).catch(() => last);
    await sleep(100);
  }
  await page.waitForLoadState('domcontentloaded').catch(() => {});
  await going(page);
  s = await look(page);
  const said = await page.evaluate(() => window.__seen.said);
  const resumedAt = TOUR[order(s.resumed)];
  check(`[update] the page is loaded again when the walker reaches a stop`, loads === 1 && s.mark === null && last.mark === 'before the new build' && last.stats.stops >= was.stats.stops && order(s.resumed) >= order(JSON.parse(was.kept).stop), JSON.stringify({ loads, resumed: s.resumed, lastStop: last.stop, lastState: last.state }));
  check(
    `[update] and the walk carries on from that stop, not from the lobby`,
    !!resumedAt && s.resumed !== 'lobby' && order(s.resumed) >= 3 && [0, 1].includes(order(s.stop) - order(s.resumed)) && s.lap === 0 && s.stats.cuts === 1 && Array.isArray(resumedAt.at) && dist(s.at, resumedAt.at) < 30 && s.where?.zone !== 'lobby' && /Picking the walk back up/.test(said),
    JSON.stringify({ resumed: s.resumed, stop: s.stop, at: s.at?.map((v) => +v.toFixed(1)), spot: resumedAt?.at, said, log: s.stats.log }),
  );
  await page.evaluate(() => (window.__mark = 'after'));
  s = await until(page, (x) => x.stats.stops >= 2, 60);
  s = await until(page, (x) => !!x.build.served, 15); // (it asks by itself, every three seconds at this pace: the build that's served is the one it is)
  await sleep(4000);
  s = await look(page);
  check(`[update] it goes on round from there, and isn't loaded again`, s.stats.stops >= 2 && order(s.stop) > order(s.resumed) && s.mark === 'after' && loads === 1 && !s.waiting && !!s.build.mine && s.build.served === s.build.mine && fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify({ stops: s.stats.stops, stop: s.stop, mark: s.mark, loads, errors: [...fine(t.errors), ...s.stats.errors].slice(0, 3) }));
  await t.ctx.close();

  // A page that's opened a minute after it was last walking carries on; one that's opened hours after starts in the lobby.
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, keep: { 'stream-walk': JSON.stringify({ stop: 'pier-39', lap: 2, time: Date.now() - 60e3 }) } });
  await going(t.page);
  s = await look(t.page);
  check(`[update] opened again a minute later: on from the stop that was kept, the lap too`, s.resumed === 'pier-39' && s.stop === 'pier-39' && s.lap === 2 && dist(s.at, TOUR[order('pier-39')].at) < 30 && s.stats.cuts === 1, JSON.stringify({ resumed: s.resumed, stop: s.stop, lap: s.lap, at: s.at?.map((v) => +v.toFixed(0)) }));
  await t.ctx.close();
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, keep: { 'stream-walk': JSON.stringify({ stop: 'pier-39', lap: 2, time: Date.now() - 3 * 3600e3 }) } });
  await going(t.page);
  s = await look(t.page);
  check(`[update] opened hours later: from the lobby`, s.resumed === '' && s.stop === 'lobby' && s.lap === 0 && s.where?.zone === 'lobby', JSON.stringify({ resumed: s.resumed, stop: s.stop, lap: s.lap, zone: s.where?.zone }));
  await t.ctx.close();

  // A new feed is shown where the old one was, with no reload.
  const older = { ...feed, entries: feed.entries.slice(1) };
  const made = { id: 'fffffff', time: new Date(Date.now() - 5 * 60e3).toISOString(), previous: { id: feed.entries[0].id, time: feed.entries[0].time }, text: 'Hang the lanterns along Pier 7', image: feed.entries[0].image, size: feed.entries[0].size, before: feed.entries[0].before, after: feed.entries[0].after };
  let serving = json(older);
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': () => serving } });
  page = t.page;
  await going(page);
  s = await until(page, (x) => x.o.build && x.side.in, 30);
  const loadsBefore = s.o.loads;
  check(`[update] the feed as it is at first`, s.o.builds === older.entries.length && older.entries.some((e) => e.id === s.o.build.id) && s.o.build.id !== 'fffffff', JSON.stringify({ builds: s.o.builds, id: s.o.build?.id }));
  await page.evaluate(() => (window.__mark = 'same page'));
  serving = json({ ...feed, entries: [made, ...feed.entries.slice(1)] });
  s = await until(page, (x) => x.o.build?.id === 'fffffff' && x.side.in && x.side.what === made.text, 30, 100);
  check(`[update] a new build in the feed is in the panel within a few seconds, with no reload`, s.o.build?.id === 'fffffff' && s.side.what === made.text && s.o.build.index === 0 && s.o.builds === feed.entries.length && s.o.loads > loadsBefore && s.mark === 'same page' && DATE.test(s.side.dates[0]?.when) && DATE.test(s.side.dates[1]?.when), JSON.stringify({ id: s.o.build?.id, what: s.side.what, builds: s.o.builds, loads: s.o.loads, mark: s.mark }));
  s = await until(page, (x) => x.o.show?.id === 'fffffff' && x.show.in, 90, 100);
  check(`[update] and "Recently changed" begins with it the next time`, s.o.show?.id === 'fffffff' && s.o.show.n === 1 && s.show.what === made.text && s.mark === 'same page', JSON.stringify({ show: s.o.show, what: s.show.what }));
  // (The site not answering for a while leaves what's showing as it is.)
  serving = { status: 503, contentType: 'text/plain', body: 'Busy' };
  const n = s.o.loads;
  s = await until(page, (x) => x.o.loads >= n + 2, 30);
  check(`[update] the feed not answering leaves the builds as they are`, s.o.loads >= n + 2 && s.o.builds === feed.entries.length && !!s.side.box && s.mark === 'same page' && s.stats.errors.length === 0, JSON.stringify({ loads: s.o.loads, builds: s.o.builds }));
  await t.ctx.close();
}

// ------------------------------------------------------------------ its files missing, broken, or odd

if (!skip.includes('broken')) {
  let t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': gone, '**/stream/approved.json': { status: 200, contentType: 'text/html', body: '<!doctype html><p>hello' } } });
  await going(t.page);
  await sleep(4000);
  let s = await until(t.page, (x) => x.stats.stops >= 2, 60);
  check(`[broken] no feed: no panel, the walk has the whole screen, and it goes on`, !s.side.box && !s.show.box && s.o.builds === 0 && !s.o.side && !/\bstream-side\b/.test(s.body) && near(s.canvas.w, 1280, 1) && s.stats.stops >= 2 && s.stats.shows === 0 && !s.next.shown, JSON.stringify({ side: s.side.box, canvas: s.canvas, stops: s.stats.stops }));
  check(`[broken] and nothing's thrown`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 5)));
  await t.ctx.close();

  // A feed whose first picture is missing, with an entry that says nothing, one without its views marked or its
  // earlier date, and rubbish; and an idea approved.
  const real = feed.entries[0];
  const odd = { entries: [{ ...real, id: 'nopic', image: 'img/not-there-change.jpg' }, { id: 'notext', time: real.time, image: real.image }, { ...real, id: 'whole', before: null, after: null, previous: undefined }, null, 7] };
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': json(odd), '**/stream/img/not-there-change.jpg': gone, '**/stream/approved.json': json([{ id: 'SF-99', title: 'Sea lions on the floats at Pier 39' }, { id: 'SF-98' }]) } });
  await going(t.page);
  s = await until(t.page, (x) => x.side.in && x.o.builds === 1 && x.side.prints.length === 1, 40);
  const whole = s.side.prints[0];
  check(
    `[broken] a build whose picture is missing is passed over; one without its views marked is shown whole, a date line for each half`,
    s.o.builds === 1 && s.o.build?.id === 'whole' && s.side.what === real.text && whole?.kind === 'whole' && !!whole.mat && whole.mat.w > 300 && s.side.dates.length === 2 && s.side.dates[0].tag === 'before' && s.side.dates[0].when === '' && s.side.dates[1].tag === 'after' && DATE.test(s.side.dates[1].when),
    JSON.stringify({ builds: s.o.builds, id: s.o.build?.id, prints: s.side.prints, dates: s.side.dates.map((d) => `${d.tag} ${d.when}`) }),
  );
  check(`[broken] an approved idea shows as "Up next" at the foot of the panel (text only), and it all still fits`, s.next.shown && s.next.text === 'Up next: Sea lions on the floats at Pier 39' && s.side.box.h <= 720, JSON.stringify(s.next));
  check(`[broken] and nothing's thrown`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 5)));
  await t.ctx.close();

  // A feed written by somebody else: builds of the office in it (said to be, or just by their words), an address in
  // what was done, something with the building's number on it, and an idea with an address.
  const lines = { office: 'Match the walnut table setting to the walkthrough', words: 'Fit the 17th-floor ping pong room lights', lift: 'Match the brushed steel inside the elevator', number: 'Model the raised canopy address and glass lip', street: 'Polish the brass pulls at 201 Spear', other: 'Reflect the skyline in the glass of 211 Main' };
  const mixed = { entries: [{ ...real, id: 'aaaaaa1', text: lines.office, place: 'office' }, { ...real, id: 'aaaaaa2', text: lines.words }, { ...real, id: 'aaaaaa3', text: lines.lift, place: 'lobby' }, { ...real, id: 'aaaaaa4', text: lines.number }, { ...real, id: 'bbbbbb1', text: lines.street, place: 'lobby' }, { ...real, id: 'bbbbbb2', text: lines.other }] };
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': json(mixed), '**/stream/approved.json': json([{ id: 'SF-97', title: 'A sandwich board outside 201 Spear St' }]) } });
  await going(t.page);
  const texts = new Set();
  const end = Date.now() + 45000;
  let showed = 0;
  while (Date.now() < end && !(texts.size >= 2 && showed >= 2)) {
    s = await look(t.page);
    for (const what of [s.side.what, s.show.what]) if (what) texts.add(what);
    if (s.o.show) showed = Math.max(showed, s.o.show.n);
    await sleep(120);
  }
  const mixedWords = await words(t.page);
  check(
    `[broken] a feed with office builds in it: they're never shown (by where they are, or by their words), beside the walk or over it`,
    s.o.builds === 2 && texts.size === 2 && showed >= 2 && ![...texts].some((x) => upstairs(x) || numbered(x) || [lines.office, lines.words, lines.lift, lines.number].includes(x)),
    JSON.stringify({ builds: s.o.builds, showed, texts: [...texts] }),
  );
  check(
    `[broken] and what was done is shown without the address that was in it; "Up next" too`,
    texts.has('Polish the brass pulls at the lobby') && texts.has('Reflect the skyline in the glass of Main St') && s.next.text === 'Up next: A sandwich board outside the lobby' && addresses(mixedWords).length === 0 && s.stats.errors.length === 0,
    JSON.stringify({ texts: [...texts], next: s.next.text, addresses: addresses(mixedWords).slice(0, 4) }),
  );
  await t.ctx.close();

  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': json({ entries: [] }), '**/stream/approved.json': json([]) } });
  await going(t.page);
  await sleep(2500);
  s = await look(t.page);
  check(`[broken] an empty feed: no panel, nothing over the walk`, !s.side.box && !s.show.box && !s.next.shown && near(s.canvas.w, 1280, 1) && fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify({ side: s.side.box, canvas: s.canvas }));
  check(`[broken] the strip then runs the whole width of the walk, and the map is still in its corner`, s.banner.seen && near(s.banner.box.w, 1280, 2) && s.banner.text === STREAM_BANNER_TEXT && s.map.seen && s.map.box.x < 1280 * 0.04 && s.map.box.y + s.map.box.h > 720 * 0.95, JSON.stringify({ banner: s.banner.box, map: s.map.box }));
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
    kept: localStorage.getItem('stream-walk'),
    wide: game.renderer.domElement.getBoundingClientRect().width,
    lens: game.camera.fov,
    hush: typeof window.__hush,
    signs: [...window.__drawn].filter((t) => /\b201\b/.test(t)),
    map: !!document.querySelector('.so-map, .so-banner'),
  }));
  check(`[normal] without ?stream=1: the start screen, your choice remembered, and no stream`, n.menu > 0 && n.stream === 'undefined' && n.game === 'undefined' && !/\bstream\b/.test(n.body) && !n.over && n.start === 'street' && n.kept === null, JSON.stringify(n));
  check(`[normal] the game has the whole window and its own lens; the TV and the narrator are there, and bocce is yours to throw`, n.wide === 1280 && n.lens === 50 && n.tv === 'function' && n.narrator && n.auto === false, JSON.stringify(n));
  check(`[normal] none of the stream's code or files is fetched`, !t.asked.some((u) => /\/stream\/|\/Stream[-.]|stream\.css|Overlay|Tour[-.]|Nav[-.]|Minimap|Discreet/.test(u.slice(ORIGIN.length))), JSON.stringify(t.asked.filter((u) => /stream/i.test(u.slice(ORIGIN.length))).slice(0, 4)));
  check(`[normal] and the street's signs are as they were: the stream's rule about door numbers is the stream's alone`, n.hush === 'undefined' && n.signs.includes('201 SPEAR') && !n.map, JSON.stringify({ hush: n.hush, signs: n.signs }));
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
