import { condominiums } from './BoushCondominiums.js';
import { boushLofts, greensCorner } from './GreensCourt.js';
import { taylorWhittle, westOffices } from './WestFreemason.js';
import { abbey, abbeyNeighbor } from './FreemasonAbbey.js';
import { curtain, lawBuilding, schoolWing, yorkOffices } from './BoushGateway.js';
import { FRONTAGE } from '../materials.js';
import { wainwright } from './Wainwright.js';
import { yorkGarage } from './YorkGarage.js';
import { edgeApartments } from './EdgeApartments.js';
import { face, around, brickFace, windowBay, storefront, balcony } from './StreetFront.js';
import { freemasonHarbour } from './FreemasonHarbour.js';

const { stone, bronze, lintel, cornice, precast, masonry, windows, officeGlass, sky, recess, slate, silver, roofs, patina } = FRONTAGE;

// A sloping metal skirt with projecting, individually capped dormers.
// Local +Z is the street, so the crown recedes towards the flat deck.
function dormers(mass, f, left, right, eaves, n, roof) {
  const { band, rect } = f;
  const top = eaves + 3.25;
  mass.loft(rect(left, right, 0.48, -3.1), rect(left, right, -2.35, -3.1), eaves, top, roof, { cap: true, soffit: true });
  band(left, right, eaves - 0.23, eaves, 0.55, lintel, -0.2);
  for (let j = 0; j < n; j++) {
    const x = left + (j + 0.5) * (right - left) / n;
    band(x - 1.05, x + 1.05, eaves, top - 0.8, 0.19, precast, -1.95);
    windowBay(f, x, 1.68, eaves + 0.39, 1.84, j, 0.19);
    mass.loft(rect(x - 1.26, x + 1.26, 0.39, -2.1), rect(x - 0.04, x + 0.04, 0.39, -2.1),
      top - 0.8, top - 0.11, roof, { cap: true, soffit: true });
  }
}

// 142 West York. The short elevation groups its windows 2–3–2.
// Alternating singles and pairs run down York above a stone arcade.
function yorkApartments(mass, bricks, { ring, top }) {
  const base = 5.18, pitch = (top - base - 0.94) / 8;
  // The two east edges are separated by a short jog at the annex.
  mass.block(ring, { top, tone: masonry[3], roof: roofs[1] });
  around(mass, ring, (f, i) => {
    const { band, panel, point, length: w } = f;
    if (i === 1) return;
    const long = w > 25, bays = long ? 9 : 3;
    const span = (w - 0.6) / bays;
    brickFace(bricks, point(0), point(w), top - 0.91, masonry[3], base);
    // Deep stone jambs frame the dark, transomed shop windows.
    band(0, w, 0, base, 0.04, recess);
    for (let j = 0; j <= bays; j++) {
      const x = 0.3 + j * span;
      band(x - 0.31, x + 0.31, 0, base, 0.22, precast);
      if (j === bays) break;
      const door = i === 2 && j === 4;
      const left = x + 0.31, right = x + span - 0.31;
      const panes = door ? 4 : 3;
      for (let k = 0; k < panes; k++) {
        const a = left + k * (right - left) / panes;
        const b = a + (right - left) / panes;
        const bottom = door && (k === 1 || k === 2) ? 0.08 : 0.48;
        panel(a + 0.045, b - 0.045, bottom, 3.27, FRONTAGE.tires, 0.078, windows[2]);
        panel(a + 0.045, b - 0.045, 3.45, 4.19, recess, 0.078, windows[1]);
      }
      if (!door) band(left, right, 0, 0.41, 0.16, precast);
      else {
        band(left - 0.36, right + 0.36, 3.19, 3.36, 2.35, slate);
        band(left - 0.39, right + 0.39, 3.36, 3.52, 2.39, lintel);
      }
      const group = long ? (j % 2 ? [-0.75, 0.75] : [0]) :
        (j === 1 ? [-1.61, 0, 1.61] : [-0.88, 0.88]);
      for (const shift of group) {
        const mid = x + span / 2 + shift;
        const half = group.length === 3 && shift ? 0.41 : group.length === 2 ? 0.55 : 0.68;
        const l = mid - half, r = mid + half;
        for (let k = 0; k < 8; k++) {
          const y = base + k * pitch + 0.48;
          const light = officeGlass[(j * 5 + k + i) % 3];
          panel(l, r, y, y + 2.31, FRONTAGE.tires, 0.037);
          panel(l + 0.07, r - 0.07, y + 0.075, y + 1.25, recess, 0.058, light);
          panel(l + 0.07, r - 0.07, y + 1.34, y + 2.23, windows[2], 0.058, k > 5 ? sky : light);
          band(l - 0.07, r + 0.07, y - 0.1, y, 0.135, cornice);
        }
      }
    }
    band(-0.2, w + 0.2, 4.19, base, 0.24, precast);
    band(-0.37, w + 0.37, base - 0.24, base, 0.41, lintel);
    const belt = base + 6 * pitch;
    band(-0.18, w + 0.18, belt - 0.23, belt + 0.02, 0.21, precast);
    band(-0.36, w + 0.36, belt, belt + 0.14, 0.39, lintel);
    band(-0.19, w + 0.19, top - 0.99, top - 0.31, 0.21, precast);
    band(-0.34, w + 0.34, top - 0.34, top + 0.08, 0.36, cornice, -0.34);
    for (let j = 0; j < bays * 6; j++) {
      const x = w * (j + 0.5) / (bays * 6);
      band(x - 0.11, x + 0.11, top - 0.29, top + 0.12, 0.55, lintel, 0.31);
    }
    band(-0.59, w + 0.59, top + 0.08, top + 0.28, 0.63, lintel, -0.41);
    band(-0.6, w + 0.6, top + 0.28, top + 0.38, 0.65, slate, -0.43);
  });
  const roof = face(mass, ring[2], ring[3]);
  roof.band(4, 14, top, top + 1.82, -5, roofs[0], -11);
  roof.band(3.8, 14.2, top + 1.82, top + 2, -4.8, slate, -11.2);
}

