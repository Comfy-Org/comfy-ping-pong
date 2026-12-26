import { FRONTAGE as t } from '../materials.js';
import { face, brickFace, lights } from './StreetFront.js';
import { tube } from './NauticusSteel.js';
import { STREET } from './Podium.js';

const terrace = 0.96, deck = 4.94;

// The lower dining court is cut out of the building. Translate the
// whole folded wall together so the short returns beside the centre
// hall keep their length. The upper windows span the projecting wings.
export function riverSetback({ ring }, lower) {
  const [[x, z], [u, v]] = ring([[0, 0], [0, -4.58]]);
  return lower.map((p, i) => i >= 9 && i <= 19 ? [p[0] + u - x, p[1] + v - z] : p);
}

// Clipped terrace faces share end cuts. Break the retaining wall
// around the stairs, keeping even the bottom riser behind the quay.
function platform(mass, bricks, f, backA, backB, opening) {
  const { length: w, band, point } = f;
  const sections = opening ? [[0, (w - opening) / 2], [(w + opening) / 2, w]] : [[0, w]];
  for (const [l, r] of sections) {
    const ring = [point(l), point(r), r === w ? backB : point(r, -6),
      l === 0 ? backA : point(l, -6)];
    mass.block(ring, { top: terrace, tone: t.cornice, roof: t.stone, edges: false });
    brickFace(bricks, point(l), point(r), 0.79, t.masonry[0], 0.18, { offset: l });
    band(l, r, 0.78, terrace, 0.055, t.lintel);
    if (r - l < 3) continue;
    const n = Math.ceil((r - l) / 1.6);
    for (let j = 0; j <= n; j++) {
      const u = l + 0.1 + j * (r - l - 0.2) / n;
      band(u - 0.04, u + 0.04, terrace, terrace + 1.06, -0.12, t.slate, -0.21);
    }
    for (const y of [1.16, 1.55, 1.94]) band(l, r, y, y + 0.066, -0.11, t.slate, -0.22);
  }
  if (!opening) return;
  const a = sections[0][1], b = sections[1][0];
  for (let j = 0; j < 6; j++) {
    const y = terrace * (j + 1) / 6;
    band(a, b, 0, y, -j * 0.36, t.cornice, j === 5 ? -6 : -(j + 1) * 0.36);
    band(a, b, y - 0.05, y, -j * 0.36 + 0.032, t.lintel, -j * 0.36);
  }
  for (const u of [a + 0.15, b - 0.15]) {
    for (const j of [0, 5]) {
      const p = point(u, -0.13 - j * 0.36), y = terrace * (j + 1) / 6;
      tube(mass, p, y, p, y + 0.95, 0.038, t.slate);
    }
    tube(mass, point(u, -0.13), 1.11, point(u, -1.93), 1.91, 0.04, t.slate);
  }
}

function galleryWall(bricks, glass, f, high, n, central) {
  const { length: w, point, band } = f;
  const bottom = high ? deck : terrace, top = high ? 9.94 : 4.45;
  const pitch = w / n;
  brickFace(bricks, point(0), point(w), top, t.masonry[1], bottom);
  for (let i = 0; i < n; i++) {
    const a = i * pitch, b = a + pitch, mid = (a + b) / 2;
    const entry = !high && (central || i === Math.floor(n / 2));
    const sill = entry ? bottom + 0.03 : bottom + (high ? 0.53 : 0.62);
    const panes = pitch > 4.5 ? 4 : 2;
    lights(glass, f, a + 0.3, b - 0.3, sill, top - 0.39, panes, t.lintel, i);
    const transom = high ? top - 1.18 : terrace + 2.54;
    band(a + 0.3, b - 0.3, transom, transom + 0.105, 0.17, t.lintel);
    if (entry) {
      const half = (pitch - 0.6) / panes;
      band(mid - half, mid + half, sill, sill + 0.2, 0.15, t.slate);
      band(mid - half, mid + half, sill + 0.94, sill + 1.03, 0.16, t.silver);
      band(mid - 0.05, mid + 0.05, sill, transom, 0.13, t.slate);
    } else band(a + 0.22, b - 0.22, sill - 0.17, sill, 0.24, t.lintel);
    if (i) band(a - 0.19, a + 0.19, bottom, top, 0.23, high ? t.lintel : t.bronze);
  }
  band(0, w, top - 0.32, top - 0.16, 0.28, high ? t.silver : t.slate);
}

