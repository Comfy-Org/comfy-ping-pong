import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';

const { bronze, cornice, lintel, paint, precast, recess, roofs, silver, slate, wilsonSage, lancet, sky, tires } = FRONTAGE;

// The surveyed outline runs south past the platform, then
// west to the old store on Freemason. Set the core behind both skins so
// the stone returns into the windows and the vestibule has real depth.
const roof = 17.86;
const sills = [5.88, 9.95, 13.84];

// Rusticated bays project either side of the smooth limestone fields.
// Cut each course at the window reveals. The wide blind bay lines up
// with the stair housing above the canopy.
function upperStoreys(glass, wall, fields) {
  const { band, panel, point } = wall;
  for (const [l, r, coursed, bays] of fields) {
    const depth = coursed ? 0.16 : 0;
    const stone = (a, b, y, h) => {
      band(a, b, y, h, depth, coursed ? lintel : paint[0], -0.56);
      const spacing = coursed ? 0.46 : 1.38;
      for (let line = 5.54; line < h - 0.026; line += spacing) {
        if (line > y) panel(a, b, line, line + (coursed ? 0.029 : 0.016),
          coursed ? cornice : paint[5], depth + 0.012);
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
        const rail = sill + (level ? 1.09 : 1.73);
        for (let i = 0; i < panes; i++) {
          const start = a + i * pitch;
          const from = point(start + 0.102), to = point(start + pitch - 0.102);
          glass.panel(from, to, sill + 0.1, head - 0.1, lancet, -0.27, FRONTAGE.patina);
          panel(start + 0.1, start + pitch - 0.1, level ? head - 0.37 : rail + 0.09,
            head - 0.1, level ? sky : wilsonSage, -0.245);
          if (i) band(start - 0.056, start + 0.056, sill, head, -0.18, wilsonSage, -0.32);
        }
        band(a, b, rail, rail + 0.09, -0.156, silver, -0.33);
        band(a - 0.065, b + 0.065, sill - 0.12, sill, depth + 0.08, cornice, -0.35);
        left = b;
      }
      stone(left, r, sill, head);
      base = head;
    }
    stone(l, r, base, roof);
  }
}

// Dark transoms over the display windows. The entrance occupies the
// third bay from the corner, below a cantilevered box canopy.
function lobby(mass, glass, f, door) {
  const { length: w, band, point } = f;
  const start = door ? w - 16.64 : 0;
  const first = door ? start + 5.52 : 0.55;
  const end = door ? w - 0.55 : w - 0.26;
  if (door) {
    const inner = face(mass, point(start + 0.52, -1.59), point(first - 0.52, -1.59));
    lights(glass, inner, 0, inner.length, 0.07, 2.48, 4, wilsonSage);
    lights(glass, inner, 0, inner.length, 2.48, 3.41, 4, bronze);
    inner.band(0, inner.length, 2.44, 2.58, 0.16, wilsonSage);
    for (const x of [1.12, 2.24, 3.36]) inner.band(x - 0.06, x + 0.06, 0, 2.44, 0.16, bronze);
    inner.band(1.12, 3.36, 0.04, 0.26, 0.14, bronze);
    band(first - 0.52, first, 0, 3.41, 0, precast, -1.82);
    band(start + 0.52, first - 0.52, 0, 0.044, 0, slate, -1.81);
    band(start, first, 3.41, 5.12, 0, precast, -1.82);
    band(start, start + 0.52, 0, 3.41, 0, precast, -1.82);
    band(start + 0.09, first - 0.09, 2.82, 2.91, 1.98, tires, -1.63);
    band(start + 0.08, first - 0.08, 2.91, 3.59, 2, cornice, -1.63);
    band(start, first, 3.59, 3.69, 2.08, slate, -1.65);
  }
  const count = door ? 2 : 4;
  const pitch = (end - first) / count;
  for (let i = 0; i < count; i++) {
    const a = first + i * pitch, b = a + pitch;
    const display = face(mass, point(a, -0.62), point(b, -0.62));
    band(a + 0.36, b, 0, 0.49, 0, cornice, -1.83);
    band(a, b, 0.49, 4.86, -0.62, slate, -1.82);
    lights(glass, display, 0.36, pitch, 0.57, 3.07, 3, wilsonSage, i);
    for (let k = 1; k < 3; k++) {
      const x = a + 0.36 + (pitch - 0.36) * k / 3;
      band(x - 0.041, x + 0.041, 0.59, 3.07, -0.41, wilsonSage, -0.62);
    }
    lights(glass, display, 0.36, pitch, 3.29, 4.86, 3, bronze, i + 2);
    band(a, b, 3.07, 3.29, -0.26, wilsonSage, -0.66);
    band(a, a + 0.36, 0, 4.86, 0, lintel, -0.69);
    band(a + 0.36, b, 0.49, 0.59, 0.045, slate, -0.63);
  }
  if (!door) band(w - 0.26, w, 0, 4.86, 0, precast, -0.67);
  band(first, door ? end : w, 4.86, 5.12, 0, precast, -1.84);
}

