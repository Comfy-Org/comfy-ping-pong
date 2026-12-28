import { Color } from 'three';
import { FRONTAGE } from '../materials.js';
import { face, brickFace, lights, shopWindows } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { slate, silver, recess, officeGlass, cornice, lintel, roofs, tires } = FRONTAGE;
const diffuser = new Color(lintel).multiplyScalar(2.8);

// A single sweep tangent to both street fronts. The mapped points at
// the corner lie on an 8.56 m radius centred behind the Brambleton wall.
// Use concentric arcs for the recessed glass, fascia and coping.
function corner(east, south, d) {
  const radius = 8.56, centre = south(0, -radius);
  const angle = ([x, z]) => Math.atan2(z - centre[1], x - centre[0]);
  const start = angle(east(21.04)), sweep = angle(south(0)) - start;
  return Array.from({ length: 13 }, (_, i) => {
    const a = start + i * sweep / 12;
    return [centre[0] + (radius + d) * Math.cos(a), centre[1] + (radius + d) * Math.sin(a)];
  });
}

// Both ribbons of glass follow the bow. Break the reflections at
// the same mullions above and below the projecting marquee.
function concourse({ mass, brick }, run, panes) {
  let offset = 0;
  for (let i = 1; i < run.length; i++) {
    const f = face(mass, run[i - 1], run[i]);
    const { length: w, band } = f;
    const count = Math.ceil(w / 1.52);
    band(0, w, 0, 0.46, 0.22, cornice);
    band(0, w, 3.51, 3.78, 0.2, slate);
    lights(panes, f, 0, w, 0.46, 3.51, count, slate, i + 1);
    // A continuous buff brick spandrel rounds the corner over the
    // canopy. The high lights sit in the shadow of the upper fascia.
    band(0, w, 3.78, 4.85, 0.21, lintel);
    brickFace(brick, f.point(0, 0.21), f.point(w, 0.21), 4.85, lintel, 3.78,
      { scale: 1, offset, rise: 3.78 });
    offset += w;
    band(0, w, 4.85, 4.99, 0.31, silver);
    lights(panes, f, 0, w, 4.99, 6.18, count, slate, i);
    for (let j = 0; j < count; j++) {
      const t = j * w / count;
      band(t - 0.048, t + 0.048, 0.42, 3.63, 0.24, silver);
      band(t - 0.046, t + 0.046, 4.99, 6.18, 0.18, silver);
    }
    band(0, w, 2.66, 2.76, 0.16, silver);
  }
}

// Both pairs open onto the same level apron. Terminate the jointed
// paving at a ribbed mat and a bevelled strip below the meeting stiles.
function doorLanding(mass, { rect, band, panel }, x, w) {
  const l = x - w, r = x + w;
  band(l, r, 0.002, 0.014, 1.214, silver, 0.084);
  band(l + 0.036, r - 0.036, 0.014, 0.018, 1.18, tires, 0.245);
  for (let i = 0; i < 14; i++) {
    const d = 0.29 + i * 0.066;
    band(l + 0.045, r - 0.045, 0.018, 0.022, d, slate, d - 0.029);
  }
  mass.loft(rect(l, r, 0.245, 0), rect(l, r, 0.185, 0), 0.014, 0.052, silver, { cap: true });
  band(l, r, 2.49, 2.62, 0.17, slate, 0.065);
  for (const side of [-1, 1]) {
    const a = side < 0 ? l + 0.052 : x + 0.014, b = side < 0 ? x - 0.014 : r - 0.052;
    const stile = x + side * 0.054, pull = x + side * 0.142;
    band(a, b, 0.052, 0.26, 0.145, recess, 0.055);
    panel(a + 0.023, b - 0.023, 0.08, 0.234, silver, 0.156);
    band(stile - 0.04, stile + 0.04, 0.26, 2.49, 0.158, silver, 0.064);
    band(a, b, 0.93, 1.03, 0.162, silver, 0.06);
    band(a, b, 2.402, 2.49, 0.145, silver, 0.064);
    for (const y of [0.87, 1.43]) band(pull - 0.031, pull + 0.031, y, y + 0.044, 0.242, slate, 0.06);
    band(pull - 0.022, pull + 0.022, 0.84, 1.502, 0.263, silver, 0.222);
  }
}

