import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';

const { bronze, cornice, hotelGlass, lintel, masonry, precast, roofs, sky, slate, windows } = FRONTAGE;
const buff = masonry[3], base = 5.08;

// The former Seaboard headquarters, Virginia DHR 122-0060-0210.
// Seven limestone openings on Bute turn into five filled arches on
// Duke. Loft the spandrels over the glazing for a shallow pointed head
// with rounded shoulders, deeper stone returns at the lobby doors.
function arcade(mass, glass, f, count, bute) {
  const { length: w, band, panel, point, rect } = f;
  const pitch = (w - 0.94) / count;
  const spring = 3.43, crown = 4.24;
  band(0, w, crown, base + 0.42, 0.18, precast, -1.31);
  band(0, w, base + 0.29, base + 0.42, 0.26, cornice, -0.24);
  for (let j = 0; j <= count; j++) {
    const t = 0.47 + j * pitch;
    band(t - 0.49, t + 0.49, 0, crown, 0.19, precast, -1.33);
    band(t - 0.49, t + 0.49, 0, 0.48, 0.22, cornice, -1.33);
    for (let y = 1.22; y < crown; y += 0.74) panel(t - 0.48, t + 0.48, y, y + 0.029, cornice, 0.2);
    panel(t - 0.02, t + 0.02, crown, base + 0.29, cornice, 0.2);
    if (j === count) break;
    const entry = bute && j === 4;
    const x = t + pitch / 2, r = pitch / 2 - 0.47;
    const l = x - r, h = x + r, depth = entry ? -0.82 : -0.13;
    const sill = entry ? 0.03 : 0.83;
    if (bute) {
      band(l, h, 0, crown, depth, bronze, -1.31);
      band(l, h, 0, sill, 0.18, cornice, -1.31);
      for (let k = 0; k < 4; k++) {
        const a = l + k * r / 2, b = a + r / 2;
        const leaf = entry && (k === 1 || k === 2);
        glass.panel(point(a + 0.06), point(b - 0.06), sill + 0.09, 2.61,
          leaf ? bronze : windows[2], depth + 0.03, leaf ? hotelGlass[1] : sky);
        glass.panel(point(a + 0.06), point(b - 0.06), 2.75, crown, windows[0], depth + 0.03, sky);
        if (leaf) panel(a, b, 0.88, 1.01, hotelGlass[1], depth + 0.06);
      }
    } else {
      band(l, h, 0, crown, depth, cornice, -1.31);
      for (const y of [0.48, 1.23, 1.98, 2.73, 3.48]) panel(l, h, y, y + 0.035, precast, depth + 0.02);
    }
    for (const dir of [-1, 1]) {
      const section = (a, b, out) => rect(x + Math.min(dir * a, dir * b), x + Math.max(dir * a, dir * b), out, -1.28);
      const trim = entry ? 0.26 : 0.11;
      const jamb = x + dir * (r - trim / 2);
      band(jamb - trim / 2, jamb + trim / 2, 0, spring, 0.22, precast, -1.28);
      if (entry) {
        const edge = x + dir * (r + 0.065);
        band(edge - 0.065, edge + 0.065, 0.48, spring, 0.29, lintel, 0.16);
      }
      const profile = [[r, spring], [r - 0.06, 3.64], [r - 0.22, 3.81], [r - 0.48, 3.91], [0, crown]];
      for (let k = 1; k < profile.length; k++) {
        const [a, y] = profile[k - 1], [b, head] = profile[k];
        const shoulder = d => section(Math.max(0, d - trim), r + 0.01, 0.18);
        mass.loft(shoulder(a), shoulder(b), y, head, precast);
        if (entry) {
          // Finish each half with a pitched stone face at the apex.
          const rim = d => section(d, d + (d ? 0.13 : 0.69), 0.29);
          mass.loft(rim(a), rim(b), y, head, lintel);
          if (b === 0) mass.loft(rim(b), section(0, 0.012, 0.29), crown, crown + 0.12, lintel);
        }
      }
    }
  }
}

