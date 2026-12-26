// The public interiors (src/cities/shared/interiors), in a browser, in both cities.
//
//   node tests/interiors-test.mjs [--url=…] [--only=norfolk,sf] [--shots]
//
//   norfolk   ?city=norfolk: nothing of Chrysler Hall's foyer is fetched on the plaza; it's fetched as you come up
//             the steps; F at the door takes you in; you walk about in it and its walls hold; F takes you out; it's
//             let go once you've walked away, and built again when you're back. And its plan still fits the hall.
//   sf        San Francisco has no interiors: none of the system is fetched, and its street is as it was. Then the
//             same system is stood up beside its street with a plain room, to show it's the city's list and not
//             the city that it runs on. (That part needs the dev server: a built game has no modules to ask for.)
//
// --shots saves a picture of each into --out (screenshots/). tests/interiors.test.mjs is the part without a browser.
import { launch, tally, arg, has, sleep, enter, URL, OUT } from './env.mjs';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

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
      prompt: document.querySelector('.hud .prompt')?.textContent ?? '',
      held: !!ex.cinematic,
      dark: fade ? +fade.style.opacity : 0,
      state: it?.state ?? null,
      street: ex.rects === ex.lobby.rects && ex.colliders === ex.lobby.colliders && ex.camRects === ex.lobby.camRects && ex.camBlocks === ex.lobby.camBlocks,
      spots: ex.spots.map((s) => s.id),
      marks: it?.markers.list.map((m) => [m.when, m.group.visible]) ?? [],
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
    check('[norfolk] the city lists one interior, a foyer, with three doors', start.state?.interiors.length === 1 && hall?.kind === 'foyer' && hall.portals.join() === 'plaza-north,plaza-south,charlotte', JSON.stringify(start.state?.interiors.map((i) => [i.id, i.kind, i.portals])));
    check('[norfolk] on the plaza none of it is fetched or built: the door is over twenty metres off', hall && !hall.loaded && hall.loads === 0 && hall.distance > 20 && !said.requests.some((r) => HALL.test(r)), `${hall?.distance.toFixed(1)} m; ${said.requests.filter((r) => HALL.test(r)).join(', ')}`);
    check('[norfolk] the street has a spot for each door, and you’re on the street’s own walls', start.street && start.spots.filter((s) => s.startsWith(`interior:${ID}:`)).length === 3 && !start.state.inside, start.spots.join(', '));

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
      return {
        hall: street.hall.box,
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
    check('[norfolk] and each door is a door: the hall’s own glazed vestibule is between where you stand outside and where you stand inside', !!fit.doors && fit.portals.every((p) => (p.id === 'charlotte' ? near(p.at.x, p.inside.x) && p.at.z > h.maxZ && p.inside.z < h.maxZ - 6.6 : near(p.at.z, p.inside.z) && p.at.x < h.minX && p.inside.x > west + 1.32)), JSON.stringify(fit.portals));

    // Walk into the wall without pressing F: a building still stops you.
    const door = fit.portals[0];
    await stand(page, { x: h.minX - 7, z: door.at.z, yaw: Math.PI / 2 });
    await walk(page, 6500);
    const top = await look(page);
    check('[norfolk] walking up the steps fetches it, and brings up the door’s prompt; but the wall still stops you without F', top.at[0] > h.minX - 0.6 && top.at[0] < h.minX + 0.2 && !top.state.inside && top.street && /Enter Chrysler Hall/.test(top.prompt) && top.state.interiors[0].loaded && top.state.interiors[0].loads === 1 && said.requests.some((r) => HALL.test(r)), `stopped at x ${top.at[0].toFixed(2)} (the wall is at ${h.minX.toFixed(2)}); "${top.prompt}"; loaded ${top.state.interiors[0].loaded}`);
    check('[norfolk] a mark lies in front of each door (and none inside, from out here)', top.marks.filter(([when, shown]) => when === 'out' && shown).length === 3 && !top.marks.some(([when, shown]) => when === 'in' && shown), JSON.stringify(top.marks));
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
    check('[norfolk] walked away, it’s let go: out of the scene, and every one of its meshes’ geometry freed', gone && !left.still && away.state.interiors[0].unloads === 1 && holds.meshes >= 10 && holds.meshes <= 16 && left.freed === holds.meshes && away.marks.length === 3, `${holds.meshes} meshes, ${left.freed} freed`);
    await stand(page, { x: h.minX - 4, z: south.at.z, yaw: Math.PI / 2 });
    const back = await page.waitForFunction((id) => game.explore.interiors.state.interiors.find((i) => i.id === id).loaded, ID, { timeout: 15000 }).then(() => true, () => false);
    const again = await look(page);
    check('[norfolk] and back at the steps it’s built again', back && again.state.interiors[0].loads === 2 && again.state.interiors[0].unloads === 1);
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
    const SYSTEM = /interiors\/(Interiors|Streamed|Portal|Fade|kit|materials|define|index)|cities\/norfolk\/interiors|\/assets\/(Interiors|HallLobby)/;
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