// A bank of doors deep inside each entrance, sheltered by a thin
// cantilever. The beam above the recess carries the high window wall.
function entrance({ mass, brick }, wall, left, right, panes) {
  const { point, band } = wall;
  const doors = face(mass, point(left, -1.42), point(right, -1.42));
  const w = doors.length / 8;
  lights(panes, doors, 0, doors.length, 0.04, 3.49, 8, slate);
  doors.band(0, doors.length, 2.62, 2.78, 0.14, silver);
  for (let i = 0; i < 8; i++) {
    const x = i * w;
    if (i === 2 || i === 6) {
      doorLanding(mass, doors, x, w);
      continue;
    }
    if (i) doors.band(x - 0.05, x + 0.05, 0, 2.62, 0.12, silver);
    if (i === 1 || i === 5) continue;
    doors.band(x, x + w, 0, 0.24, 0.132, slate);
    doors.band(x, x + w, 0.24, 0.281, 0.164, silver);
    doors.band(x + 0.009, x + w - 0.009, 0, 0.014, 1.214, roofs[0], 0.13);
  }
  for (const centre of [left + 2 * w, right - 2 * w]) {
    band(centre - 0.86, centre + 0.86, 3.291, 3.4, 0.74, slate, 0.41);
    band(centre - 0.793, centre + 0.793, 3.27, 3.291, 0.676, diffuser, 0.474);
  }
  band(left, right, 3.86, 6.18, -0.36, recess, -1.46);
  band(left, right, 3.86, 4.85, 0.18, lintel, -0.36);
  brickFace(brick, point(left, 0.18), point(right, 0.18), 4.85, lintel, 3.86);
  band(left, right, 4.85, 4.99, 0.31, silver, -0.36);
  lights(panes, face(mass, point(left, -0.35), point(right, -0.35)), 0, right - left, 4.99, 6.18, 6, slate);
  for (let i = 0; i <= 6; i++) {
    const t = left + (right - left) * i / 6;
    band(t - 0.05, t + 0.05, 4.99, 6.18, -0.13, silver, -0.38);
  }
  for (const t of [left, right - 0.24]) {
    band(t, t + 0.24, 0, 3.48, -0.6, silver, -1.45);
    // Close the depth change from the door head to the curved glass.
    band(t, t + 0.24, 4.99, 6.18, -0.07, silver, -1.43);
  }
}

// A low baggage hall with recessed banks of glass between the
// masonry end walls. The deeper setbacks stay behind the through walk.
function wing({ mass, brick }, a, b, panes) {
  const { length: w, band, point } = face(mass, a, b);
  const pitch = w / 4;
  const stone = (x, y, bottom, top) => {
    band(x, y, bottom, top, 0.95, lintel, -0.12);
    brickFace(brick, point(x, 0.95), point(y, 0.95), top, lintel, bottom, { scale: 1.12 });
  };
  for (let i = 0; i < 4; i++) {
    const l = i * pitch, r = l + pitch;
    const left = l + (i === 0 ? 1.42 : 0.52), right = r - (i === 3 ? 1.42 : 0.52);
    stone(l, left, 0.35, 5.63);
    stone(right, r, 0.35, 5.63);
    stone(left, right, 0.35, 1.53);
    stone(left, right, 4.25, 5.63);
    const glass = face(mass, point(left, 0.24), point(right, 0.24));
    lights(panes, glass, 0, right - left, 1.53, 4.25, 5, slate, i);
    glass.band(0, glass.length, 3.36, 3.48, 0.17, silver);
    band(left, right, 1.49, 1.64, 1.09, cornice);
    band(left, right, 4.18, 4.39, 1.46, slate);
    band(left, right, 4.39, 4.47, 1.49, silver);
  }
  band(0, w, 0, 0.35, 1.02, cornice);
  band(0, w, 5.63, 5.82, 1.13, recess);
  band(0, w, 5.82, 6.39, 1.3, officeGlass[0], -0.18);
  band(0, w, 6.39, 6.53, 1.4, silver, -0.32);
}

