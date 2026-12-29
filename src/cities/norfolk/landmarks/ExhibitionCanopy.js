import * as THREE from 'three';
import { tinted, tuft } from '../props/MonticelloPlanters.js';
import { FRONTAGE, flagColors, leafTints } from '../materials.js';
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
// Estimated from the entrance elevation. Keep the collar, web and
// eaves on the same street datum as the glazed entrance below.
const bearing = 3.98, roofHeight = 5.96;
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
// The four entrance bays set out the ribbed returns, coping and
// paving above. A pair of capstones spans each precast panel.
const bays = 4, pitch = (end - start) / bays;
export const exhibition = { rim, stairs, point, along, start, end, run, landing: 3.52, bays, pitch };

// Both inverted shells bear on square fluted plinths. Build these
// with the podium batches, using the same centres as the roof drains
// and the walker's existing pier boxes.
export function exhibitionSupports({ walls, trim, stone, cap }, street) {
  const turn = Math.atan2(innerSouth[1] - innerNorth[1], innerNorth[0] - innerSouth[0]);
  for (const u of bearings) {
    const [x, z] = at(u, 0.4);
    shell(stone, trim, u, street);
    trim.box(1.58, 0.12, 1.58, x, street, z, turn);
    walls.box(1.68, 1.51, 1.68, x, street + 0.12, z, turn);
    cap.add(casting([
      [1.63, 1.74, 1.74, 0, 0], [1.79, 1.74, 1.74, 0, 0],
      [1.83, 1.66, 1.66, 0, 0],
    ], 0.045), x, street, z, turn);
    trim.box(1.49, 0.045, 1.49, x, street + 1.83, z, turn);
    // Square lower section opening into a round neck at the shell.
    // Keep the broadest section on the existing clipped plinth.
    const column = casting([
      [1.875, 1.56, 1.56, 0, 0, 0, 0.07],
      [bearing - 0.35, 1.09, 1.09, 0, 0, 0, 0.19],
      [bearing + 0.04, 1.04, 1.04, 0, 0, 0, 0.25],
    ]);
    const { position, uv } = column.attributes;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, 0.5 + position.getX(i) / 2, (position.getY(i) - 1.87) / 2.2);
    }
    stone.add(column, x, street, z, turn);
  }

  // The rear of the glazed screen faces the terrace. Fit two ribbed
  // panels behind each bay, recessed under the projecting lintel.
  const span = pitch / 2;
  const [ax, az] = point(start), [bx, bz] = point(end);
  const angle = Math.atan2(az - bz, bx - ax);
  for (let i = 0; i < bays * 2; i++) {
    const [x, z] = point(start + (i + 0.5) * span, -0.176);
    // Seat each casting on a recessed granite shoe. A dark bed
    // closes the joints behind the chamfers and the lip above.
    const head = 2.55 + street;
    trim.box(span, head + 0.05, 0.048, x, 0, z, angle);
    trim.box(span - 0.022, 0.098, 0.09, x, 0, z, angle);
    const panel = casting([
      [0.13, span - 0.07, 0.075, 0, 0], [0.162, span - 0.036, 0.104, 0, 0],
      [head - 0.032, span - 0.036, 0.104, 0, 0], [head, span - 0.07, 0.075, 0, 0],
    ], 0.021);
    const { position, uv } = panel.attributes;
    for (let k = 0; k < uv.count; k++) {
      uv.setXY(k, 0.5 + position.getX(k) / span, (position.getY(k) - 0.13) / (head - 0.13));
    }
    walls.add(panel, x, 0, z, angle);
    cap.add(casting([
      [head + 0.03, span - 0.042, 0.088, 0, 0],
      [head + 0.058, span - 0.022, 0.122, 0, 0],
      [head + 0.18, span - 0.022, 0.122, 0, 0],
    ], 0.012), x, 0, z, angle);
  }
}

// Split the long stones at the centre of each pair of fluted panels.
// The two end blocks close the trough over the clipped outer corners.
function troughRim(cast, cap, width, head) {
  const half = width / 2;
  const block = (x, d, w, depth, cut) => {
    const section = (y, inset) => [head + y, w - 2 * inset, depth - 2 * inset, x, -d];
    cast(cap, [section(0.056, 0), section(0.175, 0), section(0.195, 0.019)], cut);
  };
  for (const side of [-1, 1]) {
    block(side * (half - 0.12), 0.24, 0.24, 0.9, 0.11);
    const span = half - 0.264;
    for (const d of [-0.13, 0.61]) block(side * (span / 2 + 0.008), d, span, 0.16, 0.012);
  }
}

