import { FRONTAGE as t } from '../materials.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
import { bar, doors, fanlight } from './NorthTrim.js';
import { roofSheets } from './parts.js';

// Tall round-headed openings in the buff brick return on Martins Lane.
function arcade(mass, glass, f, x, radius, entry) {
  const spring = 3.28;
  lights(glass, f, x - radius, x + radius, entry ? 0 : 0.62, spring, 2, t.bronze);
  if (entry) doors(f, x, radius - 0.09, t.bronze);
  else f.band(x - radius, x + radius, 0.46, 0.63, 0.16, t.cornice);
  const chord = a => {
    const d = Math.max(0.01, radius * Math.cos(a));
    return f.rect(x - d, x + d, 0.09, 0);
  };
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
    const bottom = spring + radius * Math.sin(a), top = spring + radius * Math.sin(b);
    mass.loft(chord(a), chord(b), bottom, top, t.windows[2]);
    for (const r of [-radius, radius]) {
      bar(mass, f, x + r * Math.cos(a), bottom, x + r * Math.cos(b), top, 0.23, 0.22, t.brick[0]);
    }
  }
  fanlight(mass, f, x, spring, radius, t.bronze);
}

function annex(mass, ring, brick, glass, decks) {
  const buff = t.masonry[3];
  mass.block(ring, { top: 9.96, tone: buff, roof: t.roofs[1] });
  roofSheets(decks, ring, 9.99, 2);
  around(mass, ring, (f, i) => {
    if (i < 2 || i === 7) return; // party wall
    const w = f.length, bays = Math.round(w / 5.6);
    brickFace(brick, f.point(0), f.point(w), 9.96, buff);
    f.band(0, w, 5.37, 5.68, 0.21, t.brick[0]);
    f.band(0, w, 9.29, 9.64, 0.28, t.brick[0]);
    f.band(-0.29, w + 0.29, 9.64, 9.81, 0.39, buff);
    f.band(0, w, 9.96, 10.48, 0.07, buff, -0.37);
    for (let j = 0; j < bays; j++) {
      const x = w * (j + 0.5) / bays;
      if (i <= 3) arcade(mass, glass, f, x, 1.43, i === 2 && j === 1);
      else lights(glass, f, x - 1.2, x + 1.2, 0.83, 3.73, 3, t.bronze, j);
      for (const offset of [-0.86, 0.86]) {
        const c = x + offset;
        lights(glass, f, c - 0.61, c + 0.61, 6.33, 8.74, 1, t.bronze, j);
        f.panel(c - 0.61, c + 0.61, 7.72, 7.81, t.bronze, 0.1);
      }
      f.band(x - 1.58, x + 1.58, 6.18, 6.33, 0.17, t.stone);
    }
  });
}

// The bank rises clear of both its neighbours. Preserve the stepped
// plan around the light court, combining short runs on the long walls.
function bank(mass, ring, brick, glass, decks) {
  const red = t.masonry[0], top = 33.1;
  const outline = [0, 1, 4, 5, 6, 7, 9, 10].map(i => ring[i]);
  mass.block(outline, { top, tone: red, roof: t.roofs[1], edges: false });
  roofSheets(decks, outline, top + 0.03, 2);
  around(mass, outline, (f, i) => {
    const w = f.length, n = Math.max(1, Math.round(w / 3.95));
    const pitch = (w - 0.76) / n, front = i === 2;
    const shared = i >= 3 && i <= 5;
    brickFace(brick, f.point(0), f.point(w), top, red, shared ? 10 : 5.9);
    if (!shared) {
      f.panel(0, w, 0, 5.9, t.stone, 0.022);
      f.band(0, w, 5.55, 5.96, 0.32, t.precast);
    }
    for (let j = 0; j < n; j++) {
      const x = 0.38 + (j + 0.5) * pitch;
      const paired = pitch > 3.2;
      const half = paired ? 1.28 : 0.76;
      if (front) arcade(mass, glass, f, x, half, j === 1);
      else if (!shared) {
        lights(glass, f, x - half, x + half, 0.67, 4.94, paired ? 3 : 2, t.bronze, j);
        f.band(x - half, x + half, 3.4, 3.54, 0.14, t.bronze);
      }
      for (let k = shared ? 1 : 0; k < 7; k++) {
        const y = 6.72 + k * 3.6;
        for (const dx of paired ? [-0.68, 0.68] : [0]) {
          sash(glass, f, x + dx, 1.16, y, y + 2.34, j + k);
        }
        f.band(x - half - 0.1, x + half + 0.1, y - 0.12, y, 0.18, t.precast);
      }
      const a = x - pitch / 2;
      f.band(a - 0.29, a + 0.29, shared ? 10.5 : 5.96, 27.36, 0.25, red);
      f.band(a - 0.36, a + 0.36, 31.27, 31.91, 0.54, t.stone);
    }
    f.band(w - 0.67, w - 0.09, shared ? 10.5 : 5.96, 27.36, 0.25, red);
    f.band(0, w, 27.36, 27.69, 0.38, t.stone);
    f.band(-0.33, w + 0.33, 31.91, 32.21, 0.64, t.precast);
    f.band(-0.54, w + 0.54, 32.21, 32.48, 0.81, t.stone);
    f.band(0, w, top, top + 0.58, 0.05, red, -0.37);
    f.band(-0.1, w + 0.1, top + 0.58, top + 0.73, 0.12, t.precast, -0.42);
  });
  const roof = face(mass, ring[4], ring[5]);
  roof.band(4.8, 11.4, top, 36.34, -25, red, -34);
  roof.band(4.54, 11.66, 36.34, 36.66, -24.74, t.cornice, -34.26);
}

export function martinsLane(mass, { id, ring }, brick, glass, decks) {
  if (id === 408473915) bank(mass, ring, brick, glass, decks);
  else if (id === 408473916) annex(mass, ring, brick, glass, decks);
  else if (id === 407403054) {
    // Small detached service building on the river side of the court.
    const f = face(mass, ring[1], ring[2]);
    mass.block(ring, { top: 3.3, tone: t.masonry[2] });
    around(mass, ring, wall => brickFace(brick, wall.point(0), wall.point(wall.length), 3.3, t.masonry[2]));
    f.panel(1.8, 4.2, 0.04, 2.71, t.bronze, 0.06);
    mass.loft(f.rect(-0.23, 6.18, 0.22, -4.34), f.rect(1.96, 4, -2, -2.12),
      3.3, 4.58, t.slate, { cap: true, soffit: true });
  } else return false;
  return true;
}
