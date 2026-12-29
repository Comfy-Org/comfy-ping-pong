import * as THREE from 'three';
import { tinted } from '../props/MonticelloPlanters.js';
import { FRONTAGE, leafTints } from '../materials.js';
import { building, PLAZA, strips } from '../plan.js';
import { edgeFrame } from './Frontage.js';
import { casting } from './parts.js';
import { around, face } from './StreetFront.js';

const { precast, cornice, lintel, roofs, bronze, slate, silver } = FRONTAGE;

// Project the mapped canopy ends onto the straight St Paul's retaining
// wall. The two flanking stairs are described in DHR 122-5968, §7.
// Their widths and landings are estimated within the sidewalk setback.
export const canopyId = 407403274;
const canopy = building(canopyId);
const [innerSouth, innerNorth, outerNorth, outerSouth] = canopy.ring;
// The shallow folded roof springs from a broad circular capital.
// https://homepages.bluffton.edu/~sullivanm/virginia/norfolk/scope/scope.html
const bearing = 3.76, roofHeight = 5.39;
const eave = roofHeight - .23;
const bearings = [0.25, 0.75];
const mix = (p, q, t) => p.map((n, i) => n + t * (q[i] - n));
const at = (u, v) => mix(mix(innerSouth, innerNorth, u), mix(outerSouth, outerNorth, u), v);
const rim = 14;
const origin = PLAZA.ring[rim], corner = PLAZA.ring[rim + 1];
const { point, length } = edgeFrame(origin, corner);
const along = ([x, z]) => ((x - origin[0]) * (corner[0] - origin[0]) +
  (z - origin[1]) * (corner[1] - origin[1])) / length;
const start = along(innerNorth), end = along(innerSouth);
const width = 5.8, run = 4.45;
const stairs = [start - width / 2 - 0.44, end + width / 2 + 0.44].map(t => ({
  t, top: point(t), bottom: point(t, run), width,
}));
// At the Brambleton turn the mapped path runs up the north aisle.
// Grow the second aisle towards the lawn, keeping the old north cheek
// against the garden return. Both aprons use this same wall frame.
const axis = 2.2, cornerRun = 7.56;
export const cornerStair = {
  t: axis, width: 8.4, run: cornerRun, landing: 3.36, top: point(axis), bottom: point(axis, cornerRun),
};
// At the garage turn the survey line runs to the middle of the
// sidewalk. Keep the north cheek against the tree and widen towards
// the return, ending the lower flight behind the concrete through walk.
const foot = length + 0.4, garageRun = 5.2;
export const garageStair = {
  t: foot, width: 4.8, run: garageRun, top: point(foot), bottom: point(foot, garageRun),
};
export const exhibition = { rim, stairs, point, along, start, end, run, landing: 3.52 };

// Centre the form liner on each cast face. The ribbed map clamps
// at its edges, while casting() gives the two jambs signed distances.
function fluted(sections, bevel) {
  const panel = casting(sections, bevel);
  const { uv, position } = panel.attributes;
  const span = Math.max(...sections.map(row => row[1]));
  const base = sections[0][0], height = sections.at(-1)[0] - base;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, .5 + uv.getX(i) * 4 / span, (position.getY(i) - base) / height);
  }
  return panel;
}

