import { FRONTAGE as t } from '../materials.js';
import { brickFace, face, lights, sash } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { bar, doors, fanlight } from './NorthTrim.js';
import { courtBays } from './Tazewell.js';
import { rainPipe } from './SouthRows.js';

// West Tazewell, from the Virginia DHR district inventory and the
// office photographs. Both fronts have three bays. The stone one
// has a central arch, the taller one has doors in the outside bays.
// The glass sits on the inset wall. Piers and sills come forward to the street.
const inset = 0.29;
function vestibule(mass, glass, wall, x, half, depth, stone) {
  const { point, band } = wall;
  const l = x - half, r = x + half;
  const back = face(mass, point(l, -depth), point(r, -depth));
  const frame = stone ? t.bronze : t.slate;
  const head = stone ? 2.62 : 3.18;
  lights(glass, back, 0, 2 * half, 0.08, 2.42, stone ? 2 : 1, frame);
  lights(glass, back, 0, 2 * half, 2.42, head, stone ? 2 : 1, frame, 2);
  if (stone) doors(back, half, half - 0.08, frame);
  else {
    for (const a of [0.06, 2 * half - 0.06]) back.band(a - 0.04, a + 0.04, 0, head, 0.117, frame);
    back.band(0, 2 * half, 2.39, 2.47, 0.12, frame);
    back.band(0.18, 0.22, 0.9, 1.52, 0.18, t.silver, 0.062);
    back.panel(0, 2 * half, 0.08, 0.31, frame, 0.111);
  }
  for (const u of [l, r]) {
    band(u - 0.036, u + 0.036, 0, head, 0, stone ? t.cornice : frame, -depth);
  }
  // A shallow stone sill joins the recessed tile to the brick paving.
  // The stone facade sits closer to the inside course of the walk.
  const reach = stone ? 0.19 : 0.31;
  mass.loft(wall.rect(l, r, reach, -0.012), wall.rect(l, r, reach - 0.064, -0.012),
    0.004, 0.035, t.lintel, { cap: true });
  band(l, r, 0, 0.035, -0.012, frame, -depth);
  band(l + 0.11, r - 0.11, 0.035, 0.043, -0.084, t.precast, 0.16 - depth);
  for (let j = -2; j <= 2; j++) {
    const u = x + j * 0.19;
    const tile = [point(u - 0.057, -0.24), point(u, -0.183), point(u + 0.057, -0.24), point(u, -0.297)];
    mass.block(tile, { base: 0.043, top: 0.048, tone: frame, roof: frame, edges: false });
  }
  return [point(l, -inset), point(l, -depth), point(r, -depth), point(r, -inset)];
}

// Both the arch soffit and the fanlight follow the same chords.
// Fill the spandrels out to the jambs, leaving a real opening below.
function stoneArch(mass, f, x, radius, depth) {
  const { rect, band, point } = f;
  const spring = 2.62, outer = radius + 0.21;
  const back = face(mass, point(0, -depth), point(f.length, -depth));
  const section = (u, side, rim) => {
    const a = Math.max(0.003, radius * Math.cos(u));
    const edge = Math.sqrt(outer * outer - (radius * Math.sin(u)) ** 2);
    const l = rim ? a : edge, r = rim ? edge : outer + 0.06;
    return rect(x + (side < 0 ? -r : l), x + (side < 0 ? -l : r),
      rim ? 0.113 : 0, rim ? -depth : -inset);
  };
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 24, b = (i + 1) * Math.PI / 24;
    const lo = spring + radius * Math.sin(a), hi = spring + radius * Math.sin(b);
    for (const side of [-1, 1]) for (const rim of [true, false]) {
      mass.loft(section(a, side, rim), section(b, side, rim), lo, hi,
        rim ? t.lintel : t.precast);
    }
    const pane = u => {
      const r = Math.max(0.004, radius * Math.cos(u));
      return back.rect(x - r, x + r, 0.081, 0);
    };
    mass.loft(pane(a), pane(b), lo, hi, t.windows[1]);
  }
  // Continue the outer curve across the solid wall above the opening.
  const crown = a => {
    const r = Math.max(0.003, outer * Math.cos(a));
    return rect(x - r, x + r, 0.113, -inset);
  };
  const start = Math.asin(radius / outer), step = (Math.PI / 2 - start) / 4;
  for (let i = 0; i < 4; i++) {
    const angle = start + i * step, next = angle + step;
    mass.loft(crown(angle), crown(next), spring + outer * Math.sin(angle),
      spring + outer * Math.sin(next), t.lintel);
  }
  fanlight(mass, back, x, spring, radius, t.bronze, 0.13);
  const key = r => rect(x - r, x + r, 0.165, -inset);
  mass.loft(key(0.102), key(0.181), spring + radius - 0.08, spring + radius + 0.31, t.lintel, { cap: true });
  for (const s of [-1, 1]) {
    const u = x + s * (radius + 0.106);
    band(u - 0.105, u + 0.105, 0, spring, 0.092, t.lintel, -inset);
    band(u - 0.149, u + 0.149, spring - 0.14, spring, 0.152, t.lintel, -inset);
  }
}

