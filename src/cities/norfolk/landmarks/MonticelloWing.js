import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';

const { bronze, cornice, lintel, paint, precast, recess, roofs, silver, slate, officeGlass } = FRONTAGE;

// 401 Monticello. Surveyed outline runs south past the platform, then
// west to the old store on Freemason. Set the core behind both skins so
// the stone returns into the windows and the vestibule has real depth.
const roof = 17.86;
const sills = [5.88, 9.95, 13.84];

function offices(glass, f, bays, joints) {
  const { band, panel, point, length: w } = f;
  const skin = (a, b, y, h) => band(a, b, y, h, 0, paint[0], -0.42);
  let base = 5.12;
  for (const [level, y] of sills.entries()) {
    const head = y + 2.51;
    skin(0, w, base, y);
    let start = 0;
    for (const [j, [x, width, panes]] of bays.entries()) {
      const a = x - width / 2, b = x + width / 2;
      skin(start, a, y, head);
      band(a, b, y, head, -0.22, silver, -0.44);
      const pitch = width / panes;
      for (let i = 0; i < panes; i++) {
        const l = a + pitch * i;
        glass.panel(point(l + 0.065), point(l + pitch - 0.065), y + 0.09, head - 0.09,
          recess, -0.19, officeGlass[(j + level) % 3]);
      }
      panel(a, b, y + 1.01, y + 1.09, silver, -0.16);
      panel(a, b, head - 0.33, head - 0.05, FRONTAGE.sky, -0.18);
      band(a - 0.08, b + 0.08, y - 0.1, y, 0.07, cornice, -0.26);
      start = b;
    }
    skin(start, w, y, head);
    base = head;
  }
  skin(0, w, base, roof);
  // Smooth centre fields between coursed end bays. Stop every course
  // at the jambs, including the wider lights facing Freemason.
  for (const [a, b] of joints) {
    for (let y = 5.54; y < roof; y += 0.46) {
      let start = a;
      if (sills.some(sill => y >= sill && y < sill + 2.51)) {
        for (const [x, width] of bays) {
          if (x < a || x > b) continue;
          panel(start, x - width / 2, y, y + 0.025, cornice, 0.012);
          start = x + width / 2;
        }
      }
      panel(start, b, y, y + 0.025, cornice, 0.012);
    }
    for (const x of [a, b]) panel(x, x + 0.035, 5.12, roof, cornice, 0.018);
  }
}

// Dark transoms over the display windows. The entrance occupies the
// third bay from the corner, below a cantilevered box canopy.
function lobby(mass, glass, f, door) {
  const { length: w, band, point } = f;
  const start = door ? w - 16.64 : 0;
  const first = door ? start + 5.52 : 0.55;
  const end = door ? w - 0.55 : w;
  if (door) {
    const inner = face(mass, point(start, -1.59), point(first, -1.59));
    lights(glass, inner, 0, 5.52, 0.07, 3.41, 4, silver);
    inner.panel(0, 5.52, 2.48, 2.61, silver, 0.1);
    band(start, first, 3.41, 5.12, 0, precast, -1.82);
    band(start, start + 0.52, 0, 3.41, 0, precast, -1.82);
    band(start - 0.24, first + 0.25, 3.09, 3.59, 2.24, cornice, -1.63);
    band(start - 0.3, first + 0.31, 3.59, 3.69, 2.31, slate, -1.65);
  }
  const pitch = (end - first) / 2;
  for (let i = 0; i < 2; i++) {
    const a = first + i * pitch, b = a + pitch;
    const display = face(mass, point(a, -0.34), point(b, -0.34));
    band(a, b, 0, 0.57, 0, cornice, -1.83);
    band(a, b, 0.57, 4.86, -0.34, slate, -1.82);
    lights(glass, display, 0.12, pitch - 0.12, 0.57, 3.07, 3, silver, i);
    lights(glass, display, 0.12, pitch - 0.12, 3.29, 4.86, 3, bronze, i + 2);
    band(a, b, 3.07, 3.29, -0.12, silver, -0.39);
    if (door || i) band(a, a + 0.42, 0, 4.86, 0, precast, -0.38);
  }
  if (!door) band(w - 0.26, w, 0, 4.86, 0, precast, -0.38);
  band(first, end, 4.86, 5.12, 0, precast, -1.84);
}

