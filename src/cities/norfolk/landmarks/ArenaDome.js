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

// Blend the ends of overlapping spray runs across adjacent lifts.
// Work in turns so the two sides of the closing meridian agree.
// The shorter arcs near the crown need fewer samples around the ring.
function coatingAt(angle, distance, radius) {
  const shoulder = THREE.MathUtils.smoothstep(radius, 12, 50);
  const turn = angle / (2 * Math.PI);
  const course = distance / 2.36 + 0.28 * Math.sin(6 * angle + distance * 0.14)
    + 0.18 * Math.cos(11 * angle - distance * 0.26);
  const row = Math.floor(course);
  const lift = i => {
    const count = 62 - 2 * i;
    const u = count * turn + 0.37 * i;
    const sector = Math.floor(u);
    const shade = j => {
      const seed = Math.imul(1 + i * 67 + j % count, 2654435761);
      return (Math.imul(seed ^ (seed >>> 16), 1597334677) >>> 0) / 4294967296;
    };
    return THREE.MathUtils.lerp(shade(sector), shade(sector + 1),
      THREE.MathUtils.smoothstep(u - sector, 0.08, 0.92));
  };
  const finish = THREE.MathUtils.lerp(lift(row), lift(row + 1),
    THREE.MathUtils.smoothstep(course - row, 0, 1));
  const lap = Math.cos(24 * angle + 0.025 * Math.sin(distance * 0.65));
  const wash = Math.cos(2 * Math.PI * course) * (0.014 + 0.018 * finish);
  return 1.07 - 0.08 * shoulder + (0.17 - 0.09 * shoulder) * (finish - 0.5)
    - wash - 0.038 * Math.max(0, lap) ** 8;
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
    // The clear span ends inside the glass. Set the outer tangent from
    // the full roof diameter, then blend back to the measured crown.
    // This leaves a full shoulder over the gallery and a steeper fall
    // into the collector, without a straight skirt at the eaves.
    const roll = 0.42, reach = bed.x - roll;
    const fall = base + rise + coating - bed.y;
    const grade = 2 * reach * fall / (reach * reach - fall * fall);
    const toe = new THREE.Vector2(reach - roll, bed.y + grade * roll);
    const run = (toe.x - x) / 3;
    arc(new THREE.QuadraticBezierCurve(bed, new THREE.Vector2(reach, bed.y), toe), 8);
    arc(new THREE.CubicBezierCurve(toe, new THREE.Vector2(toe.x - run, toe.y + grade * run),
      tangent(run), seam), 80);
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
      0.53 + 0.47 * THREE.MathUtils.smoothstep(d, 0, 0.85),
    ) : 1.02;
    // Buff coating fades towards the crown. Broad overlapping runs
    // follow the slope, with lighter patches between the radial laps.
    // Sample the same azimuth at both sides of the lathe seam.
    const angle = (Math.floor(i / profile.length) % sides) * 2 * Math.PI / sides;
    const finish = opening ? coatingAt(angle, d, r) : 1.08;
    const light = contact * finish;
    tint.setXYZ(i, light * 1.055, light * 1.034, light * 1.014);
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
  const bed = [lip - 1.42, rim - 0.76];
  const fold = [lip - 0.36, rim - 0.1];
  sweep(edges, [[lip - 0.16, rim - 0.14], [lip, rim - 0.1],
    [lip, rim + 0.025], [lip - 0.06, rim + 0.08],
    [lip - 0.28, rim + 0.08], [lip - 0.34, rim + 0.02], fold], SIDES);
  const toe = [lip - 0.79, rim - 0.69];
  sweep(edges, [fold, toe], SIDES);
  sweep(trim, [toe, [lip - 0.91, rim - 0.82], [lip - 1.29, rim - 0.82], bed], SIDES);

  // Keep the measured spherical crown above the shoulder. Redistribute
  // the profile rows towards the broader outer slope.
  const dome = cap(intrados, CROWN - soffit, soffit, VENT, 16, SIDES,
    new THREE.Vector2(...bed), CROWN - 0.78, COAT);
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
  collar(trim, [[0.53, 0.86], [0.91, 0.73], [1.12, 0.73], [1.17, 0.78]]);
  const lid = cap(VENT + 0.43, 0.66, curb + 0.9, 0, 12, 120,
    new THREE.Vector2(nose, curb + 0.78), curb + 1.1);
  shell.add(lid.geometry, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell'), top: lid.top };
}
