import { FRONTAGE as t } from '../materials.js';
import { tube } from './NauticusSteel.js';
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

// Horizontal aluminum courses turn the theatre corner. The slightly
// deeper sills and projecting vent hoods cast a second line of shade.
function cladding(mass, face, windows) {
  const { length, point, band } = face;
  for (const [low, high] of [[5.36, 9.2], [12.89, 16.55]]) {
    for (let y = low; y < high; y += .36) {
      mass.panel(point(0), point(length), y, y + .068, t.windows[3], .031, t.paint[1]);
    }
  }
  for (const [l, r] of windows) {
    for (let i = 0; i < 3; i++) band(l, r, 12.97 + i * .18, 13.06 + i * .18, .16, t.slate);
    band(l - .15, r + .15, 13.52, 13.68, .98, t.paint[0]);
    const n = Math.ceil((r - l) / 3.3);
    for (let i = 0; i <= n; i++) {
      const x = l + i * (r - l) / n;
      band(x - .052, x + .052, 12.72, 13.54, .75, t.paint[1]);
    }
  }
}

// Follow the convex return in plan so the viewing rail and projecting
// deck share a continuous outside edge, even on the short flats.
function theatreWalk(mass, plan) {
  const curve = plan.slice(3, 10);
  const rim = curve.map(([x, z], i) => {
    const [a, b] = curve[Math.max(0, i - 1)], [c, d] = curve[Math.min(i + 1, curve.length - 1)];
    const span = Math.hypot(c - a, d - b);
    return [x + 2.04 * (d - b) / span, z - 2.04 * (c - a) / span];
  });
  for (let i = 1; i < curve.length; i++) {
    const face = edge(mass, curve[i - 1], curve[i]);
    cladding(mass, face, []);
    mass.block([rim[i - 1], rim[i], curve[i], curve[i - 1]],
      { base: 8.76, top: 9.18, tone: t.slate, roof: t.paint[1], edges: false, soffit: true });
    const p = face.point(face.length / 2, .39);
    tube(mass, p, 0, p, 4.78, .35, t.paint[0], .35, 12);
    tube(mass, p, .05, p, .5, .42, t.windows[1]);
    tube(mass, face.point(face.length / 2, 0), 7.46, face.point(face.length / 2, 1.89), 8.8, .104, t.silver);
  }
  const rail = [curve[0], ...rim, curve.at(-1)];
  for (let i = 1; i < rail.length; i++) {
    const { point, band, length } = edge(mass, rail[i - 1], rail[i]);
    const count = Math.ceil(length / 1.82);
    for (let j = 0; j < count; j++) {
      const p = point(j * length / count);
      tube(mass, p, 9.18, p, 10.29, .049, t.slate);
    }
    for (const h of [9.46, 9.73, 10, 10.26]) band(0, length, h, h + .057, .046, t.silver, -.046);
    band(0, length, 8.99, 9.16, .06, t.lintel);
  }
}

function gallery(mass, face, windows) {
  cladding(mass, face, windows);
  const { length, point, band } = face;
  const bays = Math.round(length / 5.5);
  for (let i = 0; i < bays; i++) {
    const a = length * i / bays, b = length * (i + 1) / bays;
    if (i) {
      const p = point(a, .22);
      tube(mass, p, 0, p, 4.7, .266, t.paint[0], .266, 10);
      tube(mass, p, 0, p, .43, .317, t.windows[1]);
      tube(mass, p, 4.41, p, 4.76, .38, t.silver);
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
  theatreWalk(mass, plan);
  // Shorter window files wrap the theatre and the return at the quay.
  for (const i of [1, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13]) {
    const face = side(plan, i), end = face.length - .36;
    curtainWall(mass, face, .36, end, .55, 4.49);
    curtainWall(mass, face, .36, end, 9.3, 12.4);
    face.band(0, face.length, 12.55, 12.78, .56, t.paint[0]);
  }
  for (const i of hall.keys()) {
    const face = side(hall, i);
    for (const y of [17.4, 18.04, 18.68, 19.32, 19.96, 20.6]) {
      mass.panel(face.point(0), face.point(face.length), y, y + .071, t.windows[3], .042, t.paint[1]);
    }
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
  // Return the ribbing around both shop wings, stopping at the
  // jambs of the broad hall window and the sloping atrium frame.
  for (const [a, b, lo, hi] of [[0, 7, 5.27, 16.56], [38, entry.length, 5.27, 7.87],
    [52.3, entry.length, 7.87, 14.71], [38, entry.length, 14.71, 16.56]]) {
    for (let y = lo; y < hi; y += .38) {
      mass.panel(entry.point(a), entry.point(b), y, y + .066, t.windows[3], .038, t.paint[1]);
    }
  }
  for (const x of [38.8, 52.24]) entry.band(x - .08, x + .08, 7.76, 14.88, .57, t.paint[0]);
  entry.band(38.62, 52.42, 14.66, 14.95, .91, t.paint[0]);
  entry.band(38.63, 52.42, 7.79, 8, .56, t.windows[1]);

  const skylight = rect(108, 126, 9, 35);
  for (let i = 0; i < 4; i++) {
    const face = side(skylight, i);
    curtainWall(mass, face, .1, face.length - .1, 26, 27.95);
    face.band(0, face.length, 28.08, 28.25, .32, t.paint[0], -.24);
  }
  // Standing seams continue over the pitched shoulders to the
  // glass monitor. Cap the monitor with a shallow double-pitch lantern.
  for (let i = 0; i <= 10; i++) {
    const f = i / 10;
    for (const [a, b] of [[102, 108], [128, 126]]) {
      const v = 4 + 37 * f, w = 9 + 26 * f;
      mass.loft(rect(a - .065, a + .065, v - .06, v + .06), rect(b - .065, b + .065, w - .06, w + .06),
        21.26, 26.09, t.silver, { cap: true });
    }
  }
  mass.loft(rect(108.3, 125.7, 9.3, 34.7), rect(116.6, 117.4, 9.3, 34.7),
    28, 30.22, t.paint[4], { cap: true });
  for (let j = 0; j <= 10; j++) {
    const z = 9.3 + j * 2.54;
    for (const x of [108.3, 125.7]) {
      mass.loft(rect(x - .13, x + .13, z - .063, z + .063), rect(116.56, 117.44, z - .063, z + .063),
        28.1, 30.33, t.silver, { cap: true });
    }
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