// Both inverted shells bear on square fluted plinths. Build these
// with the podium batches, using the same centres as the roof drains
// and the walker's existing pier boxes.
export function exhibitionSupports({ walls, trim, cap }, shells, street) {
  const turn = Math.atan2(innerSouth[1] - innerNorth[1], innerNorth[0] - innerSouth[0]);
  for (const u of bearings) {
    const [x, z] = at(u, 0.4);
    shell(shells, trim, u, street);
    // Clipped granite base, full-height ribbed plinth and thin projecting
    // cap. Leave the entire load path within the original pier boxes.
    trim.box(1.74, .095, 1.74, x, street, z, turn);
    walls.add(fluted([[.095, 1.82, 1.82, 0, 0], [1.77, 1.82, 1.82, 0, 0]], .1), x, street, z, turn);
    cap.add(casting([[1.77, 1.82, 1.82, 0, 0], [1.8, 1.86, 1.86, 0, 0],
      [1.98, 1.86, 1.86, 0, 0]], .17), x, street, z, turn);
    // Keep four broad, unbroken planes from the coping to the neck.
    // The deepening corner cuts meet the circular fan above.
    const column = casting([
      [1.98, 1.72, 1.72, 0, 0, 0, .08],
      [bearing, 1.04, 1.04, 0, 0, 0, .305],
    ], 0, [1.03, .72]);
    const { uv } = column.attributes;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 3);
    shells.add(column, x, street, z, turn);
  }

  // The gallery parapet terminates the grove. Carry the same four
  // bays as the lower doors through to the terrace, turning the end
  // panels into the stair cheeks. The deep sill faces the canopy.
  const pitch = (end - start) / 4;
  const [ax, az] = point(start), [bx, bz] = point(end);
  const angle = Math.atan2(az - bz, bx - ax);
  const [mx, mz] = point((start + end) / 2, -.16);
  trim.box(end - start, 1.32, .11, mx, 0, mz, angle);
  for (let i = 0; i < 4; i++) {
    const t = start + i * pitch;
    const [x, z] = point(t + pitch / 2, -.153);
    const width = pitch - .36;
    walls.add(fluted([[.17, width, .17, 0, 0], [.84, width, .17, 0, 0],
      [1.1, width + .21, .33, 0, -.045], [1.19, width + .21, .33, 0, -.045]], .04), x, 0, z, angle);
    // Continue the plinths' rough aggregate across the two solid
    // wings, with deep vertical joints and a projecting precast sill.
    // The central pair stays open for the full-height bronze screens.
    if (i === 0 || i === 3) {
      const bay = (pitch - .8) / 3;
      for (let j = 0; j < 3; j++) {
        const [u, v] = point(t + .4 + (j + .5) * bay, .113);
        walls.add(fluted([[.125, bay - .055, .15, 0, 0],
          [1.59, bay - .055, .15, 0, 0], [1.73, bay - .025, .2, 0, -.025]], .032), u, street, v, angle);
        cap.add(casting([[1.73, bay - .015, .21, 0, -.025],
          [1.88, bay - .015, .21, 0, -.025], [1.91, bay - .04, .17, 0, -.025]], .018), u, street, v, angle);
      }
    }
    for (const side of [-1, 1]) {
      const [u, v] = point(t + pitch * (.5 + side * .25), -.055);
      cap.add(casting([[1.19, pitch / 2 - .022, .59, 0, 0],
        [1.34, pitch / 2 - .022, .59, 0, 0], [1.375, pitch / 2 - .058, .53, 0, 0]], .03), u, 0, v, angle);
    }
  }
}

