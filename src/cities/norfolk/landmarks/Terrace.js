import * as THREE from 'three';
import { Flat } from '../geometry.js';
import { poolCoping } from './PlazaStone.js';
import { Parts } from './parts.js';
import { terraceStone, poolFascia, walnut } from '../materials.js';

const SLAB = 1.55;
// The poles stand on the centres of the stone panels.
export const FLAG_COUNT = 16, FLAG_SPACING = 2.65;

// Fold the section around a rectangle, optionally clipping the corners.
// The profile is [inset from the outer edge, elevation]. Each run has
// whole slabs so the joints return cleanly across the mitres.
function course(batch, x, z, w, d, cut, profile) {
  const corners = (inset) => {
    const a = w / 2 - inset, b = d / 2 - inset;
    if (!cut) return [[-a, -b], [a, -b], [a, b], [-a, b]];
    const k = cut - inset * (2 - Math.SQRT2);
    return [[k - a, -b], [a - k, -b], [a, k - b], [a, b - k],
      [a - k, b], [k - a, b], [-a, b - k], [-a, k - b]];
  };
  const outside = corners(0), n = outside.length;
  const g = new THREE.PlaneGeometry(1, 1, n, profile.length - 1);
  const { position, uv } = g.attributes;
  for (const [row, [inset, y]] of profile.entries()) {
    const pts = corners(inset);
    let u = 0;
    for (let i = 0; i <= n; i++) {
      const k = row * (n + 1) + i, j = i % n;
      position.setXYZ(k, pts[j][0], y, pts[j][1]);
      uv.setXY(k, u, row / (profile.length - 1));
      const a = outside[j], b = outside[(j + 1) % n];
      u += Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / SLAB));
    }
  }
  const folded = g.toNonIndexed();
  folded.computeVertexNormals();
  batch.add(folded, x, 0, z);
}

// A single pale coping over an ochre face, with a shallow foot
// between the wall and the drain. Both sit inside the old apron.
export const POOL_STEP = 0.035, POOL_APRON = 0.44;
export function poolTerrace(x, z, w, d, { stone, fascia }, dark, shadows) {
  const width = w + 2 * POOL_APRON, depth = d + 2 * POOL_APRON;
  shadows.pad(x, 0, z, width, depth, 0, 0.48);
  course(stone, x, z, width, depth, 0, [
    [0, 0], [0, 0.015], [0.022, POOL_STEP], [POOL_APRON + 0.25, POOL_STEP],
  ]);
  shadows.pad(x, POOL_STEP, z, w - 0.46, d - 0.46, 0, 0.45);
  dark.box(w - 0.42, 0.26, d - 0.42, x, POOL_STEP, z);
  course(fascia, x, z, w - 0.34, d - 0.34, 0, [
    [0.04, 0.051], [0, 0.074], [0, 0.304], [0.035, 0.331],
  ]);
  poolCoping(stone, x, z, w - 0.3, d - 0.3, SLAB);
}

// Flush slot drain in the stone edging. Each run owns its first corner,
// so neither the grilles nor their contact shadows double up at a turn.
function poolDrain(x, z, a, b, slabs, seams, shadows) {
  for (let side = 0; side < 4; side++) {
    const turn = -side * Math.PI / 2;
    const c = Math.cos(turn), s = Math.sin(turn);
    const half = side % 2 ? b : a, radius = side % 2 ? a : b;
    const at = (u, v) => [x + c * u + s * (v - radius), z - s * u + c * (v - radius)];
    const strip = (flat, u, v, end, depth) => flat.ribbon([at(u, v), at(end, v)], depth, false);
    strip(slabs, -half - 0.19, 0, half - 0.19, 0.38);
    // Four slabs between inlets. Divide the full side into equal bays
    // so the short and long runs both meet a full square at the corner.
    const bays = Math.round(2 * half / (4 * SLAB)), bay = 2 * half / bays;
    for (let i = 0; i < bays; i++) {
      const u = i * bay - half;
      const [px, pz] = at(u, 0);
      if (i) seams.ribbon([at(u, 0.19), at(u, 0.59)], 0.023, false);
      for (let j = 1; j < 4; j++) {
        const joint = u + j * bay / 4;
        seams.ribbon([at(joint, -0.19), at(joint, 0.19)], 0.016, false);
      }
      strip(seams, u + 0.14, 0, u + bay - 0.14, 0.036);
      const [mx, mz] = at(u + bay / 2, 0);
      shadows.pad(mx, 0, mz, bay - 0.28, 0.036, turn, 0.055, 0.35);
      // A square rebated frame with six narrow openings between ribs.
      const square = r => [at(u - r, -r), at(u + r, -r), at(u + r, r), at(u - r, r)];
      seams.shape(square(0.146), [square(0.126)]);
      for (let j = 0; j < 6; j++) strip(seams, u - 0.106, (j - 2.5) * 0.037, u + 0.106, 0.021);
      shadows.pad(px, 0, pz, 0.292, 0.292, turn, 0.075, 0.48);
    }
  }
}

