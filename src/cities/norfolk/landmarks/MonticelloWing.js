import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';

const { bronze, cornice, lintel, paint, precast, recess, roofs, silver, slate, wilsonSage, lancet, tires } = FRONTAGE;

// The surveyed outline runs south past the platform, then
// west to the old store on Freemason. Set the core behind both skins so
// the stone returns into the windows and the vestibule has real depth.
const roof = 17.86;
const sills = [5.88, 9.95, 13.84];

// Rusticated bays project either side of the smooth limestone fields.
// Cut each course at the window reveals. The wide blind bay lines up
// with the stair housing above the canopy.
function upperStoreys(glass, limestone, wall, fields) {
  const { band, panel, point } = wall;
  for (const [l, r, coursed, bays] of fields) {
    const depth = coursed ? 0.16 : 0;
    const stone = (a, b, y, h) => {
      const tone = coursed ? lintel : paint[0];
      band(a, b, y, h, depth, tone, -0.56);
      // Align the dressed beds across the jambs and the pieces above
      // and below each opening, doubling their height on smooth fields.
      const scale = (coursed ? 0.46 : 0.92) / 0.11;
      brickFace(limestone, point(a, depth), point(b, depth), h, tone, y,
        { scale, offset: a, rise: y - 5.54 });
      if (coursed) {
        for (let line = 5.54; line < h - 0.026; line += 0.46) {
          if (line > y) panel(a, b, line, line + 0.029, cornice, depth + 0.036);
        }
      }
    };
    let base = 5.12;
    for (const [level, sill] of sills.entries()) {
      const head = sill + 2.54;
      stone(l, r, base, sill);
      let left = l;
      for (const [x, width, panes] of bays) {
        const a = x - width / 2, b = x + width / 2;
        stone(left, a, sill, head);
        // Painted metal sashes in a dark reveal. The deep green-glass
        // heads on the lower floor sit above a much taller clear pane.
        band(a, b, sill, head, -0.33, recess, -0.55);
        panel(a + 0.045, b - 0.045, sill + 0.04, head - 0.04, wilsonSage, -0.293);
        const pitch = width / panes;
        const rail = sill + (level ? 1.09 : 0.91);
        const transom = head - (level ? 0.41 : 0.83);
        for (let i = 0; i < panes; i++) {
          const start = a + i * pitch;
          const from = point(start + 0.102), to = point(start + pitch - 0.102);
          glass.panel(from, to, sill + 0.1, transom, lancet, -0.27, FRONTAGE.patina);
          panel(start + 0.1, start + pitch - 0.1, transom, head - 0.1, wilsonSage, -0.245);
          if (i) band(start - 0.056, start + 0.056, sill, head, -0.18, wilsonSage, -0.32);
        }
        panel(a, b, transom - 0.07, transom, FRONTAGE.patina, -0.211);
        band(a, b, rail, rail + 0.075, -0.156, wilsonSage, -0.33);
        band(a - 0.065, b + 0.065, sill - 0.12, sill, depth + 0.08, cornice, -0.35);
        left = b;
      }
      stone(left, r, sill, head);
      base = head;
    }
    stone(l, r, base, roof);
  }
}

// Carry the folded fascia around both ends. The joints in the underside
// follow the fascia panels all the way back to the recessed doors.
function entryCanopy(mass, { band, point }, l, r) {
  band(l, r, 3.59, 3.69, 2.08, slate, -1.65);
  band(l + 0.08, r - 0.08, 2.82, 3.59, 2, recess, -1.63);
  band(l + 0.04, r - 0.04, 2.85, 2.92, 2.05, silver, -0.06);
  const pitch = (r - l - 0.12) / 6;
  for (let i = 0; i < 6; i++) {
    const a = l + 0.06 + i * pitch, b = a + pitch;
    band(a + 0.012, b - 0.012, 2.95, 3.55, 2.04, cornice, 1.98);
    for (const z of [-1.52, 0.18]) {
      band(a + 0.01, b - 0.01, 2.79, 2.83, z + 1.68, paint[5], z);
      if (i !== 1 && i !== 4) continue;
      // Dark trim ring and a shallow frosted lens, in the same stone batch.
      for (const [radius, base, tone] of [[0.14, 2.765, slate], [0.103, 2.757, lintel]]) {
        const ring = Array.from({ length: 12 }, (_, k) => {
          const angle = k * Math.PI / 6;
          return point((a + b) / 2 + radius * Math.sin(angle), z + 0.84 + radius * Math.cos(angle));
        });
        mass.block(ring, { base, top: 2.79, tone, edges: false, soffit: true });
      }
    }
  }
  for (const x of [l + 0.04, r - 0.1]) {
    for (const z of [0, 1]) band(x, x + 0.06, 2.95, 3.55, z + 0.98, cornice, z);
  }
}

