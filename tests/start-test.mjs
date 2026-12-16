// The start screen and the load behind it: nothing of the game is there until you've chosen where to begin, only
// that place is fetched, there's a count while it is, you can't move until it's ready, and the old stand-in
// ping-pong room is never drawn. Then the elevator's first ride up from a street start (the office arrives behind
// its doors), Back, and a room joined from a link.
//
//   node tests/start-test.mjs [--url=…] [--only=portrait|landscape|desktop] [--places=office,street,bocce,ferry,pier39]
//                             [--cpu=4] [--skip=ride,back,online] [--shots]
//
// --shots saves the start screen and the loading card for each layout into --out (screenshots/).
import { launch, context, enter, tally, arg, has, sleep, URL, OUT, KINDS, WORLD } from './env.mjs';
import { mkdirSync } from 'node:fs';

const only = arg('only', '');
const places = arg('places', 'office,street,bocce,ferry,pier39').split(',');
const skip = arg('skip', '').split(',');
const CPU = Number(arg('cpu', '4'));
const SHOTS = has('shots');
if (SHOTS) mkdirSync(OUT, { recursive: true });
const { check, done } = tally();

/** Where each place should put you: its spot (src/game/Places.js), the zone that's in, and the label on the button. */
const PLACES = {
  office: { zone: 'game', go: 'Enter the office' },
  street: { at: [5.6, 12.3], zone: 'street', go: 'Start on Spear St' },
  bocce: { at: [-346.4, -121.8], zone: 'embarcadero-plaza', go: 'Start at the bocce courts' },
  ferry: { at: [-416, -180], zone: 'harry-bridges-plaza', go: 'Start at the Ferry Building' },
  pier39: { at: [-2572, -363], zone: 'pier-39-entrance', go: 'Start at Pier 39' },
};
const OFFICE = /\/assets\/office\//;
const VIEW = /\/assets\/view\//; // (the street's map, and the bay: the office looks out on that too)
const STREET = /\/assets\/view\/street\.json$/;
const PEOPLE = /\/models\//;
/** The office's own models the street may borrow without the office being loaded (Game.borrow), and its list of them. */
const BORROWED = /\/assets\/office\/(office_layout\.json|office_chair_mesh\.glb|spro_chair\.glb)$/;

/**
 * In the page from its first moment: every frame, whether there's a game yet, whether the start screen covers it,
 * whether any of the old stand-in room is showing, the count, and where you are.
 */