// Stagger the leaf clusters behind the coping and tuck the taller
// blades into the gaps along the walk.
function troughPlanting({ border, hedges }, at, turn, width, root, step) {
  const count = Math.round(width / 0.67), pitch = (width - 0.58) / count;
  for (let j = 0; j < count; j++) {
    const t = (j + 0.5 - count / 2) * pitch;
    const [x, z] = at(t, 0.31);
    const seed = x * 1.61 + z * 0.93;
    const h = 0.24 + 0.063 * step + 0.087 * Math.sin(seed);
    const crown = new THREE.IcosahedronGeometry(1, 1).rotateY(seed).scale(pitch * 0.69, h, 0.30);
    hedges.add(crown, x, root + h * 0.55, z, turn);
    const [u, v] = at(t + 0.09 * Math.sin(seed), 0.16);
    const lobe = new THREE.IcosahedronGeometry(1, 1).scale(pitch * 0.4, h * 0.71, 0.21);
    hedges.add(lobe, u, root + h * 0.31, v, turn);
    const [a, b] = at(t + (j ? -0.26 : 0), 0.08);
    const bloom = j % 3 === 1 ? flagColors[Math.cos(seed) > 0 ? 4 : 3] : null;
    tuft(border, a, root, b, 0.255 + 0.04 * Math.sin(3 * seed), seed, bloom);
  }
}

