import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, canopy, face, lights } from './StreetFront.js';

const { bronze, brick, masonry, slate, recess, roofs, silver, lintel, cornice, windows } = FRONTAGE;

// The thresholds and the paving outside use the same four corners.
export function theatrePortal({ length, point }) {
  const x = length / 2;
  return [point(x - 5.36), point(x - 5.12, -3.04), point(x + 5.12, -3.04), point(x + 5.36)];
}

// The entrance is cut into the building. Keep the sloping sides of
// the portal behind the building line, under the splayed marquee.
function entrance(mass, bricks, glass, f) {
  const { length: w, point, band, panel } = f;
  const x = w / 2;
  const lobby = theatrePortal(f);
  const shop = t => [point(t - 1.48), point(t - 1.48, -0.58), point(t + 1.48, -0.58), point(t + 1.48)];
  mass.block([point(0), ...shop(x - 10), ...lobby, ...shop(x + 10), point(w), point(w, -6), point(0, -6)],
    { top: 3.52, tone: bronze, edges: false });
  for (let i = 0; i < 3; i++) {
    const wall = face(mass, lobby[i], lobby[i + 1]);
    if (i !== 1) {
      brickFace(bricks, lobby[i], lobby[i + 1], 3.52, brick[2]);
      continue;
    }
    const n = 8;
    const step = wall.length / n;
    for (let j = 0; j < n; j++) {
      const a = j * step + 0.05, b = (j + 1) * step - 0.05;
      glass.panel(wall.point(a), wall.point(b), 0.12, 2.46, recess, 0.05, windows[j % 3]);
      glass.panel(wall.point(a), wall.point(b), 2.54, 3.43, windows[0], 0.05, recess);
    }
    wall.band(0, wall.length, 0, 0.21, 0.1, bronze);
    wall.band(0, wall.length, 2.44, 2.56, 0.13, bronze);
    for (let j = 1; j < n; j += 2) {
      const t = j * wall.length / n;
      wall.band(t - 0.08, t + 0.08, 0, 3.52, 0.17, bronze);
      wall.panel(t - 0.27, t + 0.27, 1.04, 1.13, silver, 0.19);
    }
  }
  // Carry the centre pier back to the door frame. Split the opening
  // inside the surveyed wall, clear of the public walk under the hood.
  const pier = f.rect(x - 0.4, x + 0.4, -0.06, -2.96);
  mass.block(pier, { top: 3.35, tone: masonry[2], edges: false });
  around(mass, pier, (p, i) => {
    if (i !== 2) brickFace(bricks, p.point(0), p.point(p.length), 3.35, brick[2], 0, { offset: i * 0.8 });
  });
  band(x - 5.36, x + 5.36, 3.26, 3.52, 0, bronze, -3.04);
  for (const s of [-1, 1]) {
    const t = x + s * 10;
    const start = s < 0 ? 0 : x + 5.36, end = s < 0 ? x - 5.36 : w;
    const l = t - 1.48, r = t + 1.48;
    for (const [a, b] of [[start, l], [r, end]]) {
      brickFace(bricks, point(a), point(b), 3.52, brick[2], 0, { offset: a });
      for (let j = 1; j <= 7; j++) {
        const y = j * 0.48;
        panel(a, b, y, y + 0.046, bronze, 0.035);
      }
    }
    band(start, end, 0, 0.32, 0.08, masonry[2], -0.58);
    const shopfront = face(mass, point(l, -0.58), point(r, -0.58));
    lights(glass, shopfront, 0, r - l, 0.32, 3.16, 3, bronze);
    shopfront.band(0, r - l, 2.21, 2.32, 0.11, bronze);
    canopy(mass, f, l - 0.23, r + 0.23, 3.22, 4.09, 1.17, slate);
  }

  const hood = d => [point(x - 6.83 - d), point(x - 3.64 - d, 3.54 + d),
    point(x + 3.64 + d, 3.54 + d), point(x + 6.83 + d)];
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

// The brick end wall rises above the low auditorium roof. Recess the
// five fields and the smaller panels over them into a common backing.
// The brick bond runs through the pilasters and the stepped inner edges.
const deck = 18.74, coping = 20.28;
function facade(bricks, { length: w, point, band }) {
  const x = w / 2;
  function course(l, r, low, high, depth) {
    band(l, r, low, high, depth, masonry[2], -0.39);
    brickFace(bricks, point(l, depth), point(r, depth), high, brick[2], low, { offset: l, rise: low });
  }
  // Shallow steps at the jambs, with a darker return inside each
  // reveal and a continuous shadow under the projecting headers.
  function field(l, r, low, high, slots) {
    const step = 0.135;
    for (const a of [l, r - step]) course(a, a + step, low, high, 0.01);
    course(l + step, r - step, low, low + step, 0.01);
    course(l + step, r - step, high - step, high, 0.01);
    band(l, r, high - 0.205, high - step, 0.015, bronze, -0.39);
    brickFace(bricks, point(l + step, -0.36), point(r - step, -0.36),
      high - 0.205, masonry[2], low + step, { offset: l + step, rise: low + step });
    // The lower wall rises in five rectangular tongues, three
    // grouped over the marquee and one above each shop.
    for (const centre of slots) {
      const a = centre - 0.88, b = centre + 0.88;
      course(a, b, low, 8.37, 0.135);
      band(a - 0.09, b + 0.09, 8.37, 8.51, 0.24, masonry[2], -0.36);
      course(a - 0.16, b + 0.16, 8.51, 8.74, 0.29);
    }
  }
  course(0, w, 3.52, 5.06, 0);
  course(0, w, 5.06, 5.57, 0.19);
  band(0, w, 5.57, 5.72, 0.33, masonry[2], -0.39);
  const bays = [
    [0.93, 5.35, [3.14]], [6.12, 8.29, []],
    [9.06, w - 9.06, [x - 2.78, x, x + 2.78]],
    [w - 8.29, w - 6.12, []], [w - 5.35, w - 0.93, [w - 3.14]],
  ];
  let last = 0;
  for (const [l, r, slots] of bays) {
    course(last, l, 5.72, 18.65, 0.16);
    const base = slots.length ? 5.72 : 6.59;
    if (!slots.length) course(l, r, 5.72, base, 0.16);
    field(l, r, base, 15.53, slots);
    course(l, r, 15.53, 16.36, 0.16);
    field(l, r, 16.36, 18.65, []);
    last = r;
  }
  course(last, w, 5.72, 18.65, 0.16);
  course(0, w, 18.65, 19.04, 0.21);
  course(0, w, 19.04, 19.25, 0.36);
  course(0, w, 19.25, coping, 0.12);
  band(-0.08, w + 0.08, coping, coping + 0.16, 0.28, lintel, -0.56);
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
  const head = rect(0, w, -0.39, -6);
  mass.block(head, { base: 3.52, top: deck, tone: bronze, roof: roofs[1], soffit: true });
  roofSheets(decks, head, deck + 0.04, 0, 0.94);
  // The street parapet turns the corners, stepping down to the roof
  // on both sides. Leave the centre open behind the tall masonry face.
  front.band(0, w, deck, coping, -0.36, masonry[2], -0.51);
  facade(bricks, front);
  around(mass, head, (f, i) => {
    if (!i) return;
    const { point, length, band } = f;
    brickFace(bricks, point(0), point(length), deck, masonry[2], i === 2 ? 13.75 : 0);
    if (i === 2) {
      band(0, length, deck, deck + 0.17, 0.11, cornice, -0.4);
      return;
    }
    for (const [start, end, h] of [[0, 1.65, coping], [1.65, 3.68, 19.56], [3.68, length, 19.02]]) {
      const a = i === 1 ? start : length - end, b = i === 1 ? end : length - start;
      band(a, b, deck, h, 0, masonry[2], -0.32);
      brickFace(bricks, point(a), point(b), h, masonry[2], deck, { offset: a, rise: deck });
      band(a, b, h, h + 0.16, 0.08, lintel, -0.42);
    }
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
