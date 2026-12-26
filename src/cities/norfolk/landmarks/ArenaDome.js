import * as THREE from 'three';
import { domeSkin } from '../materials.js';
import { Parts } from './parts.js';

// Scale the section from Segal & Adriaenssens (2013), Table 2,
// to the larger mapped bearing circle, preserving the edge slope.
const RISE_PER_RADIUS = (29.7 - 12.6) / (99.5 / 2);
const VENT = 6.05;

// The roof reads as long, overlapping sweeps in aerial views. Vary
// their exposure around the drum without cutting joints in the shell.
// Integral harmonics keep both sides of the longitude seam identical.
function coating(angle, distance, radius) {
  const course = distance + 0.15 * Math.sin(angle * 5 + distance * 0.13)
    + 0.09 * Math.sin(angle * 17 - distance * 0.8);
  const swath = Math.sin(course * 4.26 + 0.87 * Math.cos(course * 1.14));
  const exposure = Math.cos(angle * 7 + course * 0.19) * Math.sin(angle * 11 - course * 0.32);
  const lift = Math.sin(course * 2.23 + exposure) * 0.041 + swath * (0.058 + 0.035 * exposure);
  const fan = Math.cos(angle * 24 + 0.14 * Math.sin(course * 0.54));
  const overlap = Math.pow(Math.max(0, fan), 6) * THREE.MathUtils.smoothstep(radius, 13, 40);
  return 1 + lift + overlap * (0.094 + 0.04 * exposure);
}

// Revolve a spherical cap between two radii. Distribute the coating
// uniformly along the slope, with a single continuous normal at the seam.
function cap(radius, rise, rim, opening, rows, sides, skirt = []) {
  const rho = (radius * radius + rise * rise) / (2 * rise);
  const centre = rim + rise - rho;
  const foot = Math.asin(radius / rho), head = Math.asin(opening / rho);
  const profile = skirt.map(([r, y]) => new THREE.Vector2(r, y));
  for (let i = 0; i <= rows; i++) {
    const a = foot + (head - foot) * (i / rows);
    profile.push(new THREE.Vector2(rho * Math.sin(a), centre + rho * Math.cos(a)));
  }
  const g = new THREE.LatheGeometry(profile, sides);
  // Measure the curved apron too. Pinning its UVs to the last
  // texel of the shell pulled the grain into long radial streaks.
  const distance = [0];
  for (let i = 1; i < profile.length; i++) {
    distance.push(distance[i - 1] + profile[i].distanceTo(profile[i - 1]));
  }
  const { uv, normal, position } = g.attributes;
  // The cap overhangs the drum. Bake its soft contact shade and
  // the falloff at the gutter into the corresponding profile rings.
  const tint = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
  for (let i = 0; i < uv.count; i++) {
    const row = i % profile.length;
    const r = profile[row].x, d = distance[row];
    const light = opening ? Math.min(
      0.29 + 0.71 * THREE.MathUtils.smoothstep(r - opening, 0.68, 2.45),
      0.72 + 0.28 * THREE.MathUtils.smoothstep(d, 0, 0.87),
    ) * coating(uv.getX(i) * Math.PI * 2, d, r) : 1;
    // The paler perimeter coating follows the roll of the shell.
    // Measure its width along the slope, independent of cap radius.
    const band = opening ? 1 - THREE.MathUtils.smoothstep(d, 0.59, 1.11) : 0;
    tint.setXYZ(i, light * (1.04 + 0.52 * band), light * (1.13 + 0.56 * band),
      light * (1.26 + 0.59 * band));
    if (opening) uv.setY(i, distance[row] / distance.at(-1));
    else {
      // Only a small patch of the coating fits on the raised vent lid.
      uv.setXY(i, 0.5 + position.getX(i) / 116, 0.19 + position.getZ(i) / 58);
    }
    if (row < skirt.length) continue;
    normal.setXYZ(i, position.getX(i) / rho, (profile[row].y - centre) / rho, position.getZ(i) / rho);
  }
  g.setAttribute('color', tint);
  return { geometry: g, top: profile.at(-1).y };
}

export function arenaDome(cx, cz, radius, rim, { sweep, trim, edges }) {
  const shell = new Parts();
  // The collector sits outside the bearing. Roll the last metre
  // of the coating down into it instead of extending the sphere out
  // to the gutter. The spring tangent meets the cove at the ring.
  const dome = cap(radius, radius * RISE_PER_RADIUS, rim, VENT, 152, 240, [
    [radius + 0.96, rim - 0.31], [radius + 0.93, rim - 0.245],
    [radius + 0.82, rim - 0.221], [radius + 0.53, rim - 0.218],
    [radius + 0.32, rim - 0.171], [radius + 0.13, rim - 0.087],
  ]);
  shell.add(dome.geometry, cx, 0, cz);

  // A low, rolled lens sits just clear of the high point of the
  // sphere. Sink the flashing into the coating at the outer edge.
  const curb = dome.top;
  // The aerial silhouette has a dark cylindrical throat beneath a
  // shallow dished lid. Set the throat back inside the drip edge.
  const collar = (parts, profile) => sweep(parts, profile.map(([r, y]) => [VENT + r, curb + y]), 96);
  collar(trim, [[0.97, -0.09], [0.65, -0.012], [0.21, 0.039], [-0.02, 0.09], [-0.02, 0.73]]);
  for (const h of [0.25, 0.43, 0.61]) {
    collar(trim, [[-0.03, h], [0.31, h - 0.09], [0.31, h - 0.05], [-0.03, h + 0.045]]);
  }
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24;
    trim.box(0.095, 0.63, 0.36, cx + Math.sin(a) * (VENT + 0.14), curb + 0.07,
      cz + Math.cos(a) * (VENT + 0.14), a);
  }
  collar(trim, [[-0.07, 0.72], [0.6, 0.64], [0.91, 0.73], [0.91, 0.8]]);
  collar(edges, [[0.85, 0.73], [0.98, 0.76], [0.98, 0.82], [0.88, 0.85]]);
  const lid = cap(VENT, 0.22, curb + 0.98, 0, 12, 96, [
    [VENT + 0.96, curb + 0.81], [VENT + 0.88, curb + 0.87],
    [VENT + 0.64, curb + 0.93], [VENT + 0.32, curb + 0.969],
  ]);
  shell.add(lid.geometry, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell'), top: lid.top };
}
