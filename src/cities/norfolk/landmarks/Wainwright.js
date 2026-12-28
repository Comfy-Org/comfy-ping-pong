import { plantScreen } from './GranbyRow.js';
import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';

const { bronze, cornice, hotelGlass, lintel, precast, roofs, sky, slate, windows } = FRONTAGE;
const buff = FRONTAGE.wainwrightBrick, base = 5.08, reveal = 0.52;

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

// Build the window openings between full-height brick webs. Continue
// the bond through the spandrels and the raised parapet above them.
function brickwork(bricks, f, l, r, y, head, depth) {
  f.band(l, r, y, head, depth, buff, -0.08);
  brickFace(bricks, f.point(l, depth), f.point(r, depth), head, buff, y, { offset: l, rise: y });
}

// The piers broaden into peaked shoulders at the attic storey.
// A narrow dark channel splits the face below each limestone cap.
function pier(mass, bricks, f, x, half, top, end) {
  const { band, rect } = f;
  const head = top + (end ? 1.36 : 0.96);
  const l = x - half, r = x + half;
  brickwork(bricks, f, l, r, base + 0.42, head, 0.35);
  const spring = top - 3.52;
  band(l, r, spring, spring + 0.13, 0.43, cornice, 0.32);
  for (const dir of [-1, 1]) {
    const a = x + dir * (half - 0.12);
    band(a - 0.12, a + 0.12, spring, head, 0.47, precast, 0.33);
  }
  const crest = (w, d) => rect(x - w, x + w, d, 0.33);
  mass.loft(crest(0.32, 0.51), crest(0.32, 0.61), top - 0.84, top - 0.47, cornice);
  mass.loft(crest(0.32, 0.61), crest(0.02, 0.48), top - 0.47, top - 0.15, lintel, { cap: true });
  band(l - 0.06, r + 0.06, head - 0.19, head, 0.55, precast, -0.45);
  mass.loft(rect(l - 0.08, r + 0.08, 0.56, -0.45), rect(l + 0.09, r - 0.09, 0.41, -0.3),
    head, head + 0.17, lintel, { cap: true });
}

function sash(glass, f, x, y, seed) {
  const l = x - 0.71, r = x + 0.71;
  f.panel(l - 0.065, r + 0.065, y - 0.04, y + 2.18, bronze, 0.045);
  glass.panel(f.point(l), f.point(r), y, y + 2.11, windows[2], 0.067, seed % 5 ? windows[1] : sky);
  f.panel(l, r, y + 0.56, y + 0.65, bronze, 0.084);
  f.band(l - 0.13, r + 0.13, y - 0.13, y, 0.34, cornice);
}

function stack(bricks, glass, f, x, top, seed) {
  const step = (top - base - 0.88) / 8;
  const left = x - 0.77, right = x + 0.77;
  for (let k = 0; k < 8; k++) {
    const y = base + 0.53 + k * step;
    sash(glass, f, x, y, k + seed);
    if (k < 7) brickwork(bricks, f, left, right, y + 2.17, y + step - 0.12, 0.22);
    else {
      f.band(left, right, y + 2.17, top + 0.56, 0.21, precast, -0.39);
      for (const d of [-0.36, 0.36]) {
        f.band(x + d - 0.27, x + d + 0.27, y + 2.19, top + 0.41, 0.26, cornice);
        f.band(x + d - 0.14, x + d + 0.14, y - 1.18, y - 0.17, 0.26, precast);
      }
    }
  }
}

// Cut the grouped steel windows out of the plinth. Carry the brick
// around the reveals, with the sill projecting just past the wall.
function courtBase(mass, bricks, glass, f, bays, pitch, start) {
  const { point, band, length } = f;
  const back = -reveal;
  const wall = (a, b, y, h) => {
    band(a, b, y, h, 0, buff, back - 0.04);
    brickFace(bricks, point(a), point(b), h, buff, y, { offset: a, rise: y });
  };
  wall(start, length, 0.48, 1.38);
  wall(start, length, 3.94, base + 0.26);
  band(start, length, 0, 0.48, 0.12, precast, back - 0.04);
  band(start, length, base + 0.26, base + 0.42, 0.24, cornice, back - 0.04);
  let last = start;
  for (let j = 0; j < bays; j++) {
    const x = 0.47 + pitch * (j + 0.5);
    const l = x - pitch * 0.327, r = x + pitch * 0.327;
    wall(last, l, 1.38, 3.94);
    for (const [a, b] of [[point(l), point(l, back)], [point(r, back), point(r)]]) {
      brickFace(bricks, a, b, 3.94, buff, 1.38, { rise: 1.38 });
    }
    const frame = face(mass, point(l, back), point(r, back));
    lights(glass, frame, 0, r - l, 1.38, 3.94, 4, bronze, j);
    frame.band(0, r - l, 3.14, 3.23, 0.12, bronze);
    band(l - 0.1, r + 0.1, 1.25, 1.39, 0.17, cornice, back);
    last = r;
  }
  wall(last, length, 1.38, 3.94);
}

