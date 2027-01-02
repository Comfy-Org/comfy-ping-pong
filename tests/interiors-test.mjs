// The public interiors (src/cities/shared/interiors), in a browser, in both cities.
//
//   node tests/interiors-test.mjs [--url=…] [--only=norfolk,sf] [--shots]
//
//   norfolk   ?city=norfolk: nothing of Chrysler Hall's foyer is fetched on the plaza; it's fetched as you come up
//             the steps; F at the door takes you in; you walk about in it and its walls hold; you climb a flight
//             of its stairs to the landing and come down again; F takes you out; it's let go once you've walked
//             away, and built again when you're back. And its plan still fits the hall.
//             Then the same of Scope Arena's concourse: fetched at any of its five banks of doors and not between
//             them; in by one bank, round the ring, up a flight to the gallery (floor under you at its head,
//             where the arena leaves a gap; stopped at its rails where they're drawn) and down again with the
//             camera tilted low (over the treads, not in them), out by another; and its plan still fits the
//             arena, flights and all.
//   sf        San Francisco has no interiors: none of the system is fetched, and its street is as it was. Then the
//             same system is stood up beside its street with a plain room, to show it's the city's list and not
//             the city that it runs on. (That part needs the dev server: a built game has no modules to ask for.)
//
// --shots saves a picture of each into --out (screenshots/). tests/interiors.test.mjs is the part without a browser.
import { launch, tally, arg, has, sleep, enter, URL, OUT } from './env.mjs';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
// (Numbers only: no three.js, nothing of the scene.)
import * as ARENA from '../src/cities/norfolk/interiors/arenaConcoursePlan.js';
import { hallLobbyPlan, GALLERY, STEP_ON } from '../src/cities/norfolk/interiors/hallLobbyPlan.js';

const only = arg('only', 'norfolk,sf').split(',');
const SHOTS = has('shots');
if (SHOTS) mkdirSync(OUT, { recursive: true });
const { check, done } = tally();
const SIZE = { width: 1280, height: 800 };
const browser = await launch();

