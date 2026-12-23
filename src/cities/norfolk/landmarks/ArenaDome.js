import * as THREE from 'three';
import { domeSkin } from '../materials.js';
import { Parts } from './parts.js';

// Scale the section from Segal & Adriaenssens (2013), Table 2,
// to the larger mapped bearing circle, preserving the edge slope.
const RISE_PER_RADIUS = (29.7 - 12.6) / (99.5 / 2);
const VENT = 5.55;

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
  for (let i = 0; i < uv.count; i++) {
    const row = i % profile.length;
    if (opening) uv.setY(i, distance[row] / distance.at(-1));
    else {
      // Only a small patch of the coating fits on the raised vent lid.
      uv.setXY(i, 0.5 + position.getX(i) / 116, 0.19 + position.getZ(i) / 58);
    }
    if (row < skirt.length) continue;
    normal.setXYZ(i, position.getX(i) / rho, (profile[row].y - centre) / rho, position.getZ(i) / rho);
  }
  return { geometry: g, top: profile.at(-1).y };
}

export function arenaDome(cx, cz, radius, rim, { sweep, trim, edges }) {
  const shell = new Parts();
  // Turn the continuous skin down into the recessed perimeter gutter.
  // Start the spherical part just inside the bearing line. The first metre
  // of the apron rolls into the gutter below the lip of the precast rim.
  const dome = cap(radius, radius * RISE_PER_RADIUS, rim + 0.09, VENT, 56, 288, [
    [radius + 1.17, rim - 0.31], [radius + 0.86, rim - 0.3],
    [radius + 0.53, rim - 0.22], [radius + 0.24, rim - 0.08],
  ]);
  shell.add(dome.geometry, cx, 0, cz);

  // The shallow top lens sits on a narrower, ventilated drum.
  // Roll the flashing onto the shell, then recess the blades deep
  // enough for the cantilever to read against the sky from below.
  const curb = dome.top;
  sweep(trim, [[6.65, curb - 0.1], [6.39, curb - 0.012], [5.79, curb + 0.09],
    [5.54, curb + 0.16], [5.54, curb + 1.04]], 96);
  // The vent reads as a dark slot between the flashing and the
  // rolled cap. Set its blades back behind the two louvred rings.
  for (const h of [0.38, 0.65]) {
    sweep(trim, [[5.53, curb + h], [5.96, curb + h - 0.14],
      [5.96, curb + h - 0.08], [5.53, curb + h + 0.06]], 96);
  }
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24;
    trim.box(0.105, 0.89, 0.45, cx + Math.sin(a) * 5.73, curb + 0.13, cz + Math.cos(a) * 5.73, a);
  }
  sweep(trim, [[5.48, curb + 0.96], [6.36, curb + 0.81], [6.58, curb + 0.89],
    [6.58, curb + 1.03]], 96);
  sweep(edges, [[6.49, curb + 0.9], [6.68, curb + 0.94], [6.68, curb + 1.04],
    [6.46, curb + 1.07]], 96);
  // The low crown has a rolled edge, then a nearly flat lens.
  const lid = cap(5.7, 0.66, curb + 1.43, 0, 12, 96, [
    [6.65, curb + 1.03], [6.59, curb + 1.18], [6.39, curb + 1.27], [6, curb + 1.36],
  ]);
  shell.add(lid.geometry, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell'), top: lid.top };
}