// Keep the clay field continuous from Monticello to the hall. All
// three layers share the elevation of the walk, including the grilles.
export function terracePaving(x, z, w, d, flagsZ, shadows) {
  const brick = new Flat(), slabs = new Flat(), seams = new Flat();
  const rect = extra => {
    const a = w / 2 + extra, b = d / 2 + extra;
    return [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]];
  };
  const apron = POOL_APRON + 0.59;
  brick.shape(rect(apron), [rect(POOL_APRON - 0.03)]);
  poolDrain(x, z, w / 2 + apron, d / 2 + apron, slabs, seams, shadows);
  const line = (flat, a, b, width) => flat.ribbon([a, b], width, false);
  for (const [a, b] of [[[-68.17, z - 8.5], [-64.53, z + 8.5]], [[48.35, z - 8.5], [48.35, z + 8.5]]]) {
    line(slabs, a, b, 0.46);
    line(seams, a, b, 0.052);
  }
  const span = FLAG_COUNT * FLAG_SPACING;
  line(brick, [x - span / 2 - 0.22, flagsZ], [x + span / 2 + 0.22, flagsZ], 1.62);
  line(slabs, [x - span / 2, flagsZ], [x + span / 2, flagsZ], 1.18);
  for (let i = 0; i <= FLAG_COUNT; i++) {
    const u = x + (i - FLAG_COUNT / 2) * FLAG_SPACING;
    line(seams, [u, flagsZ - 0.59], [u, flagsZ + 0.59], 0.034);
    if (i < FLAG_COUNT) {
      // A square centre stone around each circular pole socket.
      const px = u + FLAG_SPACING / 2;
      for (const edge of [px - 0.59, px + 0.59]) {
        line(seams, [edge, flagsZ - 0.59], [edge, flagsZ + 0.59], 0.014);
      }
      seams.disc(px, flagsZ, 0.22, 24);
    }
  }
  return { brick, slabs, seams };
}

export class Terrace {
  stone = new Parts();
  fascia = new Parts();
  timber = new Parts();

  // Step the planting back to make a continuous seat wall. Even the
  // outside of the projecting cap stays inside the old planter box.
  bed(x, z, w, d, { dark, green, shrubs, shadows }, benchSides = []) {
    const vertical = d > w, length = Math.max(w, d), depth = Math.min(w, d);
    const at = (u, v) => vertical ? [x + v, z + u] : [x + u, z + v];
    const wrap = (batch, section) => course(batch, x, z, w, d, 0.87, section);
    shadows.pad(x, 0, z, w - 0.35, d - 0.35, 0, 1.38, 0.63);
    wrap(dark, [[0.24, 0], [0.24, 0.12], [0.09, 0.12], [0.09, 0.38]]);
    wrap(this.stone, [[0.1, 0.33], [0, 0.35], [0, 0.44], [0.02, 0.46], [0.82, 0.46]]);
    wrap(dark, [[0.77, 0.46], [0.77, 0.53], [0.71, 0.53], [0.71, 0.85]]);
    wrap(this.stone, [[0.74, 0.78], [0.65, 0.8], [0.65, 0.89], [0.67, 0.91],
      [0.95, 0.91], [0.97, 0.89], [0.97, 0.77]]);
    green.box(w - 1.84, 0.12, d - 1.84, x, 0.72, z);

    // Three bays of timber slats between the stone ends.
    for (const side of [-1, 1]) for (const bay of [-1, 0, 1]) {
      if (benchSides.includes(side)) continue;
      const span = (length - 3.6) / 3;
      for (let i = 0; i < 5; i++) {
        const [px, pz] = at(bay * span, side * (depth / 2 - 0.12 - i * 0.113));
        this.timber.box(span - 0.32, 0.048, 0.101, px, 0.46, pz, vertical ? Math.PI / 2 : 0);
      }
    }

    // Overlapping lower and upper crowns soften the outline without
    // masking the stone rim or spreading into the walk.
    const rows = depth > 5 ? 3 : 1;
    const n = Math.round((length - 2.5) / 1.15);
    for (let row = 0; row < rows; row++) for (let i = 0; i < n; i++) {
      const k = (1 + Math.sin(17 * i + row * 11 + x)) / 2;
      const u = ((i + 0.5) / n - 0.5) * (length - 2.45);
      const v = (row - (rows - 1) / 2) * (depth - 3.45) / 2;
      const [px, pz] = at(u, v);
      const h = 0.31 + k * 0.24 + (rows === 3 && row === 1 ? 0.2 : 0);
      const half = rows === 1 ? (depth - 1.9) / 2 : 1.13;
      const crown = new THREE.IcosahedronGeometry(1, 1).scale(0.95, h, half);
      shrubs.add(crown, px, 0.86 + h * 0.33, pz, (vertical ? Math.PI / 2 : 0) + k * 0.52);
      // Smaller dark lobes break up the sunny top of the hedge.
      const side = i % 2 ? 1 : -1;
      const [sx, sz] = at(u + 0.34 * side, v - half * 0.36 * side);
      const lobe = new THREE.IcosahedronGeometry(1, 0).scale(0.56, h * 0.79, 0.53);
      green.add(lobe, sx, 0.87 + h * 0.66, sz, k * Math.PI);
    }
  }

  build(group) {
    group.add(this.stone.mesh(terraceStone(), 'Terrace coping and treads'),
      this.fascia.mesh(poolFascia(), 'Pool facing'),
      this.timber.mesh(walnut(), 'Terrace seating'));
  }
}
