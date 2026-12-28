import { monticelloArcade } from './MonticelloArcade.js';
import { virginiaCorner } from './GranbyVirginia.js';
import { savoyBlock } from './GranbySavoy.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { bar, doors, fanlight } from './NorthTrim.js';

const { masonry, precast, lintel, cornice, roofs, slate, recess, silver, bronze, officeGlass } = FRONTAGE;

// Granby at City Hall. Use the developer's elevations for the three
// glazed bays, tall granite base and the two diamond grilles. Recess
// the entrance and all five risers inside the mapped building line.
function portico(mass, glass, front, pitch) {
  const l = 3 * pitch, r = 6 * pitch, mid = (l + r) / 2;
  const back = 2.45;
  const f = face(mass, front.point(l, -back), front.point(r, -back));
  for (let j = 0; j < 3; j++) {
    const a = j * pitch, x = a + pitch / 2;
    lights(glass, f, a + 0.48, a + pitch - 0.48, 0.8, 8.26, 4, silver, j);
    for (const y of [3.52, 4.77, 6.38]) f.band(a, a + pitch, y, y + 0.074, 0.125, silver);
    if (j === 1) {
      const raised = draw => (l, r, y, h, ...args) => draw(l, r, y + 0.8, h + 0.8, ...args);
      doors({ band: raised(f.band), panel: raised(f.panel) }, x, 1.58, silver, 2.48);
    } else for (const sign of [-1, 1]) {
      bar(mass, f, x, 7.73, x + sign * 1.2, 6.42, 0.096, 0.16, lintel);
      bar(mass, f, x, 5.11, x + sign * 1.2, 6.42, 0.096, 0.16, lintel);
    }
  }
  const { band } = front;
  for (const [a, b] of [[l, mid - 2.8], [mid + 2.8, r]]) {
    band(a, b, 0, 1.12, 0.16, FRONTAGE.tires, -back);
    band(a, b, 1.12, 1.24, 0.21, slate, -back);
  }
  for (let i = 0; i < 5; i++) {
    band(mid - 2.8, mid + 2.8, 0, 0.16 * (i + 1), -i * 0.32, slate, i < 4 ? -(i + 1) * 0.32 : -back);
  }
  for (let i = 0; i <= 3; i++) {
    const x = l + i * pitch;
    band(x - 0.64, x + 0.64, 0, 1.52, 0.22, FRONTAGE.tires, -back);
    band(x - 0.55, x + 0.55, 1.52, 4.01, 0.17, precast, -back);
    band(x - 0.55, x + 0.55, 4.01, 8.3, 0.49, lintel, -back);
  }
  band(l - 0.56, r + 0.56, 3.61, 4.01, 2.48, slate, -back);
  band(l - 0.56, r + 0.56, 4.01, 4.1, 2.54, silver, -back);
  band(l - 0.57, r + 0.57, 8.26, 9.51, 0.68, precast, -back);
  band(l - 0.72, r + 0.72, 9.51, 9.82, 0.84, lintel);
}

// The seven enclosed deck levels have shallower openings than the
// twelve floors above. Keep the vertical lights continuous across the
// upper spandrels, interrupted only by the two projecting string courses.
function towerFace(glass, formwork, f, levels, bays, centre, attic = false) {
  const { length: w, point, panel, band } = f;
  const pitch = w / bays, left = (bays - centre) / 2;
  const bottom = levels[0], top = levels.at(-1);
  brickFace(formwork, point(0), point(w), top, FRONTAGE.exchangeStone, bottom, { scale: 1.8 });
  for (let j = 0; j < bays; j++) {
    const a = j * pitch, b = a + pitch;
    const tall = j >= left && j < left + centre;
    const edge = !attic && (j === 0 || j === bays - 1);
    const gap = tall ? 0.48 : 0.71;
    if (tall) panel(a, b, bottom, top - 0.4, slate, 0.035, officeGlass[0]);
    for (let k = 0; k < levels.length - 1; k++) {
      const deck = !attic && k < 7;
      const strip = tall && (attic || k > 0);
      const sill = levels[k] + (strip ? 0.04 : deck ? 0.61 : 0.73);
      const head = levels[k + 1] - (tall ? 0.04 : deck ? 0.63 : 0.75);
      const l = a + gap, r = b - gap;
      panel(l - 0.08, r + 0.08, sill - 0.06, head + 0.06, recess, 0.05);
      glass.panel(point(l), point(r), sill, head, deck ? slate : officeGlass[j % 4],
        0.083, deck ? FRONTAGE.windows[0] : FRONTAGE.sky);
      panel((a + b) / 2 - 0.04, (a + b) / 2 + 0.04, sill, head, silver, 0.106);
      if (tall || attic || edge) panel(l, r, head - 0.66, head - 0.6, silver, 0.11);
      if (!strip) {
        band(l - 0.12, r + 0.12, sill - 0.16, sill, 0.26, lintel);
        panel(a, b, levels[k] + 0.15, levels[k] + 0.19, cornice, 0.04);
      }
    }
  }
  for (let j = 0; j <= bays; j++) {
    const x = j * pitch;
    const pier = centre > 0 && j >= left && j <= left + centre;
    const half = pier ? 0.54 : j === 1 || j === bays - 1 ? 0.6 : 0.32;
    band(Math.max(0, x - half), Math.min(w, x + half), bottom, top - 0.32,
      pier ? 0.57 : 0.235, lintel);
  }
  if (!attic) for (const k of [7, 14]) {
    band(0, w, levels[k] - 0.21, levels[k] + 0.17, 0.62, lintel);
  }
  band(0, w, top - 0.54, top - 0.31, 0.41, cornice);
  band(-0.12, w + 0.12, top - 0.31, top + 0.13, 0.61, lintel, -0.24);
}

