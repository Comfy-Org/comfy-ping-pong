// Edge hints: that they stand where collide() stops you, come and go with distance, brighten on a bump,
// switch off, follow the picture setting, cost one draw call, and don't slow the frame. Saves screenshots.
//   node tests/hints-test.mjs [--url=…] [--only=portrait|landscape|desktop]
import { chromium, arg, sleep, UA, URL, OUT, enter } from './env.mjs';
import { mkdirSync } from 'node:fs';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
let pass = 0, fail = 0;
const check = (name, ok, detail = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`); };
const only = arg('only', '');

async function open(name, w, h, start, { desktop = false, query = '' } = {}) {
  const ctx = await browser.newContext(desktop ? { viewport: { width: w, height: h }, deviceScaleFactor: 2 } : { viewport: { width: w, height: h }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, userAgent: UA });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  const errors = [];
  page.on('pageerror', (e) => !/isExternalMethodAvailable/.test(String(e)) && errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => (m.type() === 'error' || /THREE\.WebGL|shader|GL_INVALID/i.test(m.text())) && !/favicon|Failed to load resource|MarchingCubes|compute-pressure/.test(m.text()) && errors.push(m.text().slice(0, 300)));
  const tap = async (sel) => { const b = await page.locator(sel).first().boundingBox(); if (desktop) await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); else await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
  await page.goto(URL + query);
  await page.waitForSelector('.lobby .card.menu');
  await sleep(600);
  // (Nothing's behind the start screen any more: no game, so no hints. They used to be checked here, behind the menu.)
  const menu = await page.evaluate(() => ({ game: typeof window.game, pictures: document.querySelectorAll('canvas').length, pegs: document.querySelectorAll('canvas').length ? -1 : 0 }));
  await enter(page, { start, tap });
  await sleep(desktop ? 3500 : 2500);
  const place = async (x, z, yaw, pitch = 0.42, wait = 1500) => { await page.evaluate(([x, z, yaw, pitch]) => { const g = game, w = g.players[g.localSide].walk; w.pos.x = x; w.pos.z = z; w.yaw = yaw + Math.PI; w._body = undefined; g.explore.yaw = yaw; g.explore.pitch = pitch; g.explore._vel?.set(0, 0, 0); g.edgeHints._readAt = null; }, [x, z, yaw, pitch]); await sleep(wait); };
  const hints = () => page.evaluate(() => { const g = game, h = g.edgeHints, p = g.players[g.localSide].walk.pos; return { pos: [+p.x.toFixed(2), +p.z.toFixed(2)], pegs: h.count, show: +h.show.toFixed(2), bump: +h.bump.toFixed(2), visible: h.mesh.visible, on: h.on, gap: h.gap, most: h.most }; });
  // The floor as the hints read it, against collide() itself: at every peg, the square on your side is one
  // collide() leaves you standing on and the square beyond is one it moves you off; and squares all over the grid agree.
  const agrees = () => page.evaluate(() => {
    const g = game, h = g.edgeHints, ex = g.explore, me = g.players[g.localSide], at = h._readAt, CELL = 0.05, N = Math.round(Math.sqrt(h.grid.length));
    const hit = ex._hitWall;
    h._read(ex, me, me.walk.pos, performance.now()); // (the floor as it is this instant: doors swing)
    const stays = (x, z) => { const q = { x, z }; ex.collide(q, me); return Math.hypot(q.x - x, q.z - z) < 1e-4; }; // (a tenth of a millimetre: the pegs are kept as 32-bit numbers)
    let pegs = 0, wrong = 0;
    for (let k = 0; k < h.count; k++) { const o = k * 4, x = h._edges[o], z = h._edges[o + 1], nx = h._edges[o + 2], nz = h._edges[o + 3]; pegs++; if (!stays(x - nx * CELL / 2, z - nz * CELL / 2) || stays(x + nx * CELL / 2, z + nz * CELL / 2)) wrong++; }
    let squares = 0, differ = 0;
    const others = g.players.filter((p) => p !== me && p.root.visible).map((p) => p.walk?.pos ?? p.root.position);
    for (let j = 0; j < N; j += 2) for (let i = (j / 2) % 2; i < N; i += 2) { const x = at.x0 + i * CELL, z = at.z0 + j * CELL; if (others.some((o) => Math.hypot(o.x - x, o.z - z) < 0.6)) continue; squares++; if ((h.grid[j * N + i] === 1 || h.grid[j * N + i] === 3) !== stays(x, z)) differ++; }
    ex._hitWall = hit;
    return { pegs, wrong, squares, differ };
  });
  // How much the hints change the picture (0…): the same frame drawn with and without them.
  const ink = () => page.evaluate(() => { const g = game, r = g.renderer, h = g.edgeHints, gl = r.getContext(); const w = gl.drawingBufferWidth, hh = gl.drawingBufferHeight; const grab = (on) => { const was = h.mesh.visible; h.mesh.visible = on && was; r.render(g.scene, g.camera); const calls = r.info.render.calls; const px = new Uint8Array(w * hh * 4); gl.readPixels(0, 0, w, hh, gl.RGBA, gl.UNSIGNED_BYTE, px); h.mesh.visible = was; return { px, calls }; }; const a = grab(false), b = grab(true); let sum = 0, most = 0; for (let i = 0; i < a.px.length; i += 4) { const d = Math.abs(a.px[i] - b.px[i]) + Math.abs(a.px[i + 1] - b.px[i + 1]) + Math.abs(a.px[i + 2] - b.px[i + 2]); sum += d; if (d > most) most = d; } return { ink: Math.round(sum / 765), most: +(most / 765).toFixed(2), calls: b.calls - a.calls }; });
  const stick = async (dx, dy, ms, k = 0.5) => { const R = await page.evaluate(() => window.touch.reach); const sx = w * 0.22, sy = h * 0.72; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy, id: 1 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sx + dx * R * k, y: sy + dy * R * k, id: 1 }] }); await sleep(ms); };
  const letGo = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const shot = (step) => page.screenshot({ path: `${OUT}/${name}-${w}x${h}_${step}.png` });
  return { ctx, page, cdp, errors, tap, place, hints, agrees, ink, stick, letGo, shot, menu };
}

for (const [name, w, h] of [['duo-open-portrait', 626, 890], ['duo-open-landscape', 890, 626]]) {
  if (only && !name.includes(only)) continue;
  // ------------------------------------------------------------ the office
  {
    const t = await open(name, w, h, 'office');
    check(`[${name}] nothing shown behind the start screen: there's no game there to show any`, t.menu.game === 'undefined' && t.menu.pictures === 0 && t.menu.pegs === 0, JSON.stringify(t.menu));
    await t.place(2.45, 3.0, -Math.PI / 2);
    let s = await t.hints();
    check(`[${name}] office: pegs along the wall and the coat rack beside you`, s.visible && s.pegs >= 6 && s.pegs <= s.most, JSON.stringify(s));
    let a = await t.agrees();
    check(`[${name}] office: every peg stands where collide() stops you, and the floor is read as collide() has it`, a.pegs > 0 && a.wrong === 0 && a.differ === 0, JSON.stringify(a));
    let i = await t.ink();
    check(`[${name}] office: one draw call, and it shows`, i.calls === 1 && i.ink > 20 && i.most <= 0.75, JSON.stringify(i));
    await t.shot('10-edge-hints-office-wall');
    await t.place(-1.9, 3.2, 0.8);
    a = await t.agrees();
    check(`[${name}] office: the same round a chair and a table`, a.pegs > 0 && a.wrong === 0 && a.differ === 0, JSON.stringify(a));
    await t.shot('11-edge-hints-office-chairs');
    // No light, no shadow.
    const plain = await t.page.evaluate(() => { const m = game.edgeHints.mesh; let lights = 0; game.scene.traverse((o) => o.isLight && lights++); return { cast: m.castShadow, receive: m.receiveShadow, lit: !!m.material.lights, type: m.material.type, depthWrite: m.material.depthWrite, lights, tris: m.geometry.index.count / 3 }; });
    check(`[${name}] no light of its own, no shadow, nothing written to depth`, !plain.cast && !plain.receive && !plain.lit && plain.type === 'ShaderMaterial' && !plain.depthWrite, JSON.stringify(plain));
    // Walk into the wall: brighter for a moment.
    await t.place(2.3, 2.2, -Math.PI / 2);
    const before = await t.ink();
    await t.stick(0, -1, 1100);
    s = await t.hints();
    const during = await t.ink();
    await t.shot('12-edge-hints-office-bump');
    await sleep(1500);
    const held = await t.hints();
    await t.letGo();
    await sleep(1500);
    const after = await t.hints();
    check(`[${name}] office: walking into the wall brightens them, most at first, and it passes`, s.bump > 0.4 && held.bump < s.bump && held.bump > 0.25 && after.bump < 0.05 && during.most > before.most, `bump ${s.bump} → held ${held.bump} → let go ${after.bump}; strongest change ${before.most} → ${during.most}`);
    // The switch in the sheet.
    await t.tap('.tc-more');
    await sleep(300);
    let row = await t.page.evaluate(() => { const b = document.querySelector('[data-is=hints]'); const c = document.querySelector('.tc-card'); const r = b.getBoundingClientRect(), cr = c.getBoundingClientRect(); return { text: b.textContent.replace(/\s+/g, ' ').trim(), shown: !b.hidden && r.height >= 40, in: (cr.top >= 0 && cr.bottom <= innerHeight + 0.5) || c.scrollHeight > c.clientHeight, close: document.querySelector('.tc-card .close').getBoundingClientRect().bottom <= innerHeight + 0.5 }; });
    check(`[${name}] ⋯ has "Edge hints", On to begin with`, row.text === 'Edge hints On' && row.shown && row.in && row.close, JSON.stringify(row));
    await t.shot('13-edge-hints-switch');
    await t.tap('[data-is=hints]');
    await sleep(900);
    s = await t.hints();
    row = await t.page.evaluate(() => ({ text: document.querySelector('[data-is=hints]').textContent.replace(/\s+/g, ' ').trim(), kept: localStorage.getItem('edgeHints') }));
    check(`[${name}] one tap turns them off, and it's remembered`, row.text === 'Edge hints Off' && row.kept === '0' && !s.on && !s.visible && s.pegs === 0, JSON.stringify({ ...row, ...s }));
    await t.tap('[data-is=hints]');
    await sleep(900);
    s = await t.hints();
    check(`[${name}] and on again`, s.on && s.visible && s.pegs > 0 && (await t.page.evaluate(() => localStorage.getItem('edgeHints'))) === '1', JSON.stringify(s));
    // The picture setting: fewer, plainer pegs on Low; more on High.
    const tris = () => t.page.evaluate(() => game.edgeHints.mesh.geometry.index.count / 3);
    const auto = { ...(await t.hints()), tris: await tris() };
    await t.tap('[data-quality=low]');
    await sleep(900);
    const low = { ...(await t.hints()), tris: await tris() };
    await t.tap('[data-quality=high]');
    await sleep(900);
    const high = { ...(await t.hints()), tris: await tris() };
    await t.tap('[data-quality=auto]');
    await sleep(600);
    await t.tap('.tc-card .close');
    check(`[${name}] Low / Auto / High: further apart and plainer on Low`, low.gap > auto.gap && auto.gap > high.gap && low.most < auto.most && auto.most < high.most && low.tris < auto.tris && low.pegs <= auto.pegs && auto.pegs <= high.pegs && low.pegs > 0, `gap ${low.gap}/${auto.gap}/${high.gap} m, at most ${low.most}/${auto.most}/${high.most}, ${low.tris}/${auto.tris}/${high.tris} triangles each, here ${low.pegs}/${auto.pegs}/${high.pegs} pegs`);
    a = await t.agrees();
    check(`[${name}] still true to collide() after all that`, a.wrong === 0 && a.differ === 0 && a.pegs > 0, JSON.stringify(a));
    // Something else has you (the elevator): they go.
    await t.page.evaluate(() => void game.explore.elevator.call());
    await t.page.waitForFunction(() => !game.edgeHints.mesh.visible, null, { timeout: 15000 }).catch(() => {});
    s = await t.hints();
    check(`[${name}] gone while the elevator has you`, !s.visible && s.pegs === 0, JSON.stringify(s));
    check(`[${name}] office: no page errors`, t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
    await t.ctx.close();
  }
  // ------------------------------------------------------------ the street
  {
    const t = await open(name, w, h, 'street');
    // Where the road you can walk on simply stops: nothing there to see but the pegs.
    await t.place(57.4, 22, -Math.PI / 2);
    let s = await t.hints();
    const row = await t.page.evaluate(() => { const h = game.edgeHints, xs = []; for (let k = 0; k < h.count; k++) if (h._edges[k * 4 + 2] === 1) xs.push(h._data[k * 6]); return { across: xs.length, spread: +(Math.max(...xs) - Math.min(...xs)).toFixed(3), y: +h._data[1].toFixed(3), ground: +game.players[game.localSide].groundAt(57.4, 22).toFixed(3) }; });
    check(`[${name}] street: a straight row of pegs across the road where it ends, on the road's own level`, s.visible && row.across >= 4 && row.spread < 0.01 && Math.abs(row.y - row.ground) < 0.02, JSON.stringify({ ...s, ...row }));
    let a = await t.agrees();
    check(`[${name}] street: every peg stands where collide() stops you, and the floor is read as collide() has it`, a.pegs > 0 && a.wrong === 0 && a.differ === 0, JSON.stringify(a));
    await t.shot('14-edge-hints-street-road-end');
    // Nearer is clearer; out of reach there's nothing.
    const inks = [];
    for (const x of [55.6, 56.75, 57.1, 57.6]) { await t.place(x, 22, -Math.PI / 2, 0.42, 900); inks.push({ away: +(58 - x).toFixed(2), ...(await t.ink()), pegs: (await t.hints()).pegs }); }
    check(`[${name}] street: nothing at 2.4 m, faint at 1.25 m, clearer at 0.9 m, clearest at 0.4 m`, inks[0].ink === 0 && inks[1].ink > 0 && inks[1].most < inks[2].most && inks[2].most < inks[3].most && inks[1].ink < inks[2].ink, inks.map((i) => `${i.away} m: ${i.ink} (strongest ${i.most})`).join(', '));
    // Walk into it.
    await t.place(57.3, 22, -Math.PI / 2);
    await t.stick(0, -1, 1300);
    s = await t.hints();
    await t.shot('15-edge-hints-street-bump');
    await t.letGo();
    await sleep(1600);
    const after = await t.hints();
    check(`[${name}] street: walking into the end of the road brightens them, and it passes`, s.bump > 0.4 && Math.abs(s.pos[0] - 58) < 0.02 && after.bump < 0.05, `at x ${s.pos[0]}, bump ${s.bump} → ${after.bump}`);
    // The pavement by the building: trees, scooters, the doors.
    await t.place(5.0, 13.0, Math.PI);
    a = await t.agrees();
    check(`[${name}] street: the same on the pavement, round the scooters`, a.pegs > 0 && a.wrong === 0 && a.differ === 0, JSON.stringify(a));
    await t.shot('16-edge-hints-street-pavement');
    await t.place(8, 9.75, 0);
    a = await t.agrees();
    check(`[${name}] street: and at the building's doors`, a.pegs > 0 && a.wrong === 0 && a.differ === 0, JSON.stringify(a));
    await t.shot('17-edge-hints-street-doors');
    // Frame times, walking back and forth along the road's end, hints on and off by turns (CPU slowed 4x).
    await t.cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const lap = async (on) => { await t.page.evaluate((on) => { game.edgeHints.on = on; }, on); await t.place(57.7, 22, -Math.PI / 2, 0.42, 700); await t.page.evaluate(() => { window.__f = []; let last = performance.now(); window.__go = true; const tick = (n) => { window.__f.push(n - last); last = n; if (window.__go) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }); await t.stick(-1, 0, 1500, 1); await t.letGo(); await t.stick(1, 0, 1500, 1); await t.letGo(); await t.stick(0, 1, 800, 1); await t.letGo(); await t.stick(0, -1, 900, 1); await t.letGo(); const f = await t.page.evaluate(() => { window.__go = false; return window.__f.slice(2); }); f.sort((p, q) => p - q); return { mean: f.reduce((p, q) => p + q, 0) / f.length, p50: f[f.length >> 1], p95: f[Math.floor(f.length * 0.95)], worst: f.at(-1), n: f.length }; };
    const laps = { on: [], off: [] };
    for (let k = 0; k < 6; k++) { if (k % 2) { laps.on.push(await lap(true)); laps.off.push(await lap(false)); } else { laps.off.push(await lap(false)); laps.on.push(await lap(true)); } } // (by turns, and turn about: one lap alone varies by a millisecond or two)
    await t.cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const avg = (l, key) => { const v = l.map((q) => q[key]).sort((p, q) => p - q); return (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2; }; // (the middle lap, not the mean: a stray slow one isn't the hints)
    const f = (v) => v.toFixed(2);
    await t.page.evaluate(() => { game.edgeHints.on = true; }); // (the last lap was one without them)
    await sleep(900);
    const cost = await t.page.evaluate(() => { const g = game, h = g.edgeHints, ex = g.explore, me = g.players[g.localSide], p = me.walk.pos; const time = (n, fresh) => { let best = Infinity; for (let k = 0; k < 7; k++) { const a = performance.now(); for (let i = 0; i < n; i++) { if (fresh) h._near.at = -1e9; h._read(ex, me, p, performance.now()); } best = Math.min(best, (performance.now() - a) / n); } return Math.round(best * 1000); }; const upd = (() => { let best = Infinity; for (let k = 0; k < 7; k++) { const a = performance.now(); for (let i = 0; i < 200; i++) { h._readAt.due = Infinity; h.update(0); } best = Math.min(best, (performance.now() - a) / 200); } return +(best * 1000).toFixed(1); })(); return { read: time(50, false), readFresh: time(20, true), frame: upd, boxes: ex.colliders.length, rects: ex.rects.length }; });
    check(`[${name}] street: frames no slower with the hints (CPU ×4, sprinting along the edge)`, avg(laps.on, 'mean') <= avg(laps.off, 'mean') + 0.6 && avg(laps.on, 'p95') <= avg(laps.off, 'p95') + 2, `mean ${f(avg(laps.off, 'mean'))} → ${f(avg(laps.on, 'mean'))} ms, p50 ${f(avg(laps.off, 'p50'))} → ${f(avg(laps.on, 'p50'))}, p95 ${f(avg(laps.off, 'p95'))} → ${f(avg(laps.on, 'p95'))}, worst ${f(Math.max(...laps.off.map((l) => l.worst)))} → ${f(Math.max(...laps.on.map((l) => l.worst)))} (off → on)`);
    check(`[${name}] street: a reading of the floor is quick (${cost.boxes} boxes, ${cost.rects} rectangles)`, cost.read < 400 && cost.readFresh < 1200 && cost.frame < 60, `${cost.read} µs a reading, ${cost.readFresh} µs when the list round about is made afresh, ${cost.frame} µs a frame between readings (unthrottled)`);
    check(`[${name}] street: no page errors`, t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
    await t.ctx.close();
  }
}

// ---------------------------------------------------------------- desktop: the same hint, and nothing else changed
if (!only || only === 'desktop') {
  const t = await open('desktop', 1280, 800, 'office', { desktop: true });
  await t.place(2.45, 3.0, -Math.PI / 2);
  const s = await t.hints();
  const a = await t.agrees();
  const p = await t.page.evaluate(() => ({ touch: document.body.classList.contains('touch'), ratio: game.resolution.ratios[0], budget: game.arena.lightBudget?.budget, fitted: game._fitted }));
  check('[desktop] the hint shows with a mouse and keyboard too, at High', s.visible && s.pegs > 0 && s.gap === 0.35 && a.wrong === 0 && a.differ === 0, JSON.stringify({ ...s, ...a }));
  check('[desktop] and nothing else about the desktop picture has changed', !p.touch && p.ratio === 2 && p.budget.shadow === 5 && p.fitted === undefined, JSON.stringify(p));
  await t.shot('18-edge-hints-office');
  check('[desktop] no page errors', t.errors.length === 0, [...new Set(t.errors)].slice(0, 3).join(' | '));
  await t.ctx.close();
  const off = await open('desktop', 1280, 800, 'office', { desktop: true, query: '?hints=off' });
  await off.place(2.45, 3.0, -Math.PI / 2);
  const o = await off.hints();
  check('[desktop] ?hints=off: none', !o.on && !o.visible && o.pegs === 0, JSON.stringify(o));
  await off.ctx.close();
}
console.log(`\n${pass} passed, ${fail} failed`);
await browser.close();