// The back stays on the parapet line. On the street face the fluted
// panels fan out over the brick margin, rising in pairs away from the
// stairs. Keep the square end bays clear of all four stair cheeks.
export function exhibitionWall(parts, point, first, length, turn, street, shadows) {
  const { walls, cap, trim, stone } = parts;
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
    const [px, pz] = point(t, 0.25);
    shadows.pad(px, street, pz, width, 0.36, turn, 0.58, 0.52);
    if (!step) {
      cast(cap, [course(head, width, lip - 0.04), course(head + 0.045, width, lip),
        course(head + 0.17, width, lip), course(head + 0.195, width - 0.05, lip - 0.025)], 0.04);
      continue;
    }
    cast(cap, [course(head, width, lip - 0.04), course(head + 0.056, width, lip)], 0.11);
    troughRim(cast, cap, width, head);
    trim.box(width - 0.45, 0.014, 0.6, px, head + 0.056, pz, turn);
    troughPlanting(parts, (s, d) => point(t + s, d), turn, width, head + 0.07, step);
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
// structure is a solid parapet with a ribbed back and a stone cap.
function lowerHall(mass, glass) {
  const f = face(mass, point(start), point(end));
  const { length: w, band } = f;
  const [x, z] = f.point(0), [u, v] = f.point(w);
  const turn = Math.atan2(v - z, x - u);
  band(0, w, 0, 2.56, 0.046, slate, -0.17);
  band(0, w, 2.56, 2.73, 0.54, bronze, -0.14);
  // The recessed bed shows only in the joints. Ease both long edges
  // and the short ends without moving the original parapet envelope.
  band(0.02, w - 0.02, 2.73, 2.995, 0.68, slate, -0.192);
  for (let i = 0; i < bays * 4; i++) {
    const l = i * pitch / 4, r = l + pitch / 4;
    if (i % 2 === 0) band(l + 0.01, l + pitch / 2 - 0.01, 2.73, 2.936, 0.72, precast, -0.22);
    const bed = f.rect(l + 0.009, r - 0.009, 0.75, -0.24);
    mass.loft(f.rect(l + 0.014, r - 0.014, 0.729, -0.218), bed, 2.936, 2.952, lintel, { soffit: true });
    mass.loft(bed, bed, 2.952, 3.006, lintel);
    mass.loft(bed, f.rect(l + 0.022, r - 0.022, 0.736, -0.226), 3.006, 3.02, lintel, { cap: true });
  }
  // Recess the two door banks into the screen. Each bay gets one
  // continuous reflected field across the transom and paired doors.
  for (let j = 0; j < bays; j++) {
    const left = j * pitch, right = left + pitch;
    const doors = j === 1 || j === 2;
    const sill = doors ? 0.065 : 0.42;
    const depth = doors ? 0.072 : 0.139;
    const side = 0.4, pane = (pitch - 2 * side) / 4;
    const [gx, gz] = f.point(left + pitch / 2, depth);
    glass.add(new THREE.PlaneGeometry(pitch - 2 * side, 2.56 - sill), gx, (sill + 2.56) / 2, gz, turn);
    band(left + 0.22, right - 0.22, 0, sill, 0.18, doors ? cornice : precast);
    if (!doors) band(left + 0.22, right - 0.22, sill - 0.07, sill, 0.216, lintel);
    const frame = (l, r, y, top, projection = 0.058) => band(l, r, y, top, depth + projection, bronze, depth - 0.019);
    frame(left + side, right - side, 2.12, 2.23);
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

// Fan the coffers out from a circular bearing to the four straight
// eaves. Cut the recesses into the sloping soffit, so adjacent ribs
// share a lower edge even across the curved part of the shell.
function shell(stone, trim, u, street) {
  const hub = at(u, 0.4);
  const rim = [];
  for (let j = 0; j < 8; j++) rim.push(at(u - 0.25 + j / 16, 0));
  for (let j = 0; j < 8; j++) rim.push(at(u + 0.25, j / 8));
  for (let j = 0; j < 8; j++) rim.push(at(u + 0.25 - j / 16, 1));
  for (let j = 0; j < 8; j++) rim.push(at(u - 0.25, 1 - j / 8));

  const positions = [], uv = [];
  const quad = (a, b, c, d) => {
    for (const p of [a, b, d, b, c, d]) {
      positions.push(...p);
      uv.push(0.5 + (p[0] - hub[0]) / 17, 0.5 + (p[2] - hub[1]) / 17);
    }
  };
  const perimeter = (radius, t, height) => rim.map(([x, z]) => {
    const r = Math.hypot(x - hub[0], z - hub[1]);
    const k = THREE.MathUtils.lerp(radius / r, 1, t);
    return [hub[0] + (x - hub[0]) * k, height, hub[1] + (z - hub[1]) * k];
  });
  const collar = perimeter(1.32, 0, bearing + 0.31);
  const throat = perimeter(0.47, 0, bearing - 0.04);
  const courses = [collar, ...[0.19, 0.41, 0.62, 0.82, 1].map(t =>
    perimeter(1.32, t, roofHeight - 0.33 - (roofHeight - bearing - 0.64) * (1 - t) ** 2))];
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length;
    quad(throat[i], collar[i], collar[j], throat[j]);
    for (let k = 1; k < courses.length; k++) {
      const lo = courses[k - 1], hi = courses[k];
      const cell = (w, d, h) => {
        const corner = (s, t) => {
          const p = mix(mix(lo[i], lo[j], s), mix(hi[i], hi[j], s), t);
          p[1] += h;
          return p;
        };
        return [corner(w, d), corner(w, 1 - d), corner(1 - w, 1 - d), corner(1 - w, d)];
      };
      const width = 0.048 / Math.hypot(hi[i][0] - hi[j][0], hi[i][2] - hi[j][2]);
      const depth = 0.045 / Math.hypot(hi[i][0] - lo[i][0], hi[i][2] - lo[i][2]);
      const edges = [cell(0, 0, 0), cell(width, depth, 0),
        cell(width * 1.47, depth * 1.47, 0.033), cell(width * 1.72, depth * 1.72, 0.24 - 0.03 * k)];
      for (let m = 1; m < edges.length; m++) {
        const a = edges[m - 1], b = edges[m];
        for (let n = 0; n < 4; n++) {
          const next = (n + 1) % 4;
          quad(a[n], a[next], b[next], b[n]);
        }
      }
      const recess = edges.at(-1);
      quad(...recess);
      if ((k === 3 || k === 4) && i % 2 === 0) {
        const [x, y, z] = mix(recess[0], recess[2], 0.5);
        trim.add(new THREE.CylinderGeometry(0.094, 0.094, 0.32, 10), x, street + y - 0.13, z);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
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
      const y = k < 2 ? top - 0.052 : top - 0.19;
      position.setXYZ(k, a, y, b);
      uv.setXY(k, ((a - x) * dx + (b - z) * dz) / (32 * length),
        ((b - z) * dx - (a - x) * dz) / (32 * length));
      const value = k < 2 ? 1.24 : 0.61;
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
  mass.block(ring, { base: top - 0.225, top: top - 0.22, tone: cornice, roof: roofs[1], edges: false });
  around(mass, ring, ({ length, band }) => {
    band(0, length, top - 0.345, top - 0.28, 0.024, bronze, -0.14);
    band(0, length, top - 0.28, top + 0.03, 0.038, precast, -0.17);
    band(-0.046, length + 0.046, top + 0.03, top + 0.076, 0.054, lintel, -0.21);
  });
  for (const u of bearings) {
    const [x, z] = at(u, 0.4);
    const roof = r => [
      at(u - 0.25 * r, 0.4 - 0.4 * r), at(u + 0.25 * r, 0.4 - 0.4 * r),
      at(u + 0.25 * r, 0.4 + 0.6 * r), at(u - 0.25 * r, 0.4 + 0.6 * r),
    ];
    canopyRoof(decks, roof(1), roof(0.052), top);

    shadows.pad(x, street, z, 1.79, 1.79, Math.atan2(a[1] - b[1], b[0] - a[0]), 0.9);
    const half = 1.16;
    piers.push({ minX: x - half, maxX: x + half, minZ: z - half, maxZ: z + half, name: 'wall' });
  }
  return piers;
}