// Brick piers continue above the parapet. Broader end piers and
// stone caps break the skyline at the ends of both wings.
function pier(mass, bricks, f, x, width, top, end) {
  const { band, rect } = f;
  const l = x - width / 2, r = x + width / 2;
  const head = top + (end ? 0.96 : 0.54);
  band(l, r, base + 0.4, head, 0.16, buff, -0.29);
  brickFace(bricks, f.point(l, 0.16), f.point(r, 0.16), head - 0.21, buff, base + 0.4, { scale: 1 });
  band(l - 0.06, r + 0.06, head - 0.21, head, 0.23, precast, -0.38);
  mass.loft(rect(l - 0.1, r + 0.1, 0.29, -0.43), rect(l + 0.08, r - 0.08, 0.16, -0.28),
    head, head + 0.19, lintel, { cap: true });
  if (end) {
    const crown = d => rect(x - d, x + d, d, -d);
    mass.loft(crown(0.25), crown(0.07), head + 0.19, head + 0.54, precast, { cap: true });
  }
}

function sash(glass, f, x, y, seed) {
  const l = x - 0.71, r = x + 0.71;
  f.panel(l - 0.065, r + 0.065, y - 0.04, y + 2.18, bronze, 0.045);
  glass.panel(f.point(l), f.point(r), y, y + 2.11, windows[2], 0.067, seed % 5 ? windows[1] : sky);
  f.panel(l, r, y + 0.56, y + 0.625, bronze, 0.084);
  f.band(l - 0.13, r + 0.13, y - 0.13, y, 0.18, cornice);
}

function wing(mass, bricks, glass, f, side, top) {
  const { length: w, point, band } = f;
  const street = side === 9 || side === 10;
  const bays = side === 10 ? 7 : side === 9 ? 5 : side === 12 ? 3 : 2;
  const pitch = (w - 0.94) / bays, step = (top - base - 0.88) / 8;
  brickFace(bricks, point(0), point(w), top, buff, street ? base + 0.42 : 0);
  if (street) arcade(mass, glass, f, bays, side === 10);
  else {
    band(0, w, 0, 0.49, 0.16, cornice);
    for (let j = 0; j < bays; j++) {
      const x = 0.47 + pitch * (j + 0.5);
      lights(glass, f, x - 1.84, x + 1.84, 1.47, 3.92, 3, bronze, j);
      band(x - 1.94, x + 1.94, 1.31, 1.47, 0.21, precast);
    }
  }
  band(0, w, top - 0.11, top + 0.19, 0.11, precast, -0.37);
  for (let j = 0; j <= bays; j++) {
    const a = 0.47 + j * pitch;
    const end = j === 0 || j === bays;
    pier(mass, bricks, f, a, end ? 0.94 : 0.65, top, end);
    if (j === bays) break;
    for (const dir of [-1, 1]) {
      const x = a + pitch * (0.5 + dir * 0.227);
      for (let k = 0; k < 8; k++) {
        const y = base + 0.53 + k * step;
        sash(glass, f, x, y, k + 3 * j + dir);
        if (k === 7) {
          band(x - 0.81, x + 0.81, y - 0.68, y - 0.14, 0.1, precast);
          band(x - 0.79, x + 0.79, top - 0.32, top + 0.33, 0.14, lintel, -0.43);
        }
      }
    }
  }
}