// The aerial shows four clipped pediments, metal slopes and an open
// plant court. Mitre the hips on the diagonals of the inset roof so
// the two ends of each slope share the next one's rake.
function towerRoof(mass, decks, ring, base, top) {
  roofSheets(decks, ring, base + 0.022, 0);
  around(mass, ring, (f, i) => {
    const { length: w, rect, point, band, panel } = f;
    const half = w / 2, span = i % 2 ? w * 0.33 : w * 0.277;
    const slope = (d, t) => [point(d, -d), point(w - d, -d), point(w - t, -t), point(t, -t)];
    const ridge = top - 1.29;
    mass.loft(slope(1, 10.6), slope(10.3, 10.6), base, ridge, slate, { cap: true });
    // Standing seams run up the pitch and terminate at the hip.
    for (let j = 2; j < w - 1.2; j += 1.18) {
      const end = Math.min(j - 0.1, w - j - 0.1, 10.3);
      const seam = d => rect(j - 0.026, j + 0.026, 0.05 - d, -d - 0.04);
      mass.loft(seam(1), seam(end), base, base + (ridge - base) * (end - 1) / 9.3, roofs[1]);
    }
    const screen = r => rect(half - r, half + r, 0.16, -1.15);
    const spring = base + 2.34, flat = span * 0.34;
    mass.loft(screen(span), screen(span), base, spring, lintel);
    mass.loft(screen(span), screen(flat), spring, top, lintel, { cap: true });
    for (const s of [-1, 1]) {
      bar(mass, f, half + s * span, spring, half + s * flat, top - 0.08, 0.18, 0.28, precast);
    }
    band(half - flat, half + flat, top - 0.18, top, 0.28, precast, -1.17);
    panel(half - span, half + span, base + 1.98, base + 2.04, cornice, 0.18);
  });
  // Two low banks sit below the ridges, visible from above only.
  const court = face(mass, ring[0], ring[1]);
  for (const d of [14, 23]) {
    court.band(13, court.length - 13, base, base + 2.35, -d, roofs[1], -d - 5.4);
    for (let j = 0; j < 5; j++) {
      const x = 13 + j * (court.length - 26) / 5;
      court.band(x + 0.12, x + (court.length - 26) / 5 - 0.12,
        base + 2.35, base + 2.59, -d - 0.22, recess, -d - 5.18);
    }
  }
}

