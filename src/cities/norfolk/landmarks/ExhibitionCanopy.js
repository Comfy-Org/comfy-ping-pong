import * as THREE from 'three';
import { tinted } from '../props/MonticelloPlanters.js';
import { FRONTAGE, leafTints } from '../materials.js';
import { building, PLAZA, strips } from '../plan.js';
import { edgeFrame } from './Frontage.js';
import { casting } from './parts.js';
import { around, face } from './StreetFront.js';

const { precast, cornice, lintel, bronze, slate, silver } = FRONTAGE;

// Project the mapped canopy ends onto the straight St Paul's retaining
// wall. The two flanking stairs are described in DHR 122-5968, §7.
// Their widths and landings are estimated within the sidewalk setback.
export const canopyId = 407403274;
const canopy = building(canopyId);
const [innerSouth, innerNorth, outerNorth, outerSouth] = canopy.ring;
// The shallow folded roof springs from a broad circular capital.
// https://homepages.bluffton.edu/~sullivanm/virginia/norfolk/scope/scope.html
const bearing = 3.84, roofHeight = 5.47;
const eave = roofHeight - .29, drain = roofHeight - .69;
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
    walls.add(fluted([[.095, 1.84, 1.84, 0, 0], [.24, 1.84, 1.84, 0, 0],
      [1.77, 1.74, 1.74, 0, 0]], .075), x, street, z, turn);
    cap.add(casting([[1.77, 1.82, 1.82, 0, 0], [1.8, 1.86, 1.86, 0, 0],
      [1.98, 1.86, 1.86, 0, 0]], .17), x, street, z, turn);
    trim.box(1.58, 0.039, 1.58, x, street + 1.98, z, turn);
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
        // Fold the solid wings back towards the recessed door banks.
        // Keep the toe inside the jamb and carry the rake into the sill.
        const rake = .045 * (i === 0 ? 3 - j : j + 1);
        walls.add(fluted([[.125, bay - .045, .18, 0, 0],
          [1.73, bay - .045, .18 + rake, 0, -rake / 2]], .032), u, street, v, angle);
        const nose = .27 + rake, offset = -.5 * rake;
        cap.add(casting([[1.73, bay - .015, nose, 0, offset],
          [1.88, bay - .015, nose, 0, offset], [1.91, bay - .04, nose - .06, 0, offset]], .018),
          u, street, v, angle);
      }
    }
    for (const side of [-1, 1]) {
      const [u, v] = point(t + pitch * (.5 + side * .25), -.055);
      cap.add(casting([[1.19, pitch / 2 - .022, .59, 0, 0],
        [1.34, pitch / 2 - .022, .59, 0, 0], [1.375, pitch / 2 - .058, .53, 0, 0]], .03), u, 0, v, angle);
    }
  }
}

// Follow the full-height corrugated concrete and continuous pale coping
// in the street elevation. Pair the panels over each planted bay. The
// face leans out above the beds, then folds under the terrace beam.
// The rear stays on the old wall line, including at the stair heads.
export function exhibitionWall({ walls, cap, trim, stone }, point, first, length, turn, street, shadows) {
  const bays = Math.max(1, Math.round((length - 0.8) / 5.8));
  const pitch = (length - 0.8) / bays;
  const [cx, cz] = point(first + length / 2);
  trim.box(length, 0.91 - street, 0.24, cx, street, cz, turn);
  shadows.pad(cx, 0, cz, length, 0.34, turn, 0.86, 0.53);
  // Negative local Z faces the street. Keep the bottom inside the
  // footprint of the bed and the cap clear of both stair cheeks.
  const section = (h, w, front, rear = -0.22) => [h, w, front - rear, 0, -(front + rear) / 2];
  for (let i = 0; i < bays; i++) {
    const left = first + i * pitch + (i ? 0.4 : 0);
    const right = first + (i + 1) * pitch + (i === bays - 1 ? 0.8 : 0.4);
    const span = right - left, mid = (left + right) / 2;
    const [x, z] = point(mid);
    const width = span - 0.028;
    stone.add(casting([section(street, width, 0.18), section(street + 0.28, width, 0.18),
      section(street + 0.34, width, 0.14)], 0.025), x, 0, z, turn);
    // Cut a deep vertical joint above each break in the troughs.
    // Two narrower pours meet at a shallow seam halfway along.
    for (const side of [-1, 1]) {
      const [u, v] = point(mid + side * (span / 4 - 0.022));
      const w = span / 2 - 0.066;
      walls.add(fluted([
        section(street + 0.32, w, 0.17), section(-0.88, w, 0.17),
        section(0.47, w, 0.36), section(0.74, w, 0.36),
        section(0.82, w - 0.035, 0.31),
      ], 0.025), u, 0, v, turn);
      const cover = span / 2 - 0.018;
      const [a, b] = point(mid + side * span / 4);
      cap.add(casting([section(0.91, cover, 0.43, -0.25),
        section(0.96, cover, 0.51, -0.26), section(1.11, cover, 0.51, -0.26),
        section(1.134, cover - 0.034, 0.48, -0.24)], 0.022), a, 0, b, turn);
    }
    stone.add(casting([section(0.82, width, 0.24, -0.16),
      section(0.865, width, 0.24, -0.16), section(0.91, width, 0.43, -0.24)], 0.021), x, 0, z, turn);
    if (i) {
      const [u, v] = point(left);
      stone.add(casting([section(-1.22, 0.19, 0.21, -0.12), section(-0.85, 0.19, 0.21, -0.12),
        section(0.38, 0.15, 0.412, -0.12), section(0.81, 0.86, 0.412, -0.12),
        section(0.91, 0.86, 0.38, -0.12)], 0.029), u, 0, v, turn);
    }
  }
}

