import { FRONTAGE } from '../materials.js';
import { STREET } from './Podium.js';
import { around, brickFace, face, lights, windowBay } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { lintel, cornice, precast, masonry, roofs, slate, recess, silver, patina, lancet } = FRONTAGE;
const shoulder = 13.21, roof = 17.64, belt = 4.97, floor = 4.12;
const brick = masonry[1];

// Thin horizontal rails divide the green glass. Space them evenly
// through the taller corner windows and shorter laboratory lights.
function ribbon(glass, f, l, r, bottom, top, depth, count) {
  const { point, panel, band } = f;
  const pitch = (r - l) / count;
  panel(l, r, bottom, top, recess, depth);
  for (let i = 0; i < count; i++) {
    const x = l + pitch * i;
    glass.panel(point(x + 0.035), point(x + pitch - 0.035), bottom + 0.04, top - 0.04,
      i % 3 ? lancet : slate, depth + 0.028, i % 2 ? patina : FRONTAGE.officeGlass[1]);
  }
  const rows = Math.round((top - bottom) / 0.76);
  for (let i = 1; i < rows; i++) {
    const y = bottom + i * (top - bottom) / rows;
    panel(l, r, y - 0.03, y + 0.03, silver, depth + 0.055);
  }
  band(l, r, bottom - 0.1, bottom, depth + 0.14, lintel, depth - 0.04);
  band(l, r, top, top + 0.16, depth + 0.16, lintel, depth - 0.04);
}

// Brackets flare out under the thin plate roof. Repeat the same
// construction on the entrance brow and the cantilever over the turn.
function brackets(mass, f, left, right, y, depth, count) {
  for (let i = 0; i < count; i++) {
    const x = left + (right - left) * i / (count - 1);
    const section = d => f.rect(x - 0.087, x + 0.087, d, -0.03);
    mass.loft(section(0.19), section(depth), y - 0.73, y, cornice, { soffit: true });
  }
}

// Three wrapped steps between the south wall and the campus walk.
// The tread edges supply the height on all three approaches, including
// the sides where the walk turns behind the tower.
function landing(mass, entry, shadows) {
  const { point, rect, band } = entry;
  const [x, z] = point(0), [u, v] = point(1);
  const dx = u - x, dz = v - z;
  const turn = Math.atan2(-dz, dx);
  const steps = [];
  for (let i = 0; i < 3; i++) {
    const left = 0.14 + i * 0.39, right = 6.55 - i * 0.39;
    const d = 4.24 - i * 0.39, y = (i + 1) * 0.15;
    const stone = rect(left, right, d, -0.1);
    mass.block(stone, { base: y - 0.15, top: y - 0.043, tone: cornice, edges: false });
    mass.loft(stone, rect(left + 0.022, right - 0.022, d - 0.022, -0.1),
      y - 0.043, y, lintel, { cap: true });
    steps.unshift({ left, right, d, y });
  }
  const [px, pz] = point(3.35, 2.06);
  shadows.pad(px, STREET, pz, 6.38, 4.22, turn, 0.56);
  band(0.92, 5.77, 0.398, 0.45, -0.09, cornice, -1.54);
  return {
    groundAt(a, b) {
      if (a < -187 || a > -179 || b < 393 || b > 399) return;
      const t = (a - x) * dx + (b - z) * dz;
      const out = (a - x) * dz - (b - z) * dx;
      if (out < -0.1) return;
      for (const step of steps) {
        if (t >= step.left && t <= step.right && out <= step.d) return STREET + step.y;
      }
    },
  };
}

