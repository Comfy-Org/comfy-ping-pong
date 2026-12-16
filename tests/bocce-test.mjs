// Bocce, end to end, with the real controls: node tests/bocce-test.mjs [--url=] [--only=portrait|landscape|desktop] [--full] [--cpu=4]
// (The rules and the physics on their own, without a browser: bocce-physics-test.mjs.)
import { chromium, sleep, arg, open, NAV, RECORD, KINDS, makePad, drive, URL, OUT } from './scooter-lib.mjs';
const only = arg('only');
const FULL = process.argv.includes('--full');
const ONLY_FULL = process.argv.includes('--only-full'); // (just the whole game)
const DONE = new Error('done');
const CPU = +arg('cpu', 4);
const results = [];
const check = (ctx, label, ok, detail = '') => { results.push({ ctx, label, ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'} [${ctx}] ${label}${detail ? ` — ${detail}` : ''}`); };
const note = (ctx, text) => console.log(`     [${ctx}] ${text}`);
// The game's own numbers (game/Bocce.js, game/BoccePhysics.js), to hold it to.
const TO = 7, EACH = 4, STAND = -0.5, HAND = { fwd: 0.78, side: -0.2 }, HOLD = 0.2, SWEEP = 4.8, SLIDE = 0.0016, AIM = 0.5, PALLINO = { near: 9, far: 3.5, side: 0.7 }, BALL = 0.0535, JACK = 0.032, REACH = 2.2;
const KEY = { 'Play bocce': 'KeyF', Leave: 'KeyF', 'Play again': 'Space' };
const r2 = (v) => Math.round(v * 100) / 100;
const r3 = (v) => Math.round(v * 1000) / 1000;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Where a throw of yours leaves the hand, on the court: [along, across]. */
const from = (a) => [STAND + HAND.fwd * Math.cos(a) - HAND.side * Math.sin(a), HAND.fwd * Math.sin(a) + HAND.side * Math.cos(a)];
/** Who's closest, and what it's worth: worked out here, from where the balls lie. */
const closest = (balls) => {
  const j = balls[0];
  const d = [0, 1].map((side) => balls.filter((b) => b.side === side && b.live).map((b) => Math.hypot(b.x - j.x, b.z - j.z)).sort((a, b) => a - b));
  const near = d.map((l) => l[0] ?? Infinity), lying = d[0].length + d[1].length;
  if (!j.live || near[0] === near[1]) return { lead: -1, near, points: 0, lying };
  const lead = near[0] < near[1] ? 0 : 1;
  return { lead, near, points: d[lead].filter((v) => v < near[1 - lead]).length, lying };
};

/** In the page: what the game did, frame by frame, without asking it. */
const HELP = () => {
  const g = game, b = g.bocce, V = g.camera.position.constructor, M = g.camera.matrixWorld.constructor;
  const H = { out: 0, outAt: [], events: [], phases: [], frames: 0, high: 0, lastRing: null, maxAim: 0, cost: [], costOn: false, cur: 0, jump: { enter: 0, leave: 0, after: 0 }, osc: 0 };
  const let_go = b._release.bind(b);
  b._release = (...a) => { H.released = performance.timeOrigin + performance.now(); return let_go(...a); };
  const hear = b._hear.bind(b);
  b._hear = () => { for (const e of b._events) H.events.push({ type: e.type, speed: e.speed, side: e.ball?.side ?? null, other: e.other?.side ?? null }); hear(); };
  for (const k of ['update', 'pose', '_playing']) { const f = b[k].bind(b); b[k] = (...a) => { const t = performance.now(); const r = f(...a); H.cur += performance.now() - t; return r; }; }
  let cam = null, since = 99;
  const tick = () => {
    requestAnimationFrame(tick);
    if (H.costOn) H.cost.push(H.cur);
    H.cur = 0;
    const p = b.play, at = g.camera.position, moved = cam ? Math.hypot(at.x - cam[0], at.y - cam[1], at.z - cam[2]) : 0;
    cam = [at.x, at.y, at.z];
    since = p ? 0 : since + 1;
    if (!p) { if (since <= 20) H.jump.after = Math.max(H.jump.after, moved); return; }
    H.frames++;
    if (p.phase === 'enter' || p.phase === 'leave') H.jump[p.phase] = Math.max(H.jump[p.phase], moved);
    if (H.phases.at(-1) !== p.phase) H.phases.push(p.phase);
    if (p.phase === 'charge' && p.ringD != null && p.ringAt) H.lastRing = { d: p.ringD, a: p.aim.a, at: p.c.court.local(p.ringAt[0], p.ringAt[1]) };
    H.maxAim = Math.max(H.maxAim, Math.abs(p.aim.a));
    for (const q of p.balls) if (q.live) { H.high = Math.max(H.high, q.y); if (!p.c.court.holds(q.x, q.z, q.r - 2e-3)) { H.out++; if (H.outAt.length < 4) H.outAt.push([q.side, ...p.c.court.local(q.x, q.z).map((v) => +v.toFixed(3))]); } }
  };
  requestAnimationFrame(tick);
  H.screen = (x, y, z) => { const v = new V(x, y, z).project(g.camera); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight, v.z]; };
  /** The place on the court under a point of the screen: [along, across]. */
  H.under = (cx, cy) => { const p = b.play, o = g.camera.position, d = new V((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1, 0.5).unproject(g.camera).sub(o).normalize(); const k = (p.c.y - o.y) / d.y; return p.c.court.local(o.x + d.x * k, o.z + d.z * k); };
  H.inst = () => { const m = new M(), out = []; for (let i = 0; i < b.mesh.count; i++) { b.mesh.getMatrixAt(i, m); out.push([m.elements[12], m.elements[13], m.elements[14]].map((v) => +v.toFixed(4))); } return out; };
  H.inHand = () => { const p = b.play, who = g.players[g.localSide], k = p.balls.indexOf(b._inHand(p)), m = new M(); b.mesh.getMatrixAt(p.c.i * 9 + k, m); const at = new V().setFromMatrixPosition(m), hand = who.bones.rightHand.getWorldPosition(new V()); return { k, d: at.distanceTo(hand), up: at.y - p.c.y, away: Math.hypot(at.x - p.c.stand.x, at.z - p.c.stand.z) }; };
  H.spy = () => { const c = g.sfx.ctx; if (c && !c.__spied) { c.__spied = true; const f = c.createOscillator.bind(c), n = c.createBufferSource.bind(c); c.createOscillator = () => { H.osc++; return f(); }; c.createBufferSource = () => { H.osc++; return n(); }; } return H.osc; };
  return H;
};

const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });

for (const kind of Object.keys(KINDS)) {
  if (only && kind !== only) continue;
  const S = await open(browser, kind, URL);
  const { page, K, phone } = S;
  const name = K.name;
  const pad = makePad(S);
  const C = (label, ok, detail) => check(name, label, ok, detail);
  const shot = async (step) => { await page.evaluate(() => (window.__rec.paused = true)); await page.screenshot({ path: `${OUT}/${name}-${K.w}x${K.h}_${step}.png` }); await sleep(150); await page.evaluate(() => (window.__rec.paused = false)); };
  const st = () => page.evaluate(() => {
    const g = game, ex = g.explore, b = g.bocce, p = b.play, w = g.players[g.localSide].walk, el = g.hud.$('.prompt'), msg = g.hud.$('.msg');
    const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, shown: getComputedStyle(e).display !== 'none' && r.width > 0 }; };
    const side = (cls) => { const e = b.panel.querySelector(cls); return { sc: +e.querySelector('.sc').textContent, pips: e.querySelectorAll('.bc-pips i.on').length, on: e.classList.contains('on') }; };
    return {
      courts: b.courts?.length ?? 0, phase: p?.phase ?? null, t: p?.t ?? 0, turn: p?.turn, what: p?.what, last: p?.last, score: p?.score.slice(), left: p?.left.slice(), frame: p?.frame, throws: p?.throws, court: p?.c.i, first: p?.first,
      aim: p?.aim.a, ringD: p?.ringD ?? null, pressed: p?.ring ? performance.timeOrigin + p.ring.at : 0, shot: p?.shot ? { ...p.shot } : null, thrown: p?.thrown ? p.balls.indexOf(p.thrown) : -1, len: p?.c.court.length, range: p && (p.phase === 'aim' || p.phase === 'charge') && p.turn === 0 ? b._range(p) : null,
      balls: p?.balls.map((q) => ({ side: q.side, live: q.live, moving: q.moving, s: p.c.court.local(q.x, q.z)[0], t: p.c.court.local(q.x, q.z)[1], y: q.y, x: q.x, z: q.z })),
      x: w.pos.x, z: w.pos.z, yaw: w.yaw, camYaw: ex.yaw, pitch: ex.pitch, dist: ex.dist, speed: w.speed, cine: !!ex.cinematic, bocce: !!ex.cinematic?.bocce, mode: window.touch?.on ? window.touch.mode : null,
      prompt: el._html ?? '', shown: el.classList.contains('show'), msg: msg.classList.contains('show') ? [msg.querySelector('.big').textContent, msg.querySelector('.sub').textContent] : null,
      pills: [...document.querySelectorAll('.tc-actions .tc-chip')].filter((q) => q.offsetParent).map((q) => q.textContent.trim()),
      panel: !b.panel.hidden && { box: box(b.panel), board: box(b.panel.querySelector('.bc-board')), turn: b.panel.querySelector('.bc-turn').textContent, hint: b.panel.querySelector('.bc-hint').textContent, you: side('.you'), them: side('.them'), mid: b.panel.querySelector('.bc-mid').textContent },
      seated: g.hud.el.classList.contains('seated'), games: b.games, won: b.won, level: g.difficulty, muted: g.sfx.muted, guide: b.guide?.mesh.geometry.drawRange.count ?? -1, cursor: g.renderer.domElement.style.cursor,
      stand: p && [p.c.stand.x, p.c.stand.z], courtYaw: p?.c.court.yaw,
    };
  });
  const until = async (fn, ms = 6000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await st(); if (fn(s)) return s; await sleep(40); } return null; };
  /** Presses what the prompt offers: its pill on a phone, its key on a desktop. */
  const act = async (label) => {
    if (!phone) return page.keyboard.press(KEY[label]);
    await pad.release();
    const b = await page.locator('.tc-actions .tc-chip', { hasText: label }).first().boundingBox();
    if (!b) throw new Error(`no pill "${label}"`);
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  };
  /** Where everything on the screen is, during a game. */
  const layout = () => page.evaluate(() => {
    const box = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return { l: r.left, t: r.top, r: r.right, b: r.bottom, shown: c.display !== 'none' && c.visibility !== 'hidden' && +c.opacity > 0.05 && r.width > 0 && !e.closest('[hidden]') }; };
    const hit = (a, b) => a.shown && b.shown && a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
    const q = (s) => { const e = document.querySelector(s); return e ? box(e) : { shown: false }; };
    const panel = box(game.bocce.panel), parts = ['.bc-board', '.bc-turn', '.bc-hint'].map((s) => box(game.bocce.panel.querySelector(s))), pills = [...document.querySelectorAll('.tc-actions .tc-chip')].filter((p) => p.offsetParent).map(box), more = q('.tc-more'), stick = q('.tc-stick'), run = q('.tc-run'), prompt = q('.hud .prompt');
    const inside = (b) => !b.shown || (b.l >= 0 && b.t >= 0 && b.r <= innerWidth && b.b <= innerHeight);
    return { panel, inside: inside(panel) && parts.every(inside) && pills.every(inside), overPills: parts.some((p) => pills.some((c) => hit(p, c))), overMore: parts.some((p) => hit(p, more)), overPrompt: parts.some((p) => hit(p, prompt)), pillsEach: pills.some((p, i) => pills.some((c, j) => i < j && hit(p, c))), pillOverMore: pills.some((p) => hit(p, more)),
      stick: stick.shown, run: run.shown, pills: pills.length, small: pills.length ? Math.min(...pills.map((p) => Math.min(p.r - p.l, p.b - p.t))) : 0, bottom: Math.max(...parts.filter((p) => p.shown).map((p) => p.b)), w: innerWidth, h: innerHeight };
  });
  const goTo = async (x, z, { stop = 0.6, timeout = 60000 } = {}) => {
    const plan = await page.evaluate(([x, z, stop]) => { const g = game, w = g.players[g.localSide].walk; const path = __nav.route([w.pos.x, w.pos.z], [x, z]); if (!path) return null; path.push([x, z]); __nav.follow(path); __nav.stop = stop; return Math.round(__nav.len); }, [x, z, stop]);
    if (plan === null) return { ok: false, why: 'no route' };
    return drive(S, pad, { boost: false, timeout });
  };
  // How many times each of the game's meshes is drawn in a frame, counted at the mesh itself (three.js calls onAfterRender once a draw), over a few frames.
  const drawn = () => page.evaluate(async () => { const b = game.bocce, list = [b.mesh, b.patch, b.guide.mesh], n = [0, 0, 0], next = () => new Promise((r) => requestAnimationFrame(r)); list.forEach((m, i) => (m.onAfterRender = () => n[i]++)); await next(); n.fill(0); const c0 = game.renderer.info.render.calls; for (let i = 0; i < 6; i++) await next(); list.forEach((m) => (m.onAfterRender = () => {})); return { each: n.map((v) => v / 6), total: n.reduce((a, v) => a + v, 0) / 6, calls: c0 }; });
  const recStart = () => page.evaluate(() => __rec.start());
  const recStop = () => page.evaluate(() => __rec.stop());
  const H = (fn, a) => page.evaluate(fn, a);
  // The hold: a finger on the court, the mouse button, or Space.
  const at = [Math.round(K.w * 0.5), Math.round(K.h * 0.66)];
  const down = async (key) => { if (phone) await S.touch('touchStart', [[at[0], at[1], 1]]); else if (key) await page.keyboard.down('Space'); else await page.mouse.down(); };
  const up = async (key) => { if (phone) await S.touch('touchEnd', []); else if (key) await page.keyboard.up('Space'); else await page.mouse.up(); };
  /** How long a release takes to reach the game from here (ms): measured at each throw, and allowed for at the next. */
  let lag = phone ? 60 : 15;
  /**
   * One throw of yours, the way a hand does it: hold, perhaps aim, and let go when the ring is `to` metres out
   * (or `rel` metres past the pallino). The ring's a clock (out and back at SWEEP m/s from HOLD s after the press), so the
   * moment to let go is worked out here and the release sent that long after the press. Answers with where the game
   * said the throw would stop and where it did.
   */
  const throwIt = async ({ to, rel = 0, key = false, during } = {}) => {
    const s0 = await st();
    if (s0.phase !== 'aim') return { ok: false, why: `not aiming (${s0.phase})` };
    const e0 = await H(() => __b.events.length);
    await H(() => { __b.lastRing = null; __b.released = 0; });
    await down(key);
    if (during) await during(s0);
    const s1 = await st();
    if (s1.phase !== 'charge') { await up(key); return { ok: false, why: `the hold didn't take (${s1.phase})` }; }
    const [fs, ft] = from(s1.aim), j = s1.balls[0], dj = j.live ? Math.hypot(j.s - fs, j.t - ft) : 0;
    const [lo, hi] = s1.range, want = Math.min(hi - 0.2, Math.max(lo + 0.2, to ?? dj + rel));
    const first = s1.pressed + (HOLD + (want - lo) / SWEEP) * 1000, round = ((2 * (hi - lo)) / SWEEP) * 1000;
    let when = first - lag;
    while (when < Date.now() + 60) when += round;
    await sleep(when - Date.now());
    const sent = Date.now();
    await up(key);
    const rolling = await until((q) => q.phase === 'roll' || q.phase === 'settle', 3000);
    if (!rolling) return { ok: false, why: 'nothing was thrown', want, s: await st() };
    const { shot, thrown } = rolling, { last, released } = await H(() => ({ last: __b.lastRing, released: __b.released }));
    const took = released - sent;
    if (took > 0 && took < 1500) lag = lag * 0.4 + took * 0.6;
    const rest = await until((q) => q.phase !== 'roll' && q.phase !== 'swing' && !q.balls[thrown].moving, 30000);
    if (!rest) return { ok: false, why: 'it never stopped' };
    const events = await H((n) => __b.events.slice(n), e0), b = rest.balls[thrown], [as, at2] = from(shot.a);
    const plan = [as + Math.cos(shot.a) * shot.d, at2 + Math.sin(shot.a) * shot.d];
    return { ok: true, want, last, shot, thrown, b, plan, took, off: Math.hypot(b.s - plan[0], b.t - plan[1]), drawn: last ? Math.hypot(b.s - last.at[0], b.t - last.at[1]) : 99, knocked: events.some((e) => e.type !== 'land'), events, before: s1, after: rest, dj };
  };
  /** Plays the frame out. `mine`: what to do with each of your throws in turn. Checks whose throw it is each time. */
  const playFrame = async (mine, { each } = {}) => {
    const log = { order: [], wrong: [], overlaps: 0, my: [], cpu: 0, said: [] };
    let seen = -1;
    for (;;) {
      const s = await until((q) => q.phase === 'frameEnd' || q.phase === 'over' || q.phase === null || ((q.phase === 'aim' || q.phase === 'think') && q.throws !== seen), 45000);
      if (!s || s.phase === null) { log.stuck = await st(); break; }
      if (s.phase === 'frameEnd' || s.phase === 'over') { log.end = s; break; }
      seen = s.throws;
      if (s.what === 'ball') {
        const c = closest(s.balls), other = c.lead < 0 ? 1 - s.last : 1 - c.lead;
        const due = c.lying === 0 ? s.last : s.left[other] > 0 ? other : 1 - other;
        if (due !== s.turn) log.wrong.push({ n: s.throws, due, turn: s.turn, near: c.near.map(r2), left: s.left });
        const live = s.balls.filter((b) => b.live);
        for (let i = 0; i < live.length; i++) for (let k = i + 1; k < live.length; k++) if (Math.hypot(live[i].x - live[k].x, live[i].z - live[k].z) < (live[i].side < 0 ? JACK : BALL) + (live[k].side < 0 ? JACK : BALL) - 2e-3) log.overlaps++;
        log.said.push([s.turn, s.panel.turn, s.panel.hint, c.lead, s.panel.you.on, s.panel.them.on, s.panel.you.pips, s.panel.them.pips, s.left]);
      }
      log.order.push(s.turn);
      if (each) await each(s, log);
      if (s.phase === 'aim') { const n = log.my.length; log.my.push(await (mine[n] ?? mine.at(-1))(s, n)); } else log.cpu++;
    }
    return log;
  };

  /** A whole game, honestly: every frame from nothing each, the computer on Easy, each frame's score worked out here. */
  const fullGame = async () => {
    await page.keyboard.press('Digit1');
    await sleep(300);
    await act('Play bocce');
    await until((q) => q.phase === 'aim', 8000);
    let score = [0, 0], ok = true, n = 0, endS = null, why = '';
    for (; n < 30; n++) {
      const begun = await until((q) => q.frame === n + 1 && (q.phase === 'aim' || q.phase === 'think'), 8000);
      if (!begun) { ok = false; why = `frame ${n + 1} never began`; break; }
      const fr = await playFrame([async (s) => throwIt(s.what === 'pallino' ? { to: 12 + (n % 4) * 2 } : { rel: -0.15 })]);
      if (fr.stuck || !fr.end) { ok = false; why = 'stuck'; break; }
      const c = closest(fr.end.balls);
      if (c.lead >= 0) score[c.lead] += c.points;
      if (fr.end.score.join() !== score.join()) { ok = false; why += ` frame ${n + 1}: the game says ${fr.end.score.join('–')}, the balls say ${score.join('–')};`; }
      if (fr.wrong.length) { ok = false; why += ` frame ${n + 1}: out of turn ${JSON.stringify(fr.wrong)};`; }
      note(name, `frame ${n + 1}: ${fr.order.map((s) => 'YC'[s]).join('')} → ${fr.end.score.join(' – ')} ("${fr.end.panel.turn}")`);
      if (fr.end.phase === 'over') { endS = fr.end; break; }
      if (phone) await page.touchscreen.tap(at[0], at[1]); else await page.keyboard.press('Space');
    }
    const outs = await H(() => ({ out: __b.out }));
    C('a whole game against Easy: every frame scored right, every throw in turn, no ball out, and it ends when someone has seven', ok && !!endS && Math.max(...score) >= TO && Math.min(...score) < TO && endS.games >= 1 && outs.out === 0 && endS.panel.turn === (score[0] > score[1] ? 'You win!' : 'The computer wins'), `${score.join(' – ')} after ${n + 1} frames${why ? `; ${why}` : ''}`);
    await page.keyboard.press('Digit2');
    await act('Leave');
    await until((q) => q.phase === null, 8000);
  };

  try {
    await sleep(3500);
    await page.evaluate(`window.__nav = (${NAV})(); window.__rec = (${RECORD})(); window.__b = (${HELP})();`);
    await page.addStyleTag({ content: '.hint-coach, .tc-coach { display: none !important; }' }).catch(() => {});

    // ------------------------------------------------------------ the courts, and walking up to one
    const lay = await H(() => { const b = game.bocce; return { n: b.courts?.length ?? 0, courts: (b.courts ?? []).map((c) => ({ i: c.i, stand: [c.stand.x, c.stand.z], spot: [c.spot.x, c.spot.z, c.spot.r], label: c.spot.label, len: c.court.length, y: c.y, yaw: c.court.yaw, u: c.court.u, v: c.court.v })), meshes: [b.mesh, b.patch, b.guide?.mesh].map((m) => !!m && m.parent === game.explore.lobby.group && m.visible), count: b.mesh?.count, shadows: [b.mesh?.castShadow, b.mesh?.receiveShadow], spots: game.explore.spots.filter((q) => q.id === 'bocce').length }; });
    C('both courts are there to play on, from the end you can walk to', lay.n === 2 && lay.spots === 2 && lay.courts.every((c) => c.len > 27 && c.label === 'Play bocce'), `${lay.n} courts, ${lay.courts.map((c) => `${r2(c.len)} m`).join(' and ')}; ${lay.spots} places to start from`);
    C('all the balls of both courts are one mesh, their patches another, the marks a third; none casts a shadow', lay.meshes.every(Boolean) && lay.count === 18 && !lay.shadows[0], `${lay.count} balls`);
    const A = lay.courts[0], B = lay.courts[1];
    // Somewhere on the grass a few metres off, to walk up from.
    const begin = await H(([A, B]) => { const g = game, ex = g.explore, w = g.players[g.localSide].walk; let best = null; for (let x = -349; x <= -338; x += 0.5) for (let z = -128; z <= -110; z += 0.5) { if (!__nav.stand(x, z) || Math.hypot(x - A.spot[0], z - A.spot[1]) < 6 || Math.hypot(x - B.spot[0], z - B.spot[1]) < 6) continue; const path = __nav.route([x, z], [A.spot[0] + 0.5, A.spot[1]]); if (!path) continue; const d = Math.hypot(x - A.spot[0], z - A.spot[1]); if (!best || d < best.d) best = { x, z, d }; } if (!best) return null; w.pos.x = best.x; w.pos.z = best.z; w.yaw = -Math.PI / 2; ex.yaw = Math.PI / 2; ex.pitch = 0.3; return best; }, [A, B]);
    if (!begin) throw new Error('nowhere to stand near the courts');
    await sleep(900);
    const far = await st();
    C('away from the courts nothing offers a game', !/bocce/i.test(far.prompt) && !far.pills.includes('Play bocce') && far.phase === null, `${r2(begin.d)} m off: prompt "${far.prompt.replace(/<[^>]+>/g, '')}"`);
    const walk = await goTo(A.spot[0] + 0.9, A.spot[1] + 0.3, { stop: 0.5 });
    await pad.release();
    await sleep(700);
    await H(() => { const ex = game.explore; ex.yaw = Math.PI / 2; ex.pitch = 0.3; ex._lastLook = performance.now(); });
    await sleep(900);
    const near = await st();
    C(`walk up to a court and ${phone ? 'a "Play bocce" pill appears' : 'the prompt says F plays bocce'}`, walk.ok && near.shown && /<kbd>F<\/kbd> Play bocce/.test(near.prompt) && (!phone || near.pills.includes('Play bocce')) && Math.hypot(near.x - A.spot[0], near.z - A.spot[1]) < REACH, `walked ${r2(begin.d)} m with the ${phone ? 'stick' : 'keys'} to ${r2(Math.hypot(near.x - A.spot[0], near.z - A.spot[1]))} m from the end of the court; ${phone ? `pills: ${near.pills.join(', ')}` : `prompt "${near.prompt.replace(/<[^>]+>/g, '')}"`}`);
    if (phone) { const l = await layout(); C('the pill is on the screen, clear of the stick and the run button', l.inside && l.stick && l.small >= 40 && !l.pillsEach, `${l.pills} pill(s), smallest side ${Math.round(l.small)} px`); }
    if (ONLY_FULL) { await fullGame(); C('no errors on the page', S.errors.length === 0, S.errors.slice(0, 3).join(' | ')); throw DONE; }
    const rack0 = await H(() => __b.inst());
    const racked = rack0.map(([x, y, z], i) => { const c = lay.courts[Math.floor(i / 9)], dx = x - c.stand[0], dz = z - c.stand[1]; return { k: i % 9, s: dx * c.u[0] + dz * c.u[1] + STAND, t: dx * c.v[0] + dz * c.v[1], y: y - c.y }; });
    C('the balls wait along the board at your end: yours to the left, the computer\'s to the right, the pallino with yours', racked.every((b) => b.s > 0 && b.s < 0.2 && Math.abs(b.y - (b.k ? BALL : JACK)) < 1e-3 && (b.k > EACH ? b.t < -1 : b.t > 1)), `along ${r2(Math.min(...racked.map((b) => b.s)))}…${r2(Math.max(...racked.map((b) => b.s)))} m from the board; across ${racked.slice(0, 9).map((b) => r2(b.t)).join(' ')}`);
    await shot('37-bocce-walk-up');

    // What the frames cost just standing here, looking down the court: the game's held to it below.
    if (phone) { await S.throttle(CPU); lag = 200; }
    await sleep(1200);
    await recStart(); await sleep(4000);
    const base = await recStop();
    note(name, `standing by the court${phone ? ` (CPU ×${CPU})` : ''}: mean ${base.mean} ms, median ${base.p50}, p95 ${base.p95}, longest ${base.max}; ${base.calls} draw calls`);

    // ------------------------------------------------------------ starting
    const where = await st();
    await H(() => { __b.costOn = true; __b.cost = []; __b.spy(); });
    await recStart();
    await act('Play bocce');
    const entered = await until((q) => q.phase === 'enter' || q.phase === 'aim', 3000);
    const aim0 = await until((q) => q.phase === 'aim', 8000);
    C('it starts: you step up to the board and face down the court', !!entered && !!aim0 && aim0.bocce && aim0.court === 0 && Math.hypot(aim0.x - A.stand[0], aim0.z - A.stand[1]) < 0.02 && Math.abs(wrap(aim0.yaw - A.yaw)) < 0.05, aim0 && `standing ${r2(Math.hypot(aim0.x - A.stand[0], aim0.z - A.stand[1]) * 100)} cm from the mark, ${r2(Math.abs(wrap(aim0.yaw - A.yaw)))} rad off the court's line`);
    await sleep(1300);
    const s1 = await st(), l1 = await layout();
    C('a scoreboard: nothing each, four balls each, first to seven, and it\'s your pallino', s1.panel && s1.panel.you.sc === 0 && s1.panel.them.sc === 0 && s1.panel.you.pips === EACH && s1.panel.them.pips === EACH && /first to 7/i.test(s1.panel.mid) && s1.panel.turn === 'Throw the pallino' && s1.panel.you.on && !s1.panel.them.on && s1.what === 'pallino' && s1.turn === 0, s1.panel && `"${s1.panel.turn}" — "${s1.panel.hint}"`);
    C(`it says how, in ${phone ? 'fingers' : 'keys and mouse'}`, s1.panel && (phone ? /Hold and slide/.test(s1.panel.hint) && !/mouse|Space/.test(s1.panel.hint) : /mouse/.test(s1.panel.hint) && /Space/.test(s1.panel.hint)));
    C('the scoreboard is on the screen and nothing sits on it', l1.inside && !l1.overPills && !l1.overMore && !l1.overPrompt && !l1.pillOverMore, `${Math.round(l1.panel.r - l1.panel.l)} px wide of ${l1.w}, down to ${Math.round(l1.bottom)} px`);
    if (phone) C('on a phone the stick and the run button go, and Leave is a pill', s1.mode === 'bocce' && !l1.stick && !l1.run && s1.pills.join() === 'Leave' && l1.small >= 36, `mode ${s1.mode}; pills: ${s1.pills.join(', ')} (${Math.round(l1.small)} px)`);
    else C('F leaves, and the pointer is a crosshair', /<kbd>F<\/kbd> Leave/.test(s1.prompt) && s1.cursor === 'crosshair', `prompt "${s1.prompt.replace(/<[^>]+>/g, '')}"`);
    const hand = await H(() => __b.inHand());
    C('the pallino is in your hand', hand.k === 0 && hand.d < 0.2 && hand.up > 0.5 && hand.up < 1.3 && hand.away < 0.9, `${r2(hand.d * 100)} cm from the hand bone, ${r2(hand.up)} m up`);
    const view = await H(([A, near, farS]) => { const p = game.bocce.play, c = p.c.court, y = p.c.y; return [c.world(0.3, 0), c.world(near, 0), c.world(farS, 0)].map(([x, z]) => __b.screen(x, y, z)); }, [A, PALLINO.near, s1.len - PALLINO.far]);
    C('you can see where the pallino may go, from the nearest place to the furthest', view.every(([x, y, z]) => x > 0 && x < K.w && y > l1.bottom && y < K.h && z < 1), view.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`).join(' → '));
    await shot('38-bocce-pallino');

    // A tap isn't a throw.
    const mid = await H(() => { const p = game.bocce.play, [x, z] = p.c.court.world(14, -0.2); return __b.screen(x, p.c.y, z); });
    if (phone) await page.touchscreen.tap(at[0], at[1]); else { await page.mouse.move(mid[0], mid[1], { steps: 3 }); await page.mouse.down(); await sleep(60); await page.mouse.up(); }
    await sleep(500);
    const tapped = await st();
    C(`a ${phone ? 'tap' : 'click'} doesn't throw anything: it has to be held`, tapped.phase === 'aim' && tapped.throws === 0 && !tapped.balls[0].live);

    // ------------------------------------------------------------ the pallino
    const pal = await throwIt({ to: 14.5, during: async () => { await sleep(900); await shot('39-bocce-pallino-ring'); } });
    C('hold, and a ring runs out along the line; let go and the pallino is thrown to where the ring was', pal.ok && pal.thrown === 0 && pal.last && pal.drawn < 0.45 && pal.off < 0.06, pal.ok ? `meant ${r2(pal.want)} m (the release took ${Math.round(pal.took)} ms to arrive): it stopped ${r2(pal.drawn * 100)} cm from the last ring drawn (a frame or two before the hand let go), ${r2(pal.off * 100)} cm from where the throw was for (${r2(pal.shot.d)} m)` : pal.why);
    const calls = await drawn();
    C('three draw calls for all of it', calls.total <= 3.01 || calls.each.every((v) => v <= 2.01), `the balls ${calls.each[0]}, their patches ${calls.each[1]}, the marks ${calls.each[2]}, of ${calls.calls} in the frame`);
    C('it lies where a frame can be played round it', pal.ok && pal.b.s >= PALLINO.near - 0.01 && pal.b.s <= s1.len - PALLINO.far + 0.01 && pal.b.live, pal.ok && `${r2(pal.b.s)} m down a ${r2(s1.len)} m court, ${r2(pal.b.t)} m off the middle`);
    const ph1 = await H(() => __b.phases.slice());
    C('the throw goes hold → swing → roll → still', ['aim', 'charge', 'swing', 'roll', 'settle'].every((p) => ph1.includes(p)) && ph1.indexOf('charge') < ph1.indexOf('swing') && ph1.indexOf('swing') < ph1.indexOf('roll'), ph1.join(' → '));

    // ------------------------------------------------------------ aiming, and your first ball
    const b1s = await until((q) => q.phase === 'aim' && q.what === 'ball', 8000);
    C('then your first ball, and you start out pointed at the pallino', !!b1s && b1s.turn === 0 && b1s.panel.turn === 'Your throw' && (() => { const [fs, ft] = from(b1s.aim), j = b1s.balls[0]; return Math.abs(Math.atan2(j.t - ft, j.s - fs) - b1s.aim) < 0.003; })(), b1s && `aim ${r3(b1s.aim)} rad`);
    await sleep(2600); // (the camera comes round to the head of the game)
    const seen = await H(() => { const p = game.bocce.play, j = p.jack; return __b.screen(j.x, p.c.y + j.r, j.z); });
    const l2 = await layout();
    C('the camera goes to the pallino, in the clear below the scoreboard', seen[0] > K.w * 0.2 && seen[0] < K.w * 0.8 && seen[1] > l2.bottom + 20 && seen[1] < K.h * 0.85 && seen[2] < 1, `the pallino at ${Math.round(seen[0])},${Math.round(seen[1])} of ${K.w}×${K.h}; the scoreboard ends at ${Math.round(l2.bottom)}`);
    let b1;
    if (phone) {
      // A finger: slide right and the throw goes right, by so much a pixel; slide back and it comes back.
      let mid = null, back = null;
      b1 = await throwIt({ rel: -1, during: async (s0) => { await sleep(350); for (let i = 1; i <= 8; i++) { await S.touch('touchMove', [[at[0] + i * 10, at[1], 1]]); await sleep(25); } await sleep(120); mid = await st(); await until((q) => q.ringD !== null && q.ringD > q.range[1] - 9.5 && q.ringD < q.range[1] - 7.5, 9000); await shot('40-bocce-aim'); for (let i = 7; i >= 0; i--) { await S.touch('touchMove', [[at[0] + i * 10, at[1], 1]]); await sleep(25); } await sleep(120); back = await st(); } });
      C('slide the finger and the line turns with it; slide back and it\'s back', mid && back && Math.abs(mid.aim - (b1s.aim - 80 * SLIDE)) < 0.004 && Math.abs(back.aim - b1s.aim) < 0.002 && mid.phase === 'charge', mid && `80 px to the right turned it ${r3(b1s.aim - mid.aim)} rad to the right (${r2((b1s.aim - mid.aim) * 15 * 100)} cm at 15 m); back to within ${r3(Math.abs(back.aim - b1s.aim))}`);
    } else {
      // The mouse: the line runs to whatever it points at.
      const pts = [];
      for (const [ds, dt] of [[0.4, 0.9], [-1.5, -0.7], [0, 0]]) {
        const scr = await H(([ds, dt]) => { const p = game.bocce.play, c = p.c.court, [s, t] = c.local(p.jack.x, p.jack.z), [x, z] = c.world(s + ds, t + dt); return __b.screen(x, p.c.y, z); }, [ds, dt]);
        await page.mouse.move(scr[0], scr[1], { steps: 5 });
        await sleep(120);
        const got = await H(([cx, cy]) => { const p = game.bocce.play; return { under: __b.under(cx, cy), a: p.aim.a }; }, scr);
        const [fs, ft] = from(got.a), miss = Math.abs(-(got.under[0] - fs) * Math.sin(got.a) + (got.under[1] - ft) * Math.cos(got.a));
        pts.push({ miss, a: got.a });
      }
      C('point with the mouse and the line runs to what it points at', pts.every((p) => p.miss < 0.04) && Math.abs(pts[0].a - pts[1].a) > 0.05, pts.map((p) => `${r3(p.a)} rad, ${r2(p.miss * 100)} cm off the pointer`).join('; '));
      const a0 = (await st()).aim;
      await page.keyboard.down('KeyA'); await sleep(450); await page.keyboard.up('KeyA'); await sleep(80);
      const aL = (await st()).aim;
      await page.keyboard.down('KeyD'); await sleep(450); await page.keyboard.up('KeyD'); await sleep(80);
      const aR = (await st()).aim;
      await page.keyboard.down('ArrowRight'); await sleep(300); await page.keyboard.up('ArrowRight'); await sleep(80);
      const aR2 = (await st()).aim;
      C('A / D (and the arrows) turn it too, finely', aL > a0 + 0.01 && aL < a0 + 0.2 && aR < aL - 0.01 && aR2 < aR - 0.005, `A: +${r3(aL - a0)} rad in 0.45 s, D: ${r3(aR - aL)}, →: ${r3(aR2 - aR)}`);
      // Back onto the pallino, and throw with the button.
      const scr = await H(() => { const p = game.bocce.play; return __b.screen(p.jack.x, p.c.y, p.jack.z); });
      await page.mouse.move(scr[0], scr[1], { steps: 4 });
      await sleep(100);
      b1 = await throwIt({ rel: -1, during: async () => { await until((q) => q.ringD !== null && q.ringD > q.range[1] - 9.5 && q.ringD < q.range[1] - 7.5, 9000); await shot('40-bocce-aim'); } });
    }
    C('your ball goes where the ring was, short of the pallino as meant', b1.ok && b1.thrown >= 1 && b1.thrown <= EACH && b1.drawn < 0.45 && b1.off < 0.06 && !b1.knocked && Math.abs(b1.shot.d - b1.want) < 0.8, b1.ok ? `meant ${r2(b1.want)} m (the pallino is ${r2(b1.dj)} m off; the release took ${Math.round(b1.took)} ms to arrive): it stopped ${r2(b1.drawn * 100)} cm from the last ring drawn, ${r2(b1.off * 100)} cm from where the throw was for (${r2(b1.shot.d)} m)` : b1.why);
    const flew = await H(() => ({ high: __b.high, lands: __b.events.filter((e) => e.type === 'land').length }));
    C('it\'s lobbed a little, lands, and rolls the rest', flew.high > 0.2 && flew.high < 0.8 && flew.lands >= 2, `${r2(flew.high)} m up at most; ${flew.lands} landings heard so far`);

    // ------------------------------------------------------------ the computer's turn, and the rest of the frame
    const think = await until((q) => q.turn === 1 && (q.phase === 'think' || q.phase === 'show'), 8000);
    C('you\'re closest, so the computer throws: the board says so', !!think && think.panel.turn === 'The computer’s throw' && /You’re closest/.test(think.panel.hint) && think.panel.them.on && !think.panel.you.on && think.panel.you.pips === EACH - 1 && think.left[0] === EACH - 1, think && `"${think.panel.turn}" — "${think.panel.hint}"; your dots ${think.panel.you.pips}, its ${think.panel.them.pips}`);
    const show = await until((q) => q.phase === 'show' && q.t > 0.55, 8000);
    if (show) await shot('41-bocce-computer-aims');
    C('it shows where it\'s throwing before it throws', !!show && show.ringD !== null && show.guide > 6 && Math.abs(show.aim) <= AIM + 1e-6, show && `ring ${r2(show.ringD)} m out, ${r3(show.aim)} rad`);
    let chased = false;
    const frame1 = await playFrame([
      // Through the pallino's line, hard: something gets knocked.
      async () => throwIt({ rel: 1.6 }),
      // As far left as it'll turn, into the side board.
      async () => {
        if (phone) return throwIt({ to: 99, during: async () => { await sleep(300); for (let i = 1; i <= 12; i++) { await S.touch('touchMove', [[at[0] - i * 30, at[1], 1]]); await sleep(20); } await sleep(150); } });
        await page.keyboard.down('KeyA'); await sleep(2100); await page.keyboard.up('KeyA');
        return throwIt({ to: 99, key: true });
      },
      async () => throwIt({ rel: -0.25, key: !phone }),
    ], { each: async (s) => { if (!chased && s.phase === 'think') { chased = true; const r = await until((q) => q.phase === 'roll' && q.t > 0.8, 9000); if (r) await shot('42-bocce-ball-rolling'); } } });
    const hit = frame1.my[0], bank = frame1.my[1], draw = frame1.my[2];
    if (hit) C('a ball thrown hard through the pallino\'s line knocks what\'s there', hit.ok && hit.events.some((e) => e.type === 'clack') && (() => { const moved = hit.after.balls.filter((b, i) => i !== hit.thrown && hit.before.balls[i].live && Math.hypot(b.s - hit.before.balls[i].s, b.t - hit.before.balls[i].t) > 0.05); return moved.length > 0; })(), hit.ok ? `${hit.events.filter((e) => e.type === 'clack').length} knock(s), the hardest at ${r2(Math.max(0, ...hit.events.filter((e) => e.type === 'clack').map((e) => e.speed)))} m/s; ${hit.after.balls.filter((b, i) => i !== hit.thrown && hit.before.balls[i].live && Math.hypot(b.s - hit.before.balls[i].s, b.t - hit.before.balls[i].t) > 0.05).length} ball(s) moved` : hit.why);
    else C('a ball thrown hard through the pallino\'s line knocks what\'s there', false, 'you never got a second throw');
    if (bank) C('thrown wide, it comes off the side board and stays in', bank.ok && Math.abs(bank.shot.a) > AIM - 0.02 && bank.events.some((e) => e.type === 'board'), bank.ok ? `aimed ${r3(bank.shot.a)} rad (the most is ${AIM}); ${bank.events.filter((e) => e.type === 'board').length} board(s), the first at ${r2(bank.events.find((e) => e.type === 'board')?.speed ?? 0)} m/s; it stopped ${r2(bank.b.s)} m down, ${r2(bank.b.t)} across` : bank.why);
    else note(name, 'no third throw of yours this frame (the board check runs when there is one)');
    const outs = await H(() => ({ out: __b.out, at: __b.outAt, maxAim: __b.maxAim, frames: __b.frames }));
    C('no ball was ever outside the boards', outs.out === 0, `${outs.frames} frames watched; outside in ${outs.out}${outs.at.length ? ` ${JSON.stringify(outs.at)}` : ''}`);
    C('the aim never turns past its stops', outs.maxAim <= AIM + 1e-9, `${r3(outs.maxAim)} rad at most`);
    C('each throw went to the side that wasn\'t closest (or the only one with balls left)', !frame1.stuck && frame1.wrong.length === 0 && frame1.order.length >= 6, `order ${frame1.order.map((s) => 'YC'[s]).join('')}${frame1.wrong.length ? ` wrong: ${JSON.stringify(frame1.wrong)}` : ''}`);
    C('nothing came to rest inside anything else', frame1.overlaps === 0);
    C('the board follows it: whose throw, who\'s closest, the balls left', frame1.said.every(([turn, text, hint, lead, youOn, themOn, yp, tp, left]) => (turn === 0 ? text === 'Your throw' && youOn && !themOn : text === 'The computer’s throw' && themOn && !youOn) && (lead < 0 ? !/closest/.test(hint) : lead === 0 ? /You’re closest/.test(hint) : /The computer’s closest/.test(hint)) && yp === left[0] && tp === left[1]), `${frame1.said.length} throws checked`);
    // The frame's end.
    const end1 = frame1.end;
    const tally = end1 && closest(end1.balls);
    const said = end1?.panel.turn ?? '';
    C('when the balls are all thrown the frame is scored: a point for each ball closer than the other side\'s best', !!end1 && end1.left.join() === '0,0' && end1.throws === 9 && end1.score[0] === (tally.lead === 0 ? tally.points : 0) && end1.score[1] === (tally.lead === 1 ? tally.points : 0) && (tally.lead < 0 ? said === 'No score' : said === (tally.lead === 0 ? `You score ${tally.points}` : `The computer scores ${tally.points}`)), end1 && `"${said}" — "${end1.panel.hint}": nearest balls ${tally.near.map((v) => `${r2(v)} m`).join(' and ')}`);
    await sleep(500);
    const end1b = await st();
    C('the scoreboard shows it', end1b.panel && end1b.panel.you.sc === end1b.score[0] && end1b.panel.them.sc === end1b.score[1] && end1b.panel.you.pips === 0 && end1b.panel.them.pips === 0 && end1b.guide >= 6 * (1 + tally.points), end1b.panel && `${end1b.panel.you.sc} – ${end1b.panel.them.sc}; a ring round each of the ${tally.points} that counted`);
    const clear = await H(() => { const p = game.bocce.play, r = game.bocce.panel.getBoundingClientRect(); return { bottom: r.bottom, balls: p.balls.filter((b) => b.live).map((b) => __b.screen(b.x, p.c.y + b.r, b.z)) }; });
    const inView = clear.balls.filter(([x, y]) => x > 0 && x < K.w && y > 0 && y < K.h);
    C('it\'s said on the scoreboard, clear of the balls', /^(You score|The computer scores|No score)/.test(end1b.panel.turn) && end1b.msg === null && inView.length >= 3 && inView.every(([, y]) => y > clear.bottom + 4), `${inView.length} of ${clear.balls.length} balls in view, the highest at ${Math.round(Math.min(...inView.map(([, y]) => y)))} px; the scoreboard ends at ${Math.round(clear.bottom)}`);
    await shot('43-bocce-frame-scored');

    // What it cost.
    const rec = await recStop();
    const cost = await H(() => { __b.costOn = false; const c = __b.cost.slice().sort((a, b) => a - b); return { n: c.length, mean: c.reduce((a, b) => a + b, 0) / Math.max(1, c.length), p95: c[Math.floor(c.length * 0.95)] ?? 0, max: c.at(-1) ?? 0 }; });
    note(name, `the first frame${phone ? ` (CPU ×${CPU})` : ''}: mean ${rec.mean} ms, median ${rec.p50}, p95 ${rec.p95}, p99 ${rec.p99}, longest ${rec.max}; ${rec.over50} of ${rec.n} over 50 ms; most draw calls ${rec.calls}`);
    C(`a frame of bocce costs no more than standing by the court${phone ? ` (CPU ×${CPU})` : ''}`, rec.mean <= base.mean * 1.12 + 0.6 && rec.p95 <= base.p95 * 1.15 + 2, `standing: mean ${base.mean} ms, p95 ${base.p95}, longest ${base.max} → playing: mean ${rec.mean} ms, p95 ${rec.p95}, longest ${rec.max}`);
    C('no long frames: not at the first throw, not while the computer thinks', rec.max <= Math.max(base.max * 1.6, base.max + 30), `longest ${rec.max} ms (standing there, the longest was ${base.max}); ${rec.over50} of ${rec.n} over 50 ms`);
    C('the game\'s own work is a small part of a frame', cost.mean < (phone ? 1.2 : 0.4) && cost.p95 < (phone ? 4 : 1.5), `mean ${r2(cost.mean)} ms, p95 ${r2(cost.p95)}, most ${r2(cost.max)} over ${cost.n} frames (the computer's thinking included)`);
    const lull = await H(() => game.backstage?._turn?.());
    C('the street doesn\'t take the game for a lull to build in', lull === 0 || lull === undefined, `backstage turn ${lull}`);
    if (phone) { await S.throttle(1); lag = 60; }

    // ------------------------------------------------------------ the next frame: who throws, a tap to get on with it
    if (phone) await page.touchscreen.tap(at[0], at[1]); else await page.keyboard.press('Space');
    const f2 = await until((q) => q.frame === 2 && (q.phase === 'aim' || q.phase === 'think'), 2500);
    const due = tally.lead < 0 ? 0 : tally.lead;
    C(`a ${phone ? 'tap' : 'press of Space'} gets on with the next frame, and whoever scored throws the pallino`, !!f2 && f2.what === 'pallino' && f2.turn === due && f2.left.join() === '4,4' && f2.balls.every((b) => !b.live) && f2.panel.you.pips === EACH && f2.panel.turn === (due === 0 ? 'Throw the pallino' : 'The computer throws the pallino') && f2.msg === null && new RegExp(phone ? '^Tap for the next frame' : '^Space for the next frame').test(end1b.panel.hint), f2 && `frame ${f2.frame}: "${f2.panel.turn}"`);
    const mine2 = await until((q) => q.phase === 'aim' && q.turn === 0, 40000);
    if (!mine2) throw new Error('never got a throw in the second frame');

    // How good the computer is: the same setting as at the table.
    if (phone) {
      await S.tap('.tc-more');
      await sleep(350);
      const row = await H(() => { const r = document.querySelector('.tc-sheet [data-is=level]'); return { open: !document.querySelector('.tc-sheet').hidden, shown: !!r && !r.hidden && !!r.offsetParent, on: r?.querySelector('.on')?.dataset.level }; });
      await S.tap('.tc-sheet [data-level=hard]');
      await sleep(200);
      const hard = await st();
      await shot('44-bocce-options');
      await S.tap('.tc-sheet .close');
      await sleep(300);
      const shut = await st();
      C('the options sheet offers Easy / Medium / Hard during a game, and choosing doesn\'t throw anything', row.open && row.shown && row.on === 'medium' && hard.level === 'hard' && shut.phase === 'aim' && shut.throws === mine2.throws, `was ${row.on}, now ${hard.level}`);
      await H(() => game.setDifficulty?.('medium') ?? (game.difficulty = 'medium'));
    } else {
      await page.keyboard.press('Digit3'); await sleep(120);
      const hard = (await st()).level;
      await page.keyboard.press('Digit1'); await sleep(120);
      const easy = (await st()).level;
      await page.keyboard.press('Digit2'); await sleep(120);
      C('1 / 2 / 3 set how good the computer is, as at the table', hard === 'hard' && easy === 'easy' && (await st()).level === 'medium', `${hard}, ${easy}, medium`);
    }

    // Sound effects off: nothing's heard.
    const n0 = await H(() => __b.spy());
    await page.keyboard.press('KeyM'); // (the Sound effects switch is this key: ui/TouchControls.js)
    await sleep(150);
    const quiet = await throwIt(mine2.what === 'pallino' ? { to: 13 } : { rel: -0.4 });
    const heardMuted = (await H(() => __b.spy())) - n0, wasMuted = (await st()).muted;
    await page.keyboard.press('KeyM');
    await sleep(150);
    const heard1 = await H(() => __b.spy());
    C('Sound effects off: a throw makes no sound; on, it does', quiet.ok && wasMuted && heardMuted === 0 && n0 > 8 && !(await st()).muted, `${n0} sounds started in the first frame; ${heardMuted} with the switch off`);

    // Turning the phone over in the middle of a game.
    if (phone) {
      const mine3 = await until((q) => q.phase === 'aim' && q.turn === 0 && q.what === 'ball', 45000);
      if (mine3) {
        const other = kind === 'portrait' ? KINDS.landscape : KINDS.portrait;
        await page.setViewportSize({ width: other.w, height: other.h });
        await sleep(2600);
        const t = await st(), lt = await layout();
        const j = await H(() => { const p = game.bocce.play, j = p.jack; return __b.screen(j.x, p.c.y + j.r, j.z); });
        await shot(`45-bocce-turned-${other.w}x${other.h}`);
        C('turn the phone over mid-game: the game goes on, the scoreboard fits, the pallino is still in view', t.phase === 'aim' && t.mode === 'bocce' && lt.inside && !lt.overPills && !lt.overMore && j[0] > lt.w * 0.15 && j[0] < lt.w * 0.85 && j[1] > lt.bottom + 10 && j[1] < lt.h * 0.9, `${lt.w}×${lt.h}: the scoreboard ${Math.round(lt.panel.r - lt.panel.l)} px wide down to ${Math.round(lt.bottom)}; the pallino at ${Math.round(j[0])},${Math.round(j[1])}`);
        await page.setViewportSize({ width: K.w, height: K.h });
        await sleep(1500);
      } else C('turn the phone over mid-game: the game goes on, the scoreboard fits, the pallino is still in view', false, 'never got another throw');
    }

    // ------------------------------------------------------------ leaving
    // In the middle of a hold: the hold is dropped, nothing's thrown.
    const mine4 = await until((q) => q.phase === 'aim' && q.turn === 0, 45000);
    if (!mine4) throw new Error('never got a throw to leave from');
    const before = await st();
    if (phone) {
      const pill = await page.locator('.tc-actions .tc-chip', { hasText: 'Leave' }).first().boundingBox();
      await S.touch('touchStart', [[at[0], at[1], 1]]);
      await sleep(600);
      const held = await st();
      await S.touch('touchStart', [[at[0], at[1], 1], [pill.x + pill.width / 2, pill.y + pill.height / 2, 2]]);
      await sleep(60);
      await S.touch('touchEnd', [[at[0], at[1], 1]]);
      await sleep(250);
      await S.touch('touchEnd', []);
      C('(the hold was on when Leave was pressed)', held.phase === 'charge' && held.ringD !== null, `ring at ${r2(held.ringD ?? 0)} m`);
    } else {
      await page.mouse.move(at[0], at[1]);
      await page.mouse.down();
      await sleep(600);
      const held = await st();
      await page.keyboard.press('KeyF');
      await sleep(250);
      await page.mouse.up();
      C('(the hold was on when F was pressed)', held.phase === 'charge' && held.ringD !== null, `ring at ${r2(held.ringD ?? 0)} m`);
    }
    const gone = await until((q) => q.phase === null, 8000);
    await sleep(900);
    const back = await st(), l3 = phone ? await layout() : null, rack1 = await H(() => __b.inst());
    C('Leave, even mid-hold, throws nothing and puts you back exactly where you stood, facing as you were', !!gone && Math.hypot(back.x - where.x, back.z - where.z) < 0.005 && Math.abs(wrap(back.yaw - where.yaw)) < 0.01 && Math.abs(wrap(back.camYaw - where.camYaw)) < 1e-6 && Math.abs(back.pitch - where.pitch) < 1e-6 && Math.abs(back.dist - where.dist) < 1e-6, `${r2(Math.hypot(back.x - where.x, back.z - where.z) * 1000)} mm from where you stood; heading off by ${r3(Math.abs(wrap(back.yaw - where.yaw)))} rad; camera as it was`);
    C('you\'re walking again: no scoreboard, no marks, the balls back on the rack, the game on offer again', !back.cine && !back.panel && !back.seated && back.guide === 0 && back.msg === null && /Play bocce/.test(back.prompt) && rack1.every((p, i) => p.every((v, k) => Math.abs(v - rack0[i][k]) < 1e-3)) && (phone ? back.mode === 'walk' && l3.stick && back.pills.includes('Play bocce') : back.cursor === 'grab'), phone ? `mode ${back.mode}; pills: ${back.pills.join(', ')}` : `prompt "${back.prompt.replace(/<[^>]+>/g, '')}"`);
    const jump = await H(() => __b.jump);
    C('the camera glides in and out of the game: no jump', jump.enter < 0.9 && jump.leave < 0.9 && jump.after < 0.9, `most in a frame: ${r2(jump.enter)} m going in, ${r2(jump.leave)} m coming out, ${r2(jump.after)} m once you're walking`);
    await shot('46-bocce-left');
    await pad.push(-1, 0); await sleep(1900); await pad.release(); await sleep(300); // (turning right round takes most of a second, game or no game)
    const stepped = await st();
    C('and the stick (or the keys) walk you off', Math.hypot(stepped.x - back.x, stepped.z - back.z) > 0.5 && stepped.phase === null, `${r2(Math.hypot(stepped.x - back.x, stepped.z - back.z))} m`);

    // ------------------------------------------------------------ the other court
    const walkB = await goTo(B.spot[0] + 0.7, B.spot[1], { stop: 0.5 });
    await pad.release();
    await sleep(600);
    const nearB = await st();
    await act('Play bocce');
    const onB = await until((q) => q.phase === 'aim', 8000);
    C('the other court plays too', walkB.ok && /Play bocce/.test(nearB.prompt) && !!onB && onB.court === 1 && Math.hypot(onB.x - B.stand[0], onB.z - B.stand[1]) < 0.02 && onB.score.join() === '0,0' && onB.frame === 1, onB && `court ${onB.court + 1}, ${r2(onB.len)} m; a fresh game, ${onB.score.join(' – ')}`);

    let wide;
    if (phone) wide = await throwIt({ to: 99, during: async () => { await sleep(300); for (let i = 1; i <= 12; i++) { await S.touch('touchMove', [[at[0] - i * 30, at[1], 1]]); await sleep(20); } await sleep(150); } });
    else { await page.keyboard.down('KeyA'); await sleep(2100); await page.keyboard.up('KeyA'); wide = await throwIt({ to: 99, key: true }); }
    const room = wide.ok ? await H((s) => game.bocce.play.c.court.span(s, 0), wide.b.s) : [0, 0];
    C('a pallino sent wide and long still comes to lie where a frame can be played round it, and the ring showed that', wide.ok && Math.abs(wide.shot.a) > AIM - 0.02 && wide.b.s >= PALLINO.near - 0.01 && wide.b.s <= onB.len - PALLINO.far + 0.01 && wide.b.t <= room[1] - PALLINO.side + 0.01 && wide.b.t >= room[0] + PALLINO.side - 0.01 && wide.drawn < 0.45 && wide.off > 0.5, wide.ok ? `aimed ${r3(wide.shot.a)} rad for ${r2(wide.shot.d)} m, which is ${r2(wide.off)} m from where it may lie: it stopped ${r2(wide.b.s)} m down, ${r2(wide.b.t)} across (the boards are at ${room.map(r2).join(' and ')}), ${r2(wide.drawn * 100)} cm from the last ring drawn` : wide.why);

    // ------------------------------------------------------------ the end of a game
    await page.evaluate((n) => { game.bocce.play.score = [n, n]; }, TO - 1);
    await H(() => { __b.out = 0; __b.outAt = []; });
    let last = null, frames = 0;
    for (; frames < 4; frames++) {
      const first = await until((q) => q.phase === 'aim' || q.phase === 'think', 8000);
      if (!first) break;
      const fr = await playFrame([async (s) => throwIt(s.what === 'pallino' ? { to: 13 + frames } : { rel: -0.2 })]);
      if (frames === 0 && wide.ok && fr.order[0] !== 0) note(name, 'the first frame here began with your pallino already down');
      last = fr;
      if (fr.stuck || fr.end?.phase === 'over') break;
      if (phone) await page.touchscreen.tap(at[0], at[1]); else await page.keyboard.press('Space');
    }
    const over = last?.end?.phase === 'over' ? await until((q) => q.phase === 'over' && q.t > 1.2, 5000) : null;
    const t2 = over && closest(over.balls);
    C('first to seven wins: the game says who, and offers another', !!over && Math.max(...over.score) >= TO && over.score[t2.lead] === TO - 1 + t2.points && over.panel.turn === (over.score[0] > over.score[1] ? 'You win!' : 'The computer wins') && over.panel.hint === (phone ? 'Tap to play again' : 'Space to play again') && over.msg === null && over.panel.you.sc === over.score[0] && over.panel.them.sc === over.score[1] && over.games === 1 && over.won === (over.score[0] > over.score[1] ? 1 : 0) && /<kbd>Space<\/kbd> Play again/.test(over.prompt) && /<kbd>F<\/kbd> Leave/.test(over.prompt), over ? `"${over.panel.turn}" ${over.score.join(' – ')} — "${over.panel.hint}" (from 6 – 6, after ${frames + 1} frame(s))` : `no end: ${JSON.stringify(last?.stuck ?? last?.end?.phase)}`);
    if (over) {
      await shot('47-bocce-game-over');
      if (phone) { const l = await layout(); C('Play again and Leave are both pills, apart and on the screen', over.pills.slice().sort().join() === 'Leave,Play again' && l.small >= 36 && l.inside && !l.pillsEach && !l.overPills && !l.pillOverMore, `pills: ${over.pills.join(', ')}`); }
      await act('Play again');
      const again = await until((q) => q.phase === 'aim' && q.frame === 1 && q.panel.turn === 'Throw the pallino', 3000);
      C('Play again starts afresh: nothing each, your pallino', !!again && again.score.join() === '0,0' && again.what === 'pallino' && again.turn === 0 && again.msg === null && again.panel.you.sc === 0 && again.panel.them.sc === 0 && again.balls.every((b) => !b.live), again && `${again.score.join(' – ')}, "${again.panel.turn}"`);
    }
    const outs2 = await H(() => ({ out: __b.out, at: __b.outAt }));
    C('still no ball outside the boards', outs2.out === 0, `${outs2.out}${outs2.at.length ? ` ${JSON.stringify(outs2.at)}` : ''}`);

    // Low / Auto / High.
    const fit = async (q) => { await page.evaluate((q) => game.setQuality(q), q); await sleep(700); return H(() => ({ tris: game.bocce.mesh.geometry.index.count / 3, fitted: game.bocce._fitted, playing: !!game.bocce.play })); };
    const low = await fit('low'), high = await fit('high'), auto = await fit('auto');
    C('Low / Auto / High: plainer balls on Low, and the game goes on', low.tris < high.tris && low.fitted === 'low' && high.fitted === 'high' && [low, high, auto].every((q) => q.playing), `${low.tris} triangles a ball on Low, ${high.tris} on High`);

    // Something else takes you away (the match starts, the street's left): the game's put away.
    await H(() => { game.explore.cinematic = null; });
    await sleep(400);
    const dropped = await st();
    C('if something else takes you away mid-game, it\'s all put away', dropped.phase === null && !dropped.panel && !dropped.seated && dropped.guide === 0 && !dropped.cine);
    if (FULL) await fullGame();
    C('no errors on the page', S.errors.length === 0, S.errors.slice(0, 3).join(' | '));
  } catch (e) {
    if (e !== DONE) { C('the run finished', false, String(e?.stack ?? e).slice(0, 600)); await page.screenshot({ path: `shots/fail-${kind}.png` }).catch(() => {}); }
  }
  await S.throttle(1).catch(() => {});
  await S.ctx.close();
}
await browser.close();
const bad = results.filter((r) => !r.ok);
console.log(`\n${results.length - bad.length} passed, ${bad.length} failed`);
process.exit(bad.length ? 1 : 0);
