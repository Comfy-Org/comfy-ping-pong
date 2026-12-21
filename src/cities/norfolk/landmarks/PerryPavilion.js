import * as THREE from 'three';
import { FRONTAGE, aluminium, flagCloth } from '../materials.js';
import { Parts } from './parts.js';
import { STREET } from './Podium.js';

// The festival lawn across Bank from the arts centre. The long ridge
// runs east-west, leaving both ends and the full centre aisle open.
const WEST = 20, EAST = 62, CENTRE = 144, HALF = 11.6;
const EAVES = 4.65, RISE = 3.1, PEAK = 5.85, BAY = 7;

// The eaves cantilever past the end frames. The two scalloped returns
// hang above the entrance, keeping the full width of the lawn open.
function gable(frame, canvas, x, dir) {
  const edge = (t, side) => [x + dir * (2.45 - 1.12 * t), EAVES + RISE * (1 - t) + 0.37 * (1 - t),
    CENTRE + side * (HALF + 0.68) * t];
  // Projecting triangular end frame, with a ridge beam back to
  // the truss and short outriggers along the slope.
  const beam = (a, b, r) => {
    const v = new THREE.Vector3(...a), w = new THREE.Vector3(...b);
    const axis = w.clone().sub(v);
    const g = new THREE.CylinderGeometry(r, r, axis.length(), 8);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize()));
    const mid = v.lerp(w, 0.5);
    frame.add(g, mid.x, mid.y, mid.z);
  };
  for (const side of [-1, 1]) {
    canvas(24, 8, (u, v) => {
      const [px, py, pz] = edge(u, side);
      const sag = Math.sin(v * Math.PI) * Math.sin(4 * Math.PI * u) ** 2;
      return [x + (px - x) * v, py - 0.37 * (1 - v) * (1 - u) - 0.135 * sag,
        CENTRE + (pz - CENTRE) * v + side * HALF * u * (1 - v)];
    });
    canvas(32, 4, (u, v) => {
      const arch = 3.08 + 1.52 * Math.cos(Math.min(1, u * 1.56) * Math.PI / 2);
      const y = EAVES + RISE * (1 - u);
      return [x + dir * 0.08 * Math.sin(8 * Math.PI * u) * v, y + (arch - y) * v, CENTRE + side * HALF * u, 0.69 + 0.35 * v];
    });
    beam(edge(0, side), edge(1, side), 0.106);
    for (let i = side < 0 ? 0 : 1; i <= 4; i++) {
      const t = i / 4;
      beam([x, EAVES + RISE * (1 - t) - 0.16, CENTRE + side * HALF * t], edge(t, side), 0.072);
    }
    beam([x, EAVES - 1.25, CENTRE + side * HALF], edge(1, side), 0.086);
  }
}

export function buildPavilion(shadows) {
  const frame = new Parts(), membrane = new Parts(), colliders = [];
  const cloth = new THREE.Color(FRONTAGE.lintel);
  const canvas = (cols, rows, at) => {
    const g = new THREE.PlaneGeometry(1, 1, cols, rows);
    const p = g.attributes.position, tint = [];
    for (let i = 0; i < p.count; i++) {
      const [x, y, z, light = 1] = at(p.getX(i) + 0.5, 0.5 - p.getY(i));
      p.setXYZ(i, x, y, z);
      tint.push(cloth.r * light, cloth.g * light, cloth.b * light);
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
      const a = (u % 0.5 - 0.25) * 4, b = (v - 0.5) * 2;
      // The pull of each mast runs out to the rectangular perimeter
      // of its bay. Flatten the crown where it meets the metal cap.
      const r = Math.sqrt(a * a + b * b - a * a * b * b);
      const tension = Math.min(1, (1 - r) / 0.96);
      const lift = PEAK * tension ** 2;
      // Reinforced seams fan out from each tension ring. The valleys
      // receive less light than the crown and the taut shoulders.
      const seam = Math.sin(6 * Math.atan2(a, b)) ** 2;
      const fold = seam * 0.38 * r * tension;
      const light = 0.83 + 0.38 * tension + 0.16 * seam - 0.11 * v;
      return [x, EAVES + RISE * (1 - v) + lift - fold, CENTRE + side * v * HALF, light];
    });
    // Short king posts rise from overhead purlins, leaving the lawn
    // completely open under each of the four high points.
    const y = EAVES + RISE / 2, mid = CENTRE + side * HALF / 2;
    frame.box(EAST - WEST, 0.18, 0.16, (EAST + WEST) / 2, y - 0.22, mid);
    for (const x of [WEST + 1.5 * BAY, EAST - 1.5 * BAY]) {
      frame.box(0.17, PEAK + 0.1, 0.17, x, y - 0.1, mid);
      frame.add(new THREE.CylinderGeometry(0.26, 0.45, 0.57, 12), x, y + PEAK - 0.11, mid);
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
    // Tensioned valance above each open bay. Repeat the low points
    // at the trusses rather than closing off the sides of the tent.
    canvas(60, 2, (u, v) => {
      const bow = Math.sin(u * Math.PI * 6) ** 2;
      return [WEST + (EAST - WEST) * u, EAVES - v * (0.84 - bow * 0.48), z + side * (0.14 + 0.12 * bow * v), 0.8 + 0.25 * v];
    });
  }
  gable(frame, canvas, WEST, -1);
  gable(frame, canvas, EAST, 1);
  frame.box(EAST - WEST + 0.38, 0.22, 0.27, (EAST + WEST) / 2, EAVES + RISE - 0.14, CENTRE);
  shadows.pad((EAST + WEST) / 2, STREET, CENTRE, EAST - WEST - 2, HALF * 2 - 2, 0, 4, 0.19);
  for (const x of [WEST, EAST]) shadows.pad(x, STREET, CENTRE, 2.2, HALF * 2, 0, 2.4, 0.18);
  const group = new THREE.Group();
  group.position.y = STREET;
  group.add(frame.mesh(aluminium(), 'Perry Pavilion trusses'), membrane.mesh(flagCloth(), 'Perry Pavilion canopy'));
  return { group, colliders };
}
