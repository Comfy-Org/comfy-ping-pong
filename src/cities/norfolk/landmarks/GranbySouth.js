import * as THREE from 'three';
import { casting } from '../props/Casting.js';
import { roofSheets } from './parts.js';
import { roper } from './Roper.js';
import { walker } from './College.js';
import { FRONTAGE } from '../materials.js';
import { display } from './GranbyRow.js';
import { around, brickFace, canopy, face, lights, sash, windowBay } from './StreetFront.js';

const { lintel, precast, cornice, masonry, slate, recess, silver, roofs, windows, bronze } = FRONTAGE;

// The Waterside lamp rows run between the old theatre entrance and
// the old dance studios. Both faces follow their own surveyed lot lines.
export function southRow(granby, b, glass, decks) {
  switch (b.id) {
    case 408722003: roper(granby, b, glass, decks); break;
    case 408722005: walker(granby, b, glass, decks); break;
    case 408624598: exchange(granby, b.ring, glass, decks); break;
    case 408624597: westShops(granby, b.ring, glass, decks); break;
    case 408721997: theatre(granby, b.ring, glass, decks); break;
    case 408722000:
    case 408722001: narrowShop(granby, b, glass, decks); break;
    default: return false;
  }
  return true;
}

// Cylindrical housings stand proud of the lower, pale roof at 325.
// A short rolled lip and a darker inset lid keep the outline legible
// from both the hotel and the near sidewalk.
function roofDrum(mass, [x, z], base, height, radius) {
  const circle = r => Array.from({ length: 24 }, (_, i) => {
    const a = Math.PI * i / 12;
    return [x + r * Math.cos(a), z + r * Math.sin(a)];
  });
  const top = base + height;
  mass.block(circle(radius + 0.24), { base, top: base + 0.35, tone: slate, edges: false });
  // A metal skirt, cylindrical jacket and rolled shoulder. The dark
  // annular reveal keeps the lid distinct against the bright roof.
  mass.loft(circle(radius + 0.16), circle(radius), base + 0.35, base + 0.63, silver);
  mass.loft(circle(radius), circle(radius), base + 0.63, top - 0.32, precast);
  mass.loft(circle(radius), circle(radius - 0.14), top - 0.32, top - 0.16, silver);
  mass.block(circle(radius - 0.14), { base: top - 0.16, top, tone: slate, edges: false });
  mass.block(circle(radius - 0.04), { base: top, top: top + 0.16, tone: lintel, roof: roofs[1], edges: false });
}

function loadingBay(f, glass) {
  const { band, panel, length: width } = f;
  panel(0.23, width - 0.23, 0.02, 3.76, slate, 0.1);
  for (const x of [0, width - 0.23]) band(x, x + 0.23, 0, 3.78, 0.3, precast);
  for (let i = 0; i < 5; i++) {
    const step = (width - 0.66) / 5;
    glass.panel(f.point(0.33 + i * step), f.point(0.28 + (i + 1) * step), 1.83, 2.49, recess, 0.14, FRONTAGE.sky);
  }
  for (const y of [0.55, 1.14, 1.76, 2.51, 3.13]) band(0.23, width - 0.23, y, y + 0.052, 0.17, windows[1], 0.1);
  band(-0.15, width + 0.15, 3.76, 4.04, 0.94, slate);
  band(-0.17, width + 0.17, 4.04, 4.14, 0.97, silver);
}

// Fold the shop windows back into the lot to meet the inner pair of
// doors. The backing block follows the fold, leaving the soffit exposed.
function vestibule(f, left, right, depth) {
  const mid = (left + right) / 2;
  return [f.point(left, -0.24), f.point(mid - 1.24, -depth),
    f.point(mid + 1.24, -depth), f.point(right, -0.24)];
}

// Share the folds with the paving so the last slab meets each door.
export function studioEntry(f) {
  const pitch = f.length / 3;
  return vestibule(f, pitch + 0.24, 2 * pitch - 0.24, 1.84);
}

export function westEntries(f) {
  const split = f.length * 0.42;
  const entry = vestibule(f, 0.54, split - 0.54, 1.37);
  const double = vestibule(f, split + 2.35, f.length - 2.35, 1.58);
  return { split, entry, double };
}

function shopEntry(mass, glass, fold, top) {
  for (let j = 0; j < 3; j++) {
    const f = face(mass, fold[j], fold[j + 1]);
    const w = f.length;
    lights(glass, f, 0, w, j === 1 ? 0.04 : 0.33, 2.74, 2, slate, j);
    lights(glass, f, 0, w, 2.74, top, 2, slate, j + 1);
    f.band(0, w, 2.66, 2.83, 0.13, bronze);
    if (j !== 1) f.band(0, w, 0, 0.33, 0.12, slate);
  }
}

// A continuous sweep above the former dance studios. Wind the three
// painted profiles around a common axis and bury both ends in the fascia.
function canopySweep(formwork, { point, length }) {
  const { studioPaint } = FRONTAGE;
  const tubes = [studioPaint[0], studioPaint[4], silver].map((tone, i) => {
    const path = Array.from({ length: 37 }, (_, k) => {
      const t = k / 36, angle = t * Math.PI * 4 + i * Math.PI * 2 / 3;
      const spread = Math.sin(t * Math.PI);
      const depth = 0.18 + spread * (0.88 + 0.26 * Math.cos(angle));
      const [x, z] = point(0.45 + (length - 0.9) * t, depth);
      return new THREE.Vector3(x, 4.58 + spread * 0.55 * Math.sin(angle), z);
    });
    return [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 64, 0.084, 8), tone];
  });
  formwork.add(casting(tubes));
}

