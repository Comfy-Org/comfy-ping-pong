// Two players on the street: one rides, the other should see them on the scooter, going where they go.
//   node tests/scooter-remote.mjs [--url=]
import { chromium, sleep, arg, KINDS, URL as url, OUT as SHOTS } from './scooter-lib.mjs';
const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
let pass = 0, fail = 0;
const C = (name, ok, note = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${note ? ' — ' + note : ''}`); ok ? pass++ : fail++; };
const r2 = (n) => Math.round(n * 100) / 100;
const mk = async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }); const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 300))); await page.goto(url); await page.waitForSelector('.lobby .card.menu'); await page.click('.start[data-id=street]'); return { page, errors }; };
try {
  const A = await mk(), B = await mk();
  await A.page.click('[data-a=host]');
  await A.page.waitForSelector('.lobby .code', { timeout: 120000 }); // (the game and the street are fetched first, then the room's made)
  const code = await A.page.textContent('.lobby .code');
  await B.page.fill('.join input[name=code]', code);
  await B.page.press('.join input[name=code]', 'Enter');
  const street = (p) => p.waitForFunction(() => window.game && !game.curtain && game.explore.active && document.querySelector('.lobby').hidden && game.explore.world === 'lobby' && !game.explore.cinematic && game.scooters.mesh, null, { timeout: 120000 });
  await Promise.all([street(A.page), street(B.page)]);
  C('both players are down on the street', true, `room ${code.length} letters long`);
  // B stands back and watches; A walks to the scooter and gets on.
  await B.page.evaluate(() => { const g = game, w = g.players[g.localSide].walk; w.pos.x = 10.9; w.pos.z = 10.7; w.yaw = -2; });
  await A.page.evaluate(() => { const g = game, w = g.players[g.localSide].walk, s = g.scooters.list[0]; w.pos.x = s.x + 0.7; w.pos.z = s.z + 0.5; });
  await sleep(600);
  const before = await B.page.evaluate(() => ({ theirs: !!game.scooters.theirs, s: { x: game.scooters.list[0].x, z: game.scooters.list[0].z } }));
  C('before anyone gets on, the other sees it parked', !before.theirs);
  await A.page.keyboard.press('KeyE');
  await A.page.waitForFunction(() => game.scooters.ride?.phase === 'ride', null, { timeout: 5000 });
  await B.page.waitForFunction(() => game.scooters.theirs, null, { timeout: 5000 });
  await sleep(700);
  const see = () => B.page.evaluate(() => {
    const g = game, sc = g.scooters, t = sc.theirs; if (!t) return null;
    const them = g.players[t.side], s = sc.list[t.i], w = them.walk;
    const bone = (re) => { let b = null; them.root.traverse((o) => { if (!b && o.isBone && re.test(o.name)) b = o; }); return b; };
    const p = (o) => { const v = o.getWorldPosition(new (g.scene.position.constructor)()); return [v.x, v.y, v.z]; };
    const lf = bone(/left.?foot$|foot.?l$|l.?foot$/i), rf = bone(/right.?foot$|foot.?r$|r.?foot$/i), lh = bone(/left.?hand$|hand.?l$|l.?hand$/i), rh = bone(/right.?hand$|hand.?r$|r.?hand$/i);
    return { i: t.i, side: t.side, k: t.k, s: { x: s.x, z: s.z, yaw: s.yaw, lean: s.lean, y: s.y }, w: { x: w.pos.x, z: w.pos.z, yaw: w.yaw }, feet: [lf && p(lf), rf && p(rf)], hands: [lh && p(lh), rh && p(rh)], bones: [lf?.name, rf?.name, lh?.name, rh?.name], rider: s.rider === them, visible: them.root.visible };
  });
  const s0 = await see();
  C('the other player sees them on the same scooter', s0 && s0.i === 0 && s0.rider && s0.visible, JSON.stringify(s0 && { i: s0.i, k: r2(s0.k), bones: s0.bones }));
  const local = (q, pt) => { const dx = pt[0] - q.x, dz = pt[2] - q.z, c = Math.cos(q.yaw), s = Math.sin(q.yaw); return [r2(dx * c - dz * s), r2(pt[1] - (q.y ?? 0)), r2(dx * s + dz * c)]; };
  if (s0?.feet[0] && s0.feet[1]) { const f = s0.feet.map((p) => local(s0.s, p)); C('their feet are on its deck', f.every((p) => Math.abs(p[0]) < 0.14 && p[2] > -0.72 && p[2] < 0.06 && p[1] < 0.45), JSON.stringify(f)); }
  if (s0?.hands[0] && s0.hands[1]) { const h = s0.hands.map((p) => local(s0.s, p)); C('and their hands are up at the bars', h.every((p) => p[1] > 0.95 && p[1] < 1.4 && Math.abs(p[2]) < 0.3 && Math.abs(p[0]) > 0.08 && Math.abs(p[0]) < 0.42), JSON.stringify(h)); }
  await B.page.evaluate(() => { const g = game, ex = g.explore, s = g.scooters.list[0], w = g.players[g.localSide].walk; ex.yaw = Math.atan2(w.pos.x - s.x, w.pos.z - s.z) + 0.5; ex.pitch = 0.16; ex._lastLook = performance.now() + 1e9; });
  await B.page.waitForFunction(() => !document.querySelector('.message')?.classList.contains('show') && !/You're/.test(document.body.innerText), null, { timeout: 8000 }).catch(() => {});
  await sleep(500);
  await B.page.screenshot({ path: `${SHOTS}/desktop-1280x800_30-scooter-other-player.png` });
  // A rides off down Spear St; B's copy of the scooter should go with A's character, and lean when they turn.
  await A.page.evaluate(() => { const g = game, ex = g.explore, q = g.scooters.list[0]; q.yaw = -Math.PI / 2; ex.yaw = Math.PI / 2; ex.pitch = 0.3; ex._lastLook = -1e9; });
  await A.page.keyboard.down('KeyW');
  const track = [];
  for (let i = 0; i < 24; i++) { await sleep(125); const [a, b] = await Promise.all([A.page.evaluate(() => { const g = game, s = g.scooters.list[0]; return { x: s.x, z: s.z, v: g.scooters.ride?.v ?? 0 }; }), see()]); if (i === 5) { await B.page.evaluate(() => { const g = game, ex = g.explore, s = g.scooters.list[0], w = g.players[g.localSide].walk; ex.yaw = Math.atan2(w.pos.x - s.x, w.pos.z - s.z) + 0.35; }); await sleep(60); await B.page.screenshot({ path: `${SHOTS}/desktop-1280x800_31-scooter-other-player-riding.png` }); } if (i === 10) await A.page.keyboard.down('KeyA'); if (i === 16) await A.page.keyboard.up('KeyA'); track.push({ a, b }); }
  const last = track.at(-1), moved = Math.hypot(last.b.s.x - s0.s.x, last.b.s.z - s0.s.z), apart = Math.max(...track.slice(4).map((t) => Math.hypot(t.a.x - t.b.s.x, t.a.z - t.b.s.z))), onIt = Math.max(...track.map((t) => Math.hypot(t.b.s.x - t.b.w.x, t.b.s.z - t.b.w.z)));
  C('it goes where they ride', moved > 8 && onIt < 0.01, `${r2(moved)} m in 3 s as the other sees it; never more than ${r2(onIt)} m from the rider; at most ${r2(apart)} m behind where the rider's own screen has it (20 messages a second, at up to ${r2(Math.max(...track.map((t) => t.a.v)))} m/s)`);
  const leans = track.map((t) => t.b.s.lean);
  C('and leans as they turn', Math.max(...leans.map(Math.abs)) > 0.05, `lean from ${r2(Math.min(...leans))} to ${r2(Math.max(...leans))}`);
  await A.page.keyboard.up('KeyW');
  await A.page.keyboard.press('KeyE');
  await A.page.waitForFunction(() => !game.scooters.ride, null, { timeout: 8000 });
  await B.page.waitForFunction(() => !game.scooters.theirs, null, { timeout: 5000 });
  await sleep(400);
  const end = await Promise.all([A.page, B.page].map((p) => p.evaluate(() => { const s = game.scooters.list[0]; return { x: s.x, z: s.z, lean: s.lean, rider: !!s.rider }; })));
  C('they get off: it is parked for the other player too, where they left it', !end[1].rider && Math.hypot(end[0].x - end[1].x, end[0].z - end[1].z) < 0.6 && Math.abs(end[1].lean + 0.1) < 0.02, `rider's screen ${r2(end[0].x)},${r2(end[0].z)}; other's ${r2(end[1].x)},${r2(end[1].z)}; lean ${r2(end[1].lean)}`);
  // B can't take a scooter that A is on.
  await A.page.evaluate(() => game.scooters.getOn(0));
  await B.page.waitForFunction(() => game.scooters.theirs, null, { timeout: 5000 });
  const taken = await B.page.evaluate(() => { const g = game, s = g.scooters.list[0], w = g.players[g.localSide].walk; w.pos.x = s.x + 0.6; w.pos.z = s.z + 0.3; return new Promise((r) => setTimeout(() => { g.scooters.getOn(0); r({ near: g.scooters.near, ride: !!g.scooters.ride, prompt: document.querySelector('.prompt')?.textContent ?? '' }); }, 500)); });
  C('a scooter someone is on is not offered to the other', !taken.ride && !/Ride scooter/.test(taken.prompt), JSON.stringify(taken));
  // A goes up in the elevator (leaves the street): B's copy lets them go.
  await A.page.evaluate(() => game.explore.exit());
  await sleep(1200);
  const gone = await B.page.evaluate(() => ({ theirs: !!game.scooters.theirs, rider: !!game.scooters.list[0].rider }));
  C('when the rider leaves, the scooter is left parked', !gone.theirs && !gone.rider, JSON.stringify(gone));
  C('no page errors on either side', !A.errors.length && !B.errors.length, [...A.errors, ...B.errors].join(' | '));
} catch (e) { C('ran to the end', false, String(e.stack ?? e).slice(0, 600)); }
await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
