// The cities: ?city=norfolk boots Norfolk (Scope Plaza and downtown round it, from OpenStreetMap), and no
// city in the address, or ?city=sf, boots San Francisco as it always has, with nothing of Norfolk fetched.
//
//   node tests/norfolk-test.mjs [--url=…] [--only=data,norfolk,sf,stream] [--shots]
//
//   data      the kept map data, and what the scene's plan makes of it (no browser)
//   norfolk   the start screen, the load, what's built (every footprint, the plaza, the two landmarks), your
//             character on the plaza, walking, walls, the map in the corner, the three fixed views
//   sf        the start screen and a start on Spear St and in the office: all as before, and none of Norfolk's files
//   stream    ?city=norfolk&stream=1: the walk sets out from Scope Plaza and gets somewhere, on the shared overlay
//
// --shots saves a picture of each into --out (screenshots/).
import { launch, tally, arg, has, sleep, URL, OUT, ROOT } from './env.mjs';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const only = arg('only', 'data,norfolk,sf,stream').split(',');
const SHOTS = has('shots');
if (SHOTS) mkdirSync(OUT, { recursive: true });
const { check, done } = tally();
const SIZE = { width: 1280, height: 800 };

const data = JSON.parse(readFileSync(path.join(ROOT, 'src/cities/norfolk/osm-scope.json'), 'utf8'));
const SCOPE = data.buildings.find((b) => b.name === 'Scope Arena');
const HALL = data.buildings.find((b) => b.name === 'Chrysler Hall');

// ------------------------------------------------------------------ the map data

if (only.includes('data')) {
  check('[data] the map data is OpenStreetMap’s, centred on Scope Plaza, and says so', /OpenStreetMap/.test(data.source) && Math.abs(data.origin.lat - 36.8529) < 1e-6 && Math.abs(data.origin.lon + 76.2869) < 1e-6 && data.radius >= 550 && data.radius <= 650, `${data.source}; ${data.origin.lat}, ${data.origin.lon}; ${data.radius} m`);
  check('[data] hundreds of footprints, the streets the plaza is between, and the plaza itself', data.buildings.length > 250 && data.streets.length > 500 && data.areas.some((a) => a.kind === 'plaza'), `${data.buildings.length} buildings, ${data.streets.length} streets and paths, ${data.areas.length} areas`);
  const named = new Set(data.streets.map((s) => s.name).filter(Boolean));
  const wanted = ['Monticello Avenue', 'Saint Pauls Boulevard', 'East Brambleton Avenue', 'East Charlotte Street', 'Bank Street'];
  check('[data] Monticello, St Pauls, Brambleton, Charlotte and Bank are all in it by name', wanted.every((n) => named.has(n)), wanted.filter((n) => !named.has(n)).join(', ') || `${named.size} named streets`);
  // The arena is round: every point of its outline is the same distance from their middle.
  const mid = SCOPE.p.reduce((m, p) => [m[0] + p[0] / SCOPE.p.length, m[1] + p[1] / SCOPE.p.length], [0, 0]);
  const radii = SCOPE.p.map((p) => Math.hypot(p[0] - mid[0], p[1] - mid[1]));
  check('[data] Scope’s arena is there, and round: about 105 m across', !!SCOPE && Math.max(...radii) - Math.min(...radii) < 1.5 && Math.abs(radii[0] - 52.7) < 2, `${SCOPE.p.length} points, ${Math.min(...radii).toFixed(1)}…${Math.max(...radii).toFixed(1)} m from the middle`);
  check('[data] Chrysler Hall is there, across the plaza from it', !!HALL && Math.hypot(HALL.p[0][0] - mid[0], HALL.p[0][1] - mid[1]) < 200, `${HALL?.p.length} points`);
  check('[data] no picture of any kind is kept with it: shapes, names and heights only', !/\.(jpe?g|png|webp)|streetview|googleapis/i.test(JSON.stringify(data)));
}

// ------------------------------------------------------------------ in a browser

const browser = only.some((s) => s !== 'data') ? await launch() : null;