// Service rooms on the north end have high windows, a recessed
// loading door and long, uninterrupted panels below the string course.
function service(glass, wall, end) {
  const { band, panel } = wall;
  band(0, end, 0, 5.12, -0.36, precast, -1.87);
  band(6.72, end, 0, 0.48, 0, cornice, -0.44);
  band(0, 2.24, 0, 5.12, 0, precast, -0.44);
  band(2.24, 6.72, 3.91, 5.12, 0, precast, -0.44);
  for (let i = 0; i < 13; i++) {
    const y = i * 0.3;
    panel(2.28, 6.68, y, y + 0.276, paint[1], -0.29);
  }
  const pitch = (end - 6.72) / 6;
  for (let i = 0; i < 6; i++) {
    const a = 6.72 + i * pitch, b = a + pitch;
    band(a, b, 0.48, 5.12, 0, precast, -0.41);
    for (let j = 1; j <= 6; j++) {
      const y = 0.48 + 0.66 * j;
      if (j < 4 || (i !== 1 && i !== 4)) panel(a, b, y, y + 0.022, cornice, 0.012);
    }
    band(a, a + 0.29, 0, 5.12, 0.09, cornice, -0.04);
    if (i === 1 || i === 4) lights(glass, wall, a + 1, b - 1, 3.06, 4.62, 3, slate);
  }
}

export function monticelloWing(mass, bricks, glass, outline) {
  const avenue = face(mass, outline[0], outline[1]);
  const south = face(mass, outline[1], outline[2]);
  const { length: w, point, band, rect } = avenue;
  const joint = face(mass, outline[2], outline[3]);
  const core = inset => [point(0, -inset), point(w - inset, -inset), joint.point(inset), ...outline.slice(3)];
  mass.block(core(1.8), { top: 5.12, tone: precast, edges: false });
  mass.block(core(0.39), { base: 5.12, top: roof, tone: paint[0], roof: roofs[0], edges: false });
  // Shared corner pier keeps the two glazing runs clear of one another.
  mass.block([point(w - 0.55), outline[1], south.point(0.55), point(w - 0.55, -0.55)],
    { top: 5.12, tone: precast, edges: false });
  service(glass, avenue, w - 16.64);
  lobby(mass, glass, avenue, true);
  lobby(mass, glass, south, false);
  const bays = [2.9, 8.24, 13.58, 23.96, 29.51, 34.92, 40.33, 45.74, 51.15, 55.55]
    .map(x => [w - x, 2.7, 2]).reverse();
  offices(glass, avenue, bays, [[0, 9.61], [w - 26.42, w - 21.49], [w - 5.48, w]]);
  offices(glass, south, [[2.24, 2.96, 3], [6.59, 1.83, 2]], [[0, 4.35]]);

  around(mass, outline, (wall, i) => {
    const { length, band } = wall;
    if (i === 2) return; // common wall above the middle store
    band(0, length, roof, roof + 0.57, 0, paint[0], -0.46);
    if (i < 2 || i === outline.length - 1) {
      for (const [y, h, d, tone] of [[4.94, 5.17, 0.19, cornice], [5.17, 5.36, 0.34, lintel],
        [8.9, 9.07, 0.19, cornice], [9.07, 9.25, 0.36, lintel], [9.25, 9.37, 0.23, precast],
        [17.59, 17.81, 0.23, bronze], [17.81, 18.11, 0.48, slate], [18.11, 18.25, 0.56, bronze],
        [18.25, 18.54, 0.72, slate]]) band(-d, length + d, y, h, d, tone, -0.5);
    } else band(0, length, roof + 0.57, roof + 0.7, 0.11, slate, -0.58);
    if (i < 3) return;
    band(0, length, 0, 0.53, 0.08, cornice);
    brickFace(bricks, wall.point(0), wall.point(length), roof, paint[0], 5.12, { scale: 2.8 });
    if (i !== outline.length - 1) {
      band(0, length, 5.12, 5.34, 0.21, lintel);
      band(0, length, 9.07, 9.25, 0.2, cornice);
    }
    const n = Math.round(length / 4.3), pitch = length / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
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
  for (const [l, r, d, h] of [[w - 21.49, w - 16.76, 4.1, 21.64], [7.2, 14.2, 5, 19.51]]) {
    const box = rect(l, r, -d, -d - 5.41);
    mass.block(box, { base: roof, top: h, tone: precast, roof: roofs[2] });
    band(l - 0.13, r + 0.13, h, h + 0.18, -d + 0.13, slate, -d - 5.54);
    for (let k = 0; k < 6; k++) {
      const y = h - 1.19 + k * 0.15;
      avenue.panel(l + 0.71, r - 0.71, y, y + 0.097, slate, -d + 0.04);
    }
  }
}