// Service rooms on the north end have high windows, a recessed
// loading door and long, uninterrupted panels below the string course.
function service(mass, glass, wall, end) {
  const { band, panel } = wall;
  band(0, end, 0, 5.12, -0.36, precast, -1.87);
  band(6.72, end, 0, 0.48, -0.045, cornice, -0.44);
  band(0, 2.24, 0, 5.12, 0, precast, -0.44);
  band(2.24, 6.72, 3.91, 5.12, 0, precast, -0.44);
  for (let i = 0; i < 13; i++) {
    const y = i * 0.3;
    panel(2.28, 6.68, y, y + 0.276, paint[1], -0.29);
  }
  const pitch = (end - 6.72) / 6;
  for (let i = 0; i < 6; i++) {
    const a = 6.72 + i * pitch, b = a + pitch;
    const light = i === 1 || i === 4;
    const jamb = 0.32;
    band(a, a + jamb, 0, 5.12, 0, lintel, -0.45);
    band(a + jamb, b, 0.48, light ? 2.99 : 5.12, -0.14, paint[5], -0.41);
    if (light) {
      const inset = face(mass, wall.point(a, -0.34), wall.point(b, -0.34));
      lights(glass, inset, 0.9, pitch - 0.65, 2.99, 4.62, 3, slate);
      band(a + jamb, a + 0.9, 2.99, 4.62, -0.14, paint[5], -0.41);
      band(b - 0.65, b, 2.99, 4.62, -0.14, paint[5], -0.41);
      band(a + jamb, b, 4.62, 5.12, -0.14, paint[5], -0.41);
      band(a + 0.83, b - 0.58, 2.86, 2.99, 0, cornice, -0.41);
    }
    for (let j = 1; j <= (light ? 3 : 6); j++) {
      const y = 0.48 + 0.66 * j;
      panel(a + jamb, b, y, y + 0.022, cornice, -0.12);
    }
  }
}