function vestibule(mass, glass, { band, point }, l, r) {
  const inner = face(mass, point(l + 0.52, -1.59), point(r - 0.52, -1.59));
  const w = inner.length, leaf = w / 4;
  lights(glass, inner, 0, w, 0.07, 2.48, 4, wilsonSage);
  lights(glass, inner, 0, w, 2.48, 3.41, 4, bronze);
  inner.band(0, w, 2.44, 2.58, 0.16, wilsonSage);
  inner.band(0, w, 2.38, 2.44, 0.17, bronze);
  for (const x of [leaf, 3 * leaf]) inner.band(x - 0.06, x + 0.06, 0, 2.44, 0.16, bronze);
  for (const x of [0, 3 * leaf]) inner.band(x, x + leaf, 0.04, 0.14, 0.13, bronze);

  // Twin meeting stiles, individual kick plates and stand-off pulls.
  for (const side of [-1, 1]) {
    const mid = w / 2 + side * leaf / 2, pull = w / 2 + side * 0.17;
    const stile = w / 2 + side * 0.047;
    inner.band(stile - 0.041, stile + 0.041, 0.06, 2.38, 0.16, bronze);
    inner.band(mid - leaf / 2 + 0.01, mid + leaf / 2 - 0.01, 0.06, 0.26, 0.15, bronze);
    inner.panel(mid - 0.45, mid + 0.45, 0.09, 0.23, silver, 0.162);
    for (const y of [0.84, 1.41]) inner.band(pull - 0.021, pull + 0.021, y, y + 0.04, 0.24, silver, 0.06);
    inner.band(pull - 0.019, pull + 0.019, 0.76, 1.53, 0.264, silver, 0.226);
  }
  band(l + 0.52, r - 0.52, 0, 0.044, 0, slate, -1.81);
  inner.band(leaf, 3 * leaf, 0.044, 0.06, 0.25, silver, 0.04);
  for (let i = 0; i < 14; i++) {
    const z = -1.31 + i * 0.085;
    band(l + 1.49, r - 1.49, 0.044, 0.054, z + 0.066, tires, z);
  }
  for (const x of [l, r - 0.52]) {
    band(x, x + 0.52, 0, 0.49, 0, cornice, -1.82);
    band(x, x + 0.52, 0.49, 0.55, 0.025, slate, -1.82);
    band(x, x + 0.52, 0.55, 3.41, 0, precast, -1.82);
  }
  band(l, r, 3.41, 5.12, 0, precast, -1.82);
  entryCanopy(mass, { band, point }, l, r);
}