function wing(mass, bricks, glass, f, side, top) {
  const { length: w, band } = f;
  const street = side === 9 || side === 10;
  const bays = side === 10 ? 7 : side === 9 ? 5 : side === 12 ? 3 : 2;
  const pitch = (w - 0.94) / bays;
  if (street) arcade(mass, glass, f, bays, side === 10);
  else courtBase(mass, bricks, glass, f, bays, pitch, side === 11 ? 1.16 : 0);
  band(0, w, top, top + 0.57, 0, buff, -0.42);
  band(0, w, top + 0.56, top + 0.72, 0.36, precast, -0.48);
  for (let j = 0; j <= bays; j++) {
    const a = 0.47 + j * pitch;
    const end = j === 0 || j === bays;
    pier(mass, bricks, f, a, end ? 0.47 : 0.42, top, end);
    if (j === bays) break;
    const x = a + pitch / 2;
    const spread = pitch * 0.223;
    const inner = spread - 0.77, outer = spread + 0.77;
    brickwork(bricks, f, x - inner, x + inner, base + 0.42, top + 0.56, 0.28);
    for (const dir of [-1, 1]) {
      const edge = x + dir * (pitch / 2 - 0.41);
      const jamb = x + dir * outer;
      brickwork(bricks, f, Math.min(jamb, edge), Math.max(jamb, edge), base + 0.42, top + 0.56, 0.28);
      stack(bricks, glass, f, x + dir * spread, top, j * 3 + dir);
    }
  }
}

// The glazed entrance turns back beneath a broad, clipped canopy.
// The higher ribbed hood sits to one side of the tower centreline.
function courtEntry(mass, glass, f, mid) {
  const { band, rect, point } = f;
  const doors = face(mass, point(mid - 4.53, 0.26), point(mid + 4.53, 0.26));
  lights(glass, doors, 0, doors.length, 0.06, 3.18, 10, bronze);
  doors.band(0, doors.length, 2.36, 2.49, 0.14, bronze);
  for (const dir of [-1, 1]) {
    const edge = mid + dir * 4.68;
    band(edge - 0.16, edge + 0.16, 0, 3.34, 0.44, precast);
    const jamb = mid + dir * 1.82;
    band(jamb - 0.08, jamb + 0.08, 0, 3.16, 0.44, bronze);
  }
  const canopy = d => [[-6.24, 0.2], [-6.24, 3.36], [-4.76, 4.81],
    [4.76, 4.81], [6.24, 3.36], [6.24, 0.2]].map(([x, z]) => point(mid + x, z + d));
  mass.block(canopy(0), { base: 3.12, top: 3.37, tone: slate, soffit: true });
  mass.block(canopy(-0.09), { base: 3.37, top: 4.12, tone: precast });
  mass.block(canopy(0.03), { base: 4.12, top: 4.24, tone: cornice, roof: roofs[1] });
  const slope = (l, r, offset, tone) => {
    mass.loft(rect(l, r, 3.08 + offset, 0.21), rect(l, r, 0.74 + offset, 0.21),
      4.24, 6.51, tone, { cap: true });
  };
  const left = mid - 1.73;
  slope(left, left + 6.48, 0, hotelGlass[0]);
  for (let j = 0; j <= 16; j++) slope(left + j * 0.4, left + j * 0.4 + 0.06, 0.07, bronze);
  band(left, left + 6.48, 6.51, 6.67, 0.85, cornice);
}

