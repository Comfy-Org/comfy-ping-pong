import * as THREE from 'three';
import { domeSkin } from '../materials.js';
import { Parts } from './parts.js';

const { smoothstep, lerp } = THREE.MathUtils;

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

// The applicator leaves overlapping passes around the shell. Stagger
// the ends of the pours so they don't outline the structural bays.
function coatingAt(angle, distance, radius) {
  const turn = angle / (2 * Math.PI);
  const course = distance / 1.86 + .23 * Math.cos(3 * angle) + .11 * Math.sin(11 * angle);
  const row = Math.floor(course);
  const pass = i => {
    const count = 12 + (i % 3) * 4;
    const bay = Math.floor(turn * count + sample(i, 42)) % count;
    return .36 * sample(i, 41) + .64 * sample(i, bay);
  };
  const sweep = lerp(pass(row), pass(row + 1), smoothstep(course - row, .48, 1));
  // Broken pale renewal patches near the vent. Keep the joints on
  // the lower flank finer than the overlapping circumferential bands.
  const station = turn * 24 + .5;
  const lap = Math.abs(station - Math.round(station)) * radius * Math.PI / 12;
  const seam = (1 - smoothstep(lap, 0, .24)) * (.036 + .029 * Math.sin(distance * .52 + angle * 5));
  const patch = smoothstep(sweep, .62, .88) * (1 - smoothstep(radius, 12, 34));
  // The pale perimeter coating carries over the spring line. Vary
  // its reach along the fall, leaving the crown a continuous buff.
  // https://commons.wikimedia.org/wiki/File:Norfolk_Scope2.JPG
  const apron = 2.1 + .31 * Math.cos(angle * 5) + .14 * Math.sin(angle * 13);
  const skirt = 1 - smoothstep(distance, apron - .94, apron + .68);
  const wash = Math.cos(7 * angle + .1 * distance) * Math.sin(13 * angle - .04 * distance);
  const finish = .23 * (sweep - .5) + .15 * patch + .046 * wash + seam;
  return .94 + finish * smoothstep(radius, 6, 12) + .16 * skirt;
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
  function arc(curve, count, spacing = 1) {
    for (let i = 0; i < count; i++) {
      const t = (i / count) ** spacing;
      const direction = curve.getTangent(t);
      slopes.push(Math.atan2(direction.y, -direction.x));
      profile.push(curve.getPoint(t));
    }
  }
  if (opening) {
    // The collector projects beyond the structural sphere. Fit the
    // exposed flank to a circular arc tangent at the crown seam. Its
    // centre lies on the seam normal and is equidistant from both ends.
    const toe = new THREE.Vector2(bed.x - 1.06, bed.y + .38);
    const normal = new THREE.Vector2(Math.sin(foot), Math.cos(foot));
    const chord = seam.clone().sub(toe);
    const flank = chord.lengthSq() / (2 * chord.dot(normal));
    const origin = seam.clone().addScaledVector(normal, -flank);
    const outer = Math.atan2(toe.x - origin.x, toe.y - origin.y);
    // Roll the final metre down onto the gutter with a common tangent.
    arc(new THREE.CubicBezierCurve(bed, new THREE.Vector2(bed.x - .39, bed.y + .018),
      new THREE.Vector2(toe.x + .36, toe.y - .36 * Math.tan(outer)), toe), 8);
    for (let i = 0; i < 76; i++) {
      const a = lerp(outer, foot, i / 76);
      slopes.push(a);
      profile.push(new THREE.Vector2(Math.sin(a), Math.cos(a)).multiplyScalar(flank).add(origin));
    }
  } else {
    // Roll the hood down onto a short vertical edge over the louvres.
    // Cluster rings around the tight turn at the nose.
    arc(new THREE.CubicBezierCurve(bed, new THREE.Vector2(bed.x, bed.y + .18),
      tangent(.72), seam), 8, 1.7);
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
      0.27 + 0.73 * smoothstep(r - opening, 0.85, 1.85),
      0.74 + 0.26 * smoothstep(d, 0, 0.64),
    ) : .64 + .4 * smoothstep(d, 0, .36);
    // Follow the coating up each concrete bay to the hood.
    // Sample the same azimuth at both sides of the lathe seam.
    const column = Math.floor(i / profile.length) % sides;
    const delta = 2 * Math.PI / sides;
    let angle = column * delta;
    if (opening) {
      // Concentrate one pair of meridians either side of each lap.
      // Ease back to equal spacing at the exact collector and hood
      // circles. This keeps their shared edges watertight.
      const step = sides / 24;
      const u = (column % step) - step / 2;
      const inset = 0.82 * (1 - smoothstep(Math.abs(u), 1, step / 2));
      angle -= Math.sign(u) * delta * inset * smoothstep(d, 0, 1.4) * smoothstep(r, 7, 25);
      position.setXYZ(i, r * Math.sin(angle), profile[row].y, r * Math.cos(angle));
    }
    const finish = opening ? coatingAt(angle, d, r) : 1.08;
    const light = contact * finish;
    // Cool the reflected light at the lip, keeping the upper roof
    // warmer than the exposed cement on the ring below it.
    const buff = opening ? smoothstep(d, .5, 3.5) : .6;
    tint.setXYZ(i, light * 1.01, light * (1.07 - .03 * buff), light * (1.125 - .045 * buff));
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
  const dome = cap(intrados, CROWN - soffit, soffit, VENT, 20, SIDES,
    new THREE.Vector2(...bed), CROWN - 1.04, COAT);
  shell.add(dome.geometry, cx, 0, cz);

  // Lift the shallow hood clear of the shell on a recessed ventilator.
  // Sweep the underside out to the rolled nose, then back across the lid.
  const curb = dome.top;
  const collar = (parts, profile) => sweep(parts, profile.map(([r, y]) => [VENT + r, curb + y]), 120);
  // The ventilator is a broad dark cylinder in elevation. Let
  // the foot follow the falling roof out to the base of the blades.
  collar(trim, [[1.04, -.09], [.99, -.012], [.68, .061], [.64, .098],
    [.53, .098], [.53, .86]]);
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
  collar(trim, [[.53, .86], [.91, .73], [1.19, .73], [1.24, .685],
    [1.31, .685], [1.33, .73], [1.33, .84]]);
  const lid = cap(VENT + .88, 1.34, curb + .88, 0, 12, 120,
    new THREE.Vector2(nose, curb + .84), curb + 1.26);
  shell.add(lid.geometry, cx, 0, cz);
  return { mesh: shell.mesh(domeSkin(), 'Scope shell', { keepIndex: true }), top: lid.top };
}
