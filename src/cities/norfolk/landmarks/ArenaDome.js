import * as THREE from 'three';
import { domeSkin } from '../materials.js';
import { Parts } from './parts.js';

// Segal & Adriaenssens, Table 2, measures both the crown and the
// underside of the ring from the plaza. Offset the structural sphere
// along its normal to get the outside face of the roof.
const COAT = 0.19;
const CROWN = 29.7;
const VENT = 5.24;
const SIDES = 240;

// Both domes meet a rolled apron. Stop the sphere on its tangent
// above the gutter, then ease into the level bed without a crease.
function cap(radius, rise, base, opening, rows, sides, bed, join, coating = 0) {
  const sphere = (radius * radius + rise * rise) / (2 * rise);
  const centre = base + rise - sphere, rho = sphere + coating;
  const foot = Math.acos((join - centre) / rho), head = Math.asin(opening / rho);
  const x = rho * Math.sin(foot);
  // Over the ring beam the coating turns up just inside the collector.
  // Control the short level run and the longer spherical tangent
  // independently so the shoulder doesn't flatten into a wide shelf.
  const seam = new THREE.Vector2(x, join);
  const tangent = run => new THREE.Vector2(x + run, join - run * Math.tan(foot));
  const roll = opening
    ? new THREE.CubicBezierCurve(bed, new THREE.Vector2(bed.x - 0.92, bed.y), tangent(4.2), seam)
    : new THREE.QuadraticBezierCurve(bed, tangent((join - bed.y) / Math.tan(foot)), seam);
  const profile = [], slopes = [];
  const shoulder = opening ? 24 : 8;
  for (let i = 0; i < shoulder; i++) {
    const tangent = roll.getTangent(i / shoulder);
    slopes.push(Math.atan2(tangent.y, -tangent.x));
    profile.push(roll.getPoint(i / shoulder));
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
    const contact = opening ? Math.min(
      0.25 + 0.75 * THREE.MathUtils.smoothstep(r - opening, 0.82, 2.13),
      0.46 + 0.54 * THREE.MathUtils.smoothstep(d, 0, 0.65),
    ) : 1.02;
    // Neutralise the warm substrate under the white sprayed finish.
    // Keep the stipple, with cooler sky light down the shoulder.
    const shoulderShade = THREE.MathUtils.smoothstep(r, 17, 52);
    const light = contact * (1.22 - 0.09 * shoulderShade);
    const wash = opening ? 1 - THREE.MathUtils.smoothstep(d, 0.48, 1.18) : 0;
    tint.setXYZ(i, light * (1 + 0.12 * wash), light * (1.16 + 0.15 * wash),
      light * (1.43 + 0.08 * shoulderShade + 0.2 * wash));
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

export function arenaDome(cx, cz, { intrados, soffit, lip, rim }, { sweep, trim, edges }) {
  const shell = new Parts();
  // Carry the dome across the bearing to a narrow dished collector.
  // Use the same meridians on both banks, including the inner fold
  // of the coping, so the floor can't show daylight at a grazing angle.
  const bed = [lip - 1.17, rim - 0.76];
  const fold = [lip - 0.36, rim - 0.1];
  sweep(edges, [[lip - 0.16, rim - 0.14], [lip, rim - 0.1],
    [lip, rim + 0.025], [lip - 0.06, rim + 0.08],
    [lip - 0.28, rim + 0.08], [lip - 0.34, rim + 0.02], fold], SIDES);
  const toe = [lip - 0.79, rim - 0.69];
  sweep(edges, [fold, toe], SIDES);
  sweep(trim, [toe, [lip - 0.89, rim - 0.82], [lip - 1.06, rim - 0.82], bed], SIDES);

  // The clear span fixes the curvature. Ease the last five metres
  // of rise over the edge beam, tangent to the level collector bed.
  const dome = cap(intrados, CROWN - soffit, soffit, VENT, 80, SIDES,
    new THREE.Vector2(...bed), bed[1] + 5, COAT);
  shell.add(dome.geometry, cx, 0, cz);

  // Lift the shallow hood clear of the shell on a recessed ventilator.
  // Sweep the underside out to the rolled nose, then back across the lid.
  const curb = dome.top;
  const collar = (parts, profile) => sweep(parts, profile.map(([r, y]) => [VENT + r, curb + y]), 120);
  // The ventilator is a broad dark cylinder in elevation. Let
  // the foot follow the falling roof out to the base of the blades.
  collar(trim, [[0.98, -0.075], [0.9, 0.005], [0.53, 0.074], [0.53, 0.86]]);
  for (const h of [0.18, 0.36, 0.54, 0.72]) {
    collar(trim, [[0.52, h], [0.81, h - 0.11], [0.81, h - 0.066], [0.52, h + 0.04]]);
  }
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24;
    trim.box(0.072, 0.77, 0.33, cx + Math.sin(a) * (VENT + 0.68), curb + 0.04,
      cz + Math.cos(a) * (VENT + 0.68), a);
  }
  // A narrow projecting fascia closes the hood. Its upper surface
  // continues the rounded silhouette right to the edge of the drum.
  const nose = VENT + 1.17;
  collar(trim, [[0.53, 0.86], [0.91, 0.8], [1.12, 0.8], [1.18, 0.84], [1.17, 0.9]]);
  const lid = cap(VENT + 0.43, 0.64, curb + 0.92, 0, 12, 120,
    new THREE.Vector2(nose, curb + 0.9), curb + 1.08);
  shell.add(lid.geometry, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell'), top: lid.top };
}
