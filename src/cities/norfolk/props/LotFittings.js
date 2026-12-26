import { Group, InstancedMesh, Matrix4 } from 'three';
import { Massing } from '../geometry.js';
import { FRONTAGE as tone, leafTints, parkingConcrete, walkMetal } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';

function rect(w, d, x = 0, z = 0) {
  return [[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]];
}

function slab(mass, ring, y, top, colour) {
  mass.loft(ring, ring, y, top, colour, { cap: true });
}

export function stopBase(m, footprint) {
  const shoulder = footprint(0.84, 0.098);
  m.loft(footprint(0.84, 0.105), shoulder, 0, 0.075, tone.cornice);
  m.loft(shoulder, footprint(0.8, 0.064), 0.075, 0.15, tone.precast, { cap: true });
}

// Pin sockets in the bevelled casting, with two amber inserts on
// the sloping face turned towards the driver.
function stopCasting() {
  const m = new Massing();
  stopBase(m, rect);
  for (const s of [-1, 1]) {
    const x = s * 0.59;
    slab(m, rect(0.039, 0.034, x), 0.15, 0.154, tone.recess);
    slab(m, rect(0.02, 0.018, x), 0.154, 0.16, tone.roofs[1]);
    m.loft(rect(0.12, 0.006, s * 0.32, -0.097), rect(0.12, 0.006, s * 0.32, -0.075),
      0.087, 0.136, tone.theatreBlock, { cap: true });
  }
  return m;
}

// Short slotted trench drains straddle the centre stripe just
// inside the throat, behind the arrowheads and the exit bar.
function trenchCasting() {
  const m = new Massing();
  slab(m, rect(0.112, 0.5), 0, 0.006, tone.roofs[1]);
  slab(m, rect(0.086, 0.485), 0.006, 0.01, tone.tires);
  for (let i = -8; i <= 8; i++) {
    slab(m, rect(0.08, 0.012, 0, i / 18), 0.01, 0.014, tone.windows[1]);
  }
  return m;
}

export function islandRim(inset) {
  const w = 1.21 - inset, d = 2.34 - inset, r = 0.53 - inset * 0.56;
  return [[-w + r, -d], [w - r, -d], [w, -d + r], [w, d - r],
    [w - r, d], [-w + r, d], [-w, d - r], [-w, -d + r]];
}

// The perimeter is the original octagon. Split long sides into
// individual lengths, then draw the arris back from every joint.
function islandCap() {
  const m = new Massing();
  const outside = islandRim(0), inside = islandRim(0.22);
  const mix = (a, b, t) => a.map((v, k) => v + t * (b[k] - v));
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const n = i % 4 === 2 ? 3 : 1;
    for (let k = 0; k < n; k++) {
      const point = (u, d) => mix(mix(outside[i], outside[j], (k + u) / n),
        mix(inside[i], inside[j], (k + u) / n), d);
      const cut = t => [point(t, t * 5), point(1 - t, t * 5),
        point(1 - t, 1 - t * 5), point(t, 1 - t * 5)];
      m.loft(cut(0), cut(0.015), 0.128, 0.16, (i + k) % 3 ? tone.precast : tone.roofs[2], { cap: true });
    }
  }
  // Bark under the hedge and low fans of sedge, set back from the stone.
  slab(m, islandRim(0.28), 0, 0.02, tone.bronze);
  for (const side of [-1, 1]) {
    for (const x of [-0.62, 0, 0.62]) {
      const z = side * (x ? 0.53 : 1.77);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + x, h = 0.18 + 0.19 * (i % 4) / 3;
        const reach = 0.32 - h * 0.4;
        const foot = rect(0.032, 0.027, x, z);
        const tip = rect(0.004, 0.003, x + Math.cos(a) * reach, z + Math.sin(a) * reach);
        m.loft(foot, tip, 0.02, h, leafTints[i % 2 ? 1 : 3]);
      }
    }
  }
  return m;
}

function lampTrim() {
  const m = new Massing();
  slab(m, rect(0.25, 0.25), 0.68, 0.718, tone.recess);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      slab(m, rect(0.021, 0.021, s * 0.217, t * 0.217), 0.718, 0.762, tone.silver);
    }
    slab(m, rect(0.064, 0.009, 0, s * 0.11), 1.01, 1.32, tone.windows[1]);
    // Ribbed heat sink above, lens banks recessed within a dark bezel below.
    const head = s * 0.97;
    for (const u of [-0.23, -0.115, 0, 0.115, 0.23]) {
      slab(m, rect(0.024, 0.186, head + u), 7.42, 7.458, tone.slate);
    }
    const bezel = rect(0.35, 0.22, head);
    m.loft(bezel, bezel, 7.155, 7.19, tone.windows[1], { soffit: true });
    for (const u of [-0.21, 0, 0.21]) {
      m.loft(rect(0.078, 0.16, head + u), rect(0.094, 0.185, head + u), 7.13, 7.155,
        tone.lintel, { soffit: true });
    }
  }
  return m;
}

function batch(name, model, material, matrices) {
  const mesh = new InstancedMesh(model.geometry(), material, matrices.length);
  mesh.name = name;
  mesh.receiveShadow = true;
  matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
  return mesh;
}

export function lotFittings(stops, gates, beds, lamps, shadows) {
  const group = new Group();
  const blocks = [], grates = [];
  for (const { at, side, yaw } of stops) {
    const [x, z] = at(0, 1.94 * side);
    blocks.push(new Matrix4().makeRotationY(side > 0 ? yaw : yaw + Math.PI).setPosition(x, STREET, z));
    shadows.pad(x, STREET, z, 1.7, 0.23, yaw, 0.23, 0.55);
  }
  for (const { at, half, yaw } of gates) {
    const count = Math.floor(half - 0.16);
    for (const side of [-1, 1]) {
      for (let i = 0; i < count; i++) {
        const [x, z] = at(1.63, side * (0.64 + i * 1.01));
        grates.push(new Matrix4().makeRotationY(yaw).setPosition(x, STREET, z));
      }
    }
  }
  if (blocks.length) group.add(batch('Reflector stops', stopCasting(), parkingConcrete(), blocks));
  if (grates.length) group.add(batch('Entrance channels', trenchCasting(), walkMetal(), grates));
  const pose = ({ yaw, x, z }) => new Matrix4().makeRotationY(yaw).setPosition(x, STREET, z);
  if (beds.length) group.add(batch('Island coping and sedges', islandCap(), parkingConcrete(), beds.map(pose)));
  if (lamps.length) group.add(batch('Lamp fittings', lampTrim(), walkMetal(), lamps.map(pose)));
  return group;
}
