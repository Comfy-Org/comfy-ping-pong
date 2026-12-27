import * as THREE from 'three';
import { domeSkin } from '../materials.js';
import { Parts } from './parts.js';

// Segal & Adriaenssens, Table 2, measures both the crown and the
// underside of the ring from the plaza. The upper surface starts at
// the collector, above that datum. Allow for the outer coating here.
const CROWN = 29.7 + 0.38;
const VENT = 5.2;

// Break up the even concentric bands with broad radial fields. Carry
// the same grain through the longitude seam and vary its reach up the
// shell, leaving a quieter finish against the crown flashing.
function coating(angle, distance, radius) {
  const drift = Math.sin(angle * 3 + distance * 0.19) + 0.46 * Math.sin(angle * 9 - distance * 0.34);
  const course = Math.sin(distance * 3.85 + 0.48 * drift + Math.sin(distance * 0.73));
  const sweep = Math.cos(11 * angle + drift) * Math.cos(0.19 * distance + 0.5 * drift);
  const spray = Math.sin(angle * 39 + 0.13 * distance) * Math.cos(0.4 * distance + drift);
  return 1 + THREE.MathUtils.smoothstep(radius, VENT, 21) * (0.032 * course + 0.017 * sweep + 0.013 * spray);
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
      0.36 + 0.64 * THREE.MathUtils.smoothstep(r - opening, 0.48, 1.94),
      0.78 + 0.22 * THREE.MathUtils.smoothstep(d, 0, 0.52),
    ) * coating(uv.getX(i) * Math.PI * 2, d, r) : 1;
    // The paler perimeter coating follows the roll of the shell.
    // Measure its width along the slope, independent of cap radius.
    const band = opening ? 1 - THREE.MathUtils.smoothstep(d, 0.28, 0.65) : 0;
    tint.setXYZ(i, light * (1.03 + 0.39 * band), light * (1.06 + 0.48 * band),
      light * (1.17 + 0.55 * band));
    if (opening) uv.setY(i, distance[row] / distance.at(-1));
    else {
      // Only a small patch of the coating fits on the raised vent lid.
      uv.setXY(i, 0.5 + position.getX(i) / 116, 0.19 + position.getZ(i) / 58);
    }
    if (row < skirt.length) continue;
    // Low concentric ridges catch grazing light. Fade them out at
    // both flashings so the normals still meet the rolled edges.
    const slope = Math.asin(r / rho);
    const relief = opening ? 0.018 * Math.sin(3.85 * d + Math.sin(0.73 * d)) *
      THREE.MathUtils.smoothstep(d, 1.4, 4) * THREE.MathUtils.smoothstep(r, VENT, 16) : 0;
    const radial = r ? Math.sin(slope + relief) / r : 0;
    normal.setXYZ(i, position.getX(i) * radial, Math.cos(slope + relief), position.getZ(i) * radial);
  }
  g.setAttribute('color', tint);
  return { geometry: g, top: profile.at(-1).y };
}

export function arenaDome(cx, cz, radius, rim, { sweep, trim, edges }) {
  const shell = new Parts();
  // The collector sits outside the bearing. Roll the last metre
  // of the coating down into it instead of extending the sphere out
  // to the gutter. The spring tangent meets the cove at the ring.
  const dome = cap(radius, CROWN - rim, rim, VENT, 152, 240, [
    [radius + 1.26, rim - 0.25], [radius + 1.22, rim - 0.155],
    [radius + 1.12, rim - 0.12], [radius + 0.55, rim - 0.12],
    [radius + 0.23, rim - 0.1], [radius + 0.1, rim - 0.065],
  ]);
  shell.add(dome.geometry, cx, 0, cz);

  // A low, rolled lens sits just clear of the high point of the
  // sphere. Sink the flashing into the coating at the outer edge.
  const curb = dome.top;
  // The aerial silhouette has a dark cylindrical throat beneath a
  // shallow dished lid. Set the throat back inside the drip edge.
  const collar = (parts, profile) => sweep(parts, profile.map(([r, y]) => [VENT + r, curb + y]), 96);
  collar(trim, [[0.97, -0.09], [0.65, -0.012], [0.21, 0.039], [-0.02, 0.09], [-0.02, 0.95]]);
  for (const h of [0.25, 0.46, 0.67, 0.88]) {
    collar(trim, [[-0.03, h], [0.31, h - 0.09], [0.31, h - 0.05], [-0.03, h + 0.045]]);
  }
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24;
    trim.box(0.075, 0.86, 0.36, cx + Math.sin(a) * (VENT + 0.14), curb + 0.07,
      cz + Math.cos(a) * (VENT + 0.14), a);
  }
  collar(trim, [[-0.07, 0.94], [0.6, 0.86], [0.91, 0.95], [0.91, 1.02]]);
  collar(edges, [[0.85, 0.95], [0.98, 0.98], [0.98, 1.04], [0.88, 1.07]]);
  const lid = cap(VENT, 0.43, curb + 1.17, 0, 12, 96, [
    [VENT + 0.96, curb + 1.03], [VENT + 0.88, curb + 1.09],
    [VENT + 0.64, curb + 1.12], [VENT + 0.32, curb + 1.14],
  ]);
  shell.add(lid.geometry, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell'), top: lid.top };
}