// The 325 Granby offering photograph shows a gridded cream screen
// above dark storefronts, with one horizontal light in each of three bays.
function exchange({ mass, brick, formwork, glass: shops }, ring, glass, decks) {
  const f = face(mass, ring[3], ring[4]);
  const { length: w, band, point, rect } = f;
  const top = 9.68, pitch = w / 3;
  const fold = studioEntry(f);
  const floor = [...ring.slice(0, 3), point(0, -0.24), ...fold, point(w, -0.24), ring[5]];
  mass.block(floor, { top: 3.78, tone: slate, edges: false });
  mass.block(ring, { base: 3.78, top, tone: masonry[1], roof: lintel, soffit: true });
  roofSheets(decks, ring, top + 0.018, 3, 1.13);
  shopEntry(mass, glass, fold, 3.78);
  for (const l of [0, 2 * pitch]) {
    const shop = face(mass, point(l, -0.24), point(l + pitch, -0.24));
    display(shops, shop, pitch / 2, pitch - 0.58, false);
  }
  for (let j = 0; j <= 3; j++) {
    const x = j * pitch;
    band(Math.max(0, x - 0.28), Math.min(w, x + 0.28), 0, 3.78, 0.12, slate, -0.29);
  }
  band(0, w, 3.71, 4.28, 0.47, slate, -0.25);
  band(0, w, 4.28, 4.39, 0.54, silver);
  // The square cladding returns into three continuous window openings.
  // Leave a dark joint bed behind the dressed edges, including at the
  // corners where the screen stands above the lower membrane roof.
  const tileSize = pitch / 4;
  const course = row => 4.39 + row * tileSize;
  const parapet = course(4);
  band(0, w, 4.39, parapet, 0.035, recess, -0.48);
  const tile = (a, b, row) => {
    const l = a + 0.023, r = b - 0.023;
    const low = course(row) + 0.024, high = course(row + 1) - 0.024;
    band(l, r, low, high, 0.39, precast, 0.03);
    brickFace(formwork, point(l, 0.39), point(r, 0.39), high, lintel, low,
      { scale: 1.3, offset: l, rise: low });
  };
  // Bring the joints up near the face. A deep open slot disappears
  // behind the edge of the next panel when looking down the street.
  for (const row of [0, 2, 3]) band(0, w, course(row), course(row + 1), 0.374, slate, 0.03);
  for (let col = 0; col < 12; col++) {
    for (const row of [0, 2, 3]) tile(col * tileSize, (col + 1) * tileSize, row);
  }
  for (let j = 0; j < 3; j++) {
    const x = j * pitch, l = x + tileSize / 2, r = x + pitch - tileSize / 2;
    tile(x, l, 1);
    tile(r, x + pitch, 1);
    const low = course(1), high = course(2);
    const bay = face(mass, point(l, 0.04), point(r, 0.04));
    lights(glass, bay, 0, r - l, low, high, 4, slate, j);
    for (let k = 0; k <= 4; k++) {
      const t = l + (r - l) * k / 4;
      band(t - 0.042, t + 0.042, low, high, 0.19, slate, 0.04);
    }
    band(l, r, high - 0.105, high, 0.36, recess, 0.04);
    mass.loft(rect(l, r, 0.47, 0.04), rect(l, r, 0.19, 0.04), low, low + 0.12, silver, { cap: true });
  }
  // Fold the cap over the screen and back along the party wall.
  band(0, w, parapet, parapet + 0.09, 0.41, slate, -0.49);
  band(0, w, parapet + 0.09, parapet + 0.21, 0.5, silver, -0.57);
  for (const start of [0, w - 0.38]) {
    const end = start + 0.38;
    mass.loft(rect(start, end, -0.48, -6.1), rect(start, end, -0.48, -1.56),
      top, parapet, precast, { cap: true });
  }
  canopySweep(formwork, f);
  serviceWing(mass, brick, ring, glass, decks, top);
  for (const [x, depth, h, r] of [[3.27, 3.22, 3.32, 1.34], [7.13, 4.84, 4.54, 1.55],
    [11.63, 3.71, 3.76, 1.43], [15.55, 5.23, 4.83, 1.28]]) {
    roofDrum(mass, point(x, -depth), top, h, r);
  }
  // Service plant is set back along the party wall, leaving the
  // white membrane visible around the banks of screened equipment.
  for (const d of [17, 32]) {
    const plant = rect(10.5, 16.7, -d, -d - 11);
    mass.block(plant, { base: top, top: top + 1.98, tone: cornice, roof: roofs[1] });
    around(mass, plant, ({ panel, band, length }) => {
      panel(0.27, length - 0.27, top + 0.32, top + 1.8, slate, 0.04);
      for (let x = 1.4; x < length - 0.36; x += 1.4) panel(x, x + 0.1, top + 0.32, top + 1.8, silver, 0.09);
      band(0, length, top + 1.98, top + 2.15, 0.09, silver, -0.29);
    });
  }
}

