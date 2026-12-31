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

// The roof in the WHRO aerial is pale buff, with long overlapping
// fields of coating. The radial laps die away short of the ventilator.
// https://www.whro.org/2024-03-28/three-things-to-know-from-norfolk-s-proposed-city-budget
function sample(row, bay) {
  const seed = Math.imul(1 + row * 127 + bay, 2654435761);
  return (Math.imul(seed ^ (seed >>> 16), 1597334677) >>> 0) / 4294967296;
}

function coatingAt(angle, distance, radius) {
  const { smoothstep, lerp } = THREE.MathUtils;
  // Start the coating at a fork, half a bay from the entrance axis.
  const station = angle * 12 / Math.PI + 0.5;
  const sector = Math.floor(station), fraction = station - sector;
  const id = sector % 24;
  const course = distance / 3.7 + 0.16 * Math.cos(3 * angle) + 0.26 * sample(0, id);
  const row = Math.floor(course);
  const field = lerp(sample(row, id), sample(row + 1, id), smoothstep(course - row, 0.72, 1));
  const lap = Math.min(fraction, 1 - fraction) * radius * Math.PI / 12;
  const shoulder = smoothstep(radius, 9, 37);
  const pass = (1 - smoothstep(lap, 0, 1.21)) * shoulder;
  const overlap = pass * (0.034 + 0.029 * Math.sin(0.49 * distance + angle * 5));
  const skirt = 1 - smoothstep(distance, 1.26, 1.94);
  return 1.06 - 0.03 * shoulder + 0.087 * (field - 0.5) + overlap + 0.096 * skirt;
}

// Keep the crown spherical on both roofs. Below the join, follow the
// run out to the gutter on the main roof or the rolled edge on the hood.
function cap(radius, rise, base, opening, rows, sides, bed, join, coating = 0) {
  const sphere = (radius * radius + rise * rise) / (2 * rise);
  const centre = base + rise - sphere, rho = sphere + coating;
  const foot = Math.acos((join - centre) / rho), head = Math.asin(opening / rho);
  const x = rho * Math.sin(foot);
  const profile = [], slopes = [];
  const seam = new THREE.Vector2(x, join);
  const tangent = run => new THREE.Vector2(x + run, join - run * Math.tan(foot));
  function arc(curve, count) {
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const direction = curve.getTangent(t);
      slopes.push(Math.atan2(direction.y, -direction.x));
      profile.push(curve.getPoint(t));
    }
  }
  if (opening) {
    // Two tangent circular sections. Keep the measured inner sphere
    // down to the join, then solve the outer radius from the tangent
    // and the start of the shallow flared skirt over the ring beam.
    const toe = new THREE.Vector2(bed.x - 1.42, bed.y + 0.43);
    const dx = toe.x - x, dy = join - toe.y;
    const outer = (dx * dx + dy * dy) / (2 * (dy * Math.cos(foot) - dx * Math.sin(foot)));
    const ox = x - outer * Math.sin(foot), oy = join - outer * Math.cos(foot);
    const start = Math.atan2(toe.x - ox, toe.y - oy);
    arc(new THREE.CubicBezierCurve(bed, new THREE.Vector2(bed.x - 0.61, bed.y + 0.056),
      new THREE.Vector2(toe.x + 0.36, toe.y - 0.36 * Math.tan(start)), toe), 8);
    for (let i = 0; i < 64; i++) {
      const a = THREE.MathUtils.lerp(start, foot, i / 64);
      profile.push(new THREE.Vector2(ox + outer * Math.sin(a), oy + outer * Math.cos(a)));
      slopes.push(a);
    }
  } else {
    // Turn the coating down over the exposed edge of the vent hood.
    arc(new THREE.CubicBezierCurve(bed, new THREE.Vector2(bed.x, bed.y + 0.14),
      tangent(0.82), seam), 8);
  }
  for (let i = 0; i <= rows; i++) {
    const a = foot + (head - foot) * (i / rows);
    slopes.push(a);
    profile.push(new THREE.Vector2(rho * Math.sin(a), centre + rho * Math.cos(a)));
  }
  const g = new THREE.LatheGeometry(profile, sides);
  if (!opening) {
    // At the pole the last quad of every meridian collapses to
    // one triangle. Omit the other half from the indexed shell.
    const stride = 6 * (profile.length - 1);
    g.setIndex(new THREE.BufferAttribute(g.index.array.filter((_, i) => i % stride < stride - 3), 1));
  }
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
      0.27 + 0.73 * THREE.MathUtils.smoothstep(r - opening, 0.85, 1.85),
      0.74 + 0.26 * THREE.MathUtils.smoothstep(d, 0, 0.64),
    ) : 1.02;
    // Follow the coating up each concrete bay to the hood.
    // Sample the same azimuth at both sides of the lathe seam.
    const angle = (Math.floor(i / profile.length) % sides) * 2 * Math.PI / sides;
    const finish = opening ? coatingAt(angle, d, r) : 1.08;
    const light = contact * finish;
    tint.setXYZ(i, light * 1.12, light * 1.035, light * 0.97);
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
  const bed = [lip - 1.02, rim - .42];
  const fold = [lip - .32, rim - .075];
  sweep(edges, [[lip - .16, rim - .14], [lip + .035, rim - .10],
    [lip + .035, rim + .012], [lip, rim + .052],
    [lip - .25, rim + .052], [lip - .30, rim + .016], fold], SIDES);
  // Turn both banks down into a narrow trough. Return the roof coating
  // over a sloping apron so only the bottom of the collector reads dark.
  const toe = [lip - .6, rim - .47], heel = [lip - .85, rim - .47];
  sweep(edges, [fold, [lip - .45, rim - .30], toe], SIDES);
  sweep(trim, [toe, [lip - .64, rim - .51], [lip - .81, rim - .51], heel], SIDES);
  sweep(edges, [heel, bed], SIDES);

  // Use the same meridians from the collector to the ventilator.
  const dome = cap(intrados, CROWN - soffit, soffit, VENT, 32, SIDES,
    new THREE.Vector2(...bed), CROWN - 1.53, COAT);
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
  const nose = VENT + 1.33;
  collar(trim, [[0.53, 0.86], [0.91, 0.73], [1.26, 0.73], [1.33, 0.78]]);
  const lid = cap(VENT + 0.88, 0.79, curb + 0.83, 0, 12, 120,
    new THREE.Vector2(nose, curb + 0.78), curb + 1.12);
  shell.add(lid.geometry, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell', { keepIndex: true }), top: lid.top };
}
