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
    const wash = opening ? 1 - THREE.MathUtils.smoothstep(d, 1.02, 1.31) : 0;
    tint.setXYZ(i, light * (1.24 + 0.22 * wash), light * (1.2 + 0.27 * wash),
      light * (1.16 + 0.33 * wash));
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
    [radius + 0.72, rim - 0.36], [radius + 0.63, rim - 0.35],
    [radius + 0.52, rim - 0.315], [radius + 0.37, rim - 0.233],
    [radius + 0.18, rim - 0.116],
  ]);
  shell.add(dome.geometry, cx, 0, cz);

  // The hood floats just above the shell on a dark recessed louvre.
  // Flare the foot into the roof and fold the underside of the hood
  // out to a thin drip, keeping the reveal low in the skyline.
  const curb = dome.top;
  const collar = (parts, profile) => sweep(parts, profile.map(([r, y]) => [VENT + r, curb + y]), 120);
  collar(trim, [[0.65, -0.06], [0.43, 0.005], [0.14, 0.065], [0, 0.16], [0, 0.69]]);
  for (const h of [0.26, 0.42, 0.58]) {
    collar(trim, [[-0.01, h], [0.24, h - 0.08], [0.24, h - 0.045], [-0.01, h + 0.04]]);
  }
  for (let i = 0; i < 40; i++) {
    const a = i * Math.PI / 20;
    trim.box(0.075, 0.56, 0.28, cx + Math.sin(a) * (VENT + 0.1), curb + 0.09,
      cz + Math.cos(a) * (VENT + 0.1), a);
  }
  collar(trim, [[-0.06, 0.62], [0.31, 0.6], [0.76, 0.65], [0.91, 0.685]]);
  collar(edges, [[0.87, 0.67], [0.96, 0.69], [0.96, 0.735], [0.9, 0.78]]);
  const lid = cap(VENT, 0.43, curb + 0.93, 0, 10, 120, [
    [VENT + 0.94, curb + 0.745], [VENT + 0.87, curb + 0.79],
    [VENT + 0.68, curb + 0.84], [VENT + 0.35, curb + 0.88],
  ]);
  shell.add(lid.geometry, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell'), top: lid.top };
}