function serviceWing(mass, brick, ring, glass, decks, top) {
  // A low loading hall, taller service core and a glazed studio wing.
  // Align the setbacks with the two drives on the lane behind The James.
  const lane = face(mass, ring[2], ring[3]);
  const bay = lane.length / 9;
  const core = lane.rect(bay * 3, bay * 5, -0.01, -8.6);
  mass.block(core, { base: top, top: 12.43, tone: masonry[2], roof: roofs[1] });
  roofSheets(decks, core, 12.45, 0);
  around(mass, core, ({ point, length, band }) => {
    brickFace(brick, point(0), point(length), 12.43, masonry[2], top);
    band(0, length, 12.43, 12.69, 0.22, precast, -0.39);
  });
  for (let j = 0; j < 9; j++) {
    const { point, band, panel } = lane;
    const l = j * bay, r = l + bay;
    const h = j === 3 || j === 4 ? 12.43 : j >= 6 ? 10.56 : 9.97;
    const tone = j < 3 ? masonry[1] : j < 5 ? masonry[2] : masonry[0];
    band(l, r, 0, h, 0.08, tone, -0.34);
    brickFace(brick, point(l, 0.08), point(r, 0.08), h, tone);
    band(l, l + 0.51, 0, h, 0.4, tone);
    brickFace(brick, point(l, 0.4), point(l + 0.51, 0.4), h, tone, 0, { scale: 1 });
    if (j < 3) band(l, r, h, h + 0.17, 0.49, lintel, -0.45);
    if (j !== 0 && j !== 3 && j !== 6) band(l + 0.51, r, 0, 0.49, 0.19, cornice);
    const inset = face(mass, point(l + 0.67, 0.11), point(r - 0.18, 0.11));
    const width = inset.length;
    if (j >= 5) {
      // Recess the steel lights behind a continuous masonry frame.
      // The head steps up over the doors, then descends to the lower
      // cornice at the joint with the cream Granby frontage.
      const door = j === 6;
      const crown = door ? 11.46 : h;
      const jamb = r - 0.34;
      const opening = face(mass, point(l + 0.63, 0.11), point(jamb, 0.11));
      const span = opening.length;
      lights(glass, opening, 0, span, door ? 0.07 : 0.89, 3.91, 4, slate, j);
      lights(glass, opening, 0, span, 5.33, 8.55, 4, slate, j + 1);
      for (const y of [2.92, 7.56]) opening.band(0, span, y, y + 0.11, 0.15, slate);
      for (const [a, end] of [[l + 0.51, l + 0.63], [jamb, r]]) {
        band(a, end, 0, h, 0.34, tone, 0.07);
        brickFace(brick, point(a, 0.34), point(end, 0.34), h, tone, 0, { scale: 1 });
      }
      // Cast a deep continuous shadow below the lintels. Return the
      // sill into the brick jambs rather than across the glass.
      for (const y of [3.9, 8.54]) {
        band(l + 0.51, jamb, y, y + 0.16, 0.41, recess, 0.08);
        band(l + 0.51, jamb, y + 0.16, y + 0.42, 0.53, precast, 0.08);
      }
      band(l + 0.51, jamb, 5.08, 5.33, 0.49, lintel, 0.08);
      if (!door) band(l + 0.51, jamb, 0.66, 0.89, 0.42, precast, 0.08);
      if (door) {
        band(l + 0.31, r + 0.2, 3.76, 4.05, 1.62, slate);
        band(l, r, h, crown, 0.23, tone, -0.53);
        brickFace(brick, point(l, 0.23), point(r, 0.23), crown, tone, h);
      }
      band(l, r, crown - 0.26, crown - 0.12, 0.46, bronze, 0.05);
      mass.loft(lane.rect(l, r, 0.46, -0.45), lane.rect(l, r, 0.68, -0.45),
        crown - 0.12, crown + 0.1, precast, { soffit: true });
      band(l, r, crown + 0.1, crown + 0.24, 0.71, lintel, -0.48);
    } else if (j === 4) {
      lights(glass, inset, 0.62, width - 0.62, 0.32, 11.71, 3, slate, j);
      for (let k = 1; k < 8; k++) inset.band(0.58, width - 0.58, k * 1.46, k * 1.46 + 0.13, 0.14, slate);
    } else {
      if (j === 3 || j === 0) {
        loadingBay(inset, glass);
      } else {
        windowBay(inset, width / 2, 3.36, 1.15, 2.37, j, 0, 4);
      }
      panel(l + 1, r - 0.55, 5.38, 7.84, recess, 0.12);
      for (let k = 0; k < 9; k++) {
        const y = 5.53 + k * 0.25;
        band(l + 1.06, r - 0.61, y, y + 0.105, 0.27, windows[1], 0.12);
      }
      band(l + 0.82, r - 0.4, 5.21, 5.4, 0.36, precast);
    }
  }
  // Brick loading doors on Madison Mews, below the stepped parapet.
  for (const i of [0, 1]) {
    const back = face(mass, ring[i], ring[i + 1]);
    brickFace(brick, ring[i], ring[i + 1], top, masonry[1]);
    const n = i ? 3 : 2;
    for (let j = 0; j < n; j++) {
      const l = back.length * j / n, r = back.length * (j + 1) / n;
      const f = face(mass, back.point(l + 0.54), back.point(r - 0.54));
      loadingBay(f, glass);
      lights(glass, f, 0.48, f.length - 0.48, 5.62, 7.78, 4, bronze, j);
      f.band(0.38, f.length - 0.38, 5.43, 5.62, 0.27, lintel);
    }
    back.band(0, back.length, top, 10.18, 0.12, cornice, -0.38);
  }
}

// The loft narrows towards the mews. Keep the ridge midway between
// the two party walls, with level eaves on a continuous flashed curb.
function loftLight(mass, glass, loft, deck) {
  const [a, b, c, d] = loft;
  const mid = ([x, z], [u, v]) => [(x + u) / 2, (z + v) / 2];
  const { rect } = face(mass, mid(a, b), mid(c, d));
  ridgeLight(mass, glass, rect, deck, 6, 26, 12);
}