// Dark enamel service doors flank the glazed boarding gates. The wall
// face is 16 cm forward of the shell, leaving the leaves in shadow.
function gateDoors(f, panes, x, half, top, service) {
  const { band, point, panel } = f;
  const left = x - half, right = x + half;
  band(left, right, 0, top, 0.045, FRONTAGE.tires);
  band(left, right, 0, 0.055, 0.23, silver);
  band(left, right, top - 0.085, top, 0.2, slate);
  for (const t of [left, right - 0.075]) band(t, t + 0.075, 0.05, top - 0.085, 0.17, slate);
  const glass = (l, r, low, high) => {
    panel(l, r, low, high, recess, 0.087);
    panes.panel(point(l + 0.032), point(r - 0.032), low + 0.032, high - 0.032,
      FRONTAGE.glass, 0.103, FRONTAGE.windows[1]);
  };
  if (!service) {
    glass(left + 0.075, right - 0.075, 2.28, top - 0.085);
    band(left + 0.075, right - 0.075, 2.21, 2.28, 0.15, slate);
  }
  for (const side of service ? [1] : [-1, 1]) {
    const l = side < 0 || service ? left + 0.086 : x + 0.012;
    const r = side > 0 ? right - 0.086 : x - 0.012;
    panel(l, r, 0.055, 2.2, FRONTAGE.lancet, 0.068);
    glass(l + 0.105, r - 0.105, service ? 1.19 : 0.36, 2.09);
    panel(l + 0.025, r - 0.025, 0.075, 0.25, slate, 0.09, silver);
    const pull = side > 0 ? l + 0.11 : r - 0.11;
    if (!service) band(l, r, 0.91, 1.02, 0.13, slate, 0.065);
    for (const y of [0.94, 1.3]) band(pull - 0.026, pull + 0.026, y, y + 0.04, 0.18, silver, 0.06);
    band(pull - 0.022, pull + 0.022, 0.94, 1.34, 0.21, silver, 0.17);
  }
}

// The canopy has a thin blue perimeter beam with white flashing over it.
// Taper the steel webs towards the drive and return the lower flange
// along the slope. All the uprights sit against the brickwork.
function boarding({ mass, brick }, a, b, panes, decks) {
  const f = face(mass, a, b);
  const { length: w, band, rect, point } = f;
  const pitch = w / 7;
  const wall = (l, r, low = 0.28) => {
    band(l, r, low, 4.98, 0.16, lintel);
    brickFace(brick, point(l, 0.16), point(r, 0.16), 4.98, lintel, low, { offset: l, rise: low });
    if (low === 0.28) band(l, r, 0, low, 0.18, cornice);
  };
  for (let i = 0; i < 7; i++) {
    const l = i * pitch, r = (i + 1) * pitch, x = (l + r) / 2;
    // Separate service leaves in the west bays, then paired glass
    // gates and a solid return at the far end of the boarding line.
    const service = i < 2 || i === 6;
    const half = service ? 0.59 : 1.13, top = service ? 2.34 : 2.98;
    let start = l;
    for (const centre of i < 2 ? [x - 1.46, x + 1.46] : [x]) {
      wall(start, centre - half);
      wall(centre - half, centre + half, top);
      gateDoors(f, panes, centre, half, top, service);
      start = centre + half;
    }
    wall(start, r);

    const t = l + 0.15;
    band(t - 0.087, t + 0.087, 0, 4.96, 0.34, slate, 0.16);
    band(t - 0.13, t + 0.13, 0, 0.32, 0.39, recess, 0.18);
    mass.loft(rect(t - 0.045, t + 0.045, 0.34, 0.19), rect(t - 0.045, t + 0.045, 8.74, 0.19),
      4.19, 4.83, slate);
    const flange = d => rect(t - 0.12, t + 0.12, d, d - 0.63);
    mass.loft(flange(0.82), flange(8.76), 4.2, 4.81, officeGlass[0], { cap: true, soffit: true });
    band(t - 0.12, t + 0.12, 4.83, 4.98, 8.74, slate, 0.16);

    // Two rows of strip lights over the doors and the bus side of
    // the platform. Leave a dark reveal around each diffuser.
    for (const d of [1.54, 7.56]) {
      band(x - 1.34, x + 1.34, 4.84, 4.96, d + 0.18, slate, d - 0.18);
      band(x - 1.27, x + 1.27, 4.805, 4.84, d + 0.125, diffuser, d - 0.125);
    }
  }
  band(0, w, 4.96, 5.1, 8.7, lintel, 0.16);
  for (let d = 0.92; d < 8.74; d += 0.78) {
    band(0.29, w - 0.04, 4.936, 4.96, d + 0.032, silver, d);
  }
  band(-0.11, w + 0.24, 5.1, 5.38, 8.92, officeGlass[0]);
  band(-0.11, w + 0.24, 4.89, 5.1, 8.92, officeGlass[0], 8.7);
  band(-0.15, w + 0.3, 5.38, 5.52, 8.96, lintel, -0.14);
  roofSheets(decks, rect(-0.1, w + 0.23, 8.8, 0), 5.54, 0);
  band(0, 0.62, 0, 6.04, 1.19, lintel);
  brickFace(brick, point(0, 1.19), point(0.62, 1.19), 6.04, lintel, 0, { scale: 1.12 });
}

