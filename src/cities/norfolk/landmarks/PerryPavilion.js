import * as THREE from 'three';
import { FRONTAGE, aluminium, flagCloth, galleryMetal } from '../materials.js';
import { Parts } from './parts.js';
import { STREET } from './Podium.js';

// The festival lawn across Bank from the arts centre. The long ridge
// runs east-west, leaving both ends and the full centre aisle open.
const WEST = 20, EAST = 62, CENTRE = 144, HALF = 11.6;
const EAVES = 4.35, RISE = 3.38, PEAK = 6.32, BAY = 7;

// The blue cloth hangs outside the post shoes and the truss ends.
// Cut the pale binding from the same folds so its edge never floats.
const TRACK = 0.21, RAIL = EAVES - 0.26, DROP = 1.68, HEM = 0.052;
function valance(canvas, count, at) {
  canvas(count, 5, (u, v) => at(u, v, 0), FRONTAGE.officeGlass[1]);
  canvas(count, 1, (u, v) => at(u, 1, v * HEM), FRONTAGE.lintel);
}

// A tapered socket bears on a bolted plate. Keep even the exposed
// corners of the anchors within the square of the existing plinth.
function post(frame, fittings, x, z, side) {
  frame.box(0.23, EAVES - 0.17, 0.23, x, 0.17, z);
  frame.pier(x, z, 0, [[0, 0.42, 0.42], [0.106, 0.42, 0.42], [0.13, 0.39, 0.39]]);
  fittings.box(0.38, 0.034, 0.38, x, 0.13, z);
  frame.pier(x, z, 0, [[0.164, 0.286, 0.286], [0.25, 0.26, 0.26], [0.48, 0.26, 0.26]]);
  fittings.box(0.268, 0.026, 0.268, x, 0.48, z);
  for (const dir of [-1, 1]) {
    for (const dz of [-0.16, 0.16]) {
      frame.add(new THREE.CylinderGeometry(0.025, 0.025, 0.028, 6), x + dir * 0.16, 0.178, z + dz);
    }
    for (const y of [0.32, 0.417]) {
      fittings.add(new THREE.CylinderGeometry(0.023, 0.023, 0.017, 6).rotateX(Math.PI / 2),
        x, y, z + dir * 0.136);
    }
  }
  // Short outriggers carry the white fly above the valance track.
  frame.box(0.31, 0.43, 0.31, x, EAVES - 0.52, z);
  frame.box(0.104, 0.105, 0.82, x, EAVES - 0.165, z + side * 0.5);
  fittings.box(0.15, 0.14, 0.08, x, EAVES - 0.2, z + side * 0.86);
}

// The eaves cantilever past the end frames. The two scalloped returns
// hang above the entrance, keeping the full width of the lawn open.
function gable(frame, canvas, x, dir) {
  const edge = (t, side) => [x + dir * (3.05 - 1.42 * t),
    EAVES + (RISE + 0.62) * (1 - t),
    CENTRE + side * (HALF + 0.92) * t];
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
    // Let the cloth sag between supports but meet the straight rake beam.
    canvas(24, 8, (u, v) => {
      const [px, py, pz] = edge(u, side);
      const sag = Math.sin(v * Math.PI) * Math.sin(4 * Math.PI * u) ** 2;
      return [x + (px - x) * v, (EAVES + RISE * (1 - u)) * (1 - v) + py * v - 0.12 * sag,
        CENTRE + (pz - CENTRE) * v + side * HALF * u * (1 - v)];
    });
    // The straight head of the opening runs under the pitched end
    // cloth. Hang the blue-grey side returns above pedestrian height.
    const header = 3.93, opening = 4.46;
    canvas(32, 5, (u, v) => {
      const y = EAVES + RISE * (1 - u);
      return [x + dir * 0.06 * Math.sin(8 * Math.PI * u) * v, y + (header - y) * v,
        CENTRE + side * HALF * u, 0.71 + 0.31 * v];
    });
    const inset = HALF + TRACK - opening;
    frame.box(TRACK, RAIL - header, inset - 0.06, x + dir * (TRACK / 2 + 0.04), header,
      CENTRE + side * (opening + (inset - 0.06) / 2));
    valance(canvas, 32, (u, v, hem) => {
      const fold = Math.sin(8 * Math.PI * u);
      return [x + dir * (TRACK + v * 0.075 * fold), header - (header - EAVES + DROP - HEM) * v - hem,
        CENTRE + side * (opening + inset * u), 0.86 + 0.12 * fold + 0.15 * v];
    });
    beam([x, header, CENTRE], [x, header, CENTRE + side * HALF], 0.09);
    beam([x, header, CENTRE + side * opening], [x, EAVES + RISE * (1 - opening / HALF),
      CENTRE + side * opening], 0.074);
    beam(edge(0, side), edge(1, side), 0.106);
    // Let the heavier end outrigger carry the corner above the cloth.
    for (let i = side < 0 ? 0 : 1; i < 4; i++) {
      const t = i / 4;
      beam([x, EAVES + RISE * (1 - t) - 0.16, CENTRE + side * HALF * t], edge(t, side), 0.072);
    }
    beam([x, EAVES - 0.19, CENTRE + side * HALF], edge(1, side), 0.086);
  }
}

