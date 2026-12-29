import * as THREE from 'three';
import { flip, sidePanel, tint } from './Parts.js';
import { ARCH_ROOM } from '../Kinds.js';

/**
 * The sill line from back to front at height `clr`, with an arch cut over each axle.
 * Points are [z, y] and run rear → front.
 */
export function sill(k, zs) {
  const pts = [];
  const R = k.r + 0.07;
  const s = Math.asin(Math.max(-1, (k.clr - k.r) / R));
  for (const za of [...zs].sort((a, b) => a - b)) {
    const n = 12;
    for (let j = 0; j <= n; j++) {
      const t = Math.PI - s - ((Math.PI - 2 * s) * j) / n;
      pts.push([za + R * Math.cos(t), k.r + R * Math.sin(t)]);
    }
  }
  return pts;
}

/** What a wheel arch is lined with. (Cars.js looks for it, to see how much room a tyre has.) */
export const LINING = '#0b0b0c';

/** How far out from the middle of the car the cheek is that closes an arch behind its tyre, where the liners are `w` wide. */
export const cheekAt = (k, w) => w / 2 - k.tw - .02;

/** Dark wheel-well liners: a half tube inside each arch, facing inwards. */
export function archLiners(k, zs, w) {
  const R = k.r + ARCH_ROOM;
  const s = Math.asin(Math.max(-1, (k.clr - k.r) / R));
  const parts = [];
  for (const za of zs) {
    const g = new THREE.CylinderGeometry(R, R, w, 16, 1, true, s, Math.PI - 2 * s);
    g.rotateZ(Math.PI / 2);
    g.translate(0, k.r, za);
    flip(g);
    parts.push(tint(g, LINING));
    // Close the far cheek behind each tyre. Keep the visible moulding
    // separate from the spinning wheel and follow the sill to both ends.
    const arc = (radius) => Array.from({ length: 25 }, (_, j) => {
      const a = s + (Math.PI - 2 * s) * j / 24;
      return [za + radius * Math.cos(a), Math.max(k.clr, k.r + radius * Math.sin(a))];
    });
    const cheek = arc(R + .008);
    const flare = [...arc(R + .056), ...arc(R - .008).reverse()];
    for (const side of [-1, 1]) {
      parts.push(tint(sidePanel(cheek, side * cheekAt(k, w), side), '#171818'));
      if (k.van || k.bus || k.lights === 'suv') {
        parts.push(tint(sidePanel(flare, side * (k.W / 2 + .012), side), '#343638'));
      }
    }
  }
  return parts;
}

/**
 * The rolled lip round each wheel opening of a lofted body: a bead of the car's own metal on the
 * edge of the panel, to be bent with it. It catches the light where the arch turns under. Only
 * its outer face and the face turned to the tyre are made: the rest lies against the panel.
 */
export function archLips(k, zs) {
  const R = k.r + 0.056;
  const foot = k.clr + 0.012;
  const steps = 16;
  // Round the top of the opening, and straight down its two sides from the height of the axle
  // to the sill: a lofted body's arch is cut that way (Shell.js), and the bead stays on its edge.
  const path = [];
  if (foot < k.r - 0.02) path.push([R, foot]);
  for (let j = 0; j <= steps; j++) path.push([R * Math.cos(Math.PI * j / steps), k.r + R * Math.sin(Math.PI * j / steps), Math.PI * j / steps]);
  if (foot < k.r - 0.02) path.push([-R, foot]);
  // Across the bead: on the panel above the opening, its crown, and tucked under towards the tyre.
  const section = [[0.0085, -0.002], [0.001, 0.0085], [-0.0085, -0.001]];
  const lips = [];
  for (const za of zs) for (const side of [-1, 1]) {
    const at = [], faces = [];
    for (const [j, [dz, y, a]] of path.entries()) {
      // (On the straight sides "out from the axle" is fore and aft.)
      const [cos, sin] = a == null ? [Math.sign(dz), 0] : [Math.cos(a), Math.sin(a)];
      for (const [radial, out] of section) at.push(side * (k.W / 2 * 0.984 + out), y + radial * sin, za + dz + radial * cos);
      if (!j) continue;
      for (let c = 0; c < section.length - 1; c++) {
        const p = (j - 1) * section.length + c, q = j * section.length + c;
        faces.push(...(side > 0 ? [p, p + 1, q, q, p + 1, q + 1] : [p, q, p + 1, q, q + 1, p + 1]));
      }
    }
    const lip = new THREE.BufferGeometry();
    lip.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    lip.setIndex(faces);
    lip.computeVertexNormals();
    lips.push(lip);
  }
  return lips;
}