// The back stays on the parapet line. On the street face the fluted
// panels fan out over the brick margin, rising in pairs away from the
// stairs. Keep the square end bays clear of all four stair cheeks.
export function exhibitionWall({ walls, cap, trim, stone, border }, point, first, length, turn, street, shadows) {
  const count = Math.round(length / 4.9), pitch = length / count;
  const [cx, cz] = point(first + length / 2);
  trim.box(length, 0.14, 0.42, cx, street, cz, turn);
  trim.box(length, 0.5 - street, 0.31, cx, street + 0.14, cz, turn);
  shadows.pad(cx, 0, cz, length, 0.34, turn, 0.86, 0.53);
  for (let i = 0; i < count; i++) {
    const t = first + (i + 0.5) * pitch;
    const step = Math.min(i, count - i - 1, 2);
    const head = 0.68 + step * 0.105;
    const [x, z] = point(t);
    // The outward normal here is local -Z. Hold the inner edge fixed
    // even at the widest part of the planting trough.
    const cast = (batch, profile, bevel) => {
      const g = casting(profile, bevel);
      if (batch === walls) {
        const { position, uv } = g.attributes;
        for (let k = 0; k < uv.count; k++) {
          uv.setXY(k, 0.5 + position.getX(k) / pitch, (position.getY(k) - street) / (head - street));
        }
      }
      batch.add(g, x, 0, z, turn);
    };
    const width = pitch - 0.026;
    cast(stone, [[street + 0.14, width, 0.41, 0, 0], [street + 0.3, width, 0.41, 0, 0],
      [street + 0.36, width, 0.36, 0, 0]], 0.032);
    cast(walls, [[street + 0.36, width - 0.13, 0.37, 0, 0],
      [head - 0.54, width - 0.13, 0.39, 0, 0], [head, width, 0.42, 0, 0]], 0.05);
    const course = (h, w, out) => [h, w, out + 0.21, 0, (0.21 - out) / 2];
    const lip = step ? 0.69 : 0.25;
    if (step) {
      // Split the overhang into two diagonal-ended castings with
      // the joint recessed to the face of the structural wall.
      for (const side of [-1, 1]) {
        const panel = (h, w, depth) => [h, w, depth, side * pitch / 4, -0.17 - depth / 2];
        cast(walls, [panel(street + 0.41, pitch / 2 - 0.36, 0.08),
          panel(head - 0.91, pitch / 2 - 0.33, 0.15),
          panel(head - 0.28, pitch / 2 - 0.045, 0.46),
          panel(head - 0.08, pitch / 2 - 0.045, 0.46)], 0.17);
      }
      const [u, v] = point(t, 0.38);
      trim.box(width - 0.18, 0.08, 0.44, u, head - 0.08, v, turn);
    }
    cast(cap, [course(head, width, lip - 0.04), course(head + 0.045, width, lip),
      course(head + 0.17, width, lip), course(head + 0.195, width - 0.05, lip - 0.025)], step ? 0.18 : 0.04);
    const [px, pz] = point(t, 0.25);
    shadows.pad(px, street, pz, width, 0.36, turn, 0.58, 0.52);
    if (!step) continue;
    trim.box(width - 0.37, 0.014, 0.53, px, head + 0.195, pz, turn);
    const n = Math.round(width / 0.73), spacing = (width - 0.46) / n;
    for (let j = 0; j < n; j++) {
      const u = t + (j + 0.5 - n / 2) * spacing;
      const [sx, sz] = point(u, 0.26);
      const h = 0.24 + 0.063 * step + 0.09 * Math.sin(3.2 * u);
      const crown = new THREE.IcosahedronGeometry(1, 1).scale(spacing * 0.81, h, 0.35);
      border.add(tinted(crown, leafTints[(i + j) % 3]), sx, head + 0.18 + h * 0.44, sz, turn);
    }
  }
}

