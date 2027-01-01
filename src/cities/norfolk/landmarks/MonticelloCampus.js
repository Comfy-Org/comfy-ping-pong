import { FRONTAGE } from '../materials.js';
import { brickFace, face } from './StreetFront.js';

const { bronze, slate, silver, cornice, lintel, precast, masonry, brick, recess, sky, windows } = FRONTAGE;

// Use the same centres for the theatre shutters, aprons and curb cuts.
export const courtDepth = 1.64;
export function courtBays(length) {
  const pitch = length / 5;
  return Array.from({ length: 5 }, (_, i) => {
    const dock = i > 0 && i < 4;
    const x = (i + 0.5) * pitch, half = dock ? 2.32 : 1.74;
    return { a: i * pitch, b: (i + 1) * pitch, l: x - half, r: x + half, dock };
  });
}

// Both campus buildings present five bays to the tracks. Pull the
// solid backing in from Monticello so the doors sit behind the piers.
// The side walls still meet the surveyed corners at the outer reveals.
export function campusCore(mass, ring, i) {
  const f = face(mass, ring[i], ring[i + 1]);
  const core = ring.slice();
  core.splice(i, 2, f.point(0, -0.93), f.point(f.length, -0.93));
  return core;
}

// Carry the same bond and coursing through the spandrels, across the
// piers and into both jambs. The recessed core closes the deep openings.
function skin(batch, wall, tone, scale = 1, backing = tone) {
  const { point, band } = wall;
  return (l, r, y, head, depth = 0) => {
    band(l, r, y, head, depth, backing, -0.96);
    brickFace(batch, point(l, depth), point(r, depth), head, tone, y, { offset: l, rise: y, scale });
  };
}

// The east entrance photo in TCC's Norfolk master plan shows a pale
// metal grid over broad blue lights. A single reflection spans each
// vertical strip, behind the rails and the narrow projecting caps.
function grid(glass, wall, l, r, sill, head, depth, cols, rails, frame, seed) {
  const { band, point } = wall;
  const pitch = (r - l) / cols;
  band(l, r, sill, head, depth, recess, -0.95);
  for (let i = 0; i < cols; i++) {
    const a = l + pitch * i;
    glass.panel(point(a + 0.035), point(a + pitch - 0.035), sill + 0.04, head - 0.04,
      windows[(seed + i) % 3], depth + 0.022, frame === silver ? sky : windows[3]);
  }
  for (let i = 0; i <= cols; i++) {
    const x = l + pitch * i;
    band(Math.max(l, x - 0.047), Math.min(r, x + 0.047), sill, head, depth + 0.13, frame, depth);
  }
  for (const y of [sill, ...rails, head - 0.076]) {
    band(l, r, y, y + 0.076, depth + 0.102, frame, depth);
  }
}

// The door leaves are a fixed width even where the last bay is
// shortened by the court. Splay the sidelights back to the door frame
// and bridge the whole recess with a dark, clear transom.
function entry(mass, glass, f, l, r, head, frame, seed) {
  const { band, point } = f;
  const x = (l + r) / 2, half = 1.04;
  const door = face(mass, point(x - half, -.88), point(x + half, -.88));
  const jamb = -.29;
  for (const [a, b] of [[point(l, jamb), point(x - half, -.88)],
    [point(x + half, -.88), point(r, jamb)]]) {
    const side = face(mass, a, b);
    side.band(0, side.length, 0, 2.84, 0, recess, -.08);
    glass.panel(a, b, .24, 2.69, windows[2], .022, sky);
    side.band(0, side.length, 0, .24, .065, frame, -.02);
    side.band(0, side.length, 2.69, 2.84, .085, frame, -.02);
    side.band(0, .074, .24, 2.69, .074, frame, -.02);
    side.band(side.length - .074, side.length, .24, 2.69, .074, frame, -.02);
  }
  for (const u of [0, half]) {
    glass.panel(door.point(u), door.point(u + half), .22, 2.69, recess, .032, windows[seed % 3]);
    door.band(u, u + half, 0, .22, .104, frame);
    door.band(u + .07, u + half - .07, .98, 1.08, .11, frame);
  }
  for (const u of [-half, 0, half]) band(x + u - .066, x + u + .066, .22, 2.69, -.74, frame, -.915);
  for (const u of [x - .18, x + .18]) band(u - .03, u + .03, .91, 1.62, -.66, silver, -.86);
  band(l, r, 2.69, 2.84, jamb + .05, frame, -.96);
  grid(glass, f, l, r, 2.84, head, jamb, 4, head > 4.5 ? [3.79] : [], frame, seed);
}

