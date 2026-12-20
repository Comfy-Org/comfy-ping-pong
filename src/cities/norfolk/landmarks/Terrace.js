import * as THREE from 'three';
import { Flat } from '../geometry.js';
import { poolCoping } from './PlazaStone.js';
import { Parts } from './parts.js';
import { terraceStone, walnut } from '../materials.js';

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

// Keep the two original 13 cm rises. The small recess under each nose
// and the shadow at the back of the tread separate them in low sun.
export function poolTerrace(x, z, w, d, stone, dark, shadows) {
  for (const [extra, y, run] of [[1.5, 0, 0.46], [0.58, 0.13, 0.54]]) {
    const top = y + 0.13;
    shadows.pad(x, y, z, w + extra, d + extra, 0, y ? 0.42 : 0.83);
    course(stone, x, z, w + extra, d + extra, 0, [
      [0.035, y], [0.035, top - 0.065], [0, top - 0.055],
      [0, top - 0.015], [0.015, top], [run + 0.04, top],
    ]);
  }
  shadows.pad(x, 0.26, z, w - 0.5, d - 0.5, 0, 0.47);
  dark.box(w - 0.5, 0.18, d - 0.5, x, 0.26, z);
  course(dark, x, z, w - 0.5, d - 0.5, 0, [
    [0, 0.44], [0, 0.49], [0.045, 0.49], [0.045, 0.54], [0.46, 0.54], [0.46, 0.44],
  ]);
  poolCoping(stone, x, z, w - 0.3, d - 0.3, SLAB);
}

// A darker brick apron around the fountain, framed in sawn stone.
// The parallel courses pick up the Monticello landing and the hall
// steps. All three finishes are ground layers at the existing elevation.
export function terracePaving(x, z, w, d, flagsZ) {
  const brick = new Flat(), slabs = new Flat(), seams = new Flat();
  const rect = (extra) => {
    const a = w / 2 + extra, b = d / 2 + extra;
    return [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]];
  };
  const border = (flat, out, width) => flat.shape(rect(out), [rect(out - width)]);
  border(brick, 4.65, 4.2);
  border(slabs, 1.36, 0.72);
  border(slabs, 4.65, 0.54);
  border(slabs, 3.83, 0.095);
  border(seams, 1.48, 0.12);
  border(seams, 4.12, 0.065);
  const line = (flat, a, b, width) => flat.ribbon([a, b], width, false);
  for (const side of [-1, 1]) {
    const start = x + side * (w / 2 + 4.65);
    for (const sign of [-1, 1]) {
      // The west landing meets the plaza obliquely.
      const end = side > 0 ? 48.6 : sign < 0 ? -68.42 : -64.78;
      const edge = z + sign * 8.5;
      line(slabs, [start, edge], [end, edge], 0.52);
      line(slabs, [start, edge - sign * 0.55], [end, edge - sign * 0.55], 0.1);
      line(seams, [start, edge + sign * 0.29], [end, edge + sign * 0.29], 0.06);
      const n = Math.round(Math.abs(end - start) / SLAB);
      for (let i = 1; i < n; i++) {
        const u = start + (end - start) * i / n;
        line(seams, [u, edge - 0.26], [u, edge + 0.26], 0.02);
      }
    }
    // Align the stone cross joints with the joints on the coping.
    for (const axis of [0, 1]) {
      const len = axis ? d : w, offset = (axis ? w : d) / 2;
      const n = Math.round((len - 0.3) / SLAB);
      const at = (u, v) => axis ? [x + side * (offset + v), z + u] : [x + u, z + side * (offset + v)];
      for (let i = 0; i <= n; i++) {
        const u = (i / n - 0.5) * (len - 0.3);
        line(seams, at(u, 0.75), at(u, 1.36), 0.018);
        line(seams, at(u, 4.12), at(u, 4.65), 0.018);
      }
    }
  }
  // Across the two broad approaches, set out the stone by divisions
  // of the actual landing. The west edge follows the skew of the stair.
  for (const side of [-1, 1]) {
    const start = x + side * (w / 2 + 4.65);
    const bays = side < 0 ? 4 : 6;
    const at = (t, v) => {
      const end = side < 0 ? -66.35 + v * 3.64 / 17 : 48.35;
      return [start + t * (end - start), z + v];
    };
    const rail = 5.58;
    for (const v of [-rail, rail]) {
      line(slabs, at(0, v), at(1, v), 0.47);
      const outside = v + Math.sign(v) * 0.27;
      // End the fine border at each diagonal corner block.
      for (let i = 0; i < bays; i++) {
        const [a] = at(i / bays, outside), [b] = at((i + 1) / bays, outside);
        const l = a + side * (i ? 0.59 : 0);
        const r = b - side * (i + 1 < bays ? 0.59 : 0);
        line(seams, [l, outside], [r, outside], 0.042);
        for (let j = 1; j < 4; j++) {
          const u = a + (b - a) * j / 4;
          line(seams, [u, v - 0.235], [u, v + 0.235], 0.023);
        }
      }
    }
    for (let i = 1; i < bays; i++) {
      const t = i / bays;
      const width = i % 2 ? 0.33 : 0.72;
      for (const sign of [-1, 1]) {
        line(slabs, at(t, sign * rail), at(t, sign * 8.32), width);
        const [u, v] = at(t, sign * rail);
        const diamond = (r) => [[u - r, v], [u, v - r], [u + r, v], [u, v + r]];
        slabs.shape(diamond(0.88));
        seams.shape(diamond(0.56), [diamond(0.48)]);
        seams.shape(diamond(0.16));
      }
      // Keep the brick field open down the middle of the walk.
      if (i % 2) continue;
      line(slabs, at(t, -rail), at(t, rail), width);
      for (let j = -3; j <= 3; j++) {
        const [u, v] = at(t, j * rail / 4);
        line(seams, [u - width / 2, v], [u + width / 2, v], 0.026);
      }
    }
  }
  // Join the ends just inside the landing and at the first hall tread.
  line(slabs, [-68.17, z - 8.5], [-64.53, z + 8.5], 0.5);
  line(slabs, [48.35, z - 8.5], [48.35, z + 8.5], 0.5);
  line(slabs, [x - w / 2, flagsZ], [x + w / 2, flagsZ], 1.18);
  for (let i = 0; i <= FLAG_COUNT; i++) {
    const u = x + (i - FLAG_COUNT / 2) * FLAG_SPACING;
    line(seams, [u, flagsZ - 0.59], [u, flagsZ + 0.59], 0.034);
  }
  return { brick, slabs, seams };
}

export class Terrace {
  stone = new Parts();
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
      this.timber.mesh(walnut(), 'Terrace seating'));
  }
}