async function open(query) {
  const context = await browser.newContext({ viewport: SIZE, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const said = { errors: [], requests: [] };
  page.on('console', (m) => m.type() === 'error' && said.errors.push(m.text()));
  page.on('pageerror', (e) => said.errors.push(`${e.message}`));
  page.on('requestfailed', (r) => said.errors.push(`failed: ${r.url()} ${r.failure()?.errorText ?? ''}`));
  page.on('request', (r) => said.requests.push(new globalThis.URL(r.url()).pathname));
  await page.goto(`${URL}${query}`);
  return { context, page, said };
}

const inTheStreet = (page, timeout = 180000) =>
  page.waitForFunction(() => window.game && !game.curtain && document.querySelector('.lobby').hidden && game.explore.active && !game.explore.cinematic && game.explore.world === 'lobby', null, { timeout });

/** Stand the walker somewhere, facing `yaw`, with the camera behind. (As a start place does: world/Explore.js.) */
const stand = (page, at) =>
  page.evaluate(({ x, z, yaw }) => {
    const ex = game.explore;
    const w = game.players[game.localSide].walk;
    Object.assign(w.pos, { x, z });
    Object.assign(w, { yaw, speed: 0, _body: undefined });
    ex._vel.set(0, 0, 0);
    ex.yaw = yaw + Math.PI;
    ex._close = undefined;
  }, at);

/** Tilt the camera: as low as it goes is −0.15, and 0.32 is how it starts (world/Explore.js). */
const tilt = (page, pitch) =>
  page.evaluate((pitch) => {
    game.explore.pitch = pitch;
  }, pitch);

const walk = async (page, ms) => {
  await page.keyboard.down('w');
  await sleep(ms);
  await page.keyboard.up('w');
  await sleep(350);
};

/** Where things stand. */
const look = (page) =>
  page.evaluate(() => {
    const g = game;
    const ex = g.explore;
    const me = g.players[g.localSide];
    const it = ex.interiors;
    const fade = document.querySelector('.interior-fade');
    return {
      at: [me.walk.pos.x, me.walk.pos.z],
      yaw: me.walk.yaw,
      y: me.root.position.y,
      zone: ex.zone,
      // (A room on more than one storey says which you're on.)
      level: it?.current?.result.storeys?.level ?? null,
      lists: [ex.rects.length, ex.colliders.length],
      prompt: document.querySelector('.hud .prompt')?.textContent ?? '',
      held: !!ex.cinematic,
      dark: fade ? +fade.style.opacity : 0,
      state: it?.state ?? null,
      street: ex.rects === ex.lobby.rects && ex.colliders === ex.lobby.colliders && ex.camRects === ex.lobby.camRects && ex.camBlocks === ex.lobby.camBlocks,
      spots: ex.spots.map((s) => s.id),
      // (How many of the ways out can be reached from where you are: none, up a stair.)
      out: ex.spots.filter((s) => s.id.startsWith('leave:') && s.r > 0).length,
      marks: it?.markers.list.map((m) => [m.when, m.group.visible, m.owner]) ?? [],
      camBlocks: ex.camBlocks.length,
      inWall: ex.colliders.some((c) => me.walk.pos.x > c.minX - 0.2 && me.walk.pos.x < c.maxX + 0.2 && me.walk.pos.z > c.minZ - 0.2 && me.walk.pos.z < c.maxZ + 0.2),
      onFloor: ex.rects.some((r) => me.walk.pos.x >= r.minX - 0.01 && me.walk.pos.x <= r.maxX + 0.01 && me.walk.pos.z >= r.minZ - 0.01 && me.walk.pos.z <= r.maxZ + 0.01),
      cam: g.camera.position.toArray(),
      drawn: { calls: g.renderer.info.render.calls, geometries: g.renderer.info.memory.geometries },
    };
  });

const settled = (page, inside, timeout = 20000) =>
  page.waitForFunction((want) => {
    const it = game.explore.interiors;
    return it && !it.busy && !game.explore.cinematic && (it.state.inside !== null) === want;
  }, inside, { timeout }).then(() => true, () => false);

const HALL = /HallLobby/;
const ID = 'chrysler-hall-foyer';
// Only the entrance layout belongs in the street download. Watch both
// the separate development modules and their production chunk.
const CONCOURSE = /\/(ArenaConcourse|arenaConcoursePlan)[.-]/;
const AID = 'scope-arena-concourse';
/** What the manager says of one interior. */
const of = (seen, id) => seen.state?.interiors.find((i) => i.id === id);

// ------------------------------------------------------------------ Norfolk: Chrysler Hall's foyer

if (only.includes('norfolk')) {
  const { context, page, said } = await open('?city=norfolk&traffic=0');
  await page.waitForSelector('.lobby .card.menu');
  await page.click('[data-a=ai]');
  const got = await inTheStreet(page).then(() => true, () => false);
  check('[norfolk] you’re let in on Scope Plaza', got);
  if (got) {
    await page.waitForFunction(() => game.explore.interiors, null, { timeout: 20000 }).catch(() => {});
    await sleep(1500);
    const start = await look(page);
    const hall = start.state?.interiors.find((i) => i.id === ID);
    const ring = of(start, AID);
    check('[norfolk] the city lists two interiors: the hall’s foyer, with three doors, and the arena’s concourse, with five', start.state?.interiors.length === 2 && hall?.kind === 'foyer' && hall.portals.join() === 'plaza-north,plaza-south,charlotte' && ring?.kind === 'concourse' && ring.portals.join() === 'plaza-east,plaza,monticello,brambleton,east', JSON.stringify(start.state?.interiors.map((i) => [i.id, i.kind, i.portals])));
    check('[norfolk] on the plaza none of it is fetched or built: the door is over twenty metres off', hall && !hall.loaded && hall.loads === 0 && hall.distance > 20 && !said.requests.some((r) => HALL.test(r)), `${hall?.distance.toFixed(1)} m; ${said.requests.filter((r) => HALL.test(r)).join(', ')}`);
    check('[norfolk] nor of the arena’s concourse: its nearest doors are seventy metres off', ring && !ring.loaded && ring.loads === 0 && ring.distance > 50 && !said.requests.some((r) => CONCOURSE.test(r)), `${ring?.distance.toFixed(1)} m; ${said.requests.filter((r) => CONCOURSE.test(r)).join(', ')}`);
    check('[norfolk] the street has a spot for each door, and you’re on the street’s own walls', start.street && start.spots.filter((s) => s.startsWith(`interior:${ID}:`)).length === 3 && start.spots.filter((s) => s.startsWith(`interior:${AID}:`)).length === 5 && !start.state.inside, start.spots.join(', '));

    // Its plan is worked out from the same footprint as the hall is built on. Is the hall still where the plan says?
    const fit = await page.evaluate(async (id) => {
      const street = game.explore.lobby;
      const def = game.explore.interiors.def(id);
      const box = (name) => {
        const o = street.hall.group.getObjectByName(name);
        if (!o) return null;
        o.geometry.computeBoundingBox();
        const b = o.geometry.boundingBox;
        return { minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z, minY: b.min.y, maxY: b.max.y };
      };
      const [north, south, charlotte] = def.portals;
      // The hall's own metalwork (its window frames, and the rails of its stairs and dress circle), corner by corner.
      const metal = street.hall.group.getObjectByName('Window frames')?.geometry.attributes.position;
      const corners = (keep) => {
        const out = [];
        for (let i = 0; metal && i < metal.count; i++) {
          const c = [metal.getX(i), metal.getY(i), metal.getZ(i)];
          if (keep(...c)) out.push(c);
        }
        return out;
      };
      const west = street.hall.box.minX + 5.3;
      const cz = (street.hall.box.minZ + street.hall.box.maxZ) / 2;
      // A post of the stair rail is 0.085 square, 2.5 m in from the glass: its foot is the tread it stands on.
      const posts = new Map();
      for (const [, y, z] of corners((x, y, z) => Math.abs(Math.abs(x - (west + 2.5)) - 0.0425) < 0.002 && y > 1 && y < 8 && Math.abs(z - cz) > 2.5 && Math.abs(z - cz) < 13)) {
        const k = z.toFixed(3);
        posts.set(k, Math.min(posts.get(k) ?? Infinity, y));
      }
      // The rail along the dress circle's lip is 0.11 wide, 5.6 m in, a metre over the gallery.
      const guard = corners((x, y) => Math.abs(Math.abs(x - (west + 5.6)) - 0.055) < 0.002 && y > 6.9 && y < 7.1).map((c) => c[2]);
      return {
        hall: street.hall.box,
        stairPosts: [...posts].map(([z, y]) => [+z, y]),
        lipGuard: guard.length ? [Math.min(...guard), Math.max(...guard)] : null,
        lining: box('Auditorium lining'),
        doors: box('Recessed lobby glazing'),
        // The height of the ground where you stand at each door, and a stride further out.
        steps: [north, south, charlotte].map((p) => [street.groundAt(p.at.x, p.at.z), street.groundAt(p.at.x - Math.sin(p.at.yaw) * 6, p.at.z - Math.cos(p.at.yaw) * 6)]),
        portals: def.portals.map((p) => ({ id: p.id, at: p.at, inside: p.inside, arrive: p.arrive })),
      };
    }, ID);
    const h = fit.hall;
    const west = h.minX + 5.3;
    const cz = (h.minZ + h.maxZ) / 2;
    // (interiors/hallLobbyPlan.js: the auditorium's box, and the bow of its front wall at a place along it.)
    const core = { minX: (h.minX + h.maxX) / 2 + 3 - (h.maxX - h.minX - 26.6) / 2, maxX: (h.minX + h.maxX) / 2 + 3 + (h.maxX - h.minX - 26.6) / 2 };
    const bowAt = (z) => west + 10.9 - 2.75 * (1 - ((z - cz) / ((h.maxZ - h.minZ - 10.6) / 2 - 5)) ** 2) - 0.11;
    const near = (a, b, by = 0.06) => Math.abs(a - b) < by;
    // The hall's walnut is one mesh: the auditorium's box, its bowed front, and the fascia of the dress circle, which
    // is what reaches furthest west and furthest toward each side's glass.
    check('[norfolk] the hall still stands where the foyer’s plan has it: the dress circle’s lip, the back of the auditorium, the floor seven risers up, the roof', !!fit.lining && near(fit.lining.minX, west + 5.6 - 0.15) && near(fit.lining.maxX, core.maxX) && near(fit.lining.minZ, h.minZ + 5.3 + 1.4) && near(fit.lining.maxZ, h.maxZ - 5.3 - 1.4) && near(fit.lining.minY, 1.05) && near(fit.lining.maxY, 17) && fit.steps.every(([top, out]) => near(top, 1.05, 0.16) && out < 0.2), JSON.stringify({ lining: fit.lining, steps: fit.steps }));
    // The plan from the hall as it's built, for where its stairs are.
    const P = hallLobbyPlan(h);
    const [nf, sf] = P.flights;
    const treadAt = (z) => {
      const f = z < cz ? nf : sf;
      return f.stair.heightAt((z - f.foot) * f.dir);
    };
    check('[norfolk] the hall’s two flights are where the plan climbs them: each post of its own stair rail stands on the tread the plan has there, to the centimetre', fit.stairPosts.length === 48 && fit.stairPosts.every(([z, y]) => near(y, treadAt(z), 0.01)) && near(nf.stair.top, GALLERY, 1e-9), `${fit.stairPosts.length} post faces; the furthest out is ${Math.max(0, ...fit.stairPosts.map(([z, y]) => Math.abs(y - treadAt(z)))).toFixed(3)} m`);
    check('[norfolk] and its own guard along the dress circle’s lip runs past both landings: they’re closed off from the dress circle', !!fit.lipGuard && fit.lipGuard[0] < nf.far - 1 && fit.lipGuard[1] > sf.far + 1, JSON.stringify({ guard: fit.lipGuard, landings: [nf.far, sf.far] }));
    check('[norfolk] and each door is a door: the hall’s own glazed vestibule is between where you stand outside and where you stand inside', !!fit.doors && fit.portals.every((p) => (p.id === 'charlotte' ? near(p.at.x, p.inside.x) && p.at.z > h.maxZ && p.inside.z < h.maxZ - 6.6 : near(p.at.z, p.inside.z) && p.at.x < h.minX && p.inside.x > west + 1.32)), JSON.stringify(fit.portals));

    // Walk into the wall without pressing F: a building still stops you.
    const door = fit.portals[0];
    await stand(page, { x: h.minX - 7, z: door.at.z, yaw: Math.PI / 2 });
    await walk(page, 6500);
    const top = await look(page);
    check('[norfolk] walking up the steps fetches it, and brings up the door’s prompt; but the wall still stops you without F', top.at[0] > h.minX - 0.6 && top.at[0] < h.minX + 0.2 && !top.state.inside && top.street && /Enter Chrysler Hall/.test(top.prompt) && top.state.interiors[0].loaded && top.state.interiors[0].loads === 1 && said.requests.some((r) => HALL.test(r)), `stopped at x ${top.at[0].toFixed(2)} (the wall is at ${h.minX.toFixed(2)}); "${top.prompt}"; loaded ${top.state.interiors[0].loaded}`);
    check('[norfolk] a mark lies in front of each door (and none inside, from out here)', top.marks.filter(([when, shown, owner]) => when === 'out' && shown && owner === ID).length === 3 && !top.marks.some(([when, shown]) => when === 'in' && shown), JSON.stringify(top.marks));
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'interiors-norfolk-door.png') });

    // In.
    await page.keyboard.press('f');
    const went = await settled(page, true);
    await sleep(700);
    const inside = await look(page);
    check('[norfolk] F at the door: you’re in the foyer, on its floor, a step in from the door, with the picture back', went && inside.state.inside === ID && Math.hypot(inside.at[0] - door.arrive.x, inside.at[1] - door.arrive.z) < 0.3 && inside.zone === ID && inside.dark === 0 && !inside.held && inside.y > 1.05 && inside.y < 1.2, JSON.stringify({ at: inside.at, y: inside.y, zone: inside.zone, dark: inside.dark }));
    check('[norfolk] the walls are the foyer’s now, and the only things to do are its doors', !inside.street && inside.onFloor && !inside.inWall && inside.spots.join() === ['plaza-north', 'plaza-south', 'charlotte'].map((p) => `leave:${ID}:${p}`).join(), inside.spots.join(', '));
    check('[norfolk] the camera is behind you, inside, under the stair landing', inside.cam[0] < inside.at[0] - 1.5 && inside.cam[0] > west + 0.1 && inside.cam[1] < 5.5 && inside.cam[1] > 1.6, inside.cam.map((n) => n.toFixed(2)).join(', '));
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'interiors-norfolk-foyer.png') });

    // Walk east: across the carpet, and stopped by the auditorium's wall. Its doors don't open.
    await walk(page, 6000);
    const wall = await look(page);
    const face = bowAt(wall.at[1]);
    check('[norfolk] walking on, the auditorium’s wall stops you: no door in it opens', wall.state.inside === ID && wall.at[0] > inside.at[0] + 2 && wall.at[0] > face - 0.7 && wall.at[0] < face - 0.2 && !/Enter|Open/.test(wall.prompt) && wall.onFloor, `from x ${inside.at[0].toFixed(2)} to ${wall.at[0].toFixed(2)}; the wall’s face there is at ${face.toFixed(2)}; "${wall.prompt}"`);
    // Down the north lobby to its end.
    await stand(page, { x: core.minX + 4, z: h.minZ + 5.3 + 2.8, yaw: Math.PI / 2 });
    await sleep(400);
    const lobby = await look(page);
    await walk(page, 2500);
    const along = await look(page);
    await page.evaluate(() => (game.players[game.localSide].walk.pos.x += 30));
    await walk(page, 6000);
    const end = await look(page);
    const stage = h.maxX - 4.14 - 2.48;
    check('[norfolk] the side lobby is walked on carpet, and ends at a wall well short of the stage', lobby.state.inside === ID && along.at[0] > lobby.at[0] + 2 && Math.abs(along.at[1] - lobby.at[1]) < 0.5 && end.state.inside === ID && end.at[0] < stage - 8 && end.at[0] > core.minX + 30 && end.onFloor, `walked from x ${lobby.at[0].toFixed(1)} to ${along.at[0].toFixed(1)}; stopped at ${end.at[0].toFixed(2)}, ${(stage - end.at[0]).toFixed(1)} m short of the stage wall`);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'interiors-norfolk-lobby.png') });

    // Up the north flight to its landing: the foyer's other storey.
    const mid = P.west + 4;
    await stand(page, { x: mid, z: nf.foot + 1.5, yaw: Math.PI });
    await sleep(500);
    const below = await look(page);
    await walk(page, 2000);
    const onIt = await look(page);
    const up = (seen) => (nf.foot - seen.at[1]).toFixed(2);
    check('[norfolk] the stairs are climbed: a few treads up you’re on the flight, as high as its treads, and walking by the landing’s walls', below.level === 'ground' && near(below.y, 1.1, 0.03) && below.lists[0] === 1 && onIt.state.inside === ID && onIt.level === 'landings' && nf.foot - onIt.at[1] > STEP_ON + 0.5 && near(onIt.y, treadAt(onIt.at[1]), 0.16) && onIt.y > below.y + 0.4 && onIt.lists.join() === '4,2' && onIt.onFloor && !onIt.inWall, `from ${up(below)} to ${up(onIt)} m up it; y ${below.y.toFixed(2)} to ${onIt.y.toFixed(2)} (the tread there is ${treadAt(onIt.at[1]).toFixed(2)}); on “${onIt.level}”; ${onIt.lists}`);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'interiors-norfolk-stairs.png') });
    await walk(page, 6500);
    const landing = await look(page);
    check('[norfolk] and on up to its landing, level with the dress circle, the camera up there with you and this side of the dress circle', landing.state.inside === ID && landing.level === 'landings' && landing.at[1] < nf.head - 0.5 && landing.at[1] > nf.far && near(landing.y, GALLERY, 0.03) && landing.cam[1] > GALLERY + 1 && landing.cam[0] < P.lip - 0.1 && landing.cam[0] > P.west + 0.1 && landing.onFloor, JSON.stringify({ at: landing.at, y: landing.y, cam: landing.cam, head: nf.head, far: nf.far }));
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'interiors-norfolk-landing.png') });
    await walk(page, 3000);
    const edge = await look(page);
    await stand(page, { x: P.west + 3, z: nf.head - 2.2, yaw: Math.PI / 2 });
    await sleep(300);
    await walk(page, 2500);
    const lip = await look(page);
    check('[norfolk] the landing’s guards hold: you’re stopped at its far edge, and at the dress circle’s lip, which you don’t cross', near(edge.at[1], nf.far + 0.4, 0.05) && near(edge.y, GALLERY, 0.03) && near(lip.at[0], P.lip - 0.15 - 0.26, 0.05) && near(lip.y, GALLERY, 0.03) && lip.level === 'landings' && lip.state.inside === ID, JSON.stringify({ edge: edge.at, far: nf.far, lip: lip.at, at: P.lip }));
    // The north door is under this landing. Stood over it, F isn't the door's.
    await stand(page, { x: door.inside.x, z: door.inside.z, yaw: -Math.PI / 2 });
    await sleep(500);
    const over = await look(page);
    await page.keyboard.press('f');
    await sleep(900);
    const still = await look(page);
    check('[norfolk] stood on the landing over a door, there’s no way out offered, and F does nothing', over.level === 'landings' && near(over.y, GALLERY, 0.03) && !/Step out|Enter/.test(over.prompt) && still.state.inside === ID && still.level === 'landings' && !still.held && still.dark === 0, `“${over.prompt}”; inside ${still.state.inside}`);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'interiors-norfolk-landing-glass.png') });
    // And down again.
    await stand(page, { x: mid, z: nf.head - 0.8, yaw: 0 });
    await sleep(400);
    await walk(page, 4000);
    const halfway = await look(page);
    await walk(page, 4500);
    const down = await look(page);
    check('[norfolk] and down again to the foyer floor: its own walls, and its doors, are back', halfway.level === 'landings' && halfway.y < GALLERY - 1.5 && halfway.y > 2 && near(halfway.y, treadAt(halfway.at[1]), 0.16) && down.state.inside === ID && down.level === 'ground' && down.at[1] > nf.foot + 1 && near(down.y, 1.1, 0.03) && down.lists[0] === 1 && down.lists[1] > 100 && down.onFloor && !down.inWall && down.spots.join() === inside.spots.join(), JSON.stringify({ halfway: [halfway.at[1], halfway.y], down: [down.at, down.y, down.level, down.lists] }));

    // A fixed view taken now: nothing's drawn over it, and you're put back on the street for it.
    const view = await page.evaluate(async () => {
      const street = game.explore.lobby;
      await street.photo('plaza-walk');
      await new Promise((r) => setTimeout(r, 300));
      const it = game.explore.interiors;
      const me = game.players[game.localSide];
      const out = { marks: it.markers.list.filter((m) => m.group.visible).length, inside: it.state.inside, street: game.explore.rects === street.rects, ground: me.groundAt(60, 48) === street.groundAt(60, 48), held: !!game.explore.cinematic?.photo };
      await street.photo(null);
      return out;
    });
    check('[norfolk] a fixed view taken from in here is the street’s as ever: no marks in it, and you’re outside for it', view.marks === 0 && view.inside === null && view.street && view.ground && view.held, JSON.stringify(view));

    // Back in by the Charlotte door, and out by a plaza one.
    const ch = fit.portals[2];
    await stand(page, { x: ch.at.x, z: ch.at.z + 0.5, yaw: Math.PI });
    await sleep(500);
    const atCh = await look(page);
    await page.keyboard.press('f');
    const inCh = await settled(page, true);
    await sleep(500);
    const charlotte = await look(page);
    check('[norfolk] the Charlotte Street door takes you into the south lobby, looking along it', /Enter Chrysler Hall/.test(atCh.prompt) && inCh && charlotte.state.inside === ID && Math.hypot(charlotte.at[0] - ch.arrive.x, charlotte.at[1] - ch.arrive.z) < 0.3 && Math.abs(Math.cos(charlotte.yaw)) < 0.01 && Math.sin(charlotte.yaw) < 0 && charlotte.state.interiors[0].loads === 1, JSON.stringify({ at: charlotte.at, yaw: charlotte.yaw, prompt: atCh.prompt }));
    const south = fit.portals[1];
    await stand(page, { x: south.inside.x + 0.3, z: south.inside.z, yaw: -Math.PI / 2 });
    await sleep(500);
    const atDoor = await look(page);
    await page.keyboard.press('f');
    const outAgain = await settled(page, false);
    await sleep(600);
    const out = await look(page);
    check('[norfolk] F inside a door: you’re out on the steps, facing the plaza, and everything of the street’s is back', /Step out to the plaza/.test(atDoor.prompt) && outAgain && out.state.inside === null && out.street && Math.hypot(out.at[0] - south.at.x, out.at[1] - south.at.z) < 0.3 && Math.sin(out.yaw) < -0.99 && out.dark === 0 && near(out.y, 1.05, 0.12) && out.spots.filter((s) => !s.startsWith('find:')).join() === start.spots.filter((s) => !s.startsWith('find:')).join(), JSON.stringify({ prompt: atDoor.prompt, at: out.at, y: out.y, yaw: out.yaw }));

    // Away, and it's let go; back, and it's built again.
    const holds = await page.evaluate(() => {
      window.__freed = 0;
      let n = 0;
      game.explore.lobby.group.getObjectByName('Chrysler Hall foyer').traverse((o) => {
        if (!o.geometry) return;
        n++;
        o.geometry.addEventListener('dispose', () => window.__freed++);
      });
      return { meshes: n, calls: game.renderer.info.render.calls };
    });
    await stand(page, { x: h.minX - 75, z: south.at.z, yaw: -Math.PI / 2 });
    const gone = await page.waitForFunction((id) => !game.explore.interiors.state.interiors.find((i) => i.id === id).loaded, ID, { timeout: 15000 }).then(() => true, () => false);
    await sleep(500);
    const away = await look(page);
    const left = await page.evaluate(() => ({ still: !!game.explore.lobby.group.getObjectByName('Chrysler Hall foyer'), freed: window.__freed }));
    check('[norfolk] walked away, it’s let go: out of the scene, and every one of its meshes’ geometry freed', gone && !left.still && away.state.interiors[0].unloads === 1 && holds.meshes >= 10 && holds.meshes <= 16 && left.freed === holds.meshes && away.marks.filter(([, , owner]) => owner === ID).length === 3, `${holds.meshes} meshes, ${left.freed} freed`);
    await stand(page, { x: h.minX - 4, z: south.at.z, yaw: Math.PI / 2 });
    const back = await page.waitForFunction((id) => game.explore.interiors.state.interiors.find((i) => i.id === id).loaded, ID, { timeout: 15000 }).then(() => true, () => false);
    const again = await look(page);
    check('[norfolk] and back at the steps it’s built again', back && again.state.interiors[0].loads === 2 && again.state.interiors[0].unloads === 1);

    // ---------------------------------------------------------------- Scope Arena's concourse

    // Its plan is worked out from the same circle as the arena is built on. Is the arena still as the plan has it?
    const shell = await page.evaluate((id) => {
      const street = game.explore.lobby;
      const a = street.arena;
      const { x: cx, z: cz } = a.centre;
      const R = a.radius;
      const step = Math.PI / 12;
      /** A mesh of the arena's, corner by corner: how far in from the glass line, how high, and which bay. */
      const corners = (name, keep) => {
        const o = a.group.getObjectByName(name);
        const out = [];
        if (!o) return out;
        o.updateWorldMatrix(true, false);
        const p = o.geometry.attributes.position;
        const m = o.matrixWorld.elements;
        for (let i = 0; i < p.count; i++) {
          const [lx, ly, lz] = [p.getX(i), p.getY(i), p.getZ(i)];
          const x = m[0] * lx + m[4] * ly + m[8] * lz + m[12];
          const y = m[1] * lx + m[5] * ly + m[9] * lz + m[13];
          const z = m[2] * lx + m[6] * ly + m[10] * lz + m[14];
          const c = { x, z, depth: R - Math.hypot(x - cx, z - cz), y, bay: Math.round(((Math.atan2(z - cz, x - cx) + Math.PI * 2) % (Math.PI * 2)) / step) % 24 };
          if (keep(c)) out.push(c);
        }
        return out;
      };
      const span = (list, f) => (list.length ? [Math.min(...list.map(f)), Math.max(...list.map(f))] : null);
      const byBay = (list, f) => {
        const bays = {};
        for (const c of list) (bays[c.bay] ??= []).push(c);
        return Object.fromEntries(Object.entries(bays).map(([bay, mine]) => [bay, [mine.length, ...span(mine, f)]]));
      };
      const def = game.explore.interiors.def(id);
      // The bronze batch also carries the window caps at the glass line
      // and the stair rails farther in. Sample the strip between them.
      const posts = corners('Window frames', (c) => c.depth > 0.5 && c.depth < 1.6 && c.y > 3.9);
      return {
        centre: a.centre,
        radius: R,
        // The wall of the seating bowl, down where you walk.
        lining: span(corners('Bowl lining', (c) => c.y < 3), (c) => c.depth),
        // The frames of its portals: the nearest any of them comes, bay by bay.
        frames: byBay(corners('Window frames', (c) => c.depth > 8 && c.y < 3.2), (c) => c.depth),
        // The feet of the piers: their inner faces.
        piers: byBay(corners('Concourse frames and stairs', (c) => c.y < 0.01 && c.depth > 4.9 && c.depth < 5.2), (c) => c.depth),
        // What's overhead from the piers in to the bowl (clear of the flights by the glass): the underside of the gallery's deck.
        deck: span(corners('Concourse frames and stairs', (c) => c.y > 2 && c.y < 3.7 && c.depth > 5.3), (c) => c.y),
        // The outer row of each bank of doors.
        glass: byBay(corners('Arena vestibule glass', () => true), (c) => c.depth),
        // Between the glass and the piers, from the floor to the gallery's: the flights' treads, and the edges of the gallery's floor round their wells.
        flights: corners('Concourse frames and stairs', (c) => c.depth > 1.6 && c.depth < 4.7 && c.y > 0.02 && c.y < 3.97).map((c) => [c.x, c.y, c.z]),
        // The arena's own rail up each flight, on the glass side.
        stairRails: corners('Gallery rails and door fittings', (c) => c.bay % 6 !== 4 && c.depth > 1.5 && c.depth < 2.4 && c.y > 0.9 && c.y < 5.2).map((c) => [c.x, c.y, c.z]),
        // The posts of the gallery's handrail.
        posts: byBay(posts, (c) => c.depth),
        postsHigh: span(posts, (c) => c.y),
        ground: def.portals.map((p) => street.groundAt(p.at.x, p.at.z)),
        portals: def.portals.map((p) => ({ id: p.id, at: p.at, inside: p.inside, arrive: p.arrive, mark: p.mark })),
      };
    }, AID);
    const plan = ARENA.arenaConcoursePlan({ x: shell.centre.x, z: shell.centre.z, r: shell.radius });
    const depth = (at) => plan.depthOf(at[0], at[1]);
    const facing = (at, yaw, to) => Math.sin(yaw) * (to.x - at[0]) + Math.cos(yaw) * (to.z - at[1]);
    const allBays = (bays, want, by = 0.04) => Object.keys(bays).length === ARENA.BAYS && Object.values(bays).every(([, low]) => near(low, want, by));
    const banks = Object.entries(shell.glass).filter(([, [n]]) => n > 20);
    check(
      '[norfolk] the arena still stands where the concourse’s plan has it: the bowl’s wall, the frames of its portals, the piers, the deck overhead, and level with the plaza',
      !!shell.lining && near(shell.lining[0], ARENA.BOWL, 0.02) && near(shell.lining[1], ARENA.BOWL, 0.02) && allBays(shell.frames, plan.lane.from) && allBays(shell.piers, plan.lane.to, 0.02) && !!shell.deck && near(shell.deck[0], ARENA.DECK, 0.02) && shell.ground.every((y) => near(y, ARENA.FLOOR, 0.06)),
      JSON.stringify({ lining: shell.lining, frames: Object.values(shell.frames)[0], piers: Object.values(shell.piers)[0], deck: shell.deck, ground: shell.ground }),
    );
    check(
      '[norfolk] and its five ways in are the arena’s own five banks of doors: each where the plan has it, standing in from the glass line by what the plan says',
      banks.map(([bay]) => +bay).join() === plan.doorBays.map((b) => b.i).join() && banks.every(([bay, [, low, high]]) => low > plan.bays[bay].inset && high < plan.bays[bay].inset + 0.5) && shell.portals.length === 5 && shell.portals.every((p, i) => ['at', 'inside', 'arrive'].every((k) => Math.hypot(p[k].x - plan.portals[i][k].x, p[k].z - plan.portals[i][k].z) < 1e-6) && depth([p.at.x, p.at.z]) < -1 && depth([p.inside.x, p.inside.z]) > plan.doorLine(plan.bays[plan.portals[i].bay]) + 0.8),
      JSON.stringify({ glass: shell.glass, portals: shell.portals.map((p) => [p.id, depth([p.at.x, p.at.z]).toFixed(2), depth([p.inside.x, p.inside.z]).toFixed(2)]) }),
    );
    const bank = (id) => {
      const i = shell.portals.findIndex((p) => p.id === id);
      return { ...shell.portals[i], bay: plan.bays[plan.portals[i].bay] };
    };
    // The flights: every corner of the arena's own treads is at a riser the plan has, and as high as the plan stands you there.
    const { run, steps } = ARENA.STAIR;
    const climbs = plan.flights.map((f) => {
      const seen = new Set();
      let [corners, off] = [0, 0];
      /** How far up the flight a corner is, if it's over the flight at all (from its foot to its head, between its two sides). */
      const over = (x, z) => {
        const along = f.stair.along(x, z, 0.02);
        return along != null && along > -0.02 && along < f.length + 0.02 ? along : null;
      };
      for (const [x, y, z] of shell.flights) {
        const along = over(x, z);
        if (along == null) continue;
        corners++;
        const k = Math.round(along / run);
        // (A tread's top is where you stand; its underside is a slab's depth below.)
        const tops = [k, k + 1].filter((t) => t >= 1 && t <= steps).map((t) => f.stair.heightAt((t - 0.5) * run));
        const top = tops.find((t) => near(y, t, 0.005));
        if (!near(along, k * run, 0.01) || !(top !== undefined || tops.some((t) => near(y, t - ARENA.STAIR.thick, 0.005)))) off++;
        else if (top !== undefined) seen.add(Math.round(top / plan.rise));
      }
      // What the arena has at the gallery's height hereabouts that isn't a tread: the edges of its floor and of its deck.
      // (No bay with a flight is astride the angle the arena counts from.)
      const [from, to] = [Math.min(f.over, f.head), Math.max(f.over, f.head)];
      const high = shell.flights.filter(([x, y, z]) => near(y, ARENA.GALLERY, 0.03) && over(x, z) == null).map(([x, , z]) => [plan.angleOf(x, z), plan.depthOf(x, z)]);
      // None of it in the well, between its two ends and out from the deck's edge: there's no floor over the flight.
      const floored = high.filter(([a, d]) => a > from + 0.004 && a < to - 0.004 && d < ARENA.WELL.to - 0.06).length;
      // The floor's own edge at each end of the well, where the plan has the ends; and the deck's edge along its inner side.
      const edges = [f.over, f.head].map((end) => high.filter(([a, d]) => Math.abs(a - end) < 0.002 && near(d, ARENA.WELL.from, 0.02)).length);
      const deck = Math.min(...high.filter(([a, d]) => a > from && a < to && d > ARENA.WELL.to - 0.06).map(([, d]) => d));
      // Its rail on the glass side: drawn by the arena along the line the plan stops you at, from the foot of the flight to its head.
      const [from1, to1] = [f.rails.outer[0], f.rails.outer.at(-1)];
      const run1 = Math.hypot(to1[0] - from1[0], to1[2] - from1[2]);
      const railed = shell.stairRails
        .map(([x, , z]) => [((x - from1[0]) * (to1[0] - from1[0]) + (z - from1[2]) * (to1[2] - from1[2])) / run1, ((x - from1[0]) * (to1[2] - from1[2]) - (z - from1[2]) * (to1[0] - from1[0])) / run1])
        .filter(([along, across]) => along > -0.3 && along < run1 + 0.3 && Math.abs(across) < 0.3);
      const rail = railed.length ? [Math.min(...railed.map((c) => c[0])), Math.max(...railed.map((c) => c[0])), Math.max(...railed.map((c) => Math.abs(c[1])))] : null;
      return { bay: f.bay, corners, off, treads: seen.size, floored, edges, deck, rail, run: run1 };
    });
    check(
      '[norfolk] the flights the plan climbs are the arena’s own: every tread where the plan has it and as high, its rail on the line the plan stops you at, a well in the gallery’s floor over each from end to end, and the gallery’s posts where its handrail’s put',
      climbs.length === 8 && climbs.every((c) => c.corners >= steps * 8 && c.off === 0 && c.treads === steps && c.floored === 0 && c.edges.every((n) => n > 0) && near(c.deck, ARENA.WELL.to, 0.02) && !!c.rail && c.rail[0] < 0.06 && c.rail[1] > c.run - 0.06 && c.rail[2] < ARENA.RAIL.stair / 2 + 0.02) && allBays(shell.posts, ARENA.GUARD.at - 0.04, 0.02) && !!shell.postsHigh && near(shell.postsHigh[0], ARENA.GALLERY, 0.01) && near(shell.postsHigh[1], ARENA.GALLERY + ARENA.GUARD.high, 0.01),
      JSON.stringify({ climbs, posts: Object.values(shell.posts)[0], high: shell.postsHigh }),
    );

    // At the glass between two banks of doors: inside the box round all five, and near none of them.
    const window8 = plan.bays[8];
    await stand(page, { ...plan.at(window8.a, -2.5), yaw: plan.facingIn(window8.a) });
    await walk(page, 2500);
    const glass = await look(page);
    check('[norfolk] at the arena’s glass between two banks of doors nothing’s fetched, nothing’s offered, and the glass stops you', !of(glass, AID).loaded && of(glass, AID).loads === 0 && of(glass, AID).distance > 20 && !said.requests.some((r) => CONCOURSE.test(r)) && !/Scope Arena/.test(glass.prompt) && depth(glass.at) < ARENA.SILL && !glass.state.inside, `${of(glass, AID).distance.toFixed(1)} m from a door; stopped ${depth(glass.at).toFixed(2)} m in; "${glass.prompt}"`);

    // Up to the bank that looks down the pool.
    const pool = bank('plaza');
    await stand(page, { ...plan.at(pool.bay.a, -5), yaw: pool.at.yaw });
    const fetched = await page.waitForFunction((id) => game.explore.interiors.state.interiors.find((i) => i.id === id).loaded, AID, { timeout: 20000 }).then(() => true, () => false);
    await walk(page, 4500);
    const doors = await look(page);
    check('[norfolk] coming up to a bank of doors fetches the concourse and brings up the prompt; but the doors still stop you without F', fetched && of(doors, AID).loads === 1 && said.requests.some((r) => CONCOURSE.test(r)) && /Enter Scope Arena/.test(doors.prompt) && !doors.state.inside && doors.street && depth(doors.at) > -1.5 && depth(doors.at) < pool.bay.inset + 0.1 && !of(doors, ID).loaded, `stopped ${depth(doors.at).toFixed(2)} m in (the doors stand ${pool.bay.inset} in); "${doors.prompt}"`);
    const marks = doors.marks.filter(([, , owner]) => owner === AID);
    check('[norfolk] a mark lies in front of each bank (the near ones drawn), and one inside each now it’s built, not drawn from out here', marks.filter(([when]) => when === 'out').length === 5 && marks.filter(([when, shown]) => when === 'out' && shown).length >= 2 && marks.filter(([when]) => when === 'in').length === 5 && !marks.some(([when, shown]) => when === 'in' && shown), JSON.stringify(marks));
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'interiors-norfolk-arena-doors.png') });

    // In.
    await page.keyboard.press('f');
    const through = await settled(page, true);
    await sleep(700);
    const ringIn = await look(page);
    check('[norfolk] F at the doors: you’re in the concourse, on its carpet, a few steps round from the doors and looking along it', through && ringIn.state.inside === AID && Math.hypot(ringIn.at[0] - pool.arrive.x, ringIn.at[1] - pool.arrive.z) < 0.3 && ringIn.zone === AID && ringIn.dark === 0 && !ringIn.held && ringIn.y > ARENA.FLOOR + 0.04 && ringIn.y < ARENA.FLOOR + 0.2 && near(ringIn.yaw, pool.arrive.yaw, 0.05), JSON.stringify({ at: ringIn.at, y: ringIn.y, yaw: ringIn.yaw, zone: ringIn.zone, dark: ringIn.dark }));
    check('[norfolk] the walls are the concourse’s now, and the only things to do are its five ways out', !ringIn.street && ringIn.onFloor && !ringIn.inWall && ringIn.spots.join() === shell.portals.map((p) => `leave:${AID}:${p.id}`).join(), ringIn.spots.join(', '));
    const camDepth = depth([ringIn.cam[0], ringIn.cam[2]]);
    check('[norfolk] the camera is behind you in the ring, under the deck, with only the walls near you to ask about', Math.hypot(ringIn.cam[0] - ringIn.at[0], ringIn.cam[2] - ringIn.at[1]) > 1.5 && camDepth > ARENA.SILL && camDepth < plan.lane.from && ringIn.cam[1] > 1.2 && ringIn.cam[1] < ARENA.DECK && ringIn.camBlocks > 15 && ringIn.camBlocks <= 110, `${camDepth.toFixed(2)} m in, ${ringIn.cam[1].toFixed(2)} up; ${ringIn.camBlocks} boxes`);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'interiors-norfolk-concourse.png') });

    // Along the carpet, a bay round.
    await walk(page, 5000);
    const round = await look(page);
    check('[norfolk] you walk on round the concourse', round.state.inside === AID && Math.hypot(round.at[0] - ringIn.at[0], round.at[1] - ringIn.at[1]) > 4 && round.onFloor && depth(round.at) > ARENA.SILL + 0.4 && depth(round.at) < plan.lane.from, `${Math.hypot(round.at[0] - ringIn.at[0], round.at[1] - ringIn.at[1]).toFixed(1)} m on, ${depth(round.at).toFixed(2)} m in`);

    // At one of the bowl's doors, two bays round: it's shut, and stays shut.
    const portalAt = plan.bays[8].a + plan.step / 4;
    await stand(page, { ...plan.at(portalAt, 6.6), yaw: plan.facingIn(portalAt) });
    await walk(page, 4000);
    const bowl = await look(page);
    check('[norfolk] the bowl’s doors are shut: you’re stopped at their frames, and nothing offers to open one', bowl.state.inside === AID && depth(bowl.at) > plan.lane.from - 0.26 - 0.4 && depth(bowl.at) < plan.lane.from - 0.26 + 0.02 && !/Enter|Open/.test(bowl.prompt) && bowl.onFloor, `stopped ${depth(bowl.at).toFixed(2)} m in (the frames are at ${plan.lane.from.toFixed(2)}); "${bowl.prompt}"`);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'interiors-norfolk-bowl-door.png') });

    // Toward the windows in the same bay: the benches along the glass, and the glass behind them.
    await stand(page, { ...plan.at(window8.a, 4.6, 2.5), yaw: plan.facingIn(window8.a) + Math.PI });
    await walk(page, 4000);
    const windows = await look(page);
    check('[norfolk] by the windows the benches stop you, short of the glass', windows.state.inside === AID && depth(windows.at) > ARENA.SILL + 0.4 && depth(windows.at) < 2.6 && windows.onFloor, `stopped ${depth(windows.at).toFixed(2)} m in`);

    // Up a flight to the gallery: the concourse's other storey, by way of a storey that's the flight itself.
    const flight = plan.flights[0];
    /** A place `s` metres up the flight from its foot, `in_` from the glass line. */
    const upFlight = (s, in_ = ARENA.STAIR.at) => plan.at(flight.a, in_, flight.foot * (flight.half - s));
    const upIt = (at) => flight.stair.along(at[0], at[1], 6);
    await stand(page, { ...upFlight(-2.2), yaw: flight.stair.yaw });
    await sleep(400);
    const atFoot = await look(page);
    await walk(page, 3300);
    const onFlight = await look(page);
    check(
      '[norfolk] the stairs to the gallery are climbed: part-way up you’re on the flight, as high as its treads, the doors below no longer yours, the camera behind you in its well',
      atFoot.level === 'concourse' && atFoot.y < ARENA.FLOOR + 0.2 && atFoot.out === 5 && onFlight.state.inside === AID && onFlight.level === flight.level && upIt(onFlight.at) > 1.5 && upIt(onFlight.at) < flight.length - 1 && near(onFlight.y, flight.stair.heightAt(upIt(onFlight.at)), 0.2) && onFlight.out === 0 && !onFlight.inWall && onFlight.cam[1] > onFlight.y + 1 && upIt([onFlight.cam[0], onFlight.cam[2]]) < upIt(onFlight.at) - 1.5 && onFlight.camBlocks <= 110,
      JSON.stringify({ level: onFlight.level, up: upIt(onFlight.at), y: onFlight.y, tread: flight.stair.heightAt(upIt(onFlight.at)), out: onFlight.out, cam: onFlight.cam, camBlocks: onFlight.camBlocks }),
    );
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'interiors-norfolk-arena-flight.png') });
    await walk(page, 5200);
    const arrived = await look(page);
    check(
      '[norfolk] and on up to the gallery: on its floor past the head of the flight, the camera up there with you, under where the bowl leans out',
      arrived.state.inside === AID && arrived.level === 'gallery' && upIt(arrived.at) > flight.length + 0.5 && near(arrived.y, ARENA.GALLERY, 0.03) && arrived.out === 0 && !arrived.inWall && arrived.cam[1] > ARENA.GALLERY + 1 && arrived.cam[1] < ARENA.SPRING && arrived.camBlocks <= 110 && !/Step out|Enter/.test(arrived.prompt),
      JSON.stringify({ level: arrived.level, up: upIt(arrived.at), y: arrived.y, cam: arrived.cam, camBlocks: arrived.camBlocks, prompt: arrived.prompt }),
    );
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'interiors-norfolk-arena-gallery.png') });

    // At the head of each flight, what's underfoot: looked for straight down through the scene's own triangles, the
    // arena's and then the concourse's with them, over everything from the nosing of the last tread to the gallery's
    // floor, the width of the well. The arena builds its flights straight and cuts their wells along lines from its
    // centre, so by itself it leaves a wedge open there; the concourse lays floor over it.
    const heads = await page.evaluate(
      ({ G, run }) => {
        const room = game.explore.interiors.current.result;
        const plan = room.plan;
        const shown = (o) => {
          for (let p = o; p; p = p.parent) if (!p.visible) return false;
          return true;
        };
        /** Every level face about the gallery's height under a root, as a triangle on the plan, with the box round it. */
        const level = (root) => {
          const out = [];
          root.updateWorldMatrix(true, true);
          root.traverse((o) => {
            if (!o.isMesh || o.isInstancedMesh || !shown(o)) return;
            const p = o.geometry.attributes.position;
            const index = o.geometry.index;
            const m = o.matrixWorld.elements;
            const corner = (k) => {
              const i = index ? index.getX(k) : k;
              const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
              return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
            };
            const flat = (c) => c[1] > G - 0.005 && c[1] < G + 0.03;
            for (let k = 0, n = index ? index.count : p.count; k < n; k += 3) {
              const a = corner(k);
              if (!flat(a)) continue;
              const [b, c] = [corner(k + 1), corner(k + 2)];
              if (!flat(b) || !flat(c)) continue;
              out.push({ t: [a[0], a[2], b[0], b[2], c[0], c[2]], minX: Math.min(a[0], b[0], c[0]), maxX: Math.max(a[0], b[0], c[0]), minZ: Math.min(a[2], b[2], c[2]), maxZ: Math.max(a[2], b[2], c[2]) });
            }
          });
          return out;
        };
        const on = ({ t: [ax, az, bx, bz, cx, cz] }, x, z) => {
          const d0 = (bx - ax) * (z - az) - (bz - az) * (x - ax);
          const d1 = (cx - bx) * (z - bz) - (cz - bz) * (x - bx);
          const d2 = (ax - cx) * (z - cz) - (az - cz) * (x - cx);
          return (d0 >= -1e-7 && d1 >= -1e-7 && d2 >= -1e-7) || (d0 <= 1e-7 && d1 <= 1e-7 && d2 <= 1e-7);
        };
        const arena = level(game.explore.lobby.arena.group);
        // What's laid is in the very concrete the arena's treads and the gallery's floor are cast in: of all the
        // concourse's meshes, the one that wears the same material as theirs. (By the material, not by a name: a
        // built game's names aren't the palette's.)
        const cast = game.explore.lobby.arena.group.getObjectByName('Concourse frames and stairs');
        const stone = room.group.children.find((o) => o.isMesh && o.material === cast?.material);
        const fitted = stone ? level(stone) : [];
        return {
          same: !!stone,
          flights: plan.flights.map((f) => {
            const L = f.length;
            const head = f.stair.place(L, 0);
            const about = (list) => list.filter((b) => b.maxX > head.x - 3 && b.minX < head.x + 3 && b.maxZ > head.z - 3 && b.minZ < head.z + 3);
            const [theirs, ours] = [about(arena), about(fitted)];
            let [places, open, left, widest] = [0, 0, 0, 0];
            // (Not along the very edge of a tread: which side of it a place on it falls is the last digit's to say.)
            for (let s = L - run + 0.013; s < L + 0.5; s += 0.02)
              for (let side = -1.8; side <= 1.8; side += 0.02) {
                const { x, z } = f.stair.place(s, side);
                const depth = plan.depthOf(x, z);
                // (In from the edge of the bronze that trims the glass side, to a little way onto the deck.)
                if (depth < 1.7 || depth > 4.9) continue;
                places++;
                if (theirs.some((b) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && on(b, x, z))) continue;
                open++;
                if (Math.abs(side) < 0.9) widest = Math.max(widest, s - L);
                if (!ours.some((b) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && on(b, x, z))) left++;
              }
            return { bay: f.bay, places, open, left, widest: +widest.toFixed(3), faces: [theirs.length, ours.length] };
          }),
        };
      },
      { G: ARENA.GALLERY, run: ARENA.STAIR.run },
    );
    check(
      '[norfolk] at the head of every flight there’s floor underfoot: the arena by itself leaves a wedge of its well open past the last tread, a hand wide where you step off, and the concourse’s floor is laid over all of it, in the same concrete',
      heads.same && heads.flights.length === 8 && heads.flights.every((h) => h.places > 4000 && h.open > 600 && h.widest > 0.14 && h.widest < 0.23 && h.left === 0),
      JSON.stringify(heads),
    );
    // And stood on it, where the gap was: on the gallery's floor, not a finger lower or higher.
    await stand(page, { ...upFlight(flight.length + 0.12), yaw: flight.stair.yaw });
    await sleep(500);
    const onJoint = await look(page);
    check('[norfolk] stood where the gap was, you’re on the gallery’s floor', onJoint.state.inside === AID && onJoint.level === 'gallery' && near(onJoint.y, ARENA.GALLERY, 0.01) && near(upIt(onJoint.at), flight.length + 0.12, 0.05), JSON.stringify({ level: onJoint.level, y: onJoint.y, up: upIt(onJoint.at) }));
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'interiors-norfolk-arena-flight-head.png') });

    // Over a bank of doors (the plaza's east bank is under the head of this flight): they're the concourse's, not yours up here.
    const doorsBelow = bank('plaza-east');
    await stand(page, { x: doorsBelow.inside.x, z: doorsBelow.inside.z, yaw: plan.facingIn(doorsBelow.bay.a) + Math.PI });
    await sleep(500);
    const overDoors = await look(page);
    await page.keyboard.press('f');
    await sleep(900);
    const stayed = await look(page);
    check('[norfolk] stood on the gallery over a bank of doors, there’s no way out offered, and F does nothing', overDoors.level === 'gallery' && near(overDoors.y, ARENA.GALLERY, 0.03) && !/Step out|Enter/.test(overDoors.prompt) && stayed.state.inside === AID && stayed.level === 'gallery' && near(stayed.y, ARENA.GALLERY, 0.03) && Math.hypot(stayed.at[0] - overDoors.at[0], stayed.at[1] - overDoors.at[1]) < 0.1, JSON.stringify({ level: overDoors.level, y: overDoors.y, prompt: overDoors.prompt, after: stayed.state.inside }));
    // On toward the upper glass: the gallery's handrail.
    await walk(page, 3500);
    const atRail = await look(page);
    // Back from the bowl's wall toward the well the flight came up through: the guard round it.
    await stand(page, { ...plan.at(flight.a, 6.4), yaw: plan.facingIn(flight.a) + Math.PI });
    await walk(page, 3000);
    const atWell = await look(page);
    // And at one of the bowl's doors up here.
    const upperPortal = plan.bays[2].a + plan.step / 4;
    await stand(page, { ...plan.at(upperPortal, 6.6), yaw: plan.facingIn(upperPortal) });
    await walk(page, 4000);
    const upperBowl = await look(page);
    const upperFace = ARENA.REVEAL.at - ARENA.REVEAL.deep / 2;
    // (A walker is 0.26 m from their middle to their shoulder: world/Explore.js. Touching a rail is that from its near side.)
    const touching = { rail: ARENA.GUARD.at + 0.045 + 0.26, well: ARENA.WELL.to + ARENA.RAIL.guard + 0.26 };
    check(
      '[norfolk] the gallery’s guards hold where they’re drawn: you’re stopped with a shoulder at its handrail, and at the guard round a flight’s well; and at the bowl’s doors, which are shut up here too',
      [atRail, atWell, upperBowl].every((seen) => seen.state.inside === AID && seen.level === 'gallery' && near(seen.y, ARENA.GALLERY, 0.06)) && depth(atRail.at) > touching.rail - 0.02 && depth(atRail.at) < touching.rail + 0.14 && depth(atWell.at) > touching.well - 0.02 && depth(atWell.at) < touching.well + 0.1 && depth(upperBowl.at) > upperFace - 0.26 - 0.4 && depth(upperBowl.at) < upperFace - 0.26 + 0.02 && !/Enter|Open/.test(upperBowl.prompt),
      JSON.stringify({ rail: depth(atRail.at).toFixed(3), touchingIt: touching.rail.toFixed(3), well: depth(atWell.at).toFixed(3), touchingThat: touching.well.toFixed(3), bowl: depth(upperBowl.at).toFixed(2), ys: [atRail.y, atWell.y, upperBowl.y], prompt: upperBowl.prompt }),
    );
    // And across the well's end, over the foot of the flight: walked at along the gallery from beyond it.
    const beyond = plan.at(flight.over - (flight.foot * 3) / (plan.R - ARENA.STAIR.at), ARENA.STAIR.at);
    await stand(page, { ...beyond, yaw: flight.stair.yaw });
    await walk(page, 2600);
    const atEnd = await look(page);
    const [g0, g1] = [flight.rails.guard[0], flight.rails.guard[3]];
    const offEnd = Math.abs((atEnd.at[0] - g0[0]) * (g1[2] - g0[2]) - (atEnd.at[1] - g0[2]) * (g1[0] - g0[0])) / Math.hypot(g1[0] - g0[0], g1[2] - g0[2]);
    check('[norfolk] and at the guard across the well’s end, over the foot of the flight: a shoulder from it, on the gallery’s floor', atEnd.level === 'gallery' && near(atEnd.y, ARENA.GALLERY, 0.06) && upIt(atEnd.at) < 0 && offEnd > 0.26 + ARENA.RAIL.guard / 2 - 0.02 && offEnd < 0.26 + ARENA.RAIL.guard / 2 + 0.1, `${offEnd.toFixed(3)} m from the middle of it; ${upIt(atEnd.at).toFixed(2)} m up the flight`);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'interiors-norfolk-arena-gallery-doors.png') });

    // Down again, with the camera tilted as low as it goes: it's behind you, up the flight, at the height of your eyes.
    await stand(page, { ...upFlight(flight.length + 1.6), yaw: flight.stair.yaw + Math.PI });
    await tilt(page, -0.15);
    await sleep(400);
    await walk(page, 3300);
    const partDown = await look(page);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'interiors-norfolk-arena-flight-down-low.png') });
    await walk(page, 1500);
    const lowerDown = await look(page);
    await walk(page, 3100);
    const downAgain = await look(page);
    await tilt(page, 0.32);
    /** How far the camera is over what's under it there (a tread, the gallery's floor behind the head of the flight, the concourse's), and how far from your eyes. */
    const camOver = (seen) => {
      const s = flight.stair.along(seen.cam[0], seen.cam[2], 0.3);
      const under = s === null || s < 0 ? plan.floor : s > flight.length ? ARENA.GALLERY : flight.stair.heightAt(s);
      return { up: s, by: seen.cam[1] - under, off: Math.hypot(seen.cam[0] - seen.at[0], seen.cam[2] - seen.at[1]) };
    };
    const lows = [partDown, lowerDown, downAgain].map(camOver);
    check(
      '[norfolk] coming down with the camera tilted as low as it goes, it stays over the treads behind you and out of the deck: it comes in toward you, and no closer than it need',
      [partDown, lowerDown].every((seen) => seen.level === flight.level) && lows.every((c) => c.up !== null && c.by > 0.2 && c.off > 1.2) && lows[1].off < 2.9 && lows[1].up > upIt(lowerDown.at) + 1.2 && [partDown, lowerDown, downAgain].every((seen) => !(seen.cam[1] > ARENA.DECK - 0.1 && seen.cam[1] < ARENA.GALLERY + 0.2 && camOver(seen).up > flight.length)),
      JSON.stringify(lows.map((c) => ({ up: +c.up?.toFixed(2), over: +c.by.toFixed(2), off: +c.off.toFixed(2) }))),
    );
    check(
      '[norfolk] and down again to the concourse: its own walls, and its doors, are back',
      partDown.level === flight.level && partDown.y < ARENA.GALLERY - 0.5 && partDown.y > 1 && near(partDown.y, flight.stair.heightAt(upIt(partDown.at)), 0.2) && downAgain.state.inside === AID && downAgain.level === 'concourse' && upIt(downAgain.at) < -0.5 && downAgain.y < ARENA.FLOOR + 0.2 && downAgain.out === 5 && downAgain.onFloor && !downAgain.inWall && downAgain.cam[1] < ARENA.DECK,
      JSON.stringify({ halfway: [partDown.level, upIt(partDown.at), partDown.y], down: [downAgain.level, upIt(downAgain.at), downAgain.y, downAgain.out], cam: downAgain.cam }),
    );

    // Out by another bank: Monticello Avenue's. Walking at its doors doesn't do it; F does.
    const mont = bank('monticello');
    await stand(page, { x: mont.inside.x, z: mont.inside.z, yaw: mont.inside.yaw + Math.PI });
    await walk(page, 2500);
    const atMont = await look(page);
    const line = plan.doorLine(mont.bay);
    await page.keyboard.press('f');
    const outMont = await settled(page, false);
    await sleep(600);
    const street2 = await look(page);
    check('[norfolk] the doors don’t let you walk out, and F at them does: you’re on the paving outside another bank, facing away, with the street’s lists back', atMont.state.inside === AID && depth(atMont.at) > line + 0.3 && /Step out to Monticello Avenue/.test(atMont.prompt) && outMont && street2.state.inside === null && street2.street && Math.hypot(street2.at[0] - mont.at.x, street2.at[1] - mont.at.z) < 0.3 && facing(street2.at, street2.yaw, { x: plan.cx, z: plan.cz }) < -50 && street2.dark === 0 && near(street2.y, ARENA.FLOOR, 0.1) && street2.camBlocks < 80 && street2.spots.filter((s) => !s.startsWith('find:')).join() === start.spots.filter((s) => !s.startsWith('find:')).join(), JSON.stringify({ stopped: depth(atMont.at).toFixed(2), line, prompt: atMont.prompt, at: street2.at, y: street2.y }));

    // In again by a third, on the far side from the plaza.
    const east = bank('east');
    await stand(page, { x: east.at.x, z: east.at.z, yaw: east.at.yaw });
    await sleep(500);
    const atEast = await look(page);
    await page.keyboard.press('f');
    const inEast = await settled(page, true);
    await sleep(500);
    const eastIn = await look(page);
    check('[norfolk] and in again by a third: the same concourse, not built a second time', /Enter Scope Arena/.test(atEast.prompt) && inEast && eastIn.state.inside === AID && Math.hypot(eastIn.at[0] - east.arrive.x, eastIn.at[1] - east.arrive.z) < 0.3 && of(eastIn, AID).loads === 1 && of(eastIn, AID).unloads === 0 && eastIn.onFloor && !eastIn.inWall, JSON.stringify({ at: eastIn.at, prompt: atEast.prompt, loads: of(eastIn, AID).loads }));
    await stand(page, { x: east.inside.x, z: east.inside.z, yaw: east.inside.yaw + Math.PI });
    await sleep(500);
    await page.keyboard.press('f');
    const outEast = await settled(page, false);
    await sleep(500);

    // Away, and it's let go; back at a bank, and it's built again.
    const held = await page.evaluate(() => {
      window.__ringFreed = 0;
      let n = 0;
      game.explore.lobby.group.getObjectByName('Scope Arena concourse').traverse((o) => {
        if (!o.geometry) return;
        n++;
        o.geometry.addEventListener('dispose', () => window.__ringFreed++);
      });
      return n;
    });
    await stand(page, { x: 30, z: 78, yaw: 0 });
    const ringGone = await page.waitForFunction((id) => !game.explore.interiors.state.interiors.find((i) => i.id === id).loaded, AID, { timeout: 15000 }).then(() => true, () => false);
    await sleep(500);
    const far = await look(page);
    const ringLeft = await page.evaluate(() => ({ still: !!game.explore.lobby.group.getObjectByName('Scope Arena concourse'), freed: window.__ringFreed, shell: !!game.explore.lobby.arena.group.getObjectByName('Bowl lining') }));
    check('[norfolk] walked away from all its doors, the concourse is let go: every mesh’s geometry freed, the arena itself untouched', outEast && ringGone && !ringLeft.still && ringLeft.shell && of(far, AID).unloads === 1 && held >= 10 && held <= 18 && ringLeft.freed === held && far.marks.filter(([, , owner]) => owner === AID).length === 5 && far.street, `${held} meshes, ${ringLeft.freed} freed`);
    const brambleton = bank('brambleton');
    await stand(page, { x: brambleton.at.x, z: brambleton.at.z, yaw: brambleton.at.yaw });
    const ringBack = await page.waitForFunction((id) => game.explore.interiors.state.interiors.find((i) => i.id === id).loaded, AID, { timeout: 15000 }).then(() => true, () => false);
    await sleep(400);
    const again2 = await look(page);
    check('[norfolk] and at another bank of doors it’s built again', ringBack && of(again2, AID).loads === 2 && of(again2, AID).unloads === 1 && /Enter Scope Arena/.test(again2.prompt), `"${again2.prompt}"`);
    check('[norfolk] the page had nothing to complain of', said.errors.length === 0, said.errors.slice(0, 4).join(' | '));
  }
  await context.close();
}