// Keep the corner return deeper than the display glass on both streets.
// Otherwise the side of one backing wall shows through the other window.
const corner = 0.91;
function lobby(mass, glass, f, door) {
  const { length: w, band, point } = f;
  const start = door ? w - 16.64 : 0;
  const first = door ? start + 5.52 : corner - 0.36;
  const end = door ? w - corner : w - 0.26;
  if (door) vestibule(mass, glass, f, start, first);
  const count = door ? 2 : 4;
  const pitch = (end - first) / count;
  for (let i = 0; i < count; i++) {
    const a = first + i * pitch, b = a + pitch;
    const display = face(mass, point(a, -0.62), point(b, -0.62));
    band(a + 0.36, b, 0, 0.49, 0, cornice, -1.83);
    band(a + 0.36, b, 0.49, 4.86, -0.62, slate, -1.82);
    lights(glass, display, 0.36, pitch, 0.57, 3.07, 3, wilsonSage, i);
    for (let k = 1; k < 3; k++) {
      const x = a + 0.36 + (pitch - 0.36) * k / 3;
      band(x - 0.041, x + 0.041, 0.59, 3.07, -0.41, wilsonSage, -0.62);
      if (door) {
        band(x - 0.035, x + 0.035, 3.29, 4.86, -0.45, bronze, -0.62);
        f.panel(x - 0.012, x + 0.012, 0.08, 0.49, recess, 0.012);
      }
    }
    if (door) {
      band(a + 0.36, b, 0, 0.08, 0.012, slate, -0.03);
      band(a + 0.36, b, 0.59, 0.64, -0.39, silver, -0.62);
      band(a + 0.36, b, 3.03, 3.07, -0.24, bronze, -0.62);
      band(a + 0.36, b, 3.29, 3.34, -0.22, silver, -0.62);
    }
    lights(glass, display, 0.36, pitch, 3.29, 4.86, 3, bronze, i + 2);
    band(a + 0.36, b, 3.07, 3.29, -0.26, wilsonSage, -0.66);
    band(a, a + 0.36, 0, 4.86, 0, lintel, -corner);
    band(a + 0.36, b, 0.49, 0.59, 0.045, slate, -0.63);
  }
  if (!door) band(w - 0.26, w, 0, 4.86, 0, precast, -0.67);
  band(first, door ? end : w, 4.86, 5.12, 0, precast, -1.84);
}

// The long blind base is smooth, with high borrowed lights. Recess the
// loading bay to the core and return the stone all the way to the shutter.
function service(mass, glass, limestone, wall, end) {
  const { band, point, panel } = wall;
  const stone = (a, b, y, h, d, tone, back = -1.82) => {
    band(a, b, y, h, d, tone, back);
    brickFace(limestone, point(a, d), point(b, d), h, tone, y, { scale: 8, offset: a, rise: y - 0.41 });
  };
  stone(0, 2.24, 0, 5.12, 0, precast, -1.2);
  stone(2.24, 6.72, 3.91, 5.12, 0, precast);
  band(2.24, 6.72, 0, 3.91, -1.43, recess, -1.82);
  band(2.24, 6.72, 0, 0.038, 0, slate, -1.45);
  for (let i = 0; i < 13; i++) {
    const y = i * 0.3;
    panel(2.34, 6.62, y + 0.04, y + 0.316, paint[1], -1.37);
  }
  const pitch = (end - 6.72) / 6;
  for (let i = 0; i < 6; i++) {
    const a = 6.72 + i * pitch, b = a + pitch;
    const clerestory = i === 1 || i === 4;
    stone(a, a + 0.38, 0, 5.12, 0, lintel);
    stone(a + 0.38, b, 0, 0.41, -0.09, cornice);
    stone(a + 0.38, b, 0.41, clerestory ? 2.89 : 5.12, -0.26, paint[5]);
    if (!clerestory) continue;
    const l = a + 1.08, r = b - 0.7;
    stone(a + 0.38, l, 2.89, 4.52, -0.26, paint[5]);
    stone(r, b, 2.89, 4.52, -0.26, paint[5]);
    stone(a + 0.38, b, 4.52, 5.12, -0.26, paint[5]);
    const inset = face(mass, point(l, -0.84), point(r, -0.84));
    lights(glass, inset, 0, r - l, 2.89, 4.52, 3, wilsonSage);
    band(l - 0.08, r + 0.08, 2.78, 2.89, -0.11, cornice, -0.85);
  }
}