// In the campus plan's east entrance photo the three broad windows
// have a dark top light and four bands of softly reflecting green
// glass. Keep the heads recessed behind the pale, continuous lintel.
function theatreLights(glass, { point, band }, l, r) {
  const sill = .56, head = 3.88, depth = -.56;
  const rows = 4, pitch = (head - sill) / rows;
  band(l, r, 0, sill, .045, precast, -.96);
  band(l, r, sill, 4.8, depth, recess, -.96);
  for (let i = 0; i < rows; i++) {
    const y = sill + i * pitch;
    glass.panel(point(l), point(r), y, y + pitch, FRONTAGE.rotundaGreen, depth + .025, windows[2]);
    band(l, r, y, y + .067, depth + .17, silver, depth);
  }
  glass.panel(point(l), point(r), head, 4.8, recess, depth + .025, windows[1]);
  for (let j = 0; j <= 4; j++) {
    const u = l + j * (r - l) / 4;
    band(Math.max(l, u - .042), Math.min(r, u + .042), sill, 4.8, depth + .121, silver, depth);
  }
  band(l, r, head - .05, head + .05, depth + .19, silver, depth);
  band(l, r, 4.69, 4.8, -.11, bronze, depth);
  band(l, r, sill - .087, sill, .114, lintel, depth);
}

// The low Walker range has a broad uninterrupted orange brick belt
// above the service doors. Change from narrow singles to paired sash
// towards the theatre, with recessed headers below the parapet.
function walkerFront({ mass, brick: bricks }, glass, f, top) {
  const { length: w, band, point } = f;
  const clay = skin(bricks, f, masonry[1]);
  const pitch = w / 5, sill = 6.86, head = 9.51;
  clay(0, w, 4.12, sill);
  // Recess the upper fields and let the corner and party wall
  // continue up past the brick belt to the parapet.
  clay(0, w, head, top, -.084);
  for (const y of [9.94, 10.28]) band(0, w, y, y + 0.102, 0.09, brick[0], -.1);
  band(0, w, 6.32, 6.5, 0.24, brick[0]);
  band(0, w, 6.26, 6.32, .135, masonry[2]);
  for (const [a, b] of [[0, .61], [w - .61, w]]) clay(a, b, 4.12, top, .114);
  band(0, w, 4.02, 4.12, 0.095, bronze, -0.96);
  for (let j = 0; j < 5; j++) {
    const a = j * pitch, b = a + pitch, x = (a + b) / 2;
    const l = a + 0.53, r = b - 0.53;
    clay(a, l, 0, 4.02);
    clay(r, b, 0, 4.02);
    if (j === 1) {
      entry(mass, glass, f, l, r, 4.02, bronze, j);
    } else if (j < 3) {
      clay(l, r, 0, 0.57);
      grid(glass, f, l, r, 0.57, 4.02, -0.38, 4, [2.59, 3.28], bronze, j);
      band(l, r, 0.42, 0.57, 0.08, cornice, -0.44);
    } else {
      // Folded panels between deep guides, with borrowed lights
      // in the upper section. Keep the track behind the jambs.
      band(l, r, 0, 3.04, -0.46, recess, -0.96);
      for (const u of [l, r - 0.11]) band(u, u + 0.11, 0, 3.04, -0.19, slate, -0.46);
      for (let k = 0; k < 7; k++) {
        const y = 0.04 + k * 0.43;
        if (k === 5) {
          grid(glass, f, l + 0.11, r - 0.11, y, y + 0.41, -0.45, 5, [], slate, j);
        } else {
          band(l + 0.11, r - 0.11, y, y + 0.408, -0.36, cornice, -0.46);
          f.panel(l + 0.12, r - 0.12, y + 0.032, y + 0.36, silver, -0.35, FRONTAGE.roofs[1]);
        }
      }
      grid(glass, f, l, r, 3.04, 4.02, -0.43, 5, [], bronze, j);
    }
    const centres = j === 0 ? [x] : [x - 0.81, x + 0.81];
    let start = a;
    for (const u of centres) {
      const left = u - 0.59, right = u + 0.59;
      clay(start, left, sill, head, -.084);
      grid(glass, f, left, right, sill, head, -0.51, 1, [8.17], bronze, j);
      band(left - 0.08, right + 0.08, sill - 0.12, sill, 0.14, brick[0], -0.54);
      for (const t of [left, right]) band(t - .059, t + .059, sill, head, -.18, masonry[2], -.53);
      band(left - 0.06, right + 0.06, head, head + 0.28, 0.061, masonry[2], -0.34);
      brickFace(bricks, point(left - 0.06, 0.061), point(right + 0.06, 0.061),
        head + 0.28, brick[0], head, { offset: left, rise: head });
      start = right;
    }
    clay(start, b, sill, head, -.084);
  }
  // Close the Freemason return to the height of its existing corner cap.
  for (const [l, r, rise] of [[0, 0.61, 0.87], [0.61, w - 0.61, 0.55], [w - 0.61, w, 0.87]]) {
    clay(l, r, top, top + rise, 0.06);
    band(l, r, top + rise, top + rise + 0.14, 0.14, precast, -1.02);
  }
}