// The lift faces the parking court, in the elbow between the two
// wings. The four blind shafts rise past the top occupied floor.
function liftTower(mass, bricks, glass, f, top) {
  const { length: w, point, band } = f;
  const l = 2.83, r = w - 5.38, head = top + 5.57;
  const tower = f.rect(l, r, 0.24, -8.46);
  mass.block(tower, { base: top, top: head, tone: buff, roof: roofs[1] });
  around(mass, tower, (side, i) => {
    if (i === 0) return;
    const { length: width, band, point } = side;
    brickFace(bricks, point(0), point(width), head, buff, top);
    band(0, width, head - 0.14, head + 0.19, 0.17, lintel, -0.38);
    for (const x of [0.64, width - 0.64]) band(x - 0.42, x + 0.42, top, head + 0.48, 0.16, precast, -0.37);
    for (let j = 1; j <= 3; j++) {
      const x = width * j / 4;
      side.panel(x - 0.63, x + 0.63, top + 1.34, head - 1.08, bronze, 0.06);
    }
  });
  brickFace(bricks, point(0), point(w), top, buff);
  band(l, r, 0, top, 0.24, buff);
  brickFace(bricks, point(l, 0.24), point(r, 0.24), head, buff);
  const step = (top - base - 0.88) / 8;
  for (let k = 0; k < 8; k++) {
    for (const x of [1.48, r + 1.46, w - 1.37]) sash(glass, f, x, base + 0.53 + step * k, k);
  }
  for (const x of [l + 0.6, r - 0.6]) {
    band(x - 0.47, x + 0.47, base, head + 0.42, 0.36, buff);
    band(x - 0.55, x + 0.55, head + 0.42, head + 0.64, 0.47, lintel, -0.37);
  }
  for (let j = 0; j < 4; j++) {
    const x = l + 1.57 + (j + 0.5) * (r - l - 3.14) / 4;
    for (let k = 0; k < 10; k++) {
      const y = base + 0.53 + step * k;
      f.panel(x - 0.68, x + 0.68, y, y + 2.03, bronze, 0.28);
    }
    band(x - 0.72, x + 0.72, head - 0.18, head + 0.14, 0.35, lintel, -0.28);
  }
  band(0, l, top - 0.09, top + 0.26, 0.16, lintel, -0.37);
  band(r, w, top - 0.09, top + 0.26, 0.16, lintel, -0.37);
  const mid = (l + r) / 2;
  const doors = face(mass, point(mid - 2.85, 0.28), point(mid + 2.85, 0.28));
  lights(glass, doors, 0, doors.length, 0.06, 3.41, 6, bronze);
  band(mid - 3.76, mid + 3.76, 3.41, 3.77, 3.03, precast);
  band(mid - 3.88, mid + 3.88, 3.77, 3.89, 3.15, slate);
}

export function wainwright(mass, bricks, glass, { ring, top }) {
  // Recess the lobby behind both arcade faces. The arcade piers
  // stay on the original footprint and leave both sidewalks clear.
  const lobby = ring.slice();
  const bute = face(mass, ring[10], ring[11]);
  lobby[9] = face(mass, ring[9], ring[8]).point(1.16);
  lobby[10] = bute.point(0.76, -1.16);
  lobby[11] = bute.point(bute.length, -1.16);
  mass.block(lobby, { top: base, tone: buff });
  mass.block(ring, { base, top, tone: buff, roof: roofs[1], soffit: true });
  around(mass, ring, (f, i) => {
    if (i === 6) liftTower(mass, bricks, glass, f, top);
    else if (i >= 7 && i <= 12) wing(mass, bricks, glass, f, i, top);
    else {
      // Narrow service return visible straight down the Boush drive.
      brickFace(bricks, f.point(0), f.point(f.length), top, buff, 0, { scale: 1 });
      f.band(0, f.length, top - 0.14, top + 0.26, 0.11, precast, -0.29);
      if (i !== 13) return;
      for (let j = 0; j < 9; j++) {
        const y = 1.52 + j * (top - 2.8) / 9;
        lights(glass, f, 1.42, f.length - 1.42, y, y + 2.03, 4, bronze, j);
        f.panel(1.42, f.length - 1.42, y + 1.17, y + 1.25, bronze, 0.09);
      }
    }
  });
}
