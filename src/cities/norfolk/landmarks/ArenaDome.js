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

// Aerial views show staggered fields of resurfacing, particularly
// between the vent and the upper shoulder. Keep each field in the same
// bay across several spray runs. Wrap the last bay onto the first.
function sample(row, bay) {
  const seed = Math.imul(1 + row * 127 + bay, 2654435761);
  return (Math.imul(seed ^ (seed >>> 16), 1597334677) >>> 0) / 4294967296;
}

function coatingAt(angle, distance, radius) {
  const turn = angle / (2 * Math.PI);
  const shoulder = THREE.MathUtils.smoothstep(radius, 13, 50);
  const course = distance / 2.55 + .13 * Math.sin(angle * 5 + distance * .17);
  const row = Math.floor(course);
  const lift = i => {
    // Fewer passes meet around a course near the vent.
    const count = 72 - 2 * i;
    const u = turn * count + sample(i, 0) * count;
    const sector = Math.floor(u);
    const tint = j => {
      const value = sample(i, j % count);
      return .15 * (value - .5) + (value > .87 ? .235 - .16 * shoulder : 0);
    };
    return THREE.MathUtils.lerp(tint(sector), tint(sector + 1),
      THREE.MathUtils.smoothstep(u - sector, .26, .74));
  };
  const finish = THREE.MathUtils.lerp(lift(row), lift(row + 1),
    THREE.MathUtils.smoothstep(course - row, .27, .73));
  // Interrupt the pale radial laps at changing heights, with a narrow
  // darker return on the adjacent slope. Avoid an unbroken spoke pattern.
  const bay = Math.round(turn * 24);
  const lap = (turn * 24 - bay) * radius * Math.PI / 12;
  const run = Math.sin(distance * .33 + sample(0, bay % 24) * 9);
  const overlap = (1 - THREE.MathUtils.smoothstep(Math.abs(lap), 0, 1.6)) * (.018 + .069 * run);
  const wash = Math.cos(2 * Math.PI * course) * (.024 + .012 * Math.sin(7 * angle));
  return 1.045 - .097 * shoulder + finish + overlap - wash;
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
    // Fit a second circular arc from the surveyed intrados to the
    // outer ring. Its centre lies on the crown normal at the splice,
    // giving a continuous tangent without flattening the outer slope.
    const toe = new THREE.Vector2(bed.x - .86, bed.y + .32);
    const delta = toe.clone().sub(seam);
    const axis = new THREE.Vector2(Math.sin(foot), Math.cos(foot));
    const outerRadius = -delta.lengthSq() / (2 * delta.dot(axis));
    const pivot = seam.clone().addScaledVector(axis, -outerRadius);
    const start = Math.atan2(toe.x - pivot.x, toe.y - pivot.y);
    const fillet = new THREE.Vector2(toe.x + (toe.y - bed.y) / Math.tan(start), bed.y);
    arc(new THREE.QuadraticBezierCurve(bed, fillet, toe), 8);
    for (let i = 0; i < 80; i++) {
      const a = THREE.MathUtils.lerp(start, foot, i / 80);
      slopes.push(a);
      profile.push(new THREE.Vector2(pivot.x + outerRadius * Math.sin(a), pivot.y + outerRadius * Math.cos(a)));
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
    // Buff coating fades towards the crown. Broad overlapping runs
    // follow the slope, with lighter patches between the radial laps.
    // Sample the same azimuth at both sides of the lathe seam.
    const angle = (Math.floor(i / profile.length) % sides) * 2 * Math.PI / sides;
    const finish = opening ? coatingAt(angle, d, r) : 1.08;
    const light = contact * finish;
    // The old buff base shows through the cooler grey protective coat.
    tint.setXYZ(i, light * .94, light * 1.045, light * 1.18);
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
  const bed = [lip - 1.12, rim - .42];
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
  const nose = VENT + 1.33;
  collar(trim, [[0.53, 0.86], [0.91, 0.73], [1.26, 0.73], [1.33, 0.78]]);
  const lid = cap(VENT + 0.68, 0.48, curb + 0.88, 0, 12, 120,
    new THREE.Vector2(nose, curb + 0.78), curb + 1.1);
  shell.add(lid.geometry, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell'), top: lid.top };
}
