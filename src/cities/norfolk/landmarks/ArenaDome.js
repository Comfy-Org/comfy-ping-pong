import * as THREE from 'three';
import { domeSkin } from '../materials.js';
import { Parts } from './parts.js';

// Scale the section from Segal & Adriaenssens (2013), Table 2,
// to the larger mapped bearing circle, preserving the edge slope.
const RISE_PER_RADIUS = (29.7 - 12.6) / (99.5 / 2);
const VENT = 4.83;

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
      0.45 + 0.55 * THREE.MathUtils.smoothstep(profile[row].x - opening, 0.33, 2.45),
      0.62 + 0.38 * THREE.MathUtils.smoothstep(distance[row], 0, 1.34),
    ) : 1;
    tint.setXYZ(i, light, light, light);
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
  const dome = cap(radius, radius * RISE_PER_RADIUS, rim + 0.09, VENT, 56, 288, [
    [radius + 0.74, rim - 0.18], [radius + 0.53, rim - 0.16],
    [radius + 0.31, rim - 0.105], [radius + 0.13, rim - 0.002],
  ]);
  shell.add(dome.geometry, cx, 0, cz);

  // The shallow top lens sits on a narrower, ventilated drum.
  // Roll the flashing onto the shell, then recess the blades deep
  // enough for the cantilever to read against the sky from below.
  const curb = dome.top;
  // Keep the flashing in contact with the spherical surface all the
  // way around the opening. The projecting lid shades the louvres.
  const collar = profile => sweep(trim, profile.map(([r, y]) => [VENT + r, curb + y]), 96);
  collar([[1.26, -0.1], [0.94, -0.012], [0.26, 0.06],
    [-0.02, 0.16], [-0.02, 0.94]]);
  for (const h of [0.38, 0.61]) {
    collar([[-0.03, h], [0.38, h - 0.14], [0.38, h - 0.08], [-0.03, h + 0.06]]);
  }
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24;
    trim.box(0.105, 0.74, 0.41, cx + Math.sin(a) * (VENT + 0.16), curb + 0.13,
      cz + Math.cos(a) * (VENT + 0.16), a);
  }
  collar([[-0.07, 0.86], [0.77, 0.73], [1, 0.82], [1, 0.94]]);
  sweep(edges, [[VENT + 0.92, curb + 0.82], [VENT + 1.06, curb + 0.86],
    [VENT + 1.06, curb + 0.96], [VENT + 0.9, curb + 0.99]], 96);
  const lid = cap(VENT, 0.51, curb + 1.29, 0, 12, 96, [
    [VENT + 1.04, curb + 0.95], [VENT + 0.97, curb + 1.08],
    [VENT + 0.76, curb + 1.18], [VENT + 0.37, curb + 1.25],
  ]);
  shell.add(lid.geometry, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell'), top: lid.top };
}
