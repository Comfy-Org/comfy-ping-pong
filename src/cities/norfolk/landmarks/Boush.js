import { taylorWhittle, westOffices } from './WestFreemason.js';
import { abbey, abbeyNeighbor } from './FreemasonAbbey.js';
import { curtain, lawBuilding, schoolWing, yorkOffices } from './BoushGateway.js';
import { FRONTAGE } from '../materials.js';
import { yorkGarage } from './YorkGarage.js';
import { edgeApartments } from './EdgeApartments.js';
import { face, around, brickFace, brickBlock, windowBay, storefront, balcony } from './StreetFront.js';
import { brickPanel } from './parts.js';

const { lintel, cornice, precast, masonry, windows, officeGlass, sky, recess, slate, silver, roofs, patina } = FRONTAGE;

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

// 388 Boush wraps the parking deck. Work down the street from the
// octagonal corner at Freemason, keeping the break at Madison Mews.
function condominiums(mass, bricks, { ring, top }) {
  const eaves = top - 2.94;
  brickBlock(mass, bricks, ring, eaves, masonry[0]);
  const corner = [...ring.slice(6, 12), [-278.1, 289.4], [-281.7, 292.9]];
  mass.block(corner, { base: eaves, top: top + 1.75, tone: precast, roof: patina });
  const crown = corner.map(([x, z]) => [-284 + (x + 284) * 0.61, 287 + (z - 287) * 0.61]);
  mass.loft(corner, crown, top + 1.75, top + 3.68, patina, { cap: true });
  around(mass, corner, (f, i) => {
    if (i > 4) return;
    const w = f.length;
    f.band(0, w, 4.26, 4.56, 0.32, lintel);
    storefront(f, w / 2, w - 0.52, i === 2, patina);
    for (let k = 0; k < 3; k++) windowBay(f, w / 2, w - 0.85, 5.3 + k * 3.94, 2.81, i + k, 0, 3);
    f.band(0, w, eaves, eaves + 0.27, 0.31, lintel);
    f.band(-0.15, w + 0.15, top + 1.36, top + 1.75, 0.45, lintel, -0.28);
  });
  // The western elevation has three connected edges with slightly
  // different bearings. Give each section its own rhythm of raised bays.
  around(mass, ring, (f, i) => {
    const { length: w, band, panel } = f;
    if (i >= 6 && i < 11) return;
    if (i === 2 || i === 3) {
      const n = i === 2 ? 8 : 18, pitch = w / n;
      const groups = i === 2 ? [2, 4, 2] : [2, 4, 2, 3, 2, 3, 2];
      let start = 0;
      groups.forEach((count, g) => {
        const l = start * pitch, r = l + pitch * count;
        if (g % 2) dormers(mass, f, l, r, eaves, count, patina);
        else {
          band(l, r, eaves, top + 0.53, 0.48, masonry[0], -5.8);
          for (const t of [l, r - 0.26]) band(t, t + 0.26, 4.27, top + 0.09, 0.6, masonry[2]);
          band(l, r, top + 0.09, top + 0.32, 0.64, cornice);
          band(l, r, top + 0.53, top + 0.8, 0.69, lintel, -0.46);
        }
        for (let j = start; j < start + count; j++) {
          const x = (j + 0.5) * pitch, door = j % 6 === 1;
          const bay = g % 2 === 0;
          storefront(f, x, pitch - 0.56, door, door || (g % 2 && j % 3 === 1) ? patina : null);
          if (!door) band(x - pitch / 2 + 0.28, x + pitch / 2 - 0.28, 0, 0.43, 0.16, precast);
          if (bay) band(x - pitch / 2, x + pitch / 2, 4.15, eaves, 0.48, masonry[0]);
          for (let k = 0; k < (bay ? 3 : 2); k++) {
            const y = 4.97 + 3.68 * k;
            windowBay(f, x, pitch - 1.2, y, 2.55, 11 * k + j, bay ? 0.48 : 0, 3);
            if (bay) balcony(f, x, pitch - 1.03, y - 0.08, 1.03);
            else panel(x - 1.74, x + 1.74, y + 2.55, y + 2.81, precast, 0.09);
          }
        }
        start += count;
      });
      band(0, w, 3.95, 4.27, 0.59, lintel);
    } else if (w > 3) {
      const n = Math.round(w / 4.4);
      band(0, w, eaves - 0.2, eaves + 0.18, 0.31, lintel);
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5) * w / n;
        for (let k = 0; k < 3; k++) windowBay(f, x, 2.1, 1 + k * 4.04, 2.46, j + k);
      }
    }
  });
}

