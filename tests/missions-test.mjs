// What there is to find on a city's street (src/cities/shared/missions/), in the real game.
//
//   node tests/missions-test.mjs [--url=…] [--only=norfolk,stream,sf,phone,side,small,short,narrow,adapter] [--shots]
//
//   norfolk   ?city=norfolk: nothing until the welcome's had its say, then the count in the corner and the
//             first find; every point of Norfolk's pack on ground that can be walked to from the plaza, out of
//             doors, every zone and piece of the city it names there; places found by walking up to them, a
//             mission's steps, F at a spot (with the real key), the list (J), what's kept for the next visit;
//             a mission followed from its row in the list before any of it is done, kept to while another gets
//             further, and stopped; the step that's next named under the mission's name in the tracker;
//             nothing over a picture that's being taken; put away at once if the page goes on air; the second
//             set (the parts of town built out since) walked in its order, with its two Easter eggs; the third
//             (views) stood at with the camera turned away and then toward each, and the Easter egg for looking
//             into the sun held to where the scene has its sun; every race in the pack measured on the real
//             ground (can it be made at a sprint?), the lap of the dome run against its clock with the time
//             left read off the tracker, the time it took read off its line and kept, the lap run again slower
//             and then faster for a new best (each side told how it stands to the best lap there, in its
//             toast and on the tracker's line, and the best lap's times kept), and the same lap the other way;
//             the pool's two lengths followed to
//             their mark, run, and run again; the way to the nearest place that isn't found yet asked for from
//             the list, stopped, and walked to; the walk down to the river and then the one along its shore,
//             which waits for it; each mission's turn said as it comes; an Easter egg's clue, given beside it and
//             kept in the list; the places' milestones (halfway, and one left); the list opening at what was last
//             said; the mission that follows on, taken up unasked and let go of; a view's moment counted down as it's
//             held; a visit that begins with the mission the last one left under way (followed, last to get
//             somewhere, or followed on); the last find of all, said as everything found, and kept so; a clean
//             console. With --shots each view
//             is pictured as it's found (missions-view-<id>.png): look at them when what's between has changed
//   stream    ?city=norfolk&stream=1: none of it. Not on the screen, not in the page, not fetched
//   sf        San Francisco, which has no pack: none of it either, and nothing of it fetched
//   phone     a phone held upright: the count is clear of the map and the options button, and a tap opens the list
//             (a race that's run again keeps how it stands to its best with the list open: beside its clock)
//   side      the same phone on its side: the count, a mission's line and a toast are clear of the map, the options
//             button, the stick, the run button and the game's hint to drag; the open list stops short of that hint
//             while it's up, and has its room once a first drag has seen it off
//   small     an ordinary phone, upright (390 by 844: narrower than the tests' own): the same, and everything under
//             the count starts below the map's credit, which is as far across the screen there as the count's corner
//   short     that phone on its side (844 by 390): the hint to drag and the run button are both close under the
//             count's corner there: the list stops short of the one while it's up, and of the other after
//             (each of the three, before the first drag: the tallest toast under a mission's line of two rows stops
//             above the hint to drag, with what's under its name cut to the lines there's room for where it has to be)
//             (each of the three, with the list open at each of the pack's two Easter eggs that offer F: the game's
//             pill comes up over the run button, and where that's under the list, the list stops above it. Then two
//             pills at once: the list stops above both, or stands beside them where that's too little of a list; and
//             a tall toast that the two would be under stands beside them too)
//   narrow    a narrow window with a mouse and keys and no touch (400 by 720): the city's map and its credit come as
//             far across it as the count's corner, as on a narrow phone. The count stays in the corner, and the
//             mission's line, a toast and the open list all start below the map's credit; widened to 480, where
//             there's room beside the map, they're back under the count
//   adapter   (against the dev server only) the start on San Francisco's pack, handed to the same code on
//             San Francisco's own street: the one line its manifest would need, done by hand
//
// tests/missions.test.mjs is the part that needs no browser: the rules, the triggers, the privacy checks.
import { launch, tally, arg, has, sleep, context as contextFor, URL, OUT, UA } from './env.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const only = arg('only', 'norfolk,stream,sf,phone,side,small,short,narrow,adapter').split(',');
const SHOTS = has('shots');
if (SHOTS) mkdirSync(OUT, { recursive: true });
const { check, done } = tally();
const SIZE = { width: 1280, height: 800 };
/** This module's own files, as the dev server names them and as a build does (its code, its HUD and styles, and a city's pack). */
const OURS = /cities\/shared\/missions\/|\/assets\/(?:Hud|Missions|missions|norfolk|sf)-/;

const browser = await launch();