function granbyTower(mass, glass, decks, formwork, { ring, top }) {
  const front = face(mass, ring[2], ring[3]), pitch = front.length / 9;
  const lobby = 9.1, shoulder = top - 15.4, attic = top - 7;
  const opening = front.rect(3 * pitch, 6 * pitch, 0, -2.45);
  const base = [...ring.slice(0, 3), opening[0], opening[3], opening[2], opening[1], ...ring.slice(3)];
  mass.block(base, { top: lobby, tone: lintel, edges: false });
  portico(mass, glass, front, pitch);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (w < 3) {
      band(0, w, 0, 1.14, 0.18, FRONTAGE.tires);
      return;
    }
    const bays = i === 2 ? 9 : Math.round(w / 5);
    for (let j = 0; j < bays; j++) {
      if (i === 2 && j >= 3 && j <= 5) continue;
      const a = j * w / bays, b = (j + 1) * w / bays;
      band(a, b, 0, 1.14, 0.18, FRONTAGE.tires);
      lights(glass, f, a + 0.53, b - 0.53, 1.14, 5.02, 3, silver, j);
      lights(glass, f, a + 0.53, b - 0.53, 5.46, 8.31, 3, silver, j + 1);
      band(a, b, 5.02, 5.46, 0.28, lintel);
      band(a, a + 0.49, 1.14, 8.59, 0.19, lintel);
      band(b - 0.49, b, 1.14, 8.59, 0.19, lintel);
      band(a, b, 8.59, lobby, 0.34, lintel);
    }
  });

  const shaft = [...ring.slice(0, 6), ring[9], ring[10]];
  const levels = Array.from({ length: 18 }, (_, k) => k <= 7
    ? lobby + 3 * k : lobby + 21 + (shoulder - lobby - 21) * (k - 7) / 10);
  mass.block(shaft, { base: lobby, top: shoulder, tone: lintel, roof: roofs[1], soffit: true, edges: false });
  roofSheets(decks, shaft, shoulder + 0.02, 2);
  around(mass, shaft, (f, i) => {
    if (f.length < 3) return;
    const bays = f.length < 5 ? 1 : i === 6 ? 11 : 9;
    towerFace(glass, formwork, f, levels, bays, bays === 1 ? 0 : i === 6 ? 5 : 3);
  });

  // Pull the attic back from the corners, continuing the vertical
  // glazing up through a projecting two-storey gallery on each face.
  const upper = front.rect(0, front.length, -2.85, -43.35);
  mass.block(upper, { base: shoulder, top: attic, tone: lintel, roof: roofs[1], edges: false });
  around(mass, upper, (f, i) => {
    const sides = i % 2 ? 2 : 3, centre = i % 2 ? 5 : 3;
    const span = f.length / (2 * sides + centre);
    const l = span * sides, r = f.length - l;
    const out = i % 2 ? 1.72 : 1.98;
    const gallery = f.rect(l, r, out, -0.03);
    mass.block(gallery, { base: shoulder, top: attic - 1.52, tone: lintel, edges: false });
    const upperLevels = [shoulder, shoulder + 4.2, attic - 1.52];
    for (const [a, b, n, tall] of [[f.point(0), f.point(l), sides, 0], [gallery[0], gallery[1], centre, centre],
      [f.point(r), f.point(f.length), sides, 0]]) {
      towerFace(glass, formwork, face(mass, a, b), upperLevels, n, tall, true);
    }
    f.band(l - 0.28, r + 0.28, attic - 1.56, attic - 1.25, out + 0.47, lintel);
    f.band(0, f.length, attic - 0.35, attic + 0.12, 0.33, lintel, -0.24);
  });
  towerRoof(mass, decks, upper, attic, top);
}

// West of Granby, keep the open light courts between the three Plume
// wings. The street elevations have a taller first storey than the courts.
const row = new Map([
  // upper storeys, brick, bay counts on public faces
  [613609601, [6, masonry[1], { 9: 6, 13: 6 }]],
  [613609604, [7, masonry[0], { 0: 9 }]],
]);

function historicFront(mass, glass, formwork, f, bays, base, top, floors, arches) {
  const { length: w, band, point } = f;
  const pitch = (w - 1.12) / bays, rise = (top - 0.9 - base) / floors;
  brickFace(formwork, point(0), point(w), base, precast, 0, { scale: 1.2 });
  const shops = Math.ceil(bays / 1.5), span = (w - 1.12) / shops;
  for (let j = 0; j < shops; j++) {
    const x = 0.56 + (j + 0.5) * span, r = span * 0.36;
    const door = j === Math.floor(shops / 2);
    const head = base - 0.53 - (arches ? r : 0);
    if (arches) {
      // Stop the semicircles at the spring line to leave the glazing clear.
      for (const [radius, depth, tone] of [[r + 0.13, 0.09, lintel], [r, 0.12, FRONTAGE.windows[0]]]) {
        let cut = f.rect(x - radius, x + radius, depth, 0), y = head;
        for (let k = 1; k <= 8; k++) {
          const theta = k * Math.PI / 16, half = Math.max(0.005, radius * Math.cos(theta));
          const next = f.rect(x - half, x + half, depth, 0), h = head + radius * Math.sin(theta);
          mass.loft(cut, next, y, h, tone);
          cut = next;
          y = h;
        }
      }
      fanlight(mass, f, x, head, r, bronze, 0.16);
    }
    lights(glass, f, x - r, x + r, door ? 0.04 : 0.69, head, 2, bronze, j);
    band(x - r, x + r, 2.48, 2.61, 0.132, bronze);
    if (door) doors(f, x, r, bronze);
    else band(x - r - 0.1, x + r + 0.1, 0.53, 0.69, 0.17, cornice);
  }
  band(0, w, base - 0.33, base, 0.39, lintel);
  for (let j = 0; j < bays; j++) {
    const x = 0.56 + (j + 0.5) * pitch;
    const width = Math.min(1.36, pitch * 0.56);
    for (let k = 0; k < floors; k++) {
      const y = base + k * rise + 0.55;
      sash(glass, f, x, width, y, y + rise - 1, j + 3 * k);
      band(x - width * 0.61, x + width * 0.61, y - 0.16, y, 0.21, lintel);
    }
  }
  const quoins = [0, w - 0.56];
  if (arches && bays === 9) quoins.push(0.28 + 3 * pitch, 0.28 + 6 * pitch);
  for (const x of quoins) {
    band(x, x + 0.56, base, top - 0.7, 0.18, cornice);
    for (let k = 0; k < floors * 3; k++) {
      const y = base + k * rise / 3;
      band(x, x + 0.56, y, y + rise * 0.19, 0.24, precast);
    }
  }
  if (floors > 2) band(0, w, top - rise - 1, top - rise - 0.74, 0.35, precast);
  band(0, w, top - 0.86, top - 0.57, 0.28, cornice);
  band(-0.25, w + 0.25, top - 0.57, top - 0.21, 0.68, lintel);
  band(-0.12, w + 0.12, top - 0.21, top + 0.34, 0.38, precast, -0.2);
}

