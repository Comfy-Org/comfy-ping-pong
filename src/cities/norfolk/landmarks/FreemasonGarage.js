import { FRONTAGE } from '../materials.js';
import { gutter } from './NorfolkAcademy.js';
import { roofSheets } from './parts.js';
import { deckRows } from '../props/Parking.js';
import { around, brickFace, face, lights } from './StreetFront.js';

const { bronze, cornice, lintel, masonry, precast, recess, roofs, silver, slate, tires } = FRONTAGE;
const pitch = 3.18, deck = 5 * pitch, towerWidth = 7.64;

// The uppermost ramp climbs south between two turning aisles. Cut the
// actual slab away so the lower floor is visible from the hotel.
function ramp(mass, { band, rect }) {
  const left = 10.7, right = 18.2, start = 21, end = 72;
  const strip = d => rect(left, right, -d, -d - 0.24);
  mass.loft(strip(start), strip(end - 0.24), deck - pitch, deck, roofs[1], { cap: true });
  for (const x of [left - 0.36, right]) {
    band(x, x + 0.36, deck - pitch, deck + 0.84, -start, cornice, -end);
    band(x - 0.05, x + 0.41, deck + 0.84, deck + 1, -start, lintel, -end);
  }
  band(left - 0.36, right + 0.36, deck, deck + 1, -start + 0.34, precast, -start);
  return rect(left, right, -start, -end).reverse();
}

// Cast the outer frame in bays. The edge beams sit in front of the
// slab ends, while the spandrels and narrow rails step back between
// the piers. Return the tee stems into the shade under each floor.
function bays(mass, bricks, { band, point, length, rect }, start, exposed) {
  const count = Math.max(1, Math.round((length - start) / 8.1));
  const span = (length - start) / count;
  for (let j = 0; j < count; j++) {
    const x = start + span * j, l = x + 0.57, r = x + span;
    band(x, l, 0, deck + 1.12, 0.13, precast, -0.89);
    if (span < 4) continue;
    band(l, r, 0, pitch - 0.32, -0.13, masonry[1], -0.52);
    brickFace(bricks, point(l, -0.13), point(r, -0.13), pitch - 0.32, masonry[1], 0);
    if (j) band(x, x + 0.56, pitch, deck - 0.36, -4.2, roofs[1], -4.88);
    if (!exposed) continue;
    // Shoulder the shaft into the coping and pitch the sill away
    // from the brick infill. The existing walk is narrowest here.
    mass.loft(rect(l, r, 0.086, -0.27), rect(l, r, -0.115, -0.27), 0.76, 0.85, lintel, { cap: true });
    mass.loft(rect(x, l, 0.13, -0.6), rect(x - 0.12, l + 0.12, 0.19, -0.6),
      deck + 0.57, deck + 0.86, precast, { soffit: true });
    band(x - 0.12, l + 0.12, deck + 0.86, deck + 1.15, 0.2, lintel, -0.62);
    for (let k = 1; k <= 5; k++) {
      const y = k * pitch;
      band(x + 0.038, l - 0.038, y - 0.47, y + 0.6, 0.158, lintel, 0.12);
      band(l, r, y - 0.4, y - 0.31, 0.083, cornice, -0.49);
      band(l, r, y - 0.31, y - 0.17, 0.11, lintel, -0.47);
      if (k === 1) continue;
      for (const t of [0.25, 0.75]) {
        const u = l + t * (r - l);
        band(u - 0.095, u + 0.095, y - 0.58, y - 0.35, -0.31, roofs[1], -4.35);
      }
    }
  }
  for (let k = 0; k <= 5; k++) {
    const y = k * pitch;
    if (k) band(start, length, y - 0.38, y, 0.055, precast, -0.26);
    band(start, length, y, y + 0.66, k ? -0.12 : 0.055, precast, -0.32);
    band(start, length, y + 0.66, y + 0.8, k ? -0.054 : 0.1, lintel, -0.37);
    if (!k) continue;
    band(start, length, y + 1.015, y + 1.08, -0.086, slate, -0.18);
    for (let j = 0; j < count; j++) {
      const x = start + (j + 0.5) * span;
      band(x - 0.05, x + 0.05, y + 0.79, y + 1.02, -0.098, slate, -0.17);
    }
  }
}

