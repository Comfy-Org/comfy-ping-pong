// Deterministic browser-only weather. Neither the game nor the watcher
// needs test flags, a replacement clock, or a viewer-facing control.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { launch, URL } from './env.mjs';

const dir = 'var/norfolk-environment';
await mkdir(dir, { recursive: true });
const browser = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 1040, height: 660 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 1600)); });
  const day = Date.parse('2027-06-21T15:00:00-04:00');
  let now = day, current = {}, pool;
  await page.clock.setFixedTime(new Date(day));
  await page.route(/__(weather|water)\.json$/, route => {
    if (current.offline) return route.fulfill({ status: 200, body: '' });
    const data = route.request().url().endsWith('__water.json') ? { feet: current.feet ?? 1.4 } :
      { source: 'observation', cloud: 0.08, rain: 0, wind: 11, bearing: 280, visibility: 16000, ...current };
    return route.fulfill({ json: { ...data, sourceAt: now, fetchedAt: now, status: 'live' } });
  });
  await page.goto(URL + '?city=norfolk&npcs=0');
  await page.click('[data-a=ai]');
  await page.waitForFunction(() => window.game && !game.curtain && game.explore?.active &&
    !game.explore.cinematic && game.explore.world === 'lobby', null, { timeout: 120000 });
  const street = { from: [-170, 0.25, 360], to: [-168, 4.9, 301], fov: 64 };
  const quay = { from: [-188, 0.09, 1062], to: [-152, -1.5, 1025], fov: 55 };
  const pier = { from: [-426.5, 0.12, 780], to: [-405, -1.5, 767], fov: 58 };
  const shots = [
    ['day', {}, street], ['rain', { rain: 0.97, cloud: 1, wind: 29 }, street],
    ['fog', { visibility: 180 }, street], ['night', {}, street],
    ['low', { feet: -2 }, quay], ['high', { feet: 6 }, quay],
    ['pier-low', { feet: -2 }, pier], ['pier-high', { feet: 6 }, pier],
    ['offline', { offline: true }, street],
  ];
  for (const [name, fixture, shot] of shots) {
    current = fixture;
    now = day + (name === 'night' ? 8 : name === 'offline' ? 25 : 0) * 3600000;
    await page.clock.setFixedTime(new Date(now));
    const stats = await page.evaluate(async shot => {
      const world = game.explore.lobby, env = world.environment;
      await env.poll();
      env.update(3600);
      await world.photo({ ...shot, span: 160 });
      const mesh = key => world.group.getObjectByName(key);
      const river = world.chunks.get('map-water').group.geometry.attributes.position;
      return { ...env.state, fog: game.scene.fog.far, light: mesh('Lantern pools').visible,
        lit: world._towerGlass.material.customProgramCacheKey(), fill: world.hemi.intensity,
        drops: mesh('Passing rain').visible ? mesh('Passing rain').geometry.drawRange.count : 0,
        roughness: mesh('streets').material.roughness, pool: mesh('Reflecting pool').position.y,
        heights: [...new Set(Array.from({ length: river.count }, (_, i) => river.getY(i)))] };
    }, shot);
    await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 92 });
    console.log(name, stats.heights, stats.drops, stats.night, stats.cloud, stats.offset);
    assert.equal(errors.length, 0, errors.slice(0, 2).join('\n'));
    if (name === 'night') assert.ok(stats.light && stats.fill > 0.45 && stats.night > 0.99 && stats.lit === 'norfolk-night');
    if (name === 'rain') assert.ok(stats.drops > 50 && stats.roughness < 0.4 && stats.wetness > 0.9);
    if (name === 'fog') assert.ok(stats.fog < 120);
    if (name === 'day' || name === 'offline') assert.ok(!stats.light && !stats.drops && stats.roughness > 0.98);
    if (name === 'offline') assert.ok(Math.abs(stats.cloud - 0.21) < 1e-6 && Math.abs(stats.offset) < 0.001);
    if (fixture.feet !== undefined) {
      const offset = fixture.feet < 0 ? -0.18 : 0.14;
      assert.ok(stats.heights.includes(0) && stats.heights.some(h => Math.abs(h - offset) < 0.001));
    }
    if (name === 'day') pool = stats.pool;
    assert.equal(stats.pool, pool);
  }
} finally {
  await browser.close();
}
