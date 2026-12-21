import { PlaneGeometry } from 'three';
import { northDeck } from '../props/Parking.js';
import { casting } from './parts.js';
import { edgeFrame } from './Frontage.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, shopWindows } from './StreetFront.js';

const { slate, bronze, brick, masonry, lintel, precast, cornice, recess, windows, roofs, sky, patina, lancet, silver } = FRONTAGE;

// Build the two haunches of a shallow segmental arch. Each course
// narrows the opening up to the crown, leaving a real curved soffit.
function arch(mass, f, x, half, spring, rise, depth) {
  const n = 6;
  for (const side of [-1, 1]) {
    const course = (i) => {
      const t = i / n;
      const opening = half * Math.sqrt(1 - t);
      const edge = x + side * (half + 0.24);
      const inner = x + side * opening;
      return f.rect(Math.min(edge, inner), Math.max(edge, inner), depth, 0);
    };
    for (let i = 0; i < n; i++) {
      mass.loft(course(i), course(i + 1), spring + i * rise / n, spring + (i + 1) * rise / n,
        lintel, { soffit: i === 0 });
    }
  }
  f.band(x - half - 0.24, x + half + 0.24, spring + rise, spring + rise + 0.32, depth, lintel);
}

function glass({ band, panel }, l, r, base, top, columns, rows, depth = 0) {
  const dx = (r - l) / columns, dy = (top - base) / rows;
  panel(l, r, base, top, lancet, depth + 0.051);
  for (let j = 0; j < columns; j++) {
    const a = l + j * dx;
    for (let k = 0; k < rows; k++) {
      const y = base + dy * k;
      panel(a + 0.068, a + dx - 0.068, y + 0.07, y + dy - 0.07, windows[(j + k) % 3],
        depth + 0.081, (j * 3 + k) % 13 ? sky : FRONTAGE.shop);
    }
    if (j % 2 === 0) band(a, a + 0.092, base, top, depth + 0.18, patina, depth);
  }
}

// Repeated brick pavilions, framed by limestone and a raking cornice.
function pediment(mass, f, x, w, y, out, back, pitch = 0.19) {
  const { band, rect } = f;
  const h = w * pitch;
  band(x - w, x + w, y - 0.48, y, out + 0.31, cornice, back);
  band(x - w - 0.31, x + w + 0.31, y, y + 0.27, out + 0.52, lintel, back);
  const gable = (width, d) => rect(x - width, x + width, d, back);
  mass.loft(gable(w, out), gable(0.035, out), y + 0.27, y + h + 0.27, precast, { cap: true });
  for (const side of [-1, 1]) {
    const strip = (u) => rect(x + side * u - 0.44, x + side * u + 0.44, out + 0.32, back);
    mass.loft(strip(w + 0.06), strip(0), y + 0.27, y + h + 0.49, lintel, { cap: true, soffit: true });
  }
}