// The stone office has a stone head below each projecting cap.
// Fold the sill brackets back into the wall above the panelled apron.
function stoneSash(mass, f, x, half, sill, head) {
  const { band, panel, rect } = f;
  band(x - half - 0.13, x + half + 0.13, head, head + 0.17, 0.16, t.precast);
  band(x - half - 0.17, x + half + 0.17, head + 0.17, head + 0.258, 0.235, t.lintel);
  const key = r => rect(x - r, x + r, 0.244, 0.121);
  mass.loft(key(0.076), key(0.142), head, head + 0.294, t.precast, { cap: true });
  band(x - half - 0.12, x + half + 0.12, sill - 0.045, sill, 0.218, t.precast);
  for (const sign of [-1, 1]) {
    const u = x + sign * (half - 0.044);
    const bracket = d => rect(u - 0.093, u + 0.093, d, 0.021);
    mass.loft(bracket(0.079), bracket(0.178), sill - 0.408, sill - 0.17, t.lintel);
    panel(u - 0.124, u + 0.124, head + 0.045, head + 0.135, t.cornice, 0.171);
  }
  const r = half - 0.207;
  panel(x - r, x + r, sill - 0.602, sill - 0.115, t.cornice, 0.055);
  panel(x - r + 0.066, x + r - 0.066, sill - 0.557, sill - 0.16, t.precast, 0.071);
  const y = sill - 0.358;
  for (const s of [-1, 1]) {
    bar(mass, f, x - 0.435, y, x, y + s * 0.133, 0.031, 0.119, t.cornice);
    bar(mass, f, x + 0.435, y, x, y + s * 0.133, 0.031, 0.119, t.cornice);
  }
}

function stoneFront(mass, glass, f, back, top) {
  const { length: w, band, panel, rect } = f;
  const x = w / 2, half = 0.99, depth = 1.38;
  const cut = vestibule(mass, glass, f, x, half, depth, true);
  stoneArch(mass, f, x, half, depth);
  const bay = (w - 0.44) / 3;
  for (const side of [-1, 1]) {
    const u = x + side * bay;
    lights(glass, back, u - 0.88, u + 0.88, 0.78, 3.32, 2, t.bronze);
    band(u - 0.91, u + 0.91, 0, 0.78, 0.02, t.precast, -inset);
    band(u - 0.91, u + 0.91, 3.32, 3.62, 0, t.precast, -inset);
    for (let i = -4; i <= 4; i++) {
      const m = u + i * 0.184;
      panel(m - 0.015, m + 0.015, 0.77, 3.27, t.bronze, -0.039);
    }
    for (const y of [0.91, 2.68, 3.16]) band(u - 0.89, u + 0.89, y, y + 0.046, 0, t.bronze, -0.083);
    band(u - 1, u + 1, 0.65, 0.8, 0.109, t.lintel, -inset);
    // Projecting paired jambs and the two dressed end piers.
    for (const [a, b] of [[1.26, bay - 0.88], [bay + 0.88, x]]) {
      const l = x + (side < 0 ? -b : a), r = x + (side < 0 ? -a : b);
      band(l, r, 0, 3.64, 0.048, t.precast, -inset);
      band(l, r, 0, 0.61, 0.149, t.cornice);
      band(l, r, 3.21, 3.52, 0.181, t.lintel);
      band(l - 0.04, r + 0.04, 3.51, 3.63, 0.244, t.cornice);
      for (let i = 1; i < 5; i++) {
        const m = l + i * (r - l) / 5;
        panel(m - 0.016, m + 0.016, 0.74, 3.14, t.cornice, 0.053);
      }
    }
  }
  band(0, w, 3.61, 4.52, 0.03, t.precast, -inset);
  band(0, w, 3.97, 4.13, 0.231, t.cornice);
  band(0, w, 4.13, 4.24, 0.314, t.lintel);
  const sill = 4.85, head = 7.34;
  for (let i = -1; i <= 1; i++) {
    const u = x + i * bay, half = 1.029;
    lights(glass, back, u - half, u + half, sill, head, 3, t.bronze, i + 1);
    back.band(u - half, u + half, head - 0.71, head - 0.644, 0.135, t.bronze);
    for (const s of [-1, 1]) {
      const v = u + s * half;
      band(v - 0.061, v + 0.061, sill, head, 0.083, t.lintel, -inset);
    }
    stoneSash(mass, f, u, half, sill, head);
  }
  for (const [l, r] of [[0, x - bay - 1], [x - bay + 1, x - 1], [x + 1, x + bay - 1], [x + bay + 1, w]]) {
    band(l, r, 4.52, head, 0, t.precast, -inset);
  }
  band(0, w, 4.52, sill, 0, t.precast, -inset);
  band(0, w, head, top + 0.52, 0.012, t.precast, -inset);
  band(-0.04, w + 0.04, top - 0.43, top - 0.31, 0.342, t.cornice);
  for (let i = 0; i < 24; i++) {
    const u = w * (i + 0.5) / 24;
    band(u - 0.079, u + 0.079, top - 0.34, top - 0.11, 0.26, t.lintel);
  }
  mass.loft(rect(0, w, 0.31, -0.29), rect(-0.05, w + 0.05, 0.49, -0.31),
    top - 0.12, top + 0.08, t.lintel, { cap: true });
  band(0, w, top + 0.48, top + 0.58, 0.154, t.cornice, -0.35);
  return cut;
}

