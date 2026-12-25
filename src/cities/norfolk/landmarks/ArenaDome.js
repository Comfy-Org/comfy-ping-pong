import * as THREE from 'three';
import { domeSkin } from '../materials.js';
import { Parts } from './parts.js';

// Scale the section from Segal & Adriaenssens (2013), Table 2,
// to the larger mapped bearing circle, preserving the edge slope.
const RISE_PER_RADIUS = (29.7 - 12.6) / (99.5 / 2);
const VENT = 5.94;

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
    const light = opening ? Math.min(
      0.38 + 0.62 * THREE.MathUtils.smoothstep(profile[row].x - opening, 0.51, 1.96),
      0.62 + 0.38 * THREE.MathUtils.smoothstep(distance[row], 0, 1.34),
    ) : 1;
    // The paler perimeter coating follows the roll of the shell.
    // Measure its width along the slope, independent of cap radius.
    const band = opening ? 1 - THREE.MathUtils.smoothstep(distance[row], 4.55, 5.1) : 0;
    tint.setXYZ(i, light * (1.09 + 0.56 * band), light * (1.1 + 0.69 * band),
      light * (1.1 + 0.86 * band));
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
  // Turn the continuous skin down into the recessed perimeter gutter.
  // The spring line sits outboard of the forks. Round the last
  // strip of coating into the narrow gutter behind the coping.
  const dome = cap(radius, radius * RISE_PER_RADIUS, rim + 0.09, VENT, 60, 288, [
    [radius + 0.74, rim - 0.18], [radius + 0.53, rim - 0.16],
    [radius + 0.31, rim - 0.105], [radius + 0.13, rim - 0.002],
  ]);
  shell.add(dome.geometry, cx, 0, cz);

  // A low, rolled lens sits just clear of the high point of the
  // sphere. Sink the flashing into the coating at the outer edge.
  const curb = dome.top;
  const collar = (parts, profile) => sweep(parts, profile.map(([r, y]) => [VENT + r, curb + y]), 96);
  collar(trim, [[0.97, -0.09], [0.65, -0.012], [0.21, 0.039], [-0.02, 0.09], [-0.02, 0.51]]);
  for (const h of [0.23, 0.36]) {
    collar(trim, [[-0.03, h], [0.31, h - 0.09], [0.31, h - 0.05], [-0.03, h + 0.045]]);
  }
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24;
    trim.box(0.095, 0.4, 0.36, cx + Math.sin(a) * (VENT + 0.14), curb + 0.07,
      cz + Math.cos(a) * (VENT + 0.14), a);
  }
  collar(trim, [[-0.07, 0.49], [0.71, 0.41], [0.91, 0.47], [0.91, 0.53]]);
  collar(edges, [[0.85, 0.47], [0.98, 0.49], [0.98, 0.55], [0.88, 0.58]]);
  const lid = cap(VENT, 0.19, curb + 0.76, 0, 12, 96, [
    [VENT + 0.96, curb + 0.54], [VENT + 0.88, curb + 0.61],
    [VENT + 0.64, curb + 0.69], [VENT + 0.32, curb + 0.74],
  ]);
  shell.add(lid.geometry, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell'), top: lid.top };
}