// The arched storefront gallery faces the tracks on Monticello.
function gallery({ mass, glass: panes }, f, bays, top) {
  const { length: w, band, panel, rect } = f;
  const pitch = w / bays;
  const [a, b] = f.point(0), [u, v] = f.point(w);
  const turn = Math.atan2(v - b, a - u);
  // The sidewalk turns tightly past the service bay. Stop the gallery
  // short of that corner at street level, under the continuous arcade.
  const start = 1.25;
  band(start, w, 0, 0.37, 0.16, cornice);
  band(0, w, 5.24, 5.51, 0.94, precast);
  band(0, w, 10.64, 11.16, 0.86, lintel);
  band(0, w, 11.16, 11.38, 1.04, cornice);
  band(0, w, 18.39, 18.83, 0.73, precast);
  band(0, w, top - 0.51, top + 0.48, 0.38, lintel, -0.43);
  band(-0.29, w + 0.29, top + 0.48, top + 0.68, 0.66, slate, -0.53);
  for (let j = 0; j < bays; j++) {
    const l = j * pitch, r = l + pitch, x = l + pitch / 2;
    const pier = j ? l : start + 0.47;
    const span = r - pier - 0.74;
    const [px, pz] = f.point((pier + r) / 2, 0.09);
    panes.add(new PlaneGeometry(span, 3.38), px, 2.06, pz, turn);
    const lights = Math.round(span / 1.08);
    for (let i = 1; i < lights; i++) {
      const t = pier + 0.37 + span * i / lights;
      band(t - 0.047, t + 0.047, 0.37, 3.34, 0.18, bronze);
    }
    band(pier, r, 2.59, 2.72, 0.19, bronze);
    panel(l + 0.24, r - 0.24, 3.71, 4.93, lancet, 0.12, sky);
    arch(mass, f, x, pitch / 2 - 0.24, 3.89, 1.03, 0.79);
    mass.loft(rect(l + 0.29, r - 0.29, 1.56, 0), rect(l + 0.29, r - 0.29, 0.21, 0),
      3.21, 4.13, patina, { cap: true, soffit: true });
    band(l + 0.29, r - 0.29, 2.98, 3.21, 1.56, lancet);
    // Recessed brick tablets with stepped borders and a diamond in relief.
    for (const y of [6.12, 9.87]) band(l + 0.54, r - 0.54, y, y + 0.14, 0.24, masonry[2]);
    for (const t of [l + 0.54, r - 0.69]) band(t, t + 0.15, 6.26, 9.87, 0.23, masonry[2]);
    const diamond = (d) => rect(x - d, x + d, 0.29, 0);
    mass.loft(diamond(0.04), diamond(1.45), 6.72, 8.06, brick[0], { soffit: true });
    mass.loft(diamond(1.45), diamond(0.04), 8.06, 9.4, brick[0], { cap: true });
    glass(f, l + 0.65, r - 0.65, 11.48, 17.98, 4, 3);
    band(pier - 0.42, pier + 0.42, 0, 3.89, 0.21, lintel);
    band(pier - 0.47, pier + 0.47, 0, 0.61, 0.24, cornice);
    band(pier - 0.46, pier + 0.46, 3.48, 3.89, 0.85, precast);
    band(l, l + 0.47, 5.51, 10.64, 0.41, masonry[2]);
    band(l, l + 0.55, 11.38, 18.39, 0.66, lintel);
    band(l - 0.11, l + 0.67, 17.85, 18.39, 0.83, precast);
    panel(l, r, 19.21, 20.32, cornice, 0.062);
  }
  // Return the last pier around the exposed corner facing the event lawn.
  band(w - 0.83, w + 0.24, 0, 5.24, 0.24, lintel, -1.06);
  band(w - 0.98, w + 0.76, 5.24, 10.64, 0.77, precast, -1.19);
  band(w - 0.92, w + 0.62, 10.64, top - 0.51, 0.68, lintel, -1.14);
  band(w - 1.12, w + 0.89, top - 0.51, top + 0.48, 0.88, precast, -1.38);
  band(w - 1.19, w + 0.96, top + 0.48, top + 0.76, 0.95, slate, -1.45);
  mass.loft(rect(0, w, 1.47, 0), rect(0, w, 0.11, 0), 17.42, 18.41, patina, { cap: true, soffit: true });
  band(0, w, 17.27, 17.43, 1.47, lancet);
}

// The door is on the joint of the two north walls, at the end of the
// diagonal walk. Cut the vestibule into the render mesh only. The mapped
// footprint still defines the walk limit at the outer threshold.
const JAMB = 3.32, SETBACK = 1.45;
export function cinemaFootprint(ring) {
  const { point } = edgeFrame(ring[27], ring[0]);
  return [...ring.slice(0, 27), point(-JAMB), point(-JAMB, -SETBACK),
    point(JAMB, -SETBACK), point(JAMB)];
}

