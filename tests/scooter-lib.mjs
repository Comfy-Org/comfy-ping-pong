// Shared by the scooter checks: a browser, the street, an oracle for "can you stand here", a route finder and an autopilot.
import { KINDS, context, enter, sleep } from './env.mjs';
export { chromium, launch, sleep, arg, has, KINDS, URL, OUT } from './env.mjs';

export async function open(browser, kind, url, start = 'street') {
  const K = KINDS[kind];
  const ctx = await context(browser, kind);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 400)));
  page.on('console', (m) => m.type() === 'error' && !/404|Failed to load resource|purz|Permissions policy|youtube/i.test(m.text()) && errors.push('console: ' + m.text().slice(0, 300)));
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  const tap = async (sel) => { const b = await page.locator(sel).first().boundingBox(); if (!b) throw new Error(`no box for ${sel}`); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
  const press = async (sel) => (K.phone ? tap(sel) : page.click(sel));
  await page.goto(url);
  await page.waitForSelector('.lobby .card.menu');
  if (start) await enter(page, { start, tap: press });
  return { K, ctx, page, cdp, errors, touch, tap, press, phone: K.phone, throttle: (n) => cdp.send('Emulation.setCPUThrottlingRate', { rate: n }) };
}

/** In the page: what's walkable (from Explore's own lists, asked independently of collide()), routes, and the autopilot. */
export const NAV = () => {
  const g = game, ex = g.explore, R = 0.26, B = 8;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const bucket = (list, pad) => { const m = new Map(); for (const r of list) for (let i = Math.floor((r.minX - pad) / B); i <= Math.floor((r.maxX + pad) / B); i++) for (let j = Math.floor((r.minZ - pad) / B); j <= Math.floor((r.maxZ + pad) / B); j++) { const k = i * 8192 + j; let a = m.get(k); if (!a) m.set(k, (a = [])); a.push(r); } return m; };
  const rects = bucket(ex.rects, 0), solids = bucket(ex.colliders, 1.4);
  const at = (m, x, z) => m.get(Math.floor(x / B) * 8192 + Math.floor(z / B));
  const floor = (x, z) => !!at(rects, x, z)?.some((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ);
  const solid = (x, z, pad = 0) => { const keep = (R + pad) ** 2 - 1e-9; return !!at(solids, x, z)?.some((c) => { const dx = x - clamp(x, c.minX, c.maxX), dz = z - clamp(z, c.minZ, c.maxZ); return dx * dx + dz * dz < keep; }); };
  /** The rooms, by name (written out here: the game's own rule isn't asked). */
  const ROOMS = new Set(['lobby', 'cafe', 'ozumo', 'robata', 'waterbar', 'la-mar-dining', 'la-mar-bar', 'la-mar-lobby', 'cebiche-lounge', 'seaglass', 'pier-23-cafe', 'pier-27-registration', 'ferry-marketplace', 'ferry-passage', 'ferry-side-passage', 'exploratorium-entrance']);
  const room = (x, z) => ROOMS.has(ex.lobby.zoneAt(x, z)?.id);
  const stand = (x, z) => floor(x, z) && !solid(x, z);
  /** Not in the water, not in a building. (Looser than `stand` by what Explore's own collide() allows itself: it slips you round a wall's end by a few cm, off the floor's edge for a frame.) */
  const ashore = (x, z) => !solid(x, z, -0.1) && (floor(x, z) || [0, 1, 2, 3, 4, 5, 6, 7].some((a) => floor(x + Math.sin(a * Math.PI / 4) * 0.3, z + Math.cos(a * Math.PI / 4) * 0.3)));
  const C = 1.5, clearCache = new Map();
  const clear = (i, j) => { const k = i * 8192 + j; let v = clearCache.get(k); if (v === undefined) { const x = i * C, z = j * C; v = floor(x, z) && floor(x + 0.7, z) && floor(x - 0.7, z) && floor(x, z + 0.7) && floor(x, z - 0.7) && !solid(x, z, 0.75) && !room(x, z); clearCache.set(k, v); } return v; };
  const clearAt = (x, z) => clear(Math.round(x / C), Math.round(z / C));
  const sight = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 0.5); for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n; if (!(floor(x, z) && floor(x + 0.6, z) && floor(x - 0.6, z) && floor(x, z + 0.6) && floor(x, z - 0.6) && !solid(x, z, 0.6) && !room(x, z))) return false; } return true; };
  /** A* over a 1.5 m grid, with room to spare from the edges, then pulled straight where there's a clear line. */
  const route = (from, to) => {
    const snap = (p) => { let best = null, bd = 1e9; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const ci = Math.round(p[0] / C) + i, cj = Math.round(p[1] / C) + j; if (!clear(ci, cj)) continue; const d = Math.hypot(ci * C - p[0], cj * C - p[1]); if (d < bd) (bd = d), (best = [ci, cj]); } return best; };
    const a = snap(from), b = snap(to); if (!a || !b) return null;
    const key = (c) => c[0] * 8192 + c[1], h = (c) => Math.hypot(c[0] - b[0], c[1] - b[1]);
    const open = [[h(a), 0, a]], cost = new Map([[key(a), 0]]), came = new Map(); let found = false, n = 0;
    while (open.length && n++ < 400000) {
      let m = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i;
      const [, gc, c] = open.splice(m, 1)[0];
      if (c[0] === b[0] && c[1] === b[1]) { found = true; break; }
      if (gc > (cost.get(key(c)) ?? 1e9)) continue;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue; const nx = [c[0] + di, c[1] + dj]; if (!clear(nx[0], nx[1])) continue;
        if (di && dj && !(clear(c[0] + di, c[1]) && clear(c[0], c[1] + dj))) continue;
        const ng = gc + Math.hypot(di, dj), k = key(nx); if (ng >= (cost.get(k) ?? 1e9)) continue;
        cost.set(k, ng); came.set(k, c); open.push([ng + h(nx) * 1.2, ng, nx]);
      }
    }
    if (!found) return null;
    let cells = [b]; while (key(cells[0]) !== key(a)) cells.unshift(came.get(key(cells[0])));
    let pts = [from, ...cells.map((c) => [c[0] * C, c[1] * C])];
    const out = [pts[0]]; let i = 0;
    while (i < pts.length - 1) { let j = Math.min(pts.length - 1, i + 60); while (j > i + 1 && !sight(pts[i], pts[j])) j--; out.push(pts[j]); i = j; }
    return out;
  };
  const nav = { floor, solid, stand, ashore, room, route, clearAt, path: null, s: 0, len: 0 };
  const ok = (x, z, pad) => floor(x, z) && floor(x + pad, z) && floor(x - pad, z) && floor(x, z + pad) && floor(x, z - pad) && !solid(x, z, pad) && !room(x, z);
  /** How far you can go from (x, z) the way `yaw` points before there's less than `pad` to spare (up to `most`). */
  nav.reach = (x, z, yaw, pad = 0.6, most = 160) => { let d = 0; while (d < most && ok(x + Math.sin(yaw) * (d + 0.5), z + Math.cos(yaw) * (d + 0.5), pad)) d += 0.5; return d; };
  /** The longest clear straight starting near (x, z): { x, z, yaw, len }. */
  nav.straight = (x, z, span = 60) => { let best = { len: 0 }; for (let i = -span; i <= span; i += 6) for (let j = -span; j <= span; j += 6) { const px = x + i, pz = z + j; if (!ok(px, pz, 1.2)) continue; for (let a = 0; a < 48; a++) { const yaw = (a / 48) * Math.PI * 2 - Math.PI, len = nav.reach(px, pz, yaw, 1.2); if (len > best.len) best = { x: px, z: pz, yaw, len }; } } return best; };
  /** The most open spot near (x, z): { x, z, r } with r the least reach any way from it. */
  nav.open = (x, z, span = 60) => { let best = { r: 0 }; for (let i = -span; i <= span; i += 4) for (let j = -span; j <= span; j += 4) { const px = x + i, pz = z + j; if (!ok(px, pz, 1.2)) continue; let r = 1e9; for (let a = 0; a < 16 && r > best.r; a++) r = Math.min(r, nav.reach(px, pz, (a / 16) * Math.PI * 2, 0.6, 40)); if (r > best.r) best = { x: px, z: pz, r }; } return best; };
  nav.follow = (path) => { nav.path = path; nav.acc = [0]; for (let i = 1; i < path.length; i++) nav.acc.push(nav.acc[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])); nav.len = nav.acc.at(-1); nav.s = 0; };
  const pointAt = (s) => { const { path, acc } = nav; s = clamp(s, 0, nav.len); let i = 1; while (i < acc.length - 1 && acc[i] < s) i++; const t = (s - acc[i - 1]) / Math.max(1e-6, acc[i] - acc[i - 1]); return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t]; };
  /** Where to push the stick (camera-relative: r right, f ahead) to follow the path from where the rider (or walker) is. */
  nav.step = () => {
    const ride = g.scooters.ride, w = g.players[g.localSide].walk, sc = ride ? g.scooters.list[ride.i] : null;
    const x = sc ? sc.x : w.pos.x, z = sc ? sc.z : w.pos.z, v = ride ? ride.v : w.speed, yaw = sc ? sc.yaw : w.yaw;
    // Progress: the nearest point of the path a little either side of where it was.
    let best = nav.s, bd = 1e9; for (let s = Math.max(0, nav.s - 2); s <= Math.min(nav.len, nav.s + 14); s += 0.25) { const p = pointAt(s), d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) (bd = d), (best = s); }
    nav.s = best;
    const aim = pointAt(nav.s + clamp(1.2 + v * 0.75, 1.6, 9));
    const dir = Math.atan2(aim[0] - x, aim[1] - z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    // How much the way bends over the next stretch: slow for it.
    let bend = 0; for (const d of [6, 10, 14, 20]) { const p = pointAt(nav.s + d), q = pointAt(nav.s + d + 2); bend = Math.max(bend, Math.abs(wrap(Math.atan2(q[0] - p[0], q[1] - p[1]) - yaw)) * (d <= 14 ? 1 : 0.6)); }
    const left = nav.len - nav.s;
    const push = left < 6 ? 0.45 : bend > 1.0 ? 0.5 : bend > 0.5 ? 0.75 : 1;
    const boost = bend < 0.2 && left > 30;
    const fx = -Math.sin(ex.yaw), fz = -Math.cos(ex.yaw), dx = Math.sin(dir), dz = Math.cos(dir);
    return { f: (dx * fx + dz * fz) * push, r: (dx * -fz + dz * fx) * push, boost, done: left < (nav.stop ?? 2.5), s: nav.s, left, off: bd, x, z, v, bend, err: wrap(dir - yaw) };
  };
  return nav;
};