function ridgeLight(mass, glass, rect, deck, front, back, bays) {
  const eave = deck + 0.52, ridge = eave + 1.03;
  const footprint = (l, r, w) => rect(l, r, w, -w);
  mass.block(footprint(front, back, 1.68), { base: deck, top: eave, tone: slate });
  mass.block(footprint(front - 0.08, back + 0.08, 1.78), {
    base: eave - 0.13, top: eave, tone: silver, edges: false,
  });
  const pitch = (batch, a, b, r, tone, lift) => {
    batch.loft(footprint(a, b, r), footprint(a, b, 0.055), eave, ridge + lift, tone, { cap: true });
  };
  const step = (back - front) / bays;
  for (let i = 0; i <= bays; i++) {
    const t = front + step * i;
    if (i < bays) pitch(glass, t, t + step, 1.62, FRONTAGE.officeGlass[i % 4], 0);
    pitch(mass, t - 0.05, t + 0.05, 1.72, slate, 0.09);
  }
  mass.block(footprint(front - 0.11, back + 0.11, 0.12), {
    base: ridge - 0.06, top: ridge + 0.16, tone: silver, edges: false,
  });
}

// Carry each street parapet back in short steps before dropping to
// the lower fire wall. Measure along the wall, not the street normal.
function partyWall(mass, brick, front, back, deck, heights, tone, reverse = false) {
  const { band, point, length } = face(mass, front, back);
  let start = 0;
  for (const [end, h] of [[2.4, heights[0]], [5.8, heights[1]], [length, heights[2]]]) {
    const inner = reverse ? 0 : -0.34;
    band(start, end, deck, h, inner + 0.34, tone, inner);
    const [a, b] = reverse ? [point(end), point(start)] : [point(start), point(end)];
    brickFace(brick, a, b, h, tone, deck, { rise: deck, offset: reverse ? length - end : start });
    band(start, end, h, h + 0.15, inner + 0.39, cornice, inner - 0.05);
    start = end;
  }
}

// Two 1907 buildings share the mapped parcel. Split it at the stair
// return on Madison Mews. The pressed metal face of 323 screens a
// mezzanine, while the brick loft at 319–321 has three full storeys.
function westShops({ mass, brick, glass: shops }, ring, glass, decks) {
  const f = face(mass, ring[6], ring[7]);
  const { length: w, point, band, rect } = f;
  const { split, entry, double } = westEntries(f);
  const top = 11.61, low = 8.96, inset = -0.36;
  const loft = [point(split, inset), point(w, inset), ring[0], ring[1]];
  const shop = [...ring.slice(1, 6), point(0, inset), loft[0]];
  const floor = [...ring.slice(0, 6), point(0, -0.24), ...entry, ...double, point(w, -0.24)];
  mass.block(floor, { top: 3.74, tone: bronze, edges: false });
  mass.block(shop, { base: 3.74, top: low, tone: masonry[2], roof: roofs[0], soffit: true });
  mass.block(loft, { base: 3.74, top, tone: masonry[0], roof: roofs[1], soffit: true });
  roofSheets(decks, shop, low + 0.02, 5);
  roofSheets(decks, loft, top + 0.02, 0, 0.91);
  shopEntry(mass, glass, entry, 3.74);
  shopEntry(mass, glass, double, 3.74);
  for (const [l, r] of [[split, split + 2.35], [w - 2.35, w]]) {
    const bay = face(mass, point(l, -0.24), point(r, -0.24));
    display(shops, bay, bay.length / 2, bay.length - 0.28, false);
  }

  // Set the metal face behind the pilasters. Return the lintels
  // and folded jambs to the glass, leaving the mezzanine open.
  const upper = face(mass, point(0, inset), point(split, inset));
  for (const x of [0, split - 0.52]) {
    band(x, x + 0.52, 0, 9.58, 0.24, precast, inset);
    band(x + 0.07, x + 0.45, 0.54, 9.02, 0.32, lintel);
    for (const y of [0.22, 5.71, 8.94]) band(x - 0.05, x + 0.57, y, y + 0.24, 0.42, cornice);
  }
  band(0.52, split - 0.52, 3.74, 4.12, 0.14, slate, inset);
  lights(glass, upper, 0.52, split - 0.52, 4.12, 5.66, 5, bronze);
  band(0.52, split - 0.52, 5.66, 6.15, 0.18, precast, inset);
  band(0.44, split - 0.44, 5.99, 6.18, 0.36, cornice, inset);
  const pitch = (split - 1.04) / 3;
  for (let i = 0; i < 3; i++) {
    const x = 0.52 + (i + 0.5) * pitch;
    sash(glass, upper, x, pitch - 0.42, 6.23, 8.73, i);
    if (i < 2) band(x + pitch / 2 - 0.15, x + pitch / 2 + 0.15, 6.18, 8.78, 0.11, lintel, inset);
  }
  band(0, split, 8.78, 9.56, 0.14, precast, -0.62);
  band(0, split, 8.81, 9.02, 0.36, cornice);
  // Pressed cove and overhanging drip above the shallow frieze.
  mass.loft(rect(0, split, 0.22, -0.62), rect(-0.06, split + 0.06, 0.72, -0.62),
    9.56, 10.04, lintel, { soffit: true });
  band(-0.08, split + 0.08, 10.04, 10.18, 0.78, cornice, -0.66);
  band(-0.13, split + 0.13, 10.18, 10.31, 0.86, silver, -0.7);
  canopy(mass, f, 0.28, split - 0.28, 3.06, 3.89, 1.11, slate);

  // Recess both ranks of triple lights in the brickwork. Continuous
  // piers rise past the coping, framing two stepped parapet panels.
  const centre = (split + w) / 2;
  const reveal = face(mass, point(split, inset), point(w, inset));
  const brickBand = (l, r, base, h, out, tone, back = inset) => {
    band(l, r, base, h, out, tone, back);
    brickFace(brick, point(l, out), point(r, out), h, tone, base, { rise: base, offset: l });
  };
  for (const x of [split + 0.26, centre, w - 0.26]) {
    const h = x === centre ? 13.31 : 13.02;
    brickBand(x - 0.26, x + 0.26, x === centre ? 4.09 : 0, h, 0.33, masonry[2]);
    band(x - 0.33, x + 0.33, h, h + 0.2, 0.48, lintel, -0.49);
  }
  for (const left of [split, centre]) {
    const l = left + (left === split ? 0.52 : 0.26), r = l + (w - split) / 2 - 0.78;
    for (const y of [4.63, 8.4]) {
      lights(glass, reveal, l - split, r - split, y, y + 2.65, 3, bronze);
      band(l, r, y + 1.92, y + 2.02, -0.12, bronze, inset);
      band(l, r, y - 0.17, y, 0.22, lintel, inset);
      band(l, r, y + 2.65, y + 2.76, 0.03, recess, inset);
    }
    brickBand(l, r, 4.09, 4.46, 0.06, masonry[0]);
    brickBand(l, r, 7.39, 8.23, 0.04, masonry[2]);
    brickBand(l, r, 11.16, 12.69, 0.08, masonry[0]);
    band(l, r, 11.28, 11.57, 0.41, lintel, inset);
    const a = l + 0.42, b = r - 0.42;
    brickBand(a, b, 11.79, 12.98, 0.18, masonry[2], -0.4);
    band(a - 0.06, b + 0.06, 12.98, 13.14, 0.31, cornice, -0.45);
    for (const [u, v] of [[l, a], [b, r]]) band(u, v, 12.69, 12.85, 0.24, cornice, -0.44);
  }
  band(split, w, 3.74, 4.09, 0.47, bronze, inset);

  brickFace(brick, ring[1], loft[0], top, masonry[0], low);
  partyWall(mass, brick, shop[5], ring[5], low, [10.02, 9.61, 9.23], masonry[2], true);
  partyWall(mass, brick, loft[1], ring[0], top, [12.83, 12.37, 11.99], masonry[0]);
  partyWall(mass, brick, loft[0], ring[1], top, [12.83, 12.37, 11.99], masonry[0], true);
  loftLight(mass, glass, loft, top);

  // Carry the service stair up above the lower roof and expose
  // the upper part of the adjoining loft wall over the landing.
  const join = face(mass, loft[0], ring[1]);
  const stair = [...ring.slice(1, 5), point(3, -36), join.point(36)];
  mass.block(stair, { base: low, top: 11.23, tone: masonry[2], roof: roofs[2] });
  roofSheets(decks, stair, 11.25, 1);
  for (const i of [3, 4]) {
    const side = face(mass, stair[i], stair[i + 1]);
    brickFace(brick, stair[i], stair[i + 1], 11.23, masonry[2], low, { rise: low });
    side.band(0, side.length, 11.23, 11.49, 0.1, lintel, -0.32);
  }
  for (let j = 0; j < 5; j++) {
    const back = face(mass, ring[j], ring[j + 1]);
    const { length, point, band } = back;
    const h = j === 0 ? top : j === 4 ? low : 11.23;
    brickFace(brick, point(0), point(length), h, masonry[0]);
    band(0, length, h, h + 0.26, 0.18, lintel, -0.32);
    if (j === 0) {
      loadingBay(back, glass);
      for (const y of [4.68, 8.45]) {
        lights(glass, back, 0.71, length - 0.71, y, y + 2.38, 4, slate);
        band(0.58, length - 0.58, y - 0.16, y, 0.24, lintel);
      }
    } else if (j === 2 || j === 3) {
      const sill = j === 2 ? 0.24 : 3.14;
      lights(glass, back, 0.64, length - 0.64, sill, 10.54, 3, slate, j);
      for (let y = 2.68; y < h; y += 2.07) band(0.46, length - 0.46, y, y + 0.19, 0.22, bronze);
    }
  }
}