// Keep the two broad brick courses continuous to either side of the porch.
// Above them the blank cinema wall is a bank of tall, chamfered cast slabs.
function lawnWall({ mass, formwork }, bricks, a, b, top, west) {
  const { length: w, point, band } = face(mass, a, b);
  const l = west ? 0 : 4.85, r = west ? w - 4.85 : w;
  const turn = Math.atan2(b[1] - a[1], a[0] - b[0]);
  function slabs(start, end, base, high, depth) {
    const count = Math.round((end - start) / 4.3), pitch = (end - start) / count;
    band(start, end, base, high, 0.05, cornice, -0.08);
    for (let i = 0; i < count; i++) {
      const [x, z] = point(start + (i + 0.5) * pitch);
      const section = y => [y, pitch - 0.044, depth * 2, 0, 0];
      const light = [1, 0.97, 1.02, 0.99][i % 4];
      formwork.add(casting([section(base), section(high - 0.36), section(high)],
        0.048, [0.91, light, 0.76]), x, 0, z, turn);
    }
  }
  band(l, r, 0, 0.43, 0.17, cornice);
  for (const [y, h] of [[0.43, 4.13], [6.26, 10.4]]) {
    band(l, r, y, h, 0.083, masonry[0]);
    brickFace(bricks, point(l, 0.083), point(r, 0.083), h, masonry[0], y);
    band(l, r, h - 0.27, h, 0.14, masonry[2]);
    band(l, r, h, h + 0.13, 0.26, cornice);
    band(l, r, h + 0.13, h + 0.3, 0.33, lintel);
  }
  slabs(l, r, 4.43, 6.26, 0.16);
  slabs(0, w, 10.7, top - 0.68, 0.24);
  band(0, w, top - 0.68, top - 0.46, 0.35, cornice);
  band(0, w, top - 0.46, top + 0.27, 0.52, lintel, -0.61);
  band(0, w, top + 0.27, top + 0.42, 0.61, slate, -0.68);
}

function greenEntry({ mass, glass: panes }, bricks, f, top) {
  const { band, point, rect } = f;
  // Close the notch above the doors and bring a stone floor right up to
  // the paired leaves. The glass and transoms sit behind splayed jambs.
  band(-JAMB, JAMB, 4.16, top, 0, precast, -SETBACK);
  band(-JAMB, JAMB, 0, 0.026, 0.1, cornice, -SETBACK);
  const [x, z] = point(0, -SETBACK + 0.05);
  const [u, v] = point(1, -SETBACK + 0.05);
  panes.add(new PlaneGeometry(6, 3.8), x, 1.94, z, Math.atan2(v - z, x - u));
  const frame = (l, r, base, high) => band(l, r, base, high, 0.16 - SETBACK, bronze, -SETBACK);
  for (let j = -3; j <= 3; j++) frame(j - 0.05, j + 0.05, 0.03, 3.86);
  frame(-3, 3, 0.03, 0.21);
  frame(-3, 3, 2.57, 2.74);
  frame(-3, 3, 3.71, 3.86);
  for (const s of [-1, 1]) {
    const c = s * 4.1;
    const pier = [point(s * JAMB, 0.22), point(s * 4.94, 0.22),
      point(s * 4.94, -SETBACK), point(s * 2.96, -SETBACK)];
    mass.block(s > 0 ? pier : pier.reverse(), { top: 3.86, tone: masonry[2], edges: false });
    brickFace(bricks, point(c - 0.78, 0.22), point(c + 0.78, 0.22), 3.86, masonry[0], 0.52, {});
    band(c - 0.81, c + 0.81, 0, 0.52, 0.25, cornice);
    const bracket = d => rect(c - 0.81, c + 0.81, d, -0.12);
    mass.loft(bracket(0.25), bracket(1.48), 2.61, 3.86, lintel, { cap: true });
    band(c - 0.84, c + 0.84, 4.16, 11.02, 1.32, masonry[0], -0.05);
    brickFace(bricks, point(c - 0.84, 1.32), point(c + 0.84, 1.32), 11.02, masonry[0], 4.16, {});
    for (const y of [5.84, 9.94]) band(c - 0.88, c + 0.88, y, y + 0.46, 1.48, lintel);
  }
  band(-5.04, 5.04, 3.86, 4.16, 1.61, slate, -SETBACK);
  band(-3.28, 3.28, 4.16, 6.26, 1.12, precast);
  band(-3.38, 3.38, 4.16, 4.48, 1.36, lintel);
  band(-3.38, 3.38, 6.26, 6.56, 1.39, lintel);
  // The deep brick returns shelter a grid of cool glass below the gable.
  band(-3.26, 3.26, 6.56, 10.54, 0.67, recess);
  glass(f, -3.26, 3.26, 6.56, 10.54, 8, 5, 0.67);
  band(-4.94, 4.94, 10.54, 11.02, 1.42, lintel);
  pediment(mass, f, 0, 5.06, 11.5, 1.5, -0.34, 0.34);
}