// In the court, the masonry frame stands forward of broad steel windows.
// The lower wing meets the roof of the adjoining store. Its two upper
// window rows have a different pitch from the taller station end.
function court(mass, bricks, glass, wall, top, bays, entry, corniced = false) {
  const { length, band, point } = wall;
  const low = top < roof;
  const brick = (l, r, y, h, d) => {
    const tone = low ? paint[5] : paint[0];
    band(l, r, y, h, d, tone, -1.24);
    brickFace(bricks, point(l, d), point(r, d), h, tone, y, { scale: 1.18, offset: l, rise: y });
  };
  // At outside corners the full return must clear the adjacent glazing.
  const jamb = 1.26, pier = 0.57;
  const pitch = (length - 2 * jamb + pier) / bays;
  const rows = low ? [5.92, 10.55] : sills;
  for (let j = 0; j <= bays; j++) {
    const a = j ? jamb + pitch * j - pier : 0;
    const l = j === bays ? length : jamb + pitch * j, r = l + pitch - pier;
    brick(a, l, 0.48, top, 0);
    band(a, l, 0, 0.48, 0.045, cornice, -1.24);
    if (j === bays) break;
    const door = j === entry;
    const sill = door ? 0.045 : 1.93;
    if (!door) {
      band(l, r, 0, 0.48, -0.12, cornice, -1.24);
      brick(l, r, 0.48, sill, -0.24);
    }
    const opening = (bottom, head, panes, depth) => {
      const inset = face(mass, point(l, depth), point(r, depth));
      lights(glass, inset, 0, r - l, bottom, head, panes, slate, j);
      band(l, r, head - 0.84, head - 0.74, depth + 0.14, slate, depth);
      for (let k = 1; k < panes; k++) {
        const x = l + k * (r - l) / panes;
        band(x - 0.045, x + 0.045, bottom, head, depth + 0.17, slate, depth);
      }
      band(l, r, Math.max(0, bottom - 0.14), bottom, -0.05, cornice, depth);
    };
    opening(sill, door ? 3.32 : 4.26, door ? 2 : 3, -1.04);
    brick(l, r, door ? 3.32 : 4.26, 5.12, -0.24);
    if (door) band(l - 0.19, r + 0.19, 3.32, 3.58, 1.03, slate, -1.07);
    let base = 5.12;
    for (const y of rows) {
      const head = y + (low ? 3.07 : 2.54);
      brick(l, r, base, y, -0.36);
      opening(y, head, 3, -0.85);
      base = head;
    }
    brick(l, r, base, top, -0.36);
  }
  band(0, length, 4.89, 5.19, 0.2, lintel, -0.44);
  if (corniced) return;
  band(0, length, top - 0.54, top + 0.46, 0.04, paint[5], -0.49);
  band(-0.11, length + 0.11, top + 0.46, top + 0.62, 0.11, slate, -0.58);
}