function watch() {
  const w = (window.__w = { frames: [], standIn: 0, uncovered: 0, menu: 0, first: null });
  const tick = () => {
    const g = window.game;
    const lobby = document.querySelector('.lobby');
    const up = !!lobby && !lobby.hidden;
    if (up && lobby.querySelector('.card.menu')) w.menu++;
    const row = { t: performance.now(), game: !!g, up };
    const pct = up ? document.querySelector('.lobby .wait b')?.textContent : null;
    if (pct) row.pct = parseInt(pct, 10);
    if (g) {
      const parts = g.arena?.parts ?? {};
      row.standIn = Object.values(parts).flat().some((o) => o.visible);
      if (row.standIn) w.standIn++;
      const me = g.players?.[g.localSide]?.walk;
      if (me) row.at = [me.pos.x, me.pos.z];
      row.curtain = g.curtain;
      row.active = !!g.explore?.active;
      row.held = !!g.explore?.cinematic;
      // (The picture's only to be seen once you're let in: until then the screen over it is whole.)
      if (g.curtain && !up) w.uncovered++;
      if (!g.curtain && !w.first) w.first = { t: row.t, at: row.at, standIn: row.standIn };
    }
    w.frames.push(row);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

async function open(browser, kind, { cpu = 1, query = '' } = {}) {
  const K = KINDS[kind];
  const ctx = await context(browser, kind);
  const page = await ctx.newPage();
  await page.addInitScript(watch);
  const errors = [];
  // (Not the game's: YouTube's own player, on the elevator car's screen, throws this now and then.)
  page.on('pageerror', (e) => !/isExternalMethodAvailable/.test(String(e)) && errors.push(String(e.stack ?? e).slice(0, 400)));
  page.on('console', (m) => m.type() === 'error' && !/404|Failed to load resource|purz|Permissions policy|youtube|compute-pressure/i.test(m.text()) && errors.push('console: ' + m.text().slice(0, 300)));
  const requests = [];
  page.on('request', (r) => requests.push({ t: Date.now(), url: r.url().replace(/^https?:\/\/[^/]+/, '').replace(/\?.*$/, '') }));
  const cdp = await ctx.newCDPSession(page);
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const tap = async (sel) => {
    if (!K.phone) return page.click(sel);
    const b = await page.locator(sel).first().boundingBox();
    if (!b) throw new Error(`no box for ${sel}`);
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  };
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  /** A push, the way this layout does it: the stick under a thumb, or a key. Forward, or (`side`) to the right. */
  const push = async (ms, side = false) => {
    if (K.phone) {
      const R = await page.evaluate(() => window.touch.reach);
      const x = K.w * 0.22, y = K.h * 0.72;
      await touch('touchStart', [[x, y, 1]]);
      await touch('touchMove', [side ? [x + R, y, 1] : [x, y - R, 1]]);
      await sleep(ms);
      await touch('touchEnd', []);
    } else {
      const key = side ? 'KeyD' : 'KeyW';
      await page.keyboard.down(key);
      await sleep(ms);
      await page.keyboard.up(key);
    }
  };
  const where = () => page.evaluate(() => { const g = game, ex = g.explore, w = g.players[g.localSide].walk; return { at: [w.pos.x, w.pos.z], world: ex.world, zone: ex.world === 'lobby' ? ex.lobby.zoneAt(w.pos.x, w.pos.z)?.id : ex.zone }; });
  await page.goto(URL + query);
  return { K, ctx, page, cdp, errors, requests, tap, touch, push, where, name: `${K.name}-${K.w}x${K.h}`, shot: (n) => page.screenshot({ path: `${OUT}/${K.name}-${K.w}x${K.h}_${n}.png` }) };
}

const ride = async (page, to, timeout = 240000) => {
  await page.evaluate(() => { const g = game, ex = g.explore, s = ex.elevator.spot(ex.world), w = g.players[g.localSide].walk; w.pos.x = s.x; w.pos.z = s.z; });
  await sleep(700);
  await page.evaluate(() => void game.explore.elevator.call());
  await page.waitForFunction(() => !!game.explore.elevator._choices, null, { timeout });
  await page.evaluate((to) => { const e = game.explore.elevator; e._choice = e._choices.indexOf(to); e._onF(); }, to);
  await page.waitForFunction((to) => game.explore.world === to && !game.explore.cinematic, to, { timeout });
};

const browser = await launch(['--autoplay-policy=no-user-gesture-required']);

for (const kind of Object.keys(KINDS)) {
  if (only && only !== kind) continue;
  const K = KINDS[kind];
  const cpu = K.phone ? CPU : 1;
  const T = `[${kind}]`;

  // ------------------------------------------------------------ the start screen, before anything's chosen
  {
    const S = await open(browser, kind, { cpu });
    const { page } = S;
    try {
      await page.waitForSelector('.lobby .card.menu');
      // (Long enough for anything that was going to be fetched behind it to have been asked for: the game's own code is, in a quiet moment.)
      await page.waitForFunction(() => !!window.lobby?._code, null, { timeout: 20000 });
      await page.evaluate(async () => void (await window.lobby._code));
      await sleep(1500);
      const before = await page.evaluate(() => {
        const lobby = document.querySelector('.lobby'), card = lobby.querySelector('.card').getBoundingClientRect(), bg = getComputedStyle(lobby);
        const top = (x, y) => lobby.contains(document.elementFromPoint(x, y));
        return {
          game: typeof window.game, touch: typeof window.touch, pictures: document.querySelectorAll('canvas').length, controls: !!document.querySelector('.touch-ui'),
          covers: [[2, 2], [innerWidth - 3, 2], [2, innerHeight - 3], [innerWidth - 3, innerHeight - 3], [innerWidth / 2, innerHeight / 2]].every(([x, y]) => top(x, y)),
          solid: /gradient|rgb\(/.test(bg.backgroundImage + bg.backgroundColor) && !/rgba\([^)]*,\s*0?\.\d+\)/.test(bg.backgroundImage) && bg.backdropFilter === 'none',
          card: { top: card.top, bottom: card.bottom, left: card.left, right: card.right }, view: [innerWidth, innerHeight], scrolls: lobby.scrollHeight > lobby.clientHeight + 1,
          places: [...document.querySelectorAll('.start')].map((b) => [b.dataset.id, b.querySelector('b').textContent, b.getBoundingClientRect().height]),
          go: document.querySelector('[data-a=ai]').textContent, chosen: document.querySelector('.start.on')?.dataset.id,
        };
      });
      const asked = S.requests.map((r) => r.url);
      const world = asked.filter((u) => OFFICE.test(u) || VIEW.test(u) || PEOPLE.test(u) || /\.(glb|gltf|ktx2|hdr|exr|bin)$/.test(u));
      check(`${T} the start screen is all there is: no game, no picture, no controls`, before.game === 'undefined' && before.touch === 'undefined' && before.pictures === 0 && !before.controls, JSON.stringify({ game: before.game, pictures: before.pictures }));
      check(`${T} nothing of any world is fetched before you've chosen, though the game's code is in by now`, world.length === 0, `${asked.length} requests in all (the page, the code and the three portraits)${world.length ? `; of a world: ${world.slice(0, 5).join(' ')}` : ''}`);
      check(`${T} it's a solid screen that covers the page`, before.covers && before.solid);
      check(`${T} the card fits the screen (or scrolls to its end)`, (before.card.top >= 0 && before.card.bottom <= before.view[1] && before.card.left >= 0 && before.card.right <= before.view[0]) || before.scrolls, JSON.stringify({ card: before.card, view: before.view }));
      check(`${T} five places to start, each big enough for a finger`, before.places.length === 5 && ['office', 'street', 'bocce', 'ferry', 'pier39'].every((id, i) => before.places[i][0] === id) && before.places.every((p) => p[2] >= 44), before.places.map((p) => `${p[1]} ${Math.round(p[2])}px`).join(', '));
      check(`${T} the office is the place chosen to begin with`, before.chosen === 'office' && before.go === PLACES.office.go, `${before.chosen}: “${before.go}”`);
      if (SHOTS) await S.shot('40-start-screen');
      // Choosing a place: the button says where, and it's remembered next time.
      await S.tap('.start[data-id=ferry]');
      const picked = await page.evaluate(() => ({ on: [...document.querySelectorAll('.start.on')].map((b) => b.dataset.id), go: document.querySelector('[data-a=ai]').textContent, kept: localStorage.getItem('start'), game: typeof window.game }));
      check(`${T} choosing a place says so on the button, and loads nothing yet`, picked.on.join() === 'ferry' && picked.go === PLACES.ferry.go && picked.kept === 'ferry' && picked.game === 'undefined', JSON.stringify(picked));
      if (SHOTS) await S.shot('41-start-screen-place-chosen');
      await page.reload();
      await page.waitForSelector('.lobby .card.menu');
      check(`${T} the place is remembered the next time`, await page.evaluate(() => document.querySelector('.start.on')?.dataset.id === 'ferry'));
      check(`${T} no page errors on the start screen`, S.errors.length === 0, S.errors.slice(0, 2).join(' | '));
    } catch (e) {
      check(`${T} the start screen ran to the end`, false, String(e.stack ?? e).slice(0, 500));
    }
    await S.ctx.close();
  }

  // ------------------------------------------------------------ each place: the count, the wait, and where you land
  for (const id of places) {
    const P = PLACES[id];
    const S = await open(browser, kind, { cpu });
    const { page } = S;
    const N = `${T} ${id}:`;
    try {
      await page.waitForSelector('.lobby .card.menu');
      await S.tap(`.start[data-id=${id}]`);
      const t0 = Date.now();
      await S.tap('[data-a=ai]');
      // A key held down from the moment it's pressed: it mustn't take you anywhere until you're let in.
      if (!K.phone) await page.keyboard.down('KeyW');
      await page.waitForSelector('.lobby .card.loading', { timeout: 20000 });
      const cardAt = Date.now() - t0;
      const card = await page.evaluate(() => { const bar = document.querySelector('.lobby .bar'); return { role: bar?.getAttribute('role'), now: bar?.getAttribute('aria-valuenow'), text: document.querySelector('.lobby .what')?.textContent, count: document.querySelector('.lobby .wait b')?.textContent, back: !!document.querySelector('.lobby [data-a=back]'), anyway: /anyway/i.test(document.querySelector('.lobby').textContent) }; });
      check(`${N} a card with a count comes up at once`, card.role === 'progressbar' && /^\d+%$/.test(card.count ?? '') && !!card.text && cardAt < (K.phone ? 1500 : 600), `“${card.text}” ${card.count} after ${cardAt} ms`);
      check(`${N} there's no way in before it's ready`, card.back && !card.anyway);
      await page.waitForFunction((world) => window.game && !game.curtain && document.querySelector('.lobby').hidden && game.explore.active && !game.explore.cinematic && game.explore.world === world, WORLD[id], { timeout: 240000 });
      const tIn = Date.now();
      const took = tIn - t0;
      // (The watcher's turn in the frame the card went may have come before the game's: give it the next one.)
      await page.waitForFunction(() => !!window.__w.first, null, { timeout: 10000 });
      // (What had been asked for by the time you were let in: the rest of the building is got ready afterwards, in quiet moments.)
      const urls = S.requests.filter((r) => r.t <= tIn).map((r) => r.url);
      const w = await page.evaluate(() => { const w = window.__w, f = w.frames; const up = f.filter((r) => r.up && r.pct !== undefined); const held = f.filter((r) => r.game && r.curtain); const last = held.at(-1); const drift = last?.at ? Math.max(...held.filter((r) => r.at && r.t > last.t - 400).map((r) => Math.hypot(r.at[0] - last.at[0], r.at[1] - last.at[1]))) : -1; return { counts: up.map((r) => r.pct), standIn: w.standIn, uncovered: w.uncovered, first: w.first, lastHeld: last?.at, drift, seen: { frames: f.length, held: held.length, placed: held.filter((r) => r.at).length, after: f.filter((r) => r.game && !r.curtain).length, tail: f.slice(-4).map((r) => `${Math.round(r.t)}:${r.curtain ? 'held' : 'in'}${r.at ? '' : ':nowhere'}`) } }; });
      const backwards = w.counts.some((n, i) => i && n < w.counts[i - 1]);
      const steps = new Set(w.counts).size;
      check(`${N} the count only goes up, and gets to the end`, !backwards && w.counts.at(-1) >= 95 && steps >= 4, `${steps} different values, ${w.counts[0]}% → ${w.counts.at(-1)}%, in ${(took / 1000).toFixed(1)} s${cpu > 1 ? ` at CPU ×${cpu}` : ''}`);
      check(`${N} the old stand-in room is never showing`, w.standIn === 0 && !w.first?.standIn, `${w.standIn} frames with a stand-in visible`);
      check(`${N} the picture's covered until you're let in`, w.uncovered === 0, `${w.uncovered} frames`);
      // Where you were when the card went, against where the card was holding you: W was down all the while.
      const moved = w.first?.at && w.lastHeld ? Math.hypot(w.first.at[0] - w.lastHeld[0], w.first.at[1] - w.lastHeld[1]) : -1;
      check(`${N} you can't move until it's ready${K.phone ? '' : ' (W held down throughout)'}`, moved >= 0 && moved < 0.08 && w.drift >= 0 && w.drift < 0.02, moved < 0 ? `nothing to compare: ${JSON.stringify(w.seen)}; first ${JSON.stringify(w.first)}` : `moved ${moved.toFixed(3)} m under the card (${w.seen.placed} frames drawn with you placed and held)`);
      if (!K.phone) await page.keyboard.up('KeyW');
      const st = await page.evaluate(() => { const g = game, ex = g.explore, me = g.players[g.localSide], p = { x: me.walk.pos.x, z: me.walk.pos.z }; const q = { ...p }; ex.collide(q); return { world: ex.world, zone: ex.world === 'lobby' ? ex.lobby.zoneAt(p.x, p.z)?.id : ex.zone, at: [p.x, p.z], pushed: Math.hypot(q.x - p.x, q.z - p.z), officeIn: !!g.officeIn, props: g.arena.props?.length ?? 0, models: g.players.map((c) => !!c.model), mine: !!me.model, calls: g.renderer.info.render.calls, paused: g.paused, mode: window.touch.mode, touchOn: window.touch.on, done: g.loading.done, fellBack: g.loading.fellBack }; });
      const off = P.at ? Math.hypot(st.at[0] - P.at[0], st.at[1] - P.at[1]) : 0;
      check(`${N} you're put where you chose`, st.world === WORLD[id] && st.zone === P.zone && off < 0.5 && !st.fellBack, `${st.world} · ${st.zone} · (${st.at.map((v) => v.toFixed(1)).join(', ')})`);
      check(`${N} on ground you can stand on, as yourself, with the place drawn`, st.pushed < 0.05 && st.mine && st.calls > 20, `collide() moves you ${st.pushed.toFixed(3)} m; ${st.calls} draw calls`);
      check(`${N} the controls are yours${K.phone ? ': the stick is up' : ''}`, st.done && (K.phone ? st.touchOn && st.mode === 'walk' : !st.touchOn), `mode ${st.mode}`);
      const a = await S.where();
      await S.push(1500, id === 'office'); // (in the office there's a table in front of you: sideways)
      const b = await S.where();
      check(`${N} a push walks you`, Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]) > 0.5, `${Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]).toFixed(2)} m`);
      // Only that place was fetched.
      const office = urls.filter((u) => OFFICE.test(u)), street = urls.filter((u) => STREET.test(u)), people = urls.filter((u) => PEOPLE.test(u));
      if (id === 'office') {
        check(`${N} the office is fetched, and the street isn't`, st.officeIn && st.props > 200 && street.length === 0 && st.models.every(Boolean), `${office.length} office files, the street's map ${street.length ? 'TOO' : 'not'}, ${people.length} characters`);
      } else {
        const extra = office.filter((u) => !BORROWED.test(u));
        check(`${N} the street is fetched, and the office isn't`, !st.officeIn && st.props === 0 && street.length === 1 && extra.length === 0, `the street's map; of the office's, only ${office.map((u) => u.split('/').pop()).join(', ')}${extra.length ? ` AND ${extra.slice(0, 4).join(' ')}` : ''}`);
        check(`${N} only your own character is fetched`, people.length === 1 && st.models.filter(Boolean).length === 1, people.join(' '));
      }
      if (id === 'pier39' || id === 'bocce') {
        // Stood still out here, the building's other floors are left alone.
        await sleep(7000);
        const later = S.requests.map((r) => r.url).filter((u) => OFFICE.test(u) && !BORROWED.test(u));
        const roof = await page.evaluate(() => !!game.explore.rooftop.seats);
        check(`${N} stood there a while, still nothing else is fetched or built`, later.length === 0 && !roof, `${later.length} more office files, roof built: ${roof}`);
      }
      check(`${N} no page errors`, S.errors.length === 0, S.errors.slice(0, 2).join(' | '));
      if (SHOTS && id !== 'office') await S.shot(`43-start-at-${id}`);
    } catch (e) {
      check(`${N} ran to the end`, false, String(e.stack ?? e).slice(0, 500));
      await page.keyboard.up('KeyW').catch(() => {});
    }
    await S.ctx.close();
  }

  // ------------------------------------------------------------ the elevator's first ride up, the office not yet in
  if (!skip.includes('ride') && kind !== 'landscape') {
    const S = await open(browser, kind, { cpu });
    const { page } = S;
    const N = `${T} first ride up:`;
    try {
      await enter(page, { start: 'street', tap: S.tap, timeout: 240000 });
      // Here by the building, its files are fetched ahead, quietly; out of sight, nothing of it is put up.
      for (let t = Date.now(); Date.now() - t < 60000 && !(await page.evaluate(() => (game.prefetched ?? 0) >= 40)); ) await sleep(500);
      const ahead = await page.evaluate(() => ({ fetched: game.prefetched ?? 0, officeIn: !!game.officeIn, props: game.arena.props?.length ?? 0 }));
      check(`${N} by the building, the office's files are fetched ahead but nothing's put up`, ahead.fetched >= 40 && !ahead.officeIn && ahead.props === 0, JSON.stringify(ahead));
      const t0 = Date.now();
      await ride(page, 'office');
      const took = Date.now() - t0;
      await sleep(800);
      const up = await page.evaluate(() => { const g = game, ex = g.explore, el = ex.elevator, s = el.spot('office'); const old = ['walls_white', 'baseboards'].map((n) => { let hit = null; g.scene.traverse((o) => o.name === n && (hit = o)); return hit ? hit.visible : 'gone'; }); return { world: ex.world, zone: ex.zone, officeIn: !!g.officeIn, props: g.arena.props?.length ?? 0, set: Math.round(g.backstage.officeTook ?? -1), wall: !!el.officeWall?.parent, old, spot: ex.spots.some((q) => Math.hypot(q.x - s.x, q.z - s.z) < 0.1), seats: ex.seats?.length ?? 0, colliders: ex.colliders.length, models: g.players.map((c) => !!c.model), standIn: Object.values(g.arena.parts).flat().some((o) => o.visible), tv: !!g.tv }; });
      check(`${N} the doors open on the office, all of it there`, up.world === 'office' && up.officeIn && up.props > 200 && up.colliders > 100 && up.models.every(Boolean) && !up.standIn, `${up.props} models, set up in ${up.set} ms behind the doors; the ride took ${(took / 1000).toFixed(1)} s`);
      check(`${N} the elevator's doorway is cut out of the office's own wall, and it can be called from there`, up.wall && up.old.every((v) => v !== true) && up.spot, JSON.stringify({ wall: up.wall, old: up.old, spot: up.spot }));
      const a = await S.where();
      await S.push(2200);
      const b = await S.where();
      check(`${N} and you can walk out into it`, Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]) > 1 && b.world === 'office', `${Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]).toFixed(2)} m, into ${b.zone}`);
      if (SHOTS && kind === 'desktop') await S.shot('44-office-after-a-street-start');
      await ride(page, 'lobby');
      const down = await S.where();
      check(`${N} and back down to the street again`, down.world === 'lobby', `${down.world} · ${down.zone}`);
      check(`${N} no page errors`, S.errors.length === 0, S.errors.slice(0, 2).join(' | '));
    } catch (e) {
      check(`${N} ran to the end`, false, String(e.stack ?? e).slice(0, 500));
    }
    await S.ctx.close();
  }

  // ------------------------------------------------------------ Back, while it loads
  if (!skip.includes('back')) {
    const S = await open(browser, kind, { cpu });
    const { page } = S;
    try {
      await page.waitForSelector('.lobby .card.menu');
      // (The code first, as it would be by the time anyone's read the menu: on the dev server it's hundreds of files.)
      await page.waitForFunction(() => !!window.lobby?._code, null, { timeout: 20000 });
      await page.evaluate(async () => void (await window.lobby._code));
      await S.cdp.send('Network.enable');
      await S.cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (3000 * 1024) / 8, uploadThroughput: (1000 * 1024) / 8 });
      await S.tap('.start[data-id=street]');
      await S.tap('[data-a=ai]');
      await page.waitForSelector('.lobby .card.loading');
      // (On a thin connection, so there's time to see it: the card part-way through is the one that's kept as a screenshot.)
      await page.waitForFunction(() => parseInt(document.querySelector('.lobby .wait b')?.textContent ?? '0', 10) >= 30, null, { timeout: 120000 });
      const mid = await page.evaluate(() => ({ up: !document.querySelector('.lobby').hidden, curtain: window.game ? game.curtain : 'no game yet', count: document.querySelector('.lobby .wait b')?.textContent }));
      if (SHOTS) await S.shot('42-loading');
      await S.tap('.lobby [data-a=back]');
      await page.waitForFunction(() => !!document.querySelector('.lobby .card.menu') && window.game === undefined, null, { timeout: 30000 });
      await sleep(500);
      const back = await page.evaluate(() => ({ game: typeof window.game, pictures: document.querySelectorAll('canvas').length, chosen: document.querySelector('.start.on')?.dataset.id }));
      check(`${T} Back while it loads is a fresh start screen, with nothing behind it`, mid.up && back.game === 'undefined' && back.pictures === 0 && back.chosen === 'street', JSON.stringify({ mid, back }));
    } catch (e) {
      check(`${T} Back ran to the end`, false, String(e.stack ?? e).slice(0, 500));
    }
    await S.ctx.close();
  }
}

