import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, canopy, face, lights } from './StreetFront.js';

const { bronze, brick, masonry, slate, recess, roofs, silver, lintel, cornice, windows } = FRONTAGE;

// The entrance is cut into the building. Keep the sloping sides of
// the portal behind the building line, under the splayed marquee.
function entrance(mass, bricks, glass, f) {
  const { length: w, point, band, panel } = f;
  const x = w / 2;
  const lobby = [point(x - 5), point(x - 4.34, -2.35), point(x + 4.34, -2.35), point(x + 5)];
  mass.block([point(0), ...lobby, point(w), point(w, -6), point(0, -6)],
    { top: 3.52, tone: bronze, edges: false });
  for (let i = 0; i < 3; i++) {
    const wall = face(mass, lobby[i], lobby[i + 1]);
    const n = i === 1 ? 8 : 2;
    const step = wall.length / n;
    for (let j = 0; j < n; j++) {
      const a = j * step + 0.05, b = (j + 1) * step - 0.05;
      glass.panel(wall.point(a), wall.point(b), 0.12, 2.46, recess, 0.05, windows[j % 3]);
      glass.panel(wall.point(a), wall.point(b), 2.54, 3.43, windows[0], 0.05, recess);
    }
    wall.band(0, wall.length, 0, 0.21, 0.1, bronze);
    wall.band(0, wall.length, 2.44, 2.56, 0.13, bronze);
    if (i !== 1) continue;
    for (let j = 1; j < n; j += 2) {
      const t = j * wall.length / n;
      wall.band(t - 0.08, t + 0.08, 0, 3.52, 0.17, bronze);
      wall.panel(t - 0.27, t + 0.27, 1.04, 1.13, silver, 0.19);
    }
  }
  // Carry the centre pier back to the door frame. Split the opening
  // inside the surveyed wall, clear of the public walk under the hood.
  const pier = f.rect(x - 0.48, x + 0.48, -0.06, -2.34);
  mass.block(pier, { top: 3.35, tone: masonry[2], edges: false });
  around(mass, pier, (p, i) => {
    if (i !== 2) brickFace(bricks, p.point(0), p.point(p.length), 3.35, brick[2], 0, { offset: i * 0.96 });
  });
  band(x - 5, x + 5, 3.26, 3.52, 0, bronze, -2.35);
  for (const s of [-1, 1]) {
    const t = x + s * 10;
    const a = s < 0 ? 0 : x + 5, b = s < 0 ? x - 5 : w;
    brickFace(bricks, point(a), point(b), 3.52, brick[2]);
    band(a, b, 0, 0.34, 0.1, masonry[2]);
    lights(glass, f, t - 1.34, t + 1.34, 0.36, 3.16, 3, bronze);
    canopy(mass, f, t - 1.63, t + 1.63, 3.22, 4.09, 1.17, slate);
    for (let j = 1; j <= 10; j++) {
      const y = j * 0.48;
      panel(a, t - 1.34, y, y + 0.066, bronze, 0.035);
      panel(t + 1.34, b, y, y + 0.066, bronze, 0.035);
      if (y > 4.09) panel(t - 1.34, t + 1.34, y, y + 0.066, bronze, 0.035);
    }
  }

  const hood = d => [point(x - 6.48 - d), point(x - 3.23 - d, 3.24 + d),
    point(x + 3.23 + d, 3.24 + d), point(x + 6.48 + d)];
  mass.block(hood(0.14), { base: 3.32, top: 3.54, tone: slate, soffit: true });
  mass.block(hood(0), { base: 3.54, top: 5.03, tone: recess });
  mass.block(hood(0.23), { base: 5.03, top: 5.21, tone: slate, roof: roofs[1], soffit: true });
  const sides = hood(0);
  for (let i = 0; i < 3; i++) {
    const wall = face(mass, sides[i], sides[i + 1]);
    // The end boards have a stepped metal crown. The flat front
    // and the two angled fields stay free of lettering.
    wall.panel(0.13, wall.length - 0.13, 3.66, 4.91, i === 1 ? bronze : lintel, 0.03);
    if (i !== 1) {
      for (let j = 0; j < 3; j++) {
        const inset = 0.46 + j * 0.53, y = 5.21 + j * 0.115;
        wall.band(inset, wall.length - inset, y, y + 0.115, 0.11, slate, -0.24);
        wall.band(inset, wall.length - inset, y + 0.08, y + 0.115, 0.13, cornice, 0.08);
      }
    }
    for (const y of [3.55, 4.96]) wall.band(0, wall.length, y, y + 0.06, 0.08, silver);
  }
}

