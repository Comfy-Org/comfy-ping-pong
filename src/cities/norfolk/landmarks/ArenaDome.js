import * as THREE from 'three';
import { domeSkin } from '../materials.js';
import { Parts } from './parts.js';

// Segal & Adriaenssens, Table 2, measures both the crown and the
// underside of the ring from the plaza. The upper surface starts at
// the collector, above that datum. Allow for the outer coating here.
const CROWN = 29.7 + 0.19;
const VENT = 5.72;

// Break up the even concentric bands with broad radial fields. Carry
// the same grain through the longitude seam and vary its reach up the
// shell, leaving a quieter finish against the crown flashing.
function coating(angle, distance, radius) {
  const drift = Math.sin(angle * 3 + distance * 0.19) + 0.46 * Math.sin(angle * 9 - distance * 0.34);
  const course = Math.sin(distance * 3.85 + 0.48 * drift + Math.sin(distance * 0.73));
  const overlap = 0.55 + 0.45 * Math.sin(7 * angle + distance * 0.6);
  const sweep = Math.cos(11 * angle + drift) * Math.cos(0.19 * distance + 0.5 * drift);
  const spray = Math.sin(angle * 39 + 0.13 * distance) * Math.cos(0.4 * distance + drift);
  // Wide radial recoating passes break at different heights. Blend
  // their boundaries so the finished surface stays continuous.
  const field = Math.tanh(3 * Math.sin(24 * angle + 0.18 * drift));
  const patch = Math.cos(0.34 * distance + 4 * Math.sin(7 * angle));
  return 1 + THREE.MathUtils.smoothstep(radius, VENT, 21) *
    (0.016 * course * overlap + 0.019 * sweep + 0.012 * spray + 0.031 * field * patch);
}

// Keep the spherical crown and flatten the haunch into the broad
// skirt seen in the plaza elevation. The correction vanishes at the
// gutter and lantern, with zero slope at the lantern. Use its radial
// derivative for the normals so the highlight follows the new profile.
function cap(radius, rise, rim, opening, rows, sides, skirt = []) {
  const rho = (radius * radius + rise * rise) / (2 * rise);
  const centre = rim + rise - rho;
  const foot = Math.asin(radius / rho), head = Math.asin(opening / rho);
  const span = radius - opening;
  // t²(1−t) peaks at 4/27. Normalize to the estimated drop at
  // two thirds of the run. The smaller vent lid stays spherical.
  const drop = opening ? 0.052 * rise * 27 / 4 : 0;
  const slopes = [];
  const profile = skirt.map(([r, y]) => new THREE.Vector2(r, y));
  for (let i = 0; i <= rows; i++) {
    const a = foot + (head - foot) * (i / rows);
    const r = rho * Math.sin(a), t = (r - opening) / span;
    const sag = drop * t * t * (1 - t);
    slopes.push(Math.atan(Math.tan(a) + drop * t * (2 - 3 * t) / span));
    profile.push(new THREE.Vector2(r, centre + rho * Math.cos(a) - sag));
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
    const band = opening ? 1 - THREE.MathUtils.smoothstep(d, 1.23, 1.85) : 0;
    tint.setXYZ(i, light * (1.27 + 0.21 * band), light * (1.22 + 0.23 * band),
      light * (1.16 + 0.26 * band));
    if (opening) uv.setY(i, distance[row] / distance.at(-1));
    else {
      // Only a small patch of the coating fits on the raised vent lid.
      uv.setXY(i, 0.5 + position.getX(i) / 116, 0.19 + position.getZ(i) / 58);
    }
    if (row < skirt.length) continue;
    // Low concentric ridges catch grazing light. Fade them out at
    // both flashings so the normals still meet the rolled edges.
    const slope = slopes[row - skirt.length];
    const relief = opening ? 0.003 * Math.sin(3.85 * d + Math.sin(0.73 * d)) *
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
  const dome = cap(radius, CROWN - rim, rim, VENT, 152, 240, [
    [radius + 0.86, rim - 0.24], [radius + 0.77, rim - 0.17],
    [radius + 0.42, rim - 0.13], [radius + 0.19, rim - 0.08],
    [radius + 0.08, rim - 0.038],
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
  const lid = cap(VENT, 0.72, curb + 1.17, 0, 12, 96, [
    [VENT + 0.96, curb + 1.03], [VENT + 0.88, curb + 1.09],
    [VENT + 0.64, curb + 1.12], [VENT + 0.32, curb + 1.14],
  ]);
  shell.add(lid.geometry, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell'), top: lid.top };
}