// 403 Boush. The mapped west extension is the drive-through canopy,
// and the shallow bay on Boush projects only above the sidewalk.
export const bankId = 407402047;
export function bankFootprint(ring) {
  return [ring[4], ring[5], ring[10], [ring[3][0], ring[11][1]]];
}

// Full-height, bronze-framed lights recessed behind buff masonry piers.
function bankWindows(glass, { point, band }, l, r, bottom, head, n, rows, depth) {
  band(l, r, bottom, head, depth, bronze, depth - 0.16);
  const dx = (r - l) / n, dy = (head - bottom) / rows;
  for (let j = 0; j < n; j++) {
    const a = point(l + j * dx + 0.048), b = point(l + (j + 1) * dx - 0.048);
    for (let k = 0; k < rows; k++) {
      const y = bottom + k * dy;
      glass.panel(a, b, y + 0.05, y + dy - 0.05, k ? recess : FRONTAGE.tires,
        depth + 0.039, k === rows - 1 ? windows[(j + 2) % 3] : slate);
    }
  }
}

function boushBank(mass, bricks, glass, { ring, top }) {
  const plan = bankFootprint(ring), buff = masonry[3];
  const base = 7.64, sill = 9.05, head = top - 1.43;
  const core = plan.map(([x, z], i) => [x + (i === 0 || i === 3 ? 1 : -1), z + (i < 2 ? 1 : -1)]);
  mass.block(core, { top: top - 0.4, tone: recess, roof: roofs[1] });
  around(mass, plan, (f, i) => {
    const { point, length: w, band } = f;
    const front = i === 2, street = i === 1;
    const n = front || i === 0 ? 3 : 5;
    const pier = 1.09, dx = (w - pier) / n;
    const wall = (l, r, y, h) => {
      band(l, r, y, h, 0, buff, -1.09);
      brickFace(bricks, point(l), point(r), h, buff, y, { scale: 1.12 });
    };
    wall(0, w, base, sill);
    wall(0, w, head, top);
    band(-0.09, w + 0.09, top, top + 0.16, 0.11, slate, -1.11);
    for (let j = 0; j <= n; j++) {
      const a = dx * j, l = a + pier, r = a + dx;
      wall(a, l, 0, base);
      wall(a, l, sill, head);
      if (j === n) break;
      bankWindows(glass, f, l, r, sill, head, front ? 7 : 5, 1, -0.23);
      band(l, r, sill - 0.12, sill, 0.035, precast, -0.35);
      if (front && j === 2) {
        wall(l, r, 3.59, base);
        bankWindows(glass, f, l, r, 0, 3.59, 5, 1, -0.87);
      } else if (front || (street && j === 4)) {
        wall(l, r, 0, 0.45);
        bankWindows(glass, f, l, r, 0.45, base, 6, 3, -0.74);
      } else {
        wall(l, r, 0, 0.85);
        wall(l, r, 3.01, 4.69);
        wall(l, r, 6.82, base);
        for (const y of [0.85, 4.69]) bankWindows(glass, f, l, r, y, y + 2.13, 5, 1, -0.29);
      }
    }
  });
  // A projecting stair on Boush steps through the roof parapet.
  const bay = face(mass, ring[7], ring[8]);
  bay.band(0, bay.length, 3.68, top + 0.67, 0, buff, -3.08);
  brickFace(bricks, ring[7], ring[8], top + 0.67, buff, 3.68);
  bankWindows(glass, bay, 1.02, bay.length - 1.02, 4.2, head, 5, 3, 0.07);
  bay.band(-0.09, bay.length + 0.09, top + 0.67, top + 0.86, 0.13, slate, -3.17);
  const entry = face(mass, ring[12], ring[0]);
  entry.band(0, entry.length, 3.11, 3.29, 0.13, cornice, -4.94);
  entry.band(0, entry.length, 3.29, 4.38, 0.14, bronze, -4.94);
  for (let j = 0; j < 42; j++) {
    const t = j * entry.length / 42;
    entry.band(t, t + 0.058, 3.29, 4.38, 0.185, stone, 0.14);
  }
  const roof = face(mass, plan[0], plan[1]);
  roof.band(4.1, 11.3, top - 0.4, top + 1.14, -5.9, cornice, -10.12);
  roof.band(4, 11.4, top + 1.14, top + 1.39, -5.8, roofs[0], -10.22);
}

