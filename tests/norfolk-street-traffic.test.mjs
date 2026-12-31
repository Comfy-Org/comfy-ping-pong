import assert from 'node:assert/strict';
import * as modules from 'node:module';
import test from 'node:test';
import { Group, Texture } from 'three';

// Keep this import test isolated from tests that already loaded the models.
test('Norfolk loads the map, street builders and fleet independently', async t => {
  if (!modules.registerHooks) return t.skip('module.registerHooks unavailable');
  const models = new URL('../src/vehicles/Cars.js', import.meta.url).href;
  const builders = new Set(['../CityMap', 'Daylight', 'MonticelloLayout', 'StreetBuild', 'StreetSession', 'Traffic', 'streetChunks', 'geometry', 'materials', 'landmarks/parts']
    .map(name => new URL(`../src/cities/norfolk/${name}.js`, import.meta.url).href));
  const survey = new URL('../src/cities/norfolk/osm-scope.json', import.meta.url).href;
  const waterfront = new URL('../src/cities/norfolk/WaterfrontLayout.js', import.meta.url).href;
  const photo = new URL('../src/cities/norfolk/StreetPhoto.js', import.meta.url).href;
  let surveys = 0, layouts = 0, photos = 0;
  const loaded = [];
  let loads = 0;
  const hook = modules.registerHooks({
    load(url, context, next) {
      if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
      if (url.split('?')[0] === survey) surveys++;
      if (url === waterfront) layouts++;
      if (url === photo) photos++;
      if (builders.has(url)) loaded.push(url);
      if (url === models) loads++;
      return next(url, context);
    },
  });
  t.after(() => hook.deregister());

  // The walking floor is available synchronously, even before the map loads.
  const { floors, stream } = await import('../src/cities/norfolk/world.js');
  const explore = {};
  floors({ scene: new Group() }, explore);
  assert.ok(explore.lobby.rects.length > 1);
  const { STREET } = await import('../src/cities/norfolk/landmarks/PodiumLevels.js');
  assert.equal(explore.lobby.groundAt(-84, 240), STREET + 0.3);
  assert.equal(await explore.lobby.photo(), false);
  assert.equal(surveys, 0);
  assert.equal(layouts, 0);
  assert.deepEqual(loaded, []);

  // A stream can request its chart first. The street reuses that survey.
  const chart = await stream.chart();
  assert.ok(chart.blocks.length && chart.streets.length && chart.credit);
  assert.equal(await stream.chart(), chart);
  assert.equal(surveys, 1);
  assert.equal(layouts, 1);
  assert.deepEqual(loaded, []);
  await import('../src/cities/norfolk/StreetBuild.js');
  assert.equal(surveys, 1);
  assert.equal(layouts, 1);
  assert.deepEqual(new Set(loaded), builders);
  const { streetChunks } = await import('../src/cities/norfolk/streetChunks.js');
  const group = new Group();
  const chunks = streetChunks({ group });
  assert.equal(loads, 0);
  const fittings = await chunks.prefetchId('monticello-platform');
  assert.equal(await chunks.prefetchId('traffic-signals'), fittings);
  assert.equal(loads, 1);
  assert.equal(group.children.length, 0);
  assert.equal(photos, 0);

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

test('street props share a download while keeping independent installation', async () => {
  const { streetChunks } = await import('../src/cities/norfolk/streetChunks.js');
  const group = new Group(), chunks = streetChunks({ group });
  const ids = ['lamps-downtown', 'railings-granby', 'railings-quay', 'railings-marine', 'railings-landing',
    'monticello-planters', 'trees-downtown', 'trees-plaza', 'trees-brambleton', 'trees-brambleton-centre', 'trees-saint-pauls',
    'verge-saint-pauls', 'wells-saint-pauls'];
  const source = chunks.chunks.get(ids[0]).source;
  assert.ok(source);
  for (const id of ids) assert.equal(chunks.chunks.get(id).source, source);
  await chunks.prefetchId(ids[0]);
  assert.equal(group.children.length, 0);
  for (const id of ids) assert.equal(chunks.get(id), undefined);
});

test('each street visit restores its own camera, scene, walking bounds and watcher', async t => {
  if (!modules.registerHooks) return t.skip('module.registerHooks unavailable');
  const hook = modules.registerHooks({
    load(url, context, next) {
      return url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context);
    },
  });
  t.after(() => hook.deregister());
  const { Ground } = await import('../src/cities/norfolk/Ground.js');
  const { enterStreet } = await import('../src/cities/norfolk/StreetSession.js');
  const scene = new Group(), room = new Group(), player = { root: new Group(), paddle: { group: new Group() } };
  scene.add(room, player.root);
  const camera = { updateProjectionMatrix() {} }, explore = {};
  const street = new Ground({ scene, camera, players: [player], localSide: 0, stream: true, sfx: {} }, explore);
  let watchers = 0;
  street.chunks = { watch() { watchers++; return () => watchers--; } };
  street.traffic = {};
  street._enter = enterStreet;
  street._skyMesh = new Group();
  camera.position = player.root.position;
  player.walk = { pos: player.root.position };
  street._nearby = () => {};
  const spans = [];
  street._aim = (_, __, span) => spans.push(span);
  street.update(0.1);
  for (const far of [300, 6000]) {
    camera.far = far;
    const rects = explore.rects = [];
    const fog = scene.fog = {}, background = scene.background = {};
    street.enter();
    assert.equal(watchers, 1);
    assert.ok(street.active && street.group.visible && player.root.visible && !room.visible);
    assert.equal(explore.rects, street.rects);
    assert.equal(player.groundAt(0, 0), street.groundAt(0, 0));
    assert.equal(camera.far, Math.max(far, 5200));
    street.update(0.1);
    assert.deepEqual(spans.splice(0), [120]);
    const replacement = player.groundAt = () => 7;
    street.leave();
    street.update(0.1);
    assert.equal(spans.length, 0);
    assert.equal(watchers, 0);
    assert.ok(!street.active && !street.group.visible && room.visible);
    assert.equal(explore.rects, rects);
    assert.equal(player.groundAt, replacement);
    assert.equal(scene.fog, fog);
    assert.equal(scene.background, background);
    assert.equal(camera.far, far);
  }
});
