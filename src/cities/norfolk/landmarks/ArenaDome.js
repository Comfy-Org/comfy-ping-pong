import * as THREE from 'three';
import { domeSkin } from '../materials.js';
import { Parts } from './parts.js';

// Segal & Adriaenssens, Table 2, measures both the crown and the
// underside of the ring from the plaza. The upper surface starts at
// the collector, above that datum. Allow for the outer coating here.
const CROWN = 29.7 + 0.19;
const VENT = 5.24;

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
    // Let the buff field turn down into the collector. Keep the
    // lighter perimeter wash and the shadow of the hood continuous
    // across the closing meridian.
    const light = opening ? Math.min(
      0.39 + 0.61 * THREE.MathUtils.smoothstep(r - opening, 0.65, 1.54),
      0.5 + 0.5 * THREE.MathUtils.smoothstep(d, 0.02, 0.46),
    ) : 1.06;
    // The pale perimeter coat climbs the shoulder. Keep the exposed
    // edge of the application slightly uneven around the circumference.
    const a = Math.atan2(position.getX(i), position.getZ(i));
    const edge = 2.85 + 0.11 * Math.sin(9 * a) + 0.07 * Math.sin(17 * a);
    const wash = opening ? 1 - THREE.MathUtils.smoothstep(d, edge - 0.42, edge + 0.42) : 0;
    tint.setXYZ(i, light * (1.19 + 0.28 * wash), light * (1.17 + 0.38 * wash),
      light * (1.12 + 0.55 * wash));
    if (opening) uv.setY(i, d / distance.at(-1));
    else {
      // Planar mapping keeps the centre of the lid free of pinching.
      uv.setXY(i, 0.5 + position.getX(i) / 285, 0.46 + position.getZ(i) / 53);
    }
    if (row < skirt.length) continue;
    const slope = slopes[row - skirt.length];
    const radial = r ? Math.sin(slope) / r : 0;
    normal.setXYZ(i, position.getX(i) * radial, Math.cos(slope), position.getZ(i) * radial);
  }
  g.setAttribute('color', tint);
  return { geometry: g, top: profile.at(-1).y };
}

export function arenaDome(cx, cz, radius, rim, { sweep, trim, edges }) {
  const shell = new Parts();
  // A broad cove, tangent to the shell at its upper end. Match
  // the radial divisions of the channel so the foot sits on its bed.
  const dome = cap(radius, CROWN - rim, rim, VENT, 96, 240, [
    [radius + 0.71, rim - 0.28], [radius + 0.54, rim - 0.27],
    [radius + 0.4, rim - 0.235], [radius + 0.26, rim - 0.167],
    [radius + 0.13, rim - 0.087],
  ]);
  shell.add(dome.geometry, cx, 0, cz);

  // A shallow lenticular hood follows the crown. Sink the louvres
  // behind its skirt so only a narrow shadow reads from the plaza.
  const curb = dome.top;
  const collar = (parts, profile) => sweep(parts, profile.map(([r, y]) => [VENT + r, curb + y]), 120);
  collar(trim, [[0.65, -0.06], [0.43, 0.005], [0.14, 0.065], [0, 0.16], [0, 0.49]]);
  for (const h of [0.23, 0.36]) {
    collar(trim, [[-0.01, h], [0.24, h - 0.08], [0.24, h - 0.045], [-0.01, h + 0.04]]);
  }
  for (let i = 0; i < 40; i++) {
    const a = i * Math.PI / 20;
    trim.box(0.075, 0.36, 0.28, cx + Math.sin(a) * (VENT + 0.1), curb + 0.09,
      cz + Math.cos(a) * (VENT + 0.1), a);
  }
  collar(trim, [[-0.06, 0.47], [0.32, 0.45], [0.8, 0.35], [1.03, 0.3]]);
  collar(edges, [[1, 0.29], [1.07, 0.31], [1.07, 0.37], [1.01, 0.4]]);
  const lid = cap(VENT, 0.42, curb + 0.61, 0, 10, 120, [
    [VENT + 1.05, curb + 0.38], [VENT + 0.96, curb + 0.43],
    [VENT + 0.73, curb + 0.48], [VENT + 0.38, curb + 0.547],
  ]);
  shell.add(lid.geometry, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell'), top: lid.top };
}