function historicBlock(mass, bricks, glass, decks, formwork, { ring, id, top }) {
  const [floors, tone, fronts] = row.get(id);
  const arches = id === 613609601;
  if (arches) ring = virginiaCorner(mass, bricks, glass, decks, formwork, ring, top);
  const base = arches ? 5.6 : floors === 2 ? 4.1 : 4.8;
  mass.block(ring, { top, tone, roof: roofs[1], edges: false });
  roofSheets(decks, ring, top + 0.02, 0);
  around(mass, ring, (f, i) => {
    const { length: w, point, band } = f;
    if (arches && (i === 4 || i === 5)) return;
    brickFace(bricks, point(0), point(w), top, tone, fronts[i] ? base : 0);
    if (fronts[i]) {
      historicFront(mass, glass, formwork, f, fronts[i], base, top, floors, arches);
      return;
    }
    band(0, w, top - 0.18, top + 0.21, 0.12, cornice, -0.24);
    if (w < 5) return;
    const count = Math.floor(w / 3.4), dy = (top - base - 0.9) / floors;
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * w / count;
      for (let k = 0; k < floors; k++) {
        const y = base + k * dy;
        lights(glass, f, x - 0.53, x + 0.53, y + 0.62, y + dy - 0.51, 1, bronze, k + j);
      }
    }
  });
  // Stair heads behind the street cornices, clear of each open court.
  if (!arches) {
    const f = face(mass, ring[0], ring[1]);
    mass.block(f.rect(3, 9, -3, -7), { base: top, top: top + 2.63, tone: cornice, roof: roofs[1] });
    mass.block(f.rect(2.8, 9.2, -2.8, -7.2), { base: top + 2.63, top: top + 2.97, tone: lintel });
  }
}

// The lower commercial ranges east of the tower. Turn the brick piers
// down the side streets and step the roof back behind the corner parapets.
function plumeRange(mass, bricks, glass, decks, { ring, top }) {
  const tone = masonry[0];
  mass.block(ring, { top, tone, roof: roofs[1], edges: false });
  roofSheets(decks, ring, top + 0.02, 0);
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    if (i === 6) return;
    brickFace(bricks, point(0), point(w), top, tone);
    const n = Math.max(1, Math.round(w / 5.4)), pitch = w / n;
    const street = i === 5 || i === 8;
    for (let j = 0; j < n; j++) {
      const a = j * pitch, b = a + pitch;
      const end = j === 0 || j === n - 1;
      const cap = top + (end && street ? 1.08 : 0.32);
      const entry = street && j === Math.floor(n / 2);
      lights(glass, f, a + 0.48, b - 0.48, entry ? 0.03 : 0.64, 3.98, 4, bronze, j);
      if (entry) {
        doors(f, (a + b) / 2, 1.12, bronze);
        band(a, b, 3.05, 3.38, 1.82, slate);
      }
      for (let k = 0; k < 2; k++) {
        const rise = (top - 5.2) / 2, y = 4.88 + k * rise;
        lights(glass, f, a + 0.64, b - 0.64, y, y + rise - 0.95, 3, slate, j + k);
        band(a + 0.51, b - 0.51, y - 0.22, y, 0.19, precast);
      }
      if (end && street) band(a, b, top, cap - 0.32, 0.11, tone, -0.56);
      band(a, b, cap - 0.32, cap, 0.33, lintel, -0.61);
      band(a, a + 0.41, 0, cap - 0.28, 0.18, tone);
    }
    band(0, w, 3.98, 4.36, 0.36, precast);
  });
  const f = face(mass, ring[8], ring[9]);
  mass.block(f.rect(7, 24, -6, -16), { base: top, top: top + 2.64, tone: cornice, roof: roofs[1] });
  mass.block(f.rect(6.8, 24.2, -5.8, -16.2), { base: top + 2.64, top: top + 2.9, tone: slate });
}