// Share the splayed opening with the paving. The outer piers stay
// on the lot line while the door pair sits behind both display cases.
export function theatreEntry(f) {
  const c = f.length / 2;
  return vestibule(f, c - 2.58, c + 2.58, 2.36);
}

// The entrance range rises above both wings. Carry the pediment back
// to the lantern and close the exposed brick cheeks above the shoulders.
function lobbyRoof(mass, brick, glass, decks, { length: w, rect, band }, deck, top) {
  const c = w / 2, half = 3.74, spring = top + 1.04, rise = 2.03;
  const range = rect(c - half, c + half, -0.18, -6.17);
  mass.block(range, { base: top, top: spring, tone: masonry[1] });
  for (const i of [1, 2, 3]) {
    brickFace(brick, range[i], range[(i + 1) % 4], spring, masonry[1], top);
  }
  const gable = (r, out) => rect(c - r, c + r, out, -6.17);
  mass.loft(gable(half, 0.51), gable(0.04, 0.51), spring, spring + rise, lintel, { cap: true });
  const field = r => rect(c - r, c + r, 0.59, 0.48);
  mass.loft(field(3.19), field(0.025), spring + 0.12, spring + rise - 0.19, precast, { cap: true });
  for (const sign of [-1, 1]) {
    const rake = x => rect(x - 0.19, x + 0.19, 0.91, 0.39);
    mass.loft(rake(c + sign * half), rake(c), spring, spring + rise, lintel, { cap: true, soffit: true });
    const side = sign < 0 ? 3 : 1;
    const pitch = sign < 0 ? rect(c - half, c, 0.5, -6.17) : rect(c, c + half, 0.5, -6.17);
    roofSheets(decks, pitch, spring + 0.07, side, 0.81, rise / (half - 0.04));
    const a = sign < 0 ? 0.48 : c + half, b = sign < 0 ? c - half : w - 0.48;
    const slope = d => rect(a, b, d, -6.17);
    mass.loft(slope(-0.64), slope(-6.12), top, top + 0.46, slate, { cap: true });
    roofSheets(decks, slope(-0.64), top + 0.029, 0, 0.9, 0.46 / 5.48);
  }
  band(c - 0.13, c + 0.13, spring + rise, spring + rise + 0.19, 0.86, slate, -6.29);

  // The central roof light rises out of a brick curb between the
  // stepped party walls. Keep the panes on the two actual pitches.
  const width = 2.64, front = -6.68, back = -21.11;
  const sill = deck + 0.37, eave = deck + 1.68, ridge = eave + 1.17;
  const base = rect(c - width, c + width, front, back);
  mass.block(base, { base: deck, top: eave, tone: slate });
  around(mass, base, (wall, i) => lights(glass, wall, 0.1, wall.length - 0.1, sill, eave - 0.08, i % 2 ? 11 : 4, bronze));
  mass.loft(rect(c - width, c + width, front, back), rect(c - 0.06, c + 0.06, front, back),
    eave, ridge, slate, { cap: true });
  const pitch = (front - back) / 11;
  for (const side of [-1, 1]) {
    const pane = (a, b, offset, tone) => {
      const strip = x => rect(x - 0.068, x + 0.068, a, b);
      mass.loft(strip(c + side * width), strip(c + side * 0.06), eave + offset, ridge + offset, tone, { cap: true });
    };
    for (let i = 0; i <= 11; i++) {
      const a = front - i * pitch;
      if (i < 11) pane(a, a - pitch, 0.025, FRONTAGE.officeGlass[i % 4]);
      pane(a + 0.05, a - 0.05, 0.106, silver);
    }
  }
  band(c - 0.15, c + 0.15, ridge, ridge + 0.17, front + 0.12, silver, back - 0.12);
}

