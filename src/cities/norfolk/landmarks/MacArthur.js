import { PlaneGeometry } from 'three';
import { northDeck } from '../props/Parking.js';
import { casting, roofSheets } from './parts.js';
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

// The atrium runs back from the lawn in stepped sections. Each section
// has a shallow metal skirt, two strips of sloped lights and a ridge cap.
// End the last section just inside the south edge of the walkable map.
function cinemaRoof(mass, { band, rect, point }, top) {
  const half = 9.76;
  band(-half, half, top, top + 1.08, -1.82, masonry[2], -57);
  for (let i = 0; i < 5; i++) {
    const a = -1.82 - i * 11, b = a - 11.07;
    const eave = top + 1.02 + [0, 0.61, 1.39, 0.61, 0][i];
    const ridge = eave + 5.31;
    const gable = r => rect(-r, r, a, b);
    if (i > 0 && i < 4) band(-half, half, top + 1.05, eave, a, masonry[0], b);
    mass.loft(gable(half), gable(0.11), eave, ridge, i ? patina : slate, { cap: true });
    band(-0.24, 0.24, ridge, ridge + 0.13, a + 0.14, silver, b - 0.14);
    for (const s of [-1, 1]) {
      // Form a watertight sloping strip between two offsets from the ridge.
      const strip = (outer, inner, front, back, lift, tone) => {
        const section = r => rect(s * r - 0.085, s * r + 0.085, front, back);
        const height = r => ridge - (r - 0.11) * (ridge - eave) / (half - 0.11) + lift;
        mass.loft(section(outer), section(inner), height(outer), height(inner), tone, { cap: true });
      };
      strip(half, 0.13, a + 0.14, a - 0.19, 0.14, lintel);
      strip(half, 0.13, b + 0.19, b - 0.14, 0.14, cornice);
      for (let j = 0; j < 8; j++) {
        const z = a - 0.22 - j * 1.328;
        strip(4.72, 0.26, z, z - 1.29, 0.09, FRONTAGE.officeGlass[(j + i) % 4]);
        strip(half, 0.21, z + 0.04, z - 0.048, 0.19, silver);
      }
      for (const r of [2.18, 4.72]) strip(r + 0.1, r - 0.1, a, b, 0.19, silver);
    }
  }

  // Separate radial lanterns sit over the two flanking roof fields.
  for (const x of [-23, 23]) {
    for (const z of [-13, -32]) {
      const octagon = r => Array.from({ length: 8 }, (_, j) => {
        const t = j * Math.PI / 4;
        return point(x + r * Math.cos(t), z - r * Math.sin(t));
      });
      mass.block(octagon(3.96), { base: top, top: top + 0.51, tone: precast, edges: false });
      const base = octagon(3.84), crown = octagon(0.57);
      mass.loft(base, crown, top + 0.51, top + 2.48, lancet, { cap: true });
      for (let j = 0; j < 8; j++) {
        const rib = ([u, v]) => [[u - 0.1, v - 0.1], [u + 0.1, v - 0.1], [u + 0.1, v + 0.1], [u - 0.1, v + 0.1]];
        mass.loft(rib(base[j]), rib(crown[j]), top + 0.62, top + 2.59, silver);
      }
      mass.block(octagon(0.7), { base: top + 2.47, top: top + 2.7, tone: silver, edges: false });
    }
  }
}

// The broad plant roof meets the north deck parapet. Group the
// air handlers in pairs along the roof joints and leave service aisles.
function plantRoof(mass, { band, length }, top) {
  band(0, length, top, top + 0.63, 0, precast, -0.54);
  band(0, length, top + 0.63, top + 0.74, 0.12, lintel, -0.61);
  for (let i = 0; i < 3; i++) {
    const x = length * (i + 0.5) / 3;
    if (i) band(x - length / 6, x - length / 6 + 0.31, top, top + 0.22, -0.48, cornice, -54);
    for (const z of [-10.2, -38.4]) {
      const n = i % 2 ? 1 : 2;
      for (let j = 0; j < n; j++) {
        const t = x + (j - (n - 1) / 2) * 5.16;
        const d = i % 2 ? 3.84 : 8.66;
        band(t - 1.86, t + 1.86, top, top + 0.34, z, slate, z - d);
        band(t - 1.68, t + 1.68, top + 0.34, top + 2.04, z - 0.21, precast, z - d + 0.21);
        band(t - 1.72, t + 1.72, top + 2.04, top + 2.18, z - 0.17, lintel, z - d + 0.17);
        for (const offset of [-0.72, 0.72]) {
          band(t + offset - 0.51, t + offset + 0.51, top + 2.18, top + 2.24, z - 0.76, recess, z - 2.13);
        }
      }
    }
  }
}