// Atlantic at Plume. Cut the entrance back inside the acute corner
// and turn the shop windows onto both streets. The stepped service
// wall at the rear follows the individual jogs in the lot.
function atlanticCorner(mass, bricks, glass, decks, { ring, top }) {
  const [a, corner, b] = ring;
  const east = face(mass, corner, a), south = face(mass, corner, b);
  const walls = [a, east.point(2.55), south.point(2.55), ...ring.slice(2)];
  mass.block(walls, { top, tone: masonry[0], roof: roofs[1], edges: false });
  roofSheets(decks, walls, top + 0.02, 0);
  around(mass, walls, (f, i) => {
    const { length: w, band, point } = f;
    const street = i <= 2, entry = i === 1;
    const cap = top + (entry ? 1.35 : street ? 0.64 : 0.19);
    const tone = street ? masonry[3] : masonry[0];
    brickFace(bricks, point(0), point(w), top, tone);
    band(0, w, top, cap, 0.035, tone, -0.38);
    band(-0.06, w + 0.06, cap, cap + 0.14, 0.16, lintel, -0.48);
    if (w < 2.5) return;
    if (street) {
      band(0, w, 3.68, 4.13, 0.16, precast);
      band(-0.1, w + 0.1, 4.13, 4.29, 0.35, lintel);
      band(-0.1, w + 0.1, top - 0.53, top - 0.22, 0.27, cornice);
      band(-0.22, w + 0.22, top - 0.22, top, 0.49, lintel);
    }
    const n = entry ? 1 : Math.max(1, Math.round(w / 4.4));
    const pitch = w / n;
    for (let j = 0; j < n; j++) {
      const l = j * pitch, r = l + pitch, x = (l + r) / 2;
      if (street) {
        lights(glass, f, l + 0.32, r - 0.32, entry ? 0.06 : 0.52, 3.68, entry ? 2 : 4, bronze, j);
        if (entry) {
          doors(f, x, 1.02, bronze);
          band(l, r, 3.01, 3.22, 1.21, slate);
        } else band(l, r, 0, 0.52, 0.12, cornice);
        for (const u of [l, r - 0.32]) band(u, u + 0.32, 0, 3.68, 0.16, precast);
        band(l + 0.32, r - 0.32, 2.73, 2.83, 0.13, bronze);
      }
      for (let k = 0; k < 2; k++) {
        const y = 4.79 + k * (top - 4.29) / 2;
        for (const dx of street && !entry ? [-0.79, 0.79] : [0]) {
          sash(glass, f, x + dx, 1.22, y, y + 2.24, i + j + k);
        }
        const h = street && !entry ? 1.58 : 0.84;
        band(x - h, x + h, y - 0.15, y, 0.21, lintel);
        band(x - h, x + h, y + 2.34, y + 2.51, 0.14, precast);
      }
    }
  });
  const back = face(mass, ring[7], ring[8]);
  mass.block(back.rect(3, 9, -0.8, -4.2), { base: top, top: top + 2.08, tone: masonry[0] });
  mass.block(back.rect(2.85, 9.15, -0.65, -4.35), { base: top + 2.08, top: top + 2.28, tone: slate });
}

export function cityHallApproach(mass, b, bricks, glass, decks, formwork) {
  if (b.id === 407401854) granbyTower(mass, glass, decks, formwork, b);
  else if (b.id === 407401699) atlanticCorner(mass, bricks, glass, decks, b);
  else if (b.id === 613609605 || b.id === 613609606) savoyBlock(mass, bricks, glass, decks, b);
  else if (row.has(b.id)) historicBlock(mass, bricks, glass, decks, formwork, b);
  else if (b.id === 407403026) monticelloArcade(mass, bricks, glass, decks, formwork, b);
  else if (b.id === 1417436128) plumeRange(mass, bricks, glass, decks, b);
  else return false;
  return true;
}