// A dark gable rises just behind the parapet. Stand the two long hipped
// lights on their own curbs, with the glazing bars following each slope.
function cinemaRoof(mass, { band, rect }, top) {
  const ridge = top + 7.18;
  const gable = r => rect(-r, r, -1.68, -52);
  mass.loft(gable(11.4), gable(0.13), top, ridge, slate, { cap: true });
  band(-0.31, 0.31, ridge - 0.1, ridge + 0.2, -1.36, recess, -52.3);
  for (const s of [-1, 1]) {
    const rake = r => rect(s * r - 0.28, s * r + 0.28, -1.34, -1.84);
    mass.loft(rake(11.65), rake(0), top, ridge + 0.14, silver, { cap: true, soffit: true });
    const c = s * 23.5;
    const light = r => rect(c - r, c + r, -7 + r, -45 - r);
    band(c - 4.56, c + 4.56, top, top + 0.69, -2.44, recess, -49.56);
    mass.loft(light(4.4), light(0.56), top + 0.69, top + 3.62, lancet, { cap: true });
    band(c - 0.7, c + 0.7, top + 3.58, top + 3.8, -6.3, silver, -45.7);
    for (let j = 0; j <= 16; j++) {
      const z = -7 - j * 38 / 16;
      const rib = r => rect(c - r, c + r, z + 0.08, z - 0.08);
      mass.loft(rib(4.48), rib(0.62), top + 0.69, top + 3.7, silver);
    }
    for (const end of [-7, -45]) {
      const hip = r => rect(c - 0.09, c + 0.09, end + r, end - r);
      mass.loft(hip(4.48), hip(0.62), top + 0.69, top + 3.7, silver);
    }
  }
  for (let i = 1; i < 20; i++) {
    const z = -1.68 - i * 2.52;
    const seam = r => rect(-r, r, z, z - 0.085);
    mass.loft(seam(11.48), seam(0.15), top, ridge + 0.06, windows[2]);
  }
}

// Only the return along Monticello and the two north faces are fully
// within the border. Use the actual joint of the two walls at the doors.
export function greenFront(batch, bricks, { ring, top }) {
  const { mass } = batch;
  const west = face(mass, ring[25], ring[26]);
  brickFace(bricks, ring[25], ring[26], top, masonry[0], 2.59);
  gallery(batch, west, 6, top);
  lawnWall(batch, bricks, ring[26], ring[27], top, true);
  lawnWall(batch, bricks, ring[27], ring[0], top, false);
  const entry = face(mass, ring[27], ring[0]);
  greenEntry(batch, bricks, entry, top);
  cinemaRoof(mass, entry, top);
}

// A tall glass-block bay above each arrival. The plaza-side door lines
// up with the diagonal walk. The vehicular bays face the mapped drives.
function portal(mass, bricks, f, l, r, top, drive, depth = 0) {
  const { point, panel, band } = f;
  const x = (l + r) / 2, w = (r - l) / 2;
  const h = top + 3.4;
  brickFace(bricks, point(l), point(r), h, masonry[0], 5.4);
  if (drive && depth) {
    // The drive disappears into the building behind the glass stair.
    band(l, r, 4.24, 5.4, 0.06, precast, -depth);
    band(l, r, 0, 0.04, 0, slate, -depth);
    for (const [a, b] of [[l, l + 1.18], [x - 0.39, x + 0.39], [r - 1.18, r]]) {
      band(a, b, 0, 4.24, -0.74, cornice, -depth);
    }
    for (const d of [1.2, 3.6, 5.8]) band(l, r, 3.84, 4.24, -d, slate, -d - 0.36);
  } else band(l, r, 0, 5.4, 0.06, precast, -depth);
  if (drive) {
    panel(l + 1.24, r - 1.24, 0, 4.8, slate, 0.099 - depth, FRONTAGE.tires);
    band(l + 1.24, r - 1.24, 3.94, 4.22, 0.38, recess);
    for (const t of [x - w * 0.51, x + w * 0.51]) panel(t - 0.83, t + 0.83, 3.74, 3.83, lintel, 0.14 - (depth ? 1.33 : 0));
  } else {
    shopWindows(f, x, 6.42, true);
    band(x - 3.5, x + 3.5, 3.44, 3.68, 1.92, patina);
  }
  for (const s of [-1, 1]) {
    const t = x + s * (w - 0.61);
    band(t - 0.59, t + 0.59, 0, 4.03, 0.2, lintel);
    band(t - 0.68, t + 0.68, 3.67, 4.03, 0.62, cornice);
  }
  arch(mass, f, x, w - 1.15, 4.03, 1.12, 0.65);
  band(l, r, 5.47, 5.83, 0.69, lintel);
  band(l, r, depth ? 5.4 : top, h, 0.01, masonry[0], -6.1);
  band(l + 2.32, r - 2.32, 5.83, h - 1.5, 0.26, lintel);
  glass(f, l + 2.65, r - 2.65, 7.33, h - 2.01, 10, 16, 0.26);
  band(l, r, h - 1.5, h - 0.48, 0.48, precast);
  pediment(mass, f, x, w + 0.08, h, 0.54, -6.17);
}