// Five blind panels, the middle one spanning the full portal. Build
// the raised brickwork around the fields so it casts real shadows.
function facade(bricks, { length: w, point, band }) {
  const x = w / 2;
  const pier = (a, b, low, high, depth) => {
    band(a, b, low, high, depth, masonry[2]);
    brickFace(bricks, point(a, depth), point(b, depth), high, brick[2], low, { offset: a, rise: low });
  };
  // Two tiers of blind recesses. Return the raised courses across
  // the narrow panels at the same spring as the wide central field.
  brickFace(bricks, point(0), point(w), 18.74, masonry[0], 3.52, { rise: 3.52 });
  band(0, w, 5.12, 5.4, 0.35, masonry[2]);
  for (const s of [-1, 1]) {
    for (const [d, half] of [[4.62, 0.45], [7.8, 0.48], [x - 0.59, 0.59]]) {
      const t = x + s * d;
      pier(t - half, t + half, 5.4, 17.67, 0.34);
    }
    const a = x + 6.2 * s;
    pier(a - 1.13, a + 1.13, 5.4, 6.42, 0.29);
    band(a - 1.13, a + 1.13, 6.42, 6.52, 0.37, masonry[2]);
  }
  for (const t of [-10.2, -3, 0, 3, 10.2]) {
    const a = x + t;
    for (const u of [a - 1.03, a + 1.03]) pier(u - 0.21, u + 0.21, 5.4, 8.42, 0.21);
    band(a - 1.24, a + 1.24, 8.42, 8.58, 0.39, masonry[2]);
    pier(a - 1.24, a + 1.24, 8.58, 8.82, 0.27);
  }
  for (const y of [14.68, 17.14]) {
    pier(0, w, y, y + 0.59, 0.28);
    band(0, w, y - 0.09, y, 0.35, masonry[2]);
  }
  band(0, w, 17.73, 17.96, 0.4, masonry[2]);
  pier(0, w, 17.96, 18.74, 0.32);
  band(-0.12, w + 0.12, 18.74, 18.91, 0.49, cornice, -0.45);
}

// The long auditorium wall is exposed across the loading alley.
function alley(mass, bricks, glass, a, b) {
  const wall = face(mass, a, b);
  const { length: w, point, band, panel } = wall;
  brickFace(bricks, a, b, 13.75, masonry[2]);
  band(0, w, 0, 0.56, 0.12, bronze);
  // Step back up to the street wall at the last two bays. The
  // opposite end is capped with the stage house below.
  for (const [l, r, h] of [[7.88, w - 6.48, 14.32], [w - 6.48, w - 3.12, 15.46], [w - 3.12, w, 17.08]]) {
    band(l, r, 13.75, h, 0.15, masonry[2], -0.36);
    brickFace(bricks, point(l, 0.15), point(r, 0.15), h, brick[2], 13.75, { offset: l, rise: 13.75 });
    band(l, r, h, h + 0.18, 0.31, cornice, -0.47);
  }
  const pitch = (w - 0.84) / 5;
  for (let i = 0; i <= 5; i++) {
    const t = 0.42 + i * pitch;
    band(t - 0.42, t + 0.42, 0, 13.75, 0.28, masonry[0]);
    brickFace(bricks, point(t - 0.42, 0.28), point(t + 0.42, 0.28), 13.75, brick[2], 0, { offset: t - 0.42 });
  }
  for (let i = 0; i < 5; i++) {
    const u = 0.42 + (i + 0.5) * pitch;
    if (i === 1 || i === 4) {
      panel(u - 1.39, u + 1.39, 0, 3.05, bronze, 0.05);
      for (const d of [-1.24, 0.05]) panel(u + d, u + d + 1.19, 0.06, 2.86, slate, 0.09, recess);
      canopy(mass, wall, u - 1.62, u + 1.62, 3.25, 3.84, 1.06, slate);
    }
    if (i >= 3) lights(glass, wall, u - 0.49, u + 0.49, 8.62, 11.64, 2, bronze, i);
  }
}

