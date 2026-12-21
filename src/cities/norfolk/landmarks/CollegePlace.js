import { FRONTAGE } from '../materials.js';
import { brickPanel } from './parts.js';
import { around, brickBlock, brickFace, face, windowBay } from './StreetFront.js';

const { bronze, cornice, lintel, masonry, precast, recess, roofs, sky, slate, windows } = FRONTAGE;

// Stretch the running bond to clay tile proportions. Map along the eave
// in metres so that the courses stay straight as the slope narrows.
function tileSlope(bricks, lower, upper, i, base, top, rows) {
  const j = (i + 1) % 4;
  const tiles = brickPanel(1, 1, masonry[0]);
  const { position, uv } = tiles.attributes;
  for (const [k, [x, z]] of [upper[j], upper[i], lower[j], lower[i]].entries()) {
    position.setXYZ(k, x, k < 2 ? top : base, z);
    uv.setXY(k, (i % 2 ? z : x) / 2.35, k < 2 ? rows / 12 : 0);
  }
  tiles.computeVertexNormals();
  bricks.add(tiles);
}

// 112 College Place. Fit the hips and their overlapping tile courses to
// the long axis of the house. The three-light dormer breaks the front slope.
function houseRoof(mass, bricks, f, depth) {
  const { length: w, rect, point } = f, mid = w / 2;
  const hip = inset => rect(inset, w - inset, -inset, inset - depth);
  mass.block(hip(-0.55), { base: 9.42, top: 9.63, tone: lintel, soffit: true });
  const lower = hip(-0.54), upper = hip(mid - 0.12);
  const roll = ([x, z]) => [[x - 0.084, z], [x, z - 0.084], [x + 0.084, z], [x, z + 0.084]];
  for (let i = 0; i < 4; i++) {
    tileSlope(bricks, lower, upper, i, 9.63, 12.68, 30);
    mass.loft(roll(lower[i]), roll(upper[i]), 9.66, 12.74, masonry[2], { cap: true });
  }
  mass.block(hip(mid - 0.16), { base: 12.63, top: 12.81, tone: masonry[2], edges: false });

  const dormer = (r, out) => rect(mid - r, mid + r, out, -5.9);
  mass.block(dormer(1.46, -0.71), { base: 9.86, top: 11.82, tone: precast });
  const gable = face(mass, point(mid - 1.46, -0.71), point(mid + 1.46, -0.71));
  for (const x of [0.61, 1.46, 2.31]) sash(gable, x, 10.33, 0.79, 1.43);
  mass.loft(dormer(1.68, -0.45), dormer(0.04, -0.45), 11.8, 12.8, masonry[0], { soffit: true, cap: true });
  for (const i of [1, 3]) tileSlope(bricks, dormer(1.68, -0.45), dormer(0.04, -0.45), i, 11.83, 12.83, 8);
  mass.loft(dormer(1.48, -0.41), dormer(0.04, -0.41), 11.8, 12.64, lintel);
  gable.band(-0.12, 3.04, 11.73, 11.87, 0.35, precast);
  // The paired brick stacks rise well above the eaves along the lane.
  for (const u of [2.22, depth - 2.22]) {
    const stack = pad => rect(0.22 - pad, 0.94 + pad, -u + 0.56 + pad, -u - 0.56 - pad);
    mass.block(stack(0), { base: 9.5, top: 13.19, tone: masonry[3] });
    around(mass, stack(0), ({ point, length }) =>
      brickFace(bricks, point(0), point(length), 13.19, masonry[3], 9.5, { scale: 1 }));
    mass.block(stack(0.09), { base: 13.17, top: 13.43, tone: cornice, roof: slate });
    mass.block(stack(0.15), { base: 13.43, top: 13.54, tone: lintel });
  }
}

function sash({ band, panel }, x, y, w, h) {
  const l = x - w / 2, r = x + w / 2;
  panel(l, r, y, y + h, lintel, 0.05);
  panel(l + 0.08, r - 0.08, y + 0.07, y + h - 0.08, windows[2], 0.08, sky);
  for (const dx of [-w / 6, w / 6]) panel(x + dx - 0.021, x + dx + 0.021, y, y + h, lintel, 0.102);
  for (const t of [0.25, 0.5, 0.75]) panel(l, r, y + h * t - 0.025, y + h * t + 0.025, lintel, 0.108);
  band(l - 0.08, r + 0.08, y - 0.11, y, 0.17, precast);
}

