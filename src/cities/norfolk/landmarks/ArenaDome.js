import * as THREE from 'three';
import { domeSkin } from '../materials.js';
import { Parts } from './parts.js';

// Use the section rise in Segal & Adriaenssens (2013), Table 2.
// The mapped outer eave spans more than the 99.5 m clear opening.
const RISE = 29.7 - 12.6;
const VENT = 5.86;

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
  const { uv, normal, position } = g.attributes;
  for (let i = 0; i < uv.count; i++) {
    const row = i % profile.length;
    const t = Math.max(0, row - skirt.length) / rows;
    if (opening) uv.setY(i, t);
    else {
      // Only a small patch of the coating fits on the raised vent lid.
      uv.setXY(i, 0.5 + position.getX(i) / 116, 0.19 + position.getZ(i) / 58);
    }
    if (row < skirt.length) continue;
    normal.setXYZ(i, position.getX(i) / rho, (profile[row].y - centre) / rho, position.getZ(i) / rho);
  }
  return { geometry: g, top: profile.at(-1).y };
}

export function arenaDome(cx, cz, radius, rim, { sweep, trim, shade, edges }) {
  const shell = new Parts();
  // Turn the continuous skin down into the recessed perimeter gutter.
  // Start the spherical part over the bearing line. The first metre
  // of the apron rolls into the gutter below the lip of the precast rim.
  const dome = cap(radius - 1.03, RISE, rim + 0.59, VENT, 64, 288, [
    [radius + 0.46, rim - 0.04], [radius + 0.21, rim], [radius, rim + 0.035],
    [radius - 0.37, rim + 0.18], [radius - 0.71, rim + 0.38],
  ]);
  shell.add(dome.geometry, cx, 0, cz);

  // The crown is a smaller lens floating above a recessed vent. Seat
  // the flashing on the slope and carry the eave past the louvres.
  const curb = dome.top;
  sweep(trim, [[6.72, curb - 0.09], [6.68, curb], [6.03, curb + 0.12],
    [5.74, curb + 0.12], [5.74, curb + 0.81]], 96);
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24;
    trim.box(0.105, 0.68, 0.52, cx + Math.sin(a) * 5.98, curb + 0.12, cz + Math.cos(a) * 5.98, a);
  }
  sweep(shade, [[5.72, curb + 0.79], [6.77, curb + 0.63], [6.77, curb + 0.8]], 96);
  sweep(edges, [[6.73, curb + 0.63], [6.86, curb + 0.71], [6.86, curb + 0.81], [6.72, curb + 0.82]], 96);
  const lid = cap(6.82, 1.03, curb + 0.8, 0, 12, 96);
  shell.add(lid.geometry, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell'), top: lid.top };
}