async function open(query, kind = null) {
  // (`kind`: one of the layouts the tests name (env.mjs), or a phone of a size of its own: { w, h }; or a window of
  // that size with a mouse and keys and no touch: { w, h, touch: false }.)
  const context = !kind ? await browser.newContext({ viewport: SIZE, deviceScaleFactor: 1 }) : typeof kind === 'string' ? await contextFor(browser, kind) : kind.touch === false ? await browser.newContext({ viewport: { width: kind.w, height: kind.h }, deviceScaleFactor: 2 }) : await browser.newContext({ viewport: { width: kind.w, height: kind.h }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, userAgent: UA });
  // (For the checks of the list: where it's being read from. A part's heading is held at the top of the list's window
  // from when the part's own top has gone over it until the next part's has: what can be read starts at the list's own
  // top, or a heading's height down it while one is held; and the row that's read first is the first with any of it
  // under that. That's from where things lie, with no word from the page of what it has got round to showing.
  // `__readAt` scrolls a row to `over` px above that line; `__head` says how a heading lies in its own place. `__pin`
  // says what the page shows of the heading that's held: the list is cut off a heading's height down (`cut`), and the
  // heading's words are written on the glass over the cut (the pin), with nothing behind them but the glass the whole
  // list is on, while the heading itself is unseen in its own place (`own`). And `__seen` is the list's window as it
  // would be drawn this moment, from the page as it stands: what's cut off, where each heading and the pin are, and how
  // many px of a row lie where a heading is to be seen (`through`), of a heading in its own place while the pin has
  // its words (`twice`), and of a heading where the pin is (`over`).)
  await context.addInitScript(() => {
    window.__reads = () => {
      const list = document.querySelector('.mh-list'), l = list.getBoundingClientRect();
      const head = [...list.querySelectorAll('.mh-part')].filter((p) => p.getBoundingClientRect().top < l.top - 0.5).at(-1)?.querySelector('h3') ?? null;
      const top = head ? l.top + head.getBoundingClientRect().height : l.top;
      const row = [...list.querySelectorAll('.mh-row')].find((r) => r.getBoundingClientRect().bottom > top + 1) ?? null;
      const of = row?.closest('.mh-part').querySelector('h3') ?? null;
      return { list, l, head, top, row, own: of, id: row?.dataset.id ?? null, off: row ? Math.round(row.getBoundingClientRect().top - top) : null, part: head ? head.firstChild.textContent : null, of: of ? of.firstChild.textContent : null, scrolled: Math.round(list.scrollTop) };
    };
    window.__readAt = (row, over = 0) => {
      for (let i = 0; i < 3; i++) window.__reads().list.scrollTop += row.getBoundingClientRect().top - window.__reads().top + over;
      return Math.round(row.getBoundingClientRect().top - window.__reads().top);
    };
    window.__head = (head) => {
      if (!head) return null;
      const list = document.querySelector('.mh-list'), l = list.getBoundingClientRect(), r = head.getBoundingClientRect(), s = getComputedStyle(head);
      const on = [0.08, 0.3, 0.5, 0.7, 0.92].map((f) => document.elementFromPoint(r.left + r.width * f, r.top + r.height / 2));
      return { says: head.firstChild.textContent, count: head.querySelector('span').textContent, at: Math.round(r.top - l.top), h: Math.round(r.height), inside: r.top >= l.top - 0.5 && r.bottom <= l.bottom + 0.5, onScreen: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, wide: Math.round(r.width) === Math.round(l.width),
        held: head.classList.contains('held'), seen: s.color !== 'rgba(0, 0, 0, 0)', ruled: s.backgroundImage.startsWith('linear-gradient'), place: s.position, bg: s.backgroundColor, colour: s.color, covers: on.every((e) => e === head || head.contains(e)) };
    };
    window.__pin = () => {
      const list = document.querySelector('.mh-list'), l = list.getBoundingClientRect(), pane = list.parentElement, pin = pane.querySelector('.mh-pin');
      const clip = getComputedStyle(list).clipPath, cut = clip === 'none' ? 0 : Math.round(parseFloat(clip.replace(/^inset\(/, '')) * 10) / 10;
      const glass = { pane: getComputedStyle(pane).backgroundColor, list: getComputedStyle(list).backgroundColor };
      const held = [...list.querySelectorAll('.mh-part h3.held')];
      if (!pin || pin.hidden) return { shown: false, pinned: pane.classList.contains('pinned'), cut, glass, held: held.length };
      const r = pin.getBoundingClientRect(), s = getComputedStyle(pin);
      const [name, count] = [pin.querySelector('b'), pin.querySelector('span')];
      const on = [0.08, 0.3, 0.5, 0.7, 0.92].map((f) => document.elementFromPoint(r.left + r.width * f, r.top + r.height / 2));
      // (What of the list lies where the pin is, cut off: rows, and the line at the head of the places.)
      const under = [...list.querySelectorAll('.mh-row, .mh-new')].filter((x) => ((b) => b.bottom > r.top + 1 && b.top < r.bottom - 1)(x.getBoundingClientRect())).length;
      return { shown: true, pinned: pane.classList.contains('pinned'), says: name.textContent, count: count.textContent, at: Math.round(r.top - l.top), foot: Math.round((r.bottom - l.top) * 10) / 10, cut, glass, held: held.length, under,
        wide: Math.round(r.width) === Math.round(l.width), onScreen: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, bg: s.backgroundColor, image: s.backgroundImage.startsWith('linear-gradient'), colour: s.color, place: s.position, moved: s.translate !== 'none' || s.transform !== 'none',
        covers: on.every((e) => e === pin || pin.contains(e)), own: held[0] ? ((h) => ({ says: h.says, count: h.count, at: h.at, seen: h.seen, ruled: h.ruled }))(window.__head(held[0])) : null };
    };
    window.__seen = () => {
      const list = document.querySelector('.mh-list'), l = list.getBoundingClientRect(), pin = list.parentElement.querySelector('.mh-pin'), r1 = (v) => Math.round(v * 10) / 10;
      const clip = getComputedStyle(list).clipPath, cut = clip === 'none' ? 0 : parseFloat(clip.replace(/^inset\(/, ''));
      // (What shows of a thing in the list: what of it is in the window, under the cut. Top and foot, px down the window.)
      const span = (e) => ((r) => ((a, b) => (b - a > 0.5 ? [a - l.top, b - l.top] : null))(Math.max(r.top, l.top + cut), Math.min(r.bottom, l.bottom)))(e.getBoundingClientRect());
      const meet = (p, q) => (p && q ? Math.max(0, Math.min(p[1], q[1]) - Math.max(p[0], q[0])) : 0);
      const heads = [...list.querySelectorAll('.mh-part h3')].map((h) => ({ says: h.firstChild.textContent, span: span(h), seen: getComputedStyle(h).color !== 'rgba(0, 0, 0, 0)' }));
      const rows = [...list.querySelectorAll('.mh-row, .mh-new, .mh-more')].map(span).filter(Boolean);
      const p = pin && !pin.hidden ? ((r) => ({ says: pin.querySelector('b').textContent, at: Math.round(r.top - l.top), foot: r1(r.bottom - l.top), box: [r.top - l.top, r.bottom - l.top] }))(pin.getBoundingClientRect()) : null;
      const words = [...heads.filter((h) => h.seen && h.span).map((h) => h.span), ...(p ? [p.box] : [])];
      return { cut: r1(cut), pin: p && { says: p.says, at: p.at, foot: p.foot }, heads: heads.map((h) => ({ ...h, span: h.span && h.span.map(r1) })),
        through: r1(Math.max(0, ...rows.flatMap((r) => words.map((w) => meet(r, w))))),
        twice: r1(p ? Math.max(0, ...heads.filter((h) => h.seen && h.span && h.says === p.says).map((h) => h.span[1] - h.span[0])) : 0),
        over: r1(p ? Math.max(0, ...heads.filter((h) => h.seen).map((h) => meet(h.span, p.box))) : 0) };
    };
  });
  const page = await context.newPage();
  const said = { errors: [], warnings: [], requests: [] };
  page.on('console', (m) => (m.type() === 'error' ? said.errors.push(m.text()) : m.type() === 'warning' && said.warnings.push(m.text())));
  page.on('pageerror', (e) => said.errors.push(`${e.message}`));
  page.on('requestfailed', (r) => said.errors.push(`failed: ${r.url()} ${r.failure()?.errorText ?? ''}`));
  page.on('request', (r) => said.requests.push(new globalThis.URL(r.url()).pathname));
  await page.goto(`${URL}${query}`);
  return { context, page, said };
}

const inTheStreet = (page, timeout = 240000) =>
  page.waitForFunction(() => window.game && !game.curtain && document.querySelector('.lobby').hidden && game.explore.active && !game.explore.cinematic && game.explore.world === 'lobby', null, { timeout });

/** From the start screen into the street: a click, or a finger. */
async function start(page, { tap = false, place = null } = {}) {
  await page.waitForSelector('.lobby .card.menu');
  const press = (sel) => (tap ? page.tap(sel) : page.click(sel));
  if (place) await press(`.start[data-id=${place}]`);
  await press('[data-a=ai]');
  return inTheStreet(page).then(() => true, () => false);
}

/** Puts the walker somewhere, standing, and gives the game a moment to notice. */
const put = (page, x, z, wait = 500) =>
  page.evaluate(async ([x, z, wait]) => {
    const w = game.players[game.localSide].walk;
    Object.assign(w.pos, { x, z });
    Object.assign(w, { speed: 0, _body: undefined });
    game.explore._vel?.set(0, 0, 0);
    await new Promise((r) => setTimeout(r, wait));
  }, [x, z, wait]);

/** Turn the eye toward a point, or so far round from it (radians; more is further round to the left), as a drag would: the camera's behind the walker, looking along -(sin yaw, cos yaw). */
const face = (page, x, z, off = 0) =>
  page.evaluate(([x, z, off]) => {
    const w = game.players[game.localSide].walk;
    game.explore.yaw = Math.atan2(w.pos.x - x, w.pos.z - z) + off;
    game.explore.pitch = 0.1;
  }, [x, z, off]);
/** How far the game's own camera is turned from a point, as it was last drawn (degrees). */
const turned = (page, x, z) =>
  page.evaluate(([x, z]) => {
    const m = game.camera.matrixWorld.elements;
    const w = game.players[game.localSide].walk;
    const a = Math.atan2(-m[8], -m[10]) - Math.atan2(x - w.pos.x, z - w.pos.z);
    return Math.round(Math.abs(((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * (180 / Math.PI));
  }, [x, z]);
/**
 * Which way the tracker points, as it's on the screen: what it says, how far round its arrow is
 * drawn (degrees to the right of straight up, from the arrow's own computed transform), whether
 * it's inside the tracker's line and the line inside the screen; and where the Engine says the
 * mission under way goes next, with how far that is from the walker.
 */
const pointing = (page) =>
  page.evaluate(() => {
    const m = game.missions;
    const w = game.players[game.localSide].walk;
    const to = m.engine.way();
    const shown = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
    const track = document.querySelector('.mh-track');
    const way = document.querySelector('.mh-track-way');
    const arrow = document.querySelector('.mh-arrow');
    const title = document.querySelector('.mh-track-title');
    const t = track.getBoundingClientRect();
    const r = way.getBoundingClientRect();
    const mt = /matrix\(([^,]+),([^,]+)/.exec(getComputedStyle(arrow).transform);
    return {
      to,
      metres: to ? Math.hypot(to.x - w.pos.x, to.z - w.pos.z) - to.r : null,
      text: shown(way) ? way.textContent : null,
      arrow: shown(arrow),
      drawn: shown(arrow) && mt ? (Math.round((Math.atan2(+mt[2], +mt[1]) * 180) / Math.PI) + 360) % 360 : shown(arrow) ? 0 : null,
      hud: m.state.hud.way,
      track: m.state.hud.track,
      // The step that's named: what the screen says it's written, and how it sits (under the mission's name, the whole of it inside the line).
      next: m.state.hud.next,
      named: ((n) => {
        if (!shown(n)) return null;
        const b = n.getBoundingClientRect();
        return { text: n.textContent, under: b.top >= title.getBoundingClientRect().bottom - 1, inside: b.left >= t.left && b.right <= t.right && b.bottom <= t.bottom, cut: n.scrollWidth > n.clientWidth };
      })(track.querySelector('.mh-track-next')),
      inside: shown(way) && r.left >= t.left && r.right <= t.right && t.left >= 0 && t.right <= innerWidth,
      title: Math.round(title.getBoundingClientRect().width),
      cut: title.scrollWidth > title.clientWidth,
    };
  });
/**
 * The tracker's line as it's on the screen while something that's just been finished has it: what
 * it says (its name, its count if it has one, its note), whether its tick and its full bar are
 * drawn and in what colour, and whether all of it is inside the line and the line inside the
 * screen with nothing cut. `done` is what Hud.js says it's showing (null if nothing is).
 */
const finished = (page) =>
  page.evaluate(() => {
    const shown = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
    const hud = game.missions.state.hud;
    const track = document.querySelector('.mh-track');
    const title = track.querySelector('.mh-track-title');
    const count = track.querySelector('.mh-track-count');
    const note = track.querySelector('.mh-track-done');
    const bar = track.querySelector('.mh-bar');
    const t = track.getBoundingClientRect();
    const n = note.getBoundingClientRect();
    const tick = getComputedStyle(title, '::before');
    return {
      done: hud.done,
      track: hud.track,
      clock: hud.clock,
      way: hud.way,
      is: shown(track) && track.classList.contains('done'),
      kind: track.dataset.kind ?? null,
      title: title.textContent,
      count: shown(count) ? count.textContent : null,
      note: shown(note) ? note.textContent : null,
      // (Under the name, not beside it; the whole of it, inside the line; and the line on the screen.)
      under: shown(note) && n.top >= title.getBoundingClientRect().bottom - 1,
      inside: t.left >= 0 && t.right <= innerWidth && t.top >= 0 && (!shown(note) || (n.left >= t.left && n.right <= t.right && n.bottom <= t.bottom && note.scrollWidth <= note.clientWidth)),
      cut: title.scrollWidth > title.clientWidth,
      lines: shown(note) ? Math.round(n.height / parseFloat(getComputedStyle(note).lineHeight)) : 0,
      tick: tick.content !== 'none' && tick.borderBottomStyle === 'solid' ? tick.borderBottomColor : null,
      bar: Math.round((bar.firstChild.getBoundingClientRect().width / bar.getBoundingClientRect().width) * 100),
      box: { x: Math.round(t.left), y: Math.round(t.top), w: Math.round(t.width), h: Math.round(t.height) },
    };
  });
/** Whatever's just been finished has had its say: the tracker's line is the mission under way's again (or gone). */
const settled = (page, timeout = 20000) => page.waitForFunction(() => !game.missions.state.hud.done, null, { timeout }).then(() => true, () => false);
/** …or it's the turn of this one. */
const turnOf = (page, id, timeout = 12000) => page.waitForFunction((id) => game.missions.state.hud.done?.id === id, id, { timeout }).then(() => true, () => false);
const MINT = 'rgb(124, 247, 197)';
/** A time taken, as the screen says it (worked out here over again): 69.44 s is 1:09.4. */
const taken = (seconds) => {
  const tenths = Math.round(seconds * 10);
  return `${Math.floor(tenths / 600)}:${String(Math.floor((tenths % 600) / 10)).padStart(2, '0')}.${tenths % 10}`;
};
const GOLD = 'rgb(255, 198, 58)';
/** The hurried clock's colour: and a race's run that's behind its best. */
const WARM = 'rgb(255, 171, 143)';
/** How far is said (Hud.js: far), worked out again here. */
const farAs = (metres) => (metres >= 995 ? `${(metres / 1000).toFixed(1)} km` : `${Math.max(metres < 100 ? 5 : 10, Math.round(metres / (metres < 100 ? 5 : 10)) * (metres < 100 ? 5 : 10))} m`);
/**
 * The open list, scrolled while the page's own work is late. A thumb's scroll is drawn many times between two turns of
 * the page's script (the street is drawn in those), so for a frame, or for many, the list is somewhere the script hasn't
 * heard of. Here the script's part in the held heading is held back altogether (Hud._stick does nothing), and the list is
 * moved a few px at a time, with a look at what would be drawn at each (__seen): top of the list into its first part
 * (`down`) and back (`up`), and from one part into the next (`over`) and back (`back`). Of each: what was showing
 * before (`start`), the most px of a row where a heading is to be seen, of a heading twice and of a heading where the
 * pin is that any step had (`worst`), every pin and cut there was (`pins`), every heading that was to be seen in its
 * own place (`shown`), what was showing at the end with frames gone by and the script still not heard from (`stale`),
 * and what was once it had its turn (`caught`). The list is left where it was.
 */
async function behind(page) {
  return page.evaluate(async () => {
    const hud = game.missions.hud, list = document.querySelector('.mh-list');
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const was = list.scrollTop;
    list.scrollTop = 0;
    const l = list.getBoundingClientRect(), tops = [...list.querySelectorAll('.mh-part')].map((p) => p.getBoundingClientRect().top - l.top), max = list.scrollHeight - list.clientHeight;
    // (Short of the edge between two parts by no more than leaves the next part's heading in the window, however short that is.)
    const short = Math.min(150, l.height - 40);
    const brief = (v) => ({ pin: v.pin ? v.pin.says : null, cut: v.cut, heads: v.heads.filter((h) => h.span).map((h) => `${h.says}${h.seen ? '' : ' (unseen)'}`) });
    const sweep = async (from, to) => {
      [from, to] = [from, to].map((v) => Math.max(0, Math.min(max, v)));
      list.scrollTop = from;
      hud._stick();
      await frame();
      const start = __seen();
      hud._stick = () => {};
      const worst = { through: 0, twice: 0, over: 0 }, pins = new Set(), shown = new Set();
      const look = () => {
        const v = __seen();
        for (const k of Object.keys(worst)) worst[k] = Math.max(worst[k], v[k]);
        pins.add(v.pin ? `${v.pin.says} ${v.pin.at}–${v.pin.foot}, cut ${v.cut}` : `none, cut ${v.cut}`);
        for (const h of v.heads) if (h.span && h.seen) shown.add(h.says);
        return v;
      };
      const n = Math.max(1, Math.ceil(Math.abs(to - from) / 6));
      for (let i = 1; i <= n; i++) {
        list.scrollTop = from + ((to - from) * i) / n;
        look();
      }
      await frame();
      const stale = look();
      delete hud._stick;
      hud._stick();
      await frame();
      return { from: Math.round(from), to: Math.round(to), steps: n, start: brief(start), worst, pins: [...pins], shown: [...shown], stale: brief(stale), caught: brief(__seen()) };
    };
    const out = { names: [...list.querySelectorAll('.mh-part h3')].map((h) => h.firstChild.textContent), head: Math.round(list.querySelector('.mh-part h3').getBoundingClientRect().height * 10) / 10 };
    out.down = await sweep(0, tops[0] + 180);
    out.up = await sweep(tops[0] + 180, 0);
    out.over = await sweep(tops[1] - short, tops[1] + 90);
    out.back = await sweep(tops[1] + 90, tops[1] - short);
    list.scrollTop = was;
    hud._stick();
    await frame();
    return out;
  });
}
/** What `behind` has to have found: nothing over anything at any step, the pin and the cut never moved, and each part's words to be seen once at most. */
function clean(b) {
  const [first, second] = b.names, held = (name) => `${name} 0–${b.head}, cut ${b.head}`;
  const none = (w) => w.through === 0 && w.twice === 0 && w.over === 0;
  return (
    none(b.down.worst) && none(b.up.worst) && none(b.over.worst) && none(b.back.worst)
    // Down from the top: no pin before, none until the script's turn (and so no cut: the rows go off the top like any list's), and then the first part's.
    && b.down.start.pin === null && b.down.pins.join() === 'none, cut 0' && b.down.caught.pin === first && b.down.caught.cut === b.head
    // Back up to the top: the pin stays as it was, and that part's own heading, in view again, is unseen under it; then it's in its own place, and nothing's cut off.
    && b.up.start.pin === first && b.up.pins.join() === held(first) && !b.up.shown.includes(first) && b.up.stale.heads.includes(`${first} (unseen)`) && b.up.caught.pin === null && b.up.caught.cut === 0 && b.up.caught.heads.includes(first)
    // Into the next part: its heading is seen in its own place on the way, going under the cut; the pin is the part before's until the script's turn.
    && b.over.start.pin === first && b.over.pins.join() === held(first) && b.over.shown.join() === second && b.over.stale.pin === first && b.over.caught.pin === second && b.over.caught.cut === b.head
    // And back: the pin is still that part's, and its own heading, in view again, is unseen; then it's the part before's, and that heading is seen.
    && b.back.start.pin === second && b.back.pins.join() === held(second) && !b.back.shown.includes(second) && b.back.stale.heads.includes(`${second} (unseen)`) && b.back.caught.pin === first && b.back.caught.heads.includes(second)
  );
}
/**
 * The held heading's strip of the open list, against the glass with nothing on it: the street put out of sight for a
 * ground that doesn't move and isn't one colour (bands across, and a slope of colour), and the strip pictured three
 * times: as it is, with the list and the pin out of sight (the bare glass), and with only the pin's words and rule out
 * of sight. The last is the bare glass to the pixel (`same`) if the heading has no ground of its own and nothing of a
 * row shows through; the first isn't (`words`: the two can be told apart). Needs a heading held, with rows under it.
 *
 * Two pictures of the same glass aren't always the same picture: about one in forty, on a machine with much else to
 * do, has a scatter of pixels one or two parts in 255 off in one colour, and it's as often the bare glass as the
 * other (pictured forty times over, apart from this suite). A ground under the words, or a row through them, is there
 * every time and by far more. So three pictures that disagree are taken again, up to three times (`tries`), and the
 * strip is the bare glass if it's so to the pixel in any. With --shots, the last three that don't bear it out are
 * kept (`as`: what to call them).
 */
async function strip(page, as = 'list') {
  const at = await page.evaluate(() => {
    const list = document.querySelector('.mh-list'), l = list.getBoundingClientRect(), pin = __pin();
    return pin.shown ? { clip: { x: l.left, y: l.top, width: l.width, height: Math.floor(pin.foot) }, under: pin.under } : null;
  });
  if (!at) return { held: false };
  const GROUND = 'canvas { visibility: hidden !important; } html, body { background: repeating-linear-gradient(0deg, rgba(255,255,255,0.95) 0 5px, rgba(0,0,0,0) 5px 31px), linear-gradient(115deg, #ff3b30, #ffd60a 25%, #34c759 50%, #0a84ff 75%, #bf5af2) !important; }';
  const style = await page.addStyleTag({ content: GROUND });
  const shot = async (css) => {
    await style.evaluate((s, css) => (s.textContent = css), `${GROUND} ${css}`);
    await sleep(150);
    return page.screenshot({ clip: at.clip });
  };
  let asIs, bare, unsaid, same = false, words = false, tries = 0;
  while (tries < 3 && !(same && words)) {
    tries++;
    asIs = await shot('');
    bare = await shot('.mh-list, .mh-pin { visibility: hidden !important; }');
    unsaid = await shot('.mh-pin { color: transparent !important; background-image: none !important; }');
    same = unsaid.equals(bare);
    words = !asIs.equals(bare);
  }
  await style.evaluate((s) => s.remove());
  await sleep(150);
  if (SHOTS && !(same && words)) for (const [name, png] of [['as-it-is', asIs], ['bare', bare], ['unsaid', unsaid]]) writeFileSync(path.join(OUT, `missions-${as}-strip-${name}.png`), png);
  return { held: true, under: at.under, same, words, tries, bytes: [asIs.length, bare.length, unsaid.length] };
}
/**
 * The open list's headings as the way about it. A press (`press(x, y)`: a real click, or a real tap) on a part's heading
 * goes on to the next part, and from the list's end back to its top; the press is on the heading's name, a third of
 * the way along, not on the mark at its end. From the list's own top: what each heading's control is (`controls`, and
 * the pin's: `pin`), then where the list is (`at`) after a press on the first heading in its own place (`one`), on the
 * pin (`two`), on the pin again (`three`); and after one on the last part's own heading if that's to be seen at the
 * list's end (`last`). Also how the list lies at its very end (`end`). Then all of it again in a window made short
 * enough that the last part, at the list's end, would rest with its heading 15px down the window, part-way under the
 * pin (`low`: a phone on its side before its first drag is as short): there the list has to have been given the room
 * for that heading to be the one that's held. The list is left where it was, and as tall.
 */
async function hopping(page, press) {
  const at = () =>
    page.evaluate(() => {
      const list = document.querySelector('.mh-list'), l = list.getBoundingClientRect(), pin = __pin(), seen = __seen(), r1 = (v) => Math.round(v * 10) / 10;
      const hop = document.querySelector('.mh-pin .mh-hop');
      return { scroll: Math.round(list.scrollTop), max: list.scrollHeight - list.clientHeight, window: r1(l.height), head: r1(list.querySelector('.mh-part h3').getBoundingClientRect().height), pin: pin.shown ? pin.says : null, to: pin.shown && hop ? hop.title : null, up: pin.shown && !!hop?.classList.contains('up'), state: game.missions.state.hud.part,
        tops: [...list.querySelectorAll('.mh-part')].map((p) => r1(p.getBoundingClientRect().top - l.top)), heads: seen.heads.filter((h) => h.span).map((h) => ({ says: h.says, seen: h.seen, shows: r1(h.span[1] - h.span[0]), foot: r1(h.span[1]) })), through: seen.through, twice: seen.twice, over: seen.over };
    });
  const on = async (what) => {
    const p = await page.evaluate((what) => {
      const it = what === 'pin' ? document.querySelector('.mh-pin') : [...document.querySelectorAll('.mh-list .mh-part h3')].find((h) => h.firstChild.textContent === what);
      const r = it.getBoundingClientRect(), x = r.left + r.width * 0.3, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y);
      return { x, y, hit: hit?.className ?? null, w: Math.round(r.width), h: Math.round(r.height) };
    }, what);
    await press(p.x, p.y);
    await sleep(250);
    return { ...(await at()), pressed: what, hit: p.hit, target: [p.w, p.h] };
  };
  const put = async (top) => {
    await page.evaluate((top) => {
      const list = document.querySelector('.mh-list');
      list.scrollTop = top === 'end' ? list.scrollHeight : top;
      game.missions.hud.update(0);
    }, top);
    await sleep(200);
  };
  const was = await page.evaluate(() => document.querySelector('.mh-list').scrollTop);
  await put(0);
  const out = await page.evaluate(() => {
    const control = (b) => (b ? { button: b.tagName === 'BUTTON' && b.type === 'button', says: b.getAttribute('aria-label'), title: b.title, words: b.textContent, keys: b.tabIndex, up: b.classList.contains('up'), mark: ((i) => !!i && getComputedStyle(i).borderBottomColor)(b.querySelector('i')), all: getComputedStyle(b, '::before').position === 'absolute' && getComputedStyle(b, '::before').inset === '0px' } : null);
    return { names: [...document.querySelectorAll('.mh-list .mh-part h3')].map((h) => h.firstChild.textContent), controls: [...document.querySelectorAll('.mh-list .mh-part h3')].map((h) => ({ of: h.firstChild.textContent, count: h.querySelector('span').textContent, n: h.querySelectorAll('.mh-hop').length, ...control(h.querySelector('.mh-hop')) })), pin: control(document.querySelector('.mh-pin .mh-hop')) };
  });
  out.top = await at();
  out.one = await on(out.names[0]);
  out.two = await on('pin');
  out.three = await on('pin');
  await put('end');
  out.end = await at();
  // (The last part's own heading, where the list's end leaves it to be seen whole in its own place: a tall window.)
  const own = out.end.heads.find((h) => h.says === out.names.at(-1) && h.seen);
  out.last = own ? await on(out.names.at(-1)) : null;
  // The short window: as tall as the last part and the list's own foot under it, and 15px.
  await page.evaluate(() => {
    const list = document.querySelector('.mh-list'), last = [...list.querySelectorAll('.mh-part')].at(-1);
    list.style.maxHeight = `${last.getBoundingClientRect().height + 10 + 15}px`;
  });
  await put(0);
  out.low = { room: await page.evaluate(() => document.querySelector('.mh-list').style.getPropertyValue('--mh-end')), top: await at() };
  out.low.one = await on(out.names[0]);
  out.low.two = await on('pin');
  out.low.three = await on('pin');
  await put('end');
  out.low.end = await at();
  await page.evaluate(() => document.querySelector('.mh-list').style.removeProperty('max-height'));
  await put(was);
  out.after = await page.evaluate(() => document.querySelector('.mh-list').style.getPropertyValue('--mh-end'));
  return out;
}
/** What `hopping` has to have found, for a list of three parts. */
function about(h) {
  const [first, second, third] = h.names, TOP = 'Back to the top of the list';
  // (All of a heading that's to be seen, or what the window's foot leaves of it: never a part of one under the pin.)
  const whole = (a) => a.heads.filter((x) => x.seen).every((x) => x.shows >= a.head - 0.6 || x.foot >= a.window - 0.6);
  const clear = (a) => a.through === 0 && a.twice === 0 && a.over === 0 && a.pin === a.state;
  const held = (a, name, i) => a.pin === name && a.tops[i] < -0.5 && a.tops[i] > -3 && whole(a);
  // (What was pressed on was the heading's control, though the press was on the heading's name.)
  const hit = (a) => /^mh-hop\b/.test(a.hit ?? '');
  return (
    h.names.length === 3
    // Each heading has one control, a button with no words that says where it goes, and is in the keys' way round; the pin's isn't. All of the heading is its to press.
    && h.controls.every((c, i) => c.n === 1 && c.button && c.words === '' && /^\d+\/\d+$/.test(c.count) && c.keys === 0 && c.all && c.says === (h.names[i + 1] ? `Go to ${h.names[i + 1]}` : TOP) && c.title === c.says && c.up === !h.names[i + 1] && c.mark === 'rgba(255, 255, 255, 0.7)')
    && !!h.pin && h.pin.button && h.pin.keys === -1 && h.pin.words === '' && h.pin.all
    && h.top.scroll === 0 && h.top.pin === null
    // From the first heading in its own place: the second part's is held, a px or two over the window's top, and the pin says where it goes next.
    && hit(h.one) && h.one.target[1] >= 24 && h.one.target[0] >= 200 && held(h.one, second, 1) && clear(h.one) && h.one.to === `Go to ${third}` && !h.one.up
    // From the pin: the third's is held; or the list's at its end with the third part whole in it, and from there it's the top that the pin goes to.
    && hit(h.two) && h.two.target[1] >= 24 && clear(h.two) && h.two.up && h.two.to === TOP && (held(h.two, third, 2) || (h.two.scroll >= h.two.max - 1 && h.two.pin === second && whole(h.two) && h.two.heads.some((x) => x.says === third && x.seen)))
    && hit(h.three) && h.three.scroll === 0 && h.three.pin === null && clear(h.three)
    // At the list's very end no heading rests part-way under the pin; and the last one's own control, where it's to be seen there, goes to the top.
    && h.end.scroll >= h.end.max - 1 && whole(h.end) && clear(h.end) && (h.end.pin === third || h.end.heads.some((x) => x.says === third && x.seen)) && (h.last === null || (hit(h.last) && h.last.scroll === 0 && h.last.pin === null))
    // In the short window the last part's heading would rest 15px down, part-way under the pin: the list has the room there (16px: that and one more) for it to be held,
    // at the list's end and from a press on the part before's; and one more press is the top. With the window as it was, the room's given back.
    && h.low.room === '16px' && h.low.top.scroll === 0 && h.low.top.pin === null && hit(h.low.one) && held(h.low.one, second, 1) && clear(h.low.one) && hit(h.low.two) && held(h.low.two, third, 2) && clear(h.low.two) && h.low.two.up && h.low.two.to === TOP
    && hit(h.low.three) && h.low.three.scroll === 0 && h.low.three.pin === null && h.low.end.scroll >= h.low.end.max - 1 && held(h.low.end, third, 2) && clear(h.low.end) && h.after === (h.end.pin === third ? h.after : '')
  );
}
/**
 * The tracker's line while something found is being gone back to: whose it says it is, the way it
 * shows, the find's gold diamond by the name, no steps and no bar; and where the Engine says that
 * find is, with how far its edge is from the walker. Also what the list's rows offer.
 */
const going = (page) =>
  page.evaluate(() => {
    const shown = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
    const m = game.missions;
    const hud = m.state.hud;
    const w = game.players[game.localSide].walk.pos;
    const track = document.querySelector('.mh-track');
    const title = track.querySelector('.mh-track-title');
    const t = track.getBoundingClientRect();
    const to = m.revisiting ? m.engine.back(m.revisiting) : null;
    const mark = getComputedStyle(title, '::before');
    return {
      revisiting: m.state.revisiting,
      back: hud.back,
      done: hud.done,
      track: hud.track,
      way: hud.way,
      clock: hud.clock,
      open: hud.open,
      is: shown(track) && track.classList.contains('back'),
      kind: track.dataset.kind ?? null,
      count: shown(track.querySelector('.mh-track-count')),
      bar: shown(track.querySelector('.mh-bar')),
      mark: mark.content !== 'none' ? mark.backgroundColor : null,
      inside: shown(track) && t.left >= 0 && t.right <= innerWidth && t.top >= 0,
      cut: title.scrollWidth > title.clientWidth,
      box: { x: Math.round(t.left), y: Math.round(t.top), w: Math.round(t.width), h: Math.round(t.height) },
      to,
      metres: to ? Math.hypot(to.x - w.x, to.z - w.z) - to.r : null,
      found: m.state.tally.found,
      rows: [...document.querySelectorAll('.mh-row')].map((r) => {
        const go = r.querySelector('.mh-go');
        const b = go?.getBoundingClientRect();
        const l = document.querySelector('.mh-list').getBoundingClientRect();
        return { id: r.dataset.id, found: r.classList.contains('found'), go: !!go, on: go?.classList.contains('on') ?? false, pressed: go?.getAttribute('aria-pressed') ?? null, label: go?.getAttribute('aria-label') ?? null, w: b ? Math.round(b.width) : 0, h: b ? Math.round(b.height) : 0, within: !!b && b.left >= l.left && b.right <= l.right };
      }),
    };
  });

/** How far round one bearing is from another (degrees, both 0 to 360). */
const offBy = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

/** What's on the screen of it, and what it knows. */
const look = (page) =>
  page.evaluate(() => {
    const box = (sel) => {
      const e = document.querySelector(sel);
      if (!e) return null;
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), shown: s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 };
    };
    const m = window.game?.missions;
    return {
      attached: !!m,
      state: m?.state ?? null,
      layer: box('.missions-hud'),
      chip: box('.mh-chip'),
      toast: box('.mh-toast.show'),
      list: box('.mh-list'),
      map: box('.city-hud .so-map'),
      more: box('.tc-more'),
      prompt: document.querySelector('.hud .prompt.show')?.textContent ?? '',
      hint: [...document.querySelectorAll('.explore-help span')].some((s) => /finds/.test(s.textContent)),
      kept: (() => {
        try {
          return JSON.parse(localStorage.getItem(`missions:${window.game?.city.id}`) || 'null');
        } catch {
          return null;
        }
      })(),
      mine: (window.game?.explore.spots ?? []).filter((s) => String(s.id).startsWith('find:')).map((s) => s.label),
      styled: [...document.styleSheets].some((sheet) => {
        try {
          return [...sheet.cssRules].some((r) => r.cssText.includes('.missions-hud'));
        } catch {
          return false;
        }
      }),
    };
  });

/**
 * The list's rows (it's open), as to following: which have the control, what each says and whether
 * it's lit, how big it is, whether it's inside the list, and whether the count of the mission's
 * steps is beside it and clear of it.
 */
const leads = (page) =>
  page.evaluate(() => {
    const l = document.querySelector('.mh-list').getBoundingClientRect();
    return [...document.querySelectorAll('.mh-row')].map((r) => {
      const lead = r.querySelector('.mh-lead');
      const b = lead?.getBoundingClientRect();
      const n = r.querySelector('.mh-n')?.getBoundingClientRect();
      return { id: r.dataset.id, found: r.classList.contains('found'), waits: r.classList.contains('waits'), lead: !!lead, on: lead?.classList.contains('on') ?? false, pressed: lead?.getAttribute('aria-pressed') ?? null, label: lead?.getAttribute('aria-label') ?? null, w: b ? Math.round(b.width) : 0, h: b ? Math.round(b.height) : 0, within: !!b && b.left >= l.left && b.right <= l.right, clear: !!b && !!n && n.right <= b.left + 1 && n.left >= l.left, n: r.querySelector('.mh-n')?.textContent ?? null };
    });
  });

/**
 * Somewhere new: the line at the head of the places in the list (if it's open), and the tracker's
 * line while the way to a place that isn't found yet is being shown: what it's headed, its hollow
 * diamond, the hint under it, and where the Engine says that place is, with how far its edge is
 * from the walker. `named`: does that place's own name appear anywhere on the screen?
 */
const seeking = (page) =>
  page.evaluate(() => {
    const shown = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
    const m = game.missions;
    const hud = m.state.hud;
    const w = game.players[game.localSide].walk.pos;
    const track = document.querySelector('.mh-track');
    const title = track.querySelector('.mh-track-title');
    const under = track.querySelector('.mh-track-next');
    const t = track.getBoundingClientRect();
    const u = under.getBoundingClientRect();
    const mark = getComputedStyle(title, '::before');
    const to = m.seeking ? m.engine.place(m.seeking) : null;
    const entry = m.seeking ? m.pack.entries.find((e) => e.id === m.seeking) : null;
    const list = document.querySelector('.mh-list');
    const l = list.getBoundingClientRect();
    const lines = [...document.querySelectorAll('.mh-new')];
    const line = lines[0] ?? null;
    const ask = line?.querySelector('.mh-seek') ?? null;
    const a = ask?.getBoundingClientRect();
    return {
      seeking: m.state.seeking,
      revisiting: m.state.revisiting,
      following: m.state.following,
      found: m.state.tally.found,
      seek: hud.seek,
      back: hud.back,
      track: hud.track,
      way: hud.way,
      open: hud.open,
      is: shown(track) && track.classList.contains('seek') && track.classList.contains('back'),
      // (No fill, and a rule round it: a browser draws one and a half pixels as one or as two.)
      hollow: mark.backgroundColor === 'rgba(0, 0, 0, 0)' && mark.borderTopStyle === 'solid' && parseFloat(mark.borderTopWidth) >= 1,
      count: shown(track.querySelector('.mh-track-count')),
      bar: shown(track.querySelector('.mh-bar')),
      under: shown(under) ? { text: under.textContent, below: u.top >= title.getBoundingClientRect().bottom - 1, inside: u.left >= t.left && u.right <= t.right + 0.5 && u.bottom <= t.bottom + 0.5, lines: Math.round(u.height / parseFloat(getComputedStyle(under).lineHeight)), cut: under.scrollWidth > under.clientWidth + 1 } : null,
      inside: shown(track) && t.left >= 0 && t.right <= innerWidth && t.top >= 0 && t.bottom <= innerHeight,
      box: { x: Math.round(t.left), y: Math.round(t.top), w: Math.round(t.width), h: Math.round(t.height) },
      to: to ? { id: to.id, x: to.x, z: to.z, r: to.r, facing: to.facing } : null,
      metres: to ? Math.max(0, Math.hypot(to.x - w.x, to.z - w.z) - to.r) : null,
      kind: entry?.kind ?? null,
      hint: entry?.hint ?? null,
      trigger: entry ? { type: entry.trigger.type, at: entry.trigger.at ?? null, box: entry.trigger.box ?? null } : null,
      // (Its own name is nowhere: not on its line, and not in the list, where it's still a hint.)
      named: entry ? document.querySelector('.missions-hud').textContent.includes(entry.title) : false,
      title: entry?.title ?? null,
      lines: lines.length,
      line: line
        ? { part: line.parentElement.querySelector('h3')?.firstChild.textContent ?? null, first: line.previousElementSibling?.tagName === 'H3', name: line.querySelector('.mh-name')?.textContent ?? null, sub: line.querySelector('.mh-sub')?.textContent ?? null, on: ask?.classList.contains('on') ?? false, pressed: ask?.getAttribute('aria-pressed') ?? null, label: ask?.getAttribute('aria-label') ?? null, w: a ? Math.round(a.width) : 0, h: a ? Math.round(a.height) : 0, inside: !!a && a.left >= l.left && a.right <= l.right + 0.5 }
        : null,
    };
  });

const apart = (a, b) => !a || !b || a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;

/**
 * A race that's being run again, on the mission's line: told to the screen as the game would tell it, and held to that
 * while it's looked at (the game says the way and the next step over again each frame). `gap`: how it stands to its
 * best, or null for nothing to say. freeRace() gives the line back to the game.
 */
const holdRace = (page, gap, title = 'Victory Lap') =>
  page.evaluate(([gap, title]) => {
    const m = game.missions, h = m.hud;
    window.__held ??= { clock: h.clock, stands: h.stands };
    for (const said of ['tally', 'next', 'way']) delete h[said];
    h.clock = () => ({ id: 'victory-lap', left: 77, within: 90, again: true });
    h.stands = () => (gap === null ? null : { id: 'victory-lap', gap });
    h.tally(m.engine.tally(), { id: 'victory-lap', title, done: 3, total: 5, again: true });
    h.next({ id: 'victory-lap', title: 'West side' });
    h.way({ id: 'victory-lap', metres: 75, here: false, look: false, turn: 0.4 }, null);
    h.tally = h.next = h.way = () => {};
    h._tick();
  }, [gap, title]);
const freeRace = (page) =>
  page.evaluate(() => {
    const m = game.missions, h = m.hud;
    for (const said of ['tally', 'next', 'way']) delete h[said];
    Object.assign(h, window.__held);
    delete window.__held;
    h.tally(m.engine.tally(), m.engine.current());
    h._tick();
    const track = document.querySelector('.mh-track');
    return { shown: !track.querySelector('.mh-track-pace').hidden, paced: track.classList.contains('paced'), state: m.state.hud.pace };
  });

/**
 * The tallest toast the pack has, put up as the game would put it once nothing else is waiting: a place's, with the
 * most to say under its name. Its title, once it's on the screen.
 */
async function tallestToast(page) {
  await page.waitForFunction(() => !game.missions.state.hud.toast && game.missions.state.hud.waiting === 0, null, { timeout: 30000 }).catch(() => {});
  const title = await page.evaluate(() => {
    const e = game.missions.pack.entries.filter((e) => e.kind === 'discovery').sort((a, b) => b.note.length - a.note.length)[0];
    game.missions.hud.toast({ kind: e.kind, id: e.id, kicker: 'Discovered', title: e.title, note: e.note });
    return e.title;
  });
  await page.waitForFunction((title) => game.missions.state.hud.toast?.title === title && document.querySelector('.mh-toast.show'), title, { timeout: 6000 }).catch(() => {});
  await sleep(450);
  return title;
}

/** Where everything is on a phone: ours, and what's the game's own that a thumb needs (boxes in CSS pixels; null for what isn't showing). */
const layout = (page) =>
  page.evaluate(() => {
    const box = (sel) => {
      const e = document.querySelector(sel);
      if (!e) return null;
      const r = e.getBoundingClientRect(), c = getComputedStyle(e);
      return c.display === 'none' || c.visibility === 'hidden' || r.width === 0 ? null : { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
    };
    const hint = document.querySelector('.tc-coach.look'), list = document.querySelector('.mh-list'), last = [...list.querySelectorAll('.mh-row')].at(-1);
    return {
      view: { x: 0, y: 0, w: innerWidth, h: innerHeight }, chip: box('.mh-chip'), track: box('.mh-track'), toast: box('.mh-toast.show'), list: box('.mh-list'), map: box('.city-hud .so-map'), credit: box('.city-hud .so-credit'), more: box('.tc-more'), run: box('.tc-run'), stick: box('.tc-stick'),
      // (The game's hint to drag: there until the first drag, and in its place, unseen, after it.)
      hint: box('.tc-coach.look'), hinting: !!hint && !hint.classList.contains('done') && Number(getComputedStyle(hint).opacity) > 0,
      // (The game's action pills, stacked over the run button: an "F" for what its prompt offers, when it offers anything.)
      pills: box('.touch-ui .tc-actions'), offered: [...document.querySelectorAll('.touch-ui .tc-actions > *')].map((e) => e.textContent.trim()),
      kept: ((h) => ({ under: h.under, beside: h.beside, lines: h.lines }))(game.missions.state.hud),
      // (Whether what the toast says under its name is cut short: there's more of it than is showing.)
      cut: ((n) => !!n && !n.hidden && n.scrollHeight > n.clientHeight + 1)(document.querySelector('.mh-toast.show .mh-note')),
      open: game.missions.state.hud.open, line: game.missions.state.hud.track, pace: game.missions.state.hud.pace?.text ?? null, said: game.missions.state.hud.toast?.kicker ?? null,
      rows: list.querySelectorAll('.mh-row').length, more2: list.scrollHeight > list.clientHeight + 1, foot: !!last && last.getBoundingClientRect().bottom <= list.getBoundingClientRect().bottom + 1,
    };
  });
const within = (b, v) => !!b && b.x >= 0 && b.y >= 0 && b.x + b.w <= v.w && b.y + b.h <= v.h;
/** Clear of everything of the game's own that's on the screen with it (each of which has to be there to be clear of). */
const clear = (b, s, of = ['map', 'credit', 'more', 'run', 'stick']) => !!b && of.every((k) => !!s[k] && apart(b, s[k]));
/**
 * A first drag to look, as a finger makes it (ui/TouchControls.js): down on the street at x, y (on the looking side of
 * the screen: its right half, or its top quarter), and moved. True when the game's hint to drag has gone for it.
 */
async function firstDrag(context, page, x, y) {
  const cdp = await context.newCDPSession(page);
  const finger = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await finger('touchStart', x, y);
  for (const d of [6, 14, 24]) {
    await finger('touchMove', x - d, y + d / 3);
    await sleep(40);
  }
  await finger('touchEnd');
  const gone = await page.waitForFunction(() => document.querySelector('.tc-coach.look')?.classList.contains('done'), null, { timeout: 4000 }).then(() => true, () => false);
  await cdp.detach().catch(() => {});
  // (The hint fades over half a second.)
  await sleep(900);
  return gone;
}
const found = (s, id) => !!s.kept?.found && id in s.kept.found;

// ------------------------------------------------------------------ Norfolk

if (only.includes('norfolk')) {
  const { context, page, said } = await open('?city=norfolk');
  const got = await start(page);
  const t0 = Date.now();
  check('[norfolk] you’re let in on Scope Plaza', got);
  if (got) {
    // (Listening on the game's bus from the first: the first find can come in the very frame the count comes up.)
    await page.evaluate(() => {
      window.__said = [];
      game.on('missionFound', (e) => __said.push(`found ${e.id}`));
      game.on('missionStep', (e) => __said.push(`step ${e.id} ${e.done}/${e.total}`));
      // (A race that's run again is said apart: it's nothing found.)
      window.__again = [];
      game.on('missionAgain', (e) => __again.push(e));
      // (…and so is a mission whose turn has come: it's nothing found either.)
      window.__opened = [];
      game.on('missionOpen', (e) => __opened.push(e));
      // (An Easter egg's clue is said to the screen and to nobody else: this is the Engine's own word for it.)
      window.__clues = [];
      game.missions.engine.on('clue', ({ entry }) => __clues.push(entry.id));
      // (…and so is a milestone among the places: half of them found, or all but one.)
      window.__miles = [];
      game.missions.engine.on('milestone', (m) => __miles.push({ at: m.at, found: m.found, total: m.total, left: m.left?.id ?? null }));
      // (…and how a race that's run again stands to its best at each step: the Engine's word for a step has it.)
      window.__steps = [];
      game.missions.engine.on('step', ({ entry, done, gap }) => __steps.push({ id: entry.id, done, gap }));
      // Every toast as it's shown, in the order they have their turns: what it's headed, what it says, its diamond, and whether it's on the screen.
      window.__toasts = [];
      setInterval(() => {
        const c = document.querySelector('.mh-toast.show');
        if (!c) return;
        const kind = c.dataset.kind;
        const title = c.querySelector('.mh-title').textContent;
        const last = __toasts.at(-1);
        if (last && last.kind === kind && last.title === title) return;
        const r = c.getBoundingClientRect();
        const gem = getComputedStyle(c.querySelector('.mh-gem'));
        const note = c.querySelector('.mh-note');
        __toasts.push({ kind, kicker: c.querySelector('.mh-kicker').textContent, title, note: note.hidden ? '' : note.textContent, hollow: gem.backgroundColor === 'rgba(0, 0, 0, 0)' && gem.borderTopStyle === 'solid', rim: gem.borderTopColor, inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, w: Math.round(r.width) });
      }, 80);
    });
    // Nothing at first: the game's own welcome has the screen.
    await sleep(1500);
    const early = await look(page);
    check('[norfolk] for the first seconds there’s nothing of it on the screen', !early.layer?.shown && !early.state?.live && early.mine.length === 0, JSON.stringify(early.state?.tally ?? null));
    const up = await page.waitForFunction(() => game.missions?.state.live && game.missions.state.hud?.shown, null, { timeout: 30000 }).then(() => true, () => false);
    const waited = Date.now() - t0;
    check('[norfolk] then the count comes up in the corner, no sooner than the welcome is over', up && waited >= 5500, `${waited} ms after you’re let in`);
    const first = await page.waitForFunction(() => game.missions.state.hud.toast?.title === 'The Plaza', null, { timeout: 8000 }).then(() => true, () => false);
    const s = await look(page);
    check('[norfolk] and the first find is where you stand: “Discovered · The Plaza”', first && s.state.tally.found === 1 && s.state.hud.toast?.kicker === 'Discovered' && found(s, 'the-plaza'), JSON.stringify(s.state.hud));
    check('[norfolk] it’s Norfolk’s pack: places, Easter eggs and missions', s.state.city === 'norfolk' && s.state.tally.total >= 20 && ['discovery', 'egg', 'mission'].every((k) => s.state.tally.kinds[k]?.[1] > 0), JSON.stringify(s.state.tally));
    check('[norfolk] the count is small, in the top right corner, clear of the map', !!s.chip?.shown && s.chip.h <= 32 && s.chip.w <= 110 && s.chip.x > SIZE.width * 0.8 && s.chip.y < 90 && apart(s.chip, s.map), JSON.stringify(s.chip));
    check('[norfolk] the toast is under it: off to the side, nowhere near the middle of the picture', !!s.toast?.shown && s.toast.x > SIZE.width * 0.7 && s.toast.y + s.toast.h < SIZE.height * 0.4 && s.toast.w <= 300 && apart(s.toast, s.map), JSON.stringify(s.toast));
    check('[norfolk] its key is among the game’s own hints', s.hint);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-toast.png') });

    // The pack, against the ground: can everything in it be got to?
    const ground = await page.evaluate(() => {
      const g = window.game, ex = g.explore, street = ex.lobby;
      const X0 = -600, Z0 = -440, W = 1040, H = 1550;
      const floor = new Uint8Array(W * H), wall = new Uint8Array(W * H), reach = new Uint8Array(W * H);
      const span = (lo, hi, o, n) => [Math.max(0, Math.ceil(lo - o)), Math.min(n - 1, Math.floor(hi - o))];
      for (const r of ex.rects) {
        const [x0, x1] = span(r.minX, r.maxX, X0, W), [z0, z1] = span(r.minZ, r.maxZ, Z0, H);
        for (let z = z0; z <= z1; z++) floor.fill(1, z * W + x0, z * W + x1 + 1);
      }
      for (const c of ex.colliders) {
        const [x0, x1] = span(c.minX - 0.3, c.maxX + 0.3, X0, W), [z0, z1] = span(c.minZ - 0.3, c.maxZ + 0.3, Z0, H);
        for (let z = z0; z <= z1; z++) if (x1 >= x0) wall.fill(1, z * W + x0, z * W + x1 + 1);
      }
      // Out from where the game begins, a metre at a time.
      const at = g.place.at;
      const q = new Int32Array(W * H);
      let head = 0, tail = 0;
      const begin = Math.round(at.z - Z0) * W + Math.round(at.x - X0);
      reach[begin] = 1;
      q[tail++] = begin;
      while (head < tail) {
        const i = q[head++];
        const x = i % W;
        for (const j of [x + 1 < W ? i + 1 : -1, x > 0 ? i - 1 : -1, i + W, i - W]) {
          if (j < 0 || j >= W * H || reach[j] || !floor[j] || wall[j]) continue;
          reach[j] = 1;
          q[tail++] = j;
        }
      }
      const off = (px, pz, most) => {
        let best = Infinity;
        const m = Math.ceil(most) + 1;
        for (let dz = -m; dz <= m; dz++)
          for (let dx = -m; dx <= m; dx++) {
            const x = Math.round(px - X0) + dx, z = Math.round(pz - Z0) + dz;
            if (x < 0 || z < 0 || x >= W || z >= H || !reach[z * W + x]) continue;
            best = Math.min(best, Math.hypot(x + X0 - px, z + Z0 - pz));
          }
        return best;
      };
      const zones = new Set();
      for (let i = 0; i < W * H; i += 3) if (reach[i]) zones.add(street.zoneAt((i % W) + X0, Math.floor(i / W) + Z0)?.id);
      const leaves = (t) => (t.of ? t.of.flatMap(leaves) : [t]);
      const bad = [];
      let points = 0;
      // Out of doors: the walk began on the street, so all it reaches is street (a public room is only got into by
      // its door, with F); and no point is where one of those rooms stands you once you're in.
      const within = ex.interiors?.state?.inside ?? null;
      if (within) bad.push(`the walk began inside "${within}"`);
      const rooms = (ex.interiors?.defs ?? []).flatMap((d) => (d.portals ?? []).filter((q) => q.inside).map((q) => ({ id: d.id, x: q.inside.x, z: q.inside.z })));
      for (const e of g.missions.pack.entries) {
        if (e.chunk && !street.chunks.get(e.chunk)) bad.push(`${e.id}: no piece of the city called "${e.chunk}" is built`);
        for (const t of leaves(e.trigger)) {
          if (t.type === 'zone' && !zones.has(t.id)) bad.push(`${e.id}: no zone "${t.id}" can be walked into`);
          // (Where a zone says to make for, to be gone back to, is somewhere in that zone.)
          if (t.type === 'zone' && t.at && street.zoneAt(t.at[0], t.at[1])?.id !== t.id) bad.push(`${e.id}: (${t.at}) isn't in the zone "${t.id}" it's for`);
          if (t.box) {
            let n = 0;
            for (let z = Math.ceil(t.box[1]); z <= t.box[3]; z++) for (let x = Math.ceil(t.box[0]); x <= t.box[2]; x++) if (reach[(z - Z0) * W + (x - X0)]) n++;
            if (!n) bad.push(`${e.id}: none of its box (${t.box}) can be walked to`);
            const room = rooms.find((r) => r.x >= t.box[0] && r.x <= t.box[2] && r.z >= t.box[1] && r.z <= t.box[3]);
            if (room) bad.push(`${e.id}: its box (${t.box}) takes in the inside of "${room.id}"`);
          }
          if (!t.at) continue;
          points++;
          const room = rooms.find((r) => Math.hypot(r.x - t.at[0], r.z - t.at[1]) < Math.max(3, t.type === 'interact' ? t.r : 0));
          if (room) bad.push(`${e.id}: (${t.at}) is inside "${room.id}"`);
          // (The walker's own middle has to come within r: less a little for a spot, where F is only offered inside it.)
          const need = t.type === 'interact' ? t.r - 0.3 : t.r - 0.5;
          const d = off(t.at[0], t.at[1], need);
          if (!(d <= need)) bad.push(`${e.id}: (${t.at}) is ${Number.isFinite(d) ? d.toFixed(1) : 'more than ' + need.toFixed(1)} m from ground that can be walked to, and its r is ${t.r}`);
        }
      }
      // Against the clock: can each race be made? The shortest way on foot from each step to the next (eight ways from
      // each metre, never across a corner), each leg begun where the last one ended. A standing start is left from its
      // middle; any other from its edge, since the clock only starts as the walker leaves it (triggers.js: sequence).
      const SPRINT = 5.2; // (world/Explore.js)
      const dist = new Float32Array(W * H).fill(Infinity);
      const way = (from, [bx, bz], br) => {
        const touched = [];
        const buckets = new Map();
        const push = (i, d) => {
          if (d >= dist[i]) return;
          if (dist[i] === Infinity) touched.push(i);
          dist[i] = d;
          const k = Math.round(d * 10);
          (buckets.get(k) ?? buckets.set(k, []).get(k)).push(i);
        };
        for (const i of from) push(i, 0);
        let out = null;
        for (let k = 0; k <= 30000 && !out; k++) {
          const b = buckets.get(k);
          if (!b) continue;
          for (let n = 0; n < b.length && !out; n++) {
            const i = b[n], d = dist[i];
            if (Math.round(d * 10) !== k) continue;
            const x = i % W, z = (i / W) | 0;
            if ((x + X0 - bx) ** 2 + (z + Z0 - bz) ** 2 <= br * br) out = { metres: d, cell: i };
            else
              for (const [ox, oz, c] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]]) {
                const nx = x + ox, nz = z + oz;
                if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
                const j = nz * W + nx;
                if (!reach[j] || (c > 1 && (!reach[z * W + nx] || !reach[nz * W + x]))) continue;
                push(j, d + c);
              }
          }
        }
        for (const i of touched) dist[i] = Infinity;
        return out;
      };
      const disc = ([px, pz], r) => {
        const out = [];
        for (let dz = -Math.ceil(r); dz <= r; dz++)
          for (let dx = -Math.ceil(r); dx <= r; dx++) {
            const i = Math.round(pz + dz - Z0) * W + Math.round(px + dx - X0);
            if (dx * dx + dz * dz <= r * r && reach[i]) out.push(i);
          }
        return out;
      };
      const timed = (t, name, out = []) => {
        if (t.type === 'sequence' && t.within > 0) out.push([name, t]);
        (t.of ?? []).forEach((c, i) => timed(c, `${name}/${i}`, out));
        return out;
      };
      const races = [];
      for (const e of g.missions.pack.entries)
        for (const [name, t] of timed(e.trigger, e.id)) {
          // (Only one that goes from point to point can be measured this way.)
          if (!t.of.every((c) => c.type === 'near')) continue;
          let from = t.of[0].still ? disc(t.of[0].at, 0.5) : disc(t.of[0].at, t.of[0].r - 0.5);
          let metres = 0;
          for (const next of t.of.slice(1)) {
            const leg = from.length ? way(from, next.at, next.r - 0.5) : null;
            if (!leg) {
              metres = Infinity;
              break;
            }
            metres += leg.metres;
            from = [leg.cell];
          }
          const seconds = metres / SPRINT;
          races.push({ name, metres: Math.round(metres), seconds: Math.round(seconds), within: t.within });
          if (!(seconds <= t.within * 0.85)) bad.push(`${name}: ${Number.isFinite(metres) ? `${metres.toFixed(0)} m on foot, ${seconds.toFixed(0)} s at a sprint` : 'no way on foot from one step to the next'}, and it is given ${t.within} s`);
        }
      // A walk in order that isn't against the clock: how far it is on foot, the same way, beside how far it is from
      // one step's middle to the next as the crow flies. (A walk that's named for the way it goes shouldn't be led a dance.)
      const walks = [];
      for (const e of g.missions.pack.entries) {
        const t = e.trigger;
        if (e.kind !== 'mission' || t.type !== 'sequence' || t.within > 0 || !t.of.every((c) => c.type === 'near')) continue;
        let from = disc(t.of[0].at, t.of[0].r - 0.5);
        let metres = 0;
        let crow = 0;
        t.of.slice(1).forEach((next, i) => {
          const leg = from.length ? way(from, next.at, next.r - 0.5) : null;
          metres += leg ? leg.metres : Infinity;
          from = leg ? [leg.cell] : [];
          crow += Math.hypot(next.at[0] - t.of[i].at[0], next.at[1] - t.of[i].at[1]);
        });
        walks.push({ name: e.id, metres: Math.round(metres), crow: Math.round(crow), steps: t.of.length });
      }
      return { cells: tail, points, bad, races, walks, start: [at.x, at.z], rooms: new Set(rooms.map((r) => r.id)).size, doors: rooms.length };
    });
    check('[norfolk] every point of the pack is on ground that can be walked to from where you begin, out of doors; every zone and piece of the city it names is there', ground.bad.length === 0 && ground.points >= 30 && ground.cells > 100000, ground.bad.join(' | ') || `${ground.points} points, on ${ground.cells} m² of ground walked out from (${ground.start}); none of them inside a public room (${ground.rooms}, by ${ground.doors} doors)`);
    const lapOf = ground.races.find((r) => r.name === 'victory-lap');
    const poolOf = ground.races.find((r) => r.name === 'two-lengths');
    check('[norfolk] every race against the clock can be made at a sprint with time to spare, by the shortest way on foot; and neither the lap of the dome nor the pool’s two lengths can be made at a jog', ground.races.length >= 5 && ground.races.every((r) => r.seconds <= r.within * 0.85) && !!lapOf && lapOf.metres / 3.3 > lapOf.within && !!poolOf && poolOf.metres / 3.3 > poolOf.within, ground.races.map((r) => `${r.name}: ${r.metres} m, ${r.seconds} s of ${r.within}`).join('; '));

    const shoreOf = ground.walks.find((w) => w.name === 'along-the-shore');
    check('[norfolk] every walk in order can be walked from each step to the next; and the one along the shore is no further on foot than half as far again as the crow flies', ground.walks.length >= 3 && ground.walks.every((w) => Number.isFinite(w.metres) && w.metres > 0) && !!shoreOf && shoreOf.steps === 6 && shoreOf.metres <= shoreOf.crow * 1.5 && shoreOf.metres > 400 && shoreOf.metres < 1200, ground.walks.map((w) => `${w.name}: ${w.metres} m on foot, ${w.crow} m as the crow flies`).join('; '));

    // Walking up to things. (The walker's put there, as tests/norfolk-test.mjs puts it at the hall's wall.)
    await put(page, -14.8, 27);
    const dome = await look(page);
    check('[norfolk] walking up to the dome finds it and nothing else, and is the first of the plaza’s three', found(dome, 'great-dome') && dome.state.tally.found === 2 && dome.state.current?.id === 'plaza-rounds' && dome.state.current.done === 1 && dome.state.hud.track === 'Plaza Rounds 1/3', JSON.stringify([dome.state.tally.found, dome.state.current, dome.state.hud.track]));
    // The tracker points the way: to whichever of the plaza's other two is nearer, round from where the camera's turned.
    {
      const said = (metres) => (metres >= 995 ? `${(metres / 1000).toFixed(1)} km` : `${Math.max(metres < 100 ? 5 : 10, Math.round(metres / (metres < 100 ? 5 : 10)) * (metres < 100 ? 5 : 10))} m`);
      const first = await pointing(page);
      const at = first.to ? [first.to.x, first.to.z] : [0, 0];
      const off = async (by) => {
        await face(page, ...at, by);
        await sleep(450);
        return { ...(await pointing(page)), by: await turned(page, ...at) };
      };
      const ahead = await off(0);
      const right = await off(Math.PI / 2); // (the camera turned a quarter round to the left: what was ahead is on the right)
      const left = await off(-Math.PI / 2);
      const behind = await off(Math.PI);
      // How far it is to each of the other two from here, worked out again from the pack: to the edge of a round place, or of a box.
      const others = await page.evaluate(() => {
        const w = game.players[game.localSide].walk.pos;
        return game.missions.pack.entries.filter((e) => ['reflecting-pool', 'colonnade'].includes(e.id)).map(({ id, trigger: t }) => {
          if (t.type === 'near') return { id, metres: Math.hypot(t.at[0] - w.x, t.at[1] - w.z) - t.r };
          const [x0, z0, x1, z1] = t.box;
          return { id, metres: Math.hypot(Math.min(x1, Math.max(x0, w.x)) - w.x, Math.min(z1, Math.max(z0, w.z)) - w.z) };
        });
      });
      const nearer = others.sort((a, b) => a.metres - b.metres)[0];
      check('[norfolk] with a mission under way the tracker points the way: to the nearer of the plaza’s other two, and how far it is', !!first.to && first.to.id === 'plaza-rounds' && others.length === 2 && nearer.metres > 5 && Math.abs(first.metres - nearer.metres) < 0.01 && ahead.text === said(nearer.metres) && ahead.inside && ahead.track === 'Plaza Rounds 1/3', `${ahead.track}, “${ahead.text}” for ${nearer.metres.toFixed(1)} m to ${nearer.id} (${others.map((o) => `${o.id} ${o.metres.toFixed(1)} m`).join(', ')}); in its line: ${ahead.inside}`);
      check('[norfolk] its arrow is turned from straight ahead as the place is from where the camera looks: up when it’s ahead, right, left, and down when it’s behind', ahead.arrow && offBy(ahead.drawn, 0) <= 6 && offBy(right.drawn, 90) <= 6 && offBy(left.drawn, 270) <= 6 && offBy(behind.drawn, 180) <= 6 && [ahead, right, left, behind].every((w) => w.hud?.turn === w.drawn), [ahead, right, left, behind].map((w) => `camera ${w.by}° off: arrow ${w.drawn}°`).join('; '));
      // …and says which of the mission's steps that is, under its name.
      const called = await page.evaluate((id) => ((e) => e.steps[e.trigger.of.findIndex((t) => t.ids?.[0] === id)]?.title ?? null)(game.missions.pack.entries.find((e) => e.id === 'plaza-rounds')), nearer.id);
      check('[norfolk] and it names the step the arrow is to, under the mission’s name: the whole of it, inside the line', !!called && first.next === called && first.named?.text === called && first.named.under && first.named.inside && !first.named.cut && ahead.next === called && behind.next === called, JSON.stringify({ called, next: first.next, named: first.named }));
      // Every step of every mission may be the one that's named: each is written there in its turn, and has to fit whole.
      const fits = await page.evaluate(() => {
        const n = document.querySelector('.mh-track-next');
        const was = n.textContent;
        const cut = [];
        let steps = 0;
        for (const e of game.missions.pack.entries)
          for (const st of e.steps ?? []) {
            steps++;
            n.textContent = st.title;
            if (n.scrollWidth > n.clientWidth) cut.push(`${e.id}: ${st.title}`);
          }
        n.textContent = was;
        return { steps, cut, room: n.clientWidth };
      });
      check('[norfolk] every step of every mission has a name that fits that line whole', fits.steps >= 20 && fits.room > 200 && fits.cut.length === 0, `${fits.steps} steps in ${fits.room} px${fits.cut.length ? `; cut: ${fits.cut.join(' | ')}` : ''}`);
      if (SHOTS) {
        await off(-0.9);
        await page.screenshot({ path: path.join(OUT, 'missions-way.png') });
      }
      // Walked into the place with nothing more to do there but be found: by then the mission has moved on to the next.
      await face(page, ...at, 0);
    }
    // The plaza's second mission waits for its first: the list says so, and standing on its first step does nothing.
    await page.keyboard.press('j');
    await sleep(250);
    const waits = await page.evaluate(() => {
      const row = document.querySelector('.mh-row.waits[data-id=full-circle]');
      return { sub: row?.querySelector('.mh-sub')?.textContent ?? null, steps: row?.querySelectorAll('.mh-steps li').length ?? -1, parts: game.missions.state.current };
    });
    await page.keyboard.press('j');
    check('[norfolk] the plaza’s second mission waits its turn, and the list says what for', waits.sub === 'After Plaza Rounds' && waits.steps === 0 && waits.parts.id === 'plaza-rounds', JSON.stringify(waits));
    // The pool's south rim: the pool's found from here, and F is offered.
    await put(page, -15, 76.5, 700);
    const rim = await look(page);
    check('[norfolk] at the pool’s rim the pool is found, and the game’s own prompt offers F', found(rim, 'reflecting-pool') && /F\s*Make a wish/.test(rim.prompt) && rim.mine.includes('Make a wish'), `prompt: “${rim.prompt}”; spots: ${rim.mine.join(', ')}`);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-prompt.png') });
    await page.keyboard.press('f');
    await sleep(400);
    const wished = await look(page);
    check('[norfolk] F (the real key) finds the Easter egg, and its spot is gone', found(wished, 'wishing-pool') && !wished.mine.includes('Make a wish') && !/Make a wish/.test(wished.prompt), `prompt: “${wished.prompt}”; spots: ${wished.mine.join(', ') || 'none'}`);
    // Finished, it has the tracker's line for a few seconds: its name with a tick, and its own short note under it.
    const lines = await page.evaluate(() => Object.fromEntries(game.missions.pack.entries.filter((e) => e.done).map((e) => [e.id, e.done])));
    // (Its bar fills over 0.4 s: it's read when it's full, however long the frames are taking.)
    await page.waitForFunction(() => ((b) => b.firstChild.getBoundingClientRect().width >= b.getBoundingClientRect().width - 0.5)(document.querySelector('.mh-track .mh-bar')), null, { timeout: 3000 }).catch(() => {});
    const egg = await finished(page);
    check('[norfolk] an Easter egg that’s finished has the tracker’s line: its name with a gold tick, no steps to count, and its own note under it, all on the screen', egg.done?.id === 'wishing-pool' && egg.done.kind === 'egg' && egg.is && egg.kind === 'egg' && egg.title === 'Wishing Pool' && egg.track === 'Wishing Pool' && egg.count === null && egg.note === lines['wishing-pool'] && egg.note === 'It won’t come true if it’s told.' && egg.under && egg.inside && !egg.cut && egg.tick === GOLD && egg.bar === 100 && egg.way === null && egg.clock === null, JSON.stringify(egg));
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-done-egg.png') });
    await put(page, 46, 62);
    const hall = await look(page);
    const heard = await page.evaluate(() => window.__said);
    check('[norfolk] the colonnade is the third: the mission’s done, and the game’s bus has said every step', found(hall, 'colonnade') && found(hall, 'plaza-rounds') && heard.join() === 'found the-plaza,found great-dome,step plaza-rounds 1/3,found reflecting-pool,step plaza-rounds 2/3,found wishing-pool,found colonnade,found plaza-rounds', heard.join(', '));
    check('[norfolk] what’s kept is ids and times, and nothing else: what’s found and when, and the mission that follows on by its id', !!hall.kept && hall.kept.v === 1 && Object.keys(hall.kept).sort().join() === 'found,parts,sequel,v' && hall.kept.sequel === 'full-circle' && Object.values(hall.kept.found).every((v) => Number.isInteger(v)) && Object.keys(hall.kept.found).length === hall.state.tally.found && hall.state.tally.found === 6, JSON.stringify(hall.kept));

    // The mission's done while the egg still has the line: it waits its turn, has it, and gives it up.
    const still = await finished(page);
    const turn = await turnOf(page, 'plaza-rounds');
    await sleep(300);
    const rounds = await finished(page);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-done.png') });
    check('[norfolk] a mission that’s finished has it in its turn: its name with a mint tick, every step counted, its bar full, and its own note', still.done?.id === 'wishing-pool' && turn && rounds.done?.kind === 'mission' && rounds.is && rounds.kind === 'mission' && rounds.track === 'Plaza Rounds 3/3' && rounds.count === '3/3' && rounds.note === lines['plaza-rounds'] && rounds.note === 'Dome, pool and colonnade: the plaza, all of it.' && rounds.under && rounds.inside && !rounds.cut && rounds.lines === 1 && rounds.tick === MINT && rounds.bar === 100 && rounds.way === null, JSON.stringify(rounds));
    const gone = await settled(page, 12000);
    const bare = await finished(page);
    // (What it opened follows on: the first of the two, unasked. The line is that one's, with none of it done; the way
    // is drawn at the next asking, a moment on.)
    await page.waitForFunction(() => !!game.missions.state.hud.way, null, { timeout: 3000 }).catch(() => {});
    const onward = await page.evaluate(() => ((st) => ({ sequel: st.sequel, following: st.following, current: st.current, next: st.hud.next, way: st.hud.way }))(game.missions.state));
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-follows-on.png') });
    check('[norfolk] and then nothing more is said of the one that’s done: the line is the next mission’s, which follows on unasked, with none of it done, the step that’s next by name and the way to it', gone && bare.done === null && bare.track === 'Full Circle 0/4' && !bare.is && bare.note === null && onward.sequel === 'full-circle' && onward.following === null && onward.current?.id === 'full-circle' && onward.current.done === 0 && !!onward.next && !!onward.way?.text, JSON.stringify({ done: bare.done, track: bare.track, is: bare.is, note: bare.note, onward }));

    // The toasts take turns, and are gone again.
    const quiet = await page.waitForFunction(() => !game.missions.state.hud.toast && game.missions.state.hud.waiting === 0 && !document.querySelector('.mh-toast.show'), null, { timeout: 40000 }).then(() => true, () => false);
    check('[norfolk] the toasts take their turns and go: the corner is the count again', quiet);
    // The plaza's first is done: two missions were waiting on it, and their turn has come. That's said, once, in a toast
    // of its own after the mission's, and on the game's bus.
    const turn1 = await page.evaluate(() => ({ toasts: window.__toasts.map((t) => `${t.kind}:${t.title}`), open: window.__toasts.filter((t) => t.kind === 'open'), bus: [...window.__opened] }));
    const SKY = 'rgb(141, 184, 255)';
    check('[norfolk] with the plaza’s first mission done, the two that waited on it are named together in a toast of their own, after that mission’s: a hollow blue diamond, on the screen', turn1.open.length === 1 && turn1.open[0].kicker === 'New missions' && turn1.open[0].title === 'Full Circle · Two Lengths' && turn1.open[0].note === '' && turn1.open[0].hollow && turn1.open[0].rim === SKY && turn1.open[0].inside && turn1.open[0].w <= 300 && turn1.toasts.indexOf('mission:Plaza Rounds') >= 0 && turn1.toasts.indexOf('open:Full Circle · Two Lengths') === turn1.toasts.indexOf('mission:Plaza Rounds') + 1, JSON.stringify({ open: turn1.open, toasts: turn1.toasts }));
    check('[norfolk] and the game’s bus says each of them, with what it waited on', JSON.stringify(turn1.bus) === JSON.stringify([{ id: 'full-circle', city: 'norfolk', after: 'plaza-rounds' }, { id: 'two-lengths', city: 'norfolk', after: 'plaza-rounds' }]), JSON.stringify(turn1.bus));
    // The wish at the pool was come upon and made within a second: its clue was given at the rim, behind the pool's own
    // toast, and had no turn before the egg was found. So it was never said, and nothing's kept of it.
    const pool = await page.evaluate(() => ({ given: [...window.__clues], said: window.__toasts.filter((t) => t.kind === 'clue').map((t) => t.title), kept: game.missions.state.clues }));
    check('[norfolk] an Easter egg found before its clue has had a turn never has it said: the pool’s was given at the rim, and dropped when the wish was made', pool.given.join() === 'wishing-pool' && pool.said.length === 0 && pool.kept.length === 0, JSON.stringify(pool));
    // The list opens at what a toast has just said, while that's fresh: here the two missions whose turn has come, by the
    // first of them, marked. Opened later (as long again as it's fresh for, by the game's own time) nothing's marked, and
    // it's where it was left: scrolled halfway down and shut, it opens with the same row at the same place in it. Left at
    // its top, it opens from the top.
    {
      const fresh = await page.evaluate(() => {
        const h = game.missions.hud, list = document.querySelector('.mh-list');
        const read = () => {
          const row = list.querySelector('.mh-row.latest'), l = list.getBoundingClientRect(), r = row?.getBoundingClientRect();
          return { id: row?.dataset.id ?? null, state: game.missions.state.hud.latest, marked: list.querySelectorAll('.mh-row.latest').length, inside: !!row && r.top >= __reads().top - 0.5 && r.bottom <= l.bottom, lit: row ? getComputedStyle(row).backgroundColor : null, plain: getComputedStyle(list.querySelector('.mh-row:not(.latest)')).backgroundColor, top: list.scrollTop };
        };
        h.open(true);
        const first = read();
        h.open(false);
        const shut = game.missions.state.hud.latest;
        h.open(true);
        const second = read();
        // (Where the list is at: the first row with any of it in view, and how far down the list's window that row's top is.)
        const where = () => (({ id, off, scrolled, part, of }) => ({ id, off, top: scrolled, part, of }))(__reads());
        list.scrollTop = Math.round((list.scrollHeight - list.clientHeight) / 2);
        const left = where();
        h.open(false);
        h.update(12.5);
        h.open(true);
        const later = { ...read(), ...where() };
        list.scrollTop = 0;
        h.open(false);
        h.open(true);
        const topped = { ...read(), ...where() };
        h.open(false);
        const kept = game.missions.state.hud.left ?? null;
        // A row can have left the list by the time it's opened again: what's found may be forgotten, and what the pack
        // gives no hint for then has no name, and isn't listed. The list is left at a row in the middle of it, a little
        // of that row off the top; then that row, and some of those by it, are taken out of what the list is given.
        const given = h.rows;
        const ids = () => [...list.querySelectorAll('.mh-row')].map((r) => r.dataset.id);
        const away = (gone) => {
          h.rows = given;
          h.open(true);
          const all = ids(), at = Math.floor(all.length / 2);
          const row = (id) => [...list.querySelectorAll('.mh-row')].find((r) => r.dataset.id === id);
          __readAt(row(all[at]), 6);
          const was = where();
          h.open(false);
          const out = new Set(gone(all, at));
          h.rows = () => given().filter((r) => !out.has(r.id));
          const kept = game.missions.state.hud.left ?? null;
          let threw = null;
          try {
            h.open(true);
          } catch (e) {
            threw = String(e);
          }
          const now = where(), l = list.getBoundingClientRect(), r = now.id ? row(now.id).getBoundingClientRect() : null;
          const says = { at: all[at], under: all[at + 1], under2: all[at + 2], over: all[at - 1], was, kept, now, whole: !!r && r.top >= __reads().top - 1 && r.bottom <= l.bottom + 1, rows: ids().length, marked: list.querySelectorAll('.mh-row.latest').length, threw };
          list.scrollTop = 0;
          h.open(false);
          h.rows = given;
          return says;
        };
        const gone = {
          one: away((all, at) => [all[at]]),
          under: away((all, at) => [all[at], all[at + 1]]),
          both: away((all, at) => [all[at], all[at + 1], all[at - 1]]),
          all: away((all) => all),
        };
        return { first, shut, second, left, later, topped, kept, gone, after: game.missions.state.hud.left ?? null };
      });
      check('[norfolk] the list, opened while what a toast last said is fresh, has that row marked and in view: the first of the missions whose turn has come, a little lighter than the rest; shut, nothing is marked; opened again, it still is', fresh.first.id === 'full-circle' && fresh.first.state === 'full-circle' && fresh.first.marked === 1 && fresh.first.inside && fresh.first.lit !== fresh.first.plain && fresh.shut === null && fresh.second.id === 'full-circle', JSON.stringify(fresh));
      check('[norfolk] scrolled halfway down, shut, and opened later: nothing’s marked, and the list is where it was left, the same row at the same place in it', fresh.later.state === null && fresh.later.marked === 0 && fresh.left.top > 100 && !!fresh.left.id && fresh.later.id === fresh.left.id && Math.abs(fresh.later.off - fresh.left.off) <= 1, JSON.stringify({ left: fresh.left, later: { id: fresh.later.id, off: fresh.later.off, top: fresh.later.top, marked: fresh.later.marked } }));
      check('[norfolk] left at its top and shut, it opens from the top, and nothing of where it was is kept', fresh.topped.top === 0 && fresh.topped.marked === 0 && fresh.kept === null, JSON.stringify({ topped: { id: fresh.topped.id, off: fresh.topped.off, top: fresh.topped.top }, kept: fresh.kept }));
      {
        const g = fresh.gone;
        // (Left at a row with 6px of it off the top of what can be read, under its part's heading; what the list opens
        // at instead has none of it under there, and that same heading over it.)
        const leftAt = (c) => !!c.at && c.was.id === c.at && Math.abs(c.was.off + 6) <= 1 && c.kept === c.at && !c.threw;
        const opensAt = (c, id) => leftAt(c) && !!id && c.now.id === id && Math.abs(c.now.off) <= 1 && c.whole && c.marked === 0 && !!c.now.part && c.now.part === c.now.of;
        const brief = (c) => ({ at: c.at, was: c.was, now: c.now, whole: c.whole, marked: c.marked, rows: c.rows, threw: c.threw });
        check('[norfolk] the row the list was left at has gone from it: it opens at the row that was under that one, all of it, at the top of the list’s window under its part’s heading, with nothing marked', opensAt(g.one, g.one.under), JSON.stringify({ under: g.one.under, ...brief(g.one) }));
        check('[norfolk] with that one gone as well, it’s the row that was over it; and with the rows on both sides gone, the next one down', opensAt(g.under, g.under.over) && opensAt(g.both, g.both.under2), JSON.stringify({ over: g.under.over, one: brief(g.under), under2: g.both.under2, both: brief(g.both) }));
        check('[norfolk] and with no row left at all it’s the list from the top, and nothing goes wrong; the rows back, nothing of all that is kept', leftAt(g.all) && g.all.rows === 0 && g.all.now.id === null && g.all.now.top === 0 && fresh.after === null, JSON.stringify({ ...brief(g.all), after: fresh.after }));
      }
      // Opened far down, the list would show rows and nothing to say what they're rows of. So the heading of the part
      // that's being read is held at the top of the list's window: its name and its count, as wide as the list, and
      // nothing of the rows that go under it showing through. At the list's top none is held, and each is as it was.
      {
        const heldOver = async (nth) => {
          const put = await page.evaluate((nth) => {
            const h = game.missions.hud;
            h.open(true);
            const rows = [...document.querySelectorAll('.mh-list .mh-part')][nth].querySelectorAll('.mh-row');
            return rows.length > 2 ? __readAt(rows[2], 6) : null;
          }, nth);
          await sleep(200);
          return page.evaluate((put) => {
            const { head, off, of, part, list } = __reads(), kinds = game.missions.engine.tally().kinds;
            const counts = { Missions: kinds.mission, Places: kinds.discovery, 'Easter eggs': kinds.egg };
            return { put, off, of, part, state: game.missions.state.hud.part, head: __head(head), pin: __pin(), tally: counts[of]?.join('/') ?? null, across: list.scrollWidth <= list.clientWidth, places: [...list.querySelectorAll('.mh-part h3')].map((h) => getComputedStyle(h).position).join() };
          }, put);
        };
        // (The glass is the pane's, and nothing in it has a ground of its own: not the list, and not what's held over it.)
        const GLASS = 'rgba(10, 12, 18, 0.86)', NONE = 'rgba(0, 0, 0, 0)';
        const onGlass = (pin) => pin.glass.pane === GLASS && pin.glass.list === NONE && pin.bg === NONE;
        // (Held: the pin has its words, where it's read from; and its own place, which has gone off the top, has them unseen.)
        const good = (c, name) => c.put === -6 && c.off === -6 && c.of === name && c.part === name && c.state === name && !!c.head && c.head.says === name && c.head.held && !c.head.seen && !c.head.ruled && c.head.at < 0 && c.across
          && c.pin.shown && c.pin.pinned && c.pin.held === 1 && c.pin.says === name && c.pin.count === c.tally && c.pin.at === 0 && c.pin.wide && c.pin.covers && c.pin.image && c.pin.colour === 'rgba(255, 255, 255, 0.7)' && onGlass(c.pin) && c.pin.foot > 20 && Math.abs(c.pin.cut - c.pin.foot) <= 0.5 && c.pin.under >= 1;
        const missions = await heldOver(0);
        const places = await heldOver(1);
        if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-list-heading.png') });
        check('[norfolk] part-way down the list, the heading of the part that’s being read is held at the top of the list’s window, over the rows: its name and its count, as wide as the list, and unseen in its own place; among the missions, and among the places', good(missions, 'Missions') && good(places, 'Places'), JSON.stringify({ missions: { ...missions, pin: undefined }, places: { ...places, pin: undefined } }));
        check('[norfolk] and it’s on the list’s own glass, with no ground of its own to make a band across the list: the glass is what the list is in, the list is cut off at the foot of the heading’s words with the row that’s under them, and the words are written over the cut', [missions, places].every((c) => c.pin.shown && onGlass(c.pin) && c.pin.covers && c.pin.under >= 1 && Math.abs(c.pin.cut - c.pin.foot) <= 0.5), JSON.stringify({ missions: missions.pin, places: places.pin }));
        // And to the eye: on a ground that isn't one colour, the strip with its words out of sight is the bare glass, to the pixel.
        const glass = await strip(page);
        check('[norfolk] pictured on a ground of bands and colours, the held heading’s strip with its words out of sight is the bare glass, pixel for pixel: no ground of its own, and nothing of the row under it', glass.held && glass.under >= 1 && glass.same && glass.words, JSON.stringify(glass));
        // None of that moves with the list, or is held by the stylesheet: where one part ends and the next begins, the
        // next one's heading goes under the cut in its own place, like a row, and has the pin when it's all under.
        const edge = await page.evaluate(async () => {
          const list = document.querySelector('.mh-list'), l = list.getBoundingClientRect(), next = list.querySelectorAll('.mh-part')[1], h = next.querySelector('h3');
          const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          const base = list.scrollTop + next.getBoundingClientRect().top - l.top, out = [];
          for (const d of [-40, -14, -2, 2, 30]) {
            list.scrollTop = base + d;
            await frame();
            const pin = __pin(), seen = __seen();
            out.push({ d, shows: ((x) => (x ? Math.round((x[1] - x[0]) * 10) / 10 : 0))(seen.heads.find((x) => x.says === h.firstChild.textContent && x.seen)?.span), says: pin.says ?? null, state: game.missions.state.hud.part, at: pin.at, foot: pin.foot, cut: pin.cut, moved: pin.moved, through: seen.through, twice: seen.twice, over: seen.over });
          }
          return out;
        });
        check('[norfolk] where one part ends and the next begins, the next one’s heading goes under the held one’s words like a row, cut off at the same line, and has their place once it’s all under: the words and the cut don’t move, nothing is over anything, and no heading is seen twice',
          edge.length === 5 && edge.every((e) => e.at === 0 && !e.moved && e.foot === edge[0].foot && Math.abs(e.cut - e.foot) <= 0.5 && e.through === 0 && e.twice === 0 && e.over === 0 && e.says === e.state) && edge.slice(0, 3).every((e) => e.says === 'Missions') && edge.slice(3).every((e) => e.says === 'Places')
          && Math.abs(edge[0].shows - edge[0].foot) <= 0.5 && Math.abs(edge[1].shows - 14) <= 1.5 && edge[2].shows <= 3.5 && edge[3].shows === 0 && edge[4].shows === 0 && places.places.split(',').length === 3 && !places.places.includes('sticky'), JSON.stringify({ edge, places: places.places }));
        // The page's own work is late while a thumb scrolls the list, or a wheel does: by a frame, or by many. Held back
        // altogether, what's drawn of the list is still right at every step of the way: only the pin's words are late.
        const late = await behind(page);
        check('[norfolk] scrolled with the page’s own work held back, as it is for a frame or for many while a list is scrolled: no row is where a heading is to be seen, no heading is seen twice or over another, and the pin and the cut never move; all that’s late is whose words the pin has', clean(late), JSON.stringify(late));
        // The list is long, and its headings are the way about it: a click on one goes on to the next part.
        const way = await hopping(page, (x, y) => page.mouse.click(x, y));
        if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-list-hop.png') });
        check('[norfolk] a part’s heading is the way on to the next part: each has a control with no words that says where it goes, all of the heading is its to click, and a click on the first one holds the second part’s at the top, one on that goes on to the last part, and one more is back at the list’s top; at the list’s very end no heading is left part-way under another’s words', about(way), JSON.stringify(way));
        // At the list's own top: no heading held, and each as it always was.
        await page.evaluate(() => (document.querySelector('.mh-list').scrollTop = 0));
        await sleep(200);
        const rest = await page.evaluate(() => {
          const list = document.querySelector('.mh-list');
          const heads = [...list.querySelectorAll('.mh-part h3')].map((h) => __head(h));
          const out = { heads: heads.map((h) => ({ says: h.says, at: h.at, held: h.held, seen: h.seen, ruled: h.ruled, bg: h.bg, colour: h.colour, covers: h.covers })), held: __reads().part, state: game.missions.state.hud.part, pin: __pin() };
          game.missions.hud.open(false);
          return { ...out, kept: game.missions.state.hud.left ?? null };
        });
        check('[norfolk] and at the list’s own top none is held, and nothing is cut off: each is in its own place, to be seen there, as it always was', rest.heads.length === 3 && rest.heads.every((h) => !h.held && h.seen && h.ruled && h.bg === 'rgba(0, 0, 0, 0)' && h.colour === 'rgba(255, 255, 255, 0.7)') && rest.heads[0].at > 20 && rest.heads[0].covers && !rest.pin.shown && !rest.pin.pinned && rest.pin.held === 0 && rest.pin.cut === 0 && rest.held === null && rest.state === null && rest.kept === null, JSON.stringify(rest));
      }
    }

    // The list.
    await page.keyboard.press('j');
    await sleep(250);
    const list = await page.evaluate(() => {
      const l = document.querySelector('.mh-list');
      const r = l.getBoundingClientRect();
      return { open: !l.hidden, text: l.innerText, rows: l.querySelectorAll('.mh-row').length, foundRows: l.querySelectorAll('.mh-row.found').length, parts: [...l.querySelectorAll('h3')].map((h) => h.textContent), fits: r.bottom <= innerHeight && r.right <= innerWidth && r.width <= 300, state: game.missions.state.hud };
    });
    check('[norfolk] J opens the list: missions, places and Easter eggs, each with its count', list.open && list.state.open && list.parts.length === 3 && /Missions/i.test(list.parts[0]) && /Places/i.test(list.parts[1]) && /Easter eggs/i.test(list.parts[2]) && list.fits && list.foundRows === hall.state.tally.found, `${list.parts.join(' · ')}; ${list.rows} rows, ${list.foundRows} found`);
    check('[norfolk] what’s found is named in it; what isn’t has only its hint, and an egg nothing at all', /The Great Dome/.test(list.text) && /Wishing Pool/.test(list.text) && /A lawn, some blocks south/.test(list.text) && !/The Green/.test(list.text) && !/Curtain Call/.test(list.text) && !/Battleship Pier/.test(list.text) && /more to find/.test(list.text), list.text.replace(/\s+/g, ' ').slice(0, 220));
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-list.png') });
    await page.keyboard.press('j');
    await sleep(200);
    check('[norfolk] and J again shuts it', await page.evaluate(() => document.querySelector('.mh-list').hidden && !game.missions.state.hud.open));

    // Going back: what's found has a control on its row in the list, and choosing it gives the tracker's line to the way there.
    {
      await page.evaluate(() => (window.__said.length = 0));
      await page.keyboard.press('j');
      await sleep(250);
      const offered = await going(page);
      const mine = offered.rows.filter((r) => r.found);
      const dome = offered.rows.find((r) => r.id === 'great-dome');
      check('[norfolk] in the list each thing found has a control to be shown the way back to it, named for it; what isn’t found has none', mine.length === 6 && mine.every((r) => r.go && !r.on && r.pressed === 'false' && r.within && r.w >= 24 && r.h >= 24) && offered.rows.filter((r) => !r.found).every((r) => !r.go) && dome?.label === 'Show the way back to The Great Dome' && offered.revisiting === null && offered.back === null, JSON.stringify({ found: mine.map((r) => r.id), label: dome?.label, others: offered.rows.filter((r) => !r.found && r.go).map((r) => r.id) }));
      // The real mouse, on the dome's: the list shuts, and the line is the dome's.
      await page.click('.mh-row[data-id=great-dome] .mh-go');
      await sleep(400);
      const pinned = await going(page);
      check('[norfolk] a click on the dome’s shuts the list and gives the tracker’s line to the way back: its name with a find’s gold diamond, how far, and no steps to count', pinned.revisiting === 'great-dome' && !pinned.open && pinned.back?.id === 'great-dome' && pinned.track === 'The Great Dome' && pinned.is && pinned.kind === 'discovery' && pinned.mark === GOLD && !pinned.count && !pinned.bar && pinned.inside && !pinned.cut && pinned.metres > 20 && pinned.way?.text === farAs(pinned.metres) && pinned.clock === null, JSON.stringify({ revisiting: pinned.revisiting, open: pinned.open, track: pinned.track, way: pinned.way, metres: pinned.metres?.toFixed(1), mark: pinned.mark, inside: pinned.inside }));
      const toward = async (by) => {
        await face(page, pinned.to.x, pinned.to.z, by);
        await sleep(450);
        return (await going(page)).way?.turn ?? null;
      };
      const ahead = await toward(0);
      const right = await toward(Math.PI / 2);
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-back.png') });
      check('[norfolk] its arrow is to the dome, round from where the camera looks, as a mission’s is to its next step', ahead !== null && offBy(ahead, 0) <= 6 && offBy(right, 90) <= 6, `ahead ${ahead}°, with the camera a quarter round to the left ${right}°`);
      // In the list again its control is lit; a click on that stops it, and the list stays for another to be chosen.
      await page.keyboard.press('j');
      await sleep(250);
      const lit = (await going(page)).rows.find((r) => r.id === 'great-dome');
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-back-list.png') });
      await page.click('.mh-row[data-id=great-dome] .mh-go');
      await sleep(300);
      const stopped = await going(page);
      check('[norfolk] in the list its control is lit and says so; a click on it stops, the line is the mission’s again (the one that follows on), and the list stays open', lit?.on && lit.pressed === 'true' && lit.label === 'Stop showing the way to The Great Dome' && stopped.revisiting === null && stopped.back === null && stopped.track === 'Full Circle 0/4' && stopped.open && stopped.rows.every((r) => !r.on), JSON.stringify({ lit, revisiting: stopped.revisiting, track: stopped.track, open: stopped.open }));
      // The Easter egg at the pool's rim, chosen and walked back to: there, it's let go of and said over again as it was.
      await page.click('.mh-row[data-id=wishing-pool] .mh-go');
      await sleep(300);
      const toEgg = await going(page);
      await put(page, -15, 76.5, 600);
      const there = await finished(page);
      const let2 = await going(page);
      check('[norfolk] an Easter egg gone back to is said over again when the walker’s there: its line as it was when it was found, and nothing is being gone back to any more', toEgg.back?.id === 'wishing-pool' && toEgg.kind === 'egg' && !toEgg.open && let2.revisiting === null && let2.back === null && there.done?.id === 'wishing-pool' && there.note === 'It won’t come true if it’s told.' && there.tick === GOLD && there.inside, JSON.stringify({ to: toEgg.back, done: there.done, revisiting: let2.revisiting }));
      // A place, the same: it has no line of its own, so it's its note that's said. (In its turn, after the egg. And the
      // colonnade, not the dome: under the dome's south side is a step of the mission that's next, which is for later.)
      await page.evaluate(() => game.missions.revisit('colonnade'));
      await put(page, 46, 62, 600);
      const turn = await turnOf(page, 'colonnade');
      await sleep(300);
      const again = await finished(page);
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-back-there.png') });
      const note = await page.evaluate(() => game.missions.pack.entries.find((e) => e.id === 'colonnade').note);
      const heard = await page.evaluate(() => [...window.__said]);
      check('[norfolk] a place gone back to is said over again by its note, all of it on the screen; and nothing was found, or forgotten, by any of this', turn && again.done?.kind === 'discovery' && again.track === 'The Colonnade' && again.note === note && again.under && again.inside && !again.cut && again.lines >= 1 && again.lines <= 3 && again.tick === MINT && heard.length === 0 && let2.found === 6 && (await going(page)).found === 6, JSON.stringify({ done: again.done, lines: again.lines, inside: again.inside, heard }));
      await settled(page, 12000);
    }

    // Following: a mission that isn't done has the same arrow on its row in the list, and choosing it gives it the
    // tracker's line from the first, before any of it is done.
    {
      await page.evaluate(() => (window.__said.length = 0));
      const hears = (what, timeout = 6000) => page.waitForFunction((what) => window.__said.includes(what), what, { timeout }).then(() => true, () => false);
      const now = () => page.evaluate(() => ({ following: game.missions.state.following, current: game.missions.state.current, revisiting: game.missions.state.revisiting, open: game.missions.state.hud.open, track: game.missions.state.hud.track, next: game.missions.state.hud.next, back: game.missions.state.hud.back, found: game.missions.state.tally.found }));
      await page.keyboard.press('j');
      await sleep(250);
      const rows0 = await leads(page);
      const offered = rows0.filter((r) => r.lead);
      const lap0 = rows0.find((r) => r.id === 'victory-lap');
      check('[norfolk] in the list each mission that isn’t done, and whose turn has come, has a control to follow it, named for it, beside the count of its steps; the one that follows on is lit already, unasked; nothing else has one', offered.map((r) => r.id).join() === 'full-circle,two-lengths,to-the-river,crosstown,postcards' && offered.every((r) => !r.found && !r.waits && r.on === (r.id === 'full-circle') && r.pressed === String(r.id === 'full-circle') && r.within && r.clear && r.w >= 24 && r.h >= 24 && /^0\/\d$/.test(r.n ?? '')) && offered.find((r) => r.id === 'full-circle')?.label === 'Stop following Full Circle' && offered.find((r) => r.id === 'to-the-river')?.label === 'Follow Down to the River' && !!lap0?.waits && !lap0.lead && (await now()).following === null, JSON.stringify(rows0.filter((r) => r.lead || r.id === 'victory-lap')));
      // The one that follows on is let go of like anything followed: a click on its lit control, and the line is nobody's.
      await page.click('.mh-row[data-id=full-circle] .mh-lead');
      await sleep(300);
      const letGoNow = await now();
      const rowsLetGo = await leads(page);
      const sequel1 = await page.evaluate(() => game.missions.state.sequel);
      check('[norfolk] a click on its lit control lets go of it: the line is nobody’s, nothing in the list is lit, and the list stays open to choose another', sequel1 === null && letGoNow.following === null && letGoNow.current === null && letGoNow.track === null && letGoNow.open && rowsLetGo.filter((r) => r.lead).length === 5 && rowsLetGo.every((r) => !r.on), JSON.stringify({ sequel: sequel1, track: letGoNow.track, open: letGoNow.open, lit: rowsLetGo.filter((r) => r.on).map((r) => r.id) }));
      // The real mouse, on the walk to the river: the list shuts, and the line is the walk's, with the way to where it sets out.
      await page.click('.mh-row[data-id=to-the-river] .mh-lead');
      await sleep(500);
      const led = await pointing(page);
      const chosen = await now();
      const setsOut = await page.evaluate(() => game.missions.pack.entries.find((e) => e.id === 'to-the-river').trigger.of[0].at);
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-follow.png') });
      check('[norfolk] a click on one shuts the list and gives the tracker’s line to that mission with none of it done: its name, its steps to do, and the way to where it sets out', chosen.following === 'to-the-river' && !chosen.open && chosen.current?.done === 0 && led.track === 'Down to the River 0/3' && led.to?.id === 'to-the-river' && led.to.x === setsOut[0] && led.to.z === setsOut[1] && led.metres > 100 && led.text === farAs(led.metres) && led.arrow && led.inside && !led.cut && (await page.evaluate(() => window.__said.length)) === 0, JSON.stringify({ chosen, track: led.track, to: led.to, text: led.text, metres: Math.round(led.metres) }));
      // Another mission gets further meanwhile (the dome's east side is a step of the plaza's second): it's said as that
      // mission's, and the line stays the walk's.
      await put(page, 49.2, -37.1, 500);
      const stepped = await hears('step full-circle 1/4');
      const toasted = await page.waitForFunction(() => /^Full Circle/.test(game.missions.state.hud.toast?.kicker ?? ''), null, { timeout: 8000 }).then(() => true, () => false);
      await sleep(300);
      const kept = await pointing(page);
      const still = await now();
      check('[norfolk] the line of a mission that’s followed names where it sets out, and goes on naming it while another mission gets further', led.next === 'Theatre Row' && !!led.named?.under && led.named.inside && !led.named.cut && kept.next === 'Theatre Row', JSON.stringify({ led: led.named, kept: kept.next }));
      check('[norfolk] another mission’s step is said as that mission’s, in its toast and on the bus, and the line stays with the one that’s followed', stepped && toasted && still.following === 'to-the-river' && still.current?.id === 'to-the-river' && kept.track === 'Down to the River 0/3' && kept.to?.id === 'to-the-river' && kept.text === farAs(kept.metres), JSON.stringify({ stepped, toasted, still, track: kept.track }));
      // In the list its control is lit. A click on it again stops: the line is the mission that last got somewhere.
      await page.keyboard.press('j');
      await sleep(250);
      const rows1 = await leads(page);
      const lit = rows1.find((r) => r.id === 'to-the-river');
      if (SHOTS) {
        await page.evaluate(() => document.querySelector('.mh-row[data-id=to-the-river]').scrollIntoView({ block: 'center' }));
        await page.screenshot({ path: path.join(OUT, 'missions-follow-list.png') });
      }
      await page.click('.mh-row[data-id=to-the-river] .mh-lead');
      await sleep(300);
      const stopped = await now();
      const rows2 = await leads(page);
      check('[norfolk] in the list its control is lit and says so; a click on it stops, the list stays open, and the line is the mission that last got somewhere', !!lit?.on && lit.pressed === 'true' && lit.label === 'Stop following Down to the River' && rows1.filter((r) => r.on).length === 1 && stopped.following === null && stopped.open && stopped.track === 'Full Circle 1/4' && rows2.every((r) => !r.on) && rows2.find((r) => r.id === 'to-the-river')?.label === 'Follow Down to the River', JSON.stringify({ lit, stopped }));
      // Following a mission lets go of what was being gone back to. Going back to something afterwards is a turn aside:
      // the way back has the line, and the mission has it again when that's let go of.
      await page.evaluate(() => game.missions.revisit('great-dome'));
      const aside = await now();
      await page.click('.mh-row[data-id=postcards] .mh-lead');
      await sleep(300);
      const swapped = await now();
      await page.evaluate(() => game.missions.revisit('great-dome'));
      await sleep(300);
      const turned2 = await now();
      await page.evaluate(() => game.missions.revisit(null));
      await sleep(300);
      const resumed2 = await now();
      check('[norfolk] the step that’s named is the line’s own mission’s: a side of the dome for the one that last got somewhere, a view for the one that’s followed next; and the way back to something names none', ['North side', 'South side'].includes(stopped.next) && typeof swapped.next === 'string' && /,/.test(swapped.next) && swapped.next === resumed2.next && turned2.next === null, JSON.stringify({ stopped: stopped.next, swapped: swapped.next, back: turned2.next, resumed: resumed2.next }));
      check('[norfolk] following a mission lets go of what was being gone back to; going back afterwards has the line for as long as it lasts, and the mission is still followed', aside.revisiting === 'great-dome' && swapped.revisiting === null && swapped.back === null && swapped.following === 'postcards' && !swapped.open && swapped.track === 'Postcards 0/4' && turned2.following === 'postcards' && turned2.back?.id === 'great-dome' && turned2.track === 'The Great Dome' && resumed2.track === 'Postcards 0/4' && resumed2.back === null, JSON.stringify({ aside: aside.revisiting, swapped, turned: turned2.track, resumed: resumed2.track }));
      // As it was, for what comes after: nothing followed, and the dome's east side still to walk to. (The walker's off
      // that side first: reset while still standing on it, the step would be got again by the very next frame.)
      await put(page, 46, 62, 300);
      await page.evaluate(() => (game.missions.follow(null), game.missions.reset(['full-circle'])));
      await sleep(300);
      await page.waitForFunction(() => !game.missions.state.hud.toast && game.missions.state.hud.waiting === 0, null, { timeout: 12000 }).catch(() => {});
      const after = await now();
      check('[norfolk] and none of it found anything, or is kept: stopped, there’s no line, and what’s kept has no word of what was followed', after.following === null && after.track === null && after.current === null && after.found === 6 && Object.keys((await look(page)).kept).sort().join() === 'found,parts,v', JSON.stringify(after));
    }

    // H: the game's hints go, and the count with them.
    await page.keyboard.press('h');
    await sleep(200);
    const hidden = await look(page);
    await page.keyboard.press('h');
    await sleep(200);
    const back = await look(page);
    check('[norfolk] H puts the count away with the game’s other hints, and H again brings it back', !hidden.chip.shown && back.chip.shown);

    // A picture being taken: nothing over it, and nothing found by the walker being stood somewhere for it.
    const before = hall.state.tally.found;
    const photo = await page.evaluate(async () => {
      const street = game.explore.lobby;
      const out = [];
      for (const id of Object.keys(game.city.shots)) {
        await street.photo(id);
        await new Promise((r) => setTimeout(r, 400));
        const layer = document.querySelector('.missions-hud');
        out.push({ id, display: getComputedStyle(layer).display, live: game.missions.state.live, found: game.missions.state.tally.found, spots: game.explore.spots.filter((s) => String(s.id).startsWith('find:')).length });
      }
      await street.photo(null);
      await new Promise((r) => setTimeout(r, 400));
      return out;
    });
    check('[norfolk] while each fixed view is pictured there’s nothing of it over the picture, and nothing is found', photo.length === 3 && photo.every((p) => p.display === 'none' && !p.live && p.found === before && p.spots === 0), JSON.stringify(photo));
    const after = await look(page);
    check('[norfolk] and it’s back when the camera’s your own again', after.layer.shown && after.state.live);

    // The page goes on air (it can't, having begun as a game; but if it did): put away at once, by each of the ways the game says so.
    for (const [how, on, off] of [
      ['the page’s class', () => document.body.classList.add('stream'), () => document.body.classList.remove('stream')],
      ['the game’s stream', () => (game.stream = {}), () => (game.stream = null)],
      ['the start screen', () => (lobby.streaming = true), () => (lobby.streaming = false)],
    ]) {
      const was = (await look(page)).state;
      const n = was.tally.found;
      await page.evaluate(on);
      // Somewhere there's something to find, a clue to be given, and a spot to press.
      await put(page, 41, 144.5, 600);
      const air = await look(page);
      // (Away from it before it's off air again: off air, the next frame there finds the place.)
      await put(page, 30, 78, 300);
      await page.evaluate(off);
      check(`[norfolk] on air by ${how}: nothing on the screen, nothing found, no clue given, no spot of its own anywhere`, !air.layer.shown && !air.state.live && air.state.onAir && air.state.tally.found === n && air.state.clues.join() === was.clues.join() && !air.state.clues.includes('curtain-call') && air.mine.length === 0 && !/Take a bow/.test(air.prompt), JSON.stringify([air.layer.shown, air.state.live, air.state.tally.found, air.state.clues, air.mine]));
    }
    await put(page, 41, 144.5, 700);
    const pavilion = await look(page);
    check('[norfolk] and off air again it carries on: the pavilion’s found, and F is offered under its roof', found(pavilion, 'open-pavilion') && /Take a bow/.test(pavilion.prompt), `prompt: “${pavilion.prompt}”`);

    // Under the roof with nothing done: the Easter egg that's here has a clue, and gives it. A toast of its own after the
    // pavilion's, with the clue and not the egg's name; and the list has a line for the egg from now on.
    const hinted = await page.waitForFunction(() => game.missions.state.hud.toast?.kind === 'clue', null, { timeout: 15000 }).then(() => true, () => false);
    await sleep(450);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-clue.png') });
    const clue = await page.evaluate(() => {
      const e = game.missions.pack.entries.find((x) => x.id === 'curtain-call');
      const [before, toast] = window.__toasts.slice(-2);
      game.missions.hud.open(true);
      // (Nothing scrolls it here: the list opens at what the toast has just said.)
      const row = document.querySelector('.mh-row[data-id=curtain-call]');
      const box = row?.getBoundingClientRect(), list = document.querySelector('.mh-list').getBoundingClientRect(), name = row?.querySelector('.mh-name');
      return {
        words: e.clue, name: e.title, toast, before: before && `${before.kind}:${before.title}`,
        state: game.missions.state.clues, kept: JSON.parse(localStorage.getItem('missions:norfolk')).clues ?? null,
        given: [...window.__clues], said: window.__said.filter((x) => /curtain-call/.test(x)),
        row: row && { clued: row.classList.contains('clued'), found: row.classList.contains('found'), name: name.textContent, rim: getComputedStyle(row.querySelector('.mh-gem')).borderTopColor, hollow: getComputedStyle(row.querySelector('.mh-gem')).backgroundColor === 'rgba(0, 0, 0, 0)', way: !!row.querySelector('.mh-go, .mh-lead'), inside: box.left >= list.left && box.right <= list.right && box.top >= list.top && box.bottom <= list.bottom, latest: row.classList.contains('latest'), scrolled: document.querySelector('.mh-list').scrollTop > 0, cut: name.scrollWidth > name.clientWidth + 1 },
        named: document.querySelector('.mh-list').textContent.includes(e.title),
      };
    });
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-clue-list.png') });
    const left = await page.evaluate(() => (game.missions.hud.open(false), game.missions.hud._now?.kind === 'clue' ? game.missions.hud._now.left : null));
    check('[norfolk] under the pavilion roof with nothing done, the Easter egg there gives its clue: a toast after the pavilion’s own, “A clue”, a hollow gold diamond, on the screen; what it says is the clue, and not the egg’s name', hinted && clue.toast?.kind === 'clue' && clue.toast.kicker === 'A clue' && clue.toast.title === clue.words && clue.toast.note === '' && clue.toast.hollow && clue.toast.rim === GOLD && clue.toast.inside && clue.toast.w <= 300 && clue.before === 'discovery:The Open Pavilion' && !clue.words.includes(clue.name), JSON.stringify({ toast: clue.toast, before: clue.before }));
    check('[norfolk] it’s given once and kept by the egg’s id alone; nothing of it goes on the game’s bus', clue.given.filter((id) => id === 'curtain-call').length === 1 && clue.state.includes('curtain-call') && clue.kept?.['curtain-call'] === 1 && Object.values(clue.kept).every((v) => v === 1) && clue.said.length === 0, JSON.stringify({ given: clue.given, kept: clue.kept, said: clue.said }));
    check('[norfolk] and the list has a line for the egg from then on: its clue, whole, with a gold rim to its diamond; still no name, and no way shown to it', !!clue.row && clue.row.clued && !clue.row.found && clue.row.name === clue.words && clue.row.rim === GOLD && clue.row.hollow && !clue.row.way && clue.row.inside && !clue.row.cut && !clue.named, JSON.stringify(clue.row));
    check('[norfolk] the list, opened while the clue is on the screen, opens at that line, far down it, and has it marked', !!clue.row && clue.row.latest && clue.row.inside && clue.row.scrolled, JSON.stringify(clue.row));

    // What a find does besides its toast: the walker's pleased with itself, and then it isn't.
    const pressed = Date.now();
    await page.keyboard.press('f');
    // (Found while its clue is still on the screen: the clue gives way at once, and doesn't see its time out. As soon as
    // the egg's found, whatever of the clue is still up has no time left; and the egg's own toast is next.)
    const cut = await page.waitForFunction(() => game.missions.engine.has('curtain-call'), null, { timeout: 3000 }).then(() => page.evaluate(() => ((n) => !n || n.kind !== 'clue' || n.left <= 0)(game.missions.hud._now)), () => false);
    const gave = await page.waitForFunction(() => game.missions.state.hud.toast?.kind === 'egg', null, { timeout: 6000 }).then(() => Date.now() - pressed, () => null);
    await sleep(Math.max(0, 500 - (Date.now() - pressed)));
    const bow = await page.evaluate(() => ({ kept: 'curtain-call' in JSON.parse(localStorage.getItem('missions:norfolk')).found, emoting: !!game.missions.emoting, clip: !!game.players[game.localSide]._emote, paper: game.confetti?.points?.visible ?? game.confetti?.live ?? null }));
    check('[norfolk] F under the pavilion roof: the Easter egg, and the walker throws its arms up', bow.kept && bow.emoting && bow.clip, JSON.stringify(bow));
    const over = await page.waitForFunction(() => !game.missions.emoting && !game.players[game.localSide]._emote, null, { timeout: 12000 }).then(() => true, () => false);
    check('[norfolk] and is itself again a few seconds on', over);
    const bowed = await page.evaluate(() => {
      game.missions.hud.open(true);
      const row = document.querySelector('.mh-row[data-id=curtain-call]');
      const out = { found: !!row?.classList.contains('found'), clued: !!row?.classList.contains('clued'), name: row?.querySelector('.mh-name').textContent ?? null, state: game.missions.state.clues, kept: JSON.parse(localStorage.getItem('missions:norfolk')).clues ?? {} };
      game.missions.hud.open(false);
      return out;
    });
    check('[norfolk] found, its clue has done its work: it gave way to the egg’s own toast at once, the row has the egg’s name, and nothing’s kept of the clue', cut && gave !== null && (left === null || left < 2 || gave < left * 1000 - 1000) && bowed.found && !bowed.clued && bowed.name === 'Curtain Call' && !bowed.state.includes('curtain-call') && !('curtain-call' in bowed.kept), JSON.stringify({ left, cut, gave, bowed }));

    // The second mission, now that the first is done: once round the dome, a side at a time.
    await page.evaluate(() => (window.__said.length = 0));
    for (const [x, z] of [[-14.8, -101.1], [49.2, -37.1], [-14.8, 26.9], [-78.8, -37.1]]) await put(page, x, z, 350);
    const round = await page.evaluate(() => window.__said);
    const circled = Date.now();
    const circle = await finished(page);
    check('[norfolk] once round the dome is the second mission, said a side at a time', round.join() === 'step full-circle 1/4,step full-circle 2/4,step full-circle 3/4,found full-circle', round.join(', '));

    {
      // The plaza's third, now that the second is done: the same lap against the clock, from a standing start. (The walker
      // is put from side to side, so it's no race: it's the clock that's looked at.)
      const LAP = [[-14.8, -101.1], [49.2, -37.1], [-14.8, 26.9], [-78.8, -37.1]];
      // (Something's being gone back to all the while: the race has the line for its clock, as the checks below find it.)
      const asked = await page.evaluate(() => game.missions.revisit('colonnade'));
      const heardOf = (what, timeout = 15000) => page.waitForFunction((what) => window.__said.includes(what), what, { timeout }).then(() => true, () => false);
      const hud = () => page.evaluate(() => ({ ...game.missions.state.hud, clock2: game.missions.engine.clock() }));
      const seconds = (clock) => (clock ? Number(clock.split(':')[0]) * 60 + Number(clock.split(':')[1]) : NaN);
      await page.evaluate(() => (window.__said.length = 0));
      await put(page, ...LAP[0], 400);
      const early = await page.evaluate(() => [...window.__said]);
      const marks = await heardOf('step victory-lap 1/5', 6000);
      // Full Circle has the line when the race's clock comes up: it's read, and then the race has it, sooner than the line would have gone of itself.
      const gave = await settled(page, 6000);
      const gaveIn = Date.now() - circled;
      check('[norfolk] a race that’s next has the line back as soon as its clock is up: what’s finished stays to be read, and no longer', circle.done?.id === 'full-circle' && circle.track === 'Full Circle 4/4' && circle.note === lines['full-circle'] && gave && gaveIn < 5500, `“${circle.note}” (${circle.track}) gave way ${gaveIn} ms after it was read`);
      await sleep(1500);
      const ready = await hud();
      check('[norfolk] the lap’s start is a second of standing on the dome’s north side: not sooner; and the tracker shows the whole of its time, held', early.length === 0 && marks && ready.track === 'Victory Lap 1/5' && ready.clock === '1:30' && !ready.hurry && ready.clock2?.left === 90, JSON.stringify({ early, track: ready.track, clock: ready.clock, left: ready.clock2?.left }));
      const row = await page.evaluate(() => {
        game.missions.hud.open(true);
        const r = document.querySelector('.mh-row[data-id=victory-lap]');
        const out = { race: r?.querySelector('.mh-race')?.textContent ?? null, steps: r?.querySelectorAll('.mh-steps li').length ?? 0, races: Object.fromEntries([...document.querySelectorAll('.mh-race')].map((e) => [e.closest('.mh-row').dataset.id, e.textContent])) };
        game.missions.hud.open(false);
        return out;
      });
      check('[norfolk] the list says it’s against the clock, and how long it’s given; so does the pool’s race, and no other mission', row.race === 'Against the clock: 1:30' && row.steps === 5 && JSON.stringify(row.races) === JSON.stringify({ 'victory-lap': 'Against the clock: 1:30', 'two-lengths': 'Against the clock: 0:20' }), JSON.stringify(row));
      await put(page, ...LAP[1], 300);
      const off2 = await heardOf('step victory-lap 2/5', 6000);
      const first = await hud();
      await sleep(2300);
      const later = await hud();
      /** How the lap stands to its best, as the tracker's line has it (or null), and where on the line that is. */
      const paceLine = () =>
        page.evaluate(() => {
          const track = document.querySelector('.mh-track'), pace = track.querySelector('.mh-track-pace'), next = track.querySelector('.mh-track-next'), title = track.querySelector('.mh-track-title'), clock = track.querySelector('.mh-track-clock');
          const shown = (e) => !!e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
          const [t, p, n, c] = [track, pace, next, clock].map((e) => e.getBoundingClientRect());
          return {
            state: game.missions.state.hud.pace, engine: game.missions.engine.pace(), shown: shown(pace), text: pace.textContent, is: pace.dataset.pace ?? null, label: pace.getAttribute('aria-label'), colour: getComputedStyle(pace).color,
            // (On the line that names the next step, after its name; under the line the clock's on; and inside the tracker.)
            row: shown(pace) && shown(next) && Math.abs((p.top + p.bottom) / 2 - (n.top + n.bottom) / 2) <= 2, after: p.left >= n.left + 1, under: p.top >= c.bottom - 3, inside: p.left >= t.left && p.right <= t.right + 0.5 && p.bottom <= t.bottom + 0.5,
            next: next.textContent, nextCut: next.scrollWidth > next.clientWidth + 1, titleCut: title.scrollWidth > title.clientWidth + 1, track: game.missions.state.hud.track,
          };
        });
      const pace1 = await paceLine();
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-race.png') });
      check('[norfolk] off the mark the clock runs: the tracker counts it down beside the mission’s name', off2 && later.track === 'Victory Lap 2/5' && first.clock2.left < 90 && seconds(first.clock) - seconds(later.clock) >= 2 && seconds(first.clock) - seconds(later.clock) <= 3 && Math.abs(later.clock2.left - seconds(later.clock)) <= 1.5, `${first.clock} then ${later.clock} (${later.clock2?.left.toFixed(1)} s by the engine)`);
      check('[norfolk] the lap’s line names each side as it’s due: the east from its marks, and the south from there', ready.next === 'East side' && later.next === 'South side', JSON.stringify({ marks: ready.next, off: later.next }));
      for (const at of [LAP[2], LAP[3], LAP[0]]) await put(page, ...at, 300);
      const lapped = await heardOf('found victory-lap', 6000);
      const lap = await page.evaluate(() => window.__said);
      const after = await hud();
      check('[norfolk] back at the north side it’s done, said a side at a time, and the clock is gone', lapped && lap.join() === 'step victory-lap 1/5,step victory-lap 2/5,step victory-lap 3/5,step victory-lap 4/5,found victory-lap' && after.clock === null && after.clock2 === null, `${lap.join(', ')}; clock: ${after.clock}`);
      const won = await finished(page);
      const wonNext = await page.evaluate(() => [game.missions.state.hud.next, getComputedStyle(document.querySelector('.mh-track-next')).display]);
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-done-race.png') });
      check('[norfolk] what’s finished has its own note under its name, and no step named', wonNext[0] === null && wonNext[1] === 'none', JSON.stringify(wonNext));
      check('[norfolk] the race that’s run has the line itself: all five steps, and its note where its clock was', won.done?.id === 'victory-lap' && won.track === 'Victory Lap 5/5' && won.note === lines['victory-lap'] && won.note === 'Round in time, with breath to spare.' && won.inside && won.tick === MINT && won.clock === null && won.way === null, JSON.stringify({ done: won.done, track: won.track, inside: won.inside, tick: won.tick }));
      // How long it took is on its line, where its clock was; and it's kept, for the lap is one that can be run again.
      const wonAt = Date.now();
      const heard = (what) => page.evaluate((what) => window.__said.filter((x) => x === what).length, what);
      const hears = (what, n, timeout = 6000) => page.waitForFunction(([what, n]) => window.__said.filter((x) => x === what).length === n, [what, n], { timeout }).then(() => true, () => false);
      const lapNow = () => page.evaluate(() => ({ best: game.missions.engine.best['victory-lap'] ?? null, kept: JSON.parse(localStorage.getItem('missions:norfolk')), found: game.missions.state.tally.found, clock: game.missions.engine.clock(), now: game.missions.engine.current() }));
      const lapRow = () =>
        page.evaluate(() => {
          game.missions.hud.open(true);
          const r = document.querySelector('.mh-row[data-id=victory-lap]');
          const out = { found: !!r?.classList.contains('found'), best: r?.querySelector('.mh-best')?.textContent ?? null, race: !!r?.querySelector('.mh-race'), steps: r?.querySelectorAll('.mh-steps li').length ?? 0, bests: document.querySelectorAll('.mh-best').length, go: !!r?.querySelector('.mh-go') };
          game.missions.hud.open(false);
          return out;
        });
      const t1 = await lapNow();
      const timeAt = await page.evaluate(() => {
        const track = document.querySelector('.mh-track');
        const clock = track.querySelector('.mh-track-clock');
        const [t, c, n] = [track, clock, track.querySelector('.mh-track-done')].map((e) => e.getBoundingClientRect());
        return { shown: !clock.hidden && c.width > 0, inside: c.left >= t.left && c.right <= t.right && c.top >= t.top, above: c.bottom <= n.top + 1, colour: getComputedStyle(clock).color };
      });
      check('[norfolk] and how long it took is where its clock was, in the line’s own colour; it’s kept as the lap’s best: a number, and no more', typeof t1.best === 'number' && t1.best > 0 && t1.best < 90 && won.done?.time === taken(t1.best) && timeAt.shown && timeAt.inside && timeAt.above && timeAt.colour === MINT && Object.keys(t1.kept).filter((k) => !['clues', 'follow', 'going', 'sequel', 'splits'].includes(k)).sort().join() === 'best,found,parts,v' && ['follow', 'going', 'sequel'].every((k) => t1.kept[k] === undefined || /^[a-z][a-z0-9-]*$/.test(t1.kept[k])) && Object.values(t1.kept.clues ?? {}).every((v) => v === 1) && JSON.stringify(t1.kept.best) === JSON.stringify({ 'victory-lap': t1.best }), JSON.stringify({ best: t1.best, line: won.done?.time, timeAt, kept: t1.kept.best }));
      // What the lap's clock said at each of its steps is kept with its time. The first lap had nothing to go by.
      const lapSteps = (from) => page.evaluate((from) => window.__steps.filter((x) => x.id === 'victory-lap').slice(from, from + 4), from);
      const split1 = await page.evaluate(() => ({ now: game.missions.engine.splits['victory-lap'] ?? null, kept: JSON.parse(localStorage.getItem('missions:norfolk')).splits ?? null }));
      const steps1 = await lapSteps(0);
      check('[norfolk] the lap’s clock at each of its steps is kept with its best: five times from nought, none going back, the last how long it took; and the first lap was told nothing of how it stood', !!split1.now && split1.now.length === 5 && split1.now[0] === 0 && split1.now.every((t, i) => i === 0 || t >= split1.now[i - 1]) && split1.now.at(-1) === t1.best && JSON.stringify(split1.kept) === JSON.stringify({ 'victory-lap': split1.now }) && steps1.map((x) => x.done).join() === '1,2,3,4' && steps1.every((x) => x.gap === null), JSON.stringify({ split1, steps1 }));
      // The walker's still on the mark it finished at: a second of standing there, and the lap's to run again.
      const marked = await hears('step victory-lap 1/5', 2);
      await sleep(Math.max(0, 4000 - (Date.now() - wonAt)));
      const held = await finished(page);
      const set = await lapNow();
      check('[norfolk] standing on the mark again sets the lap up to be run again, with nothing more found; and its time stays to be read all the same', marked && held.done?.id === 'victory-lap' && held.done.time === taken(t1.best) && held.note === lines['victory-lap'] && set.now?.again === true && set.now.done === 1 && set.clock?.again === true && set.clock.left === 90 && set.found === t1.found, JSON.stringify({ marked, line: held.done, now: set.now, clock: set.clock }));
      const row1 = await lapRow();
      check('[norfolk] the list has the lap’s best time, and says it can be run again from its start; set up to run, it’s still a thing found', row1.found && row1.best === `Best ${taken(t1.best)}. Run it again from its start.` && !row1.race && row1.steps === 0 && row1.bests === 1 && row1.go, JSON.stringify(row1));
      const read = await settled(page, 6000);
      const onMarks = await hud();
      const paceMark = await paceLine();
      check('[norfolk] when the time’s been read the tracker has the lap as under way: on its marks, with all of its time', read && onMarks.track === 'Victory Lap 1/5' && onMarks.clock === '1:30' && !onMarks.hurry, JSON.stringify({ read, track: onMarks.track, clock: onMarks.clock }));
      // Round again, and longer about it than the first time.
      await put(page, ...LAP[1], 300);
      const slowOff = await hears('step victory-lap 2/5', 2);
      const running = await hud();
      const paceOff = await paceLine();
      await page.waitForFunction((best) => ((c) => !c || c.within - c.left > best + 1)(game.missions.engine.clock()), t1.best, { timeout: 30000 }).catch(() => {});
      // The south side, a second and more behind the first lap by now: the step's toast says by how much, under its name,
      // in the hurried clock's colour. (Whatever toasts the first lap left waiting have their say first: a step's toast
      // that's still waiting when the lap ends is never shown, and this one is to be read.)
      await page.waitForFunction(() => !game.missions.state.hud.toast && game.missions.state.hud.waiting === 0, null, { timeout: 40000 }).catch(() => {});
      await put(page, ...LAP[2], 0);
      const behindSaid = await page.waitForFunction(() => game.missions.state.hud.toast?.kicker === 'Victory Lap · 3 of 5' && !!game.missions.state.hud.toast.pace, null, { timeout: 5000 }).then(() => true, () => false);
      await sleep(350);
      const behind = await page.evaluate(() => {
        const c = document.querySelector('.mh-toast.show'), note = c?.querySelector('.mh-note');
        if (!c) return null;
        const r = c.getBoundingClientRect();
        return { kind: c.dataset.kind, kicker: c.querySelector('.mh-kicker').textContent, title: c.querySelector('.mh-title').textContent, note: note.hidden ? '' : note.textContent, pace: c.dataset.pace ?? null, colour: getComputedStyle(note).color, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
      });
      const paceSouth = await paceLine();
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-pace.png') });
      // (With the list open, away from a phone: the step's line isn't given up, and the reading is where it was.)
      await page.evaluate(() => game.missions.hud.open(true));
      const paceListed = await paceLine();
      await page.evaluate(() => game.missions.hud.open(false));
      for (const at of [LAP[3], LAP[0]]) await put(page, ...at, 300);
      const ranSlow = await page.waitForFunction(() => window.__again.length === 1, null, { timeout: 6000 }).then(() => true, () => false);
      const slow = await page.evaluate(() => window.__again[0] ?? null);
      const slowSaid = await page.waitForFunction(() => game.missions.state.hud.done?.note.startsWith('Not this time'), null, { timeout: 6000 }).then(() => true, () => false);
      const slowLine = await finished(page);
      const t2 = await lapNow();
      const slowToast = await page.waitForFunction(() => game.missions.state.hud.toast?.kicker === 'Run again' && game.missions.state.hud.toast.title === 'Victory Lap', null, { timeout: 12000 }).then(() => true, () => false);
      const steps2 = await lapSteps(4);
      const paceDone = await paceLine();
      const short = (gap) => (Math.abs(gap) < 0.05 ? 'level' : `${gap < 0 ? '−' : '+'}${Math.abs(gap).toFixed(1)} s`);
      check('[norfolk] the tracker keeps how the lap stands, whatever became of the toast: nothing on the first lap, nor on the mark; then at the end of the line that names the next side, as of the side just reached, in the hurried clock’s colour for behind; and nothing once the lap’s done', !pace1.shown && pace1.state === null && !paceMark.shown && paceMark.state === null && paceOff.shown && paceOff.text === short(steps2[1].gap) && paceSouth.shown && paceSouth.text === short(steps2[2].gap) && paceSouth.state?.text === paceSouth.text && paceSouth.is === 'behind' && paceSouth.colour === WARM && paceSouth.label === `${steps2[2].gap.toFixed(1)} s behind your best` && paceSouth.engine?.gap === steps2[2].gap && paceSouth.row && paceSouth.after && paceSouth.under && paceSouth.inside && paceSouth.next === 'West side' && !paceSouth.nextCut && !paceSouth.titleCut && paceSouth.track === 'Victory Lap 3/5' && !paceDone.shown && paceDone.state === null, JSON.stringify({ first: pace1.state, mark: paceMark.state, off: paceOff.text, south: paceSouth, done: paceDone.state }));
      const split2 = await page.evaluate(() => game.missions.engine.splits['victory-lap'] ?? null);
      check('[norfolk] run again, each side is told how the lap stands to its best there: nothing at the mark, and behind at the south and the west, where this lap dawdled; the toast says by how much, in the hurried clock’s colour', steps2.map((x) => x.done).join() === '1,2,3,4' && steps2[0].gap === null && typeof steps2[1].gap === 'number' && steps2[2].gap > 1 && steps2[3].gap > 1 && behindSaid && !!behind && behind.kind === 'step' && behind.title === 'South side' && behind.note === `${steps2[2].gap.toFixed(1)} s behind your best` && behind.pace === 'behind' && behind.colour === WARM && behind.inside, JSON.stringify({ steps2, behind }));
      check('[norfolk] a lap that’s no better leaves the best lap’s times as they were', JSON.stringify(split2) === JSON.stringify(split1.now), JSON.stringify({ split1: split1.now, split2 }));
      check('[norfolk] run again, and slower: the tracker counts it down as it did the first time, and at the end nothing more is found and the best is as it was', slowOff && running.track === 'Victory Lap 2/5' && running.clock2?.again === true && /^1:[0-3]\d$/.test(running.clock ?? '') && ranSlow && slow?.id === 'victory-lap' && slow.city === 'norfolk' && slow.better === false && slow.took > t1.best && slow.best === t1.best && t2.found === t1.found && t2.best === t1.best && t2.kept.best['victory-lap'] === t1.best && (await heard('found victory-lap')) === 1, JSON.stringify({ track: running.track, clock: running.clock, slow, best: t2.best, found: [t1.found, t2.found] }));
      check('[norfolk] its line says how long that took, and that the best still stands; and a toast says it was run again', slowSaid && slowLine.done?.id === 'victory-lap' && slowLine.track === 'Victory Lap 5/5' && slowLine.note === `Not this time. Best is still ${taken(t1.best)}.` && slowLine.done.time === taken(slow?.took ?? 0) && slowLine.inside && slowLine.lines <= 2 && slowLine.tick === MINT && slowLine.bar === 100 && slowToast, JSON.stringify({ line: slowLine.done, track: slowLine.track, inside: slowLine.inside, slowToast }));
      // And once more from the mark, as fast as the walker can be put: a better time.
      await page.evaluate(() => (window.__again.length = 0));
      const third = await hears('step victory-lap 1/5', 3);
      let paceAhead = null;
      for (const [n, at] of [LAP[1], LAP[2], LAP[3]].entries()) {
        await put(page, ...at, 0);
        await page.waitForFunction((done) => game.missions.engine.current()?.done === done, n + 2, { timeout: 4000 }).catch(() => {});
        // (At the south side this lap is seconds up on the last best, which stood about there: the line says so, in green.)
        if (n === 1) {
          await page.waitForFunction(() => game.missions.state.hud.pace?.is === 'ahead', null, { timeout: 1500 }).catch(() => {});
          paceAhead = await paceLine();
        }
      }
      await put(page, ...LAP[0], 0);
      const ranFast = await page.waitForFunction(() => window.__again.length === 1, null, { timeout: 6000 }).then(() => true, () => false);
      const fast = await page.evaluate(() => window.__again[0] ?? null);
      const fastSaid = await page.waitForFunction(() => game.missions.state.hud.done?.note.startsWith('A new best'), null, { timeout: 6000 }).then(() => true, () => false);
      const fastLine = await finished(page);
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-run-again.png') });
      const t3 = await lapNow();
      const fastToast = await page.waitForFunction(() => game.missions.state.hud.toast?.kicker === 'New best' && game.missions.state.hud.toast.title === 'Victory Lap', null, { timeout: 12000 }).then(() => true, () => false);
      const steps3 = await lapSteps(8);
      const paceWon = await paceLine();
      check('[norfolk] with the list open the line is as it was: the next side’s name, and how the lap stands at the end of it', paceListed.shown && paceListed.text === paceSouth.text && paceListed.is === 'behind' && paceListed.colour === WARM && paceListed.row && paceListed.after && paceListed.under && paceListed.inside && paceListed.next === 'West side' && !paceListed.nextCut && !paceListed.titleCut, JSON.stringify(paceListed));
      check('[norfolk] on the faster lap the line says how far ahead, in a find’s green, as of the south side; and nothing once it’s won', !!paceAhead && paceAhead.shown && paceAhead.is === 'ahead' && paceAhead.text === short(steps3[2].gap) && paceAhead.text.startsWith('−') && paceAhead.colour === MINT && paceAhead.label === `${Math.abs(steps3[2].gap).toFixed(1)} s ahead of your best` && paceAhead.row && paceAhead.inside && !paceAhead.titleCut && !paceWon.shown && paceWon.state === null, JSON.stringify({ ahead: paceAhead, won: paceWon.state }));
      const split3 = await page.evaluate(() => ({ now: game.missions.engine.splits['victory-lap'] ?? null, kept: JSON.parse(localStorage.getItem('missions:norfolk')).splits ?? null }));
      check('[norfolk] run again and faster, the south and the west are ahead of the best lap’s time there; and the faster lap’s times are the ones kept, to be gone by from then on', steps3.map((x) => x.done).join() === '1,2,3,4' && steps3[0].gap === null && typeof steps3[1].gap === 'number' && steps3[1].gap <= 0.5 && steps3[2].gap < -1 && steps3[3].gap < -1 && !!split3.now && split3.now.length === 5 && split3.now.at(-1) === fast?.took && split3.now[2] < split1.now[2] && JSON.stringify(split3.kept?.['victory-lap']) === JSON.stringify(split3.now), JSON.stringify({ steps3, was: split1.now, now: split3.now }));
      check('[norfolk] run again, and faster: a new best, kept in place of the old one; still nothing more found', third && ranFast && fast?.better === true && fast.took < t1.best && fast.best === fast.took && t3.best === fast.took && JSON.stringify(t3.kept.best) === JSON.stringify({ 'victory-lap': fast.took }) && t3.found === t1.found && (await heard('found victory-lap')) === 1, JSON.stringify({ fast, was: t1.best, kept: t3.kept.best, found: [t1.found, t3.found] }));
      check('[norfolk] its line says the time, and the one it beat; and a toast says it’s a new best', fastSaid && fastLine.done?.id === 'victory-lap' && fastLine.track === 'Victory Lap 5/5' && fastLine.note === `A new best. It was ${taken(t1.best)}.` && fastLine.done.time === taken(fast?.took ?? 0) && fastLine.inside && fastLine.lines <= 2 && fastLine.tick === MINT && fastToast, JSON.stringify({ line: fastLine.done, track: fastLine.track, inside: fastLine.inside, fastToast }));
      const row2 = await lapRow();
      if (SHOTS) {
        await page.evaluate(() => (game.missions.hud.open(true), document.querySelector('.mh-row[data-id=victory-lap]').scrollIntoView({ block: 'center' })));
        await page.screenshot({ path: path.join(OUT, 'missions-best.png') });
        await page.evaluate(() => game.missions.hud.open(false));
      }
      check('[norfolk] and the list has the new best', row2.best === `Best ${taken(fast?.took ?? 0)}. Run it again from its start.` && row2.bests === 1, JSON.stringify(row2));

      // The other way round, from the same standing start: nothing said of it until it's done. (The lap shares the mark,
      // and is set up again by standing on it: that's said, as far as the walker gets by its way round.)
      await page.evaluate(() => (window.__said.length = 0));
      await put(page, 30, 78, 300);
      await put(page, ...LAP[0], 1500);
      for (const at of [LAP[3], LAP[2], LAP[1], LAP[0]]) await put(page, ...at, 300);
      const wrong = await heardOf('found widdershins', 6000);
      const west = await page.evaluate(() => window.__said);
      check('[norfolk] the lap the other way round is an Easter egg, with nothing said of it on the way', wrong && west.filter((x) => !/^step victory-lap [12]\/5$/.test(x)).join() === 'found widdershins', west.join(', '));
      const second = await turnOf(page, 'widdershins');
      const egg2 = await finished(page);
      check('[norfolk] and it has the line, over the clock of the lap that’s only being run again: one at a time', second && egg2.kind === 'egg' && egg2.track === 'Widdershins' && egg2.note === lines.widdershins && egg2.inside && egg2.tick === GOLD, JSON.stringify({ done: egg2.done, track: egg2.track, inside: egg2.inside }));
      // The lap that was set up on the way isn't being run. Off its mark its time runs out (here, all at once): it's found
      // as it was, with the best it had.
      await put(page, 30, 78, 300);
      await page.evaluate(() => game.missions.engine.pass(120));
      const over = await page.waitForFunction(() => game.missions.engine.current() === null && game.missions.engine.clock() === null, null, { timeout: 5000 }).then(() => true, () => false);
      const t4 = await lapNow();
      check('[norfolk] a lap that’s set up again and not run is out of time like any other, and loses nothing: it’s found, with its best', over && t4.best === fast?.took && t4.kept.found['victory-lap'] > 0 && t4.found === t3.found + 1 && typeof t4.kept.best.widdershins === 'number', JSON.stringify({ over, best: t4.kept.best, found: [t3.found, t4.found] }));
      const quiet2 = await settled(page, 12000);
      await sleep(300);
      const resumed = await going(page);
      check('[norfolk] what was being gone back to all through the race gave it the line, and has it again when the race and what it finished have had their say', asked === true && quiet2 && resumed.revisiting === 'colonnade' && resumed.back?.id === 'colonnade' && resumed.track === 'The Colonnade' && resumed.way?.text === farAs(resumed.metres), JSON.stringify({ asked, revisiting: resumed.revisiting, track: resumed.track, way: resumed.way }));
      await page.evaluate(() => game.missions.revisit(null));
    }

    {
      // The plaza's other race: the length of the pool's south rim and back. It's been there to run since the plaza's
      // first was done. Followed from the list to its mark at the west end, round the east end, and home; then again.
      const [WEST, EAST] = await page.evaluate(() => ((t) => [t.of[0].at, t.of[1].at])(game.missions.pack.entries.find((e) => e.id === 'two-lengths').trigger));
      const hears = (what, n = 1, timeout = 6000) => page.waitForFunction(([what, n]) => window.__said.filter((x) => x === what).length === n, [what, n], { timeout }).then(() => true, () => false);
      const hud = () => page.evaluate(() => ({ ...game.missions.state.hud, clock2: game.missions.engine.clock(), found: game.missions.state.tally.found, following: game.missions.state.following, best: game.missions.engine.best['two-lengths'] ?? null }));
      await page.evaluate(() => ((window.__said.length = 0), (window.__again.length = 0)));
      const before = await hud();
      await page.evaluate(() => game.missions.follow('two-lengths'));
      await sleep(400);
      const led = await pointing(page);
      await put(page, ...WEST, 400);
      const marks = await hears('step two-lengths 1/3');
      await sleep(500);
      const ready = await hud();
      check('[norfolk] the pool’s race is followed to its mark at the west end of the rim; a second of standing there sets it up, with all of its time held and the east end named', led.track === 'Two Lengths 0/3' && led.to?.x === WEST[0] && led.to.z === WEST[1] && led.next === 'On your marks: west end, standing' && !led.named?.cut && led.text === farAs(led.metres) && marks && ready.track === 'Two Lengths 1/3' && ready.clock === '0:20' && ready.clock2?.left === 20 && ready.next === 'The east end', JSON.stringify({ led: [led.track, led.to, led.next, led.text], marks, ready: [ready.track, ready.clock, ready.next] }));
      await put(page, ...EAST, 300);
      const rounded = await hears('step two-lengths 2/3');
      const back = await hud();
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-two-lengths.png') });
      await put(page, ...WEST, 300);
      const home = await hears('found two-lengths');
      const won = await finished(page);
      const after = await hud();
      check('[norfolk] round the east end and home it’s done: one more found, its time on its line and kept as its best, and it’s no longer followed', rounded && back.track === 'Two Lengths 2/3' && back.next === 'The west end again' && /^0:(20|[01]\d)$/.test(back.clock ?? '') && home && won.done?.id === 'two-lengths' && won.track === 'Two Lengths 3/3' && won.note === lines['two-lengths'] && won.note === 'There and back, and not a toe wet.' && won.inside && won.tick === MINT && after.best > 0 && after.best < 20 && won.done.time === taken(after.best) && after.found === before.found + 1 && before.following === null && ready.following === 'two-lengths' && after.following === null, JSON.stringify({ back: [back.track, back.next, back.clock], won: won.done, best: after.best, found: [before.found, after.found] }));
      // Home is the mark: a second of standing there, and it's to run again, with the lap's best untouched by it.
      const again1 = await hears('step two-lengths 1/3', 2);
      await put(page, ...EAST, 0);
      await page.waitForFunction(() => game.missions.engine.current()?.done === 2, null, { timeout: 4000 }).catch(() => {});
      await put(page, ...WEST, 0);
      const ran = await page.waitForFunction(() => window.__again.length === 1, null, { timeout: 6000 }).then(() => true, () => false);
      const run2 = await page.evaluate(() => window.__again[0] ?? null);
      const said2 = await page.waitForFunction(() => /^(A new best|Not this time)/.test(game.missions.state.hud.done?.note ?? ''), null, { timeout: 6000 }).then(() => true, () => false);
      const end = await hud();
      const row = await page.evaluate(() => {
        game.missions.hud.open(true);
        const out = { pool: document.querySelector('.mh-row[data-id=two-lengths] .mh-best')?.textContent ?? null, lap: document.querySelector('.mh-row[data-id=victory-lap] .mh-best')?.textContent ?? null, races: document.querySelectorAll('.mh-race').length };
        game.missions.hud.open(false);
        return out;
      });
      const bests = await page.evaluate(() => game.missions.engine.best);
      check('[norfolk] and it’s run again from there: its time said against its best, nothing more found, and each race’s best its own in the list', again1 && ran && run2?.id === 'two-lengths' && run2.took > 0 && run2.best === Math.min(after.best, run2.took) && run2.better === run2.took < after.best && said2 && end.done?.time === taken(run2.took) && end.found === after.found && end.best === run2.best && row.pool === `Best ${taken(run2.best)}. Run it again from its start.` && row.lap === `Best ${taken(bests['victory-lap'])}. Run it again from its start.` && row.races === 0, JSON.stringify({ run2, first: after.best, line: end.done, row }));
      // (As it was, for what comes after: off the mark, with its clock run out.)
      await put(page, 30, 78, 300);
      await page.evaluate(() => game.missions.engine.pass(60));
      await page.waitForFunction(() => game.missions.engine.current() === null && game.missions.engine.clock() === null, null, { timeout: 5000 }).catch(() => {});
      await settled(page, 12000);
    }

    // The second set: the parts of town built out since the first. Each is a long way off, so each is waited for.
    const PLACE = { 'avenue-of-trees': [128, -150], 'painted-walls': [-176, -188], 'square-station': [0.4, 675.6], footbridge: [95, 958], 'landing-jets': [-74.8, 1037.7] };
    const told = (what, timeout = 15000) => page.waitForFunction((what) => window.__said.includes(what), what, { timeout }).then(() => true, () => false);
    const go = (id, wait = 200) => put(page, ...PLACE[id], wait);
    await page.evaluate(() => (window.__said.length = 0));
    // The wrong end first: a place found, and not a step of the walk that passes it.
    await go('footbridge');
    const bridge = await told('found footbridge');
    await sleep(400);
    const before2 = await page.evaluate(() => [...window.__said]);
    check('[norfolk] the footbridge, come to first: a place found, and no step of the walk that passes under it', bridge && before2.join() === 'found footbridge', before2.join(', '));
    // Then the walk in its order.
    await go('avenue-of-trees');
    const one = await told('step crosstown 1/5');
    await go('painted-walls');
    const two = await told('step crosstown 2/5');
    await go('square-station');
    const three = await told('step crosstown 3/5');
    const stood = Date.now();
    const tram = await told('found missed-the-tram', 20000);
    const waited2 = Date.now() - stood;
    const sofar = await page.evaluate(() => [...window.__said]);
    check('[norfolk] Crosstown: the avenue of trees, the painted walls and the station on the square, each a place and a step', one && two && three && ['found avenue-of-trees', 'found painted-walls', 'found square-station'].every((w) => sofar.includes(w)), sofar.join(', '));
    check('[norfolk] standing at the stop is its Easter egg, and not before a tram might have come', tram && waited2 >= 7000, `${waited2} ms stood there`);
    await go('footbridge');
    const four = await told('step crosstown 4/5');
    await go('landing-jets');
    const done5 = await told('found crosstown');
    const jets = await page.evaluate(() => window.__said.includes('found landing-jets') && !window.__said.includes('found soaked'));
    const soaked = await told('found soaked', 10000);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-second.png') });
    const walk = await page.evaluate(() => window.__said.filter((w) => w.includes('crosstown')));
    check('[norfolk] …then under the footbridge and into the jets: the mission’s done, said a step at a time', four && done5 && walk.join() === 'step crosstown 1/5,step crosstown 2/5,step crosstown 3/5,step crosstown 4/5,found crosstown', walk.join(', '));
    check('[norfolk] the jets are found from their edge; standing in the middle of them is the other Easter egg', jets && soaked);

    // The third set: views. A place to stand and a thing to look at from it (a trigger's `facing`).
    const views = await page.evaluate(() => game.missions.pack.entries.filter((e) => e.kind === 'discovery' && e.trigger.facing).map((e) => ({ id: e.id, at: e.trigger.at, facing: e.trigger.facing, arc: e.trigger.arc })));
    await page.evaluate(() => (window.__said.length = 0));
    // (Crosstown and the egg in the jets have just been finished: the line is theirs until they've had their say.)
    await settled(page, 20000);
    const seen = [];
    for (const v of views) {
      // Stood there with the eye turned well away: nothing, for as long as would have found it twice over.
      await put(page, ...v.at, 100);
      await face(page, ...v.facing, 1.9);
      await sleep(3200);
      const away = { by: await turned(page, ...v.facing), found: await page.evaluate((id) => window.__said.includes(`found ${id}`), v.id), way: await pointing(page) };
      // (What the way says from here on, each time it changes: its words, whether it's marked as held, and its colour.)
      await page.evaluate(() => {
        window.__held = [];
        clearInterval(window.__holding);
        window.__holding = setInterval(() => {
          const way = document.querySelector('.mh-track-way'), far = way?.querySelector('.mh-far');
          const text = way && !way.hidden && getComputedStyle(way).display !== 'none' ? far.textContent : null;
          if (text && window.__held.at(-1)?.text !== text) window.__held.push({ text, holding: way.classList.contains('holding'), colour: getComputedStyle(far).color });
        }, 25);
      });
      // Turned toward it: found.
      await face(page, ...v.facing);
      if (SHOTS && seen.length === 1) {
        await page.waitForFunction(() => game.missions.state.hud.way?.text?.startsWith('hold'), null, { timeout: 3000 }).catch(() => {});
        await page.screenshot({ path: path.join(OUT, 'missions-hold.png') });
      }
      const got = await told(`found ${v.id}`, 10000);
      const by = await turned(page, ...v.facing);
      const held = await page.evaluate(() => (clearInterval(window.__holding), window.__held));
      if (SHOTS) await page.screenshot({ path: path.join(OUT, `missions-view-${v.id}.png`) });
      seen.push({ id: v.id, ok: got && !away.found && away.by > v.arc && by < v.arc, say: `${v.id}: nothing ${away.by}° off, ${got ? 'found' : 'NOT FOUND'} ${by}° off`, way: away.way, by: away.by, held });
    }
    check('[norfolk] a view is nothing with the eye turned away from it, and found with the eye turned toward it: all four', views.length === 4 && seen.every((v) => v.ok), seen.map((v) => v.say).join('; '));
    // (With the first of them found, Postcards is under way: stood in the place of another with the eye turned away, the tracker says to look, and where.)
    const looks = seen.slice(1);
    check('[norfolk] stood in a view’s place with the eye turned away, the tracker says to look, and its arrow is to what’s looked at from there', looks.length === 3 && looks.every((v) => v.way.to?.id === 'postcards' && v.way.text === 'look' && v.way.arrow && Math.abs(offBy(v.way.drawn, 0) - v.by) <= 6), looks.map((v) => `${v.id}: “${v.way.text}”, arrow ${v.way.drawn}° with the camera ${v.by}° off (${v.way.track})`).join('; '));
    // Turned toward it, the moment it takes is counted down in the way's place: "hold", and the seconds that are left, in
    // the colour of something done. Nothing of the kind before the eye's on it.
    const holds = looks.map((v) => ({ id: v.id, said: v.held.map((h) => h.text), held: v.held.filter((h) => h.text.startsWith('hold')), other: v.held.filter((h) => !h.text.startsWith('hold')) }));
    check('[norfolk] and with the eye turned toward it, the way counts down the moment it has to be held for, in mint: “hold 2 s”, “hold 1 s”, and then it’s found; nothing is marked as held before that or after', holds.length === 3 && holds.every((h) => h.held.map((x) => x.text).join() === 'hold 2 s,hold 1 s' && h.held.every((x) => x.holding && x.colour === MINT) && h.other.every((x) => !x.holding && x.colour !== MINT) && h.said.indexOf('hold 2 s') <= 1), holds.map((h) => `${h.id}: ${h.said.join(' → ')}`).join('; '));
    const cards = await page.evaluate(() => window.__said.filter((w) => w.includes('postcards')));
    check('[norfolk] and the four of them are Postcards, said a view at a time', cards.join() === 'step postcards 1/4,step postcards 2/4,step postcards 3/4,found postcards', cards.join(', '));

    // The Easter egg for looking into the sun: it looks where the scene has its sun (the street's own light, or the strongest there is).
    const sun = await page.evaluate(() => {
      const t = game.missions.pack.entries.find((e) => e.id === 'golden-hour').trigger;
      let light = game.explore.lobby.sun ?? null;
      if (!light?.isDirectionalLight) {
        light = null;
        game.scene.traverse((o) => void (o.isDirectionalLight && (!light || o.intensity > light.intensity) && (light = o)));
      }
      const mid = [(t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2];
      const a = light ? Math.atan2(t.facing[0] - mid[0], t.facing[1] - mid[1]) - Math.atan2(light.position.x - light.target.position.x, light.position.z - light.target.position.z) : NaN;
      return { box: t.box, facing: t.facing, arc: t.arc, off: Math.abs(((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * (180 / Math.PI) };
    });
    check('[norfolk] the Easter egg for looking into the sun looks where the scene has its sun', sun.off < 3, `${sun.off.toFixed(1)}° off the scene’s own sun (if the sun’s been moved, move SUNWARD in packs/norfolk.js)`);
    // On the river walk, looking a little along the shore: nothing. Into the sun, for as long as it asks: found.
    await put(page, sun.box[0] + 7, sun.box[1] + 7, 100);
    await face(page, ...sun.facing, 0.7);
    await sleep(5200);
    const shy = await page.evaluate(() => !window.__said.includes('found golden-hour'));
    await face(page, ...sun.facing);
    const since = Date.now();
    const gold = await told('found golden-hour', 12000);
    const stared = Date.now() - since;
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-golden-hour.png') });
    check('[norfolk] …and is found by standing on the river walk and looking into it, no sooner than it asks', shy && gold && stared >= 3500, `${stared} ms looked at`);
    await put(page, 30, 78, 300);

    // Somewhere new: the places in the list have a line at their head that shows the way to the nearest of them that
    // isn't found yet. Not by its name, which it hasn't got until it's found.
    {
      await settled(page, 12000);
      await page.waitForFunction(() => !game.missions.state.hud.toast && game.missions.state.hud.waiting === 0, null, { timeout: 15000 }).catch(() => {});
      await page.evaluate(() => (window.__said.length = 0));
      const quiet = await seeking(page);
      const nearest = await page.evaluate(() => {
        const e = game.missions.engine;
        const to = e.nearest();
        const all = game.missions.pack.entries.filter((x) => x.kind === 'discovery' && !e.has(x.id)).map((x) => x.id);
        return { id: to?.id ?? null, left: all.length, offered: e.journal().filter((r) => r.seek).map((r) => r.id).join() === all.join(), eggs: game.missions.pack.entries.filter((x) => x.kind === 'egg' && !e.has(x.id)).length };
      });
      await page.keyboard.press('j');
      await sleep(250);
      const offer = await seeking(page);
      if (SHOTS) {
        await page.evaluate(() => document.querySelector('.mh-new')?.scrollIntoView({ block: 'center' }));
        await page.screenshot({ path: path.join(OUT, 'missions-somewhere-new-list.png') });
      }
      check('[norfolk] the places in the list have a line at their head for the way to the nearest that isn’t found yet; no other part has one, and it names nothing', offer.open && offer.lines === 1 && offer.line?.part === 'Places' && offer.line.first && offer.line.name === 'Somewhere new' && offer.line.sub === 'The way to the nearest place not found yet.' && !offer.line.on && offer.line.pressed === 'false' && offer.line.label === 'Show the way to the nearest place not found yet' && offer.line.w >= 24 && offer.line.h >= 24 && offer.line.inside && nearest.left >= 2 && nearest.offered && nearest.eggs >= 1 && offer.seeking === null, JSON.stringify({ line: offer.line, nearest }));
      // The real mouse: the list shuts, and the line is the way there.
      await page.click('.mh-new .mh-seek');
      await sleep(500);
      const shown = await seeking(page);
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-somewhere-new.png') });
      check('[norfolk] a click on it shuts the list and gives the tracker’s line to the way there: “Somewhere new” with a hollow diamond, the arrow and how far, and no steps or bar', shown.seeking === nearest.id && shown.kind === 'discovery' && !shown.open && shown.is && shown.hollow && shown.track === 'Somewhere new' && shown.seek?.title === 'Somewhere new' && shown.back === null && shown.revisiting === null && !shown.count && !shown.bar && shown.inside && shown.way?.text === farAs(shown.metres) && shown.way.turn !== null, JSON.stringify({ seeking: shown.seeking, track: shown.track, way: shown.way, metres: shown.metres, hollow: shown.hollow }));
      check('[norfolk] under it is that place’s hint, whole, as the list has it; and its name is nowhere on the screen', !!shown.hint && shown.under?.text === shown.hint && shown.seek.hint === shown.hint && shown.under.below && shown.under.inside && !shown.under.cut && shown.under.lines >= 1 && shown.under.lines <= 3 && !shown.named && !!shown.title, JSON.stringify({ hint: shown.hint, under: shown.under, named: shown.named }));
      // In the list its control is lit. Going back to something found takes its place; asking again takes that one's.
      await page.keyboard.press('j');
      await sleep(250);
      const lit = await seeking(page);
      await page.click('.mh-row[data-id=great-dome] .mh-go');
      await sleep(300);
      const aside = await seeking(page);
      await page.keyboard.press('j');
      await sleep(250);
      const unlit = await seeking(page);
      await page.click('.mh-new .mh-seek');
      await sleep(300);
      const again = await seeking(page);
      check('[norfolk] in the list its control is lit and says so; the way back to something found takes its place, and asking again takes that one’s: one or the other', lit.open && lit.line?.on && lit.line.pressed === 'true' && lit.line.label === 'Stop showing the way to somewhere new' && !lit.named && aside.seeking === null && aside.revisiting === 'great-dome' && aside.seek === null && aside.back?.id === 'great-dome' && aside.track === 'The Great Dome' && !aside.is && unlit.line && !unlit.line.on && again.seeking === nearest.id && again.revisiting === null && again.track === 'Somewhere new' && !again.open, JSON.stringify({ lit: lit.line, aside: [aside.seeking, aside.revisiting, aside.track], again: [again.seeking, again.revisiting, again.track] }));
      // A click on it while it's lit stops: the list stays open, and the line is whose it was.
      await page.keyboard.press('j');
      await sleep(250);
      await page.click('.mh-new .mh-seek');
      await sleep(300);
      const stopped = await seeking(page);
      check('[norfolk] a click on it again stops, with the list left open, the line whose it was before, and nothing found by any of it', stopped.seeking === null && stopped.seek === null && stopped.open && stopped.line && !stopped.line.on && stopped.track === quiet.track && stopped.found === quiet.found, JSON.stringify({ seeking: stopped.seeking, track: [quiet.track, stopped.track], found: [quiet.found, stopped.found] }));
      // Asked for once more, and walked to: it's found as any place is, and that's the end of it.
      await page.click('.mh-new .mh-seek');
      await sleep(300);
      const off = await seeking(page);
      const t = off.trigger;
      const [sx, sz] = t?.box ? [(t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2] : [off.to?.x ?? 30, off.to?.z ?? 78];
      // (Nearly there first: the line says how far, to the nearest five metres.)
      await put(page, sx + (off.to?.r ?? 0) + 12, sz, 400);
      const nearly = await seeking(page);
      await put(page, sx, sz, 300);
      if (off.to?.facing) await face(page, ...off.to.facing);
      const got = await page.waitForFunction((id) => window.__said.includes(`found ${id}`), off.seeking, { timeout: 15000 }).then(() => true, () => false);
      const toast = await page.waitForFunction((title) => ((t) => t?.kicker === 'Discovered' && t.title === title)(game.missions.state.hud.toast), off.title, { timeout: 12000 }).then(() => true, () => false);
      const there = await seeking(page);
      const heard = await page.evaluate(() => [...window.__said]);
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-somewhere-new-found.png') });
      check('[norfolk] walked to, it’s found as any place is: one more in the count, its name said for the first time in its toast, and nothing else found on the way', off.seeking === nearest.id && nearly.way?.text === farAs(nearly.metres) && nearly.metres > 5 && nearly.metres < 30 && got && toast && there.found === quiet.found + 1 && heard.filter((x) => x.startsWith('found ')).join() === `found ${nearest.id}`, JSON.stringify({ id: off.seeking, nearly: [nearly.way, nearly.metres], got, toast, found: [quiet.found, there.found], heard }));
      check('[norfolk] and that’s the end of it: nothing’s made for any more, the line is whose it was, and the next nearest is another place', there.seeking === null && there.seek === null && there.track === quiet.track && (await page.evaluate((id) => ((to) => !to || to.id !== id)(game.missions.engine.nearest()), nearest.id)), JSON.stringify({ seeking: there.seeking, track: [quiet.track, there.track] }));
      await page.waitForFunction(() => !game.missions.state.hud.toast && game.missions.state.hud.waiting === 0, null, { timeout: 12000 }).catch(() => {});
      await put(page, 30, 78, 300);
    }

    // The river's pair: the walk down to it, and then the walk along its shore, which waits for the first.
    {
      await page.evaluate(() => (window.__said.length = 0));
      const hears = (what, timeout = 8000) => page.waitForFunction((what) => window.__said.includes(what), what, { timeout }).then(() => true, () => false);
      const quiet = () => page.waitForFunction(() => !game.missions.state.hud.toast && game.missions.state.hud.waiting === 0, null, { timeout: 20000 }).catch(() => {});
      const walk = await page.evaluate(() => Object.fromEntries(['to-the-river', 'along-the-shore'].map((id) => [id, game.missions.pack.entries.find((e) => e.id === id).trigger.of.map((t) => t.at)])));
      const SHORE = ['marina', 'riverfront', 'sail-roof', 'festival-lawn', 'tail-fountain', 'battleship-pier'];
      const has = () => page.evaluate((ids) => ({ found: game.missions.state.tally.found, following: game.missions.state.following, places: ids.filter((id) => game.missions.engine.has(id)), down: game.missions.engine.has('to-the-river'), shore: game.missions.engine.has('along-the-shore') }), SHORE);
      const rowOf = (id) =>
        page.evaluate((id) => {
          game.missions.hud.open(true);
          const r = document.querySelector(`.mh-row[data-id=${id}]`);
          const out = r ? { waits: r.classList.contains('waits'), found: r.classList.contains('found'), sub: r.querySelector('.mh-sub')?.textContent ?? null, lead: !!r.querySelector('.mh-lead'), steps: r.querySelectorAll('.mh-steps li').length, n: r.querySelector('.mh-n')?.textContent ?? null } : null;
          game.missions.hud.open(false);
          return out;
        }, id);
      const before = await has();
      const waiting = await rowOf('along-the-shore');
      // Its first place, before its turn: nothing of it is done.
      await put(page, ...walk['along-the-shore'][0], 500);
      await sleep(300);
      const early = await page.evaluate(() => window.__said.filter((x) => x.includes('along-the-shore')));
      check('[norfolk] the walk along the shore waits for the walk down to the river: its row says so, and standing at its first place does nothing for it', !before.down && !before.shore && !!waiting?.waits && waiting.sub === 'After Down to the River' && !waiting.lead && waiting.steps === 0 && early.length === 0 && (await has()).places.includes('marina'), JSON.stringify({ waiting, early }));
      // Down to the river, a step at a time.
      const down = [];
      for (const [i, at] of walk['to-the-river'].entries()) {
        await put(page, ...at, 300);
        down.push(await hears(i < 2 ? `step to-the-river ${i + 1}/3` : 'found to-the-river'));
      }
      const landed = await turnOf(page, 'to-the-river');
      const arrived = await finished(page);
      const opened = await rowOf('along-the-shore');
      // Its turn has come, and that's said: a toast with its name and its note, when the walk's own has had its turn.
      const told2 = await page.waitForFunction(() => game.missions.state.hud.toast?.kind === 'open' && game.missions.state.hud.toast.title === 'Along the Shore', null, { timeout: 25000 }).then(() => true, () => false);
      await sleep(450);
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-new-mission.png') });
      const shoreRow = await page.evaluate(() => {
        const h = game.missions.hud;
        h.open(true);
        const out = game.missions.state.hud.latest;
        h.open(false);
        return out;
      });
      const turn2 = await page.evaluate(() => ({ toasts: window.__toasts.map((t) => `${t.kind}:${t.title}`), open: window.__toasts.filter((t) => t.kind === 'open'), bus: [...window.__opened] }));
      const shoreNote = await page.evaluate(() => game.missions.pack.entries.find((e) => e.id === 'along-the-shore').note);
      const said2 = turn2.open.at(-1);
      check('[norfolk] and that its turn has come is said: a toast after the walk’s own, “New mission”, with its name and its note, on the screen; and on the game’s bus', told2 && said2?.kicker === 'New mission' && said2.title === 'Along the Shore' && said2.note === shoreNote && said2.hollow && said2.inside && turn2.toasts.lastIndexOf('mission:Down to the River') >= 0 && turn2.toasts.lastIndexOf('open:Along the Shore') > turn2.toasts.lastIndexOf('mission:Down to the River') && JSON.stringify(turn2.bus.at(-1)) === JSON.stringify({ id: 'along-the-shore', city: 'norfolk', after: 'to-the-river' }), JSON.stringify({ toast: said2, bus: turn2.bus.at(-1) }));
      check('[norfolk] and the list, opened while that’s said, is at its row', shoreRow === 'along-the-shore', String(shoreRow));
      // Each was said once, as its turn came, and nothing else ever was: the dome's third when its second was done.
      check('[norfolk] every mission that waited has been said once, as its turn came, and nothing that didn’t wait ever was', turn2.bus.map((e) => `${e.id}<${e.after}`).join() === 'full-circle<plaza-rounds,two-lengths<plaza-rounds,victory-lap<full-circle,along-the-shore<to-the-river' && turn2.open.map((t) => `${t.kicker}: ${t.title}`).join() === 'New missions: Full Circle · Two Lengths,New mission: Victory Lap,New mission: Along the Shore', JSON.stringify({ bus: turn2.bus.map((e) => e.id), toasts: turn2.open.map((t) => t.title) }));
      check('[norfolk] down to the river in its three steps, with its own line at the end; and the walk along the shore is then there to follow, with its six steps', down.every(Boolean) && landed && arrived.track === 'Down to the River 3/3' && arrived.note === lines['to-the-river'] && arrived.inside && !!opened && !opened.waits && opened.lead && opened.steps === 6 && opened.n === '0/6', JSON.stringify({ down, line: arrived.done, row: opened }));
      await settled(page, 12000);
      // Where that walk ended, the one along the shore has followed on, unasked: it's pointed back east, at the marina.
      // In the list its control is lit, to let go of it by.
      const led = await pointing(page);
      const unasked = await page.evaluate(() => ({ sequel: game.missions.state.sequel, following: game.missions.state.following }));
      await page.keyboard.press('j');
      await sleep(250);
      const shoreLead = (await leads(page)).find((r) => r.id === 'along-the-shore');
      await page.keyboard.press('j');
      await sleep(150);
      check('[norfolk] where that walk ended, the one along the shore follows on unasked: its line has the way back east to the marina, where it begins, and its control in the list is lit', unasked.sequel === 'along-the-shore' && unasked.following === null && shoreLead?.on && shoreLead.label === 'Stop following Along the Shore' && led.track === 'Along the Shore 0/6' && led.to?.x === walk['along-the-shore'][0][0] && led.to.z === walk['along-the-shore'][0][1] && led.next === 'The marina' && led.text === farAs(led.metres) && led.metres > 100 && led.metres < 160, JSON.stringify({ track: led.track, to: led.to, next: led.next, text: led.text }));
      // Along the shore, a step at a time: each said, and the line on to the next.
      const along = [];
      let mid = null;
      for (const [i, at] of walk['along-the-shore'].entries()) {
        await put(page, ...at, 300);
        along.push(await hears(i < 5 ? `step along-the-shore ${i + 1}/6` : 'found along-the-shore'));
        if (i === 2) {
          await sleep(300);
          mid = await pointing(page);
          if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-along-the-shore.png') });
        }
      }
      const done = await turnOf(page, 'along-the-shore');
      const end = await finished(page);
      const after = await has();
      const heard = await page.evaluate(() => window.__said.filter((x) => x.startsWith('found ')).map((x) => x.slice(6)));
      const kinds = await page.evaluate((ids) => Object.fromEntries(ids.map((id) => [id, game.missions.pack.entries.find((e) => e.id === id).kind])), heard);
      check('[norfolk] along the shore in its six steps, from the marina to the ship: each said as it’s done, and the line on to the next by name', along.every(Boolean) && mid?.track === 'Along the Shore 3/6' && mid.next === 'The great lawn' && mid.to?.x === walk['along-the-shore'][3][0] && mid.to.z === walk['along-the-shore'][3][1] && mid.text === farAs(mid.metres) && !mid.named?.cut, JSON.stringify({ along, mid: mid && [mid.track, mid.next, mid.text] }));
      check('[norfolk] at the ship it’s done: its own line, every place along it found on the way, nothing else finished but the two walks, and it’s no longer followed', done && end.done?.id === 'along-the-shore' && end.track === 'Along the Shore 6/6' && end.note === lines['along-the-shore'] && end.note === 'The river on the left hand, all the way to the ship.' && end.inside && end.tick === MINT && after.places.length === 6 && after.down && after.shore && after.following === null && after.found === before.found + heard.length && heard.filter((id) => kinds[id] === 'mission').join() === 'to-the-river,along-the-shore' && heard.filter((id) => kinds[id] === 'discovery').length === 6 - before.places.length + heard.filter((id) => kinds[id] === 'discovery' && !SHORE.includes(id)).length, JSON.stringify({ line: end.done, heard, found: [before.found, after.found], had: before.places }));
      await settled(page, 12000);
      await quiet();
      await put(page, 30, 78, 300);
    }

    // Two Easter eggs are still to find, and the walk has been near neither. A few strides off each (outside where it's
    // done, so nothing's begun): its clue is given, and said. Nothing's found by it.
    {
      const [tiles, front] = await page.evaluate(() => ((by) => [by['blue-tiles'].trigger, by.overture.trigger.of[0].of[0]])(Object.fromEntries(game.missions.pack.entries.map((e) => [e.id, e]))));
      const before = await page.evaluate(() => ({ clues: game.missions.state.clues, found: game.missions.state.tally.found, toasts: window.__toasts.length }));
      await put(page, tiles.at[0] + tiles.r + 4, tiles.at[1], 500);
      await put(page, front.at[0] - front.r - 4, front.at[1], 500);
      const both = await page.waitForFunction((n) => window.__toasts.slice(n).filter((t) => t.kind === 'clue').length === 2 && !game.missions.state.hud.toast && game.missions.state.hud.waiting === 0, before.toasts, { timeout: 25000 }).then(() => true, () => false);
      const last = await page.evaluate((n) => ({ clues: game.missions.state.clues, found: game.missions.state.tally.found, said: window.__toasts.slice(n).map((t) => `${t.kicker}: ${t.title}`), words: ['blue-tiles', 'overture'].map((id) => `A clue: ${game.missions.pack.entries.find((e) => e.id === id).clue}`), bus: window.__said.filter((x) => /blue-tiles|overture/.test(x)) }), before.toasts);
      check('[norfolk] a few strides off each of two Easter eggs still to find, each gives its clue, in its turn: nothing’s found by it, and nothing’s said on the game’s bus', both && before.clues.length === 0 && last.clues.join() === 'blue-tiles,overture' && last.found === before.found && JSON.stringify(last.said) === JSON.stringify(last.words) && last.bus.length === 0, JSON.stringify({ before: before.clues, last }));
      await put(page, 30, 78, 300);
    }

    // The walk has found more than half of the places. The twelfth was halfway, and that was said once: a toast in its
    // turn, if it had one (the walk here is quicker than toasts are read). One left is said only if the walk got that far.
    {
      const miles = await page.evaluate(() => ({ said: [...window.__miles], toasts: window.__toasts.filter((t) => t.kind === 'milestone').map((t) => `${t.kicker}: ${t.title}${t.note ? ` (${t.note})` : ''}`), places: game.missions.state.tally.kinds.discovery }));
      const halves = miles.said.filter((m) => m.at === 'half');
      check('[norfolk] the twelfth place found was halfway, said once; one place left is said only once the walk has got that far', miles.places[0] >= 12 && miles.places[1] === 24 && halves.length === 1 && halves[0].found === 12 && halves[0].total === 24 && halves[0].left === null && miles.said.filter((m) => m.at === 'last').length === (miles.places[0] >= 23 ? 1 : 0) && miles.said.length <= 2 && miles.toasts.every((t) => t === 'Halfway: 12 of 24 places' || t.startsWith('One place left: 23 of 24 places')), JSON.stringify(miles));
    }

    // Another visit.
    const leaving = await look(page);
    const total = leaving.state.tally.found;
    await page.goto(`${URL}?city=norfolk`);
    const again = await start(page);
    const kept = again && (await page.waitForFunction(() => game.missions?.state.live && game.missions.state.hud?.shown, null, { timeout: 30000 }).then(() => true, () => false));
    await sleep(1500);
    const visit = kept ? await look(page) : null;
    const lapKept = kept
      ? await page.evaluate(() => {
          game.missions.hud.open(true);
          const row = document.querySelector('.mh-row[data-id=victory-lap] .mh-best')?.textContent ?? null;
          game.missions.hud.open(false);
          return { row, best: game.missions.engine.best, splits: game.missions.engine.splits };
        })
      : null;
    check('[norfolk] and the times of each race’s best run are there with it: the lap’s five, ending in its best, as they were kept', !!lapKept && leaving.kept.splits?.['victory-lap']?.length === 5 && leaving.kept.splits['victory-lap'].at(-1) === leaving.kept.best['victory-lap'] && JSON.stringify(visit.kept.splits) === JSON.stringify(leaving.kept.splits) && JSON.stringify(lapKept.splits) === JSON.stringify(leaving.kept.splits), JSON.stringify({ left: leaving.kept.splits, now: lapKept?.splits }));
    check('[norfolk] and the lap’s best time is there on the next visit, to be bettered', !!lapKept && typeof leaving.kept.best?.['victory-lap'] === 'number' && JSON.stringify(visit.kept.best) === JSON.stringify(leaving.kept.best) && JSON.stringify(lapKept.best) === JSON.stringify(leaving.kept.best) && lapKept.row === `Best ${taken(leaving.kept.best['victory-lap'])}. Run it again from its start.`, JSON.stringify(lapKept));
    check('[norfolk] the next visit begins with what was found, and says none of it again', !!visit && total === 36 && visit.state.tally.found === total && visit.state.hud.count === `${total}/${visit.state.tally.total}` && !visit.state.hud.toast && visit.state.hud.waiting === 0, visit && JSON.stringify(visit.state.hud));
    // The clues that were given, for Easter eggs still not found: there on the next visit, each its egg's line in the
    // list, and not given again for standing where it was given.
    const clues2 = kept
      ? await page.evaluate(async (ids) => {
          const given = [];
          game.missions.engine.on('clue', ({ entry }) => given.push(entry.id));
          game.missions.hud.open(true);
          const rows = [...document.querySelectorAll('.mh-row.clued')].map((r) => [r.dataset.id, r.querySelector('.mh-name').textContent]);
          game.missions.hud.open(false);
          const by = Object.fromEntries(game.missions.pack.entries.map((e) => [e.id, e]));
          // Beside the first of them that's a point on the ground, a few strides off it.
          const id = ids.find((i) => by[i].trigger.at);
          if (id) {
            const w = game.players[game.localSide].walk, [x, z] = by[id].trigger.at;
            Object.assign(w.pos, { x: x + by[id].trigger.r + 4, z });
            Object.assign(w, { speed: 0, _body: undefined });
            game.explore._vel?.set(0, 0, 0);
            await new Promise((r) => setTimeout(r, 900));
          }
          return { rows, words: rows.every(([i, said]) => said === by[i].clue), beside: id ?? null, given, toast: game.missions.state.hud.toast?.kind ?? null, state: game.missions.state.clues };
        }, leaving.state.clues)
      : null;
    const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
    check('[norfolk] and the clues given for Easter eggs still not found are there on the next visit: each its egg’s line in the list, and not given again beside it', !!clues2 && leaving.state.clues.length >= 2 && same(Object.keys(leaving.kept.clues ?? {}), leaving.state.clues) && same(Object.keys(visit.kept.clues ?? {}), leaving.state.clues) && same(visit.state.clues, leaving.state.clues) && same(clues2.rows.map((r) => r[0]), leaving.state.clues) && clues2.words && !!clues2.beside && clues2.given.length === 0 && clues2.toast !== 'clue' && same(clues2.state, leaving.state.clues), JSON.stringify({ left: leaving.state.clues, next: clues2 && { rows: clues2.rows.map((r) => r[0]), beside: clues2.beside, given: clues2.given } }));
    // One place left. Finding the last but nearly says so: a toast after that find's own, with how many, and under it what
    // the list says of the nearly that's left. (Two are to be left for it, so that finding nearly leaves one: a place found
    // already is forgotten, if it comes to that.)
    const nearly = kept
      ? await page.evaluate(() => {
          const m = game.missions, e = m.engine;
          const places = m.pack.entries.filter((x) => x.kind === 'discovery');
          const unfound = () => places.filter((x) => !e.has(x.id));
          if (unfound().length < 2) m.reset([places.findLast((x) => e.has(x.id)).id]);
          const left = unfound();
          const said = [];
          e.on('milestone', (x) => said.push({ at: x.at, found: x.found, total: x.total, left: x.left?.id ?? null }));
          for (const x of left.slice(0, -1)) e._find(e.byId.get(x.id));
          const last = left.at(-1);
          return { said, last: last.id, hint: last.hint, name: last.title, total: places.length, before: left.at(-2).title, eggs: e.has('seen-it-all') };
        })
      : null;
    const lastFind = !!nearly && (await page.waitForFunction((title) => game.missions.state.hud.toast?.kind === 'discovery' && game.missions.state.hud.toast.title === title, nearly.before, { timeout: 30000 }).then(() => true, () => false));
    const thenKind = lastFind && (await page.waitForFunction(() => game.missions.state.hud.toast?.kind !== 'discovery' && !!game.missions.state.hud.toast, null, { timeout: 12000 }).then(() => page.evaluate(() => game.missions.state.hud.toast?.kind), () => null));
    await sleep(450);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-milestone.png') });
    const lastOne = thenKind
      ? await page.evaluate(() => {
          const c = document.querySelector('.mh-toast.show');
          if (!c) return null;
          const r = c.getBoundingClientRect(), gem = getComputedStyle(c.querySelector('.mh-gem')), note = c.querySelector('.mh-note');
          return { kind: c.dataset.kind, kicker: c.querySelector('.mh-kicker').textContent, title: c.querySelector('.mh-title').textContent, note: note.hidden ? '' : note.textContent, fill: gem.backgroundColor, ring: gem.outlineStyle === 'solid' ? gem.outlineColor : null, inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, w: Math.round(r.width), count: game.missions.state.tally.kinds.discovery };
        })
      : null;
    check('[norfolk] with nearly place left, the find that made it so is followed by a toast to say it: how many, and under it the hint of the nearly that’s left, never its name; a place’s green with a ring round it, on the screen', !!nearly && JSON.stringify(nearly.said) === JSON.stringify([{ at: 'last', found: nearly.total - 1, total: nearly.total, left: nearly.last }]) && !nearly.eggs && thenKind === 'milestone' && lastOne?.kind === 'milestone' && lastOne.kicker === 'One place left' && lastOne.title === `${nearly.total - 1} of ${nearly.total} places` && nearly.hint.length > 0 && lastOne.note === nearly.hint && !lastOne.note.includes(nearly.name) && lastOne.fill === MINT && lastOne.ring === MINT && lastOne.inside && lastOne.w <= 300 && lastOne.count.join('/') === `${nearly.total - 1}/${nearly.total}`, JSON.stringify({ nearly, then: thenKind, toast: lastOne }));
    // The list, opened then, is at the one that's left: its hint, as ever, and no name.
    const leftRow = lastOne
      ? await page.evaluate(() => {
          game.missions.hud.open(true);
          const list = document.querySelector('.mh-list'), row = list.querySelector('.mh-row.latest');
          const l = list.getBoundingClientRect(), r = row?.getBoundingClientRect();
          return { id: row?.dataset.id ?? null, says: row?.querySelector('.mh-name').textContent ?? null, inside: !!row && r.top >= l.top && r.bottom <= l.bottom && r.left >= l.left && r.right <= l.right, found: !!row?.classList.contains('found'), scrolled: list.scrollTop > 0 };
        })
      : null;
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-list-latest.png') });
    await page.evaluate(() => game.missions.hud.open(false));
    check('[norfolk] and the list, opened then, is at the one that’s left: its hint, marked and in view, and still no name', !!leftRow && leftRow.id === nearly.last && leftRow.says === nearly.hint && leftRow.inside && !leftRow.found, JSON.stringify(leftRow));
  }
  // A visit begins where the last one left off: whose the tracker's line was is kept. (Everything's forgotten first: the
  // walk above has done every mission there is.)
  {
    const visitAgain = async () => {
      await page.goto(`${URL}?city=norfolk`);
      const ok = (await start(page)) && (await page.waitForFunction(() => game.missions?.state.live && game.missions.state.hud?.shown, null, { timeout: 30000 }).then(() => true, () => false));
      await sleep(1500);
      return ok;
    };
    const line = () =>
      page.evaluate(() => {
        const s = game.missions.state;
        const { follow = null, going = null, sequel = null } = JSON.parse(localStorage.getItem('missions:norfolk')) ?? {};
        return { current: s.current, following: s.following, sequel: s.sequel, track: s.hud.track, next: s.hud.next ?? null, way: s.hud.way?.text ?? null, toast: s.hud.toast?.kind ?? null, waiting: s.hud.waiting, kept: [follow, going, sequel] };
      });
    const lit = async () => {
      await page.evaluate(() => game.missions.hud.open(true));
      await sleep(250);
      const rows = (await leads(page)).filter((r) => r.on).map((r) => r.id);
      return rows;
    };
    await put(page, 30, 78, 300);
    // What's found being forgotten is how a row leaves the list: a place or an Easter egg that the pack gives no hint
    // for has no name again, and is counted, not listed. So the list is left at such a row (an Easter egg: a place the
    // walker stands in would be found again on the spot), and that one find is forgotten. The forgetting doesn't lose
    // the reader's place: opened after, the list is at the row that was under it.
    const leaving = await page.evaluate(() => {
      const h = game.missions.hud, list = document.querySelector('.mh-list');
      const quiet = () => !game.missions.state.hud.toast && game.missions.state.hud.waiting === 0;
      for (let i = 0; i < 12 && !quiet(); i++) h.update(12.5);
      h.update(12.5);
      h.open(false);
      h.open(true);
      const hintless = new Set(game.missions.pack.entries.filter((e) => e.kind === 'egg' && !e.hint).map((e) => e.id));
      const rows = [...list.querySelectorAll('.mh-row')], all = rows.map((r) => r.dataset.id);
      const off = (row) => Math.round(row.getBoundingClientRect().top - __reads().top);
      // (The first of them that the list can be scrolled to the top of its window for, with a row under it.)
      let at = -1;
      for (const [i, row] of rows.entries()) {
        if (!hintless.has(all[i]) || !rows[i + 1]) continue;
        __readAt(row, 6);
        if (off(row) === -6) {
          at = i;
          break;
        }
      }
      const out = { at, id: all[at] ?? null, under: all[at + 1] ?? null, off: at >= 0 ? off(rows[at]) : null, rows: all.length };
      h.open(false);
      return { ...out, kept: game.missions.state.hud.left ?? null };
    });
    if (leaving.id) await page.evaluate((id) => game.missions.reset([id]), leaving.id);
    await sleep(400);
    const stayed = await page.evaluate(() => {
      const h = game.missions.hud, list = document.querySelector('.mh-list');
      const kept = game.missions.state.hud.left ?? null;
      h.open(true);
      const rows = [...list.querySelectorAll('.mh-row')];
      const { l, top, row, part, of } = __reads(), r = row?.getBoundingClientRect();
      const out = { kept, part, of, id: row?.dataset.id ?? null, off: r ? Math.round(r.top - top) : null, whole: !!r && r.top >= top - 1 && r.bottom <= l.bottom + 1, says: row?.querySelector('.mh-name').textContent ?? null, listed: rows.map((x) => x.dataset.id), marked: list.querySelectorAll('.mh-row.latest').length, top: Math.round(list.scrollTop), count: document.querySelector('.mh-count').textContent };
      list.scrollTop = 0;
      h.open(false);
      return out;
    });
    check(
      '[norfolk] one Easter egg is forgotten while the list is left at its row, and it has no name again and no row: the place in the list is kept, and it opens at the row that was under it, all of it, at the top of the list’s window',
      leaving.at >= 0 && leaving.off === -6 && leaving.kept === leaving.id && stayed.kept === leaving.id && !stayed.listed.includes(leaving.id) && stayed.listed.length === leaving.rows - 1 && stayed.id === leaving.under && Math.abs(stayed.off) <= 1 && stayed.whole && stayed.marked === 0 && stayed.top > 100 && !!stayed.part && stayed.part === stayed.of,
      JSON.stringify({ left: { id: leaving.id, off: leaving.off, under: leaving.under, rows: leaving.rows }, kept: stayed.kept, now: { id: stayed.id, says: stayed.says, part: stayed.part, off: stayed.off, whole: stayed.whole, top: stayed.top, rows: stayed.listed.length, count: stayed.count } }),
    );
    await page.evaluate(() => game.missions.reset());
    await sleep(400);
    // Two steps of the way down to the river, which is then the furthest along; and then the dome, the first of the
    // plaza's three: that's the mission that last got somewhere, and the line is its.
    const river = await page.evaluate(() => game.missions.pack.entries.find((e) => e.id === 'to-the-river').trigger.of.map((t) => t.at));
    await put(page, ...river[0], 500);
    await put(page, ...river[1], 500);
    await put(page, -14.8, 27, 300);
    const begun = await page.waitForFunction(() => game.missions.state.current?.id === 'plaza-rounds', null, { timeout: 10000 }).then(() => true, () => false);
    const walked = await line();
    const riverAt = await page.evaluate(() => game.missions.engine.journal().find((r) => r.id === 'to-the-river').count);
    // Crosstown is asked for, with none of it done: the line is its, and that's kept there and then.
    await page.evaluate(() => game.missions.follow('crosstown'));
    await sleep(300);
    const leaving1 = await line();
    check('[norfolk] whose the line is, is kept as it changes: the mission that last got somewhere, and then the one that’s asked for, each by its id', begun && riverAt.join('/') === '2/3' && walked.current.done === 1 && walked.kept.join() === ',plaza-rounds,' && leaving1.current?.id === 'crosstown' && leaving1.kept.join() === 'crosstown,plaza-rounds,', JSON.stringify({ river: riverAt, walked: [walked.current, walked.kept], leaving: [leaving1.current, leaving1.kept] }));

    // The next visit: Crosstown is followed still, on the tracker from the first and lit in the list, and nothing's said of it.
    const back1 = await visitAgain();
    const visit1 = back1 ? await line() : null;
    const lit1 = back1 ? await lit() : [];
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-next-visit.png') });
    check('[norfolk] the next visit begins with the mission that was followed: its name and “0/5” on the tracker, its first step and the way to it, its arrow lit in the list, and no toast to say so', !!visit1 && visit1.following === 'crosstown' && visit1.current?.id === 'crosstown' && visit1.current.done === 0 && visit1.track === 'Crosstown 0/5' && visit1.next === 'The avenue of trees' && !!visit1.way && lit1.join() === 'crosstown' && !visit1.toast && visit1.waiting === 0 && visit1.kept.join() === 'crosstown,plaza-rounds,', JSON.stringify({ visit1, lit1 }));
    // Let go of there (a click on the lit arrow), the line is the mission that last got somewhere, the visit before:
    // not the one that's furthest along, which is what it used to be.
    await page.click('.mh-row[data-id=crosstown] .mh-lead');
    await sleep(300);
    const letGo = back1 ? await line() : null;
    await page.evaluate(() => game.missions.hud.open(false));
    check('[norfolk] let go of on that visit, the line is the mission that last got somewhere on the one before, and not the one that’s furthest along; and that’s what’s kept', !!letGo && letGo.following === null && letGo.current?.id === 'plaza-rounds' && letGo.current.done === 1 && letGo.track === 'Plaza Rounds 1/3' && letGo.kept.join() === ',plaza-rounds,', JSON.stringify(letGo));

    // The plaza's other two (found from clear of the dome, whose sides are the next mission's steps): Plaza Rounds is
    // done, and Full Circle follows on. That's kept too.
    await put(page, 30, 78, 300);
    await page.evaluate(() => {
      const e = game.missions.engine;
      for (const id of ['reflecting-pool', 'colonnade']) if (!e.has(id)) e._find(e.byId.get(id));
    });
    const followed = await page.waitForFunction(() => game.missions.state.sequel === 'full-circle', null, { timeout: 10000 }).then(() => true, () => false);
    await sleep(300);
    const leaving2 = await line();
    const back2 = followed && (await visitAgain());
    const visit2 = back2 ? await line() : null;
    const lit2 = back2 ? await lit() : [];
    if (back2) await page.evaluate(() => game.missions.hud.open(false));
    check('[norfolk] and the mission that had followed on is under way on the next visit, unasked: Full Circle, with none of it done, lit in the list; the way down to the river is further along, and waits', followed && leaving2.kept.join() === ',,full-circle' && !!visit2 && visit2.sequel === 'full-circle' && visit2.following === null && visit2.current?.id === 'full-circle' && visit2.current.done === 0 && visit2.track === 'Full Circle 0/4' && !!visit2.way && lit2.join() === 'full-circle' && visit2.kept.join() === ',,full-circle', JSON.stringify({ leaving: leaving2.kept, visit2, lit2 }));

    // Everything found. A visit is begun with all of it found but one place and the Easter egg for finding every place
    // (kept so, and the page read again in the same breath: nothing of the page that's leaving writes over it). The walk
    // to that place is then the last find but one; the egg is the last; and after them both it's said that that's all.
    const LAST = ['colonnade', 'seen-it-all'];
    await Promise.all([
      page.waitForNavigation(),
      page.evaluate((last) => {
        const when = Math.round(Date.now() / 1000);
        const found = Object.fromEntries(game.missions.pack.entries.filter((e) => !last.includes(e.id)).map((e) => [e.id, when]));
        localStorage.setItem('missions:norfolk', JSON.stringify({ v: 1, found, parts: {} }));
        location.reload();
      }, LAST),
    ]);
    const nearlyAll = (await start(page)) && (await page.waitForFunction(() => game.missions?.state.live && game.missions.state.hud?.shown, null, { timeout: 30000 }).then(() => true, () => false));
    await sleep(1500);
    const chip = () =>
      page.evaluate(() => {
        const s = game.missions.state, c = document.querySelector('.mh-chip');
        return { tally: [s.tally.found, s.tally.total], complete: s.complete, all: c.classList.contains('all'), count: c.querySelector('.mh-count').textContent, colour: getComputedStyle(c.querySelector('.mh-count')).color, toast: s.hud.toast?.kind ?? null, waiting: s.hud.waiting };
      });
    const short = nearlyAll ? await chip() : null;
    if (nearlyAll) {
      await page.evaluate(() => {
        window.__all = { events: [], bus: [], toasts: [] };
        const e = game.missions.engine;
        e.on('found', ({ entry }) => __all.events.push(`found ${entry.id}`));
        e.on('milestone', (m) => __all.events.push(`milestone ${m.at}`));
        e.on('complete', ({ tally, by }) => __all.events.push(`complete ${tally.found}/${tally.total} by ${by.id}`));
        game.on('missionsComplete', (d) => __all.bus.push({ id: d.id, city: d.city, found: d.tally.found, total: d.tally.total }));
        setInterval(() => {
          const kind = game.missions.state.hud.toast?.kind ?? null;
          if (kind && __all.toasts.at(-1) !== kind) __all.toasts.push(kind);
        }, 60);
      });
      await put(page, 46, 62, 300);
    }
    const saidAll = nearlyAll && (await page.waitForFunction(() => game.missions.state.hud.toast?.kind === 'complete', null, { timeout: 40000 }).then(() => true, () => false));
    await sleep(450);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-complete.png') });
    const allToast = saidAll
      ? await page.evaluate(() => {
          const c = document.querySelector('.mh-toast.show');
          if (!c) return null;
          const r = c.getBoundingClientRect(), gem = getComputedStyle(c.querySelector('.mh-gem')), note = c.querySelector('.mh-note');
          return { kind: c.dataset.kind, kicker: c.querySelector('.mh-kicker').textContent, title: c.querySelector('.mh-title').textContent, note: note.hidden ? '' : note.textContent, fill: gem.backgroundColor, ring: gem.outlineStyle === 'solid' ? gem.outlineColor : null, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, last: game.missions.pack.done, ...window.__all };
        })
      : null;
    const full = saidAll ? await chip() : null;
    check('[norfolk] with all but one place found, nothing says it’s all found: the count is short, and as it ever was', !!short && short.tally.join('/') === '39/41' && !short.complete && !short.all && short.count === '39/41' && short.colour !== GOLD && !short.toast && short.waiting === 0, JSON.stringify(short));
    check('[norfolk] the last place found, and the Easter egg that finding every place is, are everything found: said once, after them both, on the game’s bus too', !!allToast && allToast.events.join() === 'found colonnade,found seen-it-all,complete 41/41 by seen-it-all' && allToast.toasts.join() === 'discovery,egg,complete' && JSON.stringify(allToast.bus) === JSON.stringify([{ id: 'seen-it-all', city: 'norfolk', found: 41, total: 41 }]), allToast && JSON.stringify({ events: allToast.events, toasts: allToast.toasts, bus: allToast.bus }));
    check('[norfolk] the toast says so: “Everything found”, how many, and under it the pack’s own last line; a find’s gold with a ring round it, on the screen; and the count in the corner is gold', !!allToast && allToast.kind === 'complete' && allToast.kicker === 'Everything found' && allToast.title === '41 of 41' && allToast.note === allToast.last && allToast.last === 'From the dome to the water, and nothing left unturned.' && allToast.fill === GOLD && allToast.ring === GOLD && allToast.inside && !!full && full.complete && full.all && full.count === '41/41' && full.colour === GOLD, JSON.stringify({ allToast: allToast && { kind: allToast.kind, kicker: allToast.kicker, title: allToast.title, note: allToast.note, fill: allToast.fill, ring: allToast.ring, inside: allToast.inside }, full }));
    // The list, opened then, is at its top, where the same line is for good: under the heading, in the count's gold.
    const atTop = () =>
      page.evaluate(() => {
        game.missions.hud.open(true);
        const list = document.querySelector('.mh-list'), line = list.querySelector('.mh-all'), head = list.querySelector('.mh-head');
        const l = list.getBoundingClientRect(), r = line?.getBoundingClientRect(), h = head.getBoundingClientRect();
        return { says: line?.textContent ?? null, state: game.missions.state.hud.all, colour: line ? getComputedStyle(line).color : null, inside: !!line && r.top >= l.top && r.bottom <= l.bottom && r.left >= l.left && r.right <= l.right, under: !!line && r.top >= h.bottom - 0.5, scrolled: list.scrollTop, marked: game.missions.state.hud.latest, lines: document.querySelectorAll('.mh-all').length };
      });
    const listAll = saidAll ? await atTop() : null;
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-complete-list.png') });
    await page.evaluate(() => game.missions.hud.open(false));
    check('[norfolk] and the list, opened then, is at its top, with the same line first of all under its heading, in gold and inside the list; no row is marked for it', !!listAll && listAll.says === 'From the dome to the water, and nothing left unturned.' && listAll.state === listAll.says && listAll.colour === GOLD && listAll.inside && listAll.under && listAll.scrolled === 0 && listAll.marked === null && listAll.lines === 1, JSON.stringify(listAll));
    // The next visit: everything's found still, and none of it is said again. The count is gold, and the list has its line.
    const back3 = saidAll && (await visitAgain());
    const visit3 = back3 ? await chip() : null;
    const list3 = back3 ? await atTop() : null;
    if (back3) await page.evaluate(() => game.missions.hud.open(false));
    check('[norfolk] the next visit begins with everything found and says none of it again: no toast, the count gold, and the list’s first line there as it was', !!visit3 && visit3.tally.join('/') === '41/41' && visit3.complete && visit3.all && visit3.colour === GOLD && !visit3.toast && visit3.waiting === 0 && !!list3 && list3.says === 'From the dome to the water, and nothing left unturned.' && list3.inside, JSON.stringify({ visit3, list3 }));
  }
  check('[norfolk] the page had nothing to complain of', said.errors.length === 0, said.errors.slice(0, 4).join(' | ') || `${said.warnings.length} warnings`);
  await context.close();
}

// ------------------------------------------------------------------ the stream

if (only.includes('stream')) {
  const { context, page, said } = await open('?city=norfolk&stream=1&pace=brisk&seed=7&music=0');
  const going = await page.waitForFunction(() => window.stream && window.game && !game.curtain && stream.stats.stops >= 1, null, { timeout: 240000 }).then(() => true, () => false);
  // (Long enough for it to have come up, if it were ever going to.)
  await sleep(8000);
  const s = await look(page);
  const mine = said.requests.filter((r) => OURS.test(r));
  check('[stream] Norfolk’s walk is going', going);
  check('[stream] none of it is in the page: no layer, no count, no toast, no list, no key among the hints', !s.attached && !s.layer && !s.chip && !s.toast && !s.list && !s.hint && s.mine.length === 0, JSON.stringify({ attached: s.attached, layer: s.layer, hint: s.hint }));
  check('[stream] none of it was fetched: not its code, not its pack, not its styles', mine.length === 0 && !s.styled, mine.join(', ') || `${said.requests.length} requests, none of them its own`);
  check('[stream] and nothing of it is kept in the browser the stream runs in', s.kept === null);
  if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-stream.png') });
  check('[stream] the page had nothing to complain of', said.errors.length === 0, said.errors.slice(0, 4).join(' | '));
  await context.close();
}

// ------------------------------------------------------------------ San Francisco, which has no pack

if (only.includes('sf') || only.includes('adapter')) {
  const { context, page, said } = await open('');
  const got = await start(page, { place: 'street' });
  if (only.includes('sf')) {
    check('[sf] Spear St: you’re let in on the street', got);
    await sleep(8000);
    const s = await look(page);
    const mine = said.requests.filter((r) => OURS.test(r));
    check('[sf] San Francisco has no pack, and is as it was: nothing of this in the page, and nothing of it fetched', got && !s.attached && !s.layer && !s.hint && !s.styled && mine.length === 0 && s.kept === null, mine.join(', ') || JSON.stringify({ attached: s.attached, layer: s.layer, hint: s.hint }));
  }
  if (only.includes('adapter') && got) {
    // The dev server serves the module's own files; a build has only its chunks, and this part is left out.
    const dev = await page.evaluate(() => fetch('/src/cities/shared/missions/packs/sf.js').then((r) => r.ok && /javascript/.test(r.headers.get('content-type') ?? ''), () => false));
    if (!dev) console.log('SKIP [adapter] needs the dev server (a build doesn’t serve the pack that isn’t switched on)');
    else {
      const made = await page.evaluate(async () => {
        const { attach } = await import('/src/cities/shared/missions/index.js');
        // What `missions: () => import('../shared/missions/packs/sf.js')` in cities/sf/index.js would have boot.js do.
        const m = await attach(game, { pack: () => import('/src/cities/shared/missions/packs/sf.js'), grace: 0.5 });
        await new Promise((r) => setTimeout(r, 1500));
        return { city: m.state.city, total: m.state.tally.total, live: m.state.live, shown: m.state.hud?.shown, count: m.state.hud?.count };
      });
      check('[adapter] San Francisco’s pack, handed to the same code on San Francisco’s street: it’s up, and counting', made.city === 'sf' && made.live && made.shown && made.count === `0/${made.total}`, JSON.stringify(made));
      // The bocce courts are a place a game can begin: the walker's put there.
      await page.evaluate(() => (localStorage.removeItem('missions:sf'), 0));
      await put(page, -346.4, -121.8, 1200);
      const s = await look(page);
      check('[adapter] and a place on the waterfront is found there as one is in Norfolk', s.state.tally.found === 1 && s.state.hud.toast?.title === 'Bocce Courts' && found(s, 'bocce-courts'), JSON.stringify(s.state.hud));
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-sf-adapter.png') });
      await page.evaluate(() => (game.missions.destroy(), localStorage.removeItem('missions:sf')));
      const gone = await look(page);
      check('[adapter] taken away again, it leaves nothing behind', !gone.layer && !gone.hint && gone.mine.length === 0 && gone.kept === null);
    }
  }
  check('[sf] the page had nothing to complain of', said.errors.length === 0, said.errors.slice(0, 4).join(' | '));
  await context.close();
}

// ------------------------------------------------------------------ a phone

if (only.includes('phone')) {
  const { context, page, said } = await open('?city=norfolk', 'portrait');
  const got = await start(page, { tap: true });
  check('[phone] you’re let in on Scope Plaza, with a thumb', got);
  if (got) {
    const up = await page.waitForFunction(() => game.missions?.state.live && game.missions.state.hud?.shown, null, { timeout: 60000 }).then(() => true, () => false);
    await sleep(600);
    const s = up ? await look(page) : null;
    const view = page.viewportSize();
    check('[phone] the count is on the screen, clear of the map and of the options button, and big enough for a finger', !!s && s.chip.shown && s.chip.h >= 40 && s.chip.x >= 0 && s.chip.x + s.chip.w <= view.width && apart(s.chip, s.map) && apart(s.chip, s.more) && !!s.more, s && JSON.stringify({ chip: s.chip, map: s.map, more: s.more }));
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-phone.png') });
    // A mission under way has its line under the count: the list is at its lowest then.
    await put(page, -14.8, 27, 900);
    const way = await pointing(page);
    check('[phone] the mission’s line has its name whole, how far along, and which way, all of it on the screen', way.track === 'Plaza Rounds 1/3' && !!way.text && way.arrow && way.inside && !way.cut && way.title > 40, JSON.stringify({ track: way.track, way: way.text, arrow: way.drawn, inside: way.inside, title: way.title, cut: way.cut }));
    await page.tap('.mh-chip');
    await sleep(300);
    const open = await page.evaluate(() => {
      const l = document.querySelector('.mh-list');
      const r = l.getBoundingClientRect();
      // The game's own hint to drag, which is up until the first drag (ui/touch.css): ours to keep clear of, not to move.
      const coach = document.querySelector('.tc-coach.look');
      const c = coach?.getBoundingClientRect();
      const up = !!coach && getComputedStyle(coach).display !== 'none' && !coach.classList.contains('done') && c.width > 0;
      return { open: !l.hidden, fits: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, rows: l.querySelectorAll('.mh-row').length, scrolls: l.scrollHeight > l.clientHeight, track: game.missions.state.hud.track, bottom: Math.round(r.bottom), coach: up ? Math.round(c.top) : null, toast: game.missions.state.hud.toast?.title ?? null, toastShown: getComputedStyle(document.querySelector('.mh-toast')).display !== 'none', about: game.missions.hud._now?.id ?? null, latest: game.missions.state.hud.latest, marked: l.querySelectorAll('.mh-row.latest').length };
    });
    check('[phone] a tap on it opens the list, all of it on the screen', open.open && open.fits && open.rows > 0, JSON.stringify(open));
    check('[phone] the list is long enough to scroll, and stops short of the game’s own “drag to look” rather than running under it', open.scrolls && !!open.track && open.coach !== null && open.bottom < open.coach, `list ends at ${open.bottom}, the hint begins at ${open.coach}; ${open.track}`);
    check('[phone] while the list is open it’s the list that shows a find: no toast is pushed down under it', !!open.toast && !open.toastShown, `“${open.toast}” has its turn; shown: ${open.toastShown}`);
    check('[phone] and the row of what that toast would have said is the one that’s marked', !!open.about && open.latest === open.about && open.marked === 1, JSON.stringify({ about: open.about, latest: open.latest, marked: open.marked }));
    // A toast that has its turn while the list is open marks its row where it lies: nothing scrolls under a thumb.
    const turned = await page.evaluate(async () => {
      const h = game.missions.hud, l = document.querySelector('.mh-list');
      const was = { about: h._now?.id ?? null, latest: game.missions.state.hud.latest };
      l.scrollTop = 40;
      const top = l.scrollTop;
      // (The next in the queue, or the one that's up over again if nothing's waiting: put up as the screen puts one up.)
      const next = h.queue[0] ?? { kind: 'discovery', id: 'the-plaza', kicker: 'Discovered', title: 'The Plaza' };
      h.queue.length = 0;
      h._now = null;
      h.toast(next);
      h.update(0.05);
      await new Promise((r) => setTimeout(r, 120));
      return { was, next: next.id, latest: game.missions.state.hud.latest, marked: l.querySelectorAll('.mh-row.latest').length, moved: Math.abs(l.scrollTop - top) > 1, open: !l.hidden };
    });
    check('[phone] a toast that has its turn while the list is open marks its own row where it lies, and scrolls nothing', turned.open && turned.latest === turned.next && turned.marked === 1 && !turned.moved, JSON.stringify(turned));
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-phone-list.png') });
    await page.tap('.mh-chip');
    await sleep(300);
    check('[phone] and another shuts it, and the toast is where it was', await page.evaluate(() => document.querySelector('.mh-list').hidden && getComputedStyle(document.querySelector('.mh-toast')).display !== 'none'));
    // The mission finished: its line is two lines deep for a few seconds, and has to fit beside the options button.
    await put(page, -15, 76.5, 500);
    await put(page, 46, 62, 600);
    const won = await finished(page);
    const beside = await look(page);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-phone-done.png') });
    check('[phone] a mission that’s finished has its name, its count and its note in the line, all of it on the screen and clear of the map and the options button', won.done?.id === 'plaza-rounds' && won.track === 'Plaza Rounds 3/3' && won.note === 'Dome, pool and colonnade: the plaza, all of it.' && won.under && won.inside && !won.cut && won.lines >= 1 && won.lines <= 2 && apart(won.box, beside.map) && apart(won.box, beside.more), JSON.stringify({ done: won.done, track: won.track, inside: won.inside, cut: won.cut, lines: won.lines, box: won.box }));
    // With the list open the note gives its line up: the list is no lower than it was, and still stops short of the game's hint.
    await page.tap('.mh-chip');
    await sleep(300);
    const listed = await page.evaluate(() => {
      const l = document.querySelector('.mh-list').getBoundingClientRect();
      const coach = document.querySelector('.tc-coach.look');
      const up = !!coach && getComputedStyle(coach).display !== 'none' && !coach.classList.contains('done') && coach.getBoundingClientRect().width > 0;
      return { done: game.missions.state.hud.done?.id ?? null, note: getComputedStyle(document.querySelector('.mh-track-done')).display, bottom: Math.round(l.bottom), coach: up ? Math.round(coach.getBoundingClientRect().top) : null, row: document.querySelector('.mh-row[data-id=plaza-rounds]')?.classList.contains('found') ?? false };
    });
    check('[phone] with the list open the note gives its line up to it: the list is where it was, short of the game’s own hint, and has the mission as found', listed.done === 'plaza-rounds' && listed.note === 'none' && listed.bottom === open.bottom && (listed.coach === null || listed.bottom < listed.coach) && listed.row, JSON.stringify(listed));
    // Going back, with a thumb: the control on a found row is big enough for one, and a tap on it shuts the list and shows the way.
    const offered = (await going(page)).rows.filter((r) => r.found);
    await page.tap('.mh-row[data-id=great-dome] .mh-go');
    await settled(page, 12000);
    await sleep(300);
    const back = await going(page);
    const beside2 = await look(page);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-phone-back.png') });
    check('[phone] each thing found has a control big enough for a finger, inside the list; a tap on the dome’s shuts the list, and the way back is in the line, on the screen and clear of the map and the options button', offered.length >= 4 && offered.every((r) => r.go && r.w >= 40 && r.h >= 40 && r.within) && back.revisiting === 'great-dome' && !back.open && back.track === 'The Great Dome' && back.is && back.inside && !back.cut && back.way?.text === farAs(back.metres) && apart(back.box, beside2.map) && apart(back.box, beside2.more), JSON.stringify({ controls: offered.map((r) => `${r.id} ${r.w}x${r.h}`), revisiting: back.revisiting, open: back.open, track: back.track, way: back.way, box: back.box }));
    await page.tap('.mh-chip');
    await sleep(300);
    await page.tap('.mh-row[data-id=great-dome] .mh-go');
    await sleep(300);
    const stopped = await going(page);
    check('[phone] and a tap on it again in the list stops it', stopped.revisiting === null && stopped.back === null && stopped.open && stopped.rows.every((r) => !r.on), JSON.stringify({ revisiting: stopped.revisiting, open: stopped.open }));
    {
      // Somewhere new, with a thumb: the line at the head of the places has a control as big, and a tap on it shuts the
      // list and shows the way. With the list open again the hint gives its line up to it, as a step's name does.
      const asked = await seeking(page);
      await page.tap('.mh-new .mh-seek');
      await sleep(400);
      const made = await seeking(page);
      const beside = await look(page);
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-phone-somewhere-new.png') });
      await page.tap('.mh-chip');
      await sleep(300);
      const over = await seeking(page);
      await page.tap('.mh-new .mh-seek');
      await sleep(300);
      const let2 = await seeking(page);
      check('[phone] the places’ line for somewhere new has a control big enough for a finger, inside the list; a tap on it shuts the list, and the way is in the line with the hint under it, on the screen and clear of the map and the options button', asked.open && asked.lines === 1 && asked.line?.w >= 40 && asked.line.h >= 40 && asked.line.inside && !asked.line.on && !!made.seeking && made.kind === 'discovery' && !made.open && made.is && made.track === 'Somewhere new' && made.inside && made.way?.text === farAs(made.metres) && made.under?.text === made.hint && made.under.inside && !made.under.cut && !made.named && apart(made.box, beside.map) && apart(made.box, beside.more), JSON.stringify({ line: asked.line, made: [made.seeking, made.track, made.way, made.under], box: made.box }));
      check('[phone] with the list open the hint gives its line up to it, and the control is lit; a tap on it stops, and the list stays open', over.open && over.seeking === made.seeking && over.under === null && over.line?.on && over.line.pressed === 'true' && let2.seeking === null && let2.seek === null && let2.open && !let2.line?.on && let2.found === asked.found, JSON.stringify({ over: [over.seeking, over.under, over.line?.on], stopped: [let2.seeking, let2.open] }));
    }
    await page.tap('.mh-chip');
    await sleep(200);
    // Following, with a thumb: a mission that isn't done has the same control, as big, with its count beside it.
    await page.tap('.mh-chip');
    await sleep(300);
    const thumbs = (await leads(page)).filter((r) => r.lead);
    await page.tap('.mh-row[data-id=to-the-river] .mh-lead');
    await settled(page, 12000);
    await sleep(400);
    const ledBy = await pointing(page);
    const line = await going(page);
    const beside4 = await look(page);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-phone-follow.png') });
    // The step that's named is a second line: on the screen with the rest, and given up to the list while that's open.
    await page.tap('.mh-chip');
    await sleep(300);
    const listing = await page.evaluate(() => ({ next: getComputedStyle(document.querySelector('.mh-track-next')).display, bottom: Math.round(document.querySelector('.mh-list').getBoundingClientRect().bottom) }));
    await page.tap('.mh-chip');
    await sleep(300);
    check('[phone] the mission’s line names its next step under its name, all of it on the screen and clear of the map and the options button; with the list open it gives its line up, and the list is where it was', ledBy.next === 'Theatre Row' && !!ledBy.named?.under && ledBy.named.inside && !ledBy.named.cut && apart(line.box, beside4.map) && apart(line.box, beside4.more) && listing.next === 'none' && listing.bottom === open.bottom, JSON.stringify({ named: ledBy.named, box: line.box, listing, was: open.bottom }));
    check('[phone] each mission that isn’t done has a control to follow it, big enough for a finger, inside the list and clear of its count; a tap on one shuts the list, and its line is on the screen with the way, clear of the map and the options button', thumbs.length >= 3 && thumbs.every((r) => r.w >= 40 && r.h >= 40 && r.within && r.clear) && beside4.state.following === 'to-the-river' && !line.open && ledBy.track === 'Down to the River 0/3' && !!ledBy.text && ledBy.arrow && ledBy.inside && !ledBy.cut && apart(line.box, beside4.map) && apart(line.box, beside4.more), JSON.stringify({ thumbs: thumbs.map((r) => [r.id, r.w, r.h, r.within, r.clear]), following: beside4.state.following, track: ledBy.track, text: ledBy.text, inside: ledBy.inside, cut: ledBy.cut, box: line.box }));
    // What the way says while a step is held is the longest it gets: on the line with the mission's name, all of it on
    // the screen. (The screen's told as the game tells it, and read before it's told otherwise.)
    const holdLine = await page.evaluate(() => {
      const h = game.missions.hud;
      h.way({ id: game.missions.state.current.id, metres: 0, here: true, look: true, turn: 0.4, wait: 1.4 }, null);
      const track = document.querySelector('.mh-track'), way = track.querySelector('.mh-track-way'), title = track.querySelector('.mh-track-title');
      const [t, w, n] = [track, way, title].map((e) => e.getBoundingClientRect());
      return { track: game.missions.state.hud.track, text: way.querySelector('.mh-far').textContent, holding: way.classList.contains('holding'), inside: t.left >= 0 && t.right <= innerWidth && w.left >= t.left && w.right <= t.right + 0.5, clear: w.left >= n.right - 0.5 || w.top >= n.bottom - 0.5, cut: title.scrollWidth > title.clientWidth + 1, title: Math.round(n.width) };
    });
    check('[phone] a step that’s being held says so on the mission’s line: “hold 2 s” beside its name, all of it on the screen and the name still whole', holdLine.text === 'hold 2 s' && holdLine.holding && holdLine.inside && holdLine.clear && !holdLine.cut && holdLine.title > 40, JSON.stringify(holdLine));
    await page.evaluate(() => game.missions.follow(null));
    // A race's line has its time as well, which is one thing more to fit. (The lap's a long way round for a thumb: the
    // screen is told of a run as the game would tell it.)
    await settled(page, 12000);
    await page.evaluate(() => game.missions.hud.again(game.missions.engine.byId.get('victory-lap').entry, { took: 72.8, best: 67.2, was: 67.2, better: false }));
    await page.waitForFunction(() => game.missions.state.hud.done?.id === 'victory-lap', null, { timeout: 4000 }).catch(() => {});
    const ran = await finished(page);
    const timeAt = await page.evaluate(() => {
      const track = document.querySelector('.mh-track');
      const clock = track.querySelector('.mh-track-clock');
      const [t, c, n, name] = [track, clock, track.querySelector('.mh-track-done'), track.querySelector('.mh-track-title')].map((e) => e.getBoundingClientRect());
      return { shown: !clock.hidden && c.width > 0, inside: c.left >= t.left && c.right <= t.right && c.top >= t.top, above: c.bottom <= n.top + 1, beside: c.left >= name.right && c.top < name.bottom && c.bottom > name.top };
    });
    const beside3 = await look(page);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-phone-run-again.png') });
    check('[phone] a race that’s run again has its time beside its name and what’s said of it underneath, all of it on the screen and clear of the map and the options button', ran.done?.id === 'victory-lap' && ran.track === 'Victory Lap 5/5' && ran.done.time === '1:12.8' && ran.note === 'Not this time. Best is still 1:07.2.' && ran.under && ran.inside && !ran.cut && ran.lines >= 1 && ran.lines <= 2 && timeAt.shown && timeAt.inside && timeAt.above && timeAt.beside && apart(ran.box, beside3.map) && apart(ran.box, beside3.more), JSON.stringify({ done: ran.done, track: ran.track, inside: ran.inside, cut: ran.cut, lines: ran.lines, box: ran.box, timeAt }));
    // An Easter egg's clue is a sentence, where every other toast has a name: the longest of them on a screen this
    // narrow, given as the game gives it, a few strides off one end of the hall's front.
    await settled(page, 12000);
    {
      const [longest, end] = await page.evaluate(() => [game.missions.pack.entries.filter((e) => e.clue).sort((a, b) => b.clue.length - a.clue.length)[0].id, game.missions.pack.entries.find((e) => e.id === 'overture').trigger.of[0].of[0]]);
      await put(page, end.at[0] - end.r - 4, end.at[1], 400);
      const given = await page.waitForFunction(() => game.missions.state.hud.toast?.kind === 'clue', null, { timeout: 20000 }).then(() => true, () => false);
      await sleep(450);
      const c = await look(page);
      const card = await page.evaluate(() => {
        const t = document.querySelector('.mh-toast.show .mh-title');
        return t && { whole: t.textContent === game.missions.pack.entries.find((e) => e.id === 'overture').clue && t.scrollWidth <= t.clientWidth + 1 && t.scrollHeight <= t.clientHeight + 1, kicker: document.querySelector('.mh-toast.show .mh-kicker').textContent };
      });
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-phone-clue.png') });
      check('[phone] an Easter egg’s clue, the longest of them, is a toast with all of its words, on the screen and clear of the map and the options button', longest === 'overture' && given && !!c.toast?.shown && c.toast.x >= 0 && c.toast.x + c.toast.w <= view.width && c.toast.y >= 0 && c.toast.y + c.toast.h <= view.height && apart(c.toast, c.map) && apart(c.toast, c.more) && card?.kicker === 'A clue' && !!card.whole, JSON.stringify({ longest, toast: c.toast, card }));
      const listed = await page.evaluate(() => {
        game.missions.hud.open(true);
        // (Nothing scrolls it here: the list opens at what was last said, and on a phone that's the only way it's seen.)
        const row = document.querySelector('.mh-row.clued[data-id=overture]');
        const l = document.querySelector('.mh-list').getBoundingClientRect(), r = row?.getBoundingClientRect(), name = row?.querySelector('.mh-name');
        return row ? { inside: r.left >= l.left && r.right <= l.right && r.top >= l.top && r.bottom <= l.bottom, latest: row.classList.contains('latest'), whole: name.scrollWidth <= name.clientWidth + 1, says: name.textContent, kept: game.missions.state.clues } : null;
      });
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-phone-clue-list.png') });
      await page.evaluate(() => game.missions.hud.open(false));
      check('[phone] and the list has it as the egg’s line from then on, whole and inside the list; opened while it’s fresh, the list is at that line, marked', !!listed && listed.inside && listed.latest && listed.whole && listed.kept.includes('overture'), JSON.stringify(listed));
    }
  }
  // A race that's being run again has one thing more on its line than any other: how it stands to its best, at the end
  // of the line that names the next step. With the longest that can be, on a screen this narrow: the name's whole, and
  // so is the step's. And with the list open, where that line is given up to the list and a step's toast isn't shown,
  // it's beside the clock instead: the one place left that says it. (The lap's a long way round for a thumb: the
  // screen is told of a race as the game would tell it, and held to that while it's looked at, since the game says
  // the way and the next step over again each frame.)
  {
    await settled(page, 12000);
    await page.evaluate(() => game.missions.hud.open(false));
    const hold = (gap, title) => holdRace(page, gap, title);
    const lineAt = () =>
      page.evaluate(() => {
        const track = document.querySelector('.mh-track'), q = (c) => track.querySelector(c);
        const pace = q('.mh-track-pace'), next = q('.mh-track-next'), title = q('.mh-track-title'), clock = q('.mh-track-clock'), far = q('.mh-far'), list = document.querySelector('.mh-list'), toast = document.querySelector('.mh-toast');
        const shown = (e) => !e.hidden && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
        const [t, p, n, c, l] = [track, pace, next, clock, list].map((e) => e.getBoundingClientRect());
        const mid = (r) => (r.top + r.bottom) / 2;
        const box = (sel) => ((e) => (e && getComputedStyle(e).display !== 'none' ? e.getBoundingClientRect() : null))(document.querySelector(sel));
        const clear = (b) => !b || b.width === 0 || t.right <= b.left || t.left >= b.right || t.bottom <= b.top || t.top >= b.bottom;
        return {
          track: game.missions.state.hud.track, clock: shown(clock) ? clock.textContent : null, way: shown(far) ? far.textContent : null, shown: shown(pace), text: pace.textContent, is: game.missions.state.hud.pace?.is ?? null, colour: getComputedStyle(pace).color, label: pace.getAttribute('aria-label'),
          next: shown(next) ? next.textContent : null,
          // (Where it is: at the end of the step's line, under the clock's; or on the clock's own, after the clock.)
          byStep: shown(next) && Math.abs(mid(p) - mid(n)) <= 2 && p.left >= n.left + 1 && p.top >= c.bottom - 3,
          byClock: shown(clock) && Math.abs(mid(p) - mid(c)) <= 2 && p.left >= c.right,
          inside: p.left >= t.left && p.right <= t.right + 0.5 && p.top >= t.top && p.bottom <= t.bottom + 0.5,
          onScreen: t.left >= 0 && t.right <= innerWidth && t.top >= 0,
          nextCut: shown(next) && next.scrollWidth > next.clientWidth + 1, titleCut: title.scrollWidth > title.clientWidth + 1, name: Math.round(title.getBoundingClientRect().width), w: Math.round(t.width),
          map: clear(box('.city-hud .so-map')), more: clear(box('.tc-more')), h: Math.round(t.height),
          list: shown(list) ? { under: l.top >= t.bottom - 0.5, fits: l.left >= 0 && l.right <= innerWidth && l.bottom <= innerHeight, w: Math.round(l.width) } : null,
          toasts: getComputedStyle(toast).display !== 'none',
        };
      });
    await hold(59.9);
    await sleep(250);
    const line = await lineAt();
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-phone-pace-line.png') });
    check('[phone] a race run again has how it stands at the end of the line that names its next step: the longest it can be, with the name and the step both whole, on the screen and clear of the map and the options button', line.track === 'Victory Lap 3/5' && line.clock === '1:17' && line.way === '75 m' && line.shown && line.text === '+59.9 s' && line.is === 'behind' && line.colour === WARM && line.next === 'West side' && line.byStep && !line.byClock && line.inside && line.onScreen && !line.nextCut && !line.titleCut && line.map && line.more && line.list === null, JSON.stringify(line));
    // The list's opened as a thumb opens it.
    await page.tap('.mh-chip');
    await page.waitForFunction(() => game.missions.state.hud.open, null, { timeout: 4000 }).catch(() => {});
    await sleep(250);
    const listed = await lineAt();
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-phone-pace-list.png') });
    await hold(-0.8);
    await sleep(120);
    const ahead = await lineAt();
    await hold(null);
    await sleep(120);
    const bare = await lineAt();
    check('[phone] with the list open it isn’t given up with the step’s line: it’s beside the clock, on the one line the mission keeps, whole and in its colour, with the name whole and the way and the clock as they were; and that line is no taller for it', listed.shown && listed.text === '+59.9 s' && listed.is === 'behind' && listed.colour === WARM && listed.label === '59.9 s behind your best' && listed.next === null && listed.byClock && !listed.byStep && listed.inside && listed.onScreen && !listed.titleCut && listed.track === 'Victory Lap 3/5' && listed.clock === '1:17' && listed.way === '75 m' && listed.map && listed.more && !!listed.list && listed.list.under && listed.list.fits && !listed.toasts && listed.h < line.h && !bare.shown && bare.h === listed.h && bare.clock === '1:17', JSON.stringify({ listed, bare: { shown: bare.shown, h: bare.h }, line: { h: line.h } }));
    check('[phone] …ahead there in a find’s green, as it is on the step’s line', ahead.shown && ahead.text === '−0.8 s' && ahead.is === 'ahead' && ahead.colour === MINT && ahead.label === '0.8 s ahead of your best' && ahead.byClock && ahead.inside && ahead.h === listed.h, JSON.stringify(ahead));
    // A race with a name as long as a pack may give one (schema.js: forty characters) hasn't room for all of that: the
    // name gives way, to its dots, and the line is still one line with the clock and the reading whole on it.
    await hold(59.9, 'The Long Way Round the Whole of the Plaza');
    await sleep(120);
    const long = await lineAt();
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-phone-pace-list-long.png') });
    check('[phone] …and a name too long for that line gives way to it, rather than the line taking a second or running wider than the list under it: the way, the clock and the reading are whole, on the screen', long.shown && long.text === '+59.9 s' && long.byClock && long.inside && long.onScreen && long.titleCut && long.name >= 40 && long.clock === '1:17' && long.way === '75 m' && long.h === listed.h && long.map && long.more && !!long.list && long.list.under && long.list.fits && long.w <= long.list.w + 0.5 && long.list.w > 0, JSON.stringify(long));
    // The list shut, it's back at the end of the step's line; and the race over, it's gone from both.
    await hold(-0.8);
    await page.tap('.mh-chip');
    await page.waitForFunction(() => !game.missions.state.hud.open, null, { timeout: 4000 }).catch(() => {});
    await sleep(120);
    const shut = await lineAt();
    const back = await freeRace(page);
    check('[phone] the list shut, it’s back at the end of the step’s line; and with no race under way it’s gone', shut.shown && shut.text === '−0.8 s' && shut.byStep && !shut.byClock && shut.next === 'West side' && shut.h === line.h && !back.shown && !back.paced && back.state === null, JSON.stringify({ shut, back }));
  }
  // A step of a race that's being run again, ahead of its best: the toast has its three lines on the screen, and the
  // last of them in a find's green. (The screen's told as the game would tell it: the lap's a long way round for a thumb.)
  {
    await page.waitForFunction(() => !game.missions.state.hud.toast && game.missions.state.hud.waiting === 0, null, { timeout: 30000 }).catch(() => {});
    await page.evaluate(() => {
      const m = game.missions;
      m.hud.step(m.pack.entries.find((e) => e.id === 'victory-lap'), 3, 5, 'South side', m.engine.current(), -12.3);
    });
    const up = await page.waitForFunction(() => game.missions.state.hud.toast?.pace === 'ahead', null, { timeout: 8000 }).then(() => true, () => false);
    await sleep(450);
    const view = page.viewportSize();
    const t = await page.evaluate(() => {
      const c = document.querySelector('.mh-toast.show');
      if (!c) return null;
      const r = c.getBoundingClientRect(), note = c.querySelector('.mh-note'), n = note.getBoundingClientRect();
      const box = (sel) => ((e) => (e && getComputedStyle(e).display !== 'none' ? e.getBoundingClientRect() : null))(document.querySelector(sel));
      const clear = (b) => !b || b.width === 0 || r.right <= b.left || r.left >= b.right || r.bottom <= b.top || r.top >= b.bottom;
      return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), kicker: c.querySelector('.mh-kicker').textContent, title: c.querySelector('.mh-title').textContent, note: note.textContent, colour: getComputedStyle(note).color, whole: n.bottom <= r.bottom + 0.5 && note.scrollWidth <= note.clientWidth + 1, map: clear(box('.city-hud .so-map')), more: clear(box('.tc-more')) };
    });
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-phone-pace.png') });
    check('[phone] a step of a race run again says how it stands to the best under the step’s name: all of it on the screen, clear of the map and the options button, and green for ahead', up && !!t && t.kicker === 'Victory Lap · 3 of 5' && t.title === 'South side' && t.note === '12.3 s ahead of your best' && t.colour === MINT && t.whole && t.x >= 0 && t.x + t.w <= view.width && t.y >= 0 && t.y + t.h <= view.height && t.map && t.more, JSON.stringify(t));
    // (The next toast has none of it: what's said of one step isn't left on another.)
    await page.waitForFunction(() => !game.missions.state.hud.toast, null, { timeout: 8000 }).catch(() => {});
    await page.evaluate(() => {
      const m = game.missions;
      m.hud.step(m.pack.entries.find((e) => e.id === 'to-the-river'), 1, 3, 'Theatre Row', m.engine.current());
    });
    await page.waitForFunction(() => game.missions.state.hud.toast?.kicker === 'Down to the River · 1 of 3', null, { timeout: 8000 }).catch(() => {});
    const after = await page.evaluate(() => {
      const c = document.querySelector('.mh-toast');
      return { kicker: c.querySelector('.mh-kicker').textContent, pace: c.dataset.pace ?? null, note: c.querySelector('.mh-note').hidden };
    });
    check('[phone] and a step with nothing to say of it has no such line, nor its colour left over', after.kicker === 'Down to the River · 1 of 3' && after.pace === null && after.note === true, JSON.stringify(after));
  }
  // Everything found, as a phone has it: the toast, with a last line as long as one may be, and then that line at the top
  // of the list. (The screen's told as the game would tell it, and put back as it was.)
  {
    await page.waitForFunction(() => !game.missions.state.hud.toast && game.missions.state.hud.waiting === 0, null, { timeout: 30000 }).catch(() => {});
    const longest = 'A last line that is every bit as long as a last line may be.';
    await page.evaluate((line) => {
      const h = game.missions.hud;
      window.__was = { last: h.last, tally: h._tally };
      h.last = line;
      h.complete({ found: h._tally.total, total: h._tally.total });
    }, longest);
    const up = await page.waitForFunction(() => game.missions.state.hud.toast?.kind === 'complete', null, { timeout: 8000 }).then(() => true, () => false);
    await sleep(450);
    const view = page.viewportSize();
    const t = await page.evaluate(() => {
      const c = document.querySelector('.mh-toast.show');
      if (!c) return null;
      const r = c.getBoundingClientRect(), note = c.querySelector('.mh-note'), n = note.getBoundingClientRect();
      const box = (sel) => ((e) => (e && getComputedStyle(e).display !== 'none' ? e.getBoundingClientRect() : null))(document.querySelector(sel));
      const clear = (b) => !b || b.width === 0 || r.right <= b.left || r.left >= b.right || r.bottom <= b.top || r.top >= b.bottom;
      return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), note: note.textContent, whole: n.bottom <= r.bottom + 0.5 && note.scrollWidth <= note.clientWidth + 1, map: clear(box('.city-hud .so-map')), more: clear(box('.tc-more')) };
    });
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-phone-complete.png') });
    const top = await page.evaluate(() => {
      const h = game.missions.hud;
      h.tally({ ...h._tally, found: h._tally.total }, null);
      // (The list was left some way down it, and would open there: but this toast is about no one row, and while it's
      // fresh the list opens from its top, where the same line is.)
      const was = game.missions.state.hud.left;
      h.open(true);
      const list = document.querySelector('.mh-list'), line = list.querySelector('.mh-all');
      const l = list.getBoundingClientRect(), r = line?.getBoundingClientRect();
      const out = { was, top: Math.round(list.scrollTop), says: line?.textContent ?? null, inside: !!line && r.top >= l.top && r.bottom <= l.bottom && r.left >= l.left && r.right <= l.right, onScreen: l.left >= 0 && l.right <= innerWidth && l.bottom <= innerHeight, whole: !!line && line.scrollWidth <= line.clientWidth + 1, count: document.querySelector('.mh-count').textContent };
      return out;
    });
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-phone-complete-list.png') });
    const put2 = await page.evaluate(() => {
      const h = game.missions.hud;
      h.open(false);
      h.last = window.__was.last;
      h.tally(window.__was.tally, game.missions.engine.current());
      return { count: document.querySelector('.mh-count').textContent, all: document.querySelector('.mh-chip').classList.contains('all') };
    });
    check('[phone] everything found is a toast with all of its words, the longest last line a pack may have: on the screen, and clear of the map and the options button', up && !!t && t.note === longest && t.whole && t.x >= 0 && t.x + t.w <= view.width && t.y >= 0 && t.y + t.h <= view.height && t.map && t.more, JSON.stringify(t));
    check('[phone] and the list, opened while that’s fresh, has that line first, whole and inside the list, which is on the screen: from its top, though it was left some way down; put back, the count is as it was', !!top && !!top.was && top.top === 0 && top.says === longest && top.inside && top.onScreen && top.whole && !put2.all && put2.count !== top.count, JSON.stringify({ top, put2 }));
    // The game's hint to drag has been up all this while, and the list short of it. A first drag sees it off (a finger
    // down on the street under the list, and moved), and the list has its room: upright, as on its side.
    {
      await page.waitForFunction(() => !game.missions.state.hud.toast && game.missions.state.hud.waiting === 0, null, { timeout: 20000 }).catch(() => {});
      await page.tap('.mh-chip');
      await page.waitForFunction(() => game.missions.state.hud.open, null, { timeout: 4000 }).catch(() => {});
      await sleep(350);
      const short = await layout(page);
      const under = { x: Math.round(short.view.w * 0.75), y: Math.round(short.list.y + short.list.h + 110) };
      const gone = await firstDrag(context, page, under.x, under.y);
      const room = await layout(page);
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-phone-list-room.png') });
      check('[phone] the list has stopped short of the game’s hint to drag for as long as that’s been up; a first drag sees it off, and the list has its room: taller, on the screen, and clear of the map, the options button, the stick and the run button', short.open && short.hinting && !!short.hint && short.list.y + short.list.h <= short.hint.y && gone && !room.hinting && room.open && room.list.h >= short.list.h + 40 && room.list.y === short.list.y && within(room.list, room.view) && clear(room.list, room), JSON.stringify({ short: short.list, hint: short.hint, hinting: short.hinting, gone, room: room.list, run: room.run, stick: room.stick, under }));
      await page.tap('.mh-chip');
      await page.waitForFunction(() => !game.missions.state.hud.open, null, { timeout: 4000 }).catch(() => {});
    }
  }
  check('[phone] the page had nothing to complain of', said.errors.length === 0, said.errors.slice(0, 4).join(' | '));
  await context.close();
}

// ------------------------------------------------------------------ a phone on its side, and an ordinary one

/**
 * The count, a mission's line with a toast under it, and the list, on a phone of some size held some way: on the screen,
 * and clear of everything of the game's own that's there with them. `tag` names the part and its pictures, `kind` is the
 * phone (open()), `held` says it in a check's words, and `under` is for a phone so narrow that the map's credit comes
 * as far across as the count's corner: what's under the count has to start below it. `meets` says whether the game's
 * action pill comes up where the open list would be on this phone (it does on its side: the pill's over the run button,
 * in the corner under the count's). `two` says what the open list does about two pills at once: stops 'above' them,
 * stands 'beside' them where that would leave too little of a list, or is as it was with them well 'below' it. And
 * `aside` says whether those two would be under a tall toast on this phone, which then stands beside them too.
 * `cut` is how many lines the tallest toast keeps under its name on this phone while the game's hint to drag is up,
 * where its foot would otherwise be on the hint (nought: there's room for all of it).
 */
async function thumbs(tag, kind, held, { under = false, meets = false, two = 'below', aside = false, cut = 0 } = {}) {
  const { context, page, said } = await open('?city=norfolk', kind);
  const got = await start(page, { tap: true });
  check(`[${tag}] you’re let in on Scope Plaza, ${held}`, got);
  if (got) {
    const up = await page.waitForFunction(() => game.missions?.state.live && game.missions.state.hud?.shown, null, { timeout: 60000 }).then(() => true, () => false);
    await sleep(600);
    const boxes = () => layout(page);
    const all = (s) => ({ map: s.map, credit: s.credit, more: s.more, run: s.run, stick: s.stick });
    const tallest = () => tallestToast(page);
    const at = up ? await boxes() : null;
    check(`[${tag}] the count is on the screen, clear of the map and its credit, the options button, the stick and the run button, and big enough for a finger`, !!at && within(at.chip, at.view) && at.chip.h >= 40 && clear(at.chip, at), at && JSON.stringify({ chip: at.chip, ...all(at), view: at.view }));
    // A mission's line with all it can have on it (a race that's run again), and a toast of three lines under that:
    // the most there is in the corner with the list shut.
    await page.waitForFunction(() => !game.missions.state.hud.toast && game.missions.state.hud.waiting === 0, null, { timeout: 20000 }).catch(() => {});
    await holdRace(page, 59.9);
    await page.evaluate(() => game.missions.hud.step(game.missions.engine.byId.get('victory-lap').entry, 3, 5, 'South side', undefined, -12.3));
    await page.waitForFunction(() => game.missions.state.hud.toast?.kind === 'step' && document.querySelector('.mh-toast.show'), null, { timeout: 6000 }).catch(() => {});
    await sleep(450);
    const full = await boxes();
    if (SHOTS) await page.screenshot({ path: path.join(OUT, `missions-${tag}.png`) });
    check(`[${tag}] a mission’s line with everything on it, and a toast of three lines under it, are on the screen and clear of all of those; and of the game’s hint to drag, which is still up`, full.line === 'Victory Lap 3/5' && full.pace === '+59.9 s' && full.said === 'Victory Lap · 3 of 5' && within(full.track, full.view) && within(full.toast, full.view) && clear(full.track, full) && clear(full.toast, full) && full.toast.y >= full.track.y + full.track.h && full.hinting && !!full.hint && apart(full.track, full.hint) && apart(full.toast, full.hint), JSON.stringify({ line: full.line, pace: full.pace, said: full.said, track: full.track, toast: full.toast, hint: full.hint, hinting: full.hinting, ...all(full) }));
    // The tallest toast the pack has, under that same line, and the hint to drag still up. A short screen has the hint
    // close under the count's column: the toast's foot would be on it. The hint isn't ours, and beside it is the middle
    // of the screen, so the toast says less: what's under its name is cut to the lines there's room for, and the list
    // has the rest. It's the same from one moment to the next (what it would say in full is what's measured).
    const first = await tallest();
    const hinted = await boxes();
    if (SHOTS) await page.screenshot({ path: path.join(OUT, `missions-${tag}-toast-hint.png`) });
    await sleep(300);
    const steady = await boxes();
    /** How far above the hint the toast stops, where the hint's under the toast's column at all. */
    const shy = (s) => (!!s.toast && !!s.hint && s.hint.x < s.toast.x + s.toast.w && s.hint.x + s.hint.w > s.toast.x ? s.hint.y - (s.toast.y + s.toast.h) : Infinity);
    check(
      `[${tag}] the tallest toast the pack has, under that line and with the hint to drag still up: ${cut ? `its foot would be on the hint on this phone, so what’s under its name is cut to ${cut} of its lines, and it stops above the hint` : 'there’s room for all of it over the hint on this phone, and it says it all'}; it’s on the screen, under the line, clear of everything of the game’s, and the same a moment later`,
      hinted.hinting && !!hinted.hint && !!hinted.toast && !!hinted.track && within(hinted.toast, hinted.view) && clear(hinted.toast, hinted) && apart(hinted.toast, hinted.hint) && shy(hinted) >= 4 && hinted.toast.y >= hinted.track.y + hinted.track.h &&
        (cut ? hinted.kept.lines === cut && hinted.cut && hinted.toast.h < 100 && hinted.toast.h >= 70 : hinted.kept.lines === null && !hinted.cut && hinted.toast.h >= 100) &&
        !!steady.toast && steady.toast.h === hinted.toast.h && steady.toast.y === hinted.toast.y && steady.kept.lines === hinted.kept.lines && steady.cut === hinted.cut,
      JSON.stringify({ said: first, toast: hinted.toast, hint: hinted.hint, line: hinted.track, shy: shy(hinted), lines: hinted.kept.lines, cut: hinted.cut, later: steady.toast }),
    );
    if (under) {
      // (The corner is as wide here as on any phone, which is wider than what the map and its credit leave of the screen:
      // the line is whole, at its full width, because it's under them and not beside them.)
      const line = await page.evaluate(() => ((t) => ({ titleCut: t.scrollWidth > t.clientWidth + 1, title: t.textContent }))(document.querySelector('.mh-track-title')));
      check(`[${tag}] the map’s credit comes as far across this screen as the count’s corner does: what’s under the count starts below it, and the mission’s line is whole there`, !!full.credit && !!full.map && full.track.x < full.credit.x + full.credit.w && full.track.x < full.map.x + full.map.w && full.track.y >= full.credit.y + full.credit.h && full.chip.y < full.map.y + full.map.h && full.chip.x >= full.credit.x + full.credit.w && line.title === 'Victory Lap' && !line.titleCut, JSON.stringify({ track: full.track, chip: full.chip, map: full.map, credit: full.credit, line }));
    }
    // The list, opened as a thumb opens it. The hint to drag is where the list would be: the list stops short of it.
    await page.tap('.mh-chip');
    await page.waitForFunction(() => game.missions.state.hud.open, null, { timeout: 4000 }).catch(() => {});
    await sleep(350);
    const short = await boxes();
    if (SHOTS) await page.screenshot({ path: path.join(OUT, `missions-${tag}-list.png`) });
    check(`[${tag}] a tap opens the list under the mission’s line, on the screen and clear of the map and its credit, the options button, the stick and the run button`, short.open && within(short.list, short.view) && clear(short.list, short) && short.rows > 0 && short.list.y >= short.track.y + short.track.h && within(short.track, short.view) && clear(short.track, short) && short.pace === '+59.9 s', JSON.stringify({ list: short.list, track: short.track, rows: short.rows, ...all(short) }));
    /** How far the list stops above the run button (less than nought: on it), where the button's under the list at all. */
    const above = (s) => (!!s.list && !!s.run && s.run.x < s.list.x + s.list.w && s.run.x + s.run.w > s.list.x ? s.run.y - (s.list.y + s.list.h) : Infinity);
    // (How much of a list that is: 200px where there's that much over the hint, and all there is over it where there isn't.)
    const over = short.hint && short.list ? short.hint.y - short.list.y : 0;
    check(`[${tag}] while the game’s hint to drag is up, the list stops short of it rather than running across it, with what room there is over it (as much as 200px of it); what doesn’t fit is there to scroll to`, short.hinting && !!short.hint && !!short.list && short.list.y + short.list.h <= short.hint.y && short.hint.x < short.list.x + short.list.w && short.hint.x + short.hint.w > short.list.x && short.list.h >= Math.min(200, over - 10) && short.list.h >= 72 && above(short) >= 6 && short.more2, JSON.stringify({ list: short.list, hint: short.hint, hinting: short.hinting, over, above: above(short), scrolls: short.more2 }));
    // The first drag sees the hint off (ui/TouchControls.js): a finger down on the street, on the side of the screen
    // that looks (beside the list if that's there, and under it if it isn't), and moved.
    const beside = short.list.x - 50 >= short.view.w / 2 ? { x: Math.round(short.list.x - 50), y: Math.round(short.view.h * 0.62) } : { x: Math.round(short.view.w * 0.75), y: Math.round(short.list.y + short.list.h + 110) };
    const gone = await firstDrag(context, page, beside.x, beside.y);
    const room = await boxes();
    if (SHOTS) await page.screenshot({ path: path.join(OUT, `missions-${tag}-list-room.png`) });
    await page.evaluate(() => ((l) => (l.scrollTop = l.scrollHeight))(document.querySelector('.mh-list')));
    await sleep(150);
    const foot = await boxes();
    check(`[${tag}] a first drag sees the hint off, and the list has its room: taller, still on the screen and clear of the map’s credit and the stick, and short of the run button where that’s under it; its last row can be scrolled to`, gone && !room.hinting && room.open && !!room.list && room.list.h >= short.list.h + 80 && within(room.list, room.view) && clear(room.list, room) && above(room) >= 6 && room.list.y === short.list.y && foot.foot && within(foot.list, foot.view), JSON.stringify({ gone, short: short.list, room: room.list, run: room.run, above: above(room), stick: room.stick, credit: room.credit, foot: foot.foot, beside }));
    // Two of the pack's own Easter eggs have the game offer F: one at the pool's rim, one under the pavilion's roof. On
    // a phone that's a pill over the run button (ui/TouchControls.js). With the list open, and the phone on its side,
    // that's where the list's last rows are. The pill isn't ours to move: the list stops above it for as long as it's
    // there, and has its room back when it's gone. At each of the two, which aren't the same width.
    await page.evaluate(() => ((l) => (l.scrollTop = 0))(document.querySelector('.mh-list')));
    const stood = await page.evaluate(() => ((w) => [w.pos.x, w.pos.z])(game.players[game.localSide].walk));
    /** How far above the pills the list stops, where they're under the list at all (and none: nothing to stop above). */
    const stops = (s) => (!!s.pills && !!s.list && s.pills.x < s.list.x + s.list.w && s.pills.x + s.pills.w > s.list.x ? s.pills.y - (s.list.y + s.list.h) : Infinity);
    const pillsGone = async () => {
      await page.waitForFunction(() => !document.querySelector('.touch-ui .tc-actions')?.childElementCount, null, { timeout: 8000 }).catch(() => {});
      await sleep(400);
    };
    for (const [says, where, shot] of [['Make a wish', 'at the pool’s rim', 'list-pill'], ['Take a bow', 'under the pavilion’s roof', 'list-pill-bow']]) {
      const at = await page.evaluate((says) => game.missions.pack.entries.find((e) => e.trigger?.label === says)?.trigger.at ?? null, says);
      if (at) await put(page, at[0], at[1], 600);
      const offered = !!at && (await page.waitForFunction((says) => document.querySelector('.touch-ui .tc-actions')?.textContent.trim() === says, says, { timeout: 8000 }).then(() => true, () => false));
      await sleep(400);
      const pilled = await boxes();
      if (SHOTS) await page.screenshot({ path: path.join(OUT, `missions-${tag}-${shot}.png`) });
      await put(page, stood[0], stood[1], 600);
      await pillsGone();
      const unpilled = await boxes();
      /** Whether the pill's where the list was before it came up: across it, and not all below it. */
      const met = !!pilled.pills && !!room.list && !apart(room.list, pilled.pills);
      check(
        `[${tag}] the game offers F ${where}, as a pill over the run button; ${meets ? 'that’s where the open list ends on this phone, and the list stops above the pill while it’s there: shorter, still a list, and the pill whole and where the game put it' : 'that’s well below the open list on this phone, which is as it was'}; and the pill gone, the list has its room again`,
        offered && pilled.offered.join() === says && !!pilled.pills && within(pilled.pills, pilled.view) && pilled.open && !!pilled.list && met === meets && apart(pilled.list, pilled.pills) && stops(pilled) >= 6 && pilled.list.h >= 96 && within(pilled.list, pilled.view) && clear(pilled.list, pilled) && (meets ? pilled.list.h < room.list.h : pilled.list.h === room.list.h) && pilled.list.y === room.list.y && pilled.list.x === room.list.x &&
          // (Where the game put it: its foot 14px over the run button, its right edge with the button's.)
          Math.abs(pilled.run.y - (pilled.pills.y + pilled.pills.h) - 14) <= 1 && Math.abs(pilled.pills.x + pilled.pills.w - (pilled.run.x + pilled.run.w)) <= 1 && !unpilled.pills && unpilled.list.h === room.list.h,
        JSON.stringify({ offered: pilled.offered, pill: pilled.pills, list: pilled.list, was: room.list, met, stops: stops(pilled), run: pilled.run, after: unpilled.list }),
      );
    }
    // The list shows only a few of its rows at a time on a phone, and a reader's place in it is a long way from its
    // top. Scrolled down and shut with a tap, a tap opens it where it was left: the same row at the same place. (What a
    // toast has just said has the list first, for as long as that's fresh: here that's long past, by the game's time.)
    const reading = () =>
      page.evaluate(() => {
        const { list, id, off, scrolled, part, of, own } = __reads();
        return { open: !list.hidden, id, off, top: scrolled, marked: list.querySelectorAll('.mh-row.latest').length, part, of, head: __head(own), pin: __pin(), state: game.missions.state.hud.part };
      });
    await page.evaluate(() => ((l) => (l.scrollTop = Math.round((l.scrollHeight - l.clientHeight) * 0.6)))(document.querySelector('.mh-list')));
    await sleep(150);
    const left = await reading();
    await page.tap('.mh-chip');
    await page.waitForFunction(() => !game.missions.state.hud.open, null, { timeout: 4000 }).catch(() => {});
    // (Time passes, by the game's own clock: every toast that was waiting has had its turn, and the last is long gone.)
    await page.evaluate(() => {
      const h = game.missions.hud, quiet = () => !game.missions.state.hud.toast && game.missions.state.hud.waiting === 0;
      for (let i = 0; i < 12 && !quiet(); i++) h.update(12.5);
      h.update(12.5);
    });
    await page.tap('.mh-chip');
    await page.waitForFunction(() => game.missions.state.hud.open, null, { timeout: 4000 }).catch(() => {});
    await sleep(350);
    const again = await reading();
    if (SHOTS) await page.screenshot({ path: path.join(OUT, `missions-${tag}-list-left.png`) });
    // Opened there, a few rows of it show and nothing else: so the heading of the part those rows are in is over them,
    // in the list's window. Held at the window's top, where its own place is above that: its words on the list's own
    // glass, with no ground of their own, the list cut off at their foot, and the heading unseen in its own place. Or
    // still in its own place, where that's in the window.
    {
      const h = again.head, pin = again.pin;
      const held = () => pin.shown && pin.held === 1 && pin.says === again.of && /^\d+\/\d+$/.test(pin.count) && pin.at === 0 && pin.wide && pin.onScreen && pin.covers && !pin.moved && pin.bg === 'rgba(0, 0, 0, 0)' && pin.glass.list === 'rgba(0, 0, 0, 0)' && pin.glass.pane === 'rgba(10, 12, 18, 0.86)' && pin.foot > 20 && Math.abs(pin.cut - pin.foot) <= 0.5
        && h.held && !h.seen && h.at < 0 && again.part === pin.says && again.state === pin.says;
      const inPlace = () => !pin.shown && pin.held === 0 && pin.cut === 0 && !h.held && h.seen && h.inside && h.onScreen && h.covers && h.at > 0 && again.part === null;
      check(`[${tag}] and the heading of the part that row is in is over it in the list’s window, on the screen: its name and its count, held at the window’s top on the list’s own glass, with the list cut off at its foot and nothing of a row showing through`, !!h && !!again.of && h.says === again.of && /^\d+\/\d+$/.test(h.count) && h.place !== 'sticky' && (pin.shown ? held() : inPlace()), JSON.stringify({ row: again.id, off: again.off, part: again.part, state: again.state, head: { says: h?.says, count: h?.count, at: h?.at, held: h?.held, seen: h?.seen, place: h?.place }, pin }));
      // To the eye, where one is held: its strip with the words out of sight is the bare glass, to the pixel. (What's
      // behind the glass is the street, which isn't one colour: the strip is as light or as dark as the street behind it.)
      if (pin.shown) {
        const glass = await strip(page, tag);
        check(`[${tag}] pictured on a ground of bands and colours, the held heading’s strip with its words out of sight is the bare glass, pixel for pixel: no ground of its own, and nothing of the row under it`, glass.held && glass.same && glass.words, JSON.stringify(glass));
      }
      // And under a thumb, which is drawn many times between two turns of the page's own work: with that held back
      // altogether, what's drawn of the list is still right at every step.
      const late = await behind(page);
      check(`[${tag}] scrolled with the page’s own work held back, as it is while a thumb scrolls a list: no row is where a heading is to be seen, no heading is seen twice or over another, and the pin and the cut never move; all that’s late is whose words the pin has`, clean(late), JSON.stringify(late));
      // A few rows show at once and the list is long: its headings are the way about it. A tap on one goes on to the
      // next part, and from the last (the Easter eggs, at the list's very end) back to the top.
      const way = await hopping(page, (x, y) => page.touchscreen.tap(x, y));
      check(`[${tag}] a part’s heading is the way on to the next part under a thumb: all of it is to be tapped, a tap on the first one holds the second part’s at the top, one on that goes on to the last part, and one more is back at the list’s top; and at the list’s very end the last part’s heading is whole, in its own place or held, never part-way under the part before’s words`, about(way), JSON.stringify(way));
    }
    check(`[${tag}] the list scrolled most of the way down, shut with a tap and opened with another: it’s where it was left, the same row at the same place in it, with nothing marked`, left.open && left.top > 200 && !!left.id && again.open && again.id === left.id && Math.abs(again.off - left.off) <= 1 && again.marked === 0, JSON.stringify({ left, again }));
    // And should that row have left the list by the next tap (what's found can be forgotten, and what the pack gives no
    // hint for then has no name), it's the row that was under it that the list opens at: all of it, at the top of the few
    // rows there's room for here. (Or as far down as the other was, where that one had its part's heading over it: the
    // heading is still over this one.)
    const order = await page.evaluate(() => [...document.querySelectorAll('.mh-list .mh-row')].map((r) => r.dataset.id));
    const nextRow = order[order.indexOf(again.id) + 1] ?? null;
    await page.tap('.mh-chip');
    await page.waitForFunction(() => !game.missions.state.hud.open, null, { timeout: 4000 }).catch(() => {});
    await page.evaluate((id) => {
      const h = game.missions.hud;
      window.__given = h.rows;
      h.rows = () => window.__given().filter((r) => r.id !== id);
    }, again.id);
    await page.tap('.mh-chip');
    await page.waitForFunction(() => game.missions.state.hud.open, null, { timeout: 4000 }).catch(() => {});
    await sleep(350);
    const near = await reading();
    const nearBox = await page.evaluate((id) => {
      const list = document.querySelector('.mh-list'), l = list.getBoundingClientRect(), rows = [...list.querySelectorAll('.mh-row')];
      const r = rows.find((x) => x.dataset.id === id)?.getBoundingClientRect();
      return { listed: rows.map((x) => x.dataset.id), top: r ? Math.round(r.top - l.top) : null, foot: r ? Math.round(l.bottom - r.bottom) : null, list: Math.round(l.height) };
    }, nextRow);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, `missions-${tag}-list-gone.png`) });
    // (The rows as they were, and the list open again, as what follows has it.)
    await page.evaluate(() => {
      const h = game.missions.hud;
      h.open(false);
      h.rows = window.__given;
      delete window.__given;
      h.open(true);
    });
    await sleep(150);
    check(`[${tag}] the row it was left at gone from the list by the next tap: it opens at the row that was under it, all of it, at the top of the list’s window or as far down it as the other was, with nothing marked`, !!nextRow && !!again.id && !nearBox.listed.includes(again.id) && near.open && near.id === nextRow && Math.abs(near.off - Math.max(0, again.off)) <= 1 && nearBox.foot >= -1 && near.marked === 0, JSON.stringify({ left: again.id, was: again.off, under: nextRow, near, box: { top: nearBox.top, foot: nearBox.foot, list: nearBox.list } }));
    await page.evaluate(() => ((l) => (l.scrollTop = 0))(document.querySelector('.mh-list')));
    await sleep(150);
    // More than one pill. A place of the game's own can offer a second key (world/Explore.js: a spot's `alt`, as a
    // rooftop's fire does in San Francisco), and then there's a pill for each, one over the other. Nothing on Norfolk's
    // streets does yet, so the walker's list of places is lent one for the look, where the walker stands: it comes
    // through the game's own prompt and as the game's own pills, as any city's would.
    await page.evaluate(([x, z]) => game.explore.spots.push({ id: 'test:two', label: 'Sit down', x, z, r: 1.6, alt: { code: 'KeyT', label: 'Look up', act() {} } }), stood);
    const both = await page.waitForFunction(() => document.querySelector('.touch-ui .tc-actions')?.childElementCount === 2, null, { timeout: 8000 }).then(() => true, () => false);
    await sleep(400);
    const pair = await boxes();
    if (SHOTS) await page.screenshot({ path: path.join(OUT, `missions-${tag}-list-pills.png`) });
    check(
      `[${tag}] a place that offers two keys has two pills, one over the other; ${{ above: 'the open list stops above both, and is still a list: its heading and a row at the least', beside: 'there’s too little room over the two of them on this phone for a list worth the name, so it stands beside them instead, as tall as it was', below: 'they’re well below the open list on this phone, which is as it was' }[two]}; and the pills are whole and where the game put them`,
      both && pair.offered.join() === 'Sit down,Look up' && !!pair.pills && pair.pills.h >= 100 && within(pair.pills, pair.view) && pair.open && !!pair.list && within(pair.list, pair.view) && clear(pair.list, pair) && apart(pair.list, pair.pills) && pair.list.y === room.list.y &&
        (two === 'above' ? stops(pair) >= 6 && pair.list.h >= 96 && pair.list.h < room.list.h && pair.list.x === room.list.x && pair.kept.under > 0 && pair.kept.beside === null
        : two === 'beside' ? pair.pills.x - (pair.list.x + pair.list.w) >= 6 && pair.list.h === room.list.h && pair.list.x < room.list.x && pair.kept.beside > 0 && pair.kept.under === null
        : pair.list.h === room.list.h && pair.list.x === room.list.x && stops(pair) >= 6 && pair.kept.beside === null) &&
        Math.abs(pair.run.y - (pair.pills.y + pair.pills.h) - 14) <= 1 && Math.abs(pair.pills.x + pair.pills.w - (pair.run.x + pair.run.w)) <= 1,
      JSON.stringify({ offered: pair.offered, pills: pair.pills, list: pair.list, was: room.list, stops: stops(pair), kept: pair.kept }),
    );
    // The list shut, a toast has its place under the mission's line: and the tallest the pack has (a place's, with three
    // lines to say of it) comes further down than a short screen has room for over two pills. It can't be shorter: it
    // stands beside them, as the list does, for as long as they're there. The two gone, it's back in its place. (And it
    // says all it has to say: the hint to drag went with the first drag, and nothing's cut for it now.)
    await page.tap('.mh-chip');
    await page.waitForFunction(() => !game.missions.state.hud.open, null, { timeout: 4000 }).catch(() => {});
    const tall = await tallest();
    const toasted = await boxes();
    if (SHOTS) await page.screenshot({ path: path.join(OUT, `missions-${tag}-pills-toast.png`) });
    await page.evaluate(() => ((s) => s.splice(s.findIndex((e) => e.id === 'test:two'), 1))(game.explore.spots));
    await pillsGone();
    const untoasted = await boxes();
    /** Under the mission's line, in the count's column: where a toast is when nothing's in its way. */
    const inPlace = (s) => !!s.toast && !!s.track && s.toast.y >= s.track.y + s.track.h && s.toast.x + s.toast.w === s.track.x + s.track.w;
    check(
      `[${tag}] the list shut, the tallest toast the pack has goes up with those two pills there; ${aside ? 'in its place under the mission’s line its foot would be on them on this phone, so it stands beside them instead: under the line still, whole, on the screen, and clear of the line, the count, the pills and everything else of the game’s' : 'it’s in its place under the mission’s line on this phone, with the pills well below it'}; and the pills gone, the same toast is in its place`,
      both && !toasted.open && toasted.offered.length === 2 && !!toasted.toast && toasted.toast.h >= 100 && !toasted.cut && toasted.kept.lines === null && !!toasted.track && within(toasted.toast, toasted.view) && clear(toasted.toast, toasted) && apart(toasted.toast, toasted.pills) && apart(toasted.toast, toasted.track) && apart(toasted.toast, toasted.chip) && toasted.toast.y >= toasted.track.y + toasted.track.h &&
        (aside ? toasted.pills.x - (toasted.toast.x + toasted.toast.w) >= 6 && toasted.kept.beside > 0 : inPlace(toasted) && toasted.kept.beside === null) &&
        !untoasted.pills && inPlace(untoasted) && untoasted.kept.beside === null && untoasted.toast.y === toasted.toast.y && untoasted.toast.h === toasted.toast.h && untoasted.toast.w === toasted.toast.w,
      JSON.stringify({ said: tall, toast: toasted.toast, line: toasted.track, count: toasted.chip, pills: toasted.pills, kept: toasted.kept, after: untoasted.toast }),
    );
    const back = await freeRace(page);
    check(`[${tag}] the list shut and the race let go, the line is the game’s again`, !back.shown && !back.paced && back.state === null, JSON.stringify(back));
  }
  check(`[${tag}] the page had nothing to complain of`, said.errors.length === 0, said.errors.slice(0, 4).join(' | '));
  await context.close();
}

if (only.includes('side')) await thumbs('side', 'landscape', 'with the phone on its side', { meets: true, two: 'above' });
// (An ordinary phone, upright: 390 by 844 is narrower than either way up the tests' own is held.)
if (only.includes('small')) await thumbs('small', { w: 390, h: 844 }, 'on an ordinary phone held upright', { under: true });
// (…and on its side: so short that the hint to drag is close under the count, and the run button, in the corner
// under the count's, close under that. Two pills there leave no room over them for a list, or for a tall toast; and
// until the first drag, the tallest toast under a mission's line of two rows would have the hint across its foot.)
if (only.includes('short')) await thumbs('short', { w: 844, h: 390 }, 'on an ordinary phone held on its side', { meets: true, two: 'beside', aside: true, cut: 2 });

// ------------------------------------------------------------------ a narrow window, with a mouse and keys

// The map and its credit are as far across a narrow window as they are across a narrow phone (cities/city.css measures
// both by the window), and this corner is as wide. Nothing here is under a thumb: the count's corner is the window's.
if (only.includes('narrow')) {
  const { context, page, said } = await open('?city=norfolk', { w: 400, h: 720, touch: false });
  const got = await start(page);
  check('[narrow] you’re let in on Scope Plaza, in a narrow window with a mouse and keys', got);
  if (got) {
    const up = await page.waitForFunction(() => game.missions?.state.live && game.missions.state.hud?.shown, null, { timeout: 60000 }).then(() => true, () => false);
    await sleep(600);
    const boxes = () => layout(page);
    const off = (b, s) => clear(b, s, ['map', 'credit']);
    /** How far below the map's credit something starts, where the credit comes as far across as it does. */
    const below = (b, s) => (!!b && !!s.credit && b.x < s.credit.x + s.credit.w ? b.y - (s.credit.y + s.credit.h) : Infinity);
    const at = up ? await boxes() : null;
    const touch = await page.evaluate(() => document.body.classList.contains('touch'));
    check('[narrow] there’s no touch here, and the map and its credit are on the screen; the count is in the window’s corner, clear of both', !touch && !!at && !!at.map && !!at.credit && within(at.chip, at.view) && off(at.chip, at) && at.view.w - (at.chip.x + at.chip.w) <= 20, at && JSON.stringify({ touch, count: at.chip, map: at.map, credit: at.credit }));
    // A mission's line with all it can have on it, and the tallest toast under that.
    await holdRace(page, 59.9);
    const said2 = await tallestToast(page);
    const full = await boxes();
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-narrow.png') });
    check(
      '[narrow] the map’s credit comes as far across this window as the count’s corner does: a mission’s line with everything on it, and the tallest toast under it, start below the credit, whole, on the screen and clear of the map and of the credit’s every letter',
      full.line === 'Victory Lap 3/5' && !!full.track && !!full.toast && full.toast.h >= 100 && full.track.x < full.credit.x + full.credit.w && within(full.track, full.view) && within(full.toast, full.view) && off(full.track, full) && off(full.toast, full) && below(full.track, full) >= 6 && full.toast.y >= full.track.y + full.track.h && off(full.chip, full),
      JSON.stringify({ said: said2, line: full.track, toast: full.toast, count: full.chip, map: full.map, credit: full.credit, below: below(full.track, full) }),
    );
    // The list, opened with a click: under the line, and the toast under the list, as a window with a mouse has them.
    await page.click('.mh-chip');
    await page.waitForFunction(() => game.missions.state.hud.open, null, { timeout: 4000 }).catch(() => {});
    await sleep(350);
    const listed = await boxes();
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'missions-narrow-list.png') });
    check(
      '[narrow] a click opens the list under the line: on the screen, clear of the map and its credit, with rows to read and more to scroll to; and the toast under the list is on the screen too',
      listed.open && !!listed.list && within(listed.list, listed.view) && off(listed.list, listed) && listed.list.y >= listed.track.y + listed.track.h && listed.rows > 0 && listed.list.h >= 200 && listed.more2 && !!listed.toast && within(listed.toast, listed.view) && off(listed.toast, listed) && listed.toast.y >= listed.list.y + listed.list.h,
      JSON.stringify({ list: listed.list, toast: listed.toast, line: listed.track, credit: listed.credit, rows: listed.rows }),
    );
    // Wider, there's room beside the map and its credit: nothing's put lower than it need be.
    await page.setViewportSize({ width: 480, height: 800 });
    await sleep(500);
    const wide = await boxes();
    check(
      '[narrow] widened to 480 there’s room beside the map and its credit: the line is right under the count again, and the list under that, all still clear of both',
      !!wide.track && !!wide.list && wide.track.y - (wide.chip.y + wide.chip.h) <= 10 && wide.track.x >= wide.credit.x + wide.credit.w + 6 && off(wide.chip, wide) && off(wide.track, wide) && off(wide.list, wide) && within(wide.list, wide.view),
      JSON.stringify({ count: wide.chip, line: wide.track, list: wide.list, map: wide.map, credit: wide.credit }),
    );
    await page.click('.mh-chip');
    await page.waitForFunction(() => !game.missions.state.hud.open, null, { timeout: 4000 }).catch(() => {});
    const back = await freeRace(page);
    check('[narrow] the list shut and the race let go, the line is the game’s again', !back.shown && !back.paced && back.state === null, JSON.stringify(back));
  }
  check('[narrow] the page had nothing to complain of', said.errors.length === 0, said.errors.slice(0, 4).join(' | '));
  await context.close();
}

await browser.close();
done();
