import * as THREE from 'three';
import { FRONTAGE, aluminium, flagCloth } from '../materials.js';
import { Parts } from './parts.js';
import { STREET } from './Podium.js';

// The festival lawn across Bank from the arts centre. The long ridge
// runs east-west, leaving both ends and the full centre aisle open.
const WEST = 20, EAST = 62, CENTRE = 144, HALF = 11.6;
const EAVES = 4.65, RISE = 3.1, PEAK = 5.85, BAY = 7;

export function buildPavilion(shadows) {
  const frame = new Parts(), membrane = new Parts(), colliders = [];
  const cloth = new THREE.Color(FRONTAGE.lintel);
  const canvas = (cols, rows, at) => {
    const g = new THREE.PlaneGeometry(1, 1, cols, rows);
    const p = g.attributes.position, tint = [];
    for (let i = 0; i < p.count; i++) {
      p.setXYZ(i, ...at(p.getX(i) + 0.5, 0.5 - p.getY(i)));
      tint.push(cloth.r, cloth.g, cloth.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
    g.computeVertexNormals();
    membrane.add(g);
  };

  // Each pair of tension peaks pulls the skin away from the gable.
  // The displacement falls to zero along the edge cables and ridge.
  const slope = Math.atan(RISE / HALF);
  const length = Math.hypot(HALF, RISE);
  for (const side of [-1, 1]) {
    const z = CENTRE + side * HALF;
    canvas(120, 32, (u, v) => {
      const x = WEST + (EAST - WEST) * u;
      const r = Math.hypot((u % 0.5 - 0.25) * 4, (v - 0.5) * 2);
      const lift = PEAK * Math.max(0, 1 - r) ** 2.65;
      return [x, EAVES + RISE * (1 - v) + lift, CENTRE + side * v * HALF];
    });
    // Short king posts rise from overhead purlins, leaving the lawn
    // completely open under each of the four high points.
    const y = EAVES + RISE / 2, mid = CENTRE + side * HALF / 2;
    frame.box(EAST - WEST, 0.18, 0.16, (EAST + WEST) / 2, y - 0.22, mid);
    for (const x of [WEST + 1.5 * BAY, EAST - 1.5 * BAY]) {
      frame.box(0.17, PEAK + 0.1, 0.17, x, y - 0.1, mid);
      frame.add(new THREE.CylinderGeometry(0.15, 0.36, 0.52, 12), x, y + PEAK - 0.16, mid);
    }
    frame.box(EAST - WEST + 0.36, 0.24, 0.26, (EAST + WEST) / 2, EAVES - 0.2, z);
    for (let x = WEST; x <= EAST; x += BAY) {
      const rafter = (d, h, depth) => frame.add(
        new THREE.BoxGeometry(d, h, length).rotateX(side * slope),
        x, EAVES + RISE / 2 - depth, CENTRE + side * HALF / 2);
      rafter(0.18, 0.21, 0.1);
      rafter(0.09, 0.1, 0.61);
      for (let j = 0; j < 16; j++) {
        const v = (j + 0.5) / 16;
        const brace = new THREE.BoxGeometry(0.065, 0.07, Math.hypot(length / 16, 0.48));
        brace.rotateX(side * (slope + (j % 2 ? 1 : -1) * Math.atan(0.48 * 16 / length)));
        frame.add(brace, x, EAVES + RISE * (1 - v) - 0.36, CENTRE + side * HALF * v);
      }
      frame.box(0.23, EAVES, 0.23, x, 0, z);
      frame.box(0.42, 0.18, 0.42, x, 0, z);
      frame.box(0.31, 0.43, 0.31, x, EAVES - 0.52, z);
      shadows.pad(x, STREET, z, 0.42, 0.42, 0, 0.74);
      colliders.push({ minX: x - 0.21, maxX: x + 0.21, minZ: z - 0.21, maxZ: z + 0.21, name: 'pavilion post' });
    }
    for (const x of [WEST, EAST]) {
      canvas(1, 1, (u, v) => [x, EAVES + (1 - v) * RISE * (1 - u) - 0.26 * v, CENTRE + side * HALF * u]);
      frame.box(0.18, 0.15, HALF, x, EAVES - 0.35, CENTRE + side * HALF / 2);
    }
  }
  frame.box(EAST - WEST + 0.38, 0.22, 0.27, (EAST + WEST) / 2, EAVES + RISE - 0.14, CENTRE);
  shadows.pad((EAST + WEST) / 2, STREET, CENTRE, EAST - WEST - 2, HALF * 2 - 2, 0, 4, 0.19);
  const group = new THREE.Group();
  group.position.y = STREET;
  group.add(frame.mesh(aluminium(), 'Perry Pavilion trusses'), membrane.mesh(flagCloth(), 'Perry Pavilion canopy'));
  return { group, colliders };
}