// Broad smoked lights return into the cast surrounds. Round the heads
// of the upper ribbons with a short quarter-circle at either end.
function theatreWindow(mass, glass, f, left, right, sill, head, radius) {
  const { point, rect } = f;
  f.panel(left, right, sill, head, bronze, 0.05);
  const pitch = (right - left) / 4;
  for (let j = 0; j < 4; j++) {
    const x = left + j * pitch;
    glass.panel(point(x + 0.031), point(x + pitch - 0.031), sill + 0.05, head - 0.04,
      recess, 0.082, windows[2]);
  }
  if (!radius) return;
  for (const end of [left, right]) {
    const cut = t => {
      const d = radius * (1 - Math.cos(t));
      return end === left ? rect(end - 0.015, end + d, 0.36, 0)
        : rect(end - d, end + 0.015, 0.36, 0);
    };
    const y = t => head - radius * (1 - Math.sin(t));
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI / 10, b = (i + 1) * Math.PI / 10;
      mass.loft(cut(a), cut(b), y(a), y(b), lintel);
    }
  }
}

function theatre({ mass, brick, formwork, glass: shops }, ring, glass, decks) {
  const f = face(mass, ring[2], ring[3]);
  const { length: w, rect, band, point } = f;
  const c = w / 2, top = 11.96;
  const deck = 10.74, depth = 0.48;
  const fold = theatreEntry(f);
  const lobby = [ring[0], ring[1], point(0, -depth), point(w, -depth), ring[4]];
  const ground = [ring[0], ring[1], point(0, -0.92), point(c - 2.58, -0.92),
    ...fold, point(c + 2.58, -0.92), point(w, -0.92), ring[4]];
  mass.block(ground, { top: 4.18, tone: recess, edges: false });
  mass.block(lobby, { base: 4.18, top: deck, tone: masonry[1], roof: roofs[1], soffit: true });
  brickFace(brick, lobby[3], lobby[4], deck, masonry[1], 7.53);
  roofSheets(decks, lobby, deck + 0.035, 2);
  const head = rect(0, w, -depth, -6.17);
  mass.block(head, { base: deck, top, tone: masonry[1], roof: roofs[2] });
  brickFace(brick, head[2], head[3], top, masonry[1], deck);
  const screen = face(mass, lobby[2], lobby[3]);
  const base = face(mass, ground[2], ground.at(-2));

  // Return the coping to the taller auditorium wall. A narrow roof
  // light follows the axis of the former lobby behind the gable.
  for (const x of [0.24, w - 0.24]) {
    for (const [near, far, height] of [[0, 4.7, 12.59], [4.7, 8.4, 12.28], [8.4, 23.97, 11.36]]) {
      band(x - 0.24, x + 0.24, deck, height, -near, masonry[1], -far);
      const flank = x < c ? [point(0, -far), point(0, -near)] : [point(w, -near), point(w, -far)];
      brickFace(brick, ...flank, height, masonry[1], deck);
      band(x - 0.31, x + 0.31, height, height + 0.16, 0.06 - near, lintel, -far);
    }
  }
  lobbyRoof(mass, brick, glass, decks, f, deck, top);

  // The wings have a deep ground-floor reveal and shallower upper
  // windows. Run the continuous stone spandrels into both jambs.
  for (const side of [-1, 1]) {
    const l = side < 0 ? 0.62 : c + 3.67, r = side < 0 ? c - 3.67 : w - 0.62;
    display(shops, base, (l + r) / 2, r - l, false);
    band(l, r, 0, 0.14, 0, cornice, -0.92);
    theatreWindow(mass, glass, screen, l, r, 4.94, 7.89, 0);
    theatreWindow(mass, glass, screen, l, r, 8.38, 11.16, 0.27);
    for (const [low, high] of [[3.83, 4.94], [7.89, 8.38], [11.16, top]]) {
      band(l, r, low, high, -0.12, lintel, -0.92);
      brickFace(formwork, point(l, -0.12), point(r, -0.12), high, lintel, low, { scale: 1.75 });
    }
    const end = side < 0 ? 0 : r;
    band(end, end + 0.62, 0, top, -0.12, lintel, -0.92);
    const a = side < 0 ? 0 : c + 3.67, b = side < 0 ? c - 3.67 : w;
    band(a, b, top - 0.23, top, 0.21, precast, -0.92);
    band(a, b, top, top + 0.61, -0.08, lintel, -0.94);
    band(a, b, top + 0.61, top + 0.74, 0.03, slate, -0.98);
  }

  shopEntry(mass, glass, fold, 4.18);
  // Project a peaked canopy over the entire fold. The ridge runs
  // perpendicular to the wall, leaving the through walk unobstructed.
  const hood = r => rect(c - r, c + r, 2.31, -0.24);
  band(c - 2.76, c + 2.76, 3.03, 3.31, 2.31, slate, -0.24);
  mass.loft(hood(2.76), hood(0.055), 3.31, 4.22, slate, { cap: true });
  band(c - 3.67, c + 3.67, 4.18, 4.55, 0.49, precast, -depth);
  for (const [a, b] of [[c - 3.67, c - 1.15], [c + 1.15, c + 3.67]]) {
    band(a, b, 4.55, 12.62, 0.17, lintel, -depth);
  }
  for (const [sill, head] of [[4.55, 5.22], [7.79, 8.93], [11.5, 12.62]]) {
    band(c - 1.15, c + 1.15, sill, head, 0.17, lintel, -depth);
  }
  const upper = face(mass, point(c - 1.15, -0.16), point(c + 1.15, -0.16));
  for (const y of [5.22, 8.93]) {
    lights(glass, upper, 0, upper.length, y, y + 2.57, 1, bronze, 1);
    band(c - 1.38, c + 1.38, y - 0.19, y, 0.36, lintel);
    for (const x of [c - 1.26, c + 1.26]) band(x - 0.11, x + 0.11, y, y + 2.57, 0.29, precast);
  }
  for (const side of [-1, 1]) {
    const x = c + side * 3.125;
    band(x - 0.545, x + 0.545, 0, 4.18, 0.09, cornice, -0.92);
    brickFace(formwork, point(x - 0.545, 0.09), point(x + 0.545, 0.09), 4.18, lintel, 0, { scale: 1.4 });
    band(x - 0.4, x + 0.4, 4.55, 12.19, 0.39, lintel);
    brickFace(formwork, point(x - 0.4, 0.39), point(x + 0.4, 0.39), 12.19, lintel, 4.55, { scale: 1.4 });
    band(x - 0.54, x + 0.54, 12.19, 12.59, 0.52, precast);
  }
  band(c - 1.72, c + 1.72, 8.03, 8.29, 0.5, lintel);
  band(c - 3.89, c + 3.89, 12.62, 13, 0.75, lintel, -0.68);
}