// ------------------------------------------------------------------ San Francisco: none; and then one of its own

if (only.includes('sf')) {
  const { context, page, said } = await open('');
  const got = await enter(page, { start: 'street', timeout: 240000 }).then(() => true, () => false);
  check('[sf] you’re let in on Spear St', got);
  if (got) {
    await sleep(1500);
    // (All of it but open.js, which is the few lines the game itself has: world/Explore.js.)
    const SYSTEM = /interiors\/(Interiors|Streamed|Portal|Fade|kit|materials|define|index|shapes|storeys)|cities\/norfolk\/interiors|\/assets\/(Interiors|HallLobby|ArenaConcourse)/;
    const before = await look(page);
    check('[sf] San Francisco lists no interiors: there’s no manager, no door on its street, and none of the system was fetched', before.state === null && !before.spots.some((s) => s.startsWith('interior:')) && !said.requests.some((r) => SYSTEM.test(r)), said.requests.filter((r) => SYSTEM.test(r)).join(', '));

    // The same system, beside San Francisco's street, with a plain room under the sidewalk for it to open.
    const made = await page.evaluate(async () => {
      let shared;
      try {
        shared = await import('/src/cities/shared/interiors/index.js');
      } catch (e) {
        return { skipped: `${e.message}` };
      }
      const ex = game.explore;
      const w = game.players[game.localSide].walk;
      const at = { x: w.pos.x, z: w.pos.z, yaw: w.yaw };
      const room = { minX: at.x - 4, maxX: at.x + 4, minZ: at.z - 3, maxZ: at.z + 3, floor: -40, height: 3.4 };
      window.__was = { rects: ex.rects, colliders: ex.colliders, camRects: ex.camRects, camBlocks: ex.camBlocks, spots: ex.spots, seats: ex.seats, zoneAt: ex.zoneAt, surfaceAt: ex.surfaceAt, groundAt: game.players[game.localSide].groundAt };
      ex.interiors = new shared.Interiors(game, ex, ex.lobby, [
        shared.defineInterior({
          id: 'cellar', name: 'A Plain Lobby', kind: 'lobby', linger: 1,
          // (In past the bench that stands in the middle of the room.)
          portals: [{ id: 'door', at, inside: { x: at.x - 2.5, z: at.z + 1.6, yaw: Math.PI / 2 }, leave: 'Back to Spear St' }],
          load: async () => shared,
          build: (kit) => kit.plainRoom(room),
        }),
      ]);
      return { at, room, street: ex.lobby.constructor.name };
    });
    if (made.skipped) {
      check('[sf] (a built game has no modules to stand the system up from: that part is the dev server’s)', true, made.skipped);
      // (Asking for one is what the page then complains of: that's this check's doing, not the game's.)
      await sleep(300);
      said.errors = said.errors.filter((e) => !/shared\/interiors\/index\.js|status of 404/.test(e));
    } else {
      await sleep(600);
      const door = await look(page);
      check('[sf] given a list, the same system stands beside world/Lobby.js: a door on Spear St, with its prompt', made.street === 'Lobby' && door.spots.includes('interior:cellar:door') && /Enter A Plain Lobby/.test(door.prompt) && door.street, `"${door.prompt}"`);
      await page.keyboard.press('f');
      const went = await settled(page, true);
      await sleep(500);
      const inside = await look(page);
      check('[sf] F: you’re in the room, on its floor, between its walls', went && inside.state.inside === 'cellar' && inside.zone === 'cellar' && !inside.street && inside.onFloor && !inside.inWall && inside.y < -39.5 && inside.spots.join() === 'leave:cellar:door', JSON.stringify({ at: inside.at, y: inside.y, spots: inside.spots }));
      await walk(page, 5000);
      const wall = await look(page);
      check('[sf] its wall stops you', wall.at[0] > inside.at[0] + 2 && wall.at[0] < made.room.maxX - 0.2 && wall.onFloor && wall.cam[1] < -40 + 3.4, `x ${wall.at[0].toFixed(2)} of ${made.room.maxX.toFixed(2)}`);
      if (SHOTS) await page.screenshot({ path: path.join(OUT, 'interiors-sf-room.png') });
      await stand(page, { x: made.at.x - 2.5, z: made.at.z + 1.6, yaw: -Math.PI / 2 });
      await sleep(500);
      const atDoor = await look(page);
      await page.keyboard.press('f');
      const left = await settled(page, false);
      await sleep(500);
      const out = await look(page);
      const same = await page.evaluate(() => {
        const ex = game.explore;
        const w = window.__was;
        return Object.keys(w).filter((k) => (k === 'groundAt' ? game.players[game.localSide].groundAt : ex[k]) !== w[k]);
      });
      check('[sf] F at its door: back on Spear St where you stood, with every one of the street’s lists, its seats and its ground as they were', /Back to Spear St/.test(atDoor.prompt) && left && out.state.inside === null && out.street && same.length === 0 && Math.hypot(out.at[0] - made.at.x, out.at[1] - made.at.z) < 0.3 && Math.abs(out.y) < 0.4, `${same.join(', ') || 'all the same'}; y ${out.y.toFixed(2)}`);
      await page.evaluate(() => game.explore.interiors.dispose());
      const after = await look(page);
      check('[sf] disposed of, nothing of it is left on the street', !after.spots.some((s) => s.startsWith('interior:')) && after.marks.length === 0 && after.street);
    }
    check('[sf] the page had nothing to complain of', said.errors.length === 0, said.errors.slice(0, 4).join(' | '));
  }
  await context.close();
}

await browser.close();
done();
