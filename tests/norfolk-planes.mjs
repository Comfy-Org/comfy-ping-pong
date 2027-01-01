// Only Playwright intercepts the local snapshots. No test planes,
// alternate clock or camera controls are shipped in the game.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { launch, URL } from './env.mjs';
import { airspace } from '../src/cities/norfolk/Aircraft.js';
import { aircraftTracks, kinds } from '../src/cities/shared/AircraftFeed.js';

const dir = 'var/norfolk-environment';
await mkdir(dir, { recursive: true });
const day = Date.parse('2027-06-21T17:00:00Z'), night = Date.parse('2027-06-22T04:00:00Z');
function fixture(at) {
  const aircraft = kinds.map((kind, i) => ({
    id: String(1000 + i * 1000), kind, lat: airspace.latitude + 0.115 + i * 0.01, lon: airspace.longitude,
    altitude: 2900, speed: 85, heading: 112.5, vertical: 0, positionAt: at,
  }));
  aircraft.push({ ...aircraft[0], id: 'ground', altitude: 0 });
  return { status: 'live', source: airspace.primary.name, fetchedAt: at, sourceAt: at, aircraft };
}

// Select a clear sightline from inside downtown. Keep the original
// positions, speeds and fix ages when replaying the same pass at night.
function view(data, when) {
  const tracks = aircraftTracks(airspace);
  tracks.accept(data, when);
  const from = [0, 145, 0];
  let best;
  for (const p of tracks.sample(when).values()) {
    const range = Math.hypot(p.x, p.y - from[1], p.z);
    const size = { airliner: 39, regional: 27, prop: 11, military: 16, helicopter: 14 }[p.kind];
    const angle = size * (1.1 + 3.4 * range / (range + 13000)) / range;
    const [dx, , dz] = airspace.toward(p.heading);
    const broadside = 1 - Math.abs((dx * p.x + dz * p.z) / range);
    const score = angle * (0.4 + broadside);
    if (p.y <= from[1] || best && score <= best.score) continue;
    const to = [p.x, p.y - from[1], p.z].map((d, i) => from[i] + d * 150 / range);
    best = { score, shot: { from, to, fov: Math.min(55, 190 * angle), span: 150 } };
  }
  return best?.shot;
}

const browser = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 1000)); });
  let current = fixture(day);
  await page.clock.setFixedTime(new Date(day));
  await page.route(/__planes\.json$/, route => route.fulfill({ json: current }));
  await page.route(/__(weather|water)\.json$/, route => route.fulfill({ json: { status: 'offline' } }));
  await page.goto(URL + '?city=norfolk&npcs=0&traffic=0');
  await page.click('[data-a=ai]');
  await page.waitForFunction(() => window.game && !game.curtain && game.explore?.active &&
    !game.explore.cinematic && game.explore.world === 'lobby', null, { timeout: 120000 });

  async function sample(data, at, shot) {
    current = data;
    await page.clock.setFixedTime(new Date(at));
    const stats = await page.evaluate(async shot => {
      const world = game.explore.lobby;
      await world.aircraft.poll();
      world.environment.update(3600);
      world.aircraft.update(world.environment.state.night);
      await world.photo(shot);
      const group = world.group.getObjectByName('Sky traffic');
      const lights = group.getObjectByName('Navigation lights');
      const bodies = group.children.filter(m => m !== lights && m.visible);
      const matrix = group.matrix.clone();
      bodies[0]?.getMatrixAt(0, matrix);
      const nose = group.position.clone().set(0, 0, -1).transformDirection(matrix);
      return { count: bodies.reduce((n, m) => n + m.count, 0), lights: lights.count, nose: nose.x,
        names: bodies.map(m => m.name), range: Math.hypot(...matrix.elements.slice(12, 15)), far: game.camera.far };
    }, shot);
    assert.equal(errors.length, 0, errors.slice(0, 2).join('\n'));
    return stats;
  }
  const shot = view(current, day);
  const sun = await sample(current, day, shot);
  assert.equal(sun.count, 5);
  assert.deepEqual(sun.names.sort(), [...kinds].sort());
  assert.ok(sun.range > sun.far && sun.nose > 0.999 && sun.lights === 0);
  const dark = await sample(fixture(night), night, shot);
  assert.ok(dark.count === 5 && dark.lights >= 15);
  const blink = await sample(current, night + 400, shot);
  assert.notEqual(blink.lights, dark.lights);
  const offline = await sample({ status: 'offline', fetchedAt: night, aircraft: [] }, night, shot);
  assert.equal(offline.count + offline.lights, 0);
  const expired = await sample(fixture(day), day + 125000, shot);
  assert.equal(expired.count, 0);

  // APIRequestContext bypasses page routes, but reads the preview only.
  const live = await page.request.get(URL + '__planes.json').then(r => r.json()).catch(() => null);
  const now = Date.now();
  const real = view(live, now);
  const source = real ? live : fixture(now);
  const camera = real ?? view(source, now);
  for (const [name, at] of [['day', day], ['night', night]]) {
    const shift = at - now;
    const replay = { ...source, fetchedAt: source.fetchedAt + shift, sourceAt: source.sourceAt + shift,
      aircraft: source.aircraft.map(p => ({ ...p, positionAt: p.positionAt + shift })) };
    const stats = await sample(replay, at, camera);
    assert.ok(stats.count > 0 && (name === 'day' ? stats.lights === 0 : stats.lights > 0));
    await page.screenshot({ path: dir + '/planes-' + name + '.jpg', quality: 96 });
    console.log(name, real ? 'live snapshot' : 'test fixture', stats.count, 'aircraft,', stats.lights, 'lights');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