// Deep fanlights above the awnings, with the central door set back
// behind the paired columns and all six risers inside the footprint.
function portico(mass, f) {
  const { length: w, rect, point, band, panel } = f, mid = w / 2;
  for (const x of [mid - 3.66, mid, mid + 3.66]) {
    sash(f, x, 6.04, 1.36, 2.17);
    band(x - 0.82, x + 0.82, 8.21, 8.43, 0.15, lintel);
    const door = x === mid, wall = door ? -1.46 : 0;
    for (const [r, tone, out] of [[1.04, door ? precast : masonry[1], 0.06], [0.87, recess, 0.09]]) {
      const section = a => {
        const half = r * Math.cos(a);
        return rect(x - half, x + half, wall + out, wall);
      };
      for (let j = 0; j < 10; j++) {
        const a = j * Math.PI / 20, b = (j + 1) * Math.PI / 20;
        mass.loft(section(a), section(b), 3.66 + r * Math.sin(a), 3.66 + r * Math.sin(b), tone);
      }
    }
    panel(x - 0.87, x + 0.87, 1.04, 3.66, bronze, wall + 0.07);
    panel(x - 0.78, x + 0.78, 1.13, 3.61, recess, wall + 0.1, windows[1]);
    panel(x - 0.033, x + 0.033, 1.13, 3.61, bronze, wall + 0.13);
    panel(x - 0.78, x + 0.78, 2.38, 2.46, bronze, wall + 0.13);
    if (!door) band(x - 0.94, x + 0.94, 0.94, 1.04, 0.18, lintel);
    const hood = door ? 1.13 : 0.97;
    mass.loft(rect(x - hood, x + hood, door ? 1.7 : 0.96, wall), rect(x - hood, x + hood, wall + 0.14, wall),
      3.02, 3.66, bronze, { soffit: true });
  }
  for (let i = 0; i < 6; i++) band(mid - 1.1, mid + 1.1, i * 0.175, (i + 1) * 0.175, 0.08 - i * 0.25, precast, -1.46);
  for (const side of [-1, 1]) {
    for (const dx of [1.32, 1.76]) {
      const shaft = r => Array.from({ length: 12 }, (_, j) => {
        const a = j * Math.PI / 6;
        return point(mid + dx * side + r * Math.cos(a), -0.16 - r * Math.sin(a));
      });
      mass.loft(shaft(0.175), shaft(0.142), 0.68, 4.85, precast);
      for (const y of [0, 4.78]) mass.block(shaft(0.212), { base: y, top: y ? 5.02 : 0.79, tone: lintel, edges: false });
    }
  }
  band(mid - 2.04, mid + 2.04, 4.98, 5.45, 0.26, precast, -1.47);
  band(mid - 2.2, mid + 2.2, 5.45, 5.61, 0.43, lintel);
}

export function gronerHouse(mass, bricks, { ring }) {
  const f = face(mass, ring[5], ring[6]), { point, length: w } = f;
  const depth = 15.25, mid = w / 2;
  const east = point(0, -depth), west = point(w, -depth);
  const front = [ring[5], point(mid - 2.05), point(mid - 2.05, -1.46), point(mid + 2.05, -1.46),
    point(mid + 2.05), ring[6], west, east];
  brickBlock(mass, bricks, front, 9.43, masonry[3]);
  around(mass, f.rect(0, w, 0, -depth), ({ length, band }) => {
    band(0, length, 9, 9.24, 0.19, precast);
    band(0, length, 9.24, 9.44, 0.38, cornice);
  });
  f.band(mid - 2.05, mid + 2.05, 5.45, 9.43, 0, masonry[3], -1.46);
  brickFace(bricks, point(mid - 2.05), point(mid + 2.05), 9.43, masonry[3], 5.45);
  portico(mass, f);
  houseRoof(mass, bricks, f, depth);
  const side = face(mass, east, ring[5]);
  for (const u of [10.98, 13.47]) for (const y of [1.24, 6.04]) sash(side, u, y, 1.29, 2.12);

  // Cream bay overlooking the college green, then a lower brick ell
  // and the single-storey service rooms facing Madison Mews.
  const bay = [ring[1], ring[2], ring[3], ring[4]];
  mass.block(bay, { top: 8.35, tone: precast, roof: roofs[1] });
  around(mass, bay, (wall, i) => {
    if (i === 3) return;
    const n = i === 1 ? 3 : 1;
    for (let j = 0; j < n; j++) for (const y of [1.25, 5.1]) sash(wall, wall.length * (j + 0.5) / n, y, 1.4, 2.08);
    for (const y of [0.66, 4.2, 8.13]) wall.band(-0.14, wall.length + 0.14, y, y + 0.24, 0.17, lintel);
  });
  const back = [point(w, -23), point(0, -23), east, west];
  brickBlock(mass, bricks, back, 7.8, masonry[1]);
  around(mass, back, ({ band, length }) => band(0, length, 7.68, 8.07, 0.12, cornice, -0.28));
  const lane = face(mass, back[1], east);
  for (const u of [1.39, 3.9, 6.4]) for (const y of [1.13, 4.61]) windowBay(lane, u, 1.25, y, 1.86, 2);
  const rear = [...ring.slice(8), ring[0], back[1], back[0]];
  brickBlock(mass, bricks, rear, 4.57, masonry[2]);
  around(mass, rear, ({ band, panel, length }, i) => {
    if (i === rear.length - 2) return;
    band(0, length, 4.44, 4.72, 0.09, cornice, -0.23);
    if (length > 3) windowBay({ band, panel }, length / 2, length - 1.1, 1.5, 2.12, i, 0, Math.ceil(length / 1.32));
  });
}