// Fold a sawn coping around the exposed edges of the bed. The back
// dies into the retaining wall. Each joint runs through the overhang,
// the bevel and the inside return to the recessed soil.
function gardenRim(cap, t, half, reach, cut, height) {
  const outline = inset => {
    const a = half - inset, front = reach - inset;
    const k = cut - inset * (2 - Math.SQRT2);
    return [[-a, 0.19], [-a, front - k], [k - a, front],
      [a - k, front], [a, front - k], [a, 0.19]];
  };
  const profile = [[0.052, -0.156], [0, -0.118], [0, -0.022],
    [0.022, 0], [0.217, 0], [0.238, -0.021], [0.238, -0.158]];
  const runs = profile.map(([inset, y]) => outline(inset).map(([s, d]) => {
    const [x, z] = point(t + s, d);
    return [x, height + y, z];
  }));
  const positions = [], uv = [];
  const triangle = (a, b, c) => {
    for (const p of [a, b, c]) {
      positions.push(...p);
      uv.push(p[0] / 4, p[2] / 4);
    }
  };
  for (let i = 0; i < runs[0].length - 1; i++) {
    const n = i === 2 ? 4 : 1;
    for (let j = 0; j < n; j++) {
      const edge = offset => runs.map(run => mix(run[i], run[i + 1], (j + offset) / n));
      const start = edge(0.006), end = edge(0.994);
      for (let row = 1; row < runs.length; row++) {
        triangle(start[row - 1], end[row], end[row - 1]);
        triangle(start[row - 1], start[row], end[row]);
        if (row > 1) {
          triangle(start[0], start[row], start[row - 1]);
          triangle(end[0], end[row - 1], end[row]);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  cap.add(g);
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
    const height = street + 0.49 + 0.125 * tier;
    const half = pitch / 2 - 0.018;
    const cut = tier ? 0.22 : 0.66;
    // The landward side disappears into the foundation. Keep the
    // splayed end of each stone and its collision outline together.
    const ring = [[-half, 0], [half, 0], [half, reach - cut], [half - cut, reach],
      [cut - half, reach], [-half, reach - cut]].map(([s, d]) => point(t + s, d));
    colliders.push(...strips(ring, { step: 0.55, name: 'planter' }));
    const [x, z] = point(t, reach / 2);
    // Recess the foot, then rake the long face up to the shadow
    // beneath the coping. Offset the mitres along their bisectors.
    const section = (y, inset) => [y, 2 * (half - inset), reach - inset, 0, inset / 2,
      0, cut - inset * (2 - Math.SQRT2)];
    trim.add(casting([section(street, 0.21), section(street + 0.1, 0.21)]), x, 0, z, turn);
    walls.add(fluted([section(street + 0.1, 0.18), section(height - 0.22, 0.083),
      section(height - 0.18, 0.083)]), x, 0, z, turn);
    stone.add(casting([section(height - 0.18, 0.106), section(height - 0.154, 0.106)]), x, 0, z, turn);
    trim.add(casting([section(height - 0.154, 0.062), section(height - 0.112, 0.062)]), x, 0, z, turn);
    gardenRim(cap, t, half, reach, cut, height);
    shadows.pad(x, street, z, pitch - 0.28, reach - 0.15, turn, 0.87, 0.61);

    // Two overlapping rows grow out of the trough. Drop the outer
    // row below the back one so the wall stays visible from the walk.
    const n = Math.ceil((pitch - 2 * cut) / 0.91), span = (pitch - 2 * cut) / n;
    for (let j = 0; j < n; j++) {
      const s = t + (j + 0.5 - n / 2) * span;
      const seed = 1.71 * s;
      for (const row of [0, 1]) {
        const d = 0.28 + (reach - 0.56) * (row ? 0.68 : 0.32);
        const [u, v] = point(s + 0.11 * Math.cos(seed + row), d);
        const h = (row ? 0.23 : 0.34) + 0.065 * Math.sin(seed + 2 * row);
        const bush = new THREE.IcosahedronGeometry(1, 1).rotateY(seed).scale(span * 0.78, h, (reach - 0.48) * 0.36);
        const { position } = bush.attributes;
        const colors = tinted(bush, leafTints[(i + j + 2 * row) % 4]).attributes.color;
        for (let k = 0; k < position.count; k++) {
          const light = 0.79 + 0.43 * position.getY(k) / h + 0.08 * Math.sin(17 * position.getX(k) + seed);
          colors.setXYZ(k, colors.getX(k) * light, colors.getY(k) * light, colors.getZ(k) * light);
        }
        border.add(bush, u, height + h * 0.22, v, turn);
      }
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
  // A dark continuous recess separates the gallery from the entrance.
  // Carry the two shallow wings into the deeper central head over the
  // doors, keeping the whole projection above the pedestrian route.
  band(0, w, 2.52, 2.71, 0.46, bronze, -0.14);
  const nose = [0.52, 0.77, 1.09, 0.77, 0.52];
  const ledge = (j, inset) => [f.point(j * pitch, nose[j] - inset),
    f.point((j + 1) * pitch, nose[j + 1] - inset),
    f.point((j + 1) * pitch, -0.335), f.point(j * pitch, -0.335)];
  for (let j = 0; j < 4; j++) {
    mass.loft(ledge(j, 0.19), ledge(j, 0.04), 2.71, 2.93, precast, { soffit: true });
    mass.loft(ledge(j, 0), ledge(j, 0), 2.93, 3.025, lintel, { soffit: true, cap: true });
  }
  // The wing clerestories meet the projecting stone sills. Split the
  // centre into pairs with a common transom set ahead of the leaves.
  for (let j = 0; j < 4; j++) {
    const left = j * pitch, right = left + pitch;
    const doors = j === 1 || j === 2;
    const sill = doors ? 0.065 : 1.91;
    const depth = doors ? 0.072 : 0.195;
    const side = 0.4, pane = (pitch - 2 * side) / 4;
    const paneField = (lo, hi, out) => {
      const [gx, gz] = f.point(left + pitch / 2, out);
      glass.add(new THREE.PlaneGeometry(pitch - 2 * side, hi - lo), gx, (lo + hi) / 2, gz, turn);
    };
    band(left + .22, right - .22, 0, doors ? sill : .125, .18, doors ? cornice : precast);
    const frame = (l, r, y, top, projection = 0.058) => band(l, r, y, top, depth + projection, bronze, depth - 0.019);
    const head = doors ? 2.15 : 2.52;
    paneField(sill, head, depth);
    if (doors) {
      paneField(head, 2.52, 0.27);
      frame(left + side, right - side, 2.1, 2.22, 0.29);
      for (let i = 0; i <= 4; i++) {
        const x = left + side + i * pane;
        frame(x - .042, x + .042, 2.22, 2.52, .27);
      }
    }
    for (let i = 0; i <= 4; i++) {
      const a = left + side + i * pane;
      const half = doors && i % 2 === 0 ? 0.062 : 0.036;
      frame(a - half, a + half, sill, head, i === 2 ? 0.14 : 0.074);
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
      const shoulder = jamb(0.47, 0.43);
      mass.loft(base, shoulder, 2.12, 2.28, precast);
      mass.loft(shoulder, jamb(0.66, 0.64), 2.28, 2.7, precast, { cap: true });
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
  const quad = (a, b, c, d, light = 1, board = null) => {
    for (const p of [a, b, d, b, c, d]) {
      positions.push(...p);
      if (board !== null) uv.push((board + (p === c || p === d ? 1 : 0)) / 12, p[1] / 6);
      else uv.push((p[0] - hub[0]) / 5, (p[2] - hub[1]) / 8);
      colors.push(light, light, light);
    }
  };

  // A skewed four-sided foot rolls into the circular throat. Keep the
  // same form-board divisions through the flare and the first radial rib.
  const shaft = (i, height, half, square) => {
    const a = (i - 12) * Math.PI / 16;
    const x = Math.cos(a), z = Math.sin(a);
    const edge = Math.max(Math.abs(x - .14 * z), Math.abs(z));
    return circle(half * (1 + square * (1 / edge - 1)), i, height);
  };
  const rim = i => circle(1.53, i, bearing + .327);
  const fan = i => [
    shaft(i, 2.012, .794, 1), shaft(i, 2.18, .769, 1),
    shaft(i, bearing - .28, .532, .38), circle(.49, i, bearing),
    circle(.53, i, bearing + .046), circle(.85, i, bearing + .172),
    circle(1.21, i, bearing + .256), circle(1.51, i, bearing + .295), rim(i),
  ];
  const tones = [.92, 1.08, .94, .53, .95, 1, 1.06, .67];
  for (let i = 0; i < 32; i++) {
    const a = fan(i), b = fan(i + 1);
    for (let j = 0; j < tones.length; j++) {
      quad(a[j], a[j + 1], b[j + 1], b[j], tones[j], i);
    }
  }
  // Offset along each edge in metres. Narrow ends of the fan need
  // the same rib thickness as the wide ends. Stop below the roof deck.
  const coffer = (points, depth, lamp = false) => {
    const cell = (inset, lift) => points.map((p, i) => {
      const step = q => {
        const d = Math.hypot(q[0] - p[0], q[2] - p[2]);
        return p.map((v, k) => (q[k] - v) * inset / d);
      };
      const a = step(points[(i + 1) % 4]), b = step(points[(i + 3) % 4]);
      return [p[0] + a[0] + b[0], Math.min(roofHeight - .13, p[1] + a[1] + b[1] + lift),
        p[2] + a[2] + b[2]];
    });
    const lip = cell(.055, 0), reveal = cell(.077, .034), back = cell(.098, depth);
    for (const [a, b, light] of [[points, lip, 1.09], [lip, reveal, .83], [reveal, back, .59]]) {
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        quad(a[i], a[j], b[j], b[i], light);
      }
    }
    quad(...back, .38);
    if (lamp) {
      // Seat the pendant on the same diagonal as the coffer triangles.
      const [x, y, z] = mix(back[1], back[3], .5);
      trim.add(new THREE.CylinderGeometry(.093, .093, .32, 10), x, street + y - .126, z);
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
    // Carry two concentric ribs right around the springing. The
    // third follows the curve partway out to the rectangular eave,
    // keeping the short side clear of the rear drip. The four sectors
    // use the same corner ray, so the soffit closes across each hip.
    const square = t => {
      const [x, , z] = vertex(mix(inset[side], inset[next], t), 0);
      const r = Math.hypot(x - hub[0], z - hub[1]);
      return [x, eave - .46 + .115 * (r - 3), z];
    };
    const ray = i => {
      const n = side * 8 + i;
      const corner = square(i / 8);
      return [rim(n), circle(2.08, n, 4.32), mix(circle(2.64, n, 4.51), corner, .2),
        corner, outer(side, i / 8)];
    };
    coffer([square(0), outer(prev, 1), vertex(corners[side], eave), outer(side, 0)], .14);
    for (let j = 0; j < 8; j++) {
      const a = ray(j), b = ray(j + 1);
      for (let k = 0; k < 4; k++) {
        coffer([a[k], a[k + 1], b[k + 1], b[k]], .35 - k * .038,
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

// Drain each shell independently. The folded hips use the same fall
// on either side of a mitre, even on the longer street cantilever.
function canopyRoof(decks, rim, sump) {
  const courses = 8;
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const sheet = new THREE.PlaneGeometry(1, 1, 1, courses);
    const { position, uv } = sheet.attributes;
    const tint = [];
    const [x, z] = rim[i], dx = rim[j][0] - x, dz = rim[j][1] - z;
    const length = Math.hypot(dx, dz);
    for (let row = 0; row <= courses; row++) {
      const t = row / courses;
      const y = roofHeight - .052 - (roofHeight - .052 - drain) * t ** 1.65;
      const value = 2.42 - 1.13 * t * t;
      for (const end of [i, j]) {
        const [a, b] = mix(rim[end], sump[end], t);
        const k = 2 * row + (end === i ? 0 : 1);
        position.setXYZ(k, a, y, b);
        uv.setXY(k, ((a - x) * dx + (b - z) * dz) / (32 * length),
          ((b - z) * dx - (a - x) * dz) / (32 * length));
        tint.push(value, value, value);
      }
    }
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
  around(mass, ring, ({ length, band, rect }) => {
    // Return the thin lip around the four mitres. Tuck a dark drip
    // inside the lower edge and rake the fascia back to the roof.
    const edge = d => rect(-d, length + d, d, -.14);
    band(0, length, eave - .056, eave, .014, cornice, -.13);
    mass.loft(edge(.083), edge(.024), eave - .042, top - .054, precast, { soffit: true });
    band(-.044, length + .044, top - .054, top + .012, .044, lintel, -.16);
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
    const sump = roof(0.071);
    canopyRoof(decks, roof(1), sump);
    mass.block(sump, { base: drain - .084, top: drain, tone: slate, roof: slate, edges: false });

    shadows.pad(x, street, z, 1.86, 1.86, Math.atan2(a[1] - b[1], b[0] - a[0]), 0.9);
    const half = 1.16;
    piers.push({ minX: x - half, maxX: x + half, minZ: z - half, maxZ: z + half, name: 'wall' });
  }
  return piers;
}