// A second, lower line of planting follows the lawns on either
// side of the exhibition entrance. Step it down at both
// ends, clipping the returns back behind the stair approaches.
export function stairGarden(parts, first, last, turn, street, shadows, colliders) {
  const { walls, trim, cap, stone, border } = parts;
  const count = Math.round((last - first) / 5.8);
  const pitch = (last - first) / count;
  for (let i = 0; i < count; i++) {
    const t = first + (i + 0.5) * pitch;
    const tier = Math.min(i, count - i - 1, 2);
    const reach = [1.64, 2.08, 2.38][tier];
    const height = street + 0.54 + 0.29 * tier;
    const half = pitch / 2 - 0.018;
    const cut = tier ? 0.22 : 0.66;
    // The landward side disappears into the foundation. Keep the
    // splayed end of each stone and its collision outline together.
    const ring = [[-half, 0], [half, 0], [half, reach - cut], [half - cut, reach],
      [cut - half, reach], [-half, reach - cut]].map(([s, d]) => point(t + s, d));
    colliders.push(...strips(ring, { step: 0.55, name: 'planter' }));
    const [x, z] = point(t, reach / 2);
    const section = (y, inset) => [y, 2 * (half - inset), reach - inset, 0, inset / 2];
    const cast = (batch, ...profile) => batch.add(casting(profile, cut), x, 0, z, turn);
    cast(trim, section(street, 0.22), section(street + 0.13, 0.22));
    cast(walls, section(street + 0.13, 0.18), section(height - 0.21, 0.09));
    cast(stone, section(height - 0.21, 0.09), section(height - 0.15, 0.04));
    cast(cap, section(height - 0.15, 0), section(height - 0.028, 0), section(height, 0.03));
    cast(trim, section(height, 0.23), section(height + 0.013, 0.24));
    shadows.pad(x, street, z, pitch - 0.28, reach - 0.15, turn, 0.87, 0.61);
    const n = Math.ceil((pitch - 2 * cut) / 0.82);
    const span = (pitch - 2 * cut) / n;
    for (let j = 0; j < n; j++) {
      const s = t + (j + 0.5 - n / 2) * span;
      const seed = 1.71 * s;
      const [u, v] = point(s, (reach + 0.25) / 2 + 0.09 * Math.cos(seed));
      const h = 0.32 + tier * 0.074 + 0.11 * Math.sin(seed);
      const crown = new THREE.IcosahedronGeometry(1, 1).scale(span * 0.8, h, (reach - 0.46) / 2);
      border.add(tinted(crown, leafTints[(i + j) % 3]), u, height + h * 0.44, v, turn);
    }
  }
}

// The lower exhibition hall stays closed. The entrance screen occupies
// the retaining strip between the flights. From the upper walk the same
// structure is a solid parapet with a ribbed back and a continuous cap.
function lowerHall(mass, glass) {
  const f = face(mass, point(start), point(end));
  const { length: w, band } = f;
  const [x, z] = f.point(0), [u, v] = f.point(w);
  const turn = Math.atan2(v - z, x - u);
  const pitch = w / 4;
  band(0, w, 0, 2.56, 0.046, slate, -0.17);
  band(0, w, 2.56, 2.73, 0.54, bronze, -0.14);
  // Deep folded lintel above the glass, returning to the ribbed
  // terrace parapet. The exposed soffit stays above the door heads.
  mass.loft(f.rect(0, w, 0.54, -0.08), f.rect(0, w, 0.98, -0.08),
    2.73, 2.95, precast, { cap: true });
  band(0, w, 2.95, 3.025, 1.01, lintel, -0.335);
  // Recess the two door banks into the screen. Each bay gets one
  // continuous reflected field across the transom and paired doors.
  for (let j = 0; j < 4; j++) {
    const left = j * pitch, right = left + pitch;
    const doors = j === 1 || j === 2;
    const sill = doors ? 0.065 : 1.91;
    const depth = 0.072;
    const side = 0.4, pane = (pitch - 2 * side) / 4;
    const [gx, gz] = f.point(left + pitch / 2, depth);
    glass.add(new THREE.PlaneGeometry(pitch - 2 * side, 2.56 - sill), gx, (sill + 2.56) / 2, gz, turn);
    band(left + .22, right - .22, 0, doors ? sill : .125, .18, doors ? cornice : precast);
    const frame = (l, r, y, top, projection = 0.058) => band(l, r, y, top, depth + projection, bronze, depth - 0.019);
    if (doors) frame(left + side, right - side, 2.12, 2.23);
    for (let i = 0; i <= 4; i++) {
      const a = left + side + i * pane;
      const half = doors && i % 2 === 0 ? 0.062 : 0.036;
      frame(a - half, a + half, sill, 2.56, 0.074);
      if (!doors || i === 4) continue;
      frame(a + 0.03, a + pane - 0.03, sill, sill + 0.16);
      band(a + half, a + pane - 0.036, 0.91, 0.97, 0.16, silver, depth);
      const pull = a + (i % 2 ? 0.12 : pane - 0.12);
      band(pull - 0.018, pull + 0.018, 0.81, 1.32, 0.19, silver, 0.15);
    }
    // Splay each reveal into the header. The feet stay inside the
    // parapet strip, with the deeper projection above the glazing.
    for (const side of [-1, 1]) {
      const x = side < 0 ? left : right;
      const jamb = (width, depth) => {
        const l = x - side * 0.016, r = x - side * width;
        return f.rect(Math.min(l, r), Math.max(l, r), depth, -0.19);
      };
      const base = jamb(0.408, 0.226);
      mass.loft(base, base, 0, 2.12, precast);
      mass.loft(base, jamb(0.51, 0.54), 2.12, 2.56, precast);
    }
  }
}