// The Freemason elevation continues 388 Boush's brick street wall
// across the garage. Leave a dark recess behind the arched drive and
// turn the stair glazing around the corner onto Madison Mews.
function freemasonGarage(mass, bricks, { ring }) {
  const f = face(mass, ring[10], ring[11]);
  const { band, rect, point, length: w } = f;
  const left = 18.1, right = 27.6;
  const pitch = 3.18, deck = 5 * pitch;
  const core = rect(4, 33, -6.98, -87);
  mass.block(core, { top: deck, tone: recess, roof: roofs[1] });
  // The upper slabs span the mapped footprint. The enclosed street
  // wing has a taller first storey than the open parking levels.
  for (let k = 1; k <= 5; k++) {
    const y = pitch * k;
    if (k === 1) mass.block(rect(0, 37, -7, -86), { base: y - 0.33, top: y, tone: cornice, soffit: true });
    else mass.block(ring, { base: y - 0.36, top: y, tone: cornice, roof: roofs[1], soffit: true, edges: false });
  }
  around(mass, ring, (side, i) => {
    if (i === 6 || (i >= 8 && i <= 11)) return;
    const { band, length } = side;
    const n = Math.max(1, Math.round(length / 8.5));
    for (let j = 0; j < n; j++) {
      const t = j * length / n;
      band(t, t + 0.58, 0, deck + 1.16, 0.16, precast, -0.83);
    }
    for (let k = 0; k <= 5; k++) {
      const y = k * pitch;
      band(0, length, y, y + 0.91, 0.08, precast, -0.28);
      band(0, length, y + 0.91, y + 1.06, 0.14, lintel, -0.28);
    }
    band(0, length, 0, 2.63, 0.03, slate, -0.07);
  });

  // Red brick end bays flank a buff centre with paired dormers.
  for (const [l, r, tone, base] of [[0, 9, masonry[1], 0], [9, left, masonry[0], 0],
    [left, right, masonry[1], 6.04], [right, 35.1, masonry[2], 0], [35.1, w, masonry[1], 0]]) {
    const high = l === left ? 13.05 : l === 35.1 ? 19.7 : 16.27;
    band(l, r, base, high, 0.035, tone, r === w ? -6.42 : -6.85);
    brickFace(bricks, point(l, 0.04), point(r, 0.04), high, tone, base);
    band(l, r, high - 0.55, high - 0.19, 0.38, precast);
    band(l - 0.12, r + 0.12, high - 0.19, high + 0.14, 0.57, lintel, -0.66);
    const x = (l + r) / 2;
    if (l === left) {
      dormers(mass, f, l, r, high, 2, patina);
      for (let j = 0; j < 4; j++) {
        const t = x + (j - 1.5) * 2.01;
        band(t - 0.65, t + 0.65, 6.75, 12.5, 0.15, lintel);
        for (const y of [7.06, 10.21]) f.panel(t - 0.51, t + 0.51, y, y + 1.86, windows[1], 0.18, sky);
      }
    } else if (l === 35.1) {
      windowBay(f, x, 4.43, high - 3.02, 2.17, 4, 0.11, 3);
      band(l - 0.45, w + 0.63, high + 0.14, high + 0.46, 1.04, lintel, -7.39);
    } else {
      if (r <= left) storefront(f, x, r - l - 1.4, true, FRONTAGE.awnings[0]);
      else for (let k = 1; k <= 4; k++) band(l, r, k * 0.9, k * 0.9 + 0.08, 0.11, masonry[2]);
      const d = l === 9 ? 0.63 : 0.09;
      if (l === 9) band(l + 0.83, r - 0.83, 4.25, 15.66, d, lintel);
      for (let k = 0; k < 3; k++) {
        const y = 5.19 + 3.62 * k;
        windowBay(f, x, 4.65, y, 2.56, k, d, 3);
        if (l !== 9) balcony(f, x, 4.64, y, 0.49);
      }
    }
  }
  const stair = face(mass, ring[11], ring[12]);
  stair.band(0, stair.length, 0, 19.73, 0.08, masonry[2], -5.86);
  curtain(stair, 0.58, stair.length - 0.58, 3.16, 18.93, 4, 10, 0.31);
  stair.band(-0.22, stair.length + 0.26, 19.13, 19.84, 0.49, lintel, -0.91);
  // Cut the rising soffit into courses following a segmental arch.
  const centre = (left + right) / 2, radius = (right - left) / 2;
  for (const s of [-1, 1]) {
    const course = (u) => {
      const edge = centre + s * radius * Math.sqrt(1 - u * u);
      const outer = centre + s * (radius + 0.16);
      return rect(Math.min(edge, outer), Math.max(edge, outer), 0.18, -6.87);
    };
    for (let j = 0; j < 10; j++) {
      mass.loft(course(j / 10), course((j + 1) / 10), 4.65 + 0.135 * j, 4.785 + 0.135 * j, lintel);
    }
  }
  band(left, right, 6, 6.31, 0.2, lintel, -6.88);
  band(left, right, 3.68, 4.09, -0.46, slate, -6.92);
  band(left, right, 0, 5.97, -6.86, FRONTAGE.tires, -7.14);
  for (const d of [-1.2, -3.63, -5.91]) band(left + 0.92, right - 0.92, 3.6, 3.71, d, lintel, d - 0.14);
}

export function addBoush(mass, b, bricks, glass) {
  switch (b.id) {
    case 408722031: yorkOffices(mass, bricks, b); break;
    case 407403093: lawBuilding(mass, bricks, b); break;
    case 408624617: schoolWing(mass, bricks, b); break;
    case 408624601: freemasonGarage(mass, bricks, b); break;
    case 408624605: condominiums(mass, bricks, b, glass); break;
    case 408624623: edgeApartments(mass, bricks, b); break;
    case 408624616: boushLofts(mass, bricks, glass, b); break;
    case 407403020: wainwright(mass, bricks, glass, b); break;
    case 408722027: yorkApartments(mass, bricks, b); break;
    case 335844961: yorkGarage(mass, bricks, b); break;
    case 407401868: freemasonHarbour(mass, bricks, b); break;
    case 407401893: westOffices(mass, bricks, b); break;
    case 407401900: taylorWhittle(mass, bricks, b); break;
    case 407401887: abbey(mass, bricks, b); break;
    case 407401888: abbeyNeighbor(mass, bricks, b); break;
    case 408624612: greensCorner(mass, bricks, glass, b); break;
    case bankId: boushBank(mass, bricks, glass, b); break;
    default: return false;
  }
  return true;
}