export function freemasonDeck(mass, bricks, f, ring) {
  // Stop at the rear of the shops. A full slab through the street
  // wing would slice across the two dormers and the entrance arch.
  // The corner of the deck also stops behind the recessed stair
  // glass. A straight run to the outside pier cuts through each light.
  const stair = face(mass, ring[15], ring[0]);
  const slab = [...ring.slice(0, 9), f.point(0, -6.85), f.point(38.66, -6.85),
    f.point(38.66, -16), stair.point(1.5, -0.69), stair.point(towerWidth, -0.69), stair.point(towerWidth)];
  const well = ramp(mass, f);
  mass.block(f.rect(4, 33, -6.91, -87), { top: deck - pitch - 0.4, tone: tires });
  for (let k = 1; k <= 5; k++) {
    const y = pitch * k;
    mass.block(slab, { base: y - 0.36, top: y, tone: recess, roof: k === 5 ? roofs[0] : slate,
      holes: k === 5 ? [well] : [], soffit: true, edges: false });
  }
  around(mass, ring, (wall, i) => {
    if (i >= 8 && i < 15) return;
    bays(mass, bricks, wall, i === 15 ? towerWidth : 0, i !== 6);
  });
  // The upper landing and the offset stair leave three banks of bays.
  deckRows(mass, f, deck, [[2.05, 13, 26], [21.83, 21, 18], [33.62, 27, 20]]);
}

// Follow the curb already laid by madisonMews. The two quadratic
// bends use its eight chords each. Keep the joints normal to the
// changing tangent, with a narrow stone cap over the existing curb.
function mewsWalk(mass) {
  const line = [[-232.74, 283.2], [-232.46, 306.86]];
  const curve = (x, z, u, v) => {
    const [a, b] = line.at(-1);
    for (let i = 1; i <= 8; i++) {
      const t = i / 8, s = 1 - t;
      line.push([s * s * a + 2 * s * t * x + t * t * u, s * s * b + 2 * s * t * z + t * t * v]);
    }
  };
  curve(-232.46, 310.12, -234.74, 313.82);
  curve(-236.95, 317.38, -236.95, 321.4);
  line.push([-236.14, 364.8]);
  const angles = line.slice(1).map(([x, z], i) => Math.atan2(z - line[i][1], x - line[i][0]));
  const cuts = line.map(([x, z], i) => {
    const a = angles[i - 1] ?? angles[0], b = angles[i] ?? a;
    const k = 1 / (1 + Math.cos(a - b));
    return d => [x + d * (Math.sin(a) + Math.sin(b)) * k, z - d * (Math.cos(a) + Math.cos(b)) * k];
  });
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i];
    const length = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    const count = Math.max(1, Math.round(length / 1.52));
    const at = (t, d) => {
      const [x, z] = a(d), [u, v] = b(d);
      return [x + (u - x) * t / count, z + (v - z) * t / count];
    };
    gutter(mass, d => a(0.16 - d), d => b(0.16 - d), true);
    const gap = 0.008 * count / length;
    for (let j = 0; j < count; j++) {
      const flag = (r, l, inset) => [at(j + inset, r), at(j + 1 - inset, r),
        at(j + 1 - inset, l), at(j + inset, l)];
      mass.loft(flag(0.132, -0.132, gap), flag(0.12, -0.12, gap * 2), 0.102, 0.118,
        j % 3 ? precast : cornice, { cap: true });
      // At the long straight the outer piers encroach on the rear
      // edge of the original concrete strip. Stop just shy of them.
      const back = i === cuts.length - 1 ? -1.31 : -1.54;
      mass.loft(flag(-0.35, back, gap), flag(-0.362, back + 0.012, gap * 2),
        0, 0.012, j % 3 ? precast : roofs[2], { cap: true });
    }
  }
}