// Brick piers carry the stair tower above two superimposed canopies.
// The recessed doors stop inside the original building footprint.
function entrance(mass, bricks, glass, decks, entry) {
  const { band, point, rect, length: w } = entry;
  const lobby = face(mass, point(0.92, -1.54), point(5.77, -1.54));
  lights(glass, lobby, 0, lobby.length, 0.45, 4.49, 5, slate);
  lobby.band(0, lobby.length, 2.76, 2.92, 0.18, silver);
  for (const [l, r] of [[0, 0.92], [5.77, w]]) {
    band(l, r, 0, 4.58, 0.12, lintel, -1.54);
    band(l, r, 0, 0.51, 0.17, cornice);
    brackets(mass, entry, l + 0.19, r - 0.19, 4.58, 1.69, 2);
  }
  // Stone linings clear the recessed structural faces on both sides.
  for (const t of [0.92, 5.67]) band(t, t + 0.1, 0.45, 4.58, 0.08, cornice, -1.54);
  for (let i = 1; i < 5; i++) {
    const x = i * lobby.length / 5;
    lobby.band(x - 0.043, x + 0.043, 0.45, 2.76, 0.15, patina);
  }
  lobby.band(0, lobby.length, 0.45, 0.69, 0.16, slate);
  for (const x of [1.87, 2.98]) lobby.band(x - 0.06, x + 0.06, 1.27, 1.94, 0.21, silver);
  band(0.64, 6.06, 2.98, 3.18, 1.23, cornice, -1.54);
  band(0.56, 6.14, 3.18, 3.26, 1.27, silver, -1.54);
  band(-0.82, w + 0.21, 4.58, 4.85, 2.04, lintel, -1.54);
  band(-0.87, w + 0.26, 4.85, belt, 2.11, silver, -1.54);
  for (const [l, r] of [[0, 1.52], [5.98, w]]) {
    band(l, r, belt, roof, 0.24, brick);
    brickFace(bricks, point(l, 0.24), point(r, 0.24), roof, brick, belt, {});
  }
  for (let j = 0; j < 3; j++) {
    const y = belt + j * floor;
    ribbon(glass, entry, 1.53, 5.97, y + 0.29, y + 3.27, 0.05, 4);
    band(1.52, 5.98, y + 3.43, y + floor, 0.16, precast);
    band(0, w, y + 0.03, y + 0.19, 0.31, lintel);
  }
  const tower = rect(0, w, 0.21, -8.81);
  mass.block(tower, { base: roof - 0.31, top: 22.56, tone: lintel });
  around(mass, tower, (f, i) => {
    const mid = f.length / 2;
    for (const t of i % 2 ? [mid] : [mid - 1.36, mid, mid + 1.36]) {
      f.panel(t - 0.32, t + 0.32, 18.11, 21.28, slate, 0.036, lancet);
      f.band(t - 0.39, t + 0.39, 18.01, 18.13, 0.16, cornice);
    }
    brackets(mass, f, 0.42, f.length - 0.42, 22.56, 1.14, 6);
  });
  const cap = rect(-1.34, w + 1.34, 1.55, -10.15);
  mass.block(cap, { base: 22.56, top: 22.83, tone: lintel, soffit: true });
  roofSheets(decks, cap, 22.86, 0);
}

// Three wide laboratory bays face the green. The upper floor sits
// behind the brick blades, under three separate metal sunshades.
function labs(mass, glass, bricks, court) {
  const { length, point, band } = court;
  const pitch = length / 3;
  const upper = face(mass, point(0, -1.16), point(length, -1.16));
  band(0, length, 0, belt, 0.08, precast);
  for (let i = 0; i <= 3; i++) {
    const x = pitch * i;
    const l = Math.max(0, x - 0.91), r = Math.min(x + 0.91, length);
    band(l, r, belt, roof, 0.27, brick, -1.19);
    brickFace(bricks, point(l, 0.27), point(r, 0.27), roof, brick, belt, {});
    band(l, r, roof, roof + 0.21, 0.39, lintel, -1.31);
    if (i === 3) continue;
    const end = x + pitch - 0.91;
    ribbon(glass, court, r, end, 0.26, 3.68, 0.13, 6);
    band(r, end, 3.85, 4.07, 0.82, silver);
    for (let k = 0; k < 2; k++) {
      const y = belt + floor * k;
      ribbon(glass, court, r, end, y + 0.32, y + 3.24, 0.06, 6);
    }
    ribbon(glass, upper, r, end, shoulder + 0.29, roof - 0.48, 0.05, 6);
    band(r, end, roof - 0.31, roof - 0.12, 0.85, slate, -1.19);
    band(r, end, roof - 0.12, roof + 0.08, 0.93, silver, -1.19);
  }
  for (let j = 0; j < 3; j++) {
    const y = belt + floor * j;
    band(0, length, y + 0.03, y + 0.19, 0.34, lintel, -1.19);
  }
}

