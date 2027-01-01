import { FRONTAGE as t } from '../materials.js';
import { doors } from './NorthTrim.js';
import { brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

// The narrow school wing faces the tracks beside Monticello Place.
export function artsFront(mass, bricks, glass, ring, edge, top, tone) {
  const f = face(mass, ring[edge], ring[edge + 1]);
  const { point, band, length: w } = f;
  const bays = 3, pitch = w / bays;
  const centre = w / 2, floor = 4.08;
  const start = centre - pitch / 2, end = centre + pitch / 2;
  const core = ring.slice();
  core.splice(edge + 1, 0, point(0.27), point(0.27, -0.3),
    point(start, -0.3), point(start + 0.64, -1.36), point(end - 0.64, -1.36),
    point(end, -0.3), point(w - 0.27, -0.3), point(w - 0.27));
  mass.block(core, { top: floor, tone: t.bronze, edges: false });
  mass.block(ring, { base: floor, top, tone, roof: t.roofs[1], soffit: true });
  brickFace(bricks, point(0), point(w), top, tone, floor, { rise: floor });
  const trim = t.lintel, frame = t.bronze;
  const bay = (l, r, depth) => face(mass, point(l, depth), point(r, depth));
  const door = bay(start + 0.64, end - 0.64, -1.36);
  lights(glass, door, 0, door.length, 0.04, 3.61, 2, frame);
  doors(door, door.length / 2, door.length / 2 - 0.08, frame, 2.78);
  for (const [l, r] of [[point(start, -0.3), point(start + 0.64, -1.36)],
    [point(end - 0.64, -1.36), point(end, -0.3)]]) {
    const side = face(mass, l, r);
    lights(glass, side, 0, side.length, 0.45, 3.61, 1, frame);
  }
  band(start - 0.26, end + 0.26, 3.18, 3.42, 1.26, frame, -1.37);
  band(start - 0.31, end + 0.31, 3.42, 3.49, 1.31, trim, -1.37);
  const rows = 2, rise = (top - floor - 0.91) / rows;
  for (let j = 0; j < bays; j++) {
    const l = j * pitch, r = l + pitch, x = l + pitch / 2;
    if (j !== (bays - 1) / 2) {
      const shop = bay(l, r, -0.3);
      lights(glass, shop, 0.26, pitch - 0.26, 0.42, 2.86, 3, frame, j);
      lights(glass, shop, 0.26, pitch - 0.26, 2.86, 3.67, 6, frame, j);
      band(l, r, 0, 0.45, 0.06, t.stone, -0.31);
      band(l, r, 2.78, 2.94, -0.09, frame, -0.3);
    }
    for (let k = 0; k < rows; k++) {
      const y = floor + k * rise;
      const width = pitch - 1.24;
      lights(glass, f, x - width / 2, x + width / 2, y + 0.64, y + rise - 0.34, 3, frame, j);
      band(x - width / 2, x + width / 2, y + rise - 1, y + rise - 0.93, 0.13, frame);
      band(x - width / 2 - 0.14, x + width / 2 + 0.14, y + 0.46, y + 0.64, 0.26, trim);
    }
  }
  for (let i = 0; i <= bays; i++) {
    const l = Math.max(0, i * pitch - 0.3), r = Math.min(w, i * pitch + 0.3);
    band(l, r, 0, floor, 0.11, trim, -0.32);
    const head = top + (!i || i === bays ? 0.73 : 0.22);
    band(l, r, floor, head, 0.19, tone, -0.36);
    brickFace(bricks, point(l, 0.19), point(r, 0.19), head, tone, floor, { offset: l, rise: floor });
    band(l - 0.06, r + 0.06, head, head + 0.14, 0.27, trim, -0.43);
  }
  band(0, w, 3.67, floor + 0.19, 0.29, trim, -0.34);
  band(0, w, top - 0.78, top - 0.52, 0.37, trim);
  band(0, w, top - 0.52, top - 0.42, 0.44, frame);
  band(0, w, top, top + 0.31, 0.09, tone, -0.41);
  band(0, w, top + 0.31, top + 0.45, 0.16, trim, -0.49);
}

// Distances along the trackside wall, starting at the open corner.
export const placeEntries = { porch: 7.12, arches: [10.74, 20.05], radius: 1.44 };

// Cut the semicircle through the cream wall and turn a smaller red
// brick arch inside it. The dark fanlight sits behind the full reveal.
function archedDoor(mass, brick, glass, wall, x) {
  const { rect, band, point } = wall;
  const spring = 2.58, r = placeEntries.radius, outer = r + 0.22;
  const inset = face(mass, point(x - r, -0.42), point(x + r, -0.42));
  lights(glass, inset, 0, 2 * r, 0.04, spring, 2, t.bronze);
  doors(inset, r, r - 0.1, t.bronze, 2.35);
  inset.panel(0, 2 * r, spring, spring + r, t.recess, 0.045);
  glass.panel(inset.point(0), inset.point(2 * r), spring + 0.13, spring + r, t.slate, 0.07, t.windows[2]);
  band(x - r, x + r, spring - 0.08, spring + 0.13, 0.03, t.masonry[0], -0.43);

  const width = (radius, y) => Math.sqrt(Math.max(0, radius * radius - y * y));
  for (const sign of [-1, 1]) {
    const strip = (a, b, out) => sign < 0 ? rect(x - b, x - a, out, -0.43) : rect(x + a, x + b, out, -0.43);
    const trim = y => strip(width(r, y), width(outer, y), 0.035);
    const fill = y => strip(width(outer, y), outer + 0.035, 0);
    mass.block(trim(0), { top: spring, tone: t.masonry[0], edges: false });
    // Include both spring-to-crown endpoints so the two halves close.
    const levels = Array.from({ length: 13 }, (_, j) => r * Math.sin(j * Math.PI / 24));
    levels.push(r + 0.12, outer - 0.035, outer);
    for (let j = 1; j < levels.length; j++) {
      const a = levels[j - 1], b = levels[j];
      mass.loft(trim(a), trim(b), spring + a, spring + b, t.masonry[0]);
      mass.loft(fill(a), fill(b), spring + a, spring + b, t.lintel);
    }
  }
  const span = outer + 0.035;
  band(x - span, x + span, spring + outer, 5.34, 0, t.lintel, -0.43);
  brickFace(brick, point(x - span), point(x + span), 5.34, t.masonry[4], spring + outer,
    { offset: x - span, rise: spring + outer });
  return span;
}

// The avenue and the Market return meet slightly off square. Measure
// the porch along both surveyed bearings so the steps stay inside it.
function cornerPorch(mass, brick, glass, at, door) {
  const { porch } = placeEntries;
  for (let i = 0; i < 3; i++) {
    const d = 0.16 + i * 0.34;
    const tread = [at(d, d), at(porch, d), at(porch, 2.34), at(3.25, 2.34),
      at(1.61, 4.12), at(1.61, 5.7), at(d, 5.7)];
    mass.block(tread, { base: i * 0.16, top: (i + 1) * 0.16, tone: t.cornice, roof: t.precast, edges: false });
  }
  for (let i = 1; i < door.length; i++) {
    const f = face(mass, door[i - 1], door[i]);
    lights(glass, f, 0, f.length, 0.48, 3.51, i === 3 ? 3 : 2, t.slate);
    if (i === 2) doors(f, f.length / 2, f.length / 2 - 0.12, t.slate, 3.04);
    for (const l of [0, f.length - 0.3]) f.band(l, l + 0.3, 0.48, 3.51, 0.29, t.lintel);
    if (i === 3) {
      const mid = f.length / 2;
      f.band(mid - 0.19, mid + 0.19, 0.48, 3.51, 0.34, t.lintel);
    }
    f.band(0, f.length, 3.51, 4.03, 0.32, t.precast);
    f.band(0, f.length, 4.03, 5.34, 0.08, t.slate);
  }
  for (const d of [0.43, 5.25]) {
    const column = Array.from({ length: 20 }, (_, j) => {
      const a = j * Math.PI / 10;
      return at(0.42 + 0.26 * Math.cos(a), d + 0.26 * Math.sin(a));
    });
    mass.block(column, { top: 5.34, tone: t.masonry[0], edges: false });
    column.forEach((a, j) => brickFace(brick, a, column[(j + 1) % column.length],
      5.34, t.masonry[0], 0, { offset: j * 0.082 }));
  }
}

// Continue the display cases from the other end of the block. Fold
// the wall around each bay so the deep jambs read from the crossing.
function marketDisplays(mass, brick, glass, side) {
  const { point, band, length } = side;
  const end = length - 5.7, pitch = end / 6;
  const outline = [point(0)], trim = t.paint[6];
  let start = 0;
  for (let i = 0; i < 6; i++) {
    const l = pitch * i + 0.36, r = pitch * (i + 1) - (i === 5 ? 0.72 : 0.36);
    const depth = i === 5 ? 0.83 : 0.54;
    const a = point(l, -depth), b = point(r, -depth);
    outline.push(point(l), a, b, point(r));
    const bay = face(mass, a, b);
    lights(glass, bay, 0, bay.length, 0.54, 2.86, 3, trim, i);
    lights(glass, bay, 0, bay.length, 2.86, 3.85, 6, trim, i + 1);
    band(l, r, 0, 0.54, -0.12, trim, -depth);
    band(l, r, 0.46, 0.55, 0.08, t.cornice, -depth);
    band(l, r, 2.78, 2.95, -0.06, trim, -depth);
    band(start, l, 0, 0.4, 0.1, t.slate, -0.11);
    brickFace(brick, point(start), point(l), 3.85, t.masonry[4], 0.4, { offset: start, rise: 0.4 });
    start = r;
  }
  brickFace(brick, point(start), point(end), 3.85, t.masonry[4], 0, { offset: start });
  // Meet the neighbouring fascia and carry it into the sheltered entry.
  band(0, end, 3.85, 4.84, 0.19, trim, -0.85);
  band(0, end, 4.63, 4.72, 0.23, t.patina);
  band(0, end, 4.84, 5.04, 0.47, t.precast, -0.85);
  band(0, end, 5.04, 5.34, 0.055, t.precast, -0.85);
  return outline;
}

const ribbonDepth = 0.49;

// The long runs of glass are interrupted by broad brick piers and a
// shorter group of lights near the corner. Keep the floor lines level
// across the two wings and return the brick through each deep reveal.
function ribbonWall(mass, brick, glass, f, corner) {
  const { length: w, point, band } = f;
  const spans = corner ? [[1.08, w - 2.41]] : [[0.86, w - 6.64], [w - 5.14, w - 1.12]];
  const out = 0.25, depth = ribbonDepth, tone = t.masonry[4];
  const render = (a, b, low, high) => {
    if (b <= a) return;
    band(a, b, low, high, out, t.precast, -depth);
    brickFace(brick, point(a, out), point(b, out), high, tone, low, { rise: low, offset: a });
  };
  let bottom = 5.34;
  for (const sill of [6.87, 10.01, 13.15]) {
    const head = sill + 1.28;
    render(0, w, bottom, sill);
    let start = 0;
    for (const [l, r] of spans) {
      render(start, l, sill, head);
      const a = point(l, -depth), b = point(r, -depth);
      brickFace(brick, point(l, out), a, head, tone, sill, { rise: sill });
      brickFace(brick, b, point(r, out), head, tone, sill, { rise: sill });
      const bay = face(mass, a, b), n = Math.round(bay.length / 1.58);
      lights(glass, bay, 0, bay.length, sill, head, n, t.slate, n);
      for (let j = 1; j < n; j++) {
        const x = j * bay.length / n;
        bay.band(x - 0.035, x + 0.035, sill, head, 0.145, j % 3 ? t.slate : t.cornice);
      }
      band(l, r, sill - 0.084, sill, 0.3, t.cornice, -depth);
      band(l, r, head - 0.08, head, 0.03, t.recess, -depth);
      start = r;
    }
    render(start, w, sill, head);
    bottom = head;
  }
  render(0, w, bottom, 15.5);
  corner?.(out, 5.54, 15.5, t.precast);
  corner?.(0.29, 5.34, 5.54, t.lintel);
  corner?.(out, 15.5, 15.82, t.precast);
  corner?.(0.36, 15.82, 15.97, t.lintel);
  band(0, w, 5.34, 5.54, 0.29, t.lintel, -0.54);
  band(0, w, 15.5, 15.82, out, t.precast, -0.36);
  band(0, w, 15.82, 15.97, 0.36, t.lintel, -0.46);
}

// Set the higher service enclosure back against the party wall. The
// lower louvred return stays below the roof edge from the public walk.
function placeRoof(mass, brick, decks, wall) {
  const { length, rect } = wall;
  const rear = length - 2.1;
  const outline = rect(rear - 5.4, rear, -11.6, -18.8);
  mass.block(outline, { base: 15.5, top: 17.46, tone: t.precast });
  outline.forEach((a, i) => brickFace(brick, a, outline[(i + 1) % 4], 17.46, t.masonry[4], 15.5));
  wall.band(rear - 5.54, rear + 0.14, 17.46, 17.62, -11.46, t.cornice, -18.94);
  roofSheets(decks, outline, 17.65, 0);
  const screen = rect(rear - 9.8, rear - 5.4, -12.2, -18.2);
  mass.block(screen, { base: 15.5, top: 16.72, tone: t.recess });
  for (const i of [0, 2, 3]) {
    const f = face(mass, screen[i], screen[(i + 1) % 4]);
    for (let j = 0; j < 5; j++) {
      const y = 15.68 + j * 0.2;
      f.band(0, f.length, y, y + 0.11, 0.09, t.cornice);
    }
  }
  wall.band(rear - 9.9, rear - 5.4, 16.72, 16.84, -12.1, t.precast, -18.3);
}

export function monticelloPlace({ mass, brick }, glass, decks, ring) {
  const wall = face(mass, ring[2], ring[3]);
  const side = face(mass, ring[1], ring[2]);
  const { porch, arches } = placeEntries;
  const at = (x, depth) => wall.point(x).map((v, i) => v + (ring[1][i] - ring[2][i]) * depth / side.length);
  const door = [at(1.21, 5.7), at(1.21, 3.96), at(3.1, 1.93), at(porch, 1.93)];
  const base = [ring[0], ...marketDisplays(mass, brick, glass, side), at(0, 5.7),
    ...door, wall.point(porch, -0.43), wall.point(wall.length, -0.43)];
  mass.block(base, { top: 5.34, tone: t.recess, edges: false });
  cornerPorch(mass, brick, glass, at, door);
  const pier = (l, r) => {
    wall.band(l, r, 0, 5.34, 0, t.lintel, -0.45);
    brickFace(brick, wall.point(l), wall.point(r), 5.34, t.masonry[4], 0, { offset: l });
  };
  let start = porch;
  for (const x of arches) {
    const span = archedDoor(mass, brick, glass, wall, x);
    pier(start, x - span);
    start = x + span;
  }
  pier(start, wall.length);

  // Pull both exposed faces of the core behind the window frames.
  // Close the underside over the porch along the top step outline.
  const core = [ring[0], side.point(0, -ribbonDepth), at(ribbonDepth, ribbonDepth),
    wall.point(wall.length, -ribbonDepth)];
  mass.block(core, { base: 5.34, top: 15.5, tone: t.recess, roof: t.roofs[1], soffit: true });
  mass.block([ring[2], at(porch, 0), at(porch, 2.34), at(3.25, 2.34), at(1.61, 4.12),
    at(1.61, 5.7), at(0, 5.7)], { base: 5.26, top: 5.34, tone: t.precast, soffit: true, edges: false });
  const mitre = (size, base, top, tone) => {
    mass.block([at(-size, -size), wall.point(0, size), ring[2], side.point(side.length, size)],
      { base, top, tone, edges: false, soffit: true });
  };
  ribbonWall(mass, brick, glass, wall, mitre);
  ribbonWall(mass, brick, glass, side);
  const party = face(mass, ring[3], ring[0]);
  brickFace(brick, ring[3], ring[0], 15.5, t.paint[0], 11.7);
  party.band(0, party.length, 15.5, 15.88, 0, t.lintel, -0.33);
  party.band(0, party.length, 15.88, 15.98, 0.06, t.cornice, -0.41);
  roofSheets(decks, ring, 15.535, 2);
  placeRoof(mass, brick, decks, wall);
}
