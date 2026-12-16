// The other floors are built a little a frame (render/Backstage.js), and the first elevator ride doesn't stop for them.
//   node tests/elevator-test.mjs [--url=…] [--only=portrait|landscape|desktop] [--cpu=4] [--mode=stand|call|street]
import { chromium, arg, sleep, UA, URL, OUT as SHOTS, enter } from './env.mjs';
import { mkdirSync } from 'node:fs';
mkdirSync(SHOTS, { recursive: true });
const cpu = Number(arg('cpu', '4'));
const only = arg('only', '');
const mode = arg('mode', 'stand');
const LAYOUTS = { portrait: ['duo-open-portrait-626x890', 626, 890], landscape: ['duo-open-landscape-890x626', 890, 626], desktop: ['desktop-1280x800', 1280, 800] };
let passed = 0, failed = 0;
const check = (name, ok, detail = '') => { ok ? passed++ : failed++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`); };

for (const [kind, [label, W, H]] of Object.entries(LAYOUTS)) {
  if (only && only !== kind) continue;
  const phone = kind !== 'desktop';
  const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext(phone ? { viewport: { width: W, height: H }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, userAgent: UA } : { viewport: { width: W, height: H } });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  const errors = [];
  // (Not the game's: YouTube's own player, on the car's screen, throws this now and then.)
  page.on('pageerror', (e) => !/isExternalMethodAvailable/.test(String(e)) && errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => /backstage/i.test(m.text()) && errors.push(`console: ${m.text().slice(0, 200)}`));
  const T = `[${kind} ${mode}]`;
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  const tap = async (sel) => { if (!phone) return page.click(sel); const b = await page.locator(sel).first().boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
  const now = () => page.evaluate(() => performance.now());
  const frames = async (a, b) => { const f = (await page.evaluate(() => window.__f)).filter((x) => x[0] >= a && x[0] < b && clear(x)).map((x) => x[1]).sort((p, q) => p - q); return { n: f.length, p50: f[f.length >> 1] ?? 0, p95: f[Math.floor(f.length * 0.95)] ?? 0, worst: f.at(-1) ?? 0, over100: f.filter((x) => x > 100).length, over250: f.filter((x) => x > 250).length, lost: f.reduce((s, x) => s + Math.max(0, x - 50), 0) }; };
  const say = (s) => `p50 ${s.p50.toFixed(0)} p95 ${s.p95.toFixed(0)} worst ${s.worst.toFixed(0)} ms, >100 ms ${s.over100}, >250 ms ${s.over250}, ${s.n} frames`;
  const shots = []; // [from, to]: a screenshot stops the page itself (more so with the CPU held back)
  const shot = async (n) => { const a = await now(); await page.screenshot({ path: `${SHOTS}/${label}_${n}.png` }); shots.push([a - 60, (await now()) + 250]); };
  const clear = (x) => !shots.some(([a, b]) => x[0] >= a && x[0] <= b);
  const record = () => page.evaluate(() => { window.__f = []; let last = performance.now(); const tick = () => { const n = performance.now(); const e = game.explore, l = e?.elevator; window.__f.push([n, n - last, e?.world, +(l?.doorT ?? 0).toFixed(2), l?._shake ?? 0, game.backstage?._arrival?.phase ?? '', game.renderer.info.programs?.length ?? 0, game.renderer.info.memory.textures, game.renderer.info.memory.geometries]); last = n; requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  const built = () => page.evaluate(() => { const ex = game.explore; return !!(ex.lobby.seats && ex.rooftop.seats); });
  const ride = async (to, snap) => {
    const t0 = await now();
    await page.evaluate(() => void game.explore.elevator.call());
    await page.waitForFunction(() => !!game.explore.elevator._choices, null, { timeout: 120000 });
    await page.evaluate((to) => { const e = game.explore.elevator; e._choice = e._choices.indexOf(to); e._onF(); }, to);
    if (snap) { await page.waitForFunction((to) => game.explore.world === to && game.explore.elevator.doorT > 0.85, to, { timeout: 240000 }); await shot(snap); }
    await page.waitForFunction((to) => game.explore.world === to && !game.explore.cinematic, to, { timeout: 240000 });
    const t1 = await now();
    const slow = (await page.evaluate(() => window.__f)).filter((x) => x[0] >= t0 && x[0] < t1 && x[1] > 80 && clear(x));
    if (slow.length) console.log(`     frames over 80 ms riding to ${to}: ` + slow.map((x) => `${x[1].toFixed(0)} ms at +${((x[0] - t0) / 1000).toFixed(1)} s (${x[2]}, doors ${x[3]}, moving ${x[4]}, ${x[5] || '-'}, programs ${x[6]}, textures ${x[7]}, geometries ${x[8]})`).join('; '));
    return { t0, t1, s: await frames(t0, t1), took: (t1 - t0) / 1000 };
  };

  await page.goto(URL);
  await page.waitForSelector('.lobby .card.menu');
  if (mode === 'street') {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    const t0 = await now();
    await enter(page, { start: 'street', tap, timeout: 240000 });
    const t1 = await now();
    await record();
    // Off you go at once: looking about and walking, nothing's built behind your back.
    const R = phone ? await page.evaluate(() => window.touch.reach) : 0;
    const sx = W * 0.22, sy = H * 0.72;
    if (phone) { await touch('touchStart', [[sx, sy, 1]]); await touch('touchMove', [[sx, sy - R, 1]]); } else await page.keyboard.down('KeyW');
    for (let i = 0; i < 4; i++) { await sleep(1200); await page.evaluate(() => { const w = game.players[game.localSide].walk; w.yaw += 1.6; }); }
    if (phone) await touch('touchEnd', []); else await page.keyboard.up('KeyW');
    const t2 = await now();
    const st = await page.evaluate(() => ({ world: game.explore.world, to: game.backstage.last?.to, used: game.backstage.last?.used, off: game.backstage.off, held: game.backstage._arrival?.held.length ?? 0, hidden: (() => { let n = 0; game.explore.lobby.group.traverse((o) => o.layers.mask === 0 && n++); return n; })() }));
    check(`${T} a street start gets you to the street`, st.world === 'lobby', `world ${st.world}, the card was up ${((t1 - t0) / 1000).toFixed(1)} s at CPU ×${cpu}`);
    check(`${T} the street was sent to the graphics card under the card`, st.to === 'lobby' && st.used > 500 && !st.off, `${st.used} things`);
    check(`${T} nothing's left held back`, st.held === 0 && st.hidden === 0, `${st.hidden} hidden`);
    const s = await frames(t1 + 300, t2);
    check(`${T} only the street was loaded: the office isn't in`, await page.evaluate(() => !game.officeIn && !game.arena.props?.length));
    check(`${T} the first seconds on the street, walking and looking about, don't stop`, s.worst < 160, say(s));
    await shot('36-street-start');
    // Then stood still, here by the building: the roof goes up behind your back. (The office is only fetched, for the first ride up.)
    const t3 = await now();
    for (let t = Date.now(); Date.now() - t < 120000 && !(await page.evaluate(() => !!game.explore.rooftop.seats)); ) await sleep(500);
    const t4 = await now();
    const r = await frames(t3, t4);
    check(`${T} stood still on the street, the roof's built`, await page.evaluate(() => !!game.explore.rooftop.seats), `${((t4 - t3) / 1000).toFixed(1)} s; ${say(r)}`);
    check(`${T} no page errors`, errors.length === 0, errors.join(' | '));
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await browser.close();
    continue;
  }
  await enter(page, { start: 'office', tap });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await record();
  const R = phone ? await page.evaluate(() => window.touch.reach) : 0;
  const sx = W * 0.22, sy = H * 0.72;
  const walk = async (ms) => { if (phone) { await touch('touchStart', [[sx, sy, 1]]); await touch('touchMove', [[sx, sy - R, 1]]); await sleep(ms); await touch('touchEnd', []); } else { await page.keyboard.down('KeyW'); await sleep(ms); await page.keyboard.up('KeyW'); } };

  if (mode === 'stand') {
    // Walking about: nothing's built behind your back.
    await sleep(2500); // (it's begun by now, and is waiting for a turn)
    const going = walk(4600);
    await sleep(700);
    const before = await page.evaluate(() => ({ steps: game.backstage.stats.steps, turns: game.backstage.stats.turns, waiting: !(game.explore.lobby.seats && game.explore.rooftop.seats) }));
    const w0 = await now();
    for (let i = 0; i < 3; i++) { await sleep(1100); await page.evaluate(() => { const w = game.players[game.localSide].walk; w.yaw += 2.2; }); }
    const w1 = await now();
    const after = await page.evaluate(() => ({ steps: game.backstage.stats.steps, turns: game.backstage.stats.turns, built: !!(game.explore.lobby.seats && game.explore.rooftop.seats) }));
    await going;
    const ws = await frames(w0, w1);
    check(`${T} nothing's built while you walk`, before.waiting && after.turns === before.turns && !after.built, `${after.turns - before.turns} turns, ${after.steps - before.steps} pieces in ${((w1 - w0) / 1000).toFixed(1)} s`);
    check(`${T} walking in the office doesn't stop for it`, ws.worst < 150, say(ws));
    // Standing still (by the elevator: the first look at its hall isn't the ride's business): the roof and the street go up.
    await page.evaluate(() => { const g = game, ex = g.explore, s = ex.elevator.spot('office'), w = g.players[g.localSide].walk; w.pos.x = s.x; w.pos.z = s.z; });
    const s0 = await now();
    for (let t = Date.now(); Date.now() - t < 240000 && !(await built()); ) await sleep(500);
    const s1 = await now();
    const ss = await frames(s0, s1);
    check(`${T} standing still, the roof and the street are built`, await built(), `${((s1 - s0) / 1000).toFixed(1)} s at CPU ×${cpu}; ${say(ss)}`);
    console.log(`     longest pieces (ms): ${(await page.evaluate(() => game.backstage.stats.long.slice().sort((a, b) => b - a).slice(0, 12))).join(' ')}`);
    await sleep(600);
  }

  if (mode !== 'stand') { await page.evaluate(() => { const g = game, ex = g.explore, s = ex.elevator.spot('office'), w = g.players[g.localSide].walk; w.pos.x = s.x; w.pos.z = s.z; }); await sleep(1500); }
  // The first ride to the street.
  const a = await ride('lobby', '32-elevator-doors-open-street');
  const la = await page.evaluate(() => { const l = game.backstage.last; return l && { to: l.to, used: l.used, took: Math.round(l.took), held: Math.round(l.pictureHeld), shaders: Math.round(l.shaders), glass: l.glass ?? 0, programs: game.renderer.info.programs.length }; });
  check(`${T} first ride to the street: arrived`, la?.to === 'lobby' && la.used > 500, `ride ${a.took.toFixed(1)} s; ${JSON.stringify(la)}`);
  if (mode === 'stand') check(`${T} first ride to the street never stops for more than a frame or two`, a.s.worst < 120 && a.s.over100 === 0, say(a.s));
  else check(`${T} called at once, the street's built in the car in pieces`, a.s.worst < 900 && a.s.over250 < 20, `${say(a.s)}; ${(a.s.lost / 1000).toFixed(2)} s lost over 50 ms a frame`);
  const st = await page.evaluate(() => { let n = 0, all = 0; game.explore.lobby.group.traverse((o) => { if (o.isMesh) { all++; if (o.layers.mask === 0) n++; } }); return { n, all, off: game.backstage.off, arrival: !!game.backstage._arrival }; });
  check(`${T} everything on the street is let through`, st.n === 0 && !st.arrival && !st.off, `${st.all} meshes, ${st.n} held`);
  const o0 = await now();
  await walk(2500); await page.evaluate(() => { const w = game.players[game.localSide].walk; w.yaw += 1.6; }); await walk(2500);
  const os = await frames(o0, await now());
  check(`${T} the first steps on the street don't stop`, os.worst < 200, say(os));
  await shot('33-street-after-first-ride');

  // The first ride to the roof, and home.
  const b = await ride('roof', '34-elevator-doors-open-roof');
  const lb = await page.evaluate(() => game.backstage.last?.to);
  check(`${T} first ride to the roof`, lb === 'roof' && (mode !== 'stand' || (b.s.worst < 120 && b.s.over100 === 0)), `ride ${b.took.toFixed(1)} s; ${say(b.s)}`);
  await sleep(800);
  await shot('35-roof-after-first-ride');
  const c = await ride('office');
  check(`${T} ride home to the office`, c.s.worst < 120, `ride ${c.took.toFixed(1)} s; ${say(c.s)}`);
  const d = await ride('lobby');
  const ld = await page.evaluate(() => ({ to: game.backstage.last?.to, arrival: !!game.backstage._arrival }));
  check(`${T} a second ride to the street has nothing to get ready`, ld.to === 'roof' && !ld.arrival && d.s.worst < 120, `ride ${d.took.toFixed(1)} s; ${say(d.s)}`);
  check(`${T} no page errors`, errors.length === 0, errors.join(' | '));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