export function andrews(mass, bricks, glass, decks, { ring }, shadows) {
  // Only the two upper volumes bridge the recess behind the doors.
  const entry = face(mass, ring[12], ring[0]);
  const court = face(mass, ring[1], ring[2]);
  const door = [entry.point(0.92), entry.point(0.92, -1.54), entry.point(5.77, -1.54), entry.point(5.77)];
  mass.block([...ring, ...door], { top: belt, tone: brick });
  mass.block(ring, { base: belt, top: shoulder, tone: brick, roof: roofs[2] });
  const upper = [ring[0], court.point(0, -1.16), court.point(court.length, -1.16), ...ring.slice(3)];
  mass.block(upper, { base: shoulder, top: roof, tone: brick, roof: roofs[1] });
  roofSheets(decks, upper, roof + 0.035, 1);
  entrance(mass, bricks, glass, decks, entry);
  labs(mass, glass, bricks, court);
  around(mass, ring, (wall, i) => {
    const { point, length: w, band } = wall;
    if (i === 12) return;
    if (i !== 6) {
      const [x, z] = point(w / 2), [u, v] = point(0);
      shadows.pad(x, STREET, z, w, 0.21, Math.atan2(v - z, x - u), 1.62, 0.45);
    }
    if (i === 1) {
      brickFace(bricks, ring[1], ring[2], shoulder, brick, belt);
      return;
    }
    const corner = i === 9 || i === 10;
    // Continuous glass wraps the chamfered projection beside the tower.
    if (corner) {
      for (let j = 0; j < 4; j++) {
        const y = j ? belt + (j - 1) * floor : 0;
        band(0, w, y, y + 0.24, 0.13, lintel);
        ribbon(glass, wall, 0.04, w - 0.04, y + 0.27, y + (j ? 3.38 : 3.91), 0.051, 3);
        band(0, w, y + (j ? 3.54 : 4.07), y + (j ? floor : belt), 0.08, j ? brick : precast);
      }
      brackets(mass, wall, 0.26, w - 0.26, roof, 1.01, 4);
      band(-0.85, w + 0.85, roof, roof + 0.27, 1.27, lintel, -0.44);
      return;
    }
    brickFace(bricks, point(0), point(w), roof, brick);
    band(0, w, 0, 0.55, 0.09, cornice);
    band(0, w, roof - 0.19, roof + 0.16, 0.27, lintel, -0.32);
    if (i === 6) return; // party wall above the lower shops
    for (let j = 0; j < 3; j++) {
      const y = belt + floor * j;
      band(0, w, y + 0.03, y + 0.19, 0.16, lintel);
    }
    if (i === 3 || w < 4) {
      band(0, w, 0, belt, 0.075, precast);
      if (i === 3) {
        const mid = w / 2;
        lights(glass, face(mass, point(0, 0.08), point(w, 0.08)), mid - 1.53, mid + 1.53, 0.04, 3.38, 3, slate);
        band(mid - 1.81, mid + 1.81, 3.39, 3.63, 1.41, silver);
        for (let j = 0; j < 3; j++) {
          ribbon(glass, wall, mid - 0.74, mid + 0.74, belt + floor * j + 0.6, belt + floor * j + 3.42, 0.04, 2);
        }
      }
      return;
    }
    const n = i === 7 ? 3 : Math.max(1, Math.round(w / 5.65)), dx = w / n;
    for (let j = 0; j < n; j++) {
      const x = dx * (j + 0.5);
      if (i === 7 || i === 0) {
        band(j * dx, j * dx + dx, 0, belt, 0.062, precast);
        ribbon(glass, wall, x - dx * 0.37, x + dx * 0.37, 0.32, 3.94, 0.11, 4);
      } else windowBay(wall, x, dx * 0.63, 1.01, 2.83, j, 0, 3);
      for (let k = 0; k < 3; k++) {
        const y = belt + k * floor + 0.52;
        const span = dx * (k === 2 ? 0.2 : 0.265);
        ribbon(glass, wall, x - span, x + span, y, y + 2.81, 0.05, 3);
      }
    }
  });
  plantRoof(mass, face(mass, ring[7], ring[8]));
  return landing(mass, entry, shadows);
}

function plantRoof(mass, east) {
  const plant = east.rect(4.14, 12.67, -15.7, -33.4);
  mass.block(plant, { base: roof, top: roof + 1.82, tone: recess, roof: roofs[0] });
  around(mass, plant, ({ band, length }) => {
    for (let i = 0; i < 6; i++) band(0, length, roof + 0.17 + 0.26 * i, roof + 0.3 + 0.26 * i, 0.12, silver);
    band(-0.19, length + 0.19, roof + 1.82, roof + 2, 0.19, cornice, -0.19);
  });
  // Separate the two ventilation banks with a clear maintenance aisle.
  for (const d of [-19.86, -29.19]) {
    const base = east.rect(5.26, 11.55, d + 2.36, d - 2.36);
    mass.block(base, { base: roof + 1.82, top: roof + 2.43, tone: silver, roof: recess, edges: false });
    for (const x of [6.91, 9.93]) {
      const rim = r => Array.from({ length: 16 }, (_, i) =>
        east.point(x + r * Math.cos(i * Math.PI / 8), d - r * Math.sin(i * Math.PI / 8)));
      mass.block(rim(1.32), { base: roof + 2.43, top: roof + 2.68, tone: cornice, edges: false });
      mass.block(rim(1.14), { base: roof + 2.68, top: roof + 2.71, tone: slate, edges: false });
    }
  }
}