// Two recessed street doors flank a single shop window. Carry the
// cream fins past the bronze panels to the stepped parapet.
function decoFront(mass, glass, f, back, top) {
  const { length: w, band, panel } = f;
  const pitch = (w - 0.44) / 3, mid = w / 2;
  const cut = [];
  for (const side of [-1, 1]) {
    const x = mid + side * (mid - 1.056);
    cut.push(...vestibule(mass, glass, f, x, 0.635, 0.91, false));
    for (const s of [-1, 1]) {
      const u = x + s * 0.844;
      band(u - 0.21, u + 0.21, 0, 3.59, 0.016, t.precast, -inset);
      band(u - 0.21, u + 0.21, 0, 0.327, 0.046, t.slate);
    }
    band(x - 0.645, x + 0.645, 3.18, 3.59, 0, t.bronze, -inset);
  }
  lights(glass, back, 2.11, w - 2.11, 0.46, 3.56, 2, t.slate, 3);
  band(2.11, w - 2.11, 0, 0.46, -0.038, t.bronze, -inset);
  band(2.03, w - 2.03, 0.39, 0.49, 0.099, t.lintel, -inset);
  back.band(2.11, w - 2.11, 2.56, 2.63, 0.105, t.slate);
  band(0, w, 3.55, 4.17, 0.031, t.paint[0], -inset);
  band(0, w, 3.56, 3.69, 0.197, t.slate);
  for (let i = 0; i < 4; i++) {
    const x = 0.22 + pitch * i, end = !i || i === 3;
    const r = end ? 0.22 : 0.119, high = top + (end ? 0.36 : 0.76);
    band(x - r, x + r, 4.1, high, 0.067, t.paint[0], -inset);
    band(x - r / 2, x + r / 2, 4.19, high - 0.08, 0.137, t.lintel);
    if (i === 3) continue;
    const l = x + r, h = x + pitch - (i === 2 ? 0.22 : 0.119);
    for (const y of [4.33, 7.74]) {
      lights(glass, back, l, h, y, y + 2.31, 2, t.slate, i);
      back.band(l, h, y + 1.62, y + 1.69, 0.115, t.slate);
      band(l, h, y - 0.16, y, 0.058, t.lintel, -inset);
      band(l, h, y + 2.31, y + 3.25, -0.053, t.bronze, -inset);
      for (let j = 1; j < 8; j++) {
        const u = l + (h - l) * j / 8;
        panel(u - 0.027, u + 0.027, y + 2.41, y + 3.14, t.paint[2], -0.044);
      }
    }
    const highBay = top + (i === 1 ? 0.68 : 0.27);
    band(l, h, top - 0.12, highBay, 0.018, t.paint[0], -inset);
    band(l, h, highBay - 0.086, highBay, 0.106, t.lintel, -0.38);
  }
  return cut;
}