// Recess the four blind shafts behind the stair tower face. The
// short penultimate row fits between two full-height sets of vents.
function liftTower(mass, bricks, glass, decks, f, top) {
  const { length: w, point, band } = f;
  const l = 2.64, r = w - 5.24, head = top + 7.48;
  const tower = f.rect(l, r, 0.24, -8.46);
  mass.block(tower, { base: top, top: head, tone: buff, roof: roofs[1] });
  roofSheets(decks, tower, head + 0.025, 0);
  // Staggered overruns behind the parapet, clear of the roof edge.
  plantScreen(mass, decks, f.rect(l + 1, l + 4.86, -3.84, -7.4), head, 0.96);
  plantScreen(mass, decks, f.rect(r - 4, r - 1.55, -4.15, -6.82), head, 0.78);
  around(mass, tower, (side, i) => {
    if (i === 0) return;
    const { length: width, band, point } = side;
    brickFace(bricks, point(0), point(width), head, buff, top);
    band(0, width, head - 0.14, head + 0.19, 0.17, lintel, -0.38);
    band(0, width, top + 0.54, top + 0.81, 0.16, cornice);
    for (const x of [0.64, width - 0.64]) band(x - 0.42, x + 0.42, top, head + 0.48, 0.16, precast, -0.37);
    for (let j = 1; j <= 3; j++) {
      const x = width * j / 4;
      // Keep the squat vent row at the foot of the crown separate
      // from the taller openings above it.
      for (const [y, h] of [[top + 1.16, top + 2.25], [head - 4.15, head - 2.12]]) {
        side.panel(x - 0.63, x + 0.63, y, h, bronze, 0.06, hotelGlass[0]);
        band(x - 0.67, x + 0.67, y - 0.14, y, 0.19, precast);
      }
    }
  });
  brickFace(bricks, point(0), point(w), top, buff);
  for (const x of [1.35, r + 1.46, w - 1.28]) {
    sash(glass, f, x, 1.39, 0);
    stack(bricks, glass, f, x, top, 2);
    for (const dir of [-1, 1]) {
      const u = x + dir * 1.06;
      brickwork(bricks, f, u - 0.29, u + 0.29, base + 0.42, top + 0.56, 0.28);
    }
  }
  const step = (top - base - 0.88) / 8;
  const pitch = (r - l - 3.8) / 4;
  band(l, r, 0, top, 0.24, buff);
  brickFace(bricks, point(l, 0.24), point(r, 0.24), head, buff);
  for (let j = 0; j <= 4; j++) {
    const x = l + 1.9 + j * pitch, end = j === 0 || j === 4;
    const half = pitch / 2 - 0.68;
    const a = j === 0 ? l : x - half, b = j === 4 ? r : x + half;
    brickwork(bricks, f, a, b, base, head, 0.49);
    if (end) {
      const u = (a + b) / 2;
      brickwork(bricks, f, u - 0.53, u + 0.53, base, head + 0.47, 0.63);
      band(u - 0.62, u + 0.62, head + 0.47, head + 0.68, 0.74, lintel, -0.35);
    }
    band(a, b, head, head + 0.24, 0.54, precast, -0.38);
    if (j === 4) break;
    const mid = x + pitch / 2;
    let sill = base;
    for (let k = 0; k < 10; k++) {
      const y = k === 9 ? head - 4.15 : k === 8 ? top + 1.16 : base + 0.53 + step * k;
      const h = k === 8 ? 1.04 : 2.03;
      brickwork(bricks, f, mid - 0.68, mid + 0.68, sill, y, 0.47);
      f.panel(mid - 0.68, mid + 0.68, y, y + h, bronze, 0.29, hotelGlass[0]);
      // Dark vertical insets return along the two borders of the shaft.
      if (j === 0 || j === 3) {
        const u = mid + (j === 0 ? -1.21 : 1.21);
        f.panel(u - 0.17, u + 0.17, y, y + h, hotelGlass[0], 0.525);
      }
      sill = y + h;
    }
    band(mid - 0.68, mid + 0.68, sill, head, 0.38, FRONTAGE.stone);
    band(mid - 0.68, mid + 0.68, head - 0.14, head + 0.11, 0.48, lintel, -0.36);
  }
  // Continue the limestone belt across the full tower face. The
  // narrower brick ribs above it line up with the four vent shafts.
  band(l, r, top + 0.54, top + 0.81, 0.71, cornice, 0.23);
  for (let j = 0; j < 4; j++) {
    const x = l + 1.9 + (j + 0.5) * pitch;
    for (const dir of [-1, 1]) {
      const u = x + dir * 0.36;
      brickwork(bricks, f, u - 0.24, u + 0.24, head - 2.1, head, 0.56);
    }
  }
  for (const [a, b] of [[0, l], [r, w]]) band(a, b, top + 0.56, top + 0.72, 0.35, precast, -0.37);
  courtEntry(mass, glass, f, (l + r) / 2);
}

export function wainwright(mass, bricks, glass, decks, { ring, top }) {
  // Recess the lobby behind both arcade faces. The arcade piers
  // stay on the original footprint and leave both sidewalks clear.
  const west = face(mass, ring[7], ring[8]);
  const end = face(mass, ring[11], ring[12]);
  const court = face(mass, ring[12], ring[13]);
  const bute = face(mass, ring[10], ring[11]);
  const lobby = [
    ...ring.slice(0, 8),
    west.point(0, -reveal), west.point(west.length - reveal, -reveal),
    face(mass, ring[9], ring[8]).point(1.16, reveal),
    bute.point(0.76, -1.16), bute.point(bute.length - reveal, -1.16),
    end.point(end.length - reveal, -reveal), court.point(court.length, -reveal), ring[13],
  ];
  mass.block(lobby, { top: base, tone: buff });
  mass.block(ring, { base, top, tone: buff, roof: roofs[1], soffit: true });
  roofSheets(decks, ring, top + 0.024, 10);
  // The two roof service runs follow different wings of the L.
  plantScreen(mass, decks, west.rect(-1.82, 7.46, -2.36, -6.78), top, 2.24);
  plantScreen(mass, decks, court.rect(2.27, 12.18, -4.1, -7.42), top, 1.64);
  around(mass, ring, (f, i) => {
    if (i === 6) liftTower(mass, bricks, glass, decks, f, top);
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
