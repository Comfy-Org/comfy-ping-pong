import * as THREE from 'three';
import { DOME_COURSES, domeSkin } from '../materials.js';
import { Parts } from './parts.js';

// Use the section rise in Segal & Adriaenssens (2013), Table 2.
// The mapped outer eave spans more than the 99.5 m clear opening.
const RISE = 29.7 - 12.6;
const VENT = 5.86;

export function arenaDome(cx, cz, radius, rim, { sweep, trim, shade, edges }) {
  const shell = new Parts();
  const rho = (radius * radius + RISE * RISE) / (2 * RISE);
  const foot = Math.asin(radius / rho), head = Math.asin(VENT / rho);
  const centre = rim + RISE - rho;
  const at = (t, lift = 0) => {
    const a = foot + (head - foot) * t;
    return new THREE.Vector2((rho + lift) * Math.sin(a), centre + (rho + lift) * Math.cos(a));
  };

  // A short rolled lap leads into each course. Use distance up the
  // arc for V, independent of how closely the profile is sampled.
  const profile = [at(0)], v = [0];
  for (let i = 0; i < DOME_COURSES; i++) {
    for (const [s, lift] of [[0.08, 0.006], [0.24, 0.003], [1, 0]]) {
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
  sweep(trim, [[6.72, curb - 0.09], [6.68, curb], [6.03, curb + 0.12],
    [5.74, curb + 0.12], [5.74, curb + 0.81]], 96);
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24;
    trim.box(0.105, 0.68, 0.52, cx + Math.sin(a) * 5.98, curb + 0.12, cz + Math.cos(a) * 5.98, a);
  }
  sweep(shade, [[5.72, curb + 0.79], [6.46, curb + 0.72], [6.46, curb + 0.8]], 96);
  sweep(edges, [[6.44, curb + 0.79], [6.55, curb + 0.82], [6.55, curb + 0.91], [6.42, curb + 0.92]], 96);
  const coverRise = 1.21;
  const lid = new THREE.LatheGeometry([[6.54, 0.9], [6.32, 0.98], [5.28, 1.05],
    [3.41, 1.15], [0, coverRise]].map(([r, h]) => new THREE.Vector2(r, curb + h)), 96);
  // Only the upper few courses fit on the cover.
  const capUV = lid.attributes.uv;
  for (let i = 0; i < capUV.count; i++) capUV.setY(i, 0.875 + capUV.getY(i) * 0.125);
  shell.add(lid, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell'), top: curb + coverRise };
}