// Transverse ventilators over the auditorium. Set the louvres
// inside the steel uprights, under the hips of the folded roof.
function monitor(mass, { rect, length: w, band }, d) {
  const curb = rect(0.84, w - 0.84, -d, -d - 4.48);
  const eave = 16.86, ridge = eave + 0.92;
  mass.block(curb, { base: 13.75, top: eave, tone: recess });
  around(mass, curb, ({ length, band }) => {
    band(0, length, 13.75, 14.57, 0.12, slate);
    band(-0.17, length + 0.17, 14.57, 14.76, 0.17, silver);
    for (let i = 0; i < 7; i++) {
      const y = 14.79 + i * 0.28;
      band(0, length, y, y + 0.13, 0.09, cornice);
    }
    const n = Math.round(length / 2.44);
    for (let i = 0; i <= n; i++) {
      const u = i * length / n;
      band(u - 0.09, u + 0.09, 14.76, eave, 0.16, silver, -0.09);
    }
  });
  const skirt = rect(0.39, w - 0.39, -d + 0.4, -d - 4.88);
  mass.block(skirt, { base: eave - 0.19, top: eave, tone: slate, soffit: true });
  mass.loft(skirt, rect(2.34, w - 2.34, -d - 2.14, -d - 2.34), eave, ridge, silver, { cap: true });
  band(2.25, w - 2.25, ridge, ridge + 0.12, -d - 2.09, cornice, -d - 2.39);
}

export function norva(mass, bricks, { ring }, glass, decks) {
  const front = face(mass, ring[2], ring[3]);
  const { rect, length: w, point } = front;
  entrance(mass, bricks, glass, front);
  const head = rect(0, w, 0, -6);
  mass.block(head, { base: 3.52, top: 18.74, tone: brick[2], roof: roofs[1], soffit: true });
  roofSheets(decks, head, 18.78, 0, 0.94);
  facade(bricks, front);
  around(mass, head, (f, i) => {
    if (!i) return;
    brickFace(bricks, f.point(0), f.point(f.length), 18.74, masonry[2], i === 2 ? 13.75 : 0);
    f.band(0, f.length, 18.74, 18.91, 0.11, cornice, -0.4);
  });

  // Step down from the street wall to the lower span between the two
  // end blocks. Follow the survey at the party walls on Granby.
  const body = [ring[1], point(0, -6), point(w, -6), ...ring.slice(4), ring[0]];
  mass.block(body, { top: 13.75, tone: masonry[2], roof: roofs[0] });
  roofSheets(decks, body, 13.79, 1, 0.83);
  alley(mass, bricks, glass, body[0], body[1]);
  brickFace(bricks, body[2], body[3], 13.75, masonry[2]);
  // The low Granby lobby exposes the back of the stage house above
  // its roof light. Follow the jog in the shared wall at the mezzanine.
  brickFace(bricks, ring[5], ring[0], 13.75, masonry[2], 10.74);
  brickFace(bricks, ring[0], ring[1], 13.75, masonry[2], 7.53);
  const rear = [ring[1], point(0, -29), point(w, -29), ring[5], ring[0]];
  mass.block(rear, { base: 13.75, top: 15.84, tone: brick[2], roof: roofs[1] });
  roofSheets(decks, rear, 15.88, 1, 0.94);
  around(mass, rear, ({ length, band, point }) => {
    band(0, length, 15.84, 16.36, 0, brick[2], -0.41);
    brickFace(bricks, point(0), point(length), 16.36, masonry[2], 13.75, { rise: 13.75 });
    band(-0.1, length + 0.1, 16.36, 16.55, 0.13, cornice, -0.51);
  });
  for (const d of [9, 23]) monitor(mass, front, d);
}