// The narrow passage between the two brick flanks has only
// high service lights at grade. Keep the drain shoes against the
// wall and carry the brick heads across the smaller upper sashes.
function shopReturn(mass, glass, f, top) {
  const { length, rect, band, panel } = f;
  for (const u of [0.57, length - 0.57]) {
    rainPipe(f, u, top - 0.63);
    const hopper = r => rect(u - r, u + r, r + 0.116, 0.043);
    mass.loft(hopper(0.057), hopper(0.181), top - 1.03, top - 0.699, t.bronze);
    band(u - 0.209, u + 0.209, top - 0.713, top - 0.569, 0.322, t.slate);
  }
  for (let j = 0; j < 5; j++) {
    const x = (j + 0.5) * length / 5;
    const head = top - 1.42, sill = head - 1.996;
    sash(glass, f, x, 1.225, sill, head, j);
    for (const y of [sill + 0.54, head - 0.456]) panel(x - 0.596, x + 0.596, y, y + 0.033, t.lintel, 0.117);
    band(x - 0.741, x + 0.741, sill - 0.129, sill, 0.177, t.precast);
    const lintel = r => rect(x - r, x + r, 0.149, 0.034);
    mass.loft(lintel(0.706), lintel(0.845), head + 0.062, head + 0.329, t.masonry[2], { cap: true });
    sash(glass, f, x, 1.225, sill - 3.41, head - 3.41, j + 1);
    band(x - 0.741, x + 0.741, sill - 3.539, sill - 3.41, 0.177, t.precast);
    if (j % 2) {
      panel(x - 0.471, x + 0.471, 0.094, 0.492, t.bronze, 0.08);
      for (let i = 0; i < 5; i++) {
        const y = 0.132 + i * 0.072;
        panel(x - 0.419, x + 0.419, y, y + 0.032, t.cornice, 0.094);
      }
      continue;
    }
    lights(glass, f, x - 1.072, x + 1.072, 2.052, 3.238, 4, t.slate, j);
    band(x - 1.175, x + 1.175, 1.93, 2.066, 0.183, t.cornice);
    band(x - 1.146, x + 1.146, 3.225, 3.429, 0.13, t.masonry[2]);
    panel(x - 1.069, x + 1.069, 2.591, 2.65, t.slate, 0.125);
  }
}

function stoneReturn(glass, wall, side, top) {
  const { length: run, band } = side;
  wall.band(0, wall.length, 0, 0.58, 0.06, t.cornice);
  wall.band(0, wall.length, 4.03, 4.18, 0.103, t.lintel);
  rainPipe(wall, 0.53, 4.22);
  rainPipe(wall, wall.length - run + 0.36, top);
  // High steel lights between the two downpipes on the lawn side.
  const bay = (wall.length - run) / 2;
  for (const x of [bay * 0.58, bay * 1.5]) {
    lights(glass, wall, x - 0.71, x + 0.71, 1.89, 3.12, 3, t.slate);
    wall.panel(x - 0.71, x + 0.71, 2.5, 2.56, t.slate, 0.11);
    wall.band(x - 0.82, x + 0.82, 1.74, 1.89, 0.15, t.precast);
  }
  // Smaller service lights on the exposed plaster return. Keep the
  // end bay blind where the carved stone wraps the street corner.
  wall.band(wall.length - 0.64, wall.length, 0.58, top, 0.073, t.precast);
  wall.band(wall.length - 0.77, wall.length, top - 0.43, top + 0.08, 0.12, t.lintel);
  for (let j = 0; j < 5; j++) {
    const x = (j + 0.5) * run / 5;
    sash(glass, side, x, 1.24, 5.02, 7.11, j);
    band(x - 0.74, x + 0.74, 4.84, 4.96, 0.18, t.lintel);
    if (j === 4) continue;
    const u = wall.length - run + x;
    sash(glass, wall, u, 1.24, 1.69, 3.22, j + 1);
    wall.band(u - 0.74, u + 0.74, 1.51, 1.63, 0.148, t.lintel);
  }
}

