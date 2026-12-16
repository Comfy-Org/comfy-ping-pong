// The scooters, end to end, with the real controls: node tests/scooter-test.mjs [--url=] [--only=portrait|landscape|desktop] [--quick]
import { chromium, sleep, arg, open, NAV, RECORD, KINDS, makePad, drive, URL, OUT } from './scooter-lib.mjs';
const only = arg('only');
const results = [];
const check = (ctx, label, ok, detail = '') => { results.push({ ctx, label, ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'} [${ctx}] ${label}${detail ? ` — ${detail}` : ''}`); };
const note = (ctx, text) => console.log(`     [${ctx}] ${text}`);
// The game's own numbers (world/Scooter.js), to hold it to.
const CRUISE = 7.2, BOOST = 12, ACCEL = 3.6, COAST = 3.2, BRAKE = 8, SPRINT = 5.2, TURN_SLOW = 2.7, DECK = { y: 0.156, z0: -0.63, z1: -0.04 }, GRIP = [0.186, 1.171, -0.015];
const KEY = { 'Ride scooter': 'KeyE', 'Get off': 'KeyE', 'Get off to go inside': 'KeyE', Bell: 'KeyB' };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const r2 = (v) => Math.round(v * 100) / 100;

const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });

for (const kind of Object.keys(KINDS)) {
  if (only && kind !== only) continue;
  const S = await open(browser, kind, URL);
  const { page, K, phone } = S;
  const name = K.name;
  const pad = makePad(S);
  const C = (label, ok, detail) => check(name, label, ok, detail);
  const shot = async (step) => { await page.evaluate(() => (window.__rec.paused = true)); await page.screenshot({ path: `${OUT}/${name}-${K.w}x${K.h}_${step}.png` }); await sleep(120); await page.evaluate(() => (window.__rec.paused = false)); };
  const st = () => page.evaluate(() => {
    const g = game, ex = g.explore, sc = g.scooters, w = g.players[g.localSide].walk, r = sc.ride, s = r && sc.list[r.i], el = g.hud.$('.prompt');
    return { near: sc.near, phase: r?.phase ?? null, k: r?.k, v: r?.v ?? 0, i: r?.i ?? -1, s: s && { x: s.x, z: s.z, yaw: s.yaw, lean: s.lean, y: s.y }, x: w.pos.x, z: w.pos.z, yaw: w.yaw, speed: w.speed,
      prompt: el._html ?? '', shown: el.classList.contains('show'), cine: !!ex.cinematic, rideCine: !!ex.cinematic?.ride, mode: window.touch?.on ? window.touch.mode : null, door: !!r && (r.door || r.doorT > 0),
      pills: [...document.querySelectorAll('.tc-actions .tc-chip')].filter((p) => p.offsetParent).map((p) => p.textContent.trim()), run: document.querySelector('.tc-run')?.textContent.trim(), runLit: document.querySelector('.tc-run')?.getAttribute('aria-pressed') === 'true',
      zone: ex.lobby.zoneAt(w.pos.x, w.pos.z)?.id, list: sc.list.map((q) => [q.x, q.z, q.yaw, q.lean]), hints: g.edgeHints.mesh?.visible ? g.edgeHints.count : 0, humming: !!sc._humming, hum: sc._humming ? sc._humming.gain.gain.value : 0 };
  });
  const until = async (fn, ms = 4000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await st(); if (fn(s)) return s; await sleep(40); } return null; };
  /** Presses what the prompt offers: its pill on a phone, its key on a desktop. */
  const act = async (label) => {
    if (!phone) return page.keyboard.press(KEY[label]);
    await pad.release();
    const b = await page.locator('.tc-actions .tc-chip', { hasText: label }).first().boundingBox();
    if (!b) throw new Error(`no pill "${label}"`);
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  };
  /** Where the pills are, against the stick, the run button and the screen's edges. */
  const layout = () => page.evaluate(() => {
    const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, shown: getComputedStyle(e).display !== 'none' && r.width > 0 }; };
    const hit = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
    const pills = [...document.querySelectorAll('.tc-actions .tc-chip')].filter((p) => p.offsetParent).map(box), run = box(document.querySelector('.tc-run')), stick = box(document.querySelector('.tc-stick'));
    return { n: pills.length, onScreen: pills.every((p) => p.l >= 0 && p.t >= 0 && p.r <= innerWidth && p.b <= innerHeight), overRun: pills.some((p) => run.shown && hit(p, run)), overStick: pills.some((p) => stick.shown && hit(p, stick)), each: pills.some((p, i) => pills.some((q, j) => i < j && hit(p, q))), run: run.shown, stick: stick.shown, small: Math.min(...pills.map((p) => Math.min(p.r - p.l, p.b - p.t))) };
  });
  /** Along a route to (x, z) with the real controls. */
  const goTo = async (x, z, { stop = 2.5, boost = true, each, timeout } = {}) => {
    const plan = await page.evaluate(([x, z, stop]) => { const g = game, w = g.players[g.localSide].walk; const path = __nav.route([w.pos.x, w.pos.z], [x, z]); if (!path) return null; path.push([x, z]); __nav.follow(path); __nav.stop = stop; return Math.round(__nav.len); }, [x, z, stop]);
    if (plan === null) return { ok: false, why: 'no route' };
    return drive(S, pad, { boost, each, timeout });
  };
  const behind = () => page.evaluate(() => { const g = game, ex = g.explore, sc = g.scooters, s = sc.ride ? sc.list[sc.ride.i] : null, w = g.players[g.localSide].walk; ex.yaw = (s ? s.yaw : w.yaw) + Math.PI; ex.pitch = 0.3; ex._lastLook = -1e9; });
  const recStart = () => page.evaluate(() => __rec.start());
  const recStop = () => page.evaluate(() => __rec.stop());

  try {
    await sleep(3500);
    await page.evaluate(`window.__nav = (${NAV})(); window.__rec = (${RECORD})();`);

    // ------------------------------------------------------------ parked, and what they cost
    const parked = await page.evaluate(() => {
      const g = game, ex = g.explore, sc = g.scooters, col = sc.mesh.geometry.attributes.color;
      let green = 0, white = 0; for (let i = 0; i < col.count; i++) { const r = col.getX(i), gg = col.getY(i), b = col.getZ(i); if (gg > r + 0.15 && gg > b + 0.15) green++; else if (r > 0.75 && gg > 0.75 && b > 0.7) white++; }
      let lights = 0; g.scene.traverse((o) => o.isLight && lights++);
      const info = (o) => ({ instanced: !!o.isInstancedMesh, count: o.count, cast: o.castShadow, receive: o.receiveShadow, kids: o.children.length, map: !!(o.material.map || o.material.emissiveMap || o.material.normalMap), inStreet: o.parent === ex.lobby.group, tris: (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 });
      const p = { x: 0, z: 0 }, me = g.players[g.localSide];
      return { mesh: info(sc.mesh), patch: info(sc.patch), green, white, lights, quality: sc._fitted,
        list: sc.list.map((s) => { p.x = s.x; p.z = s.z; ex.collide(p); return { x: s.x, z: s.z, yaw: s.yaw, y: s.y, lean: s.lean, stand: __nav.stand(s.x, s.z), moved: Math.hypot(p.x - s.x, p.z - s.z), room: __nav.room(s.x, s.z), zone: ex.lobby.zoneAt(s.x, s.z)?.id, ground: me.groundAt(s.x, s.z) }; }) };
    });
    C('all the scooters are one instanced mesh, in the street', parked.mesh.instanced && parked.mesh.inStreet && parked.mesh.count === parked.list.length && parked.patch.instanced && parked.patch.count === parked.list.length, `${parked.mesh.count} scooters, ${parked.mesh.tris} triangles each (${parked.quality}), patch ${parked.patch.tris}`);
    C('they cast and take no shadows, carry no lights and no textures (no logo, no lettering)', !parked.mesh.cast && !parked.mesh.receive && !parked.patch.cast && !parked.patch.receive && !parked.mesh.kids && !parked.patch.kids && !parked.mesh.map && !parked.patch.map, `${parked.lights} lights in the scene, none of them theirs`);
    C('green and white', parked.green > 50 && parked.white > 50, `${parked.green} green corners, ${parked.white} white`);
    C('three or more, every one on open ground you can stand on, outdoors, at ground height', parked.list.length >= 3 && parked.list.every((s) => s.stand && s.moved < 1e-6 && !s.room && Math.abs(s.y - s.ground) < 0.03), parked.list.map((s) => `${s.zone}@${Math.round(s.x)},${Math.round(s.z)}`).join(' '));
    const byDoor = parked.list.filter((s) => Math.hypot(s.x - 5.6, s.z - 8.8) < 8);
    C('one by the office building\'s street doors', byDoor.length >= 1, byDoor.map((s) => `${r2(Math.hypot(s.x - 5.6, s.z - 8.8))} m from the doors`).join(', '));
    const along = parked.list.filter((s) => s.x < -100 && !['street', 'howard', 'steuart', 'mission'].includes(s.zone));
    C('two or more along the Embarcadero toward the piers', along.length >= 2, along.map((s) => s.zone).join(', '));
    C('parked ones lean on their stands', parked.list.every((s) => Math.abs(s.lean + 0.1) < 1e-6));
    // How many times each is drawn in a frame, counted at the mesh itself (three.js calls onAfterRender once a draw), over a few frames.
    const drawn = () => page.evaluate(async () => { const g = game, sc = g.scooters, n = { mesh: 0, patch: 0 }, next = () => new Promise((r) => requestAnimationFrame(r)); const was = [sc.mesh.onAfterRender, sc.patch.onAfterRender]; sc.mesh.onAfterRender = () => n.mesh++; sc.patch.onAfterRender = () => n.patch++; await next(); n.mesh = n.patch = 0; const total = g.renderer.info.render.calls; for (let i = 0; i < 6; i++) await next(); [sc.mesh.onAfterRender, sc.patch.onAfterRender] = was; let glass = 0; g.scene.traverse((o) => { if (o.isMesh && [].concat(o.material).some((m) => m?.transmission > 0)) glass++; }); return { mesh: n.mesh / 6, patch: n.patch / 6, both: (n.mesh + n.patch) / 6, glass, total }; });
    // (three.js draws everything solid a second time for see-through glass, where the picture setting has any in view: that's the scene's, not theirs.)
    const twice = (d) => d.patch === 1 && (d.mesh === 1 || (d.mesh === 2 && d.glass > 0)) && d.both === d.mesh + d.patch;
    const calls = await drawn();
    C('two draw calls for all of them', twice(calls), `of ${calls.total} in the frame: the scooters ${calls.mesh}, the patches ${calls.patch}${calls.mesh === 2 ? ` (see-through glass in view: the renderer draws every solid thing once more for it)` : ''}`);

    // ------------------------------------------------------------ the pill
    let s = await st();
    C('no offer from where you start', !s.prompt.includes('Ride scooter') && s.near === -1, `prompt "${s.prompt}"`);
    const side = await page.evaluate(() => { const q = game.scooters.list[0], f = [Math.sin(q.yaw), Math.cos(q.yaw)], l = [Math.cos(q.yaw), -Math.sin(q.yaw)], deck = [q.x - f[0] * 0.385, q.z - f[1] * 0.385]; for (const k of [0.95, -0.95]) { const p = [deck[0] + l[0] * k, deck[1] + l[1] * k]; if (__nav.stand(p[0], p[1])) return p; } return null; });
    let r = await goTo(side[0], side[1], { stop: 0.3, boost: false, timeout: 20000 });
    s = await until((q) => q.near === 0, 2000);
    C('walk up to one: "Ride scooter" is offered, with E', !!s && s.prompt.includes('<kbd>E</kbd> Ride scooter') && s.shown, s ? `prompt "${s.prompt}"` : `walked: ${JSON.stringify({ ok: r.ok, left: r.left })}`);
    if (phone) {
      const l = await layout();
      C('a "Ride scooter" pill, on screen, clear of the stick and the run button', s.pills.includes('Ride scooter') && l.onScreen && !l.overRun && !l.overStick && l.small >= 40, `pills ${JSON.stringify(s.pills)}, smallest side ${Math.round(l.small)} px`);
    } else {
      const p = await page.evaluate(() => { const e = game.hud.$('.prompt'), b = e.getBoundingClientRect(); return { on: b.width > 0 && b.top >= 0 && b.bottom <= innerHeight, op: +getComputedStyle(e).opacity, kbd: [...e.querySelectorAll('kbd')].map((k) => k.textContent) }; });
      C('the prompt shows the E key on a desktop', p.on && p.kbd.includes('E'), JSON.stringify(p));
    }
    const writes = await page.evaluate(() => new Promise((done) => { let n = 0; const o = new MutationObserver((m) => (n += m.length)); o.observe(game.hud.$('.prompt'), { childList: true, subtree: true, characterData: true, attributes: true }); setTimeout(() => { o.disconnect(); done(n); }, 1000); }));
    C('standing by it doesn\'t rewrite the prompt every frame', writes === 0, `${writes} changes in a second`);
    await sleep(300);
    await shot('20-scooter-pill');

    // ------------------------------------------------------------ getting on
    await act('Ride scooter');
    s = await until((q) => q.phase === 'ride', 2500);
    C(`${phone ? 'tap the pill' : 'press E'}: you're on it`, !!s && s.rideCine && s.i === 0, s ? `phase ${s.phase}` : 'never got on');
    await sleep(350);
    const pose = await page.evaluate(() => {
      const g = game, sc = g.scooters, me = g.players[g.localSide], q = sc.list[sc.ride.i], V = me.walk.pos.constructor, v = new V();
      const local = (o) => { o.getWorldPosition(v); const dx = v.x - q.x, dz = v.z - q.z, sin = Math.sin(q.yaw), cos = Math.cos(q.yaw); return [dx * cos - dz * sin, v.y - q.y, dx * sin + dz * cos]; };
      const f = new V(0, 0, 1).applyQuaternion(me.root.quaternion);
      return { l: local(me.feet.l), r: local(me.feet.r), lh: local(me.bones.leftHand), rh: local(me.bones.rightHand), hips: local(me.legs.hips), head: local(me.head), facing: Math.atan2(f.x, f.z) - q.yaw, scale: me.def.height / 1.78 };
    });
    const onDeck = (f) => Math.abs(f[0]) <= 0.1 && f[2] >= DECK.z0 && f[2] <= DECK.z1 && f[1] >= DECK.y + 0.03 && f[1] <= DECK.y + 0.17;
    C('both feet on the deck, one ahead of the other', onDeck(pose.l) && onDeck(pose.r) && pose.l[2] > pose.r[2] + 0.1, `left ${pose.l.map(r2)}, right ${pose.r.map(r2)} (deck y ${DECK.y}, z ${DECK.z0}…${DECK.z1})`);
    const toGrip = (h, side) => Math.hypot(h[0] - side * GRIP[0], h[1] - GRIP[1], h[2] - GRIP[2]);
    C('a hand at each grip', toGrip(pose.lh, 1) < 0.15 && toGrip(pose.rh, -1) < 0.15 && pose.lh[0] > 0.08 && pose.rh[0] < -0.08, `wrists ${r2(toGrip(pose.lh, 1))} m and ${r2(toGrip(pose.rh, -1))} m from the grips' middles`);
    C('standing over the deck, upright, facing the way it does', Math.abs(pose.hips[0]) < 0.08 && pose.hips[2] > -0.62 && pose.hips[2] < -0.15 && pose.head[1] > 1.45 * pose.scale && Math.abs(wrap(pose.facing)) < 0.05, `hips ${pose.hips.map(r2)}, head ${r2(pose.head[1])} m up`);
    s = await st();
    C('the prompt is now "Get off" (E) and "Bell" (B)', s.prompt === '<kbd>E</kbd> Get off · <kbd>B</kbd> Bell', `"${s.prompt}"`);
    if (phone) {
      const l = await layout();
      C('riding: the stick stays, RUN reads BOOST, and the pills are clear of both', s.mode === 'ride' && l.stick && l.run && s.run === 'BOOST' && s.pills.includes('Get off') && s.pills.includes('Bell') && l.onScreen && !l.overRun && !l.overStick && !l.each && l.small >= 36, `mode ${s.mode}, run "${s.run}", pills ${JSON.stringify(s.pills)}, smallest side ${r2(l.small)} px; ${JSON.stringify({ on: l.onScreen, overRun: l.overRun, overStick: l.overStick, each: l.each })}`);
    }
    await page.evaluate(() => { const g = game, ex = g.explore, q = g.scooters.list[0]; ex.yaw = q.yaw + 2.25; ex.pitch = 0.16; ex.dist = 2.7; ex._lastLook = performance.now() + 4000; });
    await sleep(900);
    await shot('21-scooter-on');
    await page.evaluate(() => { game.explore.dist = 3.4; });

    // ------------------------------------------------------------ the doors: scooters stay outside
    r = await goTo(6.5, 12.7, { stop: 0.5, boost: false, timeout: 30000 });
    await pad.release();
    await until((q) => q.v === 0, 4000);
    // (Squared up to the right-hand pair of doors by hand; the riding at them isn't.)
    await page.evaluate(() => { const g = game, q = g.scooters.list[0]; q.x = 6.6; q.z = 12.5; q.yaw = Math.PI; g.explore.yaw = 0; g.explore.pitch = 0.3; g.explore._lastLook = -1e9; });
    await sleep(300);
    await recStart();
    let minZ = 1e9, sawDoor = false;
    await pad.world(Math.PI, 1, 3200, async () => { const q = await st(); minZ = Math.min(minZ, q.z); sawDoor ||= q.prompt.includes('Get off to go inside'); });
    let rec = await recStop();
    s = await st();
    C('ridden at the lobby doors, it stops outside them', rec.rooms === 0 && rec.bad === 0 && s.zone !== 'lobby' && minZ < 10.4 && minZ > 8.6, `got to z ${r2(minZ)} at x ${r2(s.x)} (the doors are at 8.8), ${rec.rooms} frames indoors, ${rec.bad} off the floor${rec.bad ? ` (${JSON.stringify(rec.badAt)})` : ''}; zone ${s.zone}`);
    C('and the pill says "Get off to go inside"', sawDoor && s.prompt.startsWith('<kbd>E</kbd> Get off to go inside'), `"${s.prompt}"`);
    if (phone) { const l = await layout(); C('that longer pill still fits', s.pills.includes('Get off to go inside') && l.onScreen && !l.overRun && !l.overStick && !l.each, JSON.stringify(s.pills)); }
    await pad.release();
    await sleep(250);
    await shot('23-scooter-door-pill');
    await act('Get off to go inside');
    s = await until((q) => q.phase === null && !q.cine, 4000);
    const left0 = s?.list[0];
    C('get off there: you\'re on foot beside it', !!s && Math.hypot(s.x - left0[0], s.z - left0[1]) > 0.3 && (!phone || s.mode === 'walk'), s ? `${r2(Math.hypot(s.x - left0[0], s.z - left0[1]))} m from its bars` : 'still on it');
    await pad.world(Math.PI, 1, 2400);
    await pad.release();
    s = await st();
    C('on foot you walk in through the doors; the scooter stays where you left it', s.zone === 'lobby' && s.z < 8.6 && Math.hypot(s.list[0][0] - left0[0], s.list[0][1] - left0[1]) < 1e-9 && !s.prompt.includes('scooter'), `you're in "${s.zone}" at z ${r2(s.z)}; prompt "${s.prompt}"`);
    const lift = await page.evaluate(() => { const e = game.explore.spots.find((q) => q.id === 'elevator'); return e && { room: __nav.room(e.x, e.z), indoors: game.scooters._indoors(e.x, e.z), far: Math.min(...game.scooters.list.map((q) => Math.hypot(q.x - e.x, q.z - e.z))) }; });
    C('the elevator is indoors, where no scooter goes', !!lift && lift.room && lift.indoors && lift.far > 3, JSON.stringify(lift));
    await pad.world(0, 1, 3400);
    await pad.release();
    if ((await st()).zone === 'lobby') { note(name, 'walked into something on the way out: put back outside by hand'); await page.evaluate(([x, z]) => { const w = game.players[game.localSide].walk; w.pos.x = x + 0.4; w.pos.z = z + 1.6; }, left0); await sleep(300); }
    r = await goTo(left0[0] + 0.2, left0[1] + 1.0, { stop: 0.3, boost: false, timeout: 20000 });
    s = await until((q) => q.near === 0, 2500);
    C('back outside, it\'s offered again', !!s && s.prompt.includes('Ride scooter'), s ? '' : JSON.stringify(await st()).slice(0, 200));
    await act('Ride scooter');
    await until((q) => q.phase === 'ride', 2500);

    // ------------------------------------------------------------ a wall: it gives its speed up softly
    const wall = await page.evaluate(() => { const edge = (x) => { let z = 14.3; while (z > 6 && __nav.floor(x, z - 0.02)) z -= 0.02; return z; }; for (let x = 9; x <= 30; x += 0.5) { if (!__nav.clearAt(x, 14.2)) continue; const zEnd = edge(x); if (zEnd < 8.9 || zEnd > 10.6 || Math.abs(edge(x - 0.6) - zEnd) > 0.05 || Math.abs(edge(x + 0.6) - zEnd) > 0.05 || __nav.floor(x, zEnd - 1.4)) continue; let free = true; for (let z = zEnd; z <= 14.3 && free; z += 0.1) for (const dx of [-0.5, 0, 0.5]) if (__nav.solid(x + dx, z, 0.4)) free = false; if (free) return { x, zEnd }; } return null; });
    if (!wall) C('found a bit of the building\'s wall to ride at', false);
    else {
      r = await goTo(wall.x, 14.3, { stop: 0.5, boost: false, timeout: 30000 });
      await pad.release();
      await until((q) => q.v === 0, 4000);
      await page.evaluate(() => { const g = game, q = g.scooters.list[0]; q.yaw = Math.PI; g.explore.yaw = 0; g.explore.pitch = 0.3; g.explore._lastLook = -1e9; });
      await sleep(400);
      await recStart();
      await pad.push(1, 0);
      await sleep(3500);
      const pressed = await st();
      await shot('24-scooter-edge');
      await pad.release();
      rec = await recStop();
      const v = rec.v, hit = v.findIndex((e, i) => i > 5 && e[1] < v[i - 1][1] - 1e-3);
      note(name, `speed from the bump on, every 5th step: ${v.slice(Math.max(0, hit - 1)).filter((e, i) => i % 5 === 0).slice(0, 14).map((e) => r2(e[1])).join(' ')}`);
      const at = hit > 0 ? v[hit - 1] : null, after = (dt) => v.find((e) => at && e[0] >= at[0] + dt)?.[1];
      const firstDrop = at ? (at[1] - v[hit][1]) / at[1] : 1;
      C('ridden at the building, it never goes through', rec.bad === 0 && rec.rooms === 0 && pressed.z >= wall.zEnd - 1e-6 && pressed.z < wall.zEnd + 0.1, `stopped at z ${r2(pressed.z)}; the floor ends at the wall at ${r2(wall.zEnd)}`);
      C('bumping it slows you softly, not dead', !!at && at[1] > 3 && firstDrop < 0.3 && after(0.15) > 0.4 && after(0.9) < 1.2, at ? `${r2(at[1])} m/s at the wall → ${r2(v[hit][1])} a frame later, ${r2(after(0.15))} after 0.15 s, ${r2(after(0.9))} after 0.9 s` : 'no bump seen');
      C('the edge hints show while you ride at it', rec.hints > 10 && pressed.hints > 0, `${pressed.hints} pegs up at the wall; shown on ${rec.hints} of ${rec.n} frames`);
    }

    // ------------------------------------------------------------ the long ride: the doors to the Ferry Building
    if (phone) await S.throttle(4);
    const marks = [[20, '22-scooter-riding-spear', () => true], [150, '25-scooter-howard', (c, z) => z === 'howard'], [290, '26-scooter-embarcadero', (c, z) => z !== 'howard'], [1e9, '27-scooter-ferry-building', (c) => c.left < 70]];
    let mark = 0;
    await page.evaluate(() => { game.explore.dist = 3.4; });
    await recStart();
    const t0 = Date.now();
    r = await goTo(-438.5, -186, { stop: 3, timeout: 200000, each: async (c, n) => { if (n % (phone ? 3 : 10)) return; const m = marks[mark]; if (!m) return; const z = await page.evaluate(() => game.explore.lobby.zoneAt(game.scooters.list[0].x, game.scooters.list[0].z)?.id); if ((c.s > m[0] || m[0] > 1e8) && m[2](c, z) && c.v > 3 && c.bend < (m[0] > 1e8 ? 1.2 : 0.3)) { await shot(m[1]); mark++; } } });
    rec = await recStop();
    const rideS = (Date.now() - t0) / 1000;
    C('rode from the office doors to the Ferry Building, by Howard St and the Embarcadero', r.ok && rec.dist > 600, `${Math.round(rec.dist)} m in ${Math.round(rideS)} s, top speed ${rec.top} m/s; through ${rec.zones.join(', ')}${r.ok ? '' : `; ended ${Math.round(r.left ?? -1)} m short at ${Math.round(r.x ?? 0)},${Math.round(r.z ?? 0)}`}`);
    C('never off the ground you can walk on, never indoors, the whole way', rec.bad === 0 && rec.rooms === 0, `${rec.n} frames checked; ${rec.bad} off it${rec.bad ? ` (first at ${rec.badAt[0]})` : ''}, ${rec.rooms} indoors (${rec.edge} frames within a hand of an edge, where Explore slips walkers round a wall's end)`);
    C('faster than running', rec.top > SPRINT + 1.5, `${rec.top} m/s against a sprint's ${SPRINT}`);
    note(name, `ride frames${phone ? ' (CPU ×4)' : ''}: mean ${rec.mean} ms, median ${rec.p50}, p95 ${rec.p95}, p99 ${rec.p99}, longest ${rec.max}; ${rec.over50} of ${rec.n} over 50 ms; most draw calls ${rec.calls}`);
    C('all four ride screenshots taken', mark === marks.length, `${mark} of ${marks.length}`);
    if (mark < marks.length) { await shot(marks.at(-1)[1]); note(name, 'the last one taken at the end of the ride instead'); }
    await pad.end();
    await until((q) => q.v === 0, 6000);
    await S.throttle(1);

    // ------------------------------------------------------------ how it goes: speed
    s = await st();
    const line = await page.evaluate(([x, z]) => __nav.straight(x, z, 60), [s.x, s.z]);
    note(name, `longest clear straight nearby: ${Math.round(line.len)} m from ${Math.round(line.x)},${Math.round(line.z)}`);
    r = await goTo(line.x, line.z, { stop: 1.2, boost: false, timeout: 60000 });
    await pad.end();
    await until((q) => q.v === 0, 6000);
    const aim = async (yaw) => { await page.evaluate((yaw) => { const g = game, sc = g.scooters, q = sc.list[sc.ride.i]; q.yaw = yaw; g.explore.yaw = yaw + Math.PI; g.explore.pitch = 0.3; g.explore._lastLook = -1e9; }, yaw); await sleep(350); };
    await aim(line.yaw);
    if (phone) await S.throttle(4);
    // Run A: from rest to cruising, then let go.
    await recStart();
    await pad.push(1, 0);
    await sleep(3600);
    const humAt = await st();
    const tLet = await page.evaluate(() => performance.now() / 1000);
    await pad.release();
    await until((q) => q.v === 0, 5000);
    rec = await recStop();
    const acc = (v) => v.slice(1).map((e, i) => [e[0], (e[1] - v[i][1]) / Math.max(1e-4, e[5] - v[i][5]), e[1]]);
    let v = rec.v, a = acc(v);
    const up = a.filter((e) => e[0] < tLet - 0.02), down = a.filter((e) => e[0] > tLet + 0.2 && e[2] > 0.3);
    // (In the game's own time, so it reads the same at any frame rate.) The first step's push, and how long it takes to come up to nearly all of it.
    const going = a.filter((e) => e[2] > 0 && e[0] < tLet - 0.02), first = going[0]?.[1] ?? 9, full = going.findIndex((e) => e[1] >= ACCEL * 0.9);
    const T0 = v.find((e) => e[1] > 0)?.[5] ?? 0, tFull = full >= 0 ? v[v.findIndex((e) => e[0] === going[full][0])][5] - T0 : 9;
    const top = Math.max(...v.filter((e) => e[0] < tLet).map((e) => e[1]));
    C('full stick: it builds to a cruise faster than a sprint', top > CRUISE * 0.97 && top <= CRUISE + 0.02 && top > SPRINT, `${r2(top)} m/s after 3.6 s`);
    C('it accelerates smoothly: eased in, never harder than it should', Math.max(...up.map((e) => e[1])) <= ACCEL * 1.1 && first < ACCEL * 0.5 && tFull > 0.18 && tFull < 0.8 && up.every((e) => e[1] > -0.05), `hardest ${r2(Math.max(...up.map((e) => e[1])))} m/s² (limit ${ACCEL}); it starts at ${r2(first)} m/s² and takes ${r2(tFull)} s to come up to nine tenths of that`);
    C('let go and it coasts down gently to a stop', v.at(-1)[1] === 0 && Math.min(...down.map((e) => e[1])) >= -COAST * 1.1 && down.every((e) => e[1] < 0.05), `hardest ${r2(-Math.min(...down.map((e) => e[1])))} m/s² (limit ${COAST}); stopped ${r2(v.at(-1)[0] - tLet)} s after letting go`);
    C('a soft hum while it moves', humAt.humming && humAt.hum > 0.02, `gain ${r2(humAt.hum)} at ${r2(humAt.v)} m/s`);
    // Run B: boost, then "Get off" at speed.
    await recStart();
    await pad.boost(true);
    await pad.push(1, 0);
    await sleep(4300);
    const boosted = await st();
    if (phone) C('BOOST lights up', boosted.runLit && boosted.run === 'BOOST');
    await act('Get off');
    const tOff = await page.evaluate(() => performance.now() / 1000);
    const stopped = await until((q) => q.phase !== 'ride' && q.phase !== 'stop', 4000);
    const whereStopped = stopped?.list[boosted.i];
    s = await until((q) => q.phase === null, 2500);
    rec = await recStop();
    await pad.end();
    v = rec.v; a = acc(v);
    const topB = Math.max(...v.map((e) => e[1])), braking = a.filter((e) => e[0] > tOff + 0.03 && e[2] > 0.3), tStop = v.find((e) => e[0] > tOff && e[1] === 0)?.[0];
    C(`${phone ? 'BOOST' : 'Shift'}: faster still`, topB > BOOST * 0.97 && topB <= BOOST + 0.02, `${r2(topB)} m/s`);
    C('"Get off" at speed brakes it smoothly to a stop first', !!tStop && tStop - tOff < 2.4 && Math.min(...braking.map((e) => e[1])) >= -BRAKE * 1.1 && braking.every((e) => e[1] < 0.05), `from ${r2(boosted.v)} m/s: stopped in ${r2(tStop - tOff)} s, hardest ${r2(-Math.min(...braking.map((e) => e[1])))} m/s² (limit ${BRAKE})`);
    await sleep(900);
    s = await st();
    const here = s.list[boosted.i];
    C('then you step off, and it\'s parked right where it stopped, on its stand', s.phase === null && !s.cine && !!whereStopped && Math.hypot(here[0] - whereStopped[0], here[1] - whereStopped[1]) < 1e-9 && Math.abs(here[3] + 0.1) < 0.02, `moved ${Math.hypot(here[0] - whereStopped[0], here[1] - whereStopped[1]).toExponential(1)} m since; lean ${r2(here[3])}`);
    const beside = await page.evaluate(([x, z]) => ({ stand: __nav.stand(x, z), room: __nav.room(x, z) }), [s.x, s.z]);
    C('you\'re standing beside it, on open ground, and can ride it again', beside.stand && !beside.room && Math.hypot(s.x - here[0], s.z - here[1]) > 0.3 && Math.hypot(s.x - here[0], s.z - here[1]) < 1.6 && s.near === boosted.i && s.prompt.includes('Ride scooter') && !s.humming && (!phone || (s.mode === 'walk' && s.run === 'RUN')), `${r2(Math.hypot(s.x - here[0], s.z - here[1]))} m from its bars; prompt "${s.prompt}"${phone ? `; button "${s.run}"` : ''}`);
    await shot('28-scooter-parked');

    // ------------------------------------------------------------ frame times: the same stretch on foot, then riding
    const cost = async (riding) => {
      await page.evaluate(([x, z, yaw, riding]) => { const g = game, ex = g.explore, sc = g.scooters, w = g.players[g.localSide].walk, q = sc.list[0]; if (riding) { q.x = x; q.z = z; q.yaw = yaw; sc._dirty = true; w.pos.x = x - Math.cos(yaw) * 0.8; w.pos.z = z + Math.sin(yaw) * 0.8; } else { w.pos.x = x; w.pos.z = z; w.yaw = yaw; w._body = undefined; } ex.yaw = yaw + Math.PI; ex.pitch = 0.3; ex.dist = 3.4; ex._lastLook = -1e9; }, [line.x, line.z, line.yaw, riding]);
      await sleep(600);
      if (riding) { await act('Ride scooter'); await until((q) => q.phase === 'ride', 2500); await aim(line.yaw); }
      await page.evaluate(() => { const g = game, sc = g.scooters, ex = g.explore; if (window.__wrapped) return; window.__wrapped = true; window.__cost = {};
        const time = (o, k, as) => { const f = o[k].bind(o); o[k] = (...a) => { const t = performance.now(); const r = f(...a); window.__cost[as] = (window.__cost[as] ?? 0) + performance.now() - t; return r; }; };
        time(sc, 'update', 'own'); time(sc, 'pose', 'own'); time(sc, '_riding', 'ride'); time(ex, 'collide', 'collide'); time(ex, '_updateCamera', 'camera'); time(ex, '_updateZone', 'zone'); time(ex, 'update', 'explore'); });
      await pad.push(1, 0);
      await sleep(1400);
      await page.evaluate(() => { window.__cost = {}; __rec.start(); });
      await sleep(5000);
      const out = await page.evaluate(() => ({ ...__rec.stop(), cost: window.__cost }));
      await pad.end();
      if (riding) { await until((q) => q.v === 0, 5000); }
      return out;
    };
    await pad.boost(true); // (as fast as the legs go without a double tap: RUN lit and the stick at its rim on a phone, Shift on a desktop)
    const foot = await cost(false);
    await pad.end();
    const ride = await cost(true);
    // Theirs: what they do each frame, less what the ride hands on to Explore (its collide(), its camera, its zones), which walking pays for too.
    const us = (o, k) => ((o.cost[k] ?? 0) / o.n) * 1000;
    const own = us(ride, 'own') + us(ride, 'ride') - us(ride, 'collide') - us(ride, 'camera') - us(ride, 'zone'), hits = us(ride, 'collide'), footHits = us(foot, 'collide');
    const moving = (o) => us(o, 'explore') + us(o, 'own');
    C(`riding costs no more a frame than walking the same stretch${phone ? ' (CPU ×4)' : ''}`, ride.mean <= foot.mean * 1.12 + 0.6 && ride.p95 <= foot.p95 * 1.15 + 2, `on foot mean ${foot.mean} ms (p95 ${foot.p95}, longest ${foot.max}) → riding mean ${ride.mean} ms (p95 ${ride.p95}, longest ${ride.max})`);
    C('the scooters\' own work is small', own < (phone ? 600 : 200), `${Math.round(own)} µs a frame of their own (on foot: ${Math.round(us(foot, 'own'))}); Explore's collide() ${Math.round(hits)} µs riding, ${Math.round(footHits)} on foot; its camera ${Math.round(us(ride, 'camera'))} and ${Math.round(us(foot, 'camera'))}`);
    C('all the moving about (Explore and the scooters together) costs about what it does on foot', moving(ride) <= moving(foot) * 1.2 + (phone ? 600 : 200), `${Math.round(moving(foot))} µs a frame on foot, ${Math.round(moving(ride))} riding`);
    C('nowhere you can\'t stand in either', ride.bad === 0 && foot.bad === 0);

    // ------------------------------------------------------------ how it goes: turning, leaning
    s = await st();
    const open = await page.evaluate(([x, z]) => { const o = __nav.open(x, z, 60); let best = { len: 0 }; for (let a = 0; a < 32; a++) { const yaw = (a / 32) * Math.PI * 2 - Math.PI, len = __nav.reach(o.x, o.z, yaw, 0.6, 80), back = __nav.reach(o.x, o.z, yaw + Math.PI, 0.6, 30); if (len > best.len && back >= 12) best = { yaw, len }; } return { ...o, ...best }; }, [s.x, s.z]);
    note(name, `most open ground nearby: ${Math.round(open.r)} m clear all round at ${Math.round(open.x)},${Math.round(open.z)}`);
    r = await goTo(open.x - Math.sin(open.yaw) * 11, open.z - Math.cos(open.yaw) * 11, { stop: 1.2, boost: false, timeout: 60000 });
    await pad.end();
    await until((q) => q.v === 0, 6000);
    await aim(open.yaw);
    await recStart();
    await pad.push(1, 0);
    await sleep(2300);
    const t1 = await page.evaluate(() => performance.now() / 1000);
    await pad.push(0.7, -0.7);
    await sleep(650);
    const leaning = await page.evaluate(() => { const g = game, sc = g.scooters, q = sc.list[sc.ride.i], M = new (sc.mesh.matrix.constructor)(), V = g.players[g.localSide].walk.pos.constructor; sc.mesh.getMatrixAt(sc.ride.i, M); const top = new V(0, 1.17, 0).applyMatrix4(M); return { left: (top.x - q.x) * Math.cos(q.yaw) - (top.z - q.z) * Math.sin(q.yaw), lean: q.lean, turn: sc.ride.turn }; });
    await shot('29-scooter-turning');
    const t2 = await page.evaluate(() => performance.now() / 1000);
    await pad.push(0.7, 0.7);
    await sleep(1300);
    const t3 = await page.evaluate(() => performance.now() / 1000);
    await pad.push(1, 0);
    await sleep(1500);
    await pad.release();
    rec = await recStop();
    v = rec.v;
    const span = (a, b) => v.filter((e) => e[0] >= a && e[0] <= b);
    const L = span(t1 + 0.25, t2 - 0.05), R = span(t2 + 0.7, t3), end = v.at(-1);
    const most = Math.max(...v.map((e) => Math.abs(e[4]))), jump = Math.max(...v.slice(1).map((e, i) => Math.abs(e[4] - v[i][4]) / Math.max(1e-3, e[5] - v[i][5])));
    C('stick to the left: it turns left, and leans into it', L.length > 5 && L.every((e) => e[4] > 0.15) && Math.min(...L.map((e) => e[3])) < -0.05 && leaning.left > 0.03, `turning ${r2(Math.max(...L.map((e) => e[4])))} rad/s, lean ${r2(Math.min(...L.map((e) => e[3])))} rad; the bars are ${r2(leaning.left * 100)} cm to its left`);
    C('to the right: the other way', R.length > 5 && R.every((e) => e[4] < -0.15) && Math.max(...R.map((e) => e[3])) > 0.05, `turning ${r2(Math.min(...R.map((e) => e[4])))} rad/s, lean ${r2(Math.max(...R.map((e) => e[3])))} rad`);
    C('a gentle turn: bounded, eased, the lean small, upright again when straight', most <= TURN_SLOW && Math.max(...v.filter((e) => e[1] > 6).map((e) => Math.abs(e[4]))) < 1.95 && Math.max(...v.map((e) => Math.abs(e[3]))) <= 0.3 + 1e-6 && jump < 60 && Math.abs(end[3]) < 0.04, `fastest turn ${r2(most)} rad/s (${r2(Math.max(...v.filter((e) => e[1] > 6).map((e) => Math.abs(e[4]))))} at speed), most lean ${r2(Math.max(...v.map((e) => Math.abs(e[3]))))} rad, back to ${r2(end[3])}`);
    C('turning never took it off the ground you can walk on', rec.bad === 0 && rec.rooms === 0);

    // ------------------------------------------------------------ sound: hum and bell, and the Sound effects switch
    const room = await page.evaluate(() => { const sc = game.scooters, q = sc.list[sc.ride.i]; let best = { len: 0 }; for (let a = 0; a < 32; a++) { const yaw = (a / 32) * Math.PI * 2 - Math.PI, len = __nav.reach(q.x, q.z, yaw, 0.3, 80); if (len > best.len) best = { yaw, len }; } return best.len ? best : { yaw: q.yaw, len: 0 }; });
    await until((q) => q.v === 0, 5000);
    await aim(room.yaw);
    const spy = () => page.evaluate(() => { const c = game.sfx.ctx; if (!c.__n) { c.__n = { osc: 0 }; const f = c.createOscillator.bind(c); c.createOscillator = () => { c.__n.osc++; return f(); }; } return c.__n.osc; });
    const audio = await page.evaluate(() => ({ state: game.sfx.ctx?.state, muted: game.sfx.muted }));
    await pad.push(1, 0);
    await sleep(1800);
    let n0 = await spy();
    await act('Bell');
    await pad.push(1, 0);
    await sleep(500);
    const rang = (await spy()) - n0, loud = (await st()).hum;
    C('the bell rings', audio.state === 'running' && !audio.muted && rang >= 6, `audio ${audio.state}; ${rang} notes' worth of partials started`);
    await page.keyboard.press('KeyM'); // (the Sound effects switch is this key: ui/TouchControls.js)
    await sleep(700);
    n0 = await spy();
    await act('Bell');
    await pad.push(1, 0);
    await sleep(500);
    const quiet = await st(), rangMuted = (await spy()) - n0, muted = await page.evaluate(() => game.sfx.muted);
    C('Sound effects off: no hum, no bell', muted && quiet.v > 5 && quiet.hum < 0.002 && rangMuted === 0, `hum gain ${loud.toFixed(3)} → ${quiet.hum.toFixed(4)} at ${r2(quiet.v)} m/s; bell started ${rangMuted} oscillators`);
    await page.keyboard.press('KeyM');
    await sleep(700);
    const back = await st();
    C('on again: the hum comes back', !(await page.evaluate(() => game.sfx.muted)) && back.hum > 0.02, `gain ${back.hum.toFixed(3)}`);
    await pad.release();
    s = await until((q) => q.v === 0, 5000);
    await sleep(700);
    s = await st();
    C('stopped, it\'s silent', s.v === 0 && s.hum < 0.003, `gain ${s.hum.toFixed(4)}`);

    // ------------------------------------------------------------ Low / Auto / High
    const fit = async (q) => { await page.evaluate((q) => game.setQuality(q), q); await sleep(700); const d = await drawn(); return { ...(await page.evaluate(() => { const sc = game.scooters; return { tris: sc.mesh.geometry.index.count / 3, fitted: sc._fitted, count: sc.mesh.count, cast: sc.mesh.castShadow, riding: !!sc.ride }; })), d, calls: twice(d) }; };
    const low = await fit('low'), high = await fit('high'), auto = await fit('auto');
    C('Low / Auto / High: plainer on Low, two draw calls on each, and you stay on it', low.tris < high.tris && low.fitted === 'low' && high.fitted === 'high' && [low, high, auto].every((q) => q.calls && !q.cast && q.riding && q.count === parked.list.length), `${low.tris} triangles on Low (${low.d.both} calls), ${high.tris} on High (${high.d.both}${high.d.mesh === 2 ? ', one of them the glass pass' : ''}), ${auto.tris} on Auto (${auto.fitted}, ${auto.d.both})`);

    // ------------------------------------------------------------ off, away, and back
    if (!phone) {
      await page.keyboard.press('KeyF');
      s = await until((q) => q.phase === null, 4000);
      C('F gets you off too', !!s && !s.cine);
    } else { await act('Get off'); await until((q) => q.phase === null, 4000); }
    await sleep(600);
    s = await st();
    const kept = s.list.map((q) => q.slice(0, 2));
    const away = await page.evaluate(([x, z]) => { let best = { len: 0 }; for (let a = 0; a < 16; a++) { const yaw = (a / 16) * Math.PI * 2, len = __nav.reach(x, z, yaw, 0.4, 14); if (len > best.len) best = { yaw, len }; } return best; }, [s.x, s.z]);
    await pad.world(away.yaw, 1, 3200);
    await pad.release();
    s = await st();
    C('walk away: the offer goes, the scooter stays', s.near === -1 && !s.prompt.includes('scooter') && s.list.every((q, i) => Math.hypot(q[0] - kept[i][0], q[1] - kept[i][1]) < 1e-9), `you're ${r2(Math.min(...s.list.map((q) => Math.hypot(q[0] - s.x, q[1] - s.z))))} m from the nearest`);
    if (kind === 'desktop') {
      // Called back to the match while riding: the ride ends cleanly.
      await page.evaluate(() => { const g = game, sc = g.scooters, w = g.players[g.localSide].walk, q = sc.list[0]; w.pos.x = q.x + 0.5; w.pos.z = q.z + 0.6; });
      await sleep(400);
      await act('Ride scooter');
      await until((q) => q.phase === 'ride', 2500);
      await pad.push(1, 0);
      await sleep(900);
      await pad.release();
      const gone = await page.evaluate(async () => { const g = game; g.explore.exit(); await new Promise((r) => setTimeout(r, 700)); return { ride: !!g.scooters.ride, hum: !!g.scooters._humming, cine: !!g.explore.cinematic, world: g.explore.world, prompt: g.hud.$('.prompt')._html }; });
      C('called back to the match mid-ride: the ride just ends', !gone.ride && !gone.hum && !gone.cine && !gone.prompt, JSON.stringify(gone));
    }
    C('no page errors', S.errors.length === 0, S.errors.slice(0, 3).join(' | '));
  } catch (e) {
    C('ran to the end', false, String(e.stack ?? e).slice(0, 600));
    await page.screenshot({ path: `${OUT}/failed-scooter-${kind}.png` }).catch(() => {});
  }
  await S.throttle(1).catch(() => {});
  await S.ctx.close();
}
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
for (const f of failed) console.log(`  FAIL [${f.ctx}] ${f.label}`);
process.exit(failed.length ? 1 : 0);
