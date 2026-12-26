import * as THREE from 'three';
import { flip, sidePanel, tint, tubeAlong } from './Parts.js';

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

/** Dark wheel-well liners: a half tube inside each arch, facing inwards. */
export function archLiners(k, zs, w) {
  const R = k.r + 0.065;
  const s = Math.asin(Math.max(-1, (k.clr - k.r) / R));
  const parts = [];
  for (const za of zs) {
    const g = new THREE.CylinderGeometry(R, R, w, 16, 1, true, s, Math.PI - 2 * s);
    g.rotateZ(Math.PI / 2);
    g.translate(0, k.r, za);
    flip(g);
    parts.push(tint(g, '#0b0b0c'));
    // Close the far cheek behind each tyre. Keep the visible moulding
    // separate from the spinning wheel and follow the sill to both ends.
    const arc = (radius) => Array.from({ length: 25 }, (_, j) => {
      const a = s + (Math.PI - 2 * s) * j / 24;
      return [za + radius * Math.cos(a), Math.max(k.clr, k.r + radius * Math.sin(a))];
    });
    const cheek = arc(R + .008);
    const flare = [...arc(R + .056), ...arc(R - .008).reverse()];
    for (const side of [-1, 1]) {
      parts.push(tint(sidePanel(cheek, side * (w / 2 - k.tw - .02), side), '#171818'));
      if (k.van || k.bus || k.lights === 'suv') {
        parts.push(tint(sidePanel(flare, side * (k.W / 2 + .012), side), '#343638'));
      }
    }
  }
  return parts;
}

/**
 * The rolled lip round each wheel opening of a lofted body: a bead of the car's own metal on the
 * edge of the panel, to be bent with it. It catches the light where the arch turns under.
 */
export function archLips(k, zs) {
  const R = k.r + 0.056;
  const s = Math.asin(Math.max(-1, (k.clr + 0.012 - k.r) / R));
  const lips = [];
  for (const za of zs) for (const side of [-1, 1]) {
    const points = [];
    for (let j = 0; j <= 18; j++) {
      const a = s + (Math.PI - 2 * s) * j / 18;
      points.push([side * k.W / 2 * 0.984, k.r + R * Math.sin(a), za + R * Math.cos(a)]);
    }
    lips.push(tubeAlong(points, 0.0085, 5));
  }
  return lips;
}