// The short end of the low wing faces the service court. Keep its
// doorway on the return, clear of the tighter passage to the lawn.
function courtWing(mass, glass, end, rear, upper) {
  const { length: w, band, panel } = end;
  band(0, w, 0, 0.46, 0.086, t.stone);
  band(0, w, 3.54, 3.73, 0.137, t.cornice);
  band(0.34, w - 0.34, 0, 3.01, 0.123, t.precast);
  const frame = face(mass, end.point(0, 0.105), end.point(w, 0.105));
  lights(glass, frame, 0.48, w - 0.48, 0.09, 2.83, 2, t.slate);
  doors(frame, w / 2, w / 2 - 0.48, t.slate, 2.23);
  panel(0.48, w - 0.48, 2.22, 2.31, t.slate, 0.193);
  band(0.22, w - 0.22, 2.98, 3.15, 0.28, t.lintel);
  rear.band(0, rear.length, 0, 0.46, 0.086, t.stone);
  rear.band(0, rear.length, 3.54, 3.73, 0.137, t.cornice);
  rainPipe(rear, 0.32, 4.22);
  for (let i = 0; i < 3; i++) {
    const x = rear.length * (i + 0.5) / 3;
    lights(glass, rear, x - 0.94, x + 0.94, 1.38, 3.04, 3, t.slate, i);
    rear.panel(x - 0.94, x + 0.94, 2.5, 2.56, t.slate, 0.11);
    rear.band(x - 1.05, x + 1.05, 1.23, 1.38, 0.19, t.precast);
    const u = upper.length * (i + 0.5) / 3;
    sash(glass, upper, u, 1.24, 5.02, 7.11, i);
    upper.band(u - 0.74, u + 0.74, 4.84, 4.96, 0.18, t.lintel);
  }
}

// The rear of the stone office drops to a single storey. Intersect
// the second floor with each surveyed flank at the same fraction.
export function tazewellOffices(mass, bricks, glass, decks, { id, ring }) {
  const stone = id === 408624584;
  if (!stone && id !== 408624583) return false;
  // The extra survey point on the Deco front splits the middle bay.
  // Span it with one facade, retaining the rear jog on the stone lot.
  const [a, b, c, d] = stone ? [ring[3], ring[4], ring[0], ring[2]] : [ring[4], ring[1], ring[2], ring[3]];
  const front = face(mass, a, b), w = front.length;
  const left = front.point(0, -inset), right = front.point(w, -inset);
  const back = face(mass, left, right);
  const top = stone ? 8.32 : 11.09, base = stone ? 3.61 : 3.18;
  const tone = stone ? t.paint[0] : t.masonry[1];
  const frontage = stone ? stoneFront : decoFront;
  const cut = frontage(mass, glass, front, back, top);
  const rear = stone ? [c, ring[1], d] : [c, d];
  mass.block([left, ...cut, right, ...rear], { top: base, tone, edges: false });
  const shell = [left, right, ...rear];
  const step = (a, b) => a.map((v, i) => v + 0.83 * (b[i] - v));
  const roof = stone ? [left, right, step(b, c), step(a, d)] : shell;
  if (stone) {
    mass.block(shell, { base, top: 4.17, tone, roof: t.roofs[1], edges: false, soffit: true });
    const low = [roof[3], roof[2], ...rear];
    roofSheets(decks, low, 4.19, 0, 0.82);
    courtWing(mass, glass, face(mass, c, ring[1]), face(mass, ring[1], d), face(mass, roof[2], roof[3]));
    for (let i = 1; i < low.length; i++) {
      const edge = face(mass, low[i], low[(i + 1) % low.length]);
      edge.band(0, edge.length, 4.17, 4.31, 0.01, tone, -0.21);
      edge.band(0, edge.length, 4.31, 4.38, 0.055, t.cornice, -0.25);
    }
  }
  mass.block(roof, { base: stone ? 4.17 : base, top, tone, roof: t.roofs[1], edges: false, soffit: true });
  roofSheets(decks, roof, top + 0.024, 0, 0.86);
  for (let i = 1; i < roof.length; i++) {
    const side = face(mass, roof[i], roof[(i + 1) % roof.length]);
    const { length: run, band } = side;
    band(0, run, top, top + 0.27, 0, tone, -0.24);
    band(0, run, top + 0.27, top + 0.34, 0.043, t.cornice, -0.3);
    if (!stone) brickFace(bricks, roof[i], roof[(i + 1) % roof.length], top + 0.27, tone);
    if (stone && i === 3) stoneReturn(glass, face(mass, d, left), side, top);
    if (!stone && i === 1) shopReturn(mass, glass, side, top);
    if (!stone && i === 2) courtBays(mass, bricks, glass, side, top, { bays: 2, tone });
  }
  return true;
}