// The adjoining hall is a single high storey. The aerial shows two
// membrane roofs divided by a central upstand behind the street parapet.
export function collegeHall(mass, bricks, { ring }) {
  const f = face(mass, ring[3], ring[4]), { length: w, band, panel, rect } = f;
  const top = 6.84, entry = w * 0.54;
  mass.block(ring, { top, tone: masonry[4], roof: lintel });
  around(mass, ring, (wall, i) => {
    if (i === 3) return;
    const length = wall.length;
    brickFace(bricks, ring[i], ring[(i + 1) % ring.length], top, masonry[4]);
    wall.band(0, length, top, top + 0.38, 0.03, cornice, -0.32);
    if (i !== 5) return;
    for (let j = 0; j < 7; j++) {
      const x = length * (j + 0.5) / 7;
      wall.band(x - 2, x - 1.62, 0, top, 0.15, masonry[3]);
      if (j === 1 || j === 5) wall.panel(x - 1.23, x + 1.23, 0.05, 3.31, slate, 0.07);
      windowBay(wall, x, 2.86, 4.19, 1.45, j, 0, 4);
    }
  });
  band(0, w, 0, 0.57, 0.14, cornice);
  band(0, w, 5.48, 5.72, 0.24, precast);
  band(0, w, 6.42, 6.58, 0.22, bronze);
  band(0, w, 6.58, 7.55, 0.32, precast, -0.46);
  band(0, w, 7.55, 7.77, 0.46, lintel, -0.48);
  for (const [l, r] of [[0.41, entry - 1.76], [entry + 1.76, w - 0.41]]) {
    const bay = (r - l) / 3;
    for (let j = 0; j < 3; j++) {
      const x = l + j * bay;
      band(x, x + 0.39, 0.57, 5.48, 0.15, precast);
      brickFace(bricks, f.point(x + 0.39), f.point(x + bay), 5.48, masonry[4], 0.57);
      windowBay(f, x + bay / 2 + 0.19, bay - 1.23, 1.05, 3.48, j, 0, 3);
    }
  }
  band(entry - 1.72, entry + 1.72, 0, 5.48, 0.16, precast);
  panel(entry - 1.23, entry + 1.23, 0.03, 4.72, bronze, 0.19);
  for (const x of [entry - 0.56, entry + 0.56]) {
    panel(x - 0.5, x + 0.5, 0.18, 2.54, recess, 0.22, sky);
    panel(x - 0.5, x + 0.5, 2.71, 4.59, windows[2], 0.22, sky);
  }
  mass.loft(rect(entry - 1.24, entry + 1.24, 1.42, 0.15), rect(entry - 1.24, entry + 1.24, 0.28, 0.15),
    2.77, 3.65, bronze, { soffit: true });
  band(w / 2 - 0.12, w / 2 + 0.12, top, top + 0.39, -0.43, cornice, -32);
  for (const x of [w / 2 - 2.24, w / 2 + 2.24]) for (const z of [-14, -19]) {
    band(x - 1.24, x + 1.24, top, top + 0.29, z + 1.08, slate, z - 1.08);
    band(x - 1.16, x + 1.16, top + 0.29, top + 1.29, z + 1, cornice, z - 1);
    panel(x - 0.99, x + 0.99, top + 0.45, top + 1.15, recess, z + 1.03);
  }
}