// Mid-rise brick apartments at Greens Court.
function apartments(mass, bricks, { ring, top }) {
  const tone = masonry[2];
  brickBlock(mass, bricks, ring, top, tone);
  around(mass, ring, (f, i) => {
    const { length: w, band, panel } = f;
    if (w < 2.8) return;
    const main = i === 5 || i === 4;
    const n = Math.max(1, Math.round(w / 5.8)), dx = w / n;
    const floor = (top - 5.3) / 5;
    band(0, w, 4.23, 4.58, 0.48, precast);
    band(0, w, top - 0.66, top - 0.29, 0.36, slate);
    band(-0.14, w + 0.14, top - 0.29, top + 0.18, 0.59, lintel, -0.3);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * dx;
      const bay = main && j % 3 === 0;
      const l = j * dx, r = l + dx;
      storefront(f, x, dx - 0.68, main && j === Math.floor(n / 2), main && j % 2 ? slate : null);
      if (bay) {
        band(l + 0.08, r - 0.08, 4.58, top + 0.88, 0.63, masonry[1], -1.9);
        band(l - 0.14, r + 0.14, top + 0.88, top + 1.13, 0.87, lintel, -2.1);
      }
      for (let k = 0; k < 5; k++) {
        const y = 5.11 + k * floor;
        if (bay) {
          windowBay(f, x, dx - 1.16, y, 2.38, k + i, 0.63, 3);
          balcony(f, x, dx - 1, y - 0.08, 1.52);
        } else {
          for (const dir of [-1, 1]) windowBay(f, x + dir * dx * 0.213, dx * 0.323, y + 0.13, 2.25, j + 3 * k + dir + 1);
          panel(l + 0.43, r - 0.43, y + 2.38, y + 2.63, cornice, 0.12);
        }
      }
    }
  });
  const f = face(mass, ring[5], ring[6]);
  const screen = f.rect(4, 17, -6, -14);
  mass.block(screen, { base: top, top: top + 2.27, tone: slate, roof: roofs[1] });
  around(mass, screen, ({ length, panel, band }) => {
    for (let j = 0; j < 6; j++) panel(0, length, top + j * 0.33, top + j * 0.33 + 0.14, cornice, 0.09);
    band(0, length, top + 2.12, top + 2.42, 0.24, precast, -0.2);
  });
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

// Carry the piers through the Wainwright's stone attic.
function wainwright(mass, bricks, { ring, top }) {
  const tone = masonry[3];
  const base = 5.1, floor = (top - base - 1.15) / 8;
  brickBlock(mass, bricks, ring, top, tone);
  around(mass, ring, (f, i) => {
    const { length: w, panel, band } = f;
    if (w < 2) return;
    band(0, w, 0, 0.74, 0.18, cornice);
    band(0, w, base - 0.52, base, 0.45, lintel);
    band(0, w, top - floor - 1.08, top - floor - 0.78, 0.35, lintel);
    band(0, w, top - 1.14, top - 0.64, 0.32, cornice);
    band(-0.26, w + 0.26, top - 0.64, top - 0.38, 0.65, lintel);
    band(0, w, top, top + 0.33, 0.38, lintel, -0.39);
    const n = Math.max(1, Math.round(w / 3.45)), pitch = (w - 0.75) / n;
    for (let j = 0; j < n; j++) {
      const x = 0.375 + (j + 0.5) * pitch;
      if (j === Math.floor(n / 2) && (i === 10 || i === 11)) {
        storefront(f, x, pitch - 0.34, true, slate);
      } else windowBay(f, x, pitch - 0.92, 0.96, 3.08, j);
      const l = x - pitch / 2;
      const raised = j % 3 === 0 || j === n - 1;
      const h = raised ? top + 1.32 : top - 1.15;
      band(l - 0.23, l + 0.23, base, h, 0.49, precast, -0.27);
      if (raised) {
        band(l - 0.39, l + 0.39, h - 1.3, h, 0.56, lintel, -0.3);
        mass.loft(f.rect(l - 0.4, l + 0.4, 0.6, -0.34), f.rect(l - 0.08, l + 0.08, 0.27, 0.04),
          h, h + 0.79, cornice, { cap: true });
      }
      for (let k = 0; k < 8; k++) {
        const y = base + k * floor;
        windowBay(f, x, pitch - 1.12, y + 0.54, 2.28, j + 11 * k);
        panel(l + 0.35, l + pitch - 0.35, y + 2.82, y + 3.09, lintel, 0.12);
      }
    }
  });
  const f = face(mass, ring[10], ring[11]);
  const attic = f.rect(9, 23, -3.1, -10.9);
  mass.block(attic, { base: top, top: top + 2.75, tone, roof: roofs[1] });
  around(mass, attic, ({ length, band, panel }) => {
    panel(1.2, length - 1.2, top + 0.5, top + 2.13, slate, 0.05, windows[1]);
    band(-0.08, length + 0.08, top + 2.62, top + 3, 0.29, lintel, -0.28);
  });
}

