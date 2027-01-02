import { boulevardLayers } from './BoulevardTrees.js';
import { plazaGrove } from './PlazaGrove.js';
import * as THREE from 'three';
import { streetTrees } from '../../shared/StreetTrees.js';
import { indexStaticTriangles } from '../../shared/StaticTriangles.js';
import { monticelloPlanters } from './MonticelloPlanters.js';
import { bark, leaf } from '../materials.js';

/**
 * The mapped trees and the rows laid out around the pool use the same
 * instanced meshes. Smaller lobes use a quarter of the triangles of the main crown.
 *
 * `trees`: [{ id, at: [x, z] }] (plan.js). Each is a little taller or shorter and turned by its id,
 * the same every time. Returns the group to add, and `colliders` (the trunks).
 */
function buildTrees(sites, groundAt, shadows) {
  const group = new THREE.Group();
  group.name = 'trees';
  const colliders = [];
  // Keep the trunk colliders in site order even for rows drawn separately
  // by streetChunks.js. The rows add their contact shade after the pots.
  const avenue = [], centre = [], boulevard = [], grove = [], trees = [];
  const plaza = new THREE.Group();
  if (!sites.length) return { group, plaza, colliders, avenue, centre, boulevard };
  for (const site of sites) {
    const { at: [x, z], guardRadius: r = 0.22 } = site;
    colliders.push({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r, name: 'tree' });
    if (site.boulevard) boulevard.push(site);
    else if (site.brambleton) {
      // The guarded central row has lower spreading branches. Keep
      // the outer trees first for the shared contact-shadow pass.
      if (site.guardRadius && Math.abs(x) < 300) centre.push(site);
      else avenue.push(site);
    } else if (site.grove) grove.push(site);
    else trees.push(site);
  }
  const garden = grove.length ? plazaGrove(grove, groundAt, shadows) : [];
  // Pack both crown shapes once. At every distance this shares at least
  // as many exact corners as the old distant tier. Trunks already have an index.
  const row = streetTrees(trees, { bark, leaf, groundAt, shadows });
  for (const mesh of row) mesh.geometry = indexStaticTriangles(mesh.geometry, { wide: true });
  const pots = trees.filter(t => t.planter);
  const beds = trees.filter(t => t.stationBed);
  const planters = pots.length || beds.length ? monticelloPlanters(pots, beds, groundAt, shadows) : null;
  for (const mesh of garden) {
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false; // CityChunks tests each instance.
  }
  group.add(...row);
  if (garden.length) plaza.add(...garden);
  return { group, colliders, avenue, centre, boulevard, plaza, planters };
}

// Build in contact-shadow order, then attach the beds, scattered trees
// and grove in paint order. Only the trunk colliders span all three.
export function treeLayers(sites, groundAt, shadows) {
  const { group, colliders, planters, plaza, avenue, centre, boulevard } = buildTrees(sites, groundAt, shadows);
  return [
    ['monticello-planters', planters],
    ['trees-downtown', { group, colliders }],
    ['trees-plaza', plaza],
    ['trees-brambleton', avenue],
    ['trees-brambleton-centre', centre],
    ...boulevardLayers(boulevard),
  ];
}
