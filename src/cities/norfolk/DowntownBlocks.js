import { Group, LineSegments, Mesh } from 'three';
import { massing, outline } from './materials.js';
import { STREET } from './landmarks/Podium.js';

// Collect these facades in footprint order before sealing the two citywide draws.
export { addDowntown } from './landmarks/Downtown.js';
export { broadcastBlock, westOffice } from './landmarks/BroadcastBlock.js';
export { martin } from './landmarks/Martin.js';
export { martinsLane } from './landmarks/MartinsLane.js';

export function buildBlocks(mass) {
  if (mass.empty) return { group: new Group() };
  const group = new Mesh(mass.geometry(), massing());
  group.name = 'buildings';
  group.castShadow = group.receiveShadow = true;
  group.frustumCulled = false;
  group.position.y = STREET;
  return { group };
}

export function buildOutlines(mass) {
  if (!mass.lines.length) return { group: new Group() };
  const group = new LineSegments(mass.edges(), outline());
  group.name = 'building outlines';
  group.renderOrder = 1;
  group.frustumCulled = false;
  group.position.y = STREET;
  return { group };
}