export function riverGallery(mass, bricks, glass, shadows, plan, lower, upper, i) {
  const f = face(mass, plan[i], plan[i + 1]);
  const { point, band, length: w } = f;
  const central = i === 13;
  const opening = central ? 8.8 : i === 10 ? 6.1 : i === 16 ? 4.2 : 0;
  platform(mass, bricks, f, lower[i], lower[i + 1], opening);
  const [x, z] = point(w / 2);
  shadows.pad(x, STREET, z, w, 0.22, Math.atan2(plan[i][1] - plan[i + 1][1],
    plan[i + 1][0] - plan[i][0]), 1.4, 0.46);

  // The continuous upper gallery is carried on widely spaced piers.
  // Leave the short cheeks and stair mouths free of intermediate posts.
  const n = Math.max(1, Math.round(w / 5.3));
  if (w > 3.5) {
    for (const [wall, high] of [[lower, false], [upper, true]]) {
      galleryWall(bricks, glass, face(mass, wall[i], wall[i + 1]), high, n, central);
    }
  }
  for (let j = 0; j < n; j++) {
    const u = 0.29 + (w - 0.58) * j / n;
    if (opening && Math.abs(u - w / 2) < opening / 2 + 0.48) continue;
    band(u - 0.21, u + 0.21, terrace, 4.48, -0.61, t.paint[0], -1.05);
    band(u - 0.28, u + 0.28, terrace, 1.56, -0.54, t.stone, -1.12);
    band(u - 0.26, u + 0.26, deck, 9.94, 0.03, t.lintel, -0.84);
  }
  // Broad side fascias and high bands of coloured panels below the
  // metal hips. A striped awning shades the recessed central balcony.
  band(0, w, 9.55, 9.94, 0.34, t.lintel, -0.77);
  band(0, w, 9.34, 9.55, 0.19, t.patina, -0.74);
  // Timber screens on the angled returns break up the glass wall.
  // Set the slats behind the balcony rail and open the middle bay.
  if (i === 9 || i === 11 || i === 15 || i === 17) {
    const wall = face(mass, upper[i], upper[i + 1]);
    const width = Math.min(2.22, wall.length * 0.26);
    for (const l of [0.16, wall.length - width - 0.16]) {
      for (let k = 0; k < 9; k++) {
        const x = l + k * width / 9;
        wall.band(x, x + width / 11, 5.02, 9.4, 0.42, t.awnings[3], 0.12);
      }
    }
  }
  if (central) {
    for (let j = 0; j < 48; j++) {
      const a = w * j / 48, b = w * (j + 1) / 48;
      const cloth = d => f.rect(a, b, d, d - 0.105);
      mass.loft(cloth(2.34), cloth(0.05), 7.91, 9.34, j % 2 ? t.paint[0] : t.neonHouse);
    }
    band(0, w, 7.65, 7.94, 2.34, t.awnings[1], 2.21);
    band(0, w, 7.89, 8.02, 2.24, t.slate, 2.11);
  }
  if (opening) {
    const l = (w - opening) / 2 - 0.76, r = w - l;
    band(l, r, 4.15, 4.46, 3.65, t.slate, -0.88);
    band(l, r, 4.46, 4.59, 3.7, t.lintel, -0.88);
    for (const u of [l + 0.35, r - 0.35]) {
      band(u - 0.1, u + 0.1, deck, 9.36, 0.07, t.slate, -0.76);
      tube(mass, point(u, 3.42), 4.57, point(u, 0), 6.76, 0.061, t.slate);
    }
  }
}