// Only the return along Monticello and the two north faces are fully
// within the border. Use the actual joint of the two walls at the doors.
export function greenFront(batch, bricks, { ring, top }, decks) {
  const { mass } = batch;
  const west = face(mass, ring[25], ring[26]);
  brickFace(bricks, ring[25], ring[26], top, masonry[0], 2.59);
  gallery(batch, west, 6, top);
  lawnWall(batch, bricks, ring[26], ring[27], top, true);
  lawnWall(batch, bricks, ring[27], ring[0], top, false);
  const entry = face(mass, ring[27], ring[0]);
  greenEntry(batch, bricks, entry, top);
  // Stop the membrane at the transverse roof joint inside the map.
  const south = [[189.86, 426.7], [-67.1, 426.7]];
  roofSheets(decks, [...ring.slice(23), ...ring.slice(0, 8), ...south], top + 0.052, 3);
  const joint = face(mass, ...south);
  joint.band(0, joint.length, top, top + 0.24, 0, cornice, -0.39);
  cinemaRoof(mass, entry, top);
  plantRoof(mass, face(mass, ring[0], ring[2]), top);
  plantRoof(mass, face(mass, ring[5], ring[7]), top);
}

// The two paths reach the doors at the edge of the mapped footprint.
// Recess the vestibule, jambs and glazing into the first structural bay.
function lobby(mass, bricks, f, l, r, top, bank) {
  const { point, rect, band } = f;
  const x = (l + r) / 2, half = (r - l) / 2;
  const h = top + (bank ? 1.36 : 0.82);
  const back = bank ? -5.92 : -6.27;
  band(l, r, 0, 0.03, 0, precast, back);
  band(l, r, 0, 4.32, -1.76, recess, back);
  const doors = face(mass, point(l, -1.76), point(r, -1.76));
  shopWindows(doors, half, 6.28, true);
  for (const s of [-1, 1]) {
    const a = x + s * 3.17, b = x + s * half;
    band(Math.min(a, b), Math.max(a, b), 0, 4.38, 0.08, precast, -1.8);
    for (const y of [0, 0.62, 1.45, 2.28, 3.11]) {
      band(Math.min(a, b), Math.max(a, b), y, y + (y ? 0.79 : 0.58), 0.16, y ? lintel : cornice);
    }
  }
  band(l, r, 4.24, h, 0, masonry[0], back);
  brickFace(bricks, point(l), point(r), h, masonry[0], 4.24);
  band(l, r, 4.09, 4.62, 0.47, cornice, -1.8);
  mass.loft(rect(x - 3.54, x + 3.54, 2.22, -0.12), rect(x - 3.54, x + 3.54, 0.2, -0.12),
    3.29, 4.12, patina, { cap: true, soffit: true });
  band(x - 3.54, x + 3.54, 3.09, 3.3, 2.22, lancet, 2.09);

  // A pale glass-block stair with recessed landings and stone reveals.
  const span = bank ? 3.1 : 3.45;
  band(x - span - 0.43, x + span + 0.43, 4.62, h - 0.72, 0.24, lintel);
  const pitch = (h - 6.32) / 3;
  for (let i = 0; i < 3; i++) {
    const y = 5.18 + i * pitch;
    glass(f, x - span, x + span, y, y + pitch - 0.34, 10, 6, 0.24);
    band(x - span - 0.18, x + span + 0.18, y - 0.2, y, 0.51, precast);
    for (const side of [l, r - 0.66]) band(side, side + 0.66, y - 0.14, y + 0.02, 0.21, precast);
  }
  band(l - 0.14, r + 0.14, h - 0.74, h - 0.19, 0.48, lintel, back);
  band(l - 0.28, r + 0.28, h - 0.19, h, 0.65, cornice, back - 0.12);
  if (bank) {
    const eave = d => rect(l - 0.31 + d, r + 0.31 - d, 0.72 - d, back - 0.21 + d);
    mass.loft(eave(0), eave(3.36), h, h + 2.21, patina, { cap: true });
  } else {
    // The lift overrun on the Green is low and flat behind the coping.
    band(l + 1.58, r - 1.58, h, h + 0.98, -0.86, precast, back + 0.92);
    band(l + 1.43, r - 1.43, h + 0.98, h + 1.13, -0.71, slate, back + 0.76);
  }
}

