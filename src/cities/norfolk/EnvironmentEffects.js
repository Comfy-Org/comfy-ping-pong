import * as THREE from 'three';
import { environmentEffects as effects, riverFinish } from '../shared/EnvironmentEffects.js';
import { STREET } from './landmarks/PodiumLevels.js';
import { CORE, WALK, edgeFrame } from './frame.js';
import { shore, pier } from './WaterfrontFloor.js';
import { asphalt, avenueLeaf, avenueLeafTips, avenuePaving, concreteDeep, granbyPavers,
  lampGlass, lampPool, leaf, promenadeBrick, rainLines, sidewalk } from './materials.js';

// Cover the exposed edge below grade when the tide recedes. Do not
// move the painted inlet, the decks, the boarding floor or the pool.
function river(street, uniforms, shift) {
  uniforms.currentShift = { value: shift.bearing };
  uniforms.course = { value: shift.course };
  uniforms.channelDrift = { value: new THREE.Vector2() };
  const mesh = street.chunks.get('map-water').group;
  mesh.material = riverFinish(mesh.material, uniforms);
  const pos = mesh.geometry.attributes.position;
  const tidal = [];
  for (let i = 0; i < pos.count; i++) {
    if (pos.getZ(i) > CORE.maxZ || pos.getX(i) < CORE.minX) tidal.push(i);
  }
  const walls = [];
  const side = ([x,z], [u,v]) => walls.push(x,0,z, x,-0.23,z, u,0,v, u,0,v, x,-0.23,z, u,-0.23,v);
  for (const run of [shore.slice(5,24), shore.slice(37,73)]) {
    for (let i = 1; i < run.length; i++) side(run[i - 1], run[i]);
  }
  for (let i = 1; i < pier.pts.length; i++) {
    const { point, length } = edgeFrame(pier.pts[i - 1], pier.pts[i]);
    for (const d of [-pier.width / 2, pier.width / 2]) side(point(0, d), point(length, d));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(walls, 3));
  geometry.computeVertexNormals();
  const mat = concreteDeep().clone();
  mat.side = THREE.DoubleSide;
  mat.color.multiplyScalar(0.34);
  const skirt = new THREE.Mesh(geometry, mat);
  skirt.name = 'Quay below the coping';
  skirt.position.y = STREET;
  street.group.add(skirt);
  let previous = 0;
  return offset => {
    uniforms.channelDrift.value.set(shift.distance,shift.weight);
    if (Math.abs(offset - previous) < 0.00005) return;
    for (const i of tidal) pos.setY(i, offset);
    pos.needsUpdate = true;
    previous = offset;
  };
}

export function environmentEffects(street, power, shift) {
  const wet = new Set([asphalt(), sidewalk(), avenuePaving(), promenadeBrick(), granbyPavers()]);
  const crowns = new Set([leaf(), avenueLeaf(), avenueLeafTips()]);
  // Index the narrow waterfront floor by row once, outside the frame loop.
  const rows = new Map();
  for (const rect of street.rects.slice(1)) {
    for (let z = Math.floor(rect.minZ); z < rect.maxZ; z++) {
      if (!rows.has(z)) rows.set(z, []);
      rows.get(z).push(rect);
    }
  }
  const inside = (x, z) => (x >= CORE.minX && x <= CORE.maxX && z >= CORE.minZ && z <= CORE.maxZ) ||
    rows.get(Math.floor(z))?.some(b => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ);
  return effects(street, {
    inside, grade: STREET, lamps: lampGlass(), lampPool, rainLines, power, river: (s,u) => river(s,u,shift), crowns, watchChunks: false,
    poolInside: site => site.x >= WALK.minX + 3.8 && site.x <= WALK.maxX - 3.8 &&
      site.z >= WALK.minZ + 3.8 && site.z <= WALK.maxZ - 3.8,
    glazing: mesh => mesh === street._towerGlass || mesh === street._shopGlass,
    pavement: mesh => ['streets', 'crossings', 'Lane lines'].includes(mesh.name) || wet.has(mesh.material),
  });
}
