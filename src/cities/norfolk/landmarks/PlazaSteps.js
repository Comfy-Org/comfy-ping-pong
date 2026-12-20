import * as THREE from 'three';
import { landingStone, hedge, planting } from '../materials.js';
import { strips } from '../plan.js';
import { Parts, casting } from './parts.js';

// Align the slab grid with the steps. The long joints continue across
// every change in level and the expansion bands take the rail sockets.
export function stoneLanding(f, flags, back, front, level) {
  const depth = front - back;
  const g = new THREE.PlaneGeometry(f.width, depth).rotateX(-Math.PI / 2);
  const { uv } = g.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, 8 * uv.getX(i), Math.round(depth / 1.25) * 0.5 * uv.getY(i));
  }
  const [x, z] = f.at((front + back) / 2);
  flags.add(g, x, level, z, f.turn);
}

function barrier(f, colliders, name, a, b, offset, half) {
  const ring = [f.at(a, offset - half), f.at(b, offset - half), f.at(b, offset + half), f.at(a, offset + half)];
  colliders.push(...strips(ring, { step: 0.22, name }));
}

// Two long bronze dividers frame the central ten-metre approach.
// Interpolate the rail through the nosings and support it on the
// actual stepped surface, including the final drop to street level.
function divider(f, offset, { rails, trim }, shadows, colliders) {
  const inset = 0.33;
  const profile = f.profile.map(([t, y]) => [Math.max(inset, Math.min(f.end - inset, t)), y]);
  barrier(f, colliders, 'rail', inset, f.end - inset, offset, 0.1);
  for (let i = 1; i < profile.length; i++) {
    const [a, y0] = profile[i - 1], [b, y1] = profile[i];
    const len = b - a, slope = (y1 - y0) / len;
    const [x, z] = f.at((a + b) / 2, offset);
    const h = (y0 + y1) / 2;
    const beam = (batch, width, bottom, top) => {
      batch.add(casting([[h + bottom, width, len, 0, 0, slope], [h + top, width, len, 0, 0, slope]], 0.008),
        x, 0, z, f.turn);
    };
    beam(trim, 0.15, 0.77, 0.94);
    beam(rails, 0.175, 0.94, 1.005);
    beam(rails, 0.163, 0.79, 0.85);
    const n = Math.ceil(len / 1.84);
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      // Set sockets back from the nosing so their whole base bears on stone.
      const station = a + j * len / n;
      const step = f.steps.find(s => station <= s.end);
      const t = Math.min(step.end - 0.105, Math.max(step.start + 0.105, station));
      const [px, pz] = f.at(t, offset);
      const y = step.y;
      rails.box(0.079, y0 + slope * (t - a) + 0.8 - y, 0.087, px, y, pz, f.turn);
      trim.box(0.18, 0.04, 0.18, px, y, pz, f.turn);
      shadows.disc(px, y, pz, 0.09, 0.23, 0.54);
    }
  }
  for (const { start, end, y } of f.steps) {
    const a = Math.max(inset, start), b = Math.min(end, f.end - inset);
    const [x, z] = f.at((a + b) / 2, offset);
    shadows.pad(x, y, z, 0.12, b - a, f.turn, 0.25, 0.28);
  }
}

// Retain the lawns in three broad courses on either side of the
// stair. Each return drops at the nose of the next terrace.
function wing(f, side, parts, colliders, shadows, street) {
  const { trim, stone, cap, walls, soil, shrubs } = parts;
  const width = 4.1, offset = side * (f.width / 2 + 0.44 + width / 2);
  const levels = f.steps.filter(s => s.landing);
  const last = f.end - 0.86;
  barrier(f, colliders, 'planter', 0.5, last, offset, width / 2);
  levels.forEach(({ start, y }, i) => {
    const a = i ? start : 0.5, b = levels[i + 1]?.start ?? last;
    const [x, z] = f.at((a + b) / 2, offset);
    const len = b - a, rim = y + 0.54;
    const box = (batch, w, d, bottom, top) => batch.box(w, top - bottom, d, x, bottom, z, f.turn);
    box(trim, width - 0.18, len - 0.12, street, street + 0.22);
    box(walls, width - 0.1, len - 0.06, street + 0.22, rim - 0.22);
    box(trim, width - 0.13, len - 0.07, rim - 0.22, rim - 0.16);
    box(stone, width, len - 0.02, rim - 0.16, rim - 0.055);
    box(cap, width - 0.05, len - 0.04, rim - 0.055, rim);
    box(soil, width - 0.58, len - 0.58, rim, rim + 0.023);
    shadows.pad(x, street, z, width - 0.09, len, f.turn, 0.89, 0.62);
    // Broad clipped masses with a lower edge towards the stair.
    const n = Math.ceil((len - 1) / 1.65);
    for (let j = 0; j < n; j++) {
      const t = a + 0.53 + (j + 0.5) * (len - 1.06) / n;
      for (const row of [-1, 1]) {
        const [px, pz] = f.at(t, offset + row * side * 0.68);
        const h = (row === 1 ? 0.71 : 0.43) + 0.08 * Math.cos(j + side);
        const mound = new THREE.IcosahedronGeometry(1, 1).scale(0.94, h, (len - 1.06) / n * 0.72);
        shrubs.add(mound, px, rim + 0.15, pz, f.turn);
      }
    }
  });
}

export function grandStair(f, parts, group, shadows, colliders, street) {
  const soil = new Parts(), shrubs = new Parts();
  for (const side of [-1, 1]) {
    divider(f, side * f.width / 4, parts, shadows, colliders);
    wing(f, side, { ...parts, soil, shrubs }, colliders, shadows, street);
  }
  group.add(parts.flags.mesh(landingStone(), 'Monticello stair terraces'),
    soil.mesh(planting(), 'Stair planting beds'), shrubs.mesh(hedge(), 'Stepped entrance hedges'));
}