// The Monticello alley terminates in two open galleries and an
// exterior stair. Recess the back wall inside the Granby shop lot.
function rearGallery(mass, glass, { point, band, rect, length: w }, top) {
  const back = face(mass, point(0, -1.87), point(w, -1.87));
  back.panel(0, w, 0, top, masonry[2], 0.03);
  for (const a of [0, w - 0.71]) band(a, a + 0.71, 0, top, 0.04, masonry[0], -1.87);
  band(0.71, w - 0.71, 10.78, top, 0.04, masonry[0], -1.87);
  for (const y of [0, 3.73, 7.33]) {
    lights(glass, back, 1.07, 3.39, y + 0.07, y + 2.81, 2, bronze);
    lights(glass, back, 4.29, w - 1.06, y + 0.74, y + 2.81, 3, bronze);
    if (!y) continue;
    band(0.71, w - 0.71, y - 0.24, y, 0.08, slate, -1.87);
    for (const h of [y + 0.48, y + 1.02]) band(0.71, w - 0.71, h, h + 0.09, 0.08, bronze, -0.03);
    for (let i = 1; i < 6; i++) {
      const x = 0.71 + (w - 1.42) * i / 6;
      band(x - 0.05, x + 0.05, y, y + 1.02, 0.07, bronze, -0.02);
    }
  }
  mass.loft(rect(1.42, 1.76, 0.01, -0.91), rect(5.93, 6.27, 0.01, -0.91), 3.73, 7.33, slate, { cap: true });
  mass.loft(rect(1.48, 1.62, 0.01, -0.08), rect(5.99, 6.13, 0.01, -0.08), 4.75, 8.35, bronze, { cap: true });
}