// Keep the open drive under a deep arched lintel. The two lanes and
// centre pier line up with the flare in the approach from Freemason.
function driveEntry(mass, bricks, f, width, top, depth) {
  const { band, panel, point } = f;
  const x = width / 2, half = depth ? 5.99 : x - 1.21;
  const left = x - half, right = x + half;
  if (depth) {
    band(left, right, 0, 0.031, 0, roofs[1], -depth);
    band(left, right, 0, 4.91, -depth + 0.15, FRONTAGE.tires, -depth);
    band(x - 0.33, x + 0.33, 0, 4.45, -0.83, cornice, -depth);
    for (const d of [0.96, 3.18, 5.56]) {
      band(left, right, 3.89, 4.47, -d, slate, -d - 0.35);
      for (const t of [x - 3, x + 3]) band(t - 0.86, t + 0.86, 3.8, 3.89, -d, lintel, -d - 0.31);
    }
  } else {
    band(left, right, 0, 4.48, 0, recess, -0.42);
    panel(left, right, 0, 4.48, windows[2], 0.12, FRONTAGE.tires);
  }
  for (const [a, b] of [[0, left], [right, width]]) {
    band(a, b, 0, 4.91, 0.12, precast, -depth);
    band(a, b, 0, 0.62, 0.19, cornice);
    band(a, b, 3.44, 3.8, 0.5, lintel);
  }
  band(0, width, 4.42, 5.21, 0.08, precast, -depth);
  arch(mass, f, x, half, 3.8, 0.79, 0.54);
  band(left, right, 3.49, 3.78, 0.36, bronze);
  band(0, width, 5.16, 5.57, 0.61, lintel, -0.18);
  // The flat parapet turns onto the plaza. A stepped brick surround
  // frames the shorter window above the broad stone spandrel.
  const h = top + 1.22;
  band(0, width, 5.21, h, 0, masonry[0], -Math.max(depth, 0.4));
  brickFace(bricks, point(0), point(width), h, masonry[0], 5.57);
  const span = Math.min(x - 2.26, 4.25);
  band(x - span - 0.49, x + span + 0.49, 5.57, h - 0.87, 0.28, lintel);
  band(x - span, x + span, 5.91, 9.03, 0.33, precast);
  glass(f, x - span, x + span, 9.42, h - 1.32, 12, 12, 0.28);
  for (const s of [-1, 1]) {
    const outer = x + s * (x - 0.61);
    const inner = x + s * (x - 1.62);
    const edge = t => f.rect(t - 0.57, t + 0.57, 0.29, -0.07);
    band(outer - 0.57, outer + 0.57, 5.57, 10.1, 0.29, masonry[1]);
    mass.loft(edge(outer), edge(inner), 10.1, 11.42, masonry[1]);
    band(inner - 0.57, inner + 0.57, 11.42, h - 0.84, 0.29, masonry[1]);
  }
  band(0, width, h - 0.85, h - 0.23, 0.42, precast, -0.41);
  band(-0.08, width + 0.08, h - 0.23, h, 0.62, lintel, -0.53);
}