export function monticelloWing(mass, bricks, glass, decks, outline) {
  const avenue = face(mass, outline[0], outline[1]);
  const south = face(mass, outline[1], outline[2]);
  const { length: w, point, band, rect } = avenue;
  const joint = face(mass, outline[2], outline[3]);
  const core = inset => [point(0, -inset), point(w - inset, -inset), joint.point(inset), ...outline.slice(3)];
  mass.block(core(1.8), { top: 5.12, tone: precast, edges: false });
  mass.block(core(0.51), { base: 5.12, top: roof, tone: paint[0], roof: roofs[0], edges: false });
  roofSheets(decks, outline, roof + 0.025, 0);
  // Shared corner pier keeps the two glazing runs clear of one another.
  mass.block([point(w - 0.55), outline[1], south.point(0.55), point(w - 0.55, -0.55)],
    { top: 5.12, tone: precast, edges: false });
  service(mass, glass, avenue, w - 16.64);
  lobby(mass, glass, avenue, true);
  lobby(mass, glass, south, false);
  // Close the projecting stone arris between the two coursed bays.
  band(w, w + 0.16, 5.12, roof, 0.16, lintel);
  const pairs = (...xs) => xs.map(x => [w - x, 2.7, 2]);
  upperStoreys(glass, avenue, [
    [0, 9.61, true, pairs(55.55, 51.15)],
    [9.61, w - 26.42, false, pairs(45.74, 40.33, 34.92, 29.51)],
    [w - 26.42, w - 21.49, true, pairs(23.96)],
    [w - 21.49, w - 5.48, false, pairs(13.58, 8.24)],
    [w - 5.48, w, true, pairs(2.9)],
  ]);
  upperStoreys(glass, south, [
    [0, 4.35, true, [[2.24, 2.96, 3]]],
    [4.35, 13.47, false, [[6.59, 1.83, 2], ...[8.82, 9.97, 11.12, 12.27].map(x => [x, 0.83, 1])]],
    [13.47, south.length, true, [[15.2, 2.24, 2]]],
  ]);

  around(mass, outline, (wall, i) => {
    const { length, band } = wall;
    if (i === 2) {
      brickFace(bricks, wall.point(0), wall.point(length), roof, paint[5], 15.48);
      band(0, length, roof, roof + 0.57, 0, paint[5], -0.46);
      band(0, length, roof + 0.57, roof + 0.7, 0.11, slate, -0.58);
      return;
    }
    band(0, length, roof, roof + 0.57, 0, paint[0], -0.46);
    if (i < 2 || i === outline.length - 1) {
      for (const [y, h, d, tone] of [[4.94, 5.17, 0.19, cornice], [5.17, 5.36, 0.34, lintel],
        [8.9, 9.07, 0.19, cornice], [9.07, 9.25, 0.36, lintel], [9.25, 9.37, 0.23, precast],
        [17.59, 17.81, 0.31, tires], [17.81, 18.11, 0.56, slate], [18.11, 18.25, 0.74, tires],
        [18.25, 18.54, 0.92, slate], [18.54, 18.67, 1, tires]]) band(-d, length + d, y, h, d, tone, -0.5);
    } else band(0, length, roof + 0.57, roof + 0.7, 0.11, slate, -0.58);
    if (i < 3) return;
    band(0, length, 0, 0.53, 0.08, cornice);
    brickFace(bricks, wall.point(0), wall.point(length), roof, paint[0], 0.53, { scale: 2.8 });
    if (i !== outline.length - 1) {
      band(0, length, 5.12, 5.34, 0.21, lintel);
      band(0, length, 9.07, 9.25, 0.2, cornice);
    }
    const n = Math.round(length / 4.3), pitch = length / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      if (j) band(x - pitch / 2 - 0.18, x - pitch / 2 + 0.18, 0.53, roof, 0.14, paint[5]);
      for (const y of sills) {
        lights(glass, wall, x - 1.19, x + 1.19, y, y + 2.51, 2, silver, j);
        wall.panel(x - 1.19, x + 1.19, y + 1, y + 1.09, silver, 0.09);
        band(x - 1.28, x + 1.28, y - 0.14, y, 0.2, cornice);
      }
      if (j === 0) {
        lights(glass, wall, x - 1.02, x + 1.02, 0.12, 3.31, 2, slate);
        band(x - 1.46, x + 1.46, 3.31, 3.58, 1.04, slate);
      } else {
        lights(glass, wall, x - 1.25, x + 1.25, 2.21, 4.21, 3, bronze, i);
        band(x - 1.3, x + 1.3, 2.08, 2.21, 0.13, cornice);
      }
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