// Small-scale brick fronts opposite Epworth and the condominiums.
// Split the long residential wing into individual houses along the walk.
function lowRise(mass, bricks, { ring, top, id }, homes) {
  const tone = homes ? masonry[2] : masonry[1];
  brickBlock(mass, bricks, ring, top, tone, homes ? 4 : -1);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (w < 3.25) return;
    band(0, w, top - 0.43, top - 0.16, 0.24, cornice);
    band(0, w, top - 0.16, top + 0.12, 0.43, lintel, -0.31);
    if (homes && i === 4) {
      const pitch = w / 7;
      for (let j = 0; j < 7; j++) {
        const l = j * pitch, r = l + pitch;
        const brick = masonry[[0, 2, 1][j % 3]];
        const [px, pz] = f.point((l + r) / 2, 0.017);
        const [ax, az] = f.point(0), [bx, bz] = f.point(w);
        bricks.add(brickPanel(pitch, top, brick), px, top / 2, pz, Math.atan2(bz - az, ax - bx));
        dormers(mass, f, l, r, top - 0.04, 2, j % 3 ? slate : patina);
        band(l + 0.24, l + 0.89, top, top + 4.01, -1.35, brick, -2.31);
        band(l + 0.15, l + 0.98, top + 3.83, top + 4.1, -1.25, cornice, -2.41);
        for (let k = 0; k < 3; k++) {
          const x = l + (k + 0.5) * pitch / 3;
          windowBay(f, x, 1.42, 3.86, 2.12, j + k);
          if (k !== j % 2 * 2) windowBay(f, x, 1.45, 0.82, 2.18, j);
          else {
            band(x - 0.82, x + 0.82, 0, 3.03, 0.12, lintel);
            f.panel(x - 0.63, x + 0.63, 0.03, 2.89, slate, 0.15, FRONTAGE.awnings[j % 4]);
            f.panel(x - 0.51, x + 0.51, 2.21, 2.79, windows[0], 0.18, sky);
            band(x - 1, x + 1, 3, 3.26, 0.72, lintel);
          }
        }
      }
      return;
    }
    const n = Math.max(1, Math.round(w / 4.7));
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w / n;
      if (homes) windowBay(f, x, 1.7, 0.9, 2.14, i + j);
      else storefront(f, x, w / n - 0.52, j === Math.floor(n / 2), FRONTAGE.awnings[id % 3]);
      windowBay(f, x, Math.min(2.33, w / n - 0.8), top - 3.04, 2.11, i + j);
    }
    if (!homes && w >= 9) {
      band(0, w, 4.08, 4.34, 0.3, lintel);
      band(w / 4, w * 0.75, top, top + 0.94, 0.18, tone, -0.56);
      band(w / 4 - 0.15, w * 0.75 + 0.15, top + 0.94, top + 1.15, 0.28, lintel, -0.64);
    }
  });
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

export function addBoush(mass, b, bricks) {
  switch (b.id) {
    case 408722031: yorkOffices(mass, bricks, b); break;
    case 407403093: lawBuilding(mass, bricks, b); break;
    case 408624617: schoolWing(mass, bricks, b); break;
    case 408624601: freemasonGarage(mass, bricks, b); break;
    case 408624605: condominiums(mass, bricks, b); break;
    case 408624623: edgeApartments(mass, bricks, b); break;
    case 408624616: apartments(mass, bricks, b); break;
    case 407403020: wainwright(mass, bricks, b); break;
    case 408722027: yorkApartments(mass, bricks, b); break;
    case 335844961: yorkGarage(mass, bricks, b); break;
    case 407401868: lowRise(mass, bricks, b, true); break;
    case 407401893: westOffices(mass, bricks, b); break;
    case 407401900: taylorWhittle(mass, bricks, b); break;
    case 407401887: abbey(mass, bricks, b); break;
    case 407401888: abbeyNeighbor(mass, bricks, b); break;
    case 407402047:
    case 408624612: lowRise(mass, bricks, b, false); break;
    default: return false;
  }
  return true;
}
