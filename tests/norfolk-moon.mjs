// Local browser fixtures only. Use real UTC instants, with no game
// switches, labels or changes to the live snapshots.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { launch, URL } from './env.mjs';

const dir = 'var/norfolk-environment';
await mkdir(dir, { recursive: true });
const browser = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 1200)); });
  const full = '2026-02-01T11:00Z';
  let now = Date.parse(full), current = {};
  await page.clock.setFixedTime(new Date(now));
  await page.route(/__(weather|water)\.json$/, route => {
    const data = route.request().url().endsWith('__water.json') ? { feet: 1.4 } :
      { source: 'observation', cloud: 0, rain: 0, wind: 0, bearing: 0, visibility: 16000, ...current };
    return route.fulfill({ json: { ...data, sourceAt: now, fetchedAt: now, status: 'live' } });
  });
  await page.goto(URL + '?city=norfolk&npcs=0&traffic=0');
  await page.click('[data-a=ai]');
  await page.waitForFunction(() => window.game && !game.curtain && game.explore?.active &&
    !game.explore.cinematic && game.explore.world === 'lobby', null, { timeout: 120000 });

  async function sample(name, stamp, weather = {}, save = false) {
    current = weather;
    now = Date.parse(stamp);
    await page.clock.setFixedTime(new Date(now));
    const stats = await page.evaluate(async () => {
      const world = game.explore.lobby, env = world.environment;
      await env.poll();
      env.update(3600);
      // Both bright nights put the Moon just west of Scope, at almost
      // exactly the same altitude and bearing. Keep the lens fixed.
      await world.photo({ from: [203, 17, 0], to: [3, 36, 2], fov: 20, span: 160 });
      const { sky, sun, hemi } = world.daylight, u = sky.material.uniforms;
      const camera = game.camera, moon = u.uMoon.value;
      const project = v => {
        const p = v.clone().multiplyScalar(sky.geometry.parameters.radius).add(sky.position).project(camera);
        return [(1 + p.x) * innerWidth / 2, (1 - p.y) * innerHeight / 2];
      };
      const center = project(moon);
      const bright = project(moon.clone().addScaledVector(u.uSun.value, 0.01));
      return { center, bright, radius: u.uRadius.value * camera.projectionMatrix.elements[5] * innerHeight / 2,
        altitude: moon.y, lit: u.uLit.value, visible: u.uVisible.value, beam: u.uMoonlight.value,
        fill: hemi.intensity, direct: sun.intensity, night: env.state.night,
        lamps: world.group.getObjectByName('Lantern pools').visible,
        inside: sky.geometry.parameters.radius + sky.position.distanceTo(camera.position) < camera.far };
    });
    if (save) await page.screenshot({ path: dir + '/moon-' + name + '.jpg', quality: 96 });
    assert.ok(stats.inside && stats.fill > 0.45);
    assert.equal(errors.length, 0, errors.slice(0, 2).join('\n'));
    console.log(name, stats.lit, stats.visible, stats.beam, stats.direct);
    return stats;
  }

  // Inspect a small crop of the actual sky. Count bright pixels and
  // compare their centroid with the Sun projected onto the screen.
  async function disc({ center, bright, radius }) {
    const x = Math.floor(center[0]) - 24, y = Math.floor(center[1]) - 24;
    const crop = await page.screenshot({ clip: { x, y, width: 48, height: 48 } });
    return page.evaluate(async ({ png, center, bright, radius, x, y }) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + png;
      await image.decode();
      const ctx = new OffscreenCanvas(48, 48).getContext('2d');
      ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, 48, 48).data;
      const dx = bright[0] - center[0], dy = bright[1] - center[1];
      let count = 0, along = 0;
      for (let i = 0; i < 48 * 48; i++) {
        if (pixels[i * 4 + 1] < 145) continue;
        count++;
        along += (i % 48 + x + 0.5 - center[0]) * dx + (Math.floor(i / 48) + y + 0.5 - center[1]) * dy;
      }
      return { fraction: count / (Math.PI * radius ** 2), towardSun: along / (count * radius * Math.hypot(dx, dy)) };
    }, { png: crop.toString('base64'), center, bright, radius, x, y });
  }

  const bright = await sample('full', full, {}, true);
  assert.ok(bright.night > 0.99 && bright.altitude > 0 && bright.lit > 0.99 && bright.lamps);
  assert.ok(bright.beam > 0.15 && bright.direct > 0.1 && bright.visible > 0.99);
  const round = await disc(bright);
  assert.ok(Math.abs(round.fraction - 1) < 0.12, JSON.stringify(round));
  const quarter = await sample('quarter', '2026-04-24T05:34Z', {}, true);
  assert.ok(quarter.night > 0.99 && quarter.altitude > 0 && Math.abs(quarter.lit - 0.5) < 0.03);
  assert.ok(quarter.direct > 0 && quarter.direct < bright.direct * 0.35);
  const half = await disc(quarter);
  assert.ok(Math.abs(half.fraction - quarter.lit) < 0.09 && half.towardSun > 0.3, JSON.stringify(half));

  // Conjunction is in daylight here. Capture the moonless night and
  // separately check the new Moon above the horizon and after sunset.
  const dark = await sample('new', '2026-01-18T05:00Z', {}, true);
  assert.ok(dark.lit < 0.01 && dark.night > 0.99 && dark.lamps && dark.direct === 0);
  const conjunction = await sample('conjunction', '2026-01-18T19:52Z');
  assert.ok(conjunction.altitude > 0 && conjunction.lit < 0.002 && conjunction.beam === 0);
  const sliver = await sample('young', '2026-01-19T23:00Z');
  assert.ok(sliver.altitude > 0 && sliver.lit < 0.02 && sliver.night > 0.99 && sliver.direct < 0.001);
  const down = await sample('below', '2026-01-10T03:00Z');
  assert.ok(down.lit > 0.5 && down.altitude < 0 && down.visible === 0 && down.direct === 0);
  const day = await sample('day', '2026-01-25T20:00Z');
  assert.ok(day.altitude > 0 && day.visible > 0 && day.visible < quarter.visible / 4 && day.beam === 0 && day.direct > 3);
  for (const weather of [{ cloud: 1 }, { rain: 0.8 }]) {
    const dim = await sample(Object.keys(weather)[0], full, weather);
    assert.ok(dim.lamps && dim.visible < 0.1 && dim.direct < bright.direct / 10);
    assert.ok((await disc(dim)).fraction < 0.05);
  }
} finally {
  await browser.close();
}