// The two single lots between the theatres have different street
// sections. The brick loft runs back to the open stair. Next door a
// high parapet screens a lower dining room and its recessed mezzanine.
function narrowShop({ mass, brick, formwork, glass: shops }, { ring, id }, glass, decks) {
  const north = id === 408722001;
  const f = face(mass, north ? ring.at(-1) : ring[0], north ? ring[0] : ring[1]);
  const { length: w, point, band, rect } = f, mid = w / 2;
  const back = face(mass, ring[1], ring[2]);
  const rear = north
    ? [back.point(0, -1.87), back.point(back.length, -1.87), ring[3]]
    : ring.slice(2);
  const roof = north ? 12.47 : 7.53;
  const inset = north ? 0.32 : 1.22;
  const body = [point(0, -inset), point(w, -inset), ...rear];
  mass.block(body, { top: roof, tone: masonry[2], roof: roofs[north ? 2 : 0] });
  roofSheets(decks, body, roof + 0.035, 0);
  around(mass, body, (side, i) => {
    if (!i) return;
    if (north && i === 2) rearGallery(mass, glass, side, roof);
    else brickFace(brick, side.point(0), side.point(side.length), roof, masonry[2]);
    // The high exposed party wall drops in stages to the gallery.
    if (north && i === body.length - 1) {
      partyWall(mass, brick, body[0], body.at(-1), roof, [13.48, 13.12, 12.79], masonry[2], true);
      return;
    }
    side.band(0, side.length, roof, roof + 0.32, 0.02, masonry[2], -0.28);
    side.band(0, side.length, roof + 0.32, roof + 0.44, 0.08, cornice, -0.35);
  });
  // Pull the double door behind two angled display windows. The
  // limestone threshold stays inside the lot at the sidewalk level.
  const hood = north ? 1.9 : 2.31;
  const frame = [point(0.46, -0.16), point(mid - 1.45, -0.16), point(mid - 1.1, -inset + 0.03),
    point(mid + 1.1, -inset + 0.03), point(mid + 1.45, -0.16), point(w - 0.46, -0.16)];
  for (let i = 0; i < frame.length - 1; i++) {
    const pane = face(mass, frame[i], frame[i + 1]);
    if (i === 2) lights(glass, pane, 0, pane.length, 0.04, 3.1, 2, bronze, 2);
    else if (i % 2) lights(glass, pane, 0, pane.length, 0.39, 3.1, 1, bronze, 1);
    else display(shops, pane, pane.length / 2, pane.length, false);
    pane.band(0, pane.length, 0, i === 2 ? 0.04 : 0.39, 0.11, bronze, -0.09);
  }
  band(0, w, 0, 0.025, 0, lintel, -inset);
  band(0, w, 3.08, 3.39, 0.09, bronze, -inset);
  const transom = face(mass, point(0, -0.085), point(w, -0.085));
  lights(glass, transom, 0.44, w - 0.44, 3.39, 4.22, 6, bronze, 1);
  band(mid - hood, mid + hood, 3.06, 3.26, 0.59, bronze, -0.16);
  band(0, w, 4.22, 4.54, 0.24, north ? slate : lintel, -inset);

  if (north) {
    // Three deep bays over the shop. The outer brick piers rise past
    // the eaves, enclosing the recessed attic between the party walls.
    brickFace(brick, body[0], body[1], roof, masonry[0], 4.54);
    const upper = face(mass, body[0], body[1]);
    const pitch = (w - 0.9) / 3;
    for (let j = 0; j <= 3; j++) {
      const x = 0.45 + j * pitch, outer = j === 0 || j === 3;
      const r = outer ? 0.44 : 0.21, top = outer ? 13.61 : 11.62;
      band(x - r, x + r, outer ? 0 : 4.54, top, 0.13, masonry[0], -inset);
      brickFace(brick, point(x - r, 0.13), point(x + r, 0.13), top, masonry[0], outer ? 0 : 4.54, { scale: 1 });
      if (outer) {
        band(x - r, x + r, 0, 0.66, 0.18, precast);
        band(x - r - 0.04, x + r + 0.04, top, top + 0.19, 0.29, lintel, -0.61);
      }
      if (j === 3) break;
      const centre = x + pitch / 2;
      for (const y of [4.91, 8.46]) {
        sash(glass, upper, centre, 1.37, y, y + 2.53, j + 1);
        band(centre - 0.84, centre + 0.84, y - 0.17, y, 0.04, lintel, -inset);
        band(centre - 0.84, centre + 0.84, y + 2.55, y + 2.84, -0.06, precast, -inset);
      }
    }
    band(0, w, 11.58, 11.88, 0.29, precast, -inset);
    band(0.6, w - 0.6, 11.88, 12.64, 0, masonry[0], -0.54);
    brickFace(brick, point(0.89), point(w - 0.89), 12.64, masonry[0], 11.88);
    band(0.73, w - 0.73, 12.64, 13.12, 0.03, precast, -0.62);
    mass.loft(rect(0, w, 0.25, -0.61), rect(0, w, 0.87, -0.61), 13.12, 13.46, cornice, { soffit: true });
    band(0, w, 13.46, 13.63, 0.93, lintel, -0.67);
    return;
  }

  // Set the gallery and its continuous dark glazing a full bay back
  // from the pale street frame. Carry the high screen down in steps
  // towards the low roof over the rear rooms.
  for (const x of [0, w - 0.57]) {
    band(x, x + 0.57, 0, 10.16, 0.13, precast, -1.39);
    band(x, x + 0.57, 0, 0.68, 0.18, cornice, -0.1);
    band(x, x + 0.57, roof, 9.64, -1.39, masonry[1], -3.33);
    band(x, x + 0.57, roof, 8.86, -3.33, masonry[1], -5.49);
  }
  const upper = face(mass, body[0], body[1]);
  lights(glass, upper, 0.49, w - 0.49, 4.54, 7.24, 5, bronze, 2);
  for (const y of [4.66, 5.51]) band(0.57, w - 0.57, y, y + 0.09, 0.03, bronze, -0.065);
  for (let i = 0; i < 32; i++) {
    const x = 0.57 + (w - 1.14) * (i + 0.5) / 32;
    band(x - 0.022, x + 0.022, 4.54, 5.51, 0, bronze, -0.04);
  }
  band(0, w, 7.24, 7.53, 0.49, lintel, -1.39);
  band(0, w, 7.53, 10.16, 0, precast, -1.39);
  brickFace(formwork, point(0.58), point(w - 0.58), 10.16, lintel, 7.53);
  band(0.56, w - 0.56, 9.5, 9.72, 0.17, cornice, -0.04);
  band(0, w, 10.16, 10.39, 0.34, lintel, -1.49);
  // Turn the shared roof-light section down the short lot between
  // the stepped fire walls. Keep the entire ridge below the street cap.
  const along = face(mass, point(mid), point(mid, -1));
  ridgeLight(mass, glass, along.rect, roof, 5.5, 15.54, 6);
}
