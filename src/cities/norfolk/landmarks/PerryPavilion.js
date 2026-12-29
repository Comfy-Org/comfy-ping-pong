import * as THREE from 'three';
import { FRONTAGE, aluminium, flagCloth } from '../materials.js';
import { Parts } from './parts.js';
import { STREET } from './Podium.js';

// The festival lawn across Bank from the arts centre. The long ridge
// runs east-west, leaving both ends and the full centre aisle open.
const WEST = 20, EAST = 62, CENTRE = 144, HALF = 11.6;
const EAVES = 4.35, RISE = 4.04, PEAK = 5.54, BAY = 7;

// Each panel runs from a round compression ring to a straight truss.
// Shape the radial fall by the distance to that truss so the long
// corner seams reach the roof plane at the same slope as the sides.
function peak(frame, canvas, x, side) {
  const mid = CENTRE + side * HALF / 2, y = EAVES + RISE / 2;
  const collar = 0.49;
  canvas(80, 22, (u, v) => {
    const t = 4 * u, edge = Math.min(3, Math.floor(t)), a = 1 - 2 * (t - edge);
    const dx = [a, -1, -a, 1][edge] * 1.5 * BAY;
    const dz = [-1, -a, 1, a][edge] * HALF / 2;
    const run = Math.hypot(dx, dz);
    const r = v ** 1.45, scale = r + (1 - r) * collar / run;
    const seam = Math.cos(16 * Math.PI * u) ** 8;
    const pull = (1 - r) ** (1.35 + run * 0.113);
    const slope = -side * dz * RISE / HALF;
    const h = y + slope * r * (1 - pull) + PEAK * pull;
    return [x + dx * scale, h + 0.23 * seam * r * (1 - r), mid + dz * scale,
      0.97 - 0.135 * seam + 0.09 * pull];
  });
  frame.box(0.17, PEAK + 0.1, 0.17, x, y - 0.1, mid);
  frame.add(new THREE.CylinderGeometry(0.45, 0.58, 0.36, 24), x, y + PEAK, mid);
}

// Blue-grey lower cloth fades into the ivory roof. Gather it against
// each upright inside its existing shoe. The entire bay stays open
// below the bound hem, including the two Charlotte access walks.
function skirt(canvas, x, z, dx, dz, nx, nz, head, lift) {
  canvas(24, 8, (t, v) => {
    const u = dx * nz - dz * nx > 0 ? t : 1 - t;
    const stretch = Math.sin(Math.PI * u);
    const fold = Math.cos(12 * Math.PI * u);
    const bow = 0.14 * v + stretch * (0.07 + 0.045 * fold) * Math.sin(Math.PI * v);
    const hem = 2.58 + lift * stretch;
    return [x + dx * u + nx * bow, head + v * (hem - head), z + dz * u + nz * bow,
      (v === 1 ? 0.67 : 0.88) + 0.07 * fold, v];
  }, FRONTAGE.lintel, FRONTAGE.officeGlass[1]);
}