/** Per-frame record, in the page: frame times, where the rider was, and whether that was somewhere you can stand. */
export const RECORD = () => {
  const g = game, ex = g.explore, nav = window.__nav, rec = { on: false, edge: 0, frames: [], bad: [], rooms: [], zones: new Map(), top: 0, dist: 0, last: null, hints: 0, n: 0, v: [], calls: 0, tris: 0 };
  let t0 = performance.now();
  const tick = (t) => {
    requestAnimationFrame(tick);
    const dt = t - t0; t0 = t;
    if (!rec.on || rec.paused) return;
    rec.frames.push(dt); rec.n++;
    const ride = g.scooters.ride, w = g.players[g.localSide].walk; if (!w) return;
    const s = ride ? g.scooters.list[ride.i] : null, x = w.pos.x, z = w.pos.z;
    if (!ex.lobby?.frontage?.ground.raisedWalk?.walkers.has(g.players[g.localSide])) { if (!nav.ashore(x, z)) rec.bad.push([+x.toFixed(3), +z.toFixed(3)]); else if (!nav.stand(x, z)) rec.edge++; }
    if (ride && nav.room(x, z)) rec.rooms.push([+x.toFixed(2), +z.toFixed(2)]);
    const zone = ex.lobby?.zoneAt(x, z)?.id ?? '?'; rec.zones.set(zone, (rec.zones.get(zone) ?? 0) + 1);
    if (rec.last) rec.dist += Math.hypot(x - rec.last[0], z - rec.last[1]); rec.last = [x, z];
    if (ride) rec.top = Math.max(rec.top, ride.v);
    if (g.edgeHints.mesh?.visible && g.edgeHints.count > 0) rec.hints++;
    rec.calls = Math.max(rec.calls, g.renderer.info.render.calls); rec.tris = Math.max(rec.tris, g.renderer.info.render.triangles);
  };
  requestAnimationFrame(tick);
  // The ride itself, step by step in the game's own time (index 5): [real s, speed, heading, lean, turn rate, game s].
  let T = 0; const step = g.scooters._riding.bind(g.scooters);
  g.scooters._riding = (dt) => { const out = step(dt); T += dt; const ride = g.scooters.ride; if (rec.on && !rec.paused && ride) { const q = g.scooters.list[ride.i]; rec.v.push([performance.now() / 1000, ride.v, q.yaw, q.lean, ride.turn, T]); } return out; };
  rec.start = () => { Object.assign(rec, { on: true, edge: 0, frames: [], bad: [], rooms: [], zones: new Map(), top: 0, dist: 0, last: null, hints: 0, n: 0, v: [], calls: 0, tris: 0 }); };
  rec.stop = () => { rec.on = false; const f = rec.frames.slice().sort((a, b) => a - b), q = (p) => +(f[Math.min(f.length - 1, Math.floor(f.length * p))] ?? 0).toFixed(2); return { n: f.length, mean: +(f.reduce((a, b) => a + b, 0) / Math.max(1, f.length)).toFixed(2), p50: q(0.5), p95: q(0.95), p99: q(0.99), max: +(f.at(-1) ?? 0).toFixed(1), over50: f.filter((d) => d > 50).length, bad: rec.bad.length, edge: rec.edge, badAt: rec.bad.slice(0, 4), rooms: rec.rooms.length, roomsAt: rec.rooms.slice(0, 3), zones: [...rec.zones.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]), top: +rec.top.toFixed(2), dist: +rec.dist.toFixed(1), hints: rec.hints, calls: rec.calls, tris: rec.tris, v: rec.v }; };
  return rec;
};

