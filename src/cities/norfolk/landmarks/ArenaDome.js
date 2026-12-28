import * as THREE from 'three';
import { domeSkin } from '../materials.js';
import { Parts } from './parts.js';

// Segal & Adriaenssens, Table 2, measures both the crown and the
// underside of the ring from the plaza. The upper surface starts at
// the collector, above that datum. Allow for the outer coating here.
const CROWN = 29.7 + 0.19;
const VENT = 5.72;

// Broad bands of buff coating, broken into shorter arcs as they
// approach the crown. Stagger the overlaps. An integer number of
// passes closes each course on the same meridian without a seam.
function coating(angle, distance, radius) {
  const drift = Math.sin(angle * 3 + distance * 0.19) + 0.46 * Math.sin(angle * 9 - distance * 0.34);
  const course = (distance + 0.11 * drift) / 2.16;
  const row = Math.floor(course);
  const grain = Math.sin(distance * 4.32 + 0.41 * drift);
  const arc = i => {
    const runs = 48 - i;
    const u = angle * runs / (2 * Math.PI) + 0.35 * Math.sin(i * 2.32);
    const index = Math.floor(u);
    const value = j => Math.sin(j * 3.71 + i * 7.18) * Math.cos(j * 1.28 + i);
    return THREE.MathUtils.lerp(value(THREE.MathUtils.euclideanModulo(index, runs)),
      value(THREE.MathUtils.euclideanModulo(index + 1, runs)), THREE.MathUtils.smoothstep(u - index, 0.1, 0.34));
  };
  const field = THREE.MathUtils.lerp(arc(row), arc(row + 1), THREE.MathUtils.smoothstep(course - row, 0.68, 1));
  const sweep = Math.sin(angle * 11 + drift) * Math.cos(0.19 * distance + 0.5 * drift);
  return 1 + THREE.MathUtils.smoothstep(radius, VENT, 13) * (0.024 * grain + 0.021 * sweep + 0.105 * field);
}

// Set the sphere out from the crown and the spring of the coating.
// Continue the same curvature down the shoulder to the short rolled
// transition into the collector. Both skins use analytic normals.
function cap(radius, rise, rim, opening, rows, sides, skirt = []) {
  const rho = (radius * radius + rise * rise) / (2 * rise);
  const centre = rim + rise - rho;
  const foot = Math.asin(radius / rho), head = Math.asin(opening / rho);
  const slopes = [];
  const profile = skirt.map(([r, y]) => new THREE.Vector2(r, y));
  for (let i = 0; i <= rows; i++) {
    const a = foot + (head - foot) * (i / rows);
    slopes.push(a);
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
      0.35 + 0.65 * THREE.MathUtils.smoothstep(r - opening, 0.74, 1.75),
      0.42 + 0.58 * THREE.MathUtils.smoothstep(d, 0.08, 0.63),
    ) * coating(uv.getX(i) * Math.PI * 2, d, r) : 1.48;
    // The paler perimeter coating follows the roll of the shell.
    // Measure its width along the slope, independent of cap radius.
    const band = opening ? 1 - THREE.MathUtils.smoothstep(d, 1.24, 1.53) : 0;
    tint.setXYZ(i, light * (1.26 + 0.32 * band), light * (1.18 + 0.35 * band),
      light * (1.04 + 0.42 * band));
    if (opening) uv.setY(i, distance[row] / distance.at(-1));
    else {
      // Only a small patch of the coating fits on the raised vent lid.
      uv.setXY(i, 0.5 + position.getX(i) / 116, 0.19 + position.getZ(i) / 58);
    }
    if (row < skirt.length) continue;
    // Low concentric ridges catch grazing light. Fade them out at
    // both flashings so the normals still meet the rolled edges.
    const slope = slopes[row - skirt.length];
    const relief = opening ? 0.008 * Math.sin(3.85 * d + Math.sin(0.73 * d)) *
      THREE.MathUtils.smoothstep(d, 1.4, 4) * THREE.MathUtils.smoothstep(r, VENT, 16) : 0;
    const radial = r ? Math.sin(slope + relief) / r : 0;
    normal.setXYZ(i, position.getX(i) * radial, Math.cos(slope + relief), position.getZ(i) * radial);
  }
  g.setAttribute('color', tint);
  return { geometry: g, top: profile.at(-1).y };
}

export function arenaDome(cx, cz, radius, rim, { sweep, trim, edges }) {
  const shell = new Parts();
  // Turn the shell into the gutter on a short concave radius.
  const dome = cap(radius, CROWN - rim, rim, VENT, 128, 240, [
    [radius + 0.86, rim - 0.36], [radius + 0.74, rim - 0.32],
    [radius + 0.46, rim - 0.24], [radius + 0.24, rim - 0.145],
    [radius + 0.09, rim - 0.058],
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
  const lid = cap(VENT, 0.58, curb + 1.18, 0, 12, 96, [
    [VENT + 0.96, curb + 1.03], [VENT + 0.88, curb + 1.09],
    [VENT + 0.64, curb + 1.12], [VENT + 0.32, curb + 1.15],
  ]);
  shell.add(lid.geometry, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell'), top: lid.top };
}