// The ribs fan out from each pier, then straighten into an orthogonal
// grid. A full corner panel closes the gap where two outer rows meet.
function shell(stone, trim, u, street) {
  const hub = at(u, 0.4);
  const axis = Math.atan2(innerNorth[1] - innerSouth[1], innerNorth[0] - innerSouth[0]);
  const circle = (radius, i, height) => {
    const angle = axis + (i - 12) * Math.PI / 16;
    return [hub[0] + radius * Math.cos(angle), height, hub[1] + radius * Math.sin(angle)];
  };
  // The bearings sit closer to the plaza than the street. Give the
  // street row the longer cantilever, keeping the inner ring concentric.
  const corners = [[-.25, 0], [.25, 0], [.25, 1], [-.25, 1]];
  const inset = [[-.17, .12], [.17, .12], [.17, .73], [-.17, .73]];
  const vertex = ([s, t], y) => {
    const [x, z] = at(u + s, t);
    return [x, y, z];
  };
  const positions = [], uv = [], colors = [];
  const quad = (a, b, c, d, light = 1) => {
    for (const p of [a, b, d, b, c, d]) {
      positions.push(...p);
      uv.push((p[0] - hub[0]) / 5, (p[2] - hub[1]) / 8);
      colors.push(light, light, light);
    }
  };
  // Offset along each edge in metres. Narrow ends of the fan need
  // the same rib thickness as the wide ends. Stop below the roof deck.
  const coffer = (points, depth, lamp = false) => {
    const cell = (inset, lift) => points.map((p, i) => {
      const step = q => {
        const d = Math.hypot(q[0] - p[0], q[2] - p[2]);
        return p.map((v, k) => (q[k] - v) * inset / d);
      };
      const a = step(points[(i + 1) % 4]), b = step(points[(i + 3) % 4]);
      return [p[0] + a[0] + b[0], Math.min(roofHeight - .17, p[1] + a[1] + b[1] + lift),
        p[2] + a[2] + b[2]];
    });
    const lip = cell(.049, 0), reveal = cell(.074, .036), back = cell(.092, depth);
    for (const [a, b, light] of [[points, lip, 1], [lip, reveal, .9], [reveal, back, .66]]) {
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        quad(a[i], a[j], b[j], b[i], light);
      }
    }
    quad(...back, .53);
    if (lamp) {
      const [x, y, z] = mix(back[0], back[2], .5);
      trim.add(new THREE.CylinderGeometry(.094, .094, .42, 10), x, street + y - .18, z);
    }
  };

  // Project a joint on the inner rectangle straight out to the eave.
  const outer = (edge, t) => {
    const p = mix(inset[edge], inset[(edge + 1) % 4], t);
    const normal = 1 - edge % 2;
    p[normal] = corners[edge][normal];
    return vertex(p, eave);
  };
  for (let side = 0; side < 4; side++) {
    const prev = (side + 3) % 4, next = (side + 1) % 4;
    const square = t => vertex(mix(inset[side], inset[next], t), 4.81);
    const ray = i => {
      const n = side * 8 + i;
      return [circle(.512, n, bearing - .012), circle(1.35, n, bearing + .19),
        circle(2.32, n, 4.31), square(i / 8), outer(side, i / 8)];
    };
    coffer([square(0), outer(prev, 1), vertex(corners[side], eave), outer(side, 0)], .14);
    for (let j = 0; j < 8; j++) {
      const a = ray(j), b = ray(j + 1);
      quad(a[0], a[1], b[1], b[0], .82);
      for (let k = 1; k <= 3; k++) {
        coffer([a[k], a[k + 1], b[k + 1], b[k]], .46 - k * .075,
          k === 2 || (k === 3 && j > 0 && j < 7));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  stone.add(g, 0, street, 0);
}

// Four pitches meet at the drain over each capital. Lay the membrane
// in strips parallel to each eave, with a dark return at the sump.
function canopyRoof(decks, rim, sump, top) {
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const points = [rim[i], rim[j], sump[i], sump[j]];
    const sheet = new THREE.PlaneGeometry();
    const { position, uv } = sheet.attributes;
    const tint = [];
    const [x, z] = rim[i], dx = rim[j][0] - x, dz = rim[j][1] - z;
    const length = Math.hypot(dx, dz);
    points.forEach(([a, b], k) => {
      const y = k < 2 ? top - 0.052 : top - 0.138;
      position.setXYZ(k, a, y, b);
      uv.setXY(k, ((a - x) * dx + (b - z) * dz) / (32 * length),
        ((b - z) * dx - (a - x) * dz) / (32 * length));
      const value = k < 2 ? 2.42 : 1.29;
      tint.push(value, value, value);
    });
    sheet.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
    sheet.computeVertexNormals();
    decks.add(sheet);
  }
}

// Keep both piers on the plaza side of the mapped sidewalk. Their
// clipped footings fit inside the original collision boxes.
export function exhibitionCanopy(mass, { ring }, shadows, glass, street, decks) {
  const top = roofHeight;
  lowerHall(mass, glass);
  const [a, b] = ring;
  const piers = [];
  // The shallow roof falls into two sumps directly over the piers.
  // Leave the soffit open so the square coffers read from the walk.
  mass.block(ring, { base: top - 0.15, top: top - 0.14, tone: cornice, roof: roofs[1], edges: false });
  around(mass, ring, ({ length, band }) => {
    band(0, length, eave - .01, eave + .035, 0.024, cornice, -0.14);
    band(0, length, eave + .035, top + 0.03, 0.038, precast, -0.17);
    band(-0.046, length + 0.046, top + 0.03, top + 0.048, 0.054, lintel, -0.21);
  });
  // Soft shade on the forecourt between the two flanking flights.
  const shade = d => [at(.03 - d, .06 - d), at(.97 + d, .06 - d),
    at(.97 + d, .81 + d), at(.03 - d, .81 + d)];
  shadows.patch(0, street, 0, 0, [[shade(-.085), .21], [shade(0), .13], [shade(.05), 0]]);
  for (const u of bearings) {
    const [x, z] = at(u, 0.4);
    const roof = r => [
      at(u - 0.25 * r, 0.4 - 0.4 * r), at(u + 0.25 * r, 0.4 - 0.4 * r),
      at(u + 0.25 * r, 0.4 + 0.6 * r), at(u - 0.25 * r, 0.4 + 0.6 * r),
    ];
    canopyRoof(decks, roof(1), roof(0.052), top);

    shadows.pad(x, street, z, 1.86, 1.86, Math.atan2(a[1] - b[1], b[0] - a[0]), 0.9);
    const half = 1.16;
    piers.push({ minX: x - half, maxX: x + half, minZ: z - half, maxZ: z + half, name: 'wall' });
  }
  return piers;
}