export function monticelloWing(mass, bricks, glass, decks, outline, limestone) {
  const avenue = face(mass, outline[0], outline[1]);
  const south = face(mass, outline[1], outline[2]);
  const { length: w, point, band, rect } = avenue;
  // Split at the party wall. Continue its line north to the notch
  // so the lower rear roof dies into a full-height masonry return.
  const joint = face(mass, outline[2], outline[3]);
  const yard = face(mass, outline[5], outline[6]);
  const split = yard.point(outline[3][0] - outline[5][0]);
  const rear = [outline[3], outline[4], outline[5], split];
  const high = [outline[0], outline[1], outline[2], split, outline[6], outline[7]];
  const lowerRoof = 15.48;
  mass.block([rear[0], [rear[1][0] + 1.2, rear[1][1]], yard.point(1.2, -1.2),
    [split[0], split[1] + 1.2]], { top: lowerRoof, tone: recess, edges: false });
  roofSheets(decks, rear, lowerRoof + 0.025, 0);
  court(mass, bricks, glass, face(mass, rear[1], rear[2]), lowerRoof, 2, 0);
  court(mass, bricks, glass, face(mass, rear[2], split), lowerRoof, 1, -1);
  const core = inset => [point(1.2, -inset), point(w - inset, -inset), joint.point(inset),
    [split[0], split[1] + 1.2], yard.point(yard.length + 1.2, -1.2),
    [outline[7][0] + 1.2, outline[7][1] + 1.2]];
  mass.block(core(1.8), { top: 5.12, tone: recess, edges: false });
  mass.block(core(0.51), { base: 5.12, top: roof, tone: recess, roof: roofs[0], edges: false });
  roofSheets(decks, high, roof + 0.025, 0);
  // Shared corner pier keeps the two glazing runs clear of one another.
  mass.block([point(w - corner), outline[1], south.point(0.55), point(w - corner, -0.55)],
    { top: 5.12, tone: precast, edges: false });
  service(mass, glass, limestone, avenue, w - 16.64);
  lobby(mass, glass, avenue, true);
  lobby(mass, glass, south, false);
  // Close the projecting stone arris between the two coursed bays.
  band(w, w + 0.16, 5.12, roof, 0.16, lintel);
  const pairs = (...xs) => xs.map(x => [w - x, 2.7, 2]);
  upperStoreys(glass, limestone, avenue, [
    [0, 9.61, true, pairs(55.55, 51.15)],
    [9.61, w - 26.42, false, pairs(45.74, 40.33, 34.92, 29.51)],
    [w - 26.42, w - 21.49, true, pairs(23.96)],
    [w - 21.49, w - 5.48, false, pairs(13.58, 8.24)],
    [w - 5.48, w, true, pairs(2.9)],
  ]);
  upperStoreys(glass, limestone, south, [
    [0, 4.35, true, [[2.24, 2.96, 3]]],
    [4.35, 13.47, false, [[6.59, 1.83, 2], ...[8.82, 9.97, 11.12, 12.27].map(x => [x, 0.83, 1])]],
    [13.47, south.length, true, [[15.2, 2.24, 2]]],
  ]);

  around(mass, high, (wall, i) => {
    const { length, band } = wall;
    if (i === 2) {
      brickFace(bricks, wall.point(0), wall.point(length), roof, paint[5], lowerRoof);
      band(0, length, roof, roof + 0.57, 0, paint[5], -0.46);
      band(0, length, roof + 0.57, roof + 0.7, 0.11, slate, -0.58);
      return;
    }
    if (i >= 3) {
      const north = i === 5;
      court(mass, bricks, glass, wall, roof, north ? 3 : i === 4 ? 4 : 1, north ? 0 : -1, north);
      if (i !== 5) return;
    } else band(0, length, roof, roof + 0.57, 0, paint[0], -0.46);
    // The intermediate belt turns the shop corner but stops at the
    // tall blind bay above the lobby. Only the roof cornice runs through.
    const start = i === 0 ? w - 26.42 : 0;
    if (i < 2) {
      band(-0.19, length + 0.19, 4.94, 5.17, 0.19, cornice, -0.5);
      band(-0.34, length + 0.34, 5.17, 5.36, 0.34, lintel, -0.5);
      band(start - 0.19, length + 0.19, 8.9, 9.07, 0.19, cornice, -0.5);
      band(start - 0.36, length + 0.36, 9.07, 9.25, 0.36, lintel, -0.5);
      band(start - 0.23, length + 0.23, 9.25, 9.37, 0.23, precast, -0.5);
    }
    for (const [y, h, d, tone] of [[17.59, 17.81, 0.24, tires], [17.81, 18.11, 0.34, slate],
      [18.11, 18.25, 0.42, tires], [18.25, 18.54, 0.53, slate], [18.54, 18.67, 0.61, tires]]) {
      band(-d, length + d, y, h, d, tone, -0.5);
    }
  });
  // The lift housing sits behind the wide blind bay. Step the smaller
  // plant enclosure back towards the service court.
  for (const [l, r, d, h] of [[w - 21.49, w - 16.76, 2.94, 22.47], [7.2, 14.2, 5, 19.51]]) {
    const box = rect(l, r, -d, -d - 5.41);
    mass.block(box, { base: roof, top: h, tone: precast, roof: roofs[2] });
    band(l - 0.13, r + 0.13, h, h + 0.18, -d + 0.13, slate, -d - 5.54);
    around(mass, box, (wall, i) => {
      if (i === 0) return;
      brickFace(bricks, wall.point(0), wall.point(wall.length), h, paint[5], roof, { scale: 2.8 });
    });
    for (let k = 0; k < 6; k++) {
      const y = h - 1.19 + k * 0.15;
      avenue.panel(l + 0.71, r - 0.71, y, y + 0.097, slate, -d + 0.04);
    }
  }
}
