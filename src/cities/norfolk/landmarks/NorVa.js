import { brickPanel, roofSheets } from './parts.js';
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
  const { length: w, point, band } = f;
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
  // Keep the narrow centre pier behind the surveyed wall line.
  // Leave the landing open across the entire bank of doors.
  const pier = f.rect(x - 0.22, x + 0.22, -0.06, -0.71);
  mass.block(pier, { top: 3.35, tone: masonry[2], edges: false });
  around(mass, pier, (p, i) => {
    if (i !== 2) brickFace(bricks, p.point(0), p.point(p.length), 3.35, brick[2], 0, { offset: i * 0.8 });
  });
  band(x - 5.36, x + 5.36, 3.26, 3.52, 0, bronze, -3.04);
  for (const side of [-1, 1]) {
    const t = x + side * 2.65;
    band(t - 2.3, t + 2.3, 3.24, 3.26, -0.14, masonry[1], -2.93);
  }
  for (const s of [-1, 1]) {
    const t = x + s * 10;
    const start = s < 0 ? 0 : x + 5.36, end = s < 0 ? x - 5.36 : w;
    const l = t - 1.48, r = t + 1.48;
    for (const [a, b] of [[start, l], [r, end]]) {
      band(a, b, 0, 0.32, 0.08, masonry[2], -0.58);
      brickFace(bricks, point(a), point(b), 3.52, brick[1], 0.32, { offset: a, rise: 0.32 });
      for (let j = 1; j <= 6; j++) {
        const y = j * 0.55 - 0.06;
        band(a, b, y, y + 0.069, 0.047, masonry[2]);
      }
    }
    for (const [a, b] of [[point(l), point(l, -0.58)], [point(r, -0.58), point(r)]]) {
      brickFace(bricks, a, b, 3.52, brick[2], 0, { scale: 1 });
    }
    const shopfront = face(mass, point(l, -0.58), point(r, -0.58));
    const span = r - l;
    lights(glass, shopfront, 0, span, 0.06, 3.16, 3, FRONTAGE.tires);
    shopfront.band(0, span, 0, 0.06, 0.31, bronze);
    for (const t of [span / 3, 2 * span / 3]) {
      shopfront.band(t - 0.049, t + 0.049, 0.06, 2.21, 0.16, FRONTAGE.tires);
    }
    shopfront.band(0, span, 2.21, 2.32, 0.11, bronze);
    for (const edge of [0, span - 0.92]) {
      shopfront.band(edge, edge + 0.92, 0, 0.84, 0.49, masonry[2]);
      brickFace(bricks, shopfront.point(edge, 0.49), shopfront.point(edge + 0.92, 0.49),
        0.84, brick[1], 0, { offset: edge });
      shopfront.band(edge, edge + 0.92, 0.84, 0.91, 0.56, bronze);
    }
    canopy(mass, f, l - 0.23, r + 0.23, 3.22, 4.09, 1.17, slate);
  }

  marquee(mass, f);
}

// The marquee has a short, square-ended nose and two long, oblique
// wings. Carry the rolled edge around all five faces. Keep the two
// pale panels and the dark centre completely blank.
function marquee(mass, { point, length }) {
  const x = length / 2;
  const hood = d => [point(x - 7.38 - d, -0.14), point(x - 7.38 - d, 1.04 + d * 0.56),
    point(x - 3.06 - d * 0.27, 3.74 + d), point(x + 3.06 + d * 0.27, 3.74 + d),
    point(x + 7.38 + d, 1.04 + d * 0.56), point(x + 7.38 + d, -0.14)];
  const dark = FRONTAGE.tires;
  mass.block(hood(0.16), { base: 3.25, top: 3.42, tone: dark, soffit: true });
  mass.loft(hood(0.16), hood(0), 3.42, 3.51, bronze);
  const sides = hood(0);
  mass.block(sides, { base: 3.51, top: 5.22, tone: dark });
  mass.loft(sides, hood(0.19), 5.22, 5.34, slate, { soffit: true });
  mass.block(hood(0.19), { base: 5.34, top: 5.44, tone: dark, roof: roofs[1] });
  for (let i = 1; i <= 3; i++) {
    const { band, length: w, panel } = face(mass, sides[i], sides[i + 1]);
    panel(0.09, w - 0.09, 3.6, 5.14, i === 2 ? dark : lintel, 0.025, i === 2 ? slate : cornice);
    for (const y of [3.51, 5.14]) band(0, w, y, y + 0.08, 0.085, bronze);
    for (const t of [0, w - 0.1]) band(t, t + 0.1, 3.59, 5.14, 0.09, dark);
    if (i === 2) continue;
    for (let j = 0; j < 3; j++) {
      const inset = 0.51 + j * 0.52, y = 5.44 + j * 0.104;
      band(inset, w - inset, y, y + 0.104, 0.09, dark, -0.24);
    }
  }
}

