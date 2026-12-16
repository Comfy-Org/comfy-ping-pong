// Bocce without the picture: the court, the roll, the knocks, the score and the computer. node tests/bocce-physics-test.mjs
import * as P from '../src/game/BoccePhysics.js';
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (label, ok, detail = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} [physics] ${label}${detail ? ` — ${detail}` : ''}`); };
const r2 = (v) => Math.round(v * 100) / 100;
// The courts as the street lays them out (read from the source, so a change there is a change here).
const src = readFileSync(new URL('../src/world/MarketApproach.js', import.meta.url), 'utf8');
const OUT = eval(src.slice(src.indexOf('[', src.indexOf('export const courts')), src.indexOf('];', src.indexOf('export const courts')) + 1));
const courts = OUT.flatMap((o) => [new P.Court(o, 0), new P.Court(o, 1)]);
check('two courts, each about 29 m by 5 m, the same from either end', OUT.length === 2 && courts.every((c) => c.length > 27 && c.length < 30 && c.span(c.length / 2)[1] - c.span(c.length / 2)[0] > 4.5 && c.span(c.length / 2)[1] - c.span(c.length / 2)[0] < 6) && Math.abs(courts[0].length - courts[1].length) < 0.05, courts.map((c) => `${r2(c.length)} × ${r2(c.span(c.length / 2)[1] - c.span(c.length / 2)[0])}`).join(', '));
const c = courts[1];
check('court coordinates go there and back', [[0, 0], [3, 1], [20, -2]].every(([s, t]) => { const [x, z] = c.world(s, t), [s2, t2] = c.local(x, z); return Math.hypot(s - s2, t - t2) < 1e-9; }) && c.holds(...c.world(1, 0)) && !c.holds(...c.world(-0.2, 0)) && !c.holds(...c.world(5, 4)));
// How hard to throw.
const worst = Math.max(...Array.from({ length: 51 }, (_, i) => 2 + i * 0.5).map((d) => Math.abs(P.rollOut(P.speedFor(d)) - d)));
check('a throw for a distance stops at that distance (2…27 m)', worst < 0.01, `worst ${(worst * 100).toFixed(2)} cm`);
const worstJ = Math.max(...[9, 12, 18, 24].map((d) => Math.abs(P.rollOut(P.speedFor(d, P.JACK), P.JACK) - d)));
check('…and the pallino', worstJ < 0.01, `worst ${(worstJ * 100).toFixed(2)} cm`);
// One throw, watched step by step.
{
  const b = P.makeBall(0, 1), [x, z] = c.world(0.2, 0); P.launch(b, x, z, c.yaw, P.speedFor(18));
  let t = 0, last = Infinity, rose = 0, landed = 0, rolls = [], out = 0; const ev = [];
  while (P.step(c, [b], ev)) { t += P.STEP; const v = Math.hypot(b.vx, b.vz); if (b.y === 0 && b.vy === 0) { if (!landed) landed = t; rolls.push(v); if (v > last + 1e-9) rose++; last = v; } if (!c.holds(b.x, b.z, b.r - 1e-6)) out++; }
  const decel = (rolls[0] - rolls[240]) / (240 * P.STEP);
  const [s] = c.local(b.x, b.z);
  check('a ball thrown 18 m flies a little, lands, then rolls to a stop there', Math.abs(s - 18.2) < 0.02 && landed > 0.2 && landed < 0.9 && ev.filter((e) => e.type === 'land').length >= 1, `stopped at ${r2(s)} m after ${r2(t)} s; rolling from ${r2(landed)} s`);
  check('it takes about as long as a real one (4 to 7 s)', t > 4 && t < 7, `${r2(t)} s`);
  check('rolling, it only ever slows, at a steady rate', rose === 0 && Math.abs(decel - P.BALL.roll) < 0.02, `${r2(decel)} m/s² (never faster: ${rose === 0})`);
}
// Boards.
{
  const rng = P.random(11); let escaped = 0, overlap = 0, throws = 0, worstT = 0;
  for (const court of courts) for (let n = 0; n < 60; n++) {
    const balls = [P.makeBall(-1, 0)]; for (let i = 0; i < 8; i++) balls.push(P.makeBall(i % 2, i + 1));
    for (const b of balls.slice(0, 6)) { const s = 3 + rng() * (court.length - 4), [lo, hi] = court.span(s, 0.1); [b.x, b.z] = court.world(s, lo + rng() * (hi - lo)); b.live = true; }
    P.settle(court, balls.map((b) => (b.live ? ((b.moving = true), b) : b)), 3);
    for (const b of balls.slice(6)) { const [x, z] = court.world(0.2, (rng() - 0.5) * 0.4); P.launch(b, x, z, court.yaw + (rng() - 0.5), 2 + rng() * 12); throws++; let t = 0; while (P.step(court, balls) && t < 40) { t += P.STEP; for (const q of balls) if (q.live && !court.holds(q.x, q.z, q.r - 1e-4)) escaped++; } worstT = Math.max(worstT, t); }
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) if (balls[i].live && balls[j].live && Math.hypot(balls[i].x - balls[j].x, balls[i].z - balls[j].z) < balls[i].r + balls[j].r - 1e-3) overlap++;
  }
  check('nothing ever gets outside the boards, however hard it\'s thrown', escaped === 0, `${throws} throws at up to 14 m/s into courts with six balls lying about; ${escaped} steps outside`);
  check('everything comes to rest, with no two balls in the same place', worstT < 30 && overlap === 0, `longest ${r2(worstT)} s; overlapping pairs ${overlap}`);
}
// Knocks.
{
  const put = (b, s, t) => { [b.x, b.z] = c.world(s, t); b.live = true; return b; };
  const target = put(P.makeBall(1, 1), 12, 0), b = P.makeBall(0, 2), [x, z] = c.world(0.2, 0); P.launch(b, x, z, c.yaw, P.speedFor(17));
  const ev = []; let ke0 = 0, ke1 = 0, hit = null; while (P.step(c, [target, b], ev)) { const e = ev.find((q) => q.type === 'clack'); if (e && !hit) hit = { v: e.speed, tv: Math.hypot(target.vx, target.vz), bv: Math.hypot(b.vx, b.vz) }; }
  const [ts] = c.local(target.x, target.z), [bs] = c.local(b.x, b.z);
  check('a ball hit square on is knocked on, and the one that hit it all but stops', hit && ts > 13.5 && bs < 12.4 && bs > 11.6 && hit.tv > hit.v * 0.8 && hit.tv <= hit.v && hit.bv < hit.v * 0.2, hit && `hit at ${r2(hit.v)} m/s: the struck ball left at ${r2(hit.tv)}, the other kept ${r2(hit.bv)}; they stopped at ${r2(ts)} and ${r2(bs)} m`);
  const jack = put(P.makeBall(-1, 0), 12, 0), b2 = P.makeBall(0, 2); P.launch(b2, x, z, c.yaw, P.speedFor(13)); let jv = 0, bv = 0; const ev2 = []; while (P.step(c, [jack, b2], ev2)) { if (ev2.length && !jv) { jv = Math.hypot(jack.vx, jack.vz); bv = ev2.find((q) => q.type === 'clack')?.speed ?? 0; } }
  check('the little pallino flies off a ball faster than the ball came in', jv > bv * 1.3 && c.local(jack.x, jack.z)[0] > 13, `in at ${r2(bv)} m/s, the pallino off at ${r2(jv)}; it stopped at ${r2(c.local(jack.x, jack.z)[0])} m`);
  // Glancing blows, and what they do to the total.
  const rng = P.random(5); let gained = 0, n = 0;
  for (let i = 0; i < 200; i++) { const a = put(P.makeBall(0, 1), 10, 0), q = P.makeBall(1, 2); const off = (rng() - 0.5) * 0.2; [q.x, q.z] = c.world(9.7, off); Object.assign(q, { live: true, moving: true, vx: c.u[0] * (1 + rng() * 6), vz: c.u[1] * (1 + rng() * 6) }); const e0 = q.m * (q.vx ** 2 + q.vz ** 2); const ev3 = []; for (let k = 0; k < 20 && !ev3.length; k++) P.step(c, [a, q], ev3); if (!ev3.length) continue; n++; const e1 = q.m * (q.vx ** 2 + q.vz ** 2) + a.m * (a.vx ** 2 + a.vz ** 2); if (e1 > e0 * 1.0001) gained++; }
  check('a knock never adds speed out of nowhere', n > 100 && gained === 0, `${n} glancing and square hits, ${gained} with more energy after than before`);
}
// The score.
{
  const put = (side, s, t) => { const b = P.makeBall(side, 0); [b.x, b.z] = c.world(s, t); b.live = true; return b; };
  const jack = put(-1, 15, 0), balls = [jack, put(0, 15.3, 0), put(0, 14.5, 0.1), put(1, 15.9, 0), put(1, 13, 0), put(0, 17, 0)];
  const st = P.standing(balls, jack);
  check('the closest side scores a point for each ball nearer than the other side\'s best', st.lead === 0 && st.points === 2 && Math.abs(st.near[0] - 0.3) < 1e-6 && Math.abs(st.near[1] - 0.9) < 1e-6, `lead ${st.lead}, ${st.points} points, nearest ${st.near.map(r2)}`);
  const none = P.standing([jack, put(0, 15.5, 0), put(1, 14.5, 0)], jack);
  check('a dead heat scores nothing', none.lead === -1 && none.points === 0);
  check('whoever isn\'t closest throws next, until they have none left; then the frame\'s over', P.nextThrow(st, [2, 2], 0) === 1 && P.nextThrow(st, [2, 0], 1) === 0 && P.nextThrow({ lead: 1 }, [1, 3], 1) === 0 && P.nextThrow({ lead: 1 }, [0, 3], 1) === 1 && P.nextThrow(st, [0, 0], 0) === -1 && P.nextThrow({ lead: -1 }, [3, 4], 0) === 1);
}
// The computer.
{
  const put = (b, s, t) => { [b.x, b.z] = c.world(s, t); b.live = true; return b; };
  const jack = put(P.makeBall(-1, 0), 16, 0.5);
  const plan = new P.Plan(c, [jack], jack, 1, [0.3, 0], P.LEVELS.hard); const t0 = performance.now(); let runs = 1, worstRun = 0; for (;;) { const r0 = performance.now(); const done = plan.run(1.5); worstRun = Math.max(worstRun, performance.now() - r0); if (done) break; runs++; }
  const b = P.makeBall(1, 1), [x, z] = c.world(0.3, 0); P.launch(b, x, z, c.yaw + plan.best.a, P.speedFor(plan.best.d)); P.settle(c, [jack, b]);
  check('on an empty court the computer plans a throw that ends by the pallino', Math.hypot(b.x - jack.x, b.z - jack.z) < 0.35, `${r2(Math.hypot(b.x - jack.x, b.z - jack.z))} m from it (as planned, before its hand shakes)`);
  check('it makes up its mind a little at a time', worstRun < 12, `${plan._tries.length} throws tried in ${r2(performance.now() - t0)} ms, over ${runs} goes of at most ${r2(worstRun)} ms`);
  const blocker = put(P.makeBall(0, 2), 14.4, 0.44), plan2 = new P.Plan(c, [jack, blocker], jack, 1, [0.3, 0], P.LEVELS.hard); while (!plan2.run(5));
  const b2 = P.makeBall(1, 3); P.launch(b2, x, z, c.yaw + plan2.best.a, P.speedFor(plan2.best.d)); const bx = blocker.x, bz = blocker.z; P.settle(c, [jack, blocker, b2]); const st = P.standing([jack, blocker, b2], jack);
  check('with your ball in its way it finds a throw that leaves it closest', st.lead === 1, `a "${plan2.best.kind}": it ends ${r2(st.near[1])} m from the pallino, yours ${r2(st.near[0])} (yours moved ${r2(Math.hypot(blocker.x - bx, blocker.z - bz))} m)`);
  const rng = P.random(3); const sd = (lvl) => { let s = 0; for (let i = 0; i < 4000; i++) { const u = P.unsteady({ a: 0, d: 15 }, P.LEVELS[lvl], rng); s += (u.d - 15) ** 2 + (15 * u.a) ** 2; } return Math.sqrt(s / 4000); };
  const [e, m, h] = ['easy', 'medium', 'hard'].map(sd);
  check('easy, medium and hard are steadier in that order', e > m * 1.5 && m > h * 1.5, `off by ${r2(e)}, ${r2(m)} and ${r2(h)} m at 15 m`);
}
// Whole games, the computer against itself.
{
  const game = (levels, seed) => {
    const rng = P.random(seed), court = courts[seed % 2 ? 1 : 3], score = [0, 0]; let first = 0, frames = 0, throws = 0;
    while (Math.max(...score) < 7 && frames < 60) {
      frames++; const jack = P.makeBall(-1, 0), balls = [jack]; for (const s of [0, 1]) for (let k = 0; k < 4; k++) balls.push(P.makeBall(s, balls.length));
      const from = [0.3, 0], [x, z] = court.world(...from), pj = P.pallinoThrow(court, from, rng); P.launch(jack, x, z, court.yaw + pj.a, P.speedFor(pj.d, P.JACK)); P.settle(court, balls);
      const left = [4, 4]; let side = first, last = first, st = P.standing(balls, jack);
      for (;;) {
        const plan = new P.Plan(court, balls, jack, side, from, P.LEVELS[levels[side]]); while (!plan.run(50));
        const shot = P.unsteady(plan.best, P.LEVELS[levels[side]], rng), b = balls.find((q) => q.side === side && !q.live);
        P.launch(b, x, z, court.yaw + shot.a, P.speedFor(shot.d)); P.settle(court, balls); left[side]--; last = side; throws++;
        if (balls.some((q) => q.live && !court.holds(q.x, q.z, q.r - 1e-4))) return { bad: 'a ball left the court' };
        st = P.standing(balls, jack); side = P.nextThrow(st, left, last); if (side < 0) break;
      }
      if (st.lead >= 0) { score[st.lead] += st.points; first = st.lead; }
    }
    return { score, frames, throws };
  };
  const t0 = performance.now(); const even = Array.from({ length: 12 }, (_, i) => game(['medium', 'medium'], 100 + i)); const uneven = Array.from({ length: 24 }, (_, i) => game(i % 2 ? ['hard', 'easy'] : ['easy', 'hard'], 200 + i));
  const all = [...even, ...uneven];
  check('whole games play out to seven points', all.every((g) => !g.bad && Math.max(...g.score) >= 7 && Math.max(...g.score) <= 10 && g.frames < 40), `${all.length} games in ${Math.round(performance.now() - t0)} ms: ${Math.min(...all.map((g) => g.frames))}…${Math.max(...all.map((g) => g.frames))} frames, e.g. ${even.slice(0, 4).map((g) => g.score.join('–')).join(', ')}`);
  const hardWon = uneven.filter((g, i) => (i % 2 ? g.score[0] > g.score[1] : g.score[1] > g.score[0])).length;
  check('hard beats easy most of the time', hardWon >= 16, `${hardWon} of ${uneven.length}`);
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
