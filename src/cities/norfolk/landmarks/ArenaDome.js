import * as THREE from 'three';
import { DOME_COURSES, domeSkin } from '../materials.js';
import { Parts } from './parts.js';

// The clear span and rise in Segal & Adriaenssens (2013), Table 2.
// Preserve that ratio at the bearing circle of the mapped drum.
const RISE_PER_SPAN = (29.7 - 12.6) / 99.5;
const VENT = 5.86;

export function arenaDome(cx, cz, radius, rim, { sweep, trim, shade, edges }) {
  const shell = new Parts();
  const rise = 2 * radius * RISE_PER_SPAN;
  const rho = (radius * radius + rise * rise) / (2 * rise);
  const foot = Math.asin(radius / rho), head = Math.asin(VENT / rho);
  const centre = rim + rise - rho;
  const at = (t, lift = 0) => {
    const a = foot + (head - foot) * t;
    return new THREE.Vector2((rho + lift) * Math.sin(a), centre + (rho + lift) * Math.cos(a));
  };

  // A short rolled lap leads into each course. Use distance up the
  // arc for V, independent of how closely the profile is sampled.
  const profile = [at(0)], v = [0];
  for (let i = 0; i < DOME_COURSES; i++) {
    for (const [s, lift] of [[0.08, 0.011], [0.24, 0.005], [1, 0]]) {
      const t = (i + s) / DOME_COURSES;
      profile.push(at(t, lift));
      v.push(t);
    }
  }
  const skin = new THREE.LatheGeometry(profile, 192);
  const uv = skin.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, v[i % v.length]);
  shell.add(skin, cx, 0, cz);

  // A continuous dark air gap under the shallow cap. The foot of
  // the flashing is seated on the slope, not on a horizontal disc.
  const curb = at(1).y;
  sweep(trim, [[6.72, curb - 0.09], [6.68, curb + 0.015], [6.07, curb + 0.16],
    [5.97, curb + 0.29], [5.71, curb + 0.29], [5.71, curb + 1.05]], 96);
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24;
    trim.box(0.105, 0.76, 0.58, cx + Math.sin(a) * 5.98, curb + 0.29, cz + Math.cos(a) * 5.98, a);
  }
  sweep(shade, [[5.69, curb + 1.03], [6.23, curb + 0.95], [6.59, curb + 0.95],
    [6.59, curb + 1.11]], 96);
  sweep(edges, [[6.57, curb + 1.1], [6.63, curb + 1.13], [6.63, curb + 1.22], [6.49, curb + 1.24]], 96);
  const coverRise = 1.68;
  const lid = new THREE.LatheGeometry([[6.62, 1.21], [6.38, 1.32], [5.28, 1.48],
    [3.41, 1.61], [0, coverRise]].map(([r, h]) => new THREE.Vector2(r, curb + h)), 96);
  // Only the upper few courses fit on the cover.
  const capUV = lid.attributes.uv;
  for (let i = 0; i < capUV.count; i++) capUV.setY(i, 0.875 + capUV.getY(i) * 0.125);
  shell.add(lid, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell'), top: curb + coverRise };
}