/** A fresh page at `query`, with everything it says and asks for kept. */
async function open(query) {
  const context = await browser.newContext({ viewport: SIZE, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const said = { errors: [], warnings: [], requests: [] };
  page.on('console', (m) => (m.type() === 'error' ? said.errors.push(m.text()) : m.type() === 'warning' && said.warnings.push(m.text())));
  page.on('pageerror', (e) => said.errors.push(`${e.message}`));
  page.on('requestfailed', (r) => said.errors.push(`failed: ${r.url()} ${r.failure()?.errorText ?? ''}`));
  page.on('request', (r) => said.requests.push(new globalThis.URL(r.url()).pathname));
  await page.goto(`${URL}${query}`);
  return { context, page, said };
}

const inTheStreet = (page, timeout = 120000) =>
  page.waitForFunction(() => window.game && !game.curtain && document.querySelector('.lobby').hidden && game.explore.active && !game.explore.cinematic && game.explore.world === 'lobby', null, { timeout });

/** Norfolk's own files: the scene's chunk (built or not), and the map data if it's fetched by itself. */
const NORFOLK = /cities\/norfolk\/(world|Ground|plan)|osm-scope|\/assets\/world-/;
/** San Francisco's: the office, and the street's map. */
const SF = /\/assets\/office\/|\/assets\/view\//;

if (only.includes('norfolk')) {
  const { context, page, said } = await open('?city=norfolk');
  await page.waitForSelector('.lobby .card.menu');
  const menu = await page.evaluate(() => ({
    city: document.querySelector('.lobby .city')?.textContent ?? '',
    starts: [...document.querySelectorAll('.lobby .start')].map((b) => [b.dataset.id, b.querySelector('b').textContent, b.classList.contains('on')]),
    go: document.querySelector('.lobby [data-a=ai]').textContent,
    more: !!document.querySelector('.lobby .part.more'),
    game: !!window.game,
  }));
  check('[norfolk] the start screen says which city it is, and offers Scope Plaza', /Norfolk/.test(menu.city) && menu.starts.length === 1 && menu.starts[0][0] === 'plaza' && menu.starts[0][1] === 'Scope Plaza' && menu.starts[0][2] && menu.go === 'Start on Scope Plaza', JSON.stringify(menu));
  check('[norfolk] with no office over the street, it offers no narrator and no room to host', !menu.more && !menu.game);
  if (SHOTS) await page.screenshot({ path: path.join(OUT, 'norfolk-start.png') });
  const t0 = Date.now();
  await page.click('[data-a=ai]');
  const got = await inTheStreet(page).then(() => true, () => false);
  check('[norfolk] you’re let in, standing in the street-level world', got, `${Date.now() - t0} ms`);
  if (got) {
    await sleep(1200);
    const s = await page.evaluate(() => {
      const g = window.game;
      const ex = g.explore;
      const street = ex.lobby;
      const me = g.players[g.localSide];
      const w = me.walk;
      const v = me.root.position.clone().setY(1).project(g.camera);
      const tris = (o) => (o?.geometry ? (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 : 0);
      const named = (n) => street.group.getObjectByName(n);
      return {
        city: g.city.id,
        url: location.search,
        world: ex.world,
        stats: street.stats,
        fleet: street.traffic?.vehicles.map(({ obj }) => [obj.position.x, obj.position.z]) ?? [],
        at: [w.pos.x, w.pos.z],
        place: g.place.at,
        zone: ex.zone,
        zoneName: street.zoneAt(w.pos.x, w.pos.z).name,
        me: { id: me.def.id, visible: me.root.visible, model: !!me.model, onScreen: Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1, y: me.root.position.y },
        massing: tris(street.massing),
        outlines: named('building outlines')?.geometry.attributes.position.count ?? 0,
        plaza: tris(named('Scope Plaza')),
        pool: (() => {
          const water = named('Reflecting pool');
          if (!water) return null;
          const { x, z } = water.position;
          const edge = ex.colliders.find((c) => c.name === 'pool' && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ);
          return { blocked: !!edge, jets: tris(named('Fountain jets')), reflected: !!water.material.envMap, terrace: edge && street.groundAt(edge.minX - 0.3, z) };
        })(),
        steps: street.hall && Array.from({ length: 21 }, (_, i) => street.groundAt(street.hall.box.minX - 5 + i / 4, 62)),
        obstructed: g.city.tour.stops.filter(({ at: [x, z] }) => ex.colliders.some((c) =>
          x > c.minX - 0.26 && x < c.maxX + 0.26 && z > c.minZ - 0.26 && z < c.maxZ + 0.26)).map((stop) => stop.id),
        streets: tris(named('streets')),
        sidewalks: tris(named('sidewalks')),
        arena: street.arena ? { r: street.arena.radius, centre: street.arena.centre, top: street.arena.top, meshes: street.arena.group.children.length } : null,
        hall: street.hall ? { box: street.hall.box, meshes: street.hall.group.children.length } : null,
        sun: { shadows: street.sun.castShadow, y: street.sun.position.y - street.sun.target.position.y },
        sky: !!named('sky'),
        drawn: { calls: g.renderer.info.render.calls, triangles: g.renderer.info.render.triangles },
        map: street.map?.state ?? null,
        mapEl: (() => {
          const r = document.querySelector('.city-hud .so-map')?.getBoundingClientRect();
          return r ? [r.left, r.top, r.width, r.height].map(Math.round) : null;
        })(),
        // (No car to call, no roof to go up to: cities/StreetLevel.js stands where the elevator would.)
        elevator: ex.elevator?.spot('lobby') === null && !ex.rooftop && !ex.elevator.officeWall ? 'none' : 'one',
        scooters: !!g.scooters.mesh,
        bocce: !!g.bocce.courts,
        office: !!g.officeIn,
        tv: !!window.tv,
      };
    });
    check('[norfolk] it’s Norfolk, and the address still says so', s.city === 'norfolk' && /city=norfolk/.test(s.url) && s.world === 'lobby', `${s.url}`);
    check('[norfolk] every footprint in the map data is built: the two landmarks by hand, the rest as massing', s.stats.buildings === data.buildings.length && s.stats.massed === data.buildings.length - 2 && s.massing > data.buildings.length * 8 && s.outlines > 1000, `${s.stats.buildings} buildings, ${s.stats.massed} massed in ${Math.round(s.massing)} triangles, ${s.outlines / 2} lines`);
    check('[norfolk] the streets, the sidewalks and Scope Plaza’s paving are laid', s.streets > 1000 && s.sidewalks > 1000 && s.plaza > 20 && s.stats.roads > 400 && s.stats.paths > 500, `${s.stats.roads} roads (${s.stats.streets} named streets), ${s.stats.paths} paths; plaza ${Math.round(s.plaza)} triangles`);
    check('[norfolk] Scope’s arena stands on its round footprint, under a dome', !!s.arena && Math.abs(s.arena.r - 52.7) < 2 && s.arena.top > 25 && s.arena.meshes >= 4 && s.stats.landmarks.includes('Scope Arena'), s.arena && `r ${s.arena.r.toFixed(1)} m at (${s.arena.centre.x.toFixed(1)}, ${s.arena.centre.z.toFixed(1)}), ${s.arena.top} m high`);
    check('[norfolk] and Chrysler Hall across the plaza from it', !!s.hall && s.hall.box.maxX - s.hall.box.minX > 50 && s.hall.meshes >= 4 && s.stats.landmarks.includes('Chrysler Hall'), s.hall && JSON.stringify(Object.values(s.hall.box).map(Math.round)));
    check('[norfolk] the fountain has a reflecting pool with a walkable terrace and a solid rim', s.pool?.blocked && s.pool.jets > 0 && s.pool.reflected && s.pool.terrace > 0, JSON.stringify(s.pool));
    check('[norfolk] the steps rise in walkable increments to the front of the hall', s.steps?.[0] === 0 && s.steps.at(-1) > 0.5 && s.steps.every((y, i) => !i || (y >= s.steps[i - 1] && y - s.steps[i - 1] < 0.2)), s.steps && `${new Set(s.steps).size - 1} risers`);
    check('[norfolk] every tour stop has room for the walker', !s.obstructed.length, s.obstructed.join(', '));
    check('[norfolk] your character is on Scope Plaza, on its feet, in the picture', s.me.visible && s.me.onScreen && s.zone === 'scope-plaza' && s.zoneName === 'Scope Plaza' && Math.hypot(s.at[0] - s.place.x, s.at[1] - s.place.z) < 0.5 && Math.abs(s.me.y) < 0.2, `${s.me.id} at (${s.at.map((n) => n.toFixed(1))}), ${s.zoneName}; model ${s.me.model}`);
    check('[norfolk] a low sun with shadows, and a sky', s.sun.shadows && s.sun.y > 100 && s.sky && s.drawn.triangles > 50000, `${s.drawn.calls} draw calls, ${s.drawn.triangles} triangles`);
    check('[norfolk] the map in the corner is up, north to the top, on Scope Plaza, drawn from OpenStreetMap’s shapes', !!s.map && s.map.shown && s.map.north === 'up' && s.map.labels.includes('Scope Plaza') && s.map.city.blocks === data.buildings.length && /OpenStreetMap/.test(s.map.credit) && !!s.mapEl && s.mapEl[2] > 60, s.map && `${s.map.labels.join(', ')}; ${s.map.city.blocks} blocks, ${s.map.city.streets} streets; ${s.map.credit}; at ${s.mapEl}`);
    check('[norfolk] nothing of San Francisco is here: no elevator, no scooters, no courts, no office, no TV', s.elevator === 'none' && !s.scooters && !s.bocce && !s.office && !s.tv && !said.requests.some((r) => SF.test(r)), `elevator: ${s.elevator}; ${said.requests.filter((r) => SF.test(r)).length} of its files asked for`);
    if (SHOTS) await page.screenshot({ path: path.join(OUT, 'norfolk-plaza.png') });

    // Walking: forward is toward the arena.
    await page.keyboard.down('w');
    await sleep(2500);
    await page.keyboard.up('w');
    await sleep(300);
    const walked = await page.evaluate((fleet) => {
      const w = game.players[game.localSide].walk;
      const street = game.explore.lobby;
      const vehicles = street.traffic?.vehicles ?? [];
      const onRoad = vehicles.every(({ obj }) => obj.visible && street.roadAt(obj.position.x, obj.position.z));
      const moving = vehicles.filter(({ obj }, i) => {
        const { x, z } = obj.position;
        return fleet[i] && Math.hypot(x - fleet[i][0], z - fleet[i][1]) > 1;
      }).length;
      return { at: [w.pos.x, w.pos.z], zone: game.explore.zone, onRoad, moving };
    }, s.fleet);
    // Some vehicles may be waiting at the Brambleton light.
    check('[norfolk] ambient vehicles move along the mapped roads', walked.onRoad && walked.moving > 0, `${walked.moving} of ${s.fleet.length} moving`);
    const far = Math.hypot(walked.at[0] - s.at[0], walked.at[1] - s.at[1]);
    check('[norfolk] W walks you across the plaza, toward the arena', far > 2 && walked.at[1] < s.at[1] && walked.zone === 'scope-plaza', `${far.toFixed(1)} m, to (${walked.at.map((n) => n.toFixed(1))})`);

    // Walls: stood in front of Chrysler Hall and walked at it, you're stopped at its face.
    const stopped = await page.evaluate(async (box) => {
      const g = window.game;
      const ex = g.explore;
      const w = g.players[g.localSide].walk;
      const z = (box.minZ + box.maxZ) / 2;
      Object.assign(w.pos, { x: box.minX - 3, z });
      w.yaw = Math.PI / 2;
      ex.yaw = Math.PI / 2 + Math.PI; // (the camera behind you: forward is at the hall)
      await new Promise((r) => setTimeout(r, 200));
      return { x: w.pos.x, z, blocks: ex.camBlocks.length };
    }, s.hall.box);
    await page.keyboard.down('w');
    await sleep(2500);
    await page.keyboard.up('w');
    const wall = await page.evaluate(() => {
      const { x, z } = game.players[game.localSide].walk.pos;
      // (The hall's face isn't quite square to the scene: where it is at this point is the nearest wall's edge.)
      const face = Math.min(...game.explore.colliders.filter((c) => c.name === 'wall' && z > c.minZ && z < c.maxZ && c.maxX > x && c.minX < x + 3).map((c) => c.minX));
      return { x, face, inside: game.explore.colliders.some((c) => x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) };
    });
    check('[norfolk] a building stops you at its wall (and the camera’s told of the walls near you, not all six thousand)', wall.x > stopped.x + 1 && !wall.inside && Math.abs(wall.face - wall.x - 0.26) < 0.05 && wall.face < s.hall.box.minX + 0.5 && stopped.blocks > 0 && stopped.blocks < 400, `from x ${stopped.x.toFixed(1)} to ${wall.x.toFixed(2)}, the hall's face there at ${wall.face.toFixed(2)}; ${stopped.blocks} walls near`);

    // The three fixed views.
    const views = await page.evaluate(async () => {
      const g = window.game;
      const street = g.explore.lobby;
      const out = [];
      for (const [id, shot] of Object.entries(g.city.shots)) {
        const held = await street.photo(id);
        await new Promise((r) => setTimeout(r, 250));
        const c = g.camera.position;
        const w = g.players[g.localSide].walk;
        out.push({ id, file: shot.file, held, off: Math.hypot(c.x - shot.from[0], c.y - shot.from[1], c.z - shot.from[2]), fov: g.camera.fov === shot.fov, hud: getComputedStyle(document.querySelector('.hud')).visibility, map: getComputedStyle(document.querySelector('.city-hud')).visibility, stand: Math.hypot(w.pos.x - shot.stand.x, w.pos.z - shot.stand.z), triangles: g.renderer.info.render.triangles });
      }
      const back = await street.photo(null);
      await new Promise((r) => setTimeout(r, 250));
      return { out, back, fov: g.camera.fov, held: !!g.explore.cinematic, hud: getComputedStyle(document.querySelector('.hud')).visibility };
    });
    check('[norfolk] the three fixed views hold the camera where they say, with nothing over the picture', views.out.length === 3 && views.out.every((v) => v.held && v.off < 0.01 && v.fov && v.hud === 'hidden' && v.map === 'hidden' && v.stand < 0.1 && v.triangles > 50000), views.out.map((v) => `${v.file} (${v.triangles} triangles)`).join(', '));
    check('[norfolk] and the camera’s your own again afterwards', views.back && !views.held && views.fov === 50 && views.hud === 'visible', `fov ${views.fov}`);
  }
  check('[norfolk] the page had nothing to complain of', said.errors.length === 0, said.errors.slice(0, 4).join(' | ') || `${said.warnings.length} warnings`);
  await context.close();
}

if (only.includes('sf')) {
  const PLACES = ['office', 'street', 'bocce', 'ferry', 'pier39'];
  for (const query of ['', '?city=sf']) {
    const { context, page, said } = await open(query);
    await page.waitForSelector('.lobby .card.menu');
    await sleep(1500); // (the game's code is fetched while you read the menu: time for it to have asked for anything it's going to)
    const menu = await page.evaluate(() => ({
      city: !!document.querySelector('.lobby .city'),
      starts: [...document.querySelectorAll('.lobby .start')].map((b) => b.dataset.id),
      on: document.querySelector('.lobby .start.on')?.dataset.id,
      go: document.querySelector('.lobby [data-a=ai]').textContent,
      more: [...document.querySelectorAll('.lobby .part.more [data-a]')].map((b) => b.dataset.a),
    }));
    check(`[sf] ${query || '/'}: the start screen is San Francisco’s, as it was: five places, the office first, the narrator and a room to host`, !menu.city && menu.starts.join() === PLACES.join() && menu.on === 'office' && menu.go === 'Enter the office' && menu.more.join() === 'narr,host', JSON.stringify(menu));
    check(`[sf] ${query || '/'}: and none of Norfolk’s scene is fetched for it`, !said.requests.some((r) => NORFOLK.test(r)), said.requests.filter((r) => NORFOLK.test(r)).join(', '));
    if (query === '') {
      // The street, which is the world Norfolk's stands in for.
      await page.click('.start[data-id=street]');
      await page.click('[data-a=ai]');
      const got = await inTheStreet(page).then(() => true, () => false);
      check('[sf] Spear St: you’re let in on the street', got);
      if (got) {
        await sleep(800);
        const s = await page.evaluate(() => {
          const g = window.game;
          const ex = g.explore;
          const w = g.players[g.localSide].walk;
          return { city: g.city.id, world: ex.world, at: [w.pos.x, w.pos.z], zone: ex.zone, street: ex.lobby.constructor.name, frontage: !!ex.lobby.frontage, elevator: !!ex.elevator.spot('lobby'), roof: !!ex.rooftop, scooters: !!g.scooters.mesh, tv: !!window.tv, narrator: !!g.narrator, url: location.search, far: g.camera.far, pitch: ex.pitch, map: !!document.querySelector('.city-hud') };
        });
        check('[sf] it’s San Francisco’s own street, at its own door, with the elevator, the roof, the scooters, the TV and the narrator', s.city === 'sf' && s.frontage && s.elevator && s.roof && s.scooters && s.tv && s.narrator && Math.hypot(s.at[0] - 5.6, s.at[1] - 12.3) < 0.5 && s.zone === 'street' && !s.map && s.url === '', JSON.stringify(s));
        check('[sf] and its camera begins as it did', Math.abs(s.pitch - 0.25) < 0.02, `pitch ${s.pitch.toFixed(3)}`);
        if (SHOTS) await page.screenshot({ path: path.join(OUT, 'norfolk-sf-street.png') });
      }
      check('[sf] Spear St: the page had nothing to complain of, and asked for nothing of Norfolk’s', said.errors.length === 0 && !said.requests.some((r) => NORFOLK.test(r)), said.errors.slice(0, 4).join(' | '));
    } else {
      // The office: where a game begins if you've never chosen.
      await page.click('[data-a=ai]');
      const got = await page.waitForFunction(() => window.game && !game.curtain && document.querySelector('.lobby').hidden && game.explore.active && !game.explore.cinematic && game.explore.world === 'office', null, { timeout: 180000 }).then(() => true, () => false);
      const s = got ? await page.evaluate(() => ({ city: game.city.id, zone: game.explore.zone, office: !!game.officeIn, players: game.players.length, url: location.search })) : null;
      check('[sf] ?city=sf, the office: you’re let in, in the office', got && s.city === 'sf' && s.office, JSON.stringify(s));
      check('[sf] the office: the page had nothing to complain of, and asked for nothing of Norfolk’s', said.errors.length === 0 && !said.requests.some((r) => NORFOLK.test(r)), said.errors.slice(0, 4).join(' | '));
    }
    await context.close();
  }
  // A city there isn't: San Francisco, and a word in the console.
  const { context, page, said } = await open('?city=atlantis');
  await page.waitForSelector('.lobby .card.menu');
  const starts = await page.evaluate(() => [...document.querySelectorAll('.lobby .start')].map((b) => b.dataset.id));
  check('[sf] a city there isn’t is San Francisco, and says so in the console', starts.join() === PLACES.join() && said.warnings.some((w) => /atlantis/.test(w)) && said.errors.length === 0, said.warnings.join(' | '));
  await context.close();
}

if (only.includes('stream')) {
  const { context, page, said } = await open('?city=norfolk&stream=1&pace=brisk&seed=7&music=0');
  const going = await page.waitForFunction(() => window.stream && window.game && !game.curtain && stream.stats.stops >= 2, null, { timeout: 180000 }).then(() => true, () => false);
  const s = await page.evaluate(() => {
    const g = window.game;
    const st = window.stream;
    if (!g || !st) return null;
    const w = g.players[g.localSide].walk;
    return { city: g.city.id, world: g.explore.world, stops: st.stats.stops, walked: Math.round(st.stats.walked), errors: st.stats.errors, log: st.stats.log.slice(-6), at: w && [w.pos.x, w.pos.z], began: st.walk.trail?.[0], place: st.walk.at, map: st.map.state, here: st.place.state, where: st.where, state: st.state };
  });
  check('[stream] Norfolk’s walk sets out from Scope Plaza and gets to its next places by itself', going && s.city === 'norfolk' && s.world === 'lobby' && s.stops >= 2 && s.errors.length === 0, s && `${s.stops} stops, ${s.walked} m; now ${s.state} at ${s.place}; ${s.errors.join(' | ')}`);
  check('[stream] on the shared overlay: its map names Norfolk’s places north-up, and says where the walker is', !!s && s.map.shown && s.map.north === 'up' && s.map.labels.length > 0 && /OpenStreetMap/.test(s.map.credit) && s.here.shown && !!s.here.name, s && `map: ${s.map.labels.join(', ')}; here: ${s.here.name} · ${s.here.district}`);
  if (SHOTS) await page.screenshot({ path: path.join(OUT, 'norfolk-stream.png') });
  check('[stream] the page had nothing to complain of', said.errors.length === 0, said.errors.slice(0, 4).join(' | '));
  await context.close();
}

await browser?.close();
done();
