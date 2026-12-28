import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Group, Vector3 } from 'three';
import { CityChunks } from '../src/cities/shared/CityChunks.js';
import { monticelloWells } from '../src/cities/norfolk/props/MonticelloPlanters.js';
import { streetChunks } from '../src/cities/norfolk/streetChunks.js';

test('Monticello planters leave both gaps clear for the camera and sun', () => {
  const sites = [0, 15, 30].map((z, id) => ({ id, at: [0, z], guardRadius: 0.94 }));
  const mesh = monticelloWells(sites, () => 0, { disc() {}, patch() {} });
  const { rangeSize } = streetChunks({ group: new Group() }).chunks.get('trees-downtown');
  const chunks = new CityChunks(new Group(), []);
  chunks.addStatic('row', new Group().add(mesh), { cullRanges: true, rangeSize });
  const view = z => new Box3(new Vector3(-2, -1, z - 2), new Vector3(2, 3, z + 2));
  const position = { x: 0, z: 0 };
  chunks.update(position, view(7.5), view(22.5));
  assert.equal(mesh.visible, false);

  let end = 0;
  for (const { at: [, z] } of sites) {
    chunks.update(position, view(7.5), view(z));
    assert.equal(mesh.visible, true);
    const { start, count } = mesh.geometry.drawRange;
    assert.equal(start, end);
    assert.ok(count > 0);
    chunks.update(position, view(z), view(22.5));
    assert.equal(mesh.visible, true);
    assert.deepEqual(mesh.geometry.drawRange, { start, count });
    end += count;
  }
  assert.equal(end, mesh.geometry.attributes.position.count);
});