export function buildPavilion(shadows) {
  const frame = new Parts(), fittings = new Parts(), membrane = new Parts(), colliders = [];
  const canvas = (cols, rows, at, tone = FRONTAGE.lintel) => {
    const cloth = new THREE.Color(tone);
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
    canvas(120, 48, (u, v) => {
      const x = WEST + (EAST - WEST) * u;
      const a = (u % 0.5 - 0.25) * 4, b = (v - 0.5) * 2;
      // The pull of each mast runs out to the rectangular perimeter
      // of its bay. Flatten the crown where it meets the metal cap.
      const r = Math.sqrt(a * a + b * b - a * a * b * b);
      const tension = Math.min(1, (1 - r) / 0.96);
      // A taut shoulder rises gently at the eaves, then turns up
      // into a narrow mast collar. Keep all four outside edges fixed.
      const lift = PEAK * tension ** 2.65;
      // Reinforced seams fan out from each tension ring. The valleys
      // receive less light than the crown and the taut shoulders.
      const seam = Math.sin(6 * Math.atan2(a, b)) ** 2;
      const fold = seam * 0.51 * r * tension;
      const light = 0.88 + 0.34 * tension + 0.095 * seam - 0.13 * v;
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
      post(frame, fittings, x, z, side);
      shadows.pad(x, STREET, z, 0.42, 0.42, 0, 0.74);
      colliders.push({ minX: x - 0.21, maxX: x + 0.21, minZ: z - 0.21, maxZ: z + 0.21, name: 'pavilion post' });
    }
    // Carry the projecting rakes around the long elevations with a
    // continuous sloping fly. Its end seams meet the gable corners.
    canvas(72, 5, (u, v) => {
      const bow = Math.sin(u * Math.PI * 6) ** 2;
      return [WEST + (EAST - WEST) * u + (2 * u - 1) * 1.63 * v,
        EAVES - 0.13 * v * bow, z + side * 0.92 * v, 0.95 - 0.08 * bow];
    });
    canvas(72, 3, (u, v) => {
      const bow = Math.sin(u * Math.PI * 6) ** 2;
      return [WEST - 1.63 + (EAST - WEST + 3.26) * u,
        EAVES - 0.13 * bow - v * (0.53 - 0.24 * bow), z + side * 0.92, 0.8 + 0.25 * v];
    });
    // Each low point meets a post. Return the last fold to the
    // gable track at both ends, without pulling the other bays off grid.
    frame.box(EAST - WEST + 2 * TRACK, 0.1, 0.12, (EAST + WEST) / 2, RAIL, z + side * TRACK);
    valance(canvas, 192, (u, v, hem) => {
      const x = WEST + (EAST - WEST) * u;
      const turn = Math.max(0, 1 - (EAST - x) / BAY) - Math.max(0, 1 - (x - WEST) / BAY);
      const bay = Math.sin(u * Math.PI * 6) ** 2;
      const pleat = Math.sin(48 * Math.PI * u);
      const edge = EAVES - DROP + 0.62 * bay + HEM;
      return [x + TRACK * turn, RAIL + v * (edge - RAIL) - hem,
        z + side * (TRACK + 0.06 * v * pleat), 0.67 + 0.26 * v + 0.1 * pleat];
    });
  }
  gable(frame, canvas, WEST, -1);
  gable(frame, canvas, EAST, 1);
  frame.box(EAST - WEST + 0.38, 0.22, 0.27, (EAST + WEST) / 2, EAVES + RISE - 0.14, CENTRE);
  shadows.pad((EAST + WEST) / 2, STREET, CENTRE, EAST - WEST - 2, HALF * 2 - 2, 0, 4, 0.19);
  for (const x of [WEST, EAST]) shadows.pad(x, STREET, CENTRE, 2.2, HALF * 2, 0, 2.4, 0.18);
  const group = new THREE.Group();
  group.position.y = STREET;
  group.add(frame.mesh(aluminium(), 'Perry Pavilion trusses'),
    fittings.mesh(galleryMetal(), 'Pavilion post hardware'), membrane.mesh(flagCloth(), 'Perry Pavilion canopy'));
  return { group, colliders };
}