// Long opening shadows under the precast deck edges. Deep piers, pale
// rails and a slotted balustrade keep the levels distinct in raking light.
function deckRun(mass, f, l, r, top, depth = 0) {
  const { band, panel } = f;
  const n = Math.max(1, Math.round((r - l) / 10)), dx = (r - l) / n;
  // Taller entry level, four shallower parking floors above it.
  const floor = i => i ? 4.64 + (i - 1) * (top - 4.64) / 4 : 0;
  band(l, r, 0, 0.71, 0.14, cornice);
  for (let i = 0; i < 5; i++) {
    const y = floor(i), dy = floor(i + 1) - y;
    panel(l, r, y + 0.73, y + dy - 0.29, windows[2], 0.14 - depth, FRONTAGE.tires);
    if (depth) {
      band(l, r, y, y + 0.7, 0.09, precast, -0.34);
      band(l, r, y, y + 0.08, 0, roofs[1], -depth);
      band(l, r, y + dy - 0.38, y + dy, 0.04, slate, -depth);
    }
    band(l, r, y + 0.65, y + 0.87, i ? 0.29 : 0.19, lintel);
    band(l, r, y + dy - 0.32, y + dy, 0.33, precast);
    panel(l, r, y + 1.14, y + 1.23, silver, 0.14);
  }
  for (let j = 0; j <= n; j++) {
    const a = Math.min(r - 0.8, Math.max(l, l + j * dx - 0.4));
    if (depth) {
      band(a, a + 0.8, 0, top, -3.98, cornice, -4.81);
      band(a, a + 0.8, 3.26, top, 0, precast, -0.78);
    }
    band(a, a + 0.8, 0, 3.26, 0.21, lintel, -Math.min(depth, 0.78));
    band(a, a + 0.8, 3.26, top + 1.22, 0.57, lintel);
    band(a - 0.13, a + 0.93, top + 1.22, top + 1.51, 0.72, cornice, -0.35);
    if (j === n) break;
    // Ceiling lights and beams recede behind the open bays.
    for (let k = 0; k < 5; k++) {
      const mid = l + dx * (j + 0.5), y = floor(k + 1) - (k === 4 ? 1.19 : 0.82);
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
    // The grille is open to the sky and upper deck from either side.
    band(x - dx / 2, x + dx / 2, top, top + 0.24, 0.26, precast, -0.25);
    for (let k = 1; k < 20; k++) {
      const t = l + dx * (j + k / 20);
      // A pair of facing blades leaves actual gaps in the balustrade.
      panel(t - 0.11, t + 0.11, top + 0.24, top + 1.12, lintel, 0.15);
      panel(t + 0.11, t - 0.11, top + 0.24, top + 1.12, precast, -0.15);
    }
  }
  band(l, r, top + 1.12, top + 1.35, 0.52, lintel, -0.32);
}

export function northGarage(mass, bricks, { ring, top }) {
  const side = (a, b) => face(mass, ring[a], ring[b]);
  const west = side(21, 23), north = side(23, 0), bank = side(1, 3);
  const long = side(4, 5), east = side(5, 8), end = side(8, 9);
  // Carry the recess through to the eastern ramp. Keep the mapped
  // outline for the upper slab and the entire pedestrian boundary.
  const depth = 6.3;
  const core = [long.point(0, -depth), long.point(long.length, -depth),
    ...ring.slice(8, 21), west.point(0, -depth), west.point(west.length - depth, -depth),
    north.point(north.length, -depth)];
  mass.block(core, { top: top - 0.38, tone: recess, edges: false });
  mass.block(ring, { base: top - 0.38, top, tone: cornice, roof: roofs[3], soffit: true });
  northDeck(mass, top);

  const corner = west.length - 6.4;
  deckRun(mass, west, 0, corner - 12.7, top, depth);
  lobby(mass, bricks, west, corner - 12.7, corner, top, false);
  west.band(corner, west.length, 0, 5.57, 0.1, precast, -1.1);
  for (let i = 0; i < 6; i++) {
    const y = 0.62 + i * 0.75;
    west.band(corner, west.length, y, y + 0.71, 0.16, lintel);
  }
  west.band(corner, west.length, 5.14, 5.57, 0.51, lintel);
  west.band(corner, west.length, 5.57, top + 0.4, 0.12, masonry[0], -0.44);
  for (const y of [8.92, 12.97, 17.02]) {
    west.band(corner + 0.56, west.length - 0.56, y - 2.38, y, 0.24, masonry[2]);
    glass(west, corner + 0.74, west.length - 0.74, y - 2.21, y - 0.16, 7, 3, 0.24);
    west.band(corner + 0.42, west.length - 0.42, y - 2.56, y - 2.38, 0.38, precast);
  }
  brickFace(bricks, west.point(corner, 0.14), west.point(west.length, 0.14), top + 0.4, masonry[0], 5.57);
  west.band(corner, west.length, top + 0.37, top + 1.22, 0.53, lintel, -0.42);
  driveEntry(mass, bricks, north, 18.9, top, depth);
  deckRun(mass, north, 18.9, north.length, top, depth);
  lobby(mass, bricks, bank, 0, bank.length, top, true);
  for (const wall of [side(0, 1), side(3, 4)]) {
    wall.band(0, wall.length, 0, top + 0.62, 0.015, precast, -0.23);
    wall.band(0, wall.length, 4.09, 4.62, 0.38, cornice);
    for (const y of [5.18, 9.2, 13.22]) {
      glass(wall, 1.2, wall.length - 1.2, y, y + 3.25, 5, 5, 0.06);
      wall.band(1, wall.length - 1, y - 0.19, y, 0.27, precast);
    }
    brickFace(bricks, wall.point(0, 0.02), wall.point(wall.length, 0.02), top + 0.62, masonry[0], 4.42);
    wall.band(0, wall.length, top + 0.62, top + 1.36, 0.34, lintel, -0.32);
  }
  deckRun(mass, long, 0, long.length, top, depth);
  driveEntry(mass, bricks, east, east.length, top, 0);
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