// Horizontal brick bands carry from the balconies around the corner.
// The three-light return has a continuous white panel between floors,
// unlike the deeper slots in the lower connecting wing.
function mewsLink(mass, bricks, glass, ring, decks) {
  const side = face(mass, ring[11], ring[12]);
  const link = face(mass, ring[13], ring[14]);
  const { band, point, length: w } = link;
  const top = deck + 0.66, left = 1.66, right = 4.74;
  const field = (l, r, y, head) => {
    band(l, r, y, head, 0, masonry[0], -0.46);
    brickFace(bricks, point(l), point(r), head, masonry[0], y, { offset: l, rise: y });
  };
  band(0, w, 0, top, -0.44, cornice, -4.6);
  field(0, left, 0, top);
  field(right, w, 0, top);
  const inset = face(mass, point(0, -0.36), point(w, -0.36));
  let foot = 0;
  for (let k = 0; k < 3; k++) {
    const sill = 5.17 + 3.62 * k, head = sill + 2.68;
    field(left, right, foot, sill);
    foot = head;
    lights(glass, inset, left, right, sill, head, 3, lintel, k);
    for (let j = 0; j <= 3; j++) {
      const x = left + (right - left) * j / 3;
      band(x - 0.052, x + 0.052, sill, head, -0.19, lintel, -0.37);
    }
    band(left, right, head - 0.69, head - 0.59, -0.165, lintel, -0.36);
    band(left - 0.11, right + 0.11, sill - 0.17, sill, 0.14, lintel, -0.38);
    band(left - 0.09, right + 0.09, head, head + 0.12, 0.094, precast, -0.36);

    // Keep the reflective planes on the apartment end. Return the
    // vertical stiles and transom across the existing glazing.
    for (let j = 0; j <= 3; j++) {
      const x = 1.4 + j * 1.2;
      side.band(x - 0.066, x + 0.066, sill, head, 0.19, lintel, 0.046);
    }
    side.band(1.32, 5.08, head - 0.61, head - 0.51, 0.204, lintel, 0.05);
    side.band(1.19, 5.21, sill - 0.14, sill, 0.22, lintel);
    if (k < 2) {
      side.band(1.26, 5.14, head, sill + 3.48, 0.087, precast);
      for (let j = 0; j < 3; j++) {
        const x = 1.4 + j * 1.2;
        side.band(x + 0.016, x + 1.184, head + 0.09, sill + 3.41, 0.12, lintel, 0.08);
      }
    }
  }
  field(left, right, foot, top);
  band(-0.1, w, top - 0.45, top - 0.31, 0.18, precast, -0.3);
  mass.loft(link.rect(-0.1, w, 0.18, -0.32), link.rect(-0.22, w, 0.42, -0.32),
    top - 0.31, top - 0.08, lintel, { soffit: true });
  band(-0.26, w, top - 0.08, top + 0.09, 0.46, roofs[0], -0.48);
  roofSheets(decks, link.rect(0, w, -0.48, -4.6), top + 0.024, 0, 0.85);

  const street = face(mass, ring[10], ring[11]);
  // Carry the deep stone frieze and drip around the end pavilion.
  // Its outer edge overhangs the white panels above the third sash.
  for (const [wall, l, r] of [[street, 35.1, street.length], [side, 0, side.length]]) {
    const faceWidth = (r - l) / 3;
    for (let j = 0; j < 3; j++) {
      const a = l + j * faceWidth;
      wall.band(a + 0.012, a + faceWidth - 0.012, 16.63, 17.49, 0.16, precast);
    }
    wall.band(l - 0.2, r + 0.2, 16.51, 16.63, 0.22, lintel);
    mass.loft(wall.rect(l - 0.19, r + 0.19, 0.19, 0),
      wall.rect(l - 0.44, r + 0.44, 0.44, 0), 17.49, 17.73, cornice, { soffit: true });
    wall.band(l - 0.49, r + 0.49, 17.73, 17.93, 0.49, lintel, -0.12);
  }
  side.band(0, side.length, 0, 0.28, 0.095, cornice);
  street.band(35.1, street.length + 0.095, 0, 0.28, 0.113, cornice);
  for (let j = 1; j <= 4; j++) {
    side.band(0, side.length, j * 0.9, j * 0.9 + 0.08, 0.096, masonry[2]);
  }
  for (const y of [4.56, 8.18, 11.8, 15.42]) {
    for (const [l, r] of [[0, 1.26], [5.14, side.length]]) side.band(l, r, y, y + 0.12, 0.067, masonry[3]);
    street.band(35.1, street.length + 0.067, y, y + 0.12, 0.106, masonry[3]);
  }
}

