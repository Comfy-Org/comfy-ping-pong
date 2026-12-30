import { FRONTAGE } from '../materials.js';
import { brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { doors } from './NorthTrim.js';

const { cornice, lintel, masonry, neonHouse, roofs, silver, slate, studioPaint, tires } = FRONTAGE;

// Two shop roofs share the mapped hall. Measure the joint and the
// changes in paving from the same corner, south along Granby.
const split = 16.25;
export { split as hallSplit };
const windows = [[0.82, 4, 0.26], [4.69, 7.98, 0.26], [9.59, 11.31, 0.91], [12.72, 15.76, 0.26]];
const vestibule = [5.78, 7.79, 1.03];
const gate = (windows[2][0] + windows[2][1]) / 2;
export const hallJoints = [(windows[0][1] + windows[1][0]) / 2, gate - 2.02, gate + 2.02,
  split, split + vestibule[0] - 0.16, split + vestibule[1] + 0.16];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Cut the whole reveal into the wall, including the soffit above
// the opening. The two street elevations meet at the original corner.
function cutWall(f, bays) {
  return bays.flatMap(([a, b, depth]) => [
    f.point(a), f.point(a, -depth), f.point(b, -depth), f.point(b),
  ]);
}

// A short bent arm above each window carries a flared metal shade.
function shade(mass, { point, rect, band }, x, y) {
  band(x - 0.05, x + 0.05, y - 0.05, y + 0.05, 0.086, slate);
  const stem = d => rect(x - 0.016, x + 0.016, d + 0.016, d - 0.016);
  mass.loft(stem(0.07), stem(0.34), y, y + 0.13, slate);
  mass.loft(stem(0.45), stem(0.34), y + 0.04, y + 0.13, slate, { cap: true });
  const rim = r => Array.from({ length: 10 }, (_, i) => {
    const angle = i * Math.PI / 5;
    return point(x + r * Math.cos(angle), 0.45 - r * Math.sin(angle));
  });
  mass.loft(rim(0.182), rim(0.042), y - 0.19, y + 0.043, silver, { cap: true, soffit: true });
}

// The mid-height stripe lines up with the short transom lights.
// Leave a generous pane above and below and keep the steel bars
// slightly behind the outside face of the painted wall.
function steel(mass, glass, f, [a, b, depth], bottom, rows, panes) {
  const frame = face(mass, f.point(a, -depth), f.point(b, -depth));
  const w = frame.length;
  let y = bottom;
  for (const h of rows) {
    lights(glass, frame, 0, w, y, h, panes, tires);
    frame.band(0, w, h - 0.052, h, 0.123, tires);
    y = h;
  }
  for (let i = 0; i <= panes; i++) {
    const t = i * (w - 0.064) / panes;
    frame.band(t, t + 0.064, bottom, y, 0.127, tires);
  }
  return frame;
}

function entrance(mass, glass, f, bay, gated) {
  const [a, b, depth] = bay;
  const door = steel(mass, glass, f, bay, 0.04, gated ? [2.54] : [2.54, 3.64, 4.46], 2);
  doors(door, door.length / 2, door.length / 2 - 0.046, tires, 2.45);
  for (const x of [a, (a + b) / 2]) {
    const pad = d => f.rect(x + d, x + (b - a) / 2 - d, -d, -depth + 0.14);
    mass.loft(pad(0), pad(0.012), 0, 0.031, cornice, { cap: true });
  }
  if (!gated) return;
  for (let j = 0; j <= 16; j++) {
    const x = a + 0.035 + (b - a - 0.07) * j / 16;
    const r = j % 8 === 0 ? 0.029 : 0.012;
    f.band(x - r, x + r, 0.06, 2.41, -0.14, tires, -0.178);
  }
  for (const y of [0.12, 0.56, 1.32, 1.87, 2.35]) f.band(a, b, y, y + 0.039, -0.123, tires, -0.17);
}

function blueFront(mass, glass, f, bays) {
  const { band, rect } = f;
  let start = 0;
  for (const bay of bays) {
    const [a, b, depth] = bay, x = (a + b) / 2;
    if (depth > 0.5) {
      entrance(mass, glass, f, bay, true);
      band(a, b, 2.54, 5.61, 0, neonHouse, -depth);
    } else {
      steel(mass, glass, f, bay, 1.13, [3.14, 3.65, 5.61], 2);
      band(a, b, 0, 1.03, 0, roofs[2], -depth);
      band(a - 0.09, b + 0.09, 1.02, 1.15, 0.114, lintel, -depth);
      band(a - 0.1, b + 0.1, 5.61, 5.89, 0.109, lintel, -depth);
      band(start, a, 3.14, 3.65, 0.012, roofs[1]);
      start = b;
      shade(mass, f, x, 6.44);
    }
    // Paired relief diamonds below the white cornice.
    for (const c of [x - 0.87, x + 0.87]) {
      const stone = r => rect(c - r, c + r, 0.064, 0);
      mass.loft(stone(0.009), stone(0.256), 6.14, 6.44, cornice);
      mass.loft(stone(0.256), stone(0.009), 6.44, 6.74, lintel);
    }
  }
  band(start, f.length, 3.14, 3.65, 0.012, roofs[1]);
}

// The lower shop has two steel display walls and a narrow inset
// entrance between them. Stretch the brick bond across both panels.
function ochreFront({ mass, brick }, glass, f, bays) {
  const { band, point, length } = f;
  const brickwork = (a, b, y, h) => brickFace(brick, point(a), point(b), h,
    masonry[1], y, { offset: a, rise: y });
  let start = 0;
  for (const bay of bays) {
    const [a, b, depth] = bay;
    brickwork(start, a, 0, 4.46);
    start = b;
    // Return the same courses through both jambs.
    brickFace(brick, point(a), point(a, -depth), 4.46, masonry[1], 0, { offset: a });
    brickFace(brick, point(b, -depth), point(b), 4.46, masonry[1], 0, { offset: b - depth });
    if (bay === vestibule) {
      entrance(mass, glass, f, bay, false);
    } else {
      steel(mass, glass, f, bay, 0.23, [2.96, 4.46], 5);
      band(a, b, 0, 0.23, 0.061, slate, -depth);
    }
  }
  brickwork(start, length, 0, 4.46);
  brickwork(0, length, 4.46, 5.77);
  for (const [l, r] of [[0.32, 5.83], [6.12, length - 0.32]]) {
    for (const y of [4.74, 5.47]) band(l, r, y, y + 0.075, 0.094, masonry[0]);
    for (const x of [l, r - 0.073]) band(x, x + 0.073, 4.815, 5.47, 0.094, masonry[0]);
    band(l + 0.24, r - 0.24, 5, 5.24, 0.04, roofs[2]);
    for (const t of [0.26, 0.74]) shade(mass, f, l + t * (r - l), 4.82);
  }
  band(0, length, 5.77, 6.28, 0.057, roofs[1], -0.39);
  for (let j = 0; j < 5; j++) {
    const y = 5.78 + j * 0.104;
    band(0, length, y, y + 0.045, 0.084, silver);
  }
  band(0, length, 6.28, 6.36, 0.133, silver, -0.46);
}

export function hallFronts(granby, glass, decks, [ne, se, b, a]) {
  const { mass } = granby;
  const street = face(mass, ne, se), joint = street.point(split);
  const blue = face(mass, ne, joint), gold = face(mass, joint, se);
  const turn = face(mass, ne, a).point(10.82), side = face(mass, turn, ne);
  const back = street.point(split, -10.3), divide = mix(a, b, split / street.length);
  // Step the unlettered painted return down to the service roof.
  const rear = [a, turn, back, divide];
  mass.block(rear, { top: 6.12, tone: studioPaint[5], roof: roofs[1] });
  roofSheets(decks, rear, 6.14, 0);
  const gable = face(mass, a, turn);
  for (let i = 0; i < 3; i++) {
    const l = i * gable.length / 3, r = (i + 1) * gable.length / 3, h = 6.28 + i * 0.3;
    gable.band(l, r, 6.12, h, 0, studioPaint[5], -0.25);
    gable.band(l, r, h, h + 0.072, 0.032, silver, -0.28);
  }
  const flank = [[0.72, 3.93, 0.26], [6.81, 10.01, 0.26]];
  const hall = [turn, ne, joint, back];
  mass.block([turn, ...cutWall(side, flank), ne, ...cutWall(blue, windows), joint, back],
    { top: 5.61, tone: neonHouse, edges: false });
  mass.block(hall, { base: 5.61, top: 7.04, tone: neonHouse, roof: roofs[1], soffit: true, edges: false });
  roofSheets(decks, hall, 7.062, 1);
  blueFront(mass, glass, blue, windows);
  blueFront(mass, glass, side, flank);

  // Mitre the stepped crown along the acute corner of the lot.
  const mitre = Math.tan((Math.atan2(se[1] - ne[1], se[0] - ne[0]) -
    Math.atan2(ne[1] - turn[1], ne[0] - turn[0])) / 2);
  const corner = d => blue.point(-mitre * d, d);
  const returns = [
    d => [side.point(0, d), corner(d), corner(-0.29), side.point(0, -0.29)],
    d => [corner(d), blue.point(split, d), blue.point(split, -0.29), corner(-0.29)],
  ];
  for (const [lo, hi, d, e] of [[7.04, 7.16, 0.065, 0.11], [7.16, 7.32, 0.11, 0.11],
    [7.32, 7.42, 0.11, 0.19], [7.42, 7.69, 0.19, 0.19], [7.69, 7.78, 0.19, 0.31]]) {
    for (const rim of returns) mass.loft(rim(d), rim(e), lo, hi, lintel, { cap: hi === 7.78, soffit: lo === 7.04 });
  }
  const shops = [[0.46, 5.26, 0.3], vestibule, [8.24, gold.length - 0.44, 0.3]];
  mass.block([joint, ...cutWall(gold, shops), se, b, divide, back],
    { top: 4.46, tone: masonry[1], edges: false });
  const roof = [joint, se, b, divide, back];
  mass.block(roof, { base: 4.46, top: 5.77, tone: masonry[1], roof: roofs[2], soffit: true });
  roofSheets(decks, roof, 5.79, 0);
  ochreFront(granby, glass, gold, shops);
}
