// The people on a city's sidewalks (src/cities/shared/npcs), in the real game: ?city=norfolk.
//
//   node tests/npcs-test.mjs [--url=…] [--only=norfolk,off] [--shots]
//
//   norfolk   they're there, on the sidewalks and walking, never more than the most, drawn in four
//             meshes with one material and no picture on it; cars stop for one in the road; the fixed
//             views are taken without them; the page has nothing to complain of
//   off       ?npcs=0 leaves them out
//
// What they do (each other, the kerb, the lights) is held to without a browser: tests/city-npcs.test.mjs.
// --shots saves a picture into --out (screenshots/).
import { launch, tally, arg, has, sleep, URL, OUT } from './env.mjs';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const only = arg('only', 'norfolk,off').split(',');
const SHOTS = has('shots');
if (SHOTS) mkdirSync(OUT, { recursive: true });
const { check, done } = tally();
const browser = await launch();

/** A fresh page at `query`, let into the street, with everything it says kept. */
async function street(query) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const said = { errors: [] };
  page.on('console', (m) => m.type() === 'error' && said.errors.push(m.text()));
  page.on('pageerror', (e) => said.errors.push(`${e.message}`));
  await page.goto(`${URL}${query}`);
  await page.waitForSelector('.lobby .card.menu');
  await page.click('[data-a=ai]');
  const got = await page
    .waitForFunction(() => window.game && !game.curtain && document.querySelector('.lobby').hidden && game.explore.active && !game.explore.cinematic && game.explore.world === 'lobby', null, { timeout: 120000 })
    .then(() => true, () => false);
  return { context, page, said, got };
}