// The stair wall presents a solid brick blade beside the glass and
// a field of pale panels above the link. Leave the brick backing
// visible in the joints between panels.
function towerSide(bricks, { band, point, length: w }, shoulder) {
  const blade = w - 0.94;
  band(blade, w + 0.12, 0, shoulder, 0.1, masonry[2], -0.57);
  brickFace(bricks, point(blade, 0.1), point(w + 0.12, 0.1), shoulder, masonry[2], 0, { scale: 1 });
  const turn = w - 2.39;
  band(0, blade, 0, shoulder, 0.026, masonry[0], -0.64);
  for (let i = 0; i < 5; i++) {
    const y = i * pitch;
    band(turn, blade, y + 0.36, y + pitch - 0.32, 0.066, precast, 0.014);
  }
  for (let j = 0; j < 4; j++) {
    const l = blade * j / 4, r = blade * (j + 1) / 4;
    const base = j === 3 ? deck : deck + 0.64;
    band(l + 0.012, r - 0.012, base, shoulder - 0.19, 0.08, precast, 0.02);
  }
  band(0, blade, shoulder - 0.19, shoulder, 0.15, lintel, -0.13);
}

// On Madison Mews the stair stands one bay behind the apartments.
// Recess the whole curtain wall between the two brick blades.
export function mewsTower(mass, bricks, glass, ring, decks) {
  mewsWalk(mass);
  mewsLink(mass, bricks, glass, ring, decks);
  const f = face(mass, ring[15], ring[0]);
  const { band, point, rect } = f;
  const w = towerWidth, depth = 7.85, shoulder = 19.42, crown = 22.35;
  const outline = rect(0, w, 0, -depth);
  band(0, w, 0, shoulder, -0.62, masonry[2], -depth);
  around(mass, outline, (side, i) => {
    const { length, band, point } = side;
    if (i === 0) return;
    if (i === 3) return towerSide(bricks, side, shoulder);
    band(0, length, deck, shoulder, 0.09, masonry[1], -0.2);
    brickFace(bricks, point(0, 0.09), point(length, 0.09), shoulder, masonry[1], deck);
    if (i === 2) side.panel(2.1, 4.3, deck, deck + 2.62, bronze, 0.14);
  });
  for (const x of [0, w - 0.79]) {
    band(x, x + 0.79, 0, shoulder, 0.12, masonry[2], -0.67);
    brickFace(bricks, point(x, 0.12), point(x + 0.79, 0.12), shoulder, masonry[2], 0, { scale: 1 });
  }
  const inset = face(mass, point(0, -0.39), point(w, -0.39));
  const pier = (l, r, y, h) => {
    band(l, r, y, h, 0.044, masonry[1], -0.66);
    brickFace(bricks, point(l, 0.044), point(r, 0.044), h, masonry[1], y, { offset: l, rise: y });
  };
  for (const [a, b] of [[0.79, 2.36], [5.28, w - 0.79]]) pier(a, b, 0, 2.94);
  pier(0.79, w - 0.79, 2.94, 3.55);
  lights(glass, inset, 2.36, 5.28, 0.08, 2.94, 2, bronze);
  for (const x of [2.36, 3.82, 5.28]) band(x - 0.055, x + 0.055, 0.08, 2.94, -0.19, bronze, -0.39);
  for (const x of [3.62, 4.02]) band(x - 0.028, x + 0.028, 0.94, 1.51, -0.12, silver, -0.33);
  band(2.36, 5.28, 0, 0.08, 0.11, cornice, -0.66);
  band(2, 5.64, 2.98, 3.16, 1.07, lintel, -0.49);
  band(1.96, 5.68, 3.16, 3.23, 1.11, roofs[1], -0.51);
  for (let j = 0; j < 3; j++) {
    const a = 0.79 + j * 2.02;
    pier(a, a + 0.16, 3.55, 5.38);
    lights(glass, inset, a + 0.16, a + 1.86, 3.55, 5.38, 1, bronze, j);
    pier(a + 1.86, a + 2.02, 3.55, 5.38);
  }
  pier(0.79, w - 0.79, 5.38, 5.87);
  const rise = (shoulder - 5.87) / 9;
  for (let k = 0; k < 9; k++) {
    const y = 5.87 + k * rise;
    lights(glass, inset, 0.79, w - 0.79, y, y + rise, 3, silver, k);
    band(0.79, w - 0.79, y - 0.051, y + 0.051, -0.205, silver, -0.43);
  }
  for (let i = 0; i <= 3; i++) {
    const x = 0.79 + (w - 1.58) * i / 3;
    band(x - 0.086, x + 0.086, 5.84, shoulder, -0.055, lintel, -0.47);
  }
  // The lantern stands on a flared sill. Set the four banks of
  // glass behind the corner posts and carry the brackets out from
  // the intervening piers to the underside of the projecting roof.
  const rim = d => rect(-d, w + d, d, -depth - d);
  mass.loft(rim(0.12), rim(0.42), shoulder, shoulder + 0.23, precast, { soffit: true });
  mass.block(rim(0.42), { base: shoulder + 0.23, top: shoulder + 0.46, tone: lintel });
  mass.block(rim(-0.46), { base: shoulder + 0.46, top: crown, tone: recess });
  around(mass, outline, (side, i) => {
    const n = i % 2 ? 3 : 4, step = (side.length - 0.58) / n;
    const head = crown - 0.59;
    const inset = face(mass, side.point(0, -0.39), side.point(side.length, -0.39));
    for (let j = 0; j <= n; j++) {
      const x = 0.29 + j * step;
      side.band(x - 0.3, x + 0.3, shoulder + 0.46, crown, 0.08, precast, -0.49);
      const brace = d => side.rect(x - 0.11, x + 0.11, d, 0.05);
      mass.loft(brace(0.16), brace(0.88), crown - 0.82, crown, lintel, { soffit: true });
      if (j === n) continue;
      const l = x + 0.3, r = x + step - 0.3;
      side.band(l, r, head, crown - 0.23, 0.071, precast, -0.48);
      lights(glass, inset, l, r, shoulder + 0.46, head, 1, lintel, j);
      inset.band(l, r, head - 0.95, head - 0.86, 0.14, silver);
      side.band(l - 0.04, r + 0.04, shoulder + 0.46, shoulder + 0.54, 0.14, lintel, -0.46);
    }
    side.band(0, side.length, crown - 0.23, crown, 0.19, lintel, -0.48);
    side.band(-1, side.length + 1, crown + 0.12, crown + 0.19, 1, precast, 0.91);
  });
  mass.block(rim(0.94), { base: crown, top: crown + 0.19, tone: lintel, soffit: true });
  mass.block(rim(0.99), { base: crown + 0.19, top: crown + 0.36, tone: slate,
    holes: [rim(0.67).reverse()], soffit: true, edges: false });
  roofSheets(decks, rim(0.68), crown + 0.21, 0, 0.81);
}