// ------------------------------------------------------------ a room: hosted from the start screen, joined from its link
if (!skip.includes('online') && (!only || only === 'desktop')) {
  const A = await open(browser, 'desktop');
  let B;
  try {
    await A.page.waitForSelector('.lobby .card.menu');
    await A.page.click('.char[data-id=matt]');
    await A.page.click('.start[data-id=office]');
    await A.page.click('[data-a=host]');
    await A.page.waitForSelector('.lobby .code', { timeout: 120000 });
    const code = (await A.page.textContent('.lobby .code')).trim();
    const waiting = await A.page.evaluate(() => ({ curtain: game.curtain, active: game.explore.active, prepared: game.loading.prepared, link: document.querySelector('.lobby .link input')?.value ?? '' }));
    check('[online] hosting loads the place first, then waits for the other player with you held', waiting.curtain && waiting.prepared && !waiting.active && waiting.link.includes(`?room=${code}`), JSON.stringify({ ...waiting, link: waiting.link.replace(/^https?:\/\/[^/]+/, '') }));
    B = await open(browser, 'desktop', { query: `?room=${code}` });
    const inn = (p) => p.waitForFunction(() => window.game && !game.curtain && game.explore.active && document.querySelector('.lobby').hidden && !game.explore.cinematic, null, { timeout: 180000 });
    await Promise.all([inn(A.page), inn(B.page)]);
    const sides = await Promise.all([A, B].map((S) => S.page.evaluate(() => ({ side: game.localSide, net: !!game.net, world: game.explore.world, officeIn: !!game.officeIn, standIn: window.__w.standIn, uncovered: window.__w.uncovered, models: game.players.map((c) => !!c.model) }))));
    check('[online] a link straight into a room: both are let in, one on each side', sides[0].net && sides[1].net && sides[0].side !== sides[1].side && sides.every((s) => s.world === 'office' && s.officeIn && s.models.every(Boolean)), JSON.stringify(sides.map((s) => ({ side: s.side, world: s.world }))));
    check('[online] the joiner never saw the menu, a stand-in room or an uncovered picture', sides.every((s) => s.standIn === 0 && s.uncovered === 0) && (await B.page.evaluate(() => window.__w.menu)) === 0);
    // One walks; the other sees them go.
    const seen0 = await B.page.evaluate(() => { const o = game.players[1 - game.localSide]; return [o.root.position.x, o.root.position.z]; });
    await A.page.keyboard.down('KeyD'); // (sideways: there's a table in front of them)
    await sleep(1500);
    await A.page.keyboard.up('KeyD');
    await sleep(600);
    const seen1 = await B.page.evaluate(() => { const o = game.players[1 - game.localSide]; return [o.root.position.x, o.root.position.z]; });
    check('[online] one walks, and the other sees them go', Math.hypot(seen1[0] - seen0[0], seen1[1] - seen0[1]) > 0.4, `${Math.hypot(seen1[0] - seen0[0], seen1[1] - seen0[1]).toFixed(2)} m`);
    check('[online] no page errors', A.errors.length + B.errors.length === 0, [...A.errors, ...B.errors].slice(0, 2).join(' | '));
  } catch (e) {
    check('[online] ran to the end', false, String(e.stack ?? e).slice(0, 500));
  }
  await A.ctx.close();
  await B?.ctx.close();
}

await browser.close();
process.exit(done().failed ? 1 : 0);