// Flared gable with an upswept ridge and a deep, ribbed soffit.
function gable(frame, canvas, x, dir) {
  const edge = (t, side) => [x + dir * (3.76 - 2.13 * t),
    EAVES + (RISE + 0.78) * (1 - t) - 0.39 * Math.sin(Math.PI * t),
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
  // The two white rake sleeves meet under a low, folded peak cap.
  // Its collar straddles the end of the projecting ridge tube.
  const [tip, peak] = edge(0, 1);
  frame.box(0.31, 0.09, 0.35, tip, peak - 0.18, CENTRE);
  frame.pier(tip, CENTRE, 0, [
    [peak - 0.09, 0.44, 0.58], [peak + 0.062, 0.44, 0.58],
    [peak + 0.195, 0.31, 0.37], [peak + 0.214, 0.26, 0.31],
  ]);
  for (const side of [-1, 1]) {
    const along = t => side === dir ? 1 - t : t;
    canvas(32, 6, (t, v) => {
      const u = along(t);
      const [px, py, pz] = edge(u, side);
      const sag = Math.sin(v * Math.PI) * Math.sin(8 * Math.PI * u) ** 2;
      return [x + (px - x) * v, (EAVES + RISE * (1 - u)) * (1 - v) + py * v - 0.12 * sag,
        CENTRE + (pz - CENTRE) * v + side * HALF * u * (1 - v)];
    });
    // The straight head of the opening runs under the pitched end
    // cloth. Hang the blue-grey side returns above pedestrian height.
    const header = 4.12, opening = 4.46;
    canvas(32, 5, (t, v) => {
      const u = along(t);
      const y = EAVES + RISE * (1 - u);
      return [x + dir * 0.06 * Math.sin(8 * Math.PI * u) * Math.sin(Math.PI * v), y + (header - y) * v,
        CENTRE + side * HALF * u, 0.71 + 0.31 * v];
    });
    skirt(canvas, x, CENTRE + side * opening, 0, side * (HALF - opening), dir, 0, header, 0.08);
    beam([x, header, CENTRE], [x, header, CENTRE + side * HALF], 0.09);
    beam([x, header, CENTRE + side * opening], [x, EAVES + RISE * (1 - opening / HALF),
      CENTRE + side * opening], 0.074);
    for (let i = 0; i < 8; i++) beam(edge(i / 8, side), edge((i + 1) / 8, side), 0.095);
    for (let i = side < 0 ? 0 : 1; i <= 8; i++) {
      const t = i / 8;
      beam([x, EAVES + RISE * (1 - t) - 0.16, CENTRE + side * HALF * t], edge(t, side), 0.072);
    }
    beam([x, EAVES - 1.25, CENTRE + side * HALF], edge(1, side), 0.086);
  }
}

export function buildPavilion(shadows) {
  const frame = new Parts(), membrane = new Parts(), colliders = [];
  const canvas = (cols, rows, at, tone = FRONTAGE.lintel, hem = tone) => {
    const cloth = new THREE.Color(tone), edge = new THREE.Color(hem), color = new THREE.Color();
    const g = new THREE.PlaneGeometry(1, 1, cols, rows);
    const p = g.attributes.position, tint = [];
    for (let i = 0; i < p.count; i++) {
      const [x, y, z, light = 1, blend = 0] = at(p.getX(i) + 0.5, 0.5 - p.getY(i));
      p.setXYZ(i, x, y, z);
      color.lerpColors(cloth, edge, blend).multiplyScalar(light);
      tint.push(color.r, color.g, color.b);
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
    for (const x of [WEST + 1.5 * BAY, EAST - 1.5 * BAY]) peak(frame, canvas, x, side);
    frame.box(EAST - WEST, 0.18, 0.16, (EAST + WEST) / 2, EAVES + RISE / 2 - 0.22, CENTRE + side * HALF / 2);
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
    // Carry the projecting rakes around the long elevations with a
    // continuous sloping fly. Its end seams meet the gable corners.
    canvas(72, 5, (t, v) => {
      const u = side > 0 ? t : 1 - t;
      const bow = Math.sin(u * Math.PI * 6) ** 2;
      return [WEST + (EAST - WEST) * u + (2 * u - 1) * 1.63 * v,
        EAVES - 0.13 * v * bow, z + side * 0.92 * v, 0.95 - 0.08 * bow];
    });
    canvas(72, 3, (t, v) => {
      const u = side > 0 ? t : 1 - t;
      const bow = Math.sin(u * Math.PI * 6) ** 2;
      return [WEST - 1.63 + (EAST - WEST + 3.26) * u,
        EAVES - 0.13 * bow - v * (0.53 - 0.24 * bow), z + side * 0.92, 0.8 + 0.25 * v];
    });
    for (let x = WEST; x < EAST; x += BAY) {
      const entrance = side < 0 && (x === WEST + BAY || x === WEST + 3 * BAY);
      skirt(canvas, x, z, BAY, 0, 0, side, EAVES, entrance ? 1.05 : 0.16);
    }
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