// The narrow upright bricks over the reveals are a single row.
// Turn the existing bond through a quarter turn and fit one brick
// length to the height of the strip, keeping the mortar pitch along it.
function soldiers(bricks, { point }, l, r, y, depth) {
  const panel = brickPanel(r - l, 0.22, masonry[2]);
  const { uv } = panel.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) / 2, uv.getX(i) * 2);
  const [x, z] = point((l + r) / 2, depth + 0.017);
  const [a, b] = point(l), [u, v] = point(r);
  bricks.add(panel, x, y + 0.11, z, Math.atan2(v - b, a - u));
}

// The exterior shows a variegated street wall with shallow
// blind panels. The narrow bays continue down between the shoulders
// of the three broad ones. Keep the running bond level across the piers.
const deck = 19.32, coping = 20.28;
function facade(bricks, wall) {
  const { length: w, point, band } = wall;
  const x = w / 2;
  function course(l, r, low, high, depth, tint = brick[1]) {
    band(l, r, low, high, depth, masonry[2], -0.39);
    brickFace(bricks, point(l, depth), point(r, depth), high, tint, low, { offset: l, rise: low });
  }
  function header(l, r, low, depth) {
    band(l, r, low, low + 0.22, depth, masonry[2], -0.39);
    soldiers(bricks, wall, l, r, low, depth);
  }
  // Turn the shallow frame around each rising tongue of brick. Cut
  // the infill into contiguous rectangles so none lies behind a pier.
  function field(l, r, low, high, slots) {
    const step = 0.15, inset = -0.095;
    for (const a of [l, r - step]) course(a, a + step, low, high, 0.018, brick[2]);
    header(l + step, r - step, high - 0.22, 0.054);
    const fill = (a, b, y) => {
      header(a, b, y, 0.013);
      course(a, b, y + 0.22, high - 0.22, inset, brick[0]);
    };
    let start = l + step;
    for (const centre of slots) {
      const a = centre - 0.83, b = centre + 0.83;
      fill(start, a, low);
      course(a, b, low, 8.58, 0.11);
      header(a, b, 8.58, 0.22);
      band(a - 0.08, b + 0.08, 8.8, 8.92, 0.28, bronze, inset);
      course(a, b, 8.92, high - 0.22, inset, brick[0]);
      start = b;
    }
    fill(start, r - step, low);
  }
  course(0, w, 3.52, 5.24, 0);
  for (const y of [3.79, 4.34, 4.89]) band(0, w, y, y + 0.069, 0.047, masonry[2]);
  header(0, w, 5.24, 0.083);
  course(0, w, 5.46, 5.72, 0.14, brick[2]);
  const bays = [
    [0.93, 5.35, [3.14]], [6.12, 8.29, []],
    [9.06, w - 9.06, [x - 2.78, x, x + 2.78]],
    [w - 8.29, w - 6.12, []], [w - 5.35, w - 0.93, [w - 3.14]],
  ];
  let last = 0;
  for (const [l, r, slots] of bays) {
    course(last, l, 5.72, 18.73, 0.11);
    const base = slots.length ? 6.26 : 6.82;
    course(l, r, 5.72, base, 0.11);
    field(l, r, base, 15.96, slots);
    course(l, r, 15.96, 16.86, 0.11);
    field(l, r, 16.86, 18.73, []);
    last = r;
  }
  course(last, w, 5.72, 18.73, 0.11);
  course(0, w, 18.73, 19.19, 0.11);
  header(0, w, 19.19, 0.18);
  course(0, w, 19.41, 19.56, 0.26, brick[2]);
  course(0, w, 19.56, coping, 0.11);
  band(-0.08, w + 0.08, coping, coping + 0.12, 0.21, cornice, -0.56);
}