// A high band of lights over the service doors, returning the blue
// fascia along the west drive. Keep the loading wall mostly pale brick.
function westWall({ mass, brick }, a, b, panes) {
  const f = face(mass, a, b);
  const { length: w, band, point } = f;
  band(0, w, 5.59, 6.41, 0.34, slate);
  band(0, w, 6.41, 6.54, 0.4, silver, -0.32);
  const pitch = w / 6;
  // Carry the masonry round the end bays. The piers frame both
  // recessed door banks and support the high strip of glazing.
  for (let i = 0; i <= 6; i++) {
    const l = Math.max(0, i * pitch - 0.23), r = Math.min(w, i * pitch + 0.23);
    band(l, r, 0, 0.38, 0.34, cornice);
    band(l, r, 0.38, 4, 0.29, lintel);
    brickFace(brick, point(l, 0.29), point(r, 0.29), 4, lintel, 0.38, { scale: 1.12 });
    band(l, r, 4, 5.59, 0.19, slate);
  }
  for (let i = 0; i < 6; i++) {
    const x = pitch * (i + 0.5);
    band(x - 2.1, x + 2.1, 4.12, 5.59, 0.09, recess);
    const bay = face(mass, point(x - 2.1, 0.09), point(x + 2.1, 0.09));
    lights(panes, bay, 0, 4.2, 4.12, 5.59, 3, slate, i);
    band(x - 2.12, x + 2.12, 4, 4.13, 0.21, silver);
    if (i === 1 || i === 4) {
      shopWindows(f, x, 3.24, true);
      band(x - 1.86, x + 1.86, 3.12, 3.37, 1.57, slate);
      band(x - 1.94, x + 1.94, 3.37, 3.47, 1.64, silver);
      for (const k of [-1, 1]) {
        const t = x + k * 1.49;
        mass.loft(f.rect(t - 0.07, t + 0.07, 0.23, 0), f.rect(t - 0.07, t + 0.07, 1.5, 0),
          2.79, 3.12, slate, { soffit: true });
      }
    }
  }
}