// Roper's street wall has three distinct layers. The tall ground
// lights sit behind the brick frame, four steel lights fill each bay
// above, and the upper triples share one long, slightly inset attic.
function roperFront({ mass, brick: bricks, formwork }, glass, f, top) {
  const { length: w, band, point } = f;
  const clay = skin(bricks, f, masonry[3]);
  const stone = skin(formwork, f, lintel, 2.6, precast);
  const pitch = w / 5, sill = 5.89, head = 8.76;
  clay(0, w, 4.94, sill);
  clay(0, w, head, 9.72);
  for (const y of [8.98, 9.38]) band(0, w, y, y + 0.11, 0.095, brick[1]);
  band(0, w, 4.8, 4.94, 0.11, precast, -0.96);
  band(0, w, 9.72, 9.85, 0.19, lintel, -0.96);
  // The court wall occupies the last jamb's full depth. Stop the
  // glass before it, and carry the stone around this solid corner.
  const inset = -0.36, end = w - courtDepth - 0.09;
  stone(0, end, 9.85, 10.28, inset);
  stone(0, end, 13.24, top + 0.24, inset);
  band(0, end, 9.85, 9.94, .054, cornice, -.43);
  band(0, end, 13.98, 14.05, inset + .086, precast, inset);
  band(0, end, top + .14, top + .24, inset + .11, lintel, inset);
  stone(end, w, 9.85, top + 1.22, 0.12);
  for (let j = 0; j < 5; j++) {
    const a = pitch * j, b = a + pitch;
    const l = a + 0.42, r = j === 4 ? end : b - 0.42;
    const x = (l + r) / 2;
    const door = j === 0 || j === 4;
    for (const [u, v] of [[a, l], [r, b]]) {
      const depth = u === end ? 0.055 : 0;
      clay(u, v, 0.34, 4.8, depth);
      band(u, v, 0, 0.34, 0.07, cornice, -0.96);
      clay(u, v, sill, head, depth);
    }
    if (door) {
      for (const [u, v] of [[l, l + 0.42], [r - 0.42, r]]) {
        band(u, v, 0, 0.34, 0.07, cornice, -0.96);
        stone(u, v, 0.34, 4.8, 0.046);
      }
      entry(mass, glass, f, l + 0.42, r - 0.42, 4.8, silver, j);
    } else {
      theatreLights(glass, f, l, r);
    }
    grid(glass, f, l, r, sill, head, -.53, 4, [6.83, 7.78], silver, j);
    // Recessed metal returns and a rolled head separate the glazing
    // from the brick jambs along the oblique view down the tracks.
    for (const u of [l, r - .085]) band(u, u + .085, sill, head, -.13, cornice, -.54);
    band(l, r, head - .082, head, -.12, bronze, -.54);
    band(l - 0.06, r + 0.06, sill - 0.11, sill, 0.12, cornice, -0.56);

    const span = 1.26;
    let start = a;
    for (const centre of [x - span, x, x + span]) {
      const left = centre - 0.51, right = centre + 0.51;
      stone(start, left, 10.28, 13.24, inset);
      grid(glass, f, left, right, 10.28, 13.24, -0.76, 1, [11.59], silver, j);
      start = right;
    }
    stone(start, Math.min(b, end), 10.28, 13.24, inset);
    band(x - 1.89, x + 1.89, 10.16, 10.28, inset + .16, lintel, -.81);
  }
  // Thin metal coping along the whole elevation. Step the roof back
  // from the street, tying the higher southern return into the shed.
  band(0, end, top + 0.24, top + 0.36, inset + .18, silver, -1.08);
  band(end, w, 14.02, 14.31, 0.41, cornice, 0.1);
  band(end, w, top + 0.43, top + 1.03, 0.31, lintel, 0.1);
  band(end, w, top + 1.03, top + 1.22, 0.48, cornice, 0.1);
  band(end, w, top + 1.22, top + 1.46, 0.64, lintel, -1.68);
  // The pale upper screen rises behind the coping at the court
  // end. Terminate its shallow pitch on the full-width stage shed
  // which rises from 4.4 m behind the facade to the fly house.
  const start = pitch * 2, front = -2.92, back = -12.3;
  const low = top + 1.34, high = top + 1.59;
  const deck = d => f.rect(start, end, d, back);
  mass.block(deck(front), { base: top, top: low, tone: precast, edges: false });
  mass.loft(deck(front), deck(back + .08), low, high, FRONTAGE.roofs[1], { cap: true });
  for (let i = 0; i <= 12; i++) {
    const x = start + .08 + (end - start - .16) * i / 12;
    const seam = d => f.rect(x - .034, x + .034, d, d - .08);
    mass.loft(seam(front), seam(back + .08), low + .042, high + .042, silver, { cap: true });
  }
  band(start - .11, end + .11, low - .12, low + .06, front + .12, lintel, front - .14);
  brickFace(formwork, point(start, front), point(end, front), low - .12, lintel, top, { scale: 2.6 });
}

export function campusFront(site, glass, f, top, theatre) {
  if (theatre) roperFront(site, glass, f, top);
  else walkerFront(site, glass, f, top);
}
