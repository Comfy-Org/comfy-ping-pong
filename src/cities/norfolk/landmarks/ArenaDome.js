import * as THREE from 'three';
import { domeSkin } from '../materials.js';
import { Parts } from './parts.js';

// Segal & Adriaenssens, Table 2, measures both the crown and the
// underside of the ring from the plaza. The upper surface starts at
// the collector, above that datum. Allow for the outer coating here.
const COAT = 0.19;
const CROWN = 29.7 + COAT;
const VENT = 5.24;
const SIDES = 240;

// Both domes meet a rolled apron. Stop the sphere on its tangent
// above the gutter, then ease into the level bed without a crease.
function cap(radius, rise, base, opening, rows, sides, bed, join) {
  const rho = (radius * radius + rise * rise) / (2 * rise);
  const centre = base + rise - rho;
  const foot = Math.acos((join - centre) / rho), head = Math.asin(opening / rho);
  const x = rho * Math.sin(foot);
  const roll = new THREE.QuadraticBezierCurve(bed,
    new THREE.Vector2(x + (join - bed.y) / Math.tan(foot), bed.y), new THREE.Vector2(x, join));
  const profile = [], slopes = [];
  for (let i = 0; i < 8; i++) {
    const tangent = roll.getTangent(i / 8);
    slopes.push(Math.atan2(tangent.y, -tangent.x));
    profile.push(roll.getPoint(i / 8));
  }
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
    // The hood shades the shell well beyond the louvres. Only the
    // outer roll picks up reflected light from the pale coping.
    const light = opening ? Math.min(
      0.25 + 0.75 * THREE.MathUtils.smoothstep(r - opening, 0.82, 2.13),
      0.46 + 0.54 * THREE.MathUtils.smoothstep(d, 0, 0.65),
    ) : 1.02;
    const wash = opening ? 1 - THREE.MathUtils.smoothstep(d, 0.48, 1.18) : 0;
    tint.setXYZ(i, light * (1 + 0.12 * wash), light * (1 + 0.15 * wash),
      light * (1 + 0.2 * wash));
    // Unfold the surface along its meridians onto a disc. A metre
    // along the arc always covers the same number of texels, even
    // across the last meridian. Use an unused corner for the hood.
    const origin = opening ? 0.5 : 0.09;
    const scale = r ? (distance.at(-1) - d + rho * head) / (120 * r) : 0;
    uv.setXY(i, origin + position.getX(i) * scale, origin + position.getZ(i) * scale);
    const slope = slopes[row];
    const radial = r ? Math.sin(slope) / r : 0;
    normal.setXYZ(i, position.getX(i) * radial, Math.cos(slope), position.getZ(i) * radial);
  }
  g.setAttribute('color', tint);
  return { geometry: g, top: profile.at(-1).y };
}

export function arenaDome(cx, cz, { beam, lip, soffit, rim }, { sweep, trim, edges }) {
  const shell = new Parts();
  // Carry the dome across the bearing to a narrow dished collector.
  // Use the same meridians on both banks, including the inner fold
  // of the coping, so the floor can't show daylight at a grazing angle.
  const bed = [lip - 1.07, rim - 0.27];
  const fold = [lip - 0.36, rim - 0.13];
  sweep(edges, [[lip - 0.16, rim - 0.14], [lip, rim - 0.1],
    [lip, rim + 0.025], [lip - 0.06, rim + 0.08],
    [lip - 0.28, rim + 0.08], [lip - 0.34, rim + 0.02], fold], SIDES);
  sweep(trim, [fold, [lip - 0.45, rim - 0.29], [lip - 0.57, rim - 0.35],
    [lip - 0.92, rim - 0.35], bed], SIDES);

  // Set out the main arc from the outer beam at the base datum,
  // independently of the projecting gutter. The last part of that
  // theoretical arc lies inside the beam and is replaced by the roll.
  const base = soffit + COAT;
  const dome = cap(beam, CROWN - base, base, VENT, 96, SIDES, new THREE.Vector2(...bed), rim + 0.94);
  shell.add(dome.geometry, cx, 0, cz);

  // Lift the shallow hood clear of the shell on a recessed ventilator.
  // Sweep the underside out to the rolled nose, then back across the lid.
  const curb = dome.top;
  const collar = (parts, profile) => sweep(parts, profile.map(([r, y]) => [VENT + r, curb + y]), 120);
  collar(trim, [[0.65, -0.06], [0.43, 0.005], [0.14, 0.065], [0, 0.16], [0, 0.85]]);
  for (const h of [0.23, 0.4, 0.57, 0.74]) {
    collar(trim, [[-0.01, h], [0.24, h - 0.08], [0.24, h - 0.045], [-0.01, h + 0.04]]);
  }
  for (let i = 0; i < 40; i++) {
    const a = i * Math.PI / 20;
    trim.box(0.075, 0.73, 0.28, cx + Math.sin(a) * (VENT + 0.1), curb + 0.09,
      cz + Math.cos(a) * (VENT + 0.1), a);
  }
  // The broad hood has a shallow dish underneath, a dark rolled
  // edge and a continuous convex top above the louvres.
  const nose = VENT + 1.32;
  collar(trim, [[0, 0.85], [0.4, 0.82], [0.95, 0.68], [1.23, 0.66],
    [1.32, 0.71], [1.34, 0.79], [1.32, 0.87]]);
  const lid = cap(VENT, 0.48, curb + 1.08, 0, 10, 120,
    new THREE.Vector2(nose, curb + 0.87), curb + 1.1);
  shell.add(lid.geometry, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell'), top: lid.top };
}
