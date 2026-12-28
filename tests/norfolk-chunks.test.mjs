import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Group, Vector3 } from 'three';
import { CityChunks } from '../src/cities/shared/CityChunks.js';
import { monticelloWells, stationPlanters } from '../src/cities/norfolk/props/MonticelloPlanters.js';
import { streetChunks } from '../src/cities/norfolk/streetChunks.js';

test('Monticello tree wells leave both gaps clear for the camera and sun', () => {
  const sites = [0, 15, 30].map((z, id) => ({ id, at: [0, z], guardRadius: 0.94 }));
  const mesh = monticelloWells(sites, () => 0, { disc() {}, patch() {} });
  checkPlanterRanges(mesh, sites);
});

test('each Monticello station bed has its own camera and shadow range', () => {
  const sites = [0, 15, 30, 45, 90].map((z, id) => ({
    id, at: [0, z], stationBed: { centre: -0.19, halfWidth: 0.53, halfLength: 1.44, skew: 0.013 },
  }));
  const mesh = stationPlanters(sites, () => 0, { disc() {} });
  checkPlanterRanges(mesh, sites);
});

function checkPlanterRanges(mesh, sites) {
  const { rangeSize } = streetChunks({ group: new Group() }).chunks.get('trees-downtown');
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('row', new Group().add(mesh), { cullRanges: true, rangeSize });
  const view = z => new Box3(new Vector3(-2, -1, z - 2), new Vector3(2, 3, z + 2));
  const position = { x: 0, z: 0 };
  const gaps = sites.slice(1).map(({ at: [, z] }, i) => view((sites[i].at[1] + z) / 2));
  for (const [i, gap] of gaps.entries()) {
    chunks.update(position, gap, gaps[(i + 1) % gaps.length]);
    assert.equal(mesh.visible, false);
  }

  let end = 0;
  for (const { at: [, z] } of sites) {
    chunks.update(position, gaps[0], view(z));
    assert.equal(mesh.visible, true);
    const { start, count } = mesh.geometry.drawRange;
    assert.equal(start, end);
    assert.ok(count > 0);
    chunks.update(position, view(z), gaps[1]);
    assert.equal(mesh.visible, true);
    assert.deepEqual(mesh.geometry.drawRange, { start, count });
    end += count;
  }
  assert.equal(end, mesh.geometry.attributes.position.count);
}