export function busTerminal(shops, ring, panes, decks) {
  const { mass, brick } = shops;
  const front = face(mass, ring[8], ring[0]), side = face(mass, ring[4], ring[5]);
  const p = front.point, q = side.point;

  // The mapped through walk cuts closest to the bow. Set the glass
  // behind both straight wings to carry its full width around the turn.
  const inset = -1.28;
  const west = p(front.length - 0.38, -1.34), north = q(0, -0.36);
  const run = [q(12, inset), ...corner(q, p, inset), p(13, inset)];
  const back = face(mass, ring[1], ring[2]);
  const gate = back.point(0, -1.18), end = back.point(back.length, -1.18);
  const service = [west, gate, end, ring[3], north, q(3, -0.36)];
  const shell = [...service, q(3, -1.42), q(12, -1.42), ...run,
    p(13, -1.42), p(22, -1.42), p(22, -1.34)];
  mass.block(shell, { top: 5.64, tone: recess, roof: roofs[0], edges: false });
  roofSheets(decks, shell, 5.66, 1);
  for (let i = 1; i < service.length; i++) {
    const a = service[i - 1], b = service[i];
    const f = face(mass, a, b);
    const { band, length } = f;
    band(0, length, 5.64, 6.18, 0, lintel, -0.38);
    brickFace(brick, a, b, 6.18, lintel);
    band(0, length, 0, 0.38, 0.05, cornice);
    if (i === 1) continue;
    band(0, length, 6.02, 6.18, 0.14, slate);
    band(0, length, 6.18, 6.31, 0.17, silver, -0.34);
    if (i === 4) {
      lights(panes, f, 2.07, length - 2.07, 2.43, 4.06, 9, slate);
      band(1.97, length - 1.97, 4.06, 4.28, 0.64, silver);
    }
  }
  concourse(shops, run, panes);
  entrance(shops, side, 3, 12, panes);
  entrance(shops, front, 13, 22, panes);
  wing(shops, p(22, -1.34), west, panes);
  westWall(shops, west, gate, panes);
  boarding(shops, gate, end, panes, decks);

  // One curved marquee wraps both door banks, narrowing at the bow.
  const edge = d => [q(2.62, d + 0.86), q(12, d + 0.86), ...corner(q, p, d),
    p(13, d + 0.86), p(22.5, d + 0.86)];
  const hood = d => [q(2.62, -1.53), ...edge(d), p(22.5, -1.53),
    p(13, -1.53), ...corner(q, p, -1.53).reverse(), q(12, -1.53)];
  for (const [base, top, depth, tone] of [[3.4, 3.52, 1.38, lintel],
    [3.52, 3.79, 1.43, slate], [3.79, 3.88, 1.47, silver]]) {
    mass.block(hood(depth), { base, top, tone, soffit: true, edges: false });
  }

  // Fold the edge over the soffit. Straight trays fan into radial ones
  // around the bow, with a narrow shadow joint over each window bar.
  const outer = edge(1.38), lip = edge(1.269), lining = edge(1.238);
  const inner = [q(2.62, -1.25), ...run, p(22.5, -1.25)];
  mass.block([...outer, ...lip.reverse()], { base: 3.293, top: 3.402, tone: silver, soffit: true, edges: false });
  for (let i = 1; i < lining.length; i++) {
    const front = face(mass, lining[i - 1], lining[i]);
    const back = face(mass, inner[i - 1], inner[i]);
    const count = Math.ceil(back.length / 1.52);
    for (let j = 0; j < count; j++) {
      const ends = f => [f.point(j * f.length / count + 0.012), f.point((j + 1) * f.length / count - 0.012)];
      mass.block([...ends(front), ...ends(back).reverse()],
        { base: 3.342, top: 3.4, tone: FRONTAGE.paint[0], soffit: true, edges: false });
    }
  }

  // Break up the flat roof over the service wing. Two louvred
  // housings stand on one low curb, with a recessed channel between
  // the folded caps. Align the exposed faces with Brambleton.
  const { rect } = front;
  mass.block(rect(26.7, 47.3, -6.7, -15.3), { base: 5.64, top: 6.02, tone: cornice, roof: roofs[1] });
  for (const [l, r, height] of [[27, 39.5, 7.74], [40, 47, 7.06]]) {
    const housing = rect(l, r, -7, -15);
    mass.block(housing, { base: 6.02, top: height, tone: recess });
    for (let i = 0; i < 4; i++) {
      const side = face(mass, housing[i], housing[(i + 1) % 4]);
      const n = Math.ceil(side.length / 2);
      for (let j = 0; j <= n; j++) {
        const x = j * side.length / n;
        side.band(x - 0.065, x + 0.065, 6.02, height, 0.17, silver, -0.04);
      }
      for (let y = 6.16; y < height - 0.12; y += 0.235) {
        side.band(0, side.length, y, y + 0.098, 0.115, cornice);
      }
    }
    const vent = rect(l - 0.2, r + 0.2, -6.8, -15.2);
    mass.block(vent, { base: height, top: height + 0.16, tone: silver, roof: roofs[2], soffit: true });
    roofSheets(decks, vent, height + 0.18, 0, 1.15);
  }

  // Lift only the waiting hall above the two flat service roofs. The
  // shadow line and the broad folded-metal fascia share the same sweep.
  const hall = d => [p(23.4 + d, -19 - d), q(2 - d, d), ...corner(q, p, d), p(23.4 + d, d)];
  for (const [base, top, offset, tone] of [[5.64, 6.18, inset, recess],
    [6.18, 6.42, 0.19, recess], [6.42, 6.57, 0.64, silver],
    [6.57, 7.26, 0.52, officeGlass[0]], [7.26, 7.42, 0.66, silver]]) {
    mass.block(hall(offset), { base, top, tone, roof: roofs[1], soffit: true, edges: false });
  }
  roofSheets(decks, hall(0.48), 7.44, 0);
  // Step the high clerestory back from the street glass. Return
  // the silver lip over a narrow, dark shadow reveal on all sides.
  const monitor = hall(-3.4);
  mass.block(monitor, { base: 7.42, top: 8.78, tone: slate });
  for (let i = 1; i < monitor.length - 1; i++) {
    const f = face(mass, monitor[i], monitor[i + 1]);
    lights(panes, f, 0, f.length, 7.59, 8.65, Math.ceil(f.length / 1.57), slate, i);
  }
  mass.block(hall(-3.07), { base: 8.78, top: 8.91, tone: recess, soffit: true, edges: false });
  mass.block(hall(-2.84), { base: 8.91, top: 9.14, tone: silver, soffit: true, edges: false });
  roofSheets(decks, hall(-2.84), 9.16, 0);
}
