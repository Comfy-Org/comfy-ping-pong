import assert from 'node:assert/strict';
import * as modules from 'node:module';
import test from 'node:test';
import { Group, Texture } from 'three';

// Keep this import test isolated from tests that already loaded the models.
test('Norfolk waits for the street fittings before loading the fleet', async t => {
  if (!modules.registerHooks) return t.skip('module.registerHooks unavailable');
  const models = new URL('../src/vehicles/Cars.js', import.meta.url).href;
  let loads = 0;
  const hook = modules.registerHooks({
    load(url, context, next) {
      if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
      if (url === models) loads++;
      return next(url, context);
    },
  });
  t.after(() => hook.deregister());

  await import('../src/cities/norfolk/world.js');
  const { streetChunks } = await import('../src/cities/norfolk/streetChunks.js');
  const group = new Group();
  const chunks = streetChunks({ group });
  assert.equal(loads, 0);
  const fittings = await chunks.prefetchId('monticello-platform');
  assert.equal(await chunks.prefetchId('traffic-signals'), fittings);
  assert.equal(loads, 1);
  assert.equal(group.children.length, 0);

  // Only after the probe is ready should the fleet join the scene.
  const { trafficFinishes } = await import('../src/cities/norfolk/materials.js');
  const { norfolkRoutes } = await import('../src/cities/norfolk/Traffic.js');
  const probe = new Texture();
  const traffic = fittings.makeStreetTraffic(group, norfolkRoutes, {
    enabled: false, finishes: trafficFinishes(probe),
  });
  const fleet = norfolkRoutes.flatMap(route => route.fleet);
  assert.deepEqual(traffic.vehicles.map(car => car.kind), fleet.map(model => model.kind));
  assert.equal(group.children.length, fleet.length);
  for (const { obj } of traffic.vehicles) {
    assert.equal(obj.visible, false);
    let reflective = false;
    obj.traverse(mesh => { if (mesh.material?.envMap === probe) reflective = true; });
    assert.ok(reflective);
  }
  traffic.setEnabled(true);
  assert.ok(traffic.vehicles.every(car => car.obj.visible));
});