// Long opening shadows under the precast deck edges. Deep piers, pale
// rails and a slotted balustrade keep the levels distinct in raking light.
function deckRun(mass, f, l, r, top, depth = 0) {
  const { band, panel } = f;
  const n = Math.max(1, Math.round((r - l) / 10)), dx = (r - l) / n;
  const dy = top / 5;
  band(l, r, 0, 0.71, 0.14, cornice);
  for (let i = 0; i < 5; i++) {
    const y = dy * i;
    panel(l, r, y + 0.73, y + dy - 0.29, windows[2], 0.061 - depth, FRONTAGE.tires);
    if (depth) {
      band(l, r, y, y + 0.7, 0.09, cornice, -0.34);
      band(l, r, y + dy - 0.38, y + dy, 0.04, slate, -depth);
    }
    band(l, r, y + 0.65, y + 0.87, i ? 0.29 : 0.19, lintel);
    band(l, r, y + dy - 0.32, y + dy, 0.33, precast);
    panel(l, r, y + 1.14, y + 1.23, silver, 0.14);
  }
  for (let j = 0; j <= n; j++) {
    const a = Math.min(r - 0.8, Math.max(l, l + j * dx - 0.4));
    if (depth) band(a, a + 0.8, 0, top, -3.98, cornice, -4.81);
    band(a, a + 0.8, 0, 3.26, 0.21, lintel, -Math.min(depth, 0.78));
    band(a, a + 0.8, 3.26, top + 1.22, 0.57, lintel);
    band(a - 0.13, a + 0.93, top + 1.22, top + 1.51, 0.72, cornice, -0.35);
    if (j === n) break;
    // Ceiling lights and beams recede behind the open bays.
    for (let k = 0; k < 5; k++) {
      const mid = l + dx * (j + 0.5), y = (k + 1) * dy - (k === 4 ? 1.19 : 0.82);
      if (depth) {
        band(a, a + 0.8, y - 0.09, y + 0.52, 0, roofs[1], -depth);
        band(mid - 0.84, mid + 0.84, y + 0.28, y + 0.45, -3.23, lintel, -3.42);
        continue;
      }
      panel(mid - 0.84, mid + 0.84, y, y + 0.083, silver, 0.088);
      for (const t of [mid - dx * 0.29, mid + dx * 0.29]) {
        panel(t - 0.12, t + 0.12, y - 1.34, y + 0.32, recess, 0.08);
      }
    }
    const x = l + dx * (j + 0.5);
    arch(mass, f, x, dx / 2 - 0.39, top - 1.08, 0.75, 0.38);
    panel(x - dx / 2 + 0.4, x + dx / 2 - 0.4, top, top + 1.16, recess, 0.06);
    for (let k = 1; k < 20; k++) {
      const t = l + dx * (j + k / 20);
      panel(t - 0.11, t + 0.11, top, top + 1.16, lintel, 0.12);
    }
  }
  band(l, r, top + 1.12, top + 1.35, 0.52, lintel, -0.32);
}