/** The real controls: a thumb on the stick and a finger for BOOST, or WASD and Shift. Pushes are camera-relative (f ahead, r right). */
export function makePad(S) {
  const { page, touch, phone } = S; let down = null; const held = new Set();
  const key = async (k, on) => { if (on === held.has(k)) return; on ? held.add(k) : held.delete(k); await (on ? page.keyboard.down(k) : page.keyboard.up(k)); };
  const pad = {
    async push(f, r) {
      const m = Math.min(1, Math.hypot(f, r)), a = Math.atan2(r, f);
      if (!phone) { const on = m > 0.02; await key('KeyW', on && Math.abs(a) < 1.25); await key('KeyD', on && a > 0.16 && a < 2.6); await key('KeyA', on && a < -0.16 && a > -2.6); await key('KeyS', on && Math.abs(a) > 1.9); return; }
      if (m < 0.02) return pad.release();
      if (!down) { const b = await page.locator('.tc-stick').boundingBox(); down = { x: b.x + b.width / 2, y: b.y + b.height / 2 }; await touch('touchStart', [[down.x, down.y, 1]]); }
      const t = await page.evaluate(() => window.touch.thumb && { x: window.touch.thumb.x, y: window.touch.thumb.y, R: window.touch.reach });
      if (!t) { down = null; return pad.push(f, r); }
      const push = 0.14 + m * 0.86, R = t.R * 0.999;
      down.x = t.x + Math.sin(a) * push * R; down.y = t.y - Math.cos(a) * push * R;
      await touch('touchMove', [[down.x, down.y, 1]]);
    },
    async boost(on) {
      if (!phone) return key('ShiftLeft', on);
      const lit = await page.evaluate(() => document.querySelector('.tc-run').getAttribute('aria-pressed') === 'true'); if (lit === on) return;
      const b = await page.locator('.tc-run').boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2;
      // (With the thumb still on the stick: a second finger down on the button and up again. touchEnd names the finger that lifts.)
      if (down) { await touch('touchStart', [[down.x, down.y, 1], [x, y, 2]]); await sleep(30); await touch('touchEnd', [[x, y, 2]]); } else await page.touchscreen.tap(x, y);
    },
    async release() { if (phone) { if (down) await touch('touchEnd', []); down = null; } else for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) await key(k, false); },
    async end() { await pad.release(); await pad.boost(false); },
    /** Toward a way in the world (a yaw: 0 is +z) for a while. */
    async world(yaw, m, ms, each) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const cam = await page.evaluate(() => game.explore.yaw); const fx = -Math.sin(cam), fz = -Math.cos(cam), dx = Math.sin(yaw), dz = Math.cos(yaw); await pad.push((dx * fx + dz * fz) * m, (dx * -fz + dz * fx) * m); if (each) await each(); await sleep(phone ? 40 : 30); } },
  };
  return pad;
}

/** Drives along __nav.path with the real controls. `each` is called as it goes. */
export async function drive(S, pad, { timeout = 240000, each, boost = true } = {}) {
  const { page } = S; const t0 = Date.now(); let n = 0, c = null;
  try {
    while (Date.now() - t0 < timeout) {
      c = await page.evaluate(() => ({ ...window.__nav.step(), riding: !!game.scooters.ride }));
      if (c.done) return { ok: true, ms: Date.now() - t0, ...c };
      // (Keys are all or nothing: to go slower than flat out, let go while it's faster than wanted.)
      const m = Math.hypot(c.f, c.r), ease = !S.phone && c.riding && m < 0.9 && c.v > m * 7.2;
      await pad.push(ease ? 0 : c.f, ease ? 0 : c.r);
      if (c.riding) await pad.boost(boost && c.boost);
      n++;
      if (each) await each(c, n);
      await sleep(S.phone ? 40 : 30);
    }
    return { ok: false, ms: Date.now() - t0, ...(c ?? {}) };
  } finally { await pad.end(); }
}
