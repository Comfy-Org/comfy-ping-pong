import { FRONTAGE as t } from '../materials.js';
import { edge } from './Frontage.js';

// Mullion stations also set the door jambs, kick plates and transoms.
// The surrounds stay close to the surveyed wall at pedestrian height.
export function curtainWall(mass, face, start, end, base, top, { rows = 2, pitch = 2.4, doors = [] } = {}) {
  const { point, band } = face;
  const count = Math.max(1, Math.round((end - start) / pitch)), step = (end - start) / count;
  const glass = (a, b, lo, hi, low, high, offset = .046) =>
    mass.panel(point(a), point(b), lo, hi, low, offset, high);
  glass(start, end, base, top, t.recess, t.slate, .024);
  const split = doors.length ? 2.67 : base + (top - base) / rows;
  for (let j = 0; j < count; j++) {
    const a = start + j * step, b = a + step, door = doors.includes(j);
    for (let k = 0; k < rows; k++) {
      const low = k ? split + (k - 1) * (top - split) / (rows - 1) : base;
      const high = split + k * (top - split) / (rows - 1);
      glass(a + .06, b - .06, low + .055, high - .055, j % 3 ? t.lancet : t.glass, k ? t.sky : t.windows[3]);
    }
    if (door) {
      const mid = (a + b) / 2;
      glass(a, b, .03, split, t.lancet, t.sky, .074);
      band(mid - .052, mid + .052, .04, split, .13, t.silver);
      band(a, b, .04, .22, .125, t.slate);
      band(a, b, .95, 1.035, .135, t.silver);
    }
    if (j) band(a - .053, a + .053, door || doors.includes(j - 1) ? 0 : base, top, .12, t.silver);
  }
  band(start - .09, start + .04, base, top, .15, t.slate);
  band(end - .04, end + .09, base, top, .15, t.slate);
  band(start, end, top, top + .13, .22, t.silver);
  if (!doors.length) band(start, end, base - .13, base, .18, t.slate);
  else band(start, end, split - .07, split + .07, .15, t.silver);
}

function gallery(mass, face, windows) {
  const { length, point, band } = face;
  const bays = Math.round(length / 5.5);
  for (let i = 0; i < bays; i++) {
    const a = length * i / bays, b = length * (i + 1) / bays;
    if (i) {
      band(a - .115, a + .115, 0, 4.7, .14, t.paint[1]);
      mass.panel(point(a - .045), point(a + .045), 5.2, 16.6, t.windows[3], .016);
    }
    curtainWall(mass, face, a + .24, b - .24, .52, 4.42);
  }
  for (const y of [6.15, 8.45, 13.25, 15.55]) band(0, length, y, y + .064, .055, t.paint[1]);
  for (const [a, b] of windows) {
    curtainWall(mass, face, a, b, 9.3, 12.4);
    band(a - .25, b + .25, 12.54, 12.74, .76, t.paint[0]);
  }
}

// Ridge caps and seams follow the actual slope breaks of the two roofs.
function roofRibs(mass, rect, a, b, left, right, inL, inR, base, top) {
  const rib = (x, z) => rect(x - .075, x + .075, z - .1, z + .1);
  for (let x = a; x <= b; x += 6) {
    for (const [l, h] of [[left, inL], [right, inR]]) {
      mass.loft(rib(x, l), rib(x, h), base, top + .14, t.silver, { cap: true });
    }
    mass.block(rect(x - .075, x + .075, inL, inR), { base: top, top: top + .14, tone: t.silver, edges: false });
  }
}

export function museumEnvelope(mass, { plan, rect, wing, terminal, hall }) {
  const side = (ring, i) => edge(mass, ring[i], ring[(i + 1) % ring.length]);
  gallery(mass, side(plan, 0), [[5, 32], [42, 87], [116, 148]]);
  gallery(mass, side(plan, 9), [[4, 27], [37, 62], [68, 84]]);
  // Shorter window files wrap the theatre and the return at the quay.
  for (const i of [1, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13]) {
    const face = side(plan, i), end = face.length - .36;
    curtainWall(mass, face, .36, end, .55, 4.49);
    curtainWall(mass, face, .36, end, 9.3, 12.4);
    face.band(0, face.length, 12.55, 12.78, .56, t.paint[0]);
  }
  for (const i of hall.keys()) {
    const face = side(hall, i);
    face.band(0, face.length, 20.85, 21.24, .38, t.lintel);
    for (let x = 1; x < face.length - .8; x += 3.3) {
      face.band(x, x + .14, 17.04, 20.85, .19, t.paint[1]);
    }
  }
  // Take the exhibition cladding around the window reveals beside
  // the folded glass. The brick fan continues to the shop doors.
  const entry = side(plan, 2);
  curtainWall(mass, entry, .52, 6.65, .55, 4.38);
  for (let j = 0; j < 2; j++) {
    const a = 38.65 + j * 10.67;
    curtainWall(mass, entry, a, a + 10.1, .55, 4.42, { doors: [1] });
    entry.band(a - .12, a + 10.22, 3.18, 3.52, 2.06, t.awnings[1]);
    entry.band(a - .12, a + 10.22, 3.13, 3.24, 2.08, t.silver, 1.94);
  }
  for (const [a, b] of [[0, 7], [38, entry.length]]) {
    for (const y of [6.15, 8.45, 13.25, 15.55]) {
      // Stop the seams at the jambs of the upper window.
      const start = y > 8 && y < 14 && a > 0 ? 52.18 : a;
      entry.band(start, b, y, y + .062, .06, t.paint[1]);
    }
  }
  const skylight = rect(108, 126, 9, 35);
  for (let i = 0; i < 4; i++) {
    const face = side(skylight, i);
    curtainWall(mass, face, .1, face.length - .1, 26, 27.95);
    face.band(0, face.length, 28.08, 28.25, .32, t.paint[0], -.24);
  }
  roofRibs(mass, rect, 9, 93, 1.5, 26, 6, 21, 18, 20.2);
  roofRibs(mass, terminal.rect, 33, 90, -20, 7, -10, -3, 12.5, 17.5);

  // The terminal turns around the end of the slip. Keep one continuous
  // brow over the glass and open the shop bays towards the landings.
  for (let i = 0; i < wing.length; i++) {
    const face = side(wing, i), { length, band } = face;
    const shops = i === 2;
    curtainWall(mass, face, .23, length - .23, 5.57, 10.97, { rows: 3 });
    band(0, length, 11.14, 11.49, .73, t.lintel);
    band(0, length, 12.36, 12.66, .24, t.slate);
    const count = Math.max(1, Math.round(length / 10));
    for (let j = 0; j < count; j++) {
      const a = length * j / count + .48, b = length * (j + 1) / count - .48;
      curtainWall(mass, face, a, b, .53, 4.54, { doors: shops ? [1] : [] });
      if (shops) {
        band(a - .2, b + .2, 3.36, 3.65, 1.85, t.awnings[j % 2 ? 1 : 2]);
        band(a - .2, b + .2, 3.28, 3.39, 1.88, t.lintel, 1.69);
      }
    }
  }
}