export function northGarage(mass, bricks, { ring, top }) {
  // Pull the core back one bay along the two faces visible from the
  // lawn. The full slab above still carries the existing parking layout.
  const depth = 6.3;
  const core = [...ring.slice(0, 21), [15.2, 371.12], [14.29, 325.89], [81.1, 325.72]];
  mass.block(core, { top: top - 0.38, tone: masonry[4], edges: false });
  mass.block(ring, { base: top - 0.38, top, tone: cornice, roof: roofs[1], soffit: true });
  northDeck(mass, top);
  const side = (a, b) => face(mass, ring[a], ring[b]);
  const west = side(21, 23), north = side(23, 0);
  const east = side(5, 8);
  const end = side(8, 9);
  deckRun(mass, west, 0, west.length - 19.1, top, depth);
  portal(mass, bricks, west, west.length - 19.1, west.length - 6.4, top, false, depth);
  deckRun(mass, west, west.length - 6.4, west.length, top, depth);
  portal(mass, bricks, north, 0, 18.9, top, true, depth);
  deckRun(mass, north, 18.9, north.length, top, depth);
  const bank = side(1, 3);
  portal(mass, bricks, bank, 0, bank.length, top, false);
  for (const wall of [side(0, 1), side(3, 4)]) {
    wall.band(0, wall.length, 4.6, top + 3.36, 0.14, masonry[0], -0.21);
    wall.band(0, wall.length, top + 2.42, top + 3.36, 0.33, lintel, -0.33);
  }
  const long = side(4, 5);
  deckRun(mass, long, 0, long.length, top);
  portal(mass, bricks, east, 0, east.length, top, true);
  deckRun(mass, end, 0, end.length, top);
  // Keep the exposed edges of the roof legible behind the lower shops.
  for (const i of [9, 11, 13]) {
    const wall = side(i, i + 1);
    deckRun(mass, wall, 0, wall.length, top);
  }
}

// Flush entrance aprons. The mapped paths continue across the brick.
export function greenPaving({ brick, walks }) {
  brick.shape([[-66.4, 371.6], [-66.4, 367], [-39.5, 367], [-32.5, 359.84],
    [-23.5, 359.84], [-16.3, 367], [4.6, 367], [4.1, 341.1], [-1.6, 335.4],
    [-1.6, 328.5], [3.1, 323.8], [8.3, 323.8], [9, 371.3]]);
  walks.ribbon([[-66, 367.6], [5.2, 367.6], [4.7, 339.3]], 0.42, false);
  brick.shape([[78, 319.6], [78, 310], [81.5, 307.5], [92, 307.5], [95.5, 310], [95.5, 319.4]]);
  walks.ribbon([[86.8, 305], [86.8, 314]], 3.85, false);
}

// Market Street side of the anchor store, seen across the Rotunda.
// Carry the tall salmon masonry screens and limestone piers around
// the stepped plan. The unseen southern wing keeps its original mass.
export function marketFront(mass, bricks, { ring, top }) {
  const high = 15.8;
  const roof = [...ring.slice(5, 15), [233.9, 420], [233.9, 371.3]];
  mass.block(roof, { base: top, top: high, tone: brick[0], roof: roofs[1] });
  for (let i = 5; i <= 13; i++) {
    const f = face(mass, ring[i], ring[i + 1]), { length: w, band, panel } = f;
    brickFace(bricks, ring[i], ring[i + 1], high, brick[0]);
    band(0, w, 0, 1.05, 0.13, cornice);
    band(0, w, high - 0.62, high, 0.43, lintel, -0.21);
    band(0, w, high, high + 0.33, 0.65, precast, -0.32);
    if (w < 3) continue;
    const door = i === 10;
    const n = Math.max(1, Math.round(w / 7.7)), dx = w / n;
    for (let j = 0; j <= n; j++) {
      const t = 0.46 + j * (w - 0.92) / n;
      band(t - 0.46, t + 0.46, 0, high - 0.62, 0.22, precast);
      band(t - 0.65, t + 0.65, high - 1.27, high - 0.62, 0.56, lintel);
      if (j === n || door) continue;
      const mid = (j + 0.5) * dx, half = dx * 0.27;
      panel(mid - half, mid + half, 1.1, 7.95, masonry[1], 0.051);
      arch(mass, f, mid, half, 7.12, 0.83, 0.36);
      for (const side of [-1, 1]) {
        const u = mid + side * (half + 0.12);
        band(u - 0.12, u + 0.12, 1.05, 7.12, 0.19, lintel);
      }
      panel(mid - 0.82, mid + 0.82, 11.16, 12.92, masonry[2], 0.05);
      panel(mid - 0.7, mid + 0.7, 11.16, 12.64, masonry[1], 0.083);
    }
    if (door) {
      shopWindows(f, w / 2, 7.18, true);
      glass(f, 1.55, w - 1.55, 4.15, high - 1.42, 6, 9);
      band(0.91, w - 0.91, 3.64, 4.14, 2.51, patina);
      band(-0.14, w + 0.14, high + 0.33, high + 1.68, 0.55, lintel, -8.37);
    }
  }
}