/** Everyone there is, and what they're drawn with. */
const look = (page) =>
  page.evaluate(() => {
    const g = window.game;
    const st = g.explore.lobby;
    const p = st.pedestrians;
    if (!p) return null;
    const group = st.group.getObjectByName('pedestrians');
    const inRect = (x, z) => st.rects.some((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ);
    const inBox = (x, z, r) => st.colliders.some((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r);
    const cam = g.camera.position;
    const people = p.crowd.agents.filter((a) => a.active).map((a) => ({
      id: a.id, seed: a.seed, x: a.x, y: a.y, z: a.z, tier: a.tier, speed: a.speed,
      far: Math.hypot(a.x - cam.x, a.z - cam.z),
      ground: st.groundAt(a.x, a.z),
      onGround: inRect(a.x, a.z),
      inWall: a.tier < 2 && inBox(a.x, a.z, 0.1),
    }));
    return {
      stats: p.stats,
      people,
      meshes: group.children.map((m) => ({ name: m.name, instanced: !!m.isInstancedMesh, count: m.count, room: m.instanceMatrix.count, map: !!m.material.map, shadow: m.castShadow })),
      materials: new Set(group.children.map((m) => m.material.uuid)).size,
      shown: group.visible,
      textures: g.renderer.info.memory.textures,
    };
  });

if (only.includes('norfolk')) {
  const { context, page, said, got } = await street('?city=norfolk');
  check('[norfolk] you’re let into the street', got);
  if (got) {
    await sleep(2500);
    const a = await look(page);
    const s = a?.stats;
    check('[norfolk] there are people on the sidewalks: a few dozen, and never more than the most', !!a && s.people >= 20 && s.people <= s.max && s.max <= 64, a ? `${s.people} of ${s.max}, on ${Math.round(s.metres / 100) / 10} km of path in ${s.pieces} pieces` : 'none');
    if (a) {
      check('[norfolk] on Norfolk’s own map: thousands of metres of its footways, and the crossings of both of Saint Paul’s lanes', s.metres > 15000 && s.edges > 1000 && s.gates === 10 && s.obstacles > 5000, `${s.edges} stretches, ${s.gates} gates, ${s.obstacles} things to go round`);
      check('[norfolk] everyone is on ground you can walk on, at its height, and nobody near is in a wall', a.people.every((p) => p.onGround && Math.abs(p.y - p.ground) < 0.35 && !p.inWall), JSON.stringify(a.people.filter((p) => !p.onGround || Math.abs(p.y - p.ground) >= 0.35 || p.inWall).slice(0, 3)));
      check('[norfolk] kept only as far off as they can be seen, and nobody stood at your elbow as you arrived', a.people.every((p) => p.far < 330) && a.people.every((p) => p.far > 4), `${Math.round(Math.min(...a.people.map((p) => p.far)))}…${Math.round(Math.max(...a.people.map((p) => p.far)))} m`);
      check('[norfolk] drawn by how near they are: all of them in four instanced meshes, with one material and no picture on it', a.shown && a.meshes.length === 4 && a.meshes.every((m) => m.instanced && !m.map && m.count <= m.room) && a.materials === 1 && s.drawn[2] === s.tiers[2] * 2 && s.drawn[3] === s.tiers[2] && s.drawn[0] > 0 && s.tiers[3] === 0, `near ${s.tiers[0]}, middling ${s.tiers[1]}, far ${s.tiers[2]}; drawn ${s.drawn.join('/')}`);
      // They walk, and cost next to nothing to walk.
      const cost = await page.evaluate(async () => {
        const p = game.explore.lobby.pedestrians;
        const frame = p.frame;
        let spent = 0, frames = 0, worst = 0;
        // And while they're watched: how near any two of those in view come, whether anyone in
        // view is there one frame and gone the next, and what the scene holds of them.
        const group = game.explore.lobby.group.getObjectByName('pedestrians');
        const holds = () => JSON.stringify(group.children.map((m) => [m.name, m.visible, m.instanceMatrix.count]));
        const held = holds();
        const shown = new Map();
        let nearest = Infinity, vanished = 0, same = true;
        // And how far anyone goes in one frame, and how far round they turn, near or far: as a
        // speed, since a frame is as long as it is. (The same person: `seed` is theirs.)
        const before = new Map();
        let fastest = 0, spun = 0, farSteps = 0;
        p.frame = function (dt) {
          for (const a of p.crowd.agents) before.set(a.id, a.active ? [a.seed, a.x, a.z, a.heading] : null);
          const t = performance.now();
          frame.call(this, dt);
          const took = performance.now() - t;
          if (dt > 0.004 && dt <= 0.1) {
            for (const a of p.crowd.agents) {
              const b = before.get(a.id);
              if (!a.active || !b || b[0] !== a.seed || a.tier > 2) continue;
              fastest = Math.max(fastest, Math.hypot(a.x - b[1], a.z - b[2]) / dt);
              spun = Math.max(spun, Math.abs(Math.atan2(Math.sin(a.heading - b[3]), Math.cos(a.heading - b[3]))) / dt);
              if (a.tier === 2) farSteps++;
            }
          }
          spent += took;
          worst = Math.max(worst, took);
          frames++;
          const agents = p.crowd.agents;
          for (const a of agents) {
            if (!a.active && shown.get(a.id)) vanished++;
            shown.set(a.id, a.active && a.tier < 2);
          }
          const near = agents.filter((a) => a.active && a.tier < 2);
          for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) nearest = Math.min(nearest, Math.hypot(near[i].x - near[j].x, near[i].z - near[j].z));
          if (holds() !== held) same = false;
        };
        await new Promise((r) => setTimeout(r, 4000));
        delete p.frame;
        return { each: spent / Math.max(1, frames), worst, frames, nearest, vanished, same, held, events: p.stats.events, fastest, spun, farSteps };
      });
      const b = await look(page);
      // (The same person both times: `seed` is theirs. A place in the crowd's list is given up by
      // whoever walks out of range and taken by the next to arrive, anywhere in range, who hasn't walked there.)
      const moved = b.people.map((p) => [p, a.people.find((q) => q.id === p.id && q.seed === p.seed)]).filter(([, q]) => q).map(([p, q]) => Math.hypot(p.x - q.x, p.z - q.z));
      check('[norfolk] and they’re walking, at a walk', moved.filter((d) => d > 2).length > moved.length * 0.6 && Math.max(...moved) < 6.5 * 4.6, `${moved.filter((d) => d > 2).length} of ${moved.length} went more than 2 m in a few seconds, the furthest ${Math.max(...moved).toFixed(1)} m`);
      check('[norfolk] for a fraction of a frame', cost.frames > 30 && cost.each < 2, `${cost.each.toFixed(2)} ms a frame over ${cost.frames} frames, ${cost.worst.toFixed(1)} ms the worst`);
      check('[norfolk] no two of them in the same place, and nobody in view taken away', cost.nearest > 0.4 && cost.vanished === 0 && !!cost.events && cost.events.squeezed === 0, `nearest ${cost.nearest.toFixed(2)} m, ${cost.vanished} gone, ${JSON.stringify(cost.events)}`);
      check('[norfolk] what the scene holds of them is the same from frame to frame, whoever is near or far', cost.same && JSON.parse(cost.held).length === 4, cost.held);
      // (A jog over a road is 2.6 m/s, and a person turns at 6 rad/s at the most. A jump from one
      // stretch of path to the next was a metre in a frame: sixty metres a second, or more.)
      check(
        '[norfolk] near or far, nobody goes further in a frame than a step, or turns faster than a person turns',
        cost.farSteps > 1000 && cost.fastest < 5 && cost.spun < 8,
        `the fastest anyone went ${cost.fastest.toFixed(1)} m/s, the fastest anyone turned ${cost.spun.toFixed(1)} rad/s, over ${cost.farSteps} steps taken far off`,
      );
      // A stand at the side of the path: everyone in view is made due for one, and those with a
      // place for it take it.
      const stands = await page.evaluate(async () => {
        const st = game.explore.lobby;
        const p = st.pedestrians;
        const due = () => p.crowd.agents.forEach((a) => a.active && a.tier < 2 && !(a.stand > 0) && (a.lingerIn = 0));
        due();
        await new Promise((r) => setTimeout(r, 4500));
        due();
        await new Promise((r) => setTimeout(r, 4500));
        const inRect = (x, z) => st.rects.some((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ);
        const inBox = (x, z, r) => st.colliders.some((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r);
        const road = st.plan?.lay?.().road ?? null;
        const standing = p.crowd.agents.filter((a) => a.active && a.stand > 0 && a.speed < 0.05);
        return {
          count: standing.length,
          said: p.stats.lingering,
          lingered: p.stats.events.lingered,
          ok: standing.every((a) => inRect(a.x, a.z) && !inBox(a.x, a.z, 0.2) && !a.crossing && !a.plan[0].edge.gates.length && a.plan[0].edge.kind !== 'crossing'),
          turned: standing.filter((a) => a.turn > 1).length,
          alone: standing.every((a) => p.crowd.agents.every((o) => o === a || !o.active || !(o.stand > 0) || Math.hypot(o.x - a.x, o.z - a.z) > 1)),
        };
      });
      check('[norfolk] asked to, some stop for a stand at the side of the path: on the sidewalk, clear of everything, turned to face it', stands.count >= 1 && stands.ok && stands.alone && stands.lingered >= stands.count && stands.said >= stands.count && stands.turned >= 1, JSON.stringify(stands));
      // The end of a path. A crowd of its own (nobody on the street is moved for it), walked on
      // Norfolk's own sidewalks and round what stands on them: four sent up each of its dead ends.
      const ends = await page.evaluate(() => {
        const p = game.explore.lobby.pedestrians;
        const { graph, obstacles } = p;
        const Crowd = p.crowd.constructor;
        const out = { ends: 0, tried: 0, nearest: Infinity, brushes: 0, inWall: 0, stillThere: 0, stood: 0 };
        for (let k = 0; k < graph.nodes.length && out.tried < 16; k++) {
          const node = graph.nodes[k];
          if (!node || node.edges.length !== 1) continue;
          out.ends++;
          const edge = node.edges[0];
          if (edge.kind === 'crossing' || edge.len < 12 || !graph.clear(edge, obstacles, 0.28)) continue;
          const dir = edge.b === k ? 1 : -1;
          const crowd = new Crowd({ graph, obstacles, seed: 3 + out.tried, linger: 0, max: 4 });
          const list = [];
          for (let i = 0; i < 4; i++) {
            const a = crowd.spawn(edge, dir > 0 ? edge.len - 5 - i * 1.2 : 5 + i * 1.2, dir);
            if (a) list.push(a);
          }
          if (list.length < 2) continue;
          out.tried++;
          const ex = edge.ax + (dir > 0 ? edge.ex * edge.len : 0);
          const ez = edge.az + (dir > 0 ? edge.ez * edge.len : 0);
          const stood = new Set();
          for (let t = 0; t < 40 * 60; t++) {
            crowd.update(1 / 60, {});
            for (let i = 0; i < list.length; i++) {
              if (list[i].pause > 0 && list[i].speed < 0.05) stood.add(i);
              if (obstacles?.blocked(list[i].x, list[i].z, 0.2)) out.inWall++;
              for (let j = i + 1; j < list.length; j++) {
                const d = Math.hypot(list[i].x - list[j].x, list[i].z - list[j].z);
                if (d < out.nearest) out.nearest = d;
                if (d < 0.5) out.brushes++;
              }
            }
          }
          out.stood += stood.size;
          out.stillThere += list.filter((a) => Math.hypot(a.x - ex, a.z - ez) < 4).length;
        }
        out.nearest = +out.nearest.toFixed(2);
        return out;
      });
      check(
        '[norfolk] at the end of a path: four sent up each of its dead ends stand a moment clear of each other, in nobody’s wall, and all come back',
        ends.tried >= 6 && ends.stood >= ends.tried * 2 && ends.nearest > 0.4 && ends.brushes <= ends.tried * 5 && ends.inWall === 0 && ends.stillThere === 0,
        JSON.stringify(ends),
      );
      // Where paths join. Crowds of their own again: at every joining of three or more of Norfolk's
      // sidewalks that two can come up to side by side, the one on the right sent off by the
      // leftmost way on and the one on the left by the rightmost, so their ways cross there.
      const joins = await page.evaluate(() => {
        const p = game.explore.lobby.pedestrians;
        const { graph, obstacles } = p;
        const Crowd = p.crowd.constructor;
        const out = { joins: 0, runs: 0, stood: 0, longest: 0, nearest: Infinity, wentBack: 0, late: 0, doubling: 0 };
        const plain = (e) => e.kind !== 'crossing' && !e.gates.length && e.half >= 0.85 && e.len >= 3;
        for (let k = 0; k < graph.nodes.length; k++) {
          const at = graph.nodes[k];
          if (!at || at.edges.length < 3) continue;
          const ways = at.edges.map((e) => ({ e, d: e.a === k ? 1 : -1 }));
          for (const stub of ways) {
            const e = stub.e;
            const up = -stub.d;
            if (!plain(e) || !graph.clear(e, obstacles, 0.28)) continue;
            const ux = e.ex * up;
            const uz = e.ez * up;
            // (How far each way on turns from straight on: to the right is more.)
            const on = ways
              .filter((w) => w !== stub && plain(w.e))
              .map((w) => ({ ...w, wx: w.e.ex * w.d, wz: w.e.ez * w.d }))
              .map((w) => ({ ...w, turn: Math.atan2(w.wz * ux - w.wx * uz, w.wx * ux + w.wz * uz) }))
              .sort((a, b) => a.turn - b.turn);
            if (on.length < 2 || on[on.length - 1].turn - on[0].turn < 0.5) continue;
            out.joins++;
            if (Math.max(-on[0].turn, on[on.length - 1].turn) > 1.75) out.doubling++;
            for (const stagger of [0, 0.3, -0.3]) {
              const crowd = new Crowd({ graph, obstacles, seed: 3, linger: 0, max: 4 });
              const put = (lat, behind, pace, way) => {
                const sigma = Math.max(0.05, e.len - Math.min(5, e.len - 0.3) - behind);
                const a = crowd.spawn(e, up > 0 ? sigma : e.len - sigma, up);
                if (!a) return null;
                a.pref = a.speed = pace;
                a.side = a.lat = lat;
                crowd._carrot(a);
                a.x = crowd._p.x;
                a.z = crowd._p.z;
                a.plan.length = 1;
                a.pending.length = 0;
                a.plan.push({ edge: way.e, dir: way.d, start: e.len });
                return Object.assign(a, { wx: way.wx, wz: way.wz });
              };
              const right = put(0.45, -stagger / 2, 1.31, on[0]);
              const left = put(-0.3, stagger / 2, 1.34, on[on.length - 1]);
              // (Where something by the path leaves no room for two side by side, there's nothing to ask.)
              if (!right || !left || Math.hypot(right.x - left.x, right.z - left.z) < 0.7) continue;
              const away = (a) => (a.x - at.x) * a.wx + (a.z - at.z) * a.wz > 2.5;
              let run = 0;
              let longest = 0;
              let done = false;
              for (let t = 0; t < 14 * 60 && !done; t++) {
                crowd.update(1 / 60, {});
                const d = Math.hypot(right.x - left.x, right.z - left.z);
                out.nearest = Math.min(out.nearest, d);
                run = right.speed < 0.05 && left.speed < 0.05 && d < 1.2 ? run + 1 : 0;
                longest = Math.max(longest, run);
                done = away(right) && away(left);
              }
              out.runs++;
              if (longest >= 30) out.stood++;
              out.longest = Math.max(out.longest, longest / 60);
              out.wentBack += crowd.events.wentBack;
              if (!done) out.late++;
            }
          }
        }
        out.nearest = +out.nearest.toFixed(2);
        out.longest = +out.longest.toFixed(1);
        return out;
      });
      check(
        '[norfolk] where its sidewalks join: two sent up to each joining side by side, their ways crossing there, go one after the other, and neither stands at the corner or goes back',
        joins.joins >= 100 && joins.doubling >= 20 && joins.runs >= joins.joins * 2 && joins.stood === 0 && joins.wentBack === 0 && joins.late === 0 && joins.nearest > 0.5,
        JSON.stringify(joins),
      );
      // Where a path bends. Crowds of their own once more: at every bend in Norfolk's sidewalks, and
      // every way through a joining of them, that turns between ten degrees and a little past
      // square, two sent to meet there coming opposite ways along it, each bound for the stretch
      // the other is on. (`narrow`: the same where one of the two stretches is a narrower walk than
      // a sidewalk's, each way round.)
      const bendsOf = (narrow) => page.evaluate((narrow) => {
        const p = game.explore.lobby.pedestrians;
        const { graph, obstacles } = p;
        const Crowd = p.crowd.constructor;
        const out = { bends: 0, easy: 0, runs: 0, stood: 0, longest: 0, nearest: Infinity, wentBack: 0, jammed: 0, late: 0 };
        const plain = (e) => e.kind !== 'crossing' && !e.gates.length && e.half >= (narrow ? 0.55 : 0.85) && e.len >= 4;
        for (let k = 0; k < graph.nodes.length; k++) {
          const at = graph.nodes[k];
          if (!at || at.edges.length < 2) continue;
          const ways = at.edges.map((e) => ({ e, d: e.a === k ? 1 : -1 })).filter((w) => plain(w.e) && graph.clear(w.e, obstacles, 0.28));
          for (let i = 0; i < ways.length; i++)
            for (let j = narrow ? 0 : i + 1; j < ways.length; j++) {
              const from = ways[i];
              const to = ways[j];
              if (j === i || (narrow && from.e.half >= 0.85 && to.e.half >= 0.85)) continue;
              // (Up `from` to where they meet, and on by `to`: how far that turns.)
              const ux = -from.e.ex * from.d;
              const uz = -from.e.ez * from.d;
              const wx = to.e.ex * to.d;
              const wz = to.e.ez * to.d;
              const turn = Math.abs(Math.atan2(wz * ux - wx * uz, wx * ux + wz * uz));
              if (turn < 0.175 || turn > 1.675) continue;
              out.bends++;
              if (turn < 1.15) out.easy++;
              for (const meet of [-1, 0, 1]) {
                const crowd = new Crowd({ graph, obstacles, seed: 3, linger: 0, max: 4 });
                const put = (w, onto, back) => {
                  const e = w.e;
                  const toward = -w.d;
                  const b = Math.min(back, e.len - 0.3);
                  const a = crowd.spawn(e, toward > 0 ? e.len - b : b, toward);
                  if (!a) return null;
                  a.pref = a.speed = 1.3;
                  a.side = a.lat = 0;
                  crowd._carrot(a);
                  a.x = crowd._p.x;
                  a.z = crowd._p.z;
                  a.plan.length = 1;
                  a.pending.length = 0;
                  a.plan.push({ edge: onto.e, dir: onto.d, start: e.len });
                  return Object.assign(a, { wx: onto.e.ex * onto.d, wz: onto.e.ez * onto.d });
                };
                const one = put(from, to, 6 + meet);
                const other = put(to, from, 6 - meet);
                if (!one || !other) continue;
                const away = (a) => (a.x - at.x) * a.wx + (a.z - at.z) * a.wz > 2.5;
                let run = 0;
                let longest = 0;
                let done = false;
                for (let t = 0; t < 20 * 60 && !done; t++) {
                  crowd.update(1 / 60, {});
                  const d = Math.hypot(one.x - other.x, one.z - other.z);
                  out.nearest = Math.min(out.nearest, d);
                  run = one.speed < 0.05 && other.speed < 0.05 && d < 1.5 ? run + 1 : 0;
                  longest = Math.max(longest, run);
                  done = away(one) && away(other);
                }
                out.runs++;
                if (longest >= 30) out.stood++;
                out.longest = Math.max(out.longest, longest / 60);
                out.wentBack += crowd.events.wentBack;
                out.jammed += crowd.events.jammed;
                if (!done) out.late++;
              }
            }
        }
        out.nearest = Number.isFinite(out.nearest) ? +out.nearest.toFixed(2) : null;
        out.longest = +out.longest.toFixed(1);
        return out;
      }, narrow);
      const bends = await bendsOf(false);
      // (At one corner of them all, a little past square with something standing on one of its two
      // stretches, one of the pair still goes back: so one is let by, and two more for a map that
      // changes under this. Of these nine hundred meetings both used to stand in sixty-five, and
      // someone went back in ninety.)
      check(
        '[norfolk] where its sidewalks bend: two sent to meet at each bend coming opposite ways pass each other there, and nobody stands at the corner till they give it up and go back',
        bends.bends >= 250 && bends.easy >= 120 && bends.runs >= bends.bends * 2.9 && bends.stood <= 3 && bends.wentBack <= 3 && bends.late <= 3 && bends.jammed === 0 && bends.nearest > 0.45,
        JSON.stringify(bends),
      );
      // (One of these turns a square corner onto a walk whose clear part slants across it from a
      // step in, with passing room across it and nowhere short of it wide enough to wait in.
      // Whoever was told to wait for the other to come through stood in it, in the way: of the
      // three sent to meet there both stood for four or five seconds, and went back twice.)
      const narrower = await bendsOf(true);
      check(
        '[norfolk] and where one of the two is a narrower walk: the same, and nobody told to wait with nowhere to wait stands in the way of whoever is coming through',
        narrower.bends === 0 || (narrower.runs >= narrower.bends * 2.9 && narrower.stood <= 2 && narrower.wentBack <= 3 && narrower.late <= 3 && narrower.jammed === 0 && narrower.nearest > 0.45),
        JSON.stringify(narrower),
      );
      // Past someone standing. Crowds of their own again: on each of Norfolk's long sidewalks that's
      // clear from side to side about its middle, a player stood there (in the middle of the path,
      // or a step to one side of it or the other), and two sent to meet beside them coming opposite
      // ways, a little before them, at them and a little past.
      const beside = await page.evaluate(() => {
        const p = game.explore.lobby.pedestrians;
        const { graph, obstacles } = p;
        const Crowd = p.crowd.constructor;
        const out = { paths: 0, runs: 0, stood: 0, longest: 0, nearest: Infinity, nearYou: Infinity, wentBack: 0, jammed: 0, late: 0 };
        const w = { lo: 0, hi: 0 };
        for (const e of graph.edges) {
          if (e.kind === 'crossing' || e.gates.length || e.half < 0.85 || e.len < 18 || !graph.clear(e, obstacles, 0.28)) continue;
          const mid = e.len / 2;
          let lo = -Infinity;
          let hi = Infinity;
          for (let s = mid - 4; s <= mid + 4.01; s += 0.5) {
            graph.width(e, s, w);
            lo = Math.max(lo, w.lo);
            hi = Math.min(hi, w.hi);
          }
          if (hi - lo < 1.75) continue;
          // (How far to the left of the way the stretch runs, as its width is given.)
          const lat = (lo + hi) / 2 + [-0.3, 0, 0.3][out.paths++ % 3];
          const you = { x: e.ax + e.ex * mid + e.ez * lat, z: e.az + e.ez * mid - e.ex * lat };
          for (const meet of [-1, 0, 1]) {
            const crowd = new Crowd({ graph, obstacles, seed: 3, linger: 0, max: 4 });
            const put = (s, dir) => {
              const a = crowd.spawn(e, s, dir);
              if (!a) return null;
              a.pref = a.speed = 1.3;
              a.side = a.lat = 0;
              crowd._carrot(a);
              a.x = crowd._p.x;
              a.z = crowd._p.z;
              return a;
            };
            const one = put(mid + meet - 7, 1);
            const other = put(mid + meet + 7, -1);
            if (!one || !other) continue;
            const along = (a) => (a.x - e.ax) * e.ex + (a.z - e.az) * e.ez;
            let run = 0;
            let longest = 0;
            let done = false;
            for (let t = 0; t < 25 * 60 && !done; t++) {
              crowd.update(1 / 60, { people: [you] });
              const d = Math.hypot(one.x - other.x, one.z - other.z);
              out.nearest = Math.min(out.nearest, d);
              out.nearYou = Math.min(out.nearYou, Math.hypot(one.x - you.x, one.z - you.z), Math.hypot(other.x - you.x, other.z - you.z));
              run = one.speed < 0.05 && other.speed < 0.05 && d < 1.6 ? run + 1 : 0;
              longest = Math.max(longest, run);
              done = along(one) > mid + 3 && along(other) < mid - 3;
            }
            out.runs++;
            if (longest >= 30) out.stood++;
            out.longest = Math.max(out.longest, longest / 60);
            out.wentBack += crowd.events.wentBack;
            out.jammed += crowd.events.jammed;
            if (!done) out.late++;
          }
        }
        out.nearest = +out.nearest.toFixed(2);
        out.nearYou = +out.nearYou.toFixed(2);
        out.longest = +out.longest.toFixed(1);
        return out;
      });
      // (Of a thousand such meetings, the two used to stand facing each other beside whoever it was
      // in seventy or so, for three seconds and more, and one of them went back in nearly two
      // hundred. Two of each are let by, for a map that changes under this.)
      check(
        '[norfolk] past you standing on its sidewalks: two sent to meet beside you coming opposite ways both get by, without a stand between them, and neither comes up against you or goes back',
        beside.paths >= 150 && beside.runs >= beside.paths * 2.9 && beside.stood <= 2 && beside.wentBack <= 2 && beside.late <= 2 && beside.jammed === 0 && beside.nearest > 0.5 && beside.nearYou > 0.58,
        JSON.stringify(beside),
      );
      // A band at a slant. Wherever one of Norfolk's sidewalks has its clear part running at a slant
      // across it, with passing room across it and none along (a step on, its far side is within
      // passing room of its near side here: the walk beside a stepped wall is like that, a pocket
      // and a pinch every few metres): three sent to meet at every metre of it, one with another
      // behind them and one coming. With nobody else there; and with you stood half a metre off
      // the band where it slants, at its first such place, its middle one and its last, on
      // whichever side of it is open. Crowds of their own.
      const slant = await page.evaluate(() => {
        const p = game.explore.lobby.pedestrians;
        const { graph, obstacles } = p;
        const Crowd = p.crowd.constructor;
        const tally = () => ({ runs: 0, brush: 0, under: 0, nearest: Infinity, stood: 0, back: 0, sidled: 0, jammed: 0, late: 0 });
        const out = { paths: 0, places: 0, alone: tally(), you: { ...tally(), spots: 0, nearYou: Infinity } };
        for (const e of graph.edges) {
          if (e.kind === 'crossing' || e.gates.length || e.len < 16 || !graph.clear(e, obstacles, 0.28) || !e.free) continue;
          const n = e.lo.length - 1;
          const at = [];
          for (let i = 0; i < n; i++) if (e.hi[i] - e.lo[i] >= 0.56 && e.hi[i + 1] - e.lo[i + 1] >= 0.56 && e.hi[i + 1] - e.lo[i] < 0.56) at.push(i);
          if (at.length < 2) continue;
          out.paths++;
          out.places += at.length;
          const spots = [null];
          for (const i of [at[0], at[at.length >> 1], at[at.length - 1]]) {
            const s = (i * e.len) / n;
            for (const lat of [e.hi[i] + 0.5, e.lo[i] - 0.5]) {
              const x = e.ax + e.ex * s + e.ez * lat; // (to the left of the way it runs, as the graph has it)
              const z = e.az + e.ez * s - e.ex * lat;
              if (!obstacles.blocked(x, z, 0.3)) spots.push({ x, z, vx: 0, vz: 0 });
            }
          }
          out.you.spots += spots.length - 1;
          for (const you of spots)
            for (let s = 8.6; s <= e.len - 6.4; s += 1) {
              const crowd = new Crowd({ graph, obstacles, seed: 3, linger: 0, max: 6 });
              const put = (at, dir) => {
                const a = crowd.spawn(e, at, dir);
                if (!a) return null;
                a.pref = a.speed = 1.3;
                a.side = a.lat = 0;
                crowd._carrot(a);
                a.x = crowd._p.x;
                a.z = crowd._p.z;
                return a;
              };
              const one = put(s - 6, 1);
              const other = put(s + 6, -1);
              const behind = put(s - 8.2, 1);
              if (!one || !other || !behind) continue;
              const all = [one, other, behind];
              // (Not set down beside you: that's no meeting.)
              if (you && all.some((a) => Math.hypot(a.x - you.x, a.z - you.z) < 2.2)) continue;
              const T = you ? out.you : out.alone;
              const along = (a) => (a.x - e.ax) * e.ex + (a.z - e.az) * e.ez;
              const on = (a) => a.plan[0].edge === e;
              let nearest = Infinity;
              let run = 0;
              let longest = 0;
              let done = false;
              for (let t = 0; t < 40 * 60 && !done; t++) {
                crowd.update(1 / 60, you ? { people: [you] } : {});
                for (let i = 0; i < 3; i++) {
                  if (you) T.nearYou = Math.min(T.nearYou, Math.hypot(all[i].x - you.x, all[i].z - you.z));
                  for (let j = i + 1; j < 3; j++) {
                    const d = Math.hypot(all[i].x - all[j].x, all[i].z - all[j].z);
                    nearest = Math.min(nearest, d);
                    if (d < 0.5) T.brush++;
                  }
                }
                run = one.speed < 0.05 && other.speed < 0.05 && Math.hypot(one.x - other.x, one.z - other.z) < 1.6 ? run + 1 : 0;
                longest = Math.max(longest, run);
                done = [one, behind].every((a) => !on(a) || !on(other) || along(a) > along(other) + 3);
              }
              T.runs++;
              T.nearest = Math.min(T.nearest, nearest);
              if (nearest < 0.47) T.under++;
              if (longest >= 60) T.stood++;
              T.back += crowd.events.wentBack + crowd.events.gaveWay;
              T.sidled += crowd.events.sidled;
              T.jammed += crowd.events.jammed;
              if (!done) T.late++;
            }
        }
        for (const T of [out.alone, out.you]) T.nearest = Number.isFinite(T.nearest) ? +T.nearest.toFixed(2) : null;
        out.you.nearYou = Number.isFinite(out.you.nearYou) ? +out.you.nearYou.toFixed(2) : null;
        return out;
      });
      // (On the one such walk there is. Of forty-six meetings with nobody else there, six used to
      // brush by, two of them at 0.4 m, ten went by shoulder first and one went back; of a hundred
      // and twenty-five beside you, fifteen brushed by, five of them at 0.4 m. A map with no such
      // place passes.)
      const few = (T, brush, back) => T.under === 0 && T.brush <= brush && T.stood === 0 && T.back <= back && T.late <= 1 && T.jammed === 0;
      check(
        '[norfolk] where the clear part of a sidewalk slants across it: three sent to meet at every metre of it get by one at a time, and nobody is squeezed past where they stand, stands face to face, or goes back',
        few(slant.alone, 12, 1) && (slant.paths === 0 || slant.alone.runs >= 20),
        JSON.stringify({ paths: slant.paths, places: slant.places, ...slant.alone }),
      );
      check(
        '[norfolk] and with you stood beside it there, the same: nobody is squeezed past, and nobody comes nearer you than they would on any sidewalk',
        few(slant.you, 90, 3) && (slant.you.spots === 0 || (slant.you.runs >= 40 && slant.you.nearYou >= 0.56)),
        JSON.stringify(slant.you),
      );
      // Single file. Wherever one of Norfolk's sidewalks has room for two abreast and not for
      // three for 22 m or more (what's clear of it 0.7 to 1.3 m across, as the middle of a
      // person goes): someone quick out on the left of someone a little slower, or behind them
      // and about to go round, and a third coming the other way from ten metres off and from
      // fourteen. Both ways along it; near, and all kept at the far tier. Crowds of their own.
      const file = await page.evaluate(() => {
        const p = game.explore.lobby.pedestrians;
        const { graph, obstacles } = p;
        const Crowd = p.crowd.constructor;
        const tally = () => ({ runs: 0, under: 0, nearest: Infinity, stood: 0, back: 0, sidled: 0, jammed: 0, late: 0 });
        const out = { paths: 0, near: tally(), far: tally() };
        for (const e of graph.edges) {
          if (e.kind !== 'sidewalk' || e.gates.length || e.len < 24 || !graph.clear(e, obstacles, 0.28) || !e.free) continue;
          const n = e.lo.length - 1;
          const st = e.len / n;
          // (The longest run of it like that.)
          let most = 0;
          let from = 0;
          let run = 0;
          for (let i = 0; i <= n; i++) {
            const w = e.hi[i] - e.lo[i];
            run = w >= 0.7 && w <= 1.3 ? run + 1 : 0;
            if (run > most) {
              most = run;
              from = i - run + 1;
            }
          }
          if ((most - 1) * st < 22) continue;
          out.paths++;
          for (const T of [out.near, out.far])
            for (const dir of [1, -1])
              for (const gap of [0.2, 1.2, 2.2])
                for (const off of [10, 14]) {
                  const crowd = new Crowd({ graph, obstacles, seed: 3, linger: 0, max: 6 });
                  const put = (s, d, pace, left) => {
                    const a = crowd.spawn(e, s, d);
                    if (!a) return null;
                    a.pref = a.speed = pace;
                    // (What's clear there: its right-hand side as they face, and its left.)
                    const i = Math.round(s / st);
                    const right = d > 0 ? -e.lo[i] : e.hi[i];
                    const over = d > 0 ? -e.hi[i] : e.lo[i];
                    a.side = right - 0.1;
                    a.lat = left ? Math.max(over + 0.05, right - 0.79) : right - 0.05;
                    crowd._carrot(a);
                    a.x = crowd._p.x;
                    a.z = crowd._p.z;
                    return a;
                  };
                  const base = dir > 0 ? from * st + 3 : (from + most - 1) * st - 3;
                  const slow = put(base + dir * gap, dir, 1.17, false);
                  const quick = put(base, dir, 1.27, true);
                  const coming = put(base + dir * (gap + off), -dir, 1.34, false);
                  if (!slow || !quick || !coming) continue;
                  const all = [quick, slow, coming];
                  const along = (a) => ((a.x - e.ax) * e.ex + (a.z - e.az) * e.ez) * dir;
                  const frame = T === out.far ? { tierAt: () => 2 } : {};
                  let nearest = Infinity;
                  let stand = 0;
                  let longest = 0;
                  let done = false;
                  for (let t = 0; t < 30 * 60 && !done; t++) {
                    crowd.update(1 / 60, frame);
                    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) nearest = Math.min(nearest, Math.hypot(all[i].x - all[j].x, all[i].z - all[j].z));
                    stand = coming.speed < 0.05 && (quick.speed < 0.05 || slow.speed < 0.05) ? stand + 1 : 0;
                    longest = Math.max(longest, stand);
                    done = along(quick) > along(coming) + 3 && along(slow) > along(coming) + 3;
                  }
                  T.runs++;
                  T.nearest = Math.min(T.nearest, nearest);
                  if (nearest < 0.47) T.under++;
                  if (longest >= 60) T.stood++;
                  T.back += crowd.events.wentBack + crowd.events.gaveWay;
                  T.sidled += crowd.events.sidled;
                  T.jammed += crowd.events.jammed;
                  if (!done) T.late++;
                }
        }
        for (const T of [out.near, out.far]) T.nearest = Number.isFinite(T.nearest) ? +T.nearest.toFixed(2) : null;
        return out;
      });
      // (On the six such walks there are: of seventy-two meetings, eight used to go by shoulder
      // first, whoever was coming between the two of them. A map with no such walk passes.)
      const inFile = (T) => T.runs >= 12 && T.under === 0 && T.nearest > 0.5 && T.sidled === 0 && T.back === 0 && T.stood === 0 && T.jammed === 0 && T.late === 0;
      check(
        '[norfolk] on a sidewalk with room for two abreast and no more, someone going round a slower walker is back in line behind them while a third comes the other way: nobody comes on between the two shoulder first, near or far off',
        file.paths === 0 || (inFile(file.near) && inFile(file.far)),
        JSON.stringify(file),
      );
      // A narrow place that opens straight onto a joining of ways, and a way up to that joining
      // round a corner from it (a sidewalk, or a crossing with no signal). A crowd of its own for
      // each meeting there: someone comes up round the corner to go in as someone comes out, who
      // leaves by each of the other ways in turn (the way the first came, too): the one coming
      // out the nearer the joining of the two, by up to 2.5 m, or as much as 6 m the further.
      // Near, and with the both of them kept at the far tier.
      const corner = await page.evaluate(() => {
        const p = game.explore.lobby.pedestrians;
        const { graph, obstacles } = p;
        const Crowd = p.crowd.constructor;
        const tally = () => ({ runs: 0, brushed: 0, nearest: Infinity, stood: 0, sidled: 0, wentBack: 0, gaveWay: 0, jammed: 0, late: 0, waits: 0, again: 0 });
        const out = { places: 0, near: tally(), far: tally() };
        for (let n = 0; n < graph.nodes.length; n++) {
          const node = graph.nodes[n];
          if (node.edges.length < 3) continue;
          for (const E of node.edges) {
            if (E.kind !== 'sidewalk' || E.gates.length || E.len < 8 || !E.lo || !graph.clear(E, obstacles, 0.28)) continue;
            // (Along it from the joining: too narrow for two from within 3 m of it, for 1.5 m or more.)
            const k = E.lo.length - 1;
            const st = E.len / k;
            const wide = (i) => (E.a === n ? E.hi[i] - E.lo[i] : E.hi[k - i] - E.lo[k - i]);
            let begins = -1;
            let ends = -1;
            for (let i = 0; i <= k && ends < 0; i++) {
              if (begins < 0) {
                if (wide(i) < 0.56 && i * st <= 3) begins = i;
              } else if (wide(i) >= 0.8) ends = i;
            }
            if (begins >= 0 && ends < 0) ends = k;
            if (begins < 0 || (ends - begins) * st < 1.5 || wide(0) < 0.56) continue;
            for (const A of node.edges) {
              if (A === E || (A.kind !== 'sidewalk' && A.kind !== 'crossing') || A.gates.length || A.len < 2 || !graph.clear(A, obstacles, 0.28)) continue;
              const turn = (A.a === n ? 1 : -1) * (E.a === n ? 1 : -1) * (A.ex * E.ex + A.ez * E.ez);
              if (Math.abs(turn) > 0.5) continue; // (round a corner from it)
              out.places++;
              for (const T of [out.near, out.far])
                for (const C of node.edges) {
                  if (C === E) continue;
                  for (const lead of [-2.5, -2, -1, 0, 0.5, 1.5, 2.5, 3.5, 4, 5, 6]) {
                    const crowd = new Crowd({ graph, obstacles, seed: 3, linger: 0, max: 6 });
                    const put = (first, next, back) => {
                      const dir = first.b === n ? 1 : -1; // (toward the joining)
                      const a = crowd.spawn(first, dir > 0 ? first.len - back : back, dir);
                      if (!a) return null;
                      a.pref = a.speed = 1.3;
                      crowd._carrot(a);
                      a.x = crowd._p.x;
                      a.z = crowd._p.z;
                      a.plan.length = 1;
                      a.pending.length = 0;
                      a.plan.push({ edge: next, dir: next.a === n ? 1 : -1, start: first.len });
                      return a;
                    };
                    const back = Math.min(A.len - 0.3, 8);
                    const going = put(A, E, back);
                    const coming = put(E, C, Math.max(0.3, Math.min(E.len - 0.3, back + begins * st + lead)));
                    if (!going || !coming) continue;
                    const frame = T === out.far ? { tierAt: () => 2 } : {};
                    let nearest = Infinity;
                    let stand = 0;
                    let longest = 0;
                    let done = false;
                    for (let t = 0; t < 40 * 60 && !done; t++) {
                      crowd.update(1 / 60, frame);
                      const d = Math.hypot(going.x - coming.x, going.z - coming.z);
                      nearest = Math.min(nearest, d);
                      stand = going.speed < 0.05 && coming.speed < 0.05 && d < 1.6 ? stand + 1 : 0;
                      longest = Math.max(longest, stand);
                      done = going.plan[0].edge !== A && coming.plan[0].edge !== E && d > 4;
                    }
                    T.runs++;
                    T.nearest = Math.min(T.nearest, nearest);
                    if (nearest < 0.5) T.brushed++;
                    if (longest >= 60) T.stood++;
                    T.sidled += crowd.events.sidled;
                    T.wentBack += crowd.events.wentBack;
                    T.gaveWay += crowd.events.gaveWay;
                    T.jammed += crowd.events.jammed;
                    if (!done) T.late++;
                    // (A wait is counted when it begins. `waits`: the most of them in one meeting,
                    // and `again`: the meetings with more than four, which is one wait let go of
                    // and taken up again, over and over.)
                    T.waits = Math.max(T.waits, crowd.events.waited);
                    if (crowd.events.waited > 4) T.again++;
                  }
                }
            }
          }
        }
        for (const T of [out.near, out.far]) T.nearest = Number.isFinite(T.nearest) ? +T.nearest.toFixed(2) : null;
        return out;
      });
      // (Two such places as the map is. Of the sixteen meetings nearest in time, two used to end with
      // the one who'd waited in the joining brushed at 0.47 m, stood face to face, and gone back
      // the way they came. And of those further apart, one with the other sent back: out of a
      // narrow place into a pocket, with a second narrow place before the joining, they were let
      // go of and met in the middle of that. And one more, with the two arriving together: the
      // one along the narrow walk, with nowhere to stand aside, was told to wait, stopped a step
      // inside the narrow place, and had the right to it after all, by when the other was in it
      // too. Nobody is sent back at either place now. And where the one coming out is the nearer
      // of the two, three more: the point they follow turned the corner ahead of them, and out of
      // the narrow place by that count, a metre inside it, they stopped there for the other coming
      // across the joining (brushed at 0.49 m, or by shoulder first), or the other was let go of
      // into them (face to face, and one went back). And far off, one more by the crossing: level
      // with the one coming out at the far mouth of it, and clear of them, the one who'd waited
      // there was a step in and sent back. And whoever waits, waits: at the far mouth of one of
      // them, for someone coming up round the corner, the step over to their own side took them
      // 2.5 m to one side of the other by the count, which was nobody to wait for, and back. A wait
      // let go of and taken up again every frame or two: in twenty-one of these meetings, five to
      // thirty-three waits by the count, and a walk on toward the mouth all the while. Four at the
      // most now, in a meeting where each stops for the other in turn. A map with no such place passes.)
      const short = (T) => T.runs >= 4 && T.brushed === 0 && T.nearest > 0.5 && T.stood === 0 && T.sidled === 0 && T.wentBack === 0 && T.gaveWay === 0 && T.jammed === 0 && T.late === 0 && T.again === 0;
      check(
        '[norfolk] where a narrow place opens onto a joining of ways round a corner, whoever comes up to go in waits short of the joining for someone coming out, and whoever is coming out is not stopped in it: nobody is brushed, goes by shoulder first, stands face to face, goes back or is sent back, or lets go of a wait and takes it up again over and over, near or far off',
        corner.places === 0 || (short(corner.near) && short(corner.far)),
        JSON.stringify(corner),
      );
      // Far off. Another crowd of its own, every one of them kept at the far tier: in threes on
      // sixteen of Norfolk's longer sidewalks, someone quick behind someone slow, and a third
      // coming the other way. Then all of them near at once, as when the player comes up the street.
      const far = await page.evaluate(() => {
        const p = game.explore.lobby.pedestrians;
        const { graph, obstacles } = p;
        const Crowd = p.crowd.constructor;
        const out = { threes: 0, met: 0, nearest: Infinity, through: 0, asNear: Infinity, moved: 0, step: 0, turned: 0 };
        const crowd = new Crowd({ graph, obstacles, seed: 5, linger: 0, max: 48 });
        const threes = [];
        for (const edge of graph.edges) {
          if (threes.length >= 16) break;
          if (edge.kind !== 'sidewalk' || edge.len < 30 || edge.half < 0.8 || !graph.clear(edge, obstacles, 0.28)) continue;
          const mid = graph.point(edge, edge.len / 2, 0, {});
          if (threes.some((t) => Math.hypot(t.x - mid.x, t.z - mid.z) < 60)) continue;
          const quick = crowd.spawn(edge, 4, 1);
          const slow = crowd.spawn(edge, 8, 1);
          const other = crowd.spawn(edge, 24, -1);
          if (!quick || !slow || !other) break;
          quick.pref = 1.6;
          slow.pref = 0.8;
          other.pref = 1.3;
          threes.push({ x: mid.x, z: mid.z, list: [quick, slow, other], met: false });
        }
        out.threes = threes.length;
        const everyone = threes.flatMap((t) => t.list);
        for (let t = 0; t < 20 * 60; t++) {
          const from = everyone.map((a) => [a.x, a.z, a.heading]);
          crowd.update(1 / 60, { tierAt: () => 2 });
          everyone.forEach((a, i) => {
            out.step = Math.max(out.step, Math.hypot(a.x - from[i][0], a.z - from[i][1]));
            out.turned = Math.max(out.turned, Math.abs(Math.atan2(Math.sin(a.heading - from[i][2]), Math.cos(a.heading - from[i][2]))));
          });
          for (const three of threes) {
            const { list } = three;
            for (let i = 0; i < 3; i++) {
              for (let j = i + 1; j < 3; j++) {
                const d = Math.hypot(list[i].x - list[j].x, list[i].z - list[j].z);
                if (d < out.nearest) out.nearest = d;
                if (d < 1.2) three.met = true;
                if (d < 0.4) out.through++;
              }
            }
          }
        }
        out.met = threes.filter((t) => t.met).length;
        const all = crowd.agents.filter((a) => a.active);
        const was = all.map((a) => [a.x, a.z]);
        crowd.update(1 / 60, { tierAt: () => 1 });
        all.forEach((a, i) => {
          out.moved = Math.max(out.moved, Math.hypot(a.x - was[i][0], a.z - was[i][1]));
          for (let j = i + 1; j < all.length; j++) out.asNear = Math.min(out.asNear, Math.hypot(a.x - all[j].x, a.z - all[j].z));
        });
        out.nearest = +out.nearest.toFixed(2);
        out.asNear = +out.asNear.toFixed(2);
        out.moved = +out.moved.toFixed(3);
        out.step = +out.step.toFixed(3);
        out.turned = +out.turned.toFixed(3);
        return out;
      });
      check(
        '[norfolk] far off, nobody walks through anybody or jumps round a corner, and coming near finds them where they were: threes on its longer sidewalks, one overtaking and one coming the other way',
        far.threes >= 8 && far.met >= far.threes - 1 && far.nearest > 0.45 && far.through === 0 && far.asNear > 0.45 && far.moved < 0.1 && far.step < 0.06 && far.turned < 0.11,
        JSON.stringify(far),
      );
      // And far off for longer, on every part of the map. A third crowd of its own: someone on
      // every third of Norfolk's longer sidewalks, all kept at the far tier, walked for three
      // minutes. Nobody is stuck on what stands on a path (the end of a wall round a corner, a post
      // where two stretches meet), to make for the middle of it or go back the way they came.
      const stuck = await page.evaluate(() => {
        const p = game.explore.lobby.pedestrians;
        const { graph, obstacles } = p;
        const Crowd = p.crowd.constructor;
        // (All of it measured, as each square of it is when it comes into range.)
        for (const edge of graph.edges) graph.clear(edge, obstacles, 0.28);
        const crowd = new Crowd({ graph, obstacles, seed: 5, linger: 0, max: 400 });
        const list = [];
        let k = 0;
        for (const edge of graph.edges) {
          if (edge.kind !== 'sidewalk' || edge.len < 12 || edge.open === false || k++ % 3) continue;
          const a = crowd.spawn(edge, edge.len / 2, list.length % 2 ? 1 : -1);
          if (a) list.push(a);
        }
        const out = { people: list.length, mids: 0, inWall: 0, gone: 0, events: crowd.events };
        for (let t = 0; t < 180 * 60; t++) {
          const was = list.map((a) => a.mid);
          crowd.update(1 / 60, { tierAt: () => 2 });
          list.forEach((a, i) => {
            if (a.mid > 0 && was[i] <= 0) out.mids++;
          });
        }
        out.inWall = list.filter((a) => obstacles.blocked(a.x, a.z, 0.2)).length;
        out.gone = list.filter((a) => !a.active).length;
        return out;
      });
      check(
        '[norfolk] far off on every part of the map for three minutes, nobody is stuck on what stands on a path: none goes back for it, and hardly one has to make for the middle',
        stuck.people >= 100 && stuck.events.jammed === 0 && stuck.events.rested === 0 && stuck.mids <= 2 && stuck.inWall === 0 && stuck.gone === 0,
        JSON.stringify(stuck),
      );
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'npcs-norfolk.png') });

      // A car stops for someone in the road. (Someone made up, a few lengths ahead of the first car that's moving.)
      const yielded = await page.evaluate(async () => {
        const st = game.explore.lobby;
        const p = st.pedestrians;
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        let car = null;
        for (let i = 0; i < 300 && !car; i++) {
          car = st.traffic.enabled ? st.traffic.vehicles.find((v) => v.speed > 5) : null;
          if (!car) await wait(100);
        }
        if (!car) return { car: false, on: st.traffic.enabled };
        const o = car.obj;
        const ahead = 11;
        const one = { x: o.position.x + Math.sin(o.rotation.y) * ahead, y: o.position.y, z: o.position.z + Math.cos(o.rotation.y) * ahead };
        Object.defineProperty(p, 'inRoad', { get: () => [one], configurable: true });
        const before = car.speed;
        await wait(3000);
        const gap = Math.hypot(one.x - o.position.x, one.z - o.position.z);
        const stopped = car.speed;
        delete p.inRoad;
        await wait(2500);
        return { car: true, before, stopped, gap, after: car.speed, told: p._yielding === st.traffic };
      });
      check('[norfolk] a car stops short of someone in the road, and goes on when they’ve gone', yielded.car && yielded.told && yielded.before > 5 && yielded.stopped < 0.3 && yielded.gap > 2 && yielded.gap < 11 && yielded.after > 1, JSON.stringify(yielded));

      // The fixed views are pictures of the city, not of who happened to be passing.
      const views = await page.evaluate(async () => {
        const g = window.game;
        const st = g.explore.lobby;
        const p = st.pedestrians;
        const group = st.group.getObjectByName('pedestrians');
        const where = () => p.crowd.agents.filter((a) => a.active).map((a) => [a.id, a.x, a.z]);
        const out = [];
        for (const id of Object.keys(g.city.shots)) {
          await st.photo(id);
          await new Promise((r) => setTimeout(r, 200));
          const at = JSON.stringify(where());
          await new Promise((r) => setTimeout(r, 300));
          out.push({ id, shown: group.visible, still: JSON.stringify(where()) === at });
        }
        await st.photo(null);
        await new Promise((r) => setTimeout(r, 400));
        return { out, shown: group.visible, people: p.stats.people };
      });
      check('[norfolk] a fixed view is taken without them, and they’re back afterwards', views.out.length >= 3 && views.out.every((v) => !v.shown && v.still) && views.shown && views.people >= 20, JSON.stringify(views.out));
    }
    check('[norfolk] the page had nothing to complain of', said.errors.length === 0, said.errors.slice(0, 4).join(' | '));
  }
  await context.close();
}

if (only.includes('off')) {
  const { context, page, said, got } = await street('?city=norfolk&npcs=0');
  const none = got && (await page.evaluate(() => ({ people: game.explore.lobby.pedestrians === null ? null : typeof game.explore.lobby.pedestrians, group: !!game.explore.lobby.group.getObjectByName('pedestrians'), cars: game.explore.lobby.traffic.vehicles.length })));
  check('[off] ?npcs=0: the street with nobody on it, and its traffic as it was', got && none.people === null && !none.group && none.cars > 0 && said.errors.length === 0, `${JSON.stringify(none)} ${said.errors.slice(0, 3).join(' | ')}`);
  await context.close();
}

await browser.close();
done();