// The service passage shows the full change in roof height from
// the tall front to the auditorium and back up to the stage house.
function alley(mass, bricks, glass, a, b) {
  const wall = face(mass, a, b);
  const { length: w, point, band } = wall;
  const pitch = (w - 0.84) / 5;
  const back = -0.84, roof = 13.75;
  const walling = (l, r, base, high, out) => {
    band(l, r, base, high, out, masonry[2], back);
    brickFace(bricks, point(l, out), point(r, out), high, brick[2], base, { offset: l, rise: base });
  };
  const bay = (x, half, depth) => face(mass, point(x - half, depth), point(x + half, depth));
  for (let i = 0; i <= 5; i++) {
    const start = i * pitch;
    walling(start, start + 0.84, 0, roof, 0.09);
    if (i === 5) break;
    const l = start + 0.84, r = start + pitch, x = (l + r) / 2;
    const door = i === 1 || i === 4;
    const light = i >= 3;
    if (door) {
      const entry = bay(x, 1.39, -0.78);
      walling(l, x - 1.39, 0, 3.05, -0.19);
      walling(x + 1.39, r, 0, 3.05, -0.19);
      entry.panel(0, 2.78, 0, 3.05, bronze, 0.05);
      for (const d of [0.09, 1.44]) entry.panel(d, d + 1.25, 0.06, 2.92, slate, 0.09, recess);
      band(x - 1.39, x + 1.39, 0, 0.04, -0.62, slate, back);
      canopy(mass, wall, x - 1.62, x + 1.62, 3.25, 3.84, 1.06, slate);
    }
    walling(l, r, door ? 3.05 : 0, light ? 8.62 : roof, -0.19);
    if (light) {
      const f = bay(x, 0.56, -0.54);
      walling(l, x - 0.56, 8.62, 11.64, -0.19);
      walling(x + 0.56, r, 8.62, 11.64, -0.19);
      walling(l, r, 11.64, roof, -0.19);
      lights(glass, f, 0, f.length, 8.62, 11.64, 2, bronze, i);
      band(x - 0.68, x + 0.68, 8.47, 8.62, -0.05, cornice, back);
    }
  }
  for (const [l, r, h] of [[7.88, w - 6.48, 14.32], [w - 6.48, w - 3.12, 15.46], [w - 3.12, w, 17.08]]) {
    walling(l, r, roof, h, 0.09);
    band(l, r, h, h + 0.18, 0.21, cornice, back);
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
  // Keep the two tall returns level to the back of the entrance
  // block. The alley then drops to the lower auditorium in one step.
  front.band(0, w, deck, coping, -0.39, masonry[2], -0.51);
  facade(bricks, front);
  around(mass, head, (f, i) => {
    if (!i) return;
    const { point, length, band } = f;
    if (i === 2) {
      brickFace(bricks, point(0), point(length), deck, brick[2], 13.75);
      band(0, length, deck, deck + 0.17, 0.11, cornice, -0.4);
      return;
    }
    // Take the brick right around the street corner, including the
    // setback in front of the core. The street courses close the ends.
    const a = i === 1 ? -0.39 : 0, b = i === 1 ? length : length + 0.39;
    brickFace(bricks, point(a), point(b), coping, brick[2]);
    // The narrow slot in the stair wall is visible above the drive.
    if (i === 3) {
      const x = length * 0.39;
      lights(glass, f, x - 0.34, x + 0.34, 9.04, 12.17, 2, bronze);
      band(x - 0.44, x + 0.44, 8.91, 9.04, 0.18, cornice);
      band(x - 0.44, x + 0.44, 12.17, 12.39, 0.14, masonry[2]);
      for (const t of [0.14, length - 0.92]) {
        band(t, t + 0.78, 0, deck, 0.09, masonry[2]);
        brickFace(bricks, point(t, 0.09), point(t + 0.78, 0.09), deck, brick[2], 0, { offset: t });
      }
    }
    band(0, length, deck, coping, 0, masonry[2], -0.36);
    band(a - 0.08, b + 0.08, coping, coping + 0.12, 0.12, cornice, -0.44);
    band(a, b, 19.41, 19.56, 0.15, masonry[2], -0.36);
  });

  // Step down from the street wall to the lower span between the two
  // end blocks. Follow the survey at the party walls on Granby.
  const body = [ring[1], point(0, -6), point(w, -6), ...ring.slice(4), ring[0]];
  const side = face(mass, body[0], body[1]);
  const backing = [body[0], side.point(0, -0.82), side.point(side.length, -0.82), ...body.slice(1)];
  mass.block(backing, { top: 13.75, tone: masonry[2], roof: roofs[0] });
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
