import { FRONTAGE as t } from '../materials.js';
import { curvedBands } from './BoulevardShops.js';
import { rainLeader } from './FreemasonJoinery.js';
import { courses, gable, roundLight, stoneEntry } from './FreemasonStone.js';
import { roundel } from './NorthTrim.js';
import { roofSheets } from './parts.js';
import { around, brickFace, face, lights } from './StreetFront.js';

// Hunter House, West Freemason district survey and exterior photos.
// The top tier of windows sits behind the open stone rail of the bay.
// The paired window above the arch is under the short copper gutter.
const red = t.paint[3], eave = 11.23;

function sash(glass, f, x, w, sill, head) {
  const l = x - w / 2, r = x + w / 2;
  lights(glass, f, l, r, sill, head, 1, t.bronze);
  const y = sill + (head - sill) * 0.59;
  f.panel(l, r, y, y + 0.062, t.bronze, 0.11);
  f.band(l - 0.09, r + 0.09, sill - 0.118, sill, 0.166, t.stone);
  f.band(l - 0.1, r + 0.1, head, head + 0.195, 0.133, t.stone);
}

// The original bay reaches into the mapped footway. Tuck the lower
// facets back behind it and carry the upper bay on a stepped sill.
function bay(mass, brick, glass, lower, upper) {
  for (const [run, low, high] of [[lower, 0, 4.84], [upper, 4.84, 8.42]]) {
    const ground = !low;
    const walls = run.map((p, i) => ({ wall: face(mass, p, run[(i + 1) % run.length]) }));
    for (let i = 0; i < run.length - 1; i++) {
      const f = walls[i].wall, w = f.length;
      const band = curvedBands(mass, walls, i);
      brickFace(brick, run[i], run[i + 1], high, red, low, { scale: 1, rise: low });
      const sill = ground ? 1.48 : 5.76, head = ground ? 4.13 : 7.95;
      const margin = Math.min(0.149, w * 0.172);
      if (w > 0.59) {
        lights(glass, f, margin, w - margin, sill, head, 1, t.bronze);
        f.panel(margin, w - margin, head - 0.74, head - 0.681, t.bronze, 0.124);
      }
      if (ground) {
        band(0, w, 0, 1.34, 0.063, t.cornice);
        courses(f, 0, w, 0.03, 1.31, 4, 0.104, true);
      }
      band(0, w, sill - 0.15, sill, 0.156, t.stone);
      band(0, w, head, head + 0.358, 0.146, t.masonry[1]);
      band(0, w, head + 0.358, head + 0.449, 0.189, t.stone);
      if (ground) continue;
      band(0, w, 8.42, 8.59, 0.104, t.stone, -0.249);
      const n = Math.max(1, Math.round(w / 0.46));
      for (let j = 0; j < n; j++) {
        const u = w * (j + 0.5) / n;
        band(u - 0.092, u + 0.092, 8.59, 8.94, 0.047, t.stone, -0.219);
      }
      band(0, w, 8.94, 9.089, 0.123, t.stone, -0.285);
    }
  }
}

// Both side gables span the main block. A third, narrower roof
// intersects the forward pitch above the three street windows.
function roof(mass, brick, decks, f) {
  const { point, rect, band } = f;
  for (const [l, h, inset, depth, rise] of [[0, 7.99, -0.048, 8.552, 3.16], [7.99, 15.42, 0.718, 9.38, 2.86]]) {
    const side = face(mass, point(-inset, -h), point(-inset, -l));
    gable(mass, brick, decks, side, depth, eave, rise, red, true);
    const x = side.length / 2;
    const stack = r => side.rect(x - r, x + r, 0.113, -0.569);
    mass.block(stack(0.34), { base: eave + 0.14, top: eave + rise + 0.96, tone: red, edges: false });
    mass.block(stack(0.388), { base: eave + rise + 0.79, top: eave + rise + 1.02, tone: t.masonry[2], roof: t.bronze, edges: false });
    for (const s of [-1, 1]) side.band(x + s * 0.182 - 0.051, x + s * 0.182 + 0.051, eave + 0.26, eave + rise + 0.77, 0.142, t.masonry[2]);
    side.band(0, side.length, eave - 0.193, eave, 0.157, t.patina, -0.68);
  }
  const front = face(mass, point(0), point(4.54));
  gable(mass, brick, decks, front, 4.03, eave, 3.16, red, false);
  const x = front.length / 2;
  f.panel(x - 0.193, x + 0.193, 11.95, 12.87, t.recess, 0.062);
  band(x - 0.295, x + 0.295, 11.82, 11.95, 0.152, t.stone);
  band(x - 0.308, x + 0.308, 12.87, 13.006, 0.17, t.stone);
  for (const u of [0.087, 4.478]) {
    band(u - 0.124, u + 0.124, 10.38, 11.624, 0.232, t.stone, -0.11);
    mass.loft(rect(u - 0.159, u + 0.159, 0.276, -0.143),
      rect(u - 0.046, u + 0.046, 0.137, 0.03), 11.624, 11.87, t.masonry[1], { cap: true });
  }
  roundel(mass, front, x, 14.566, 0.168, 0.189, t.bronze);
  band(4.57, f.length, 10.94, 11.158, 0.19, t.masonry[2]);
  for (let i = 0; i < 11; i++) {
    const u = 4.76 + 0.311 * i;
    band(u - 0.081, u + 0.081, 10.91, 11.08, 0.258, t.stone);
  }
  band(4.51, f.length + 0.09, 11.154, 11.29, 0.283, t.patina);
  rainLeader(mass, f, f.length - 0.141, 11.22, 0.179, t.patina);
}

// Short iron runs between the garden piers, parallel to the brick
// walk. Neither the plinths nor the railing cross the stair approach.
function garden(f, l, r) {
  const { band } = f;
  band(l, r, 0, 0.39, 0.306, t.masonry[0], 0.063);
  band(l, r, 0.39, 0.464, 0.336, t.stone, 0.038);
  for (const h of [0.566, 1.334]) band(l, r, h, h + 0.052, 0.216, t.tires, 0.162);
  const n = Math.ceil((r - l) / 0.166);
  for (let i = 0; i < n; i++) {
    const u = l + (i + 0.5) * (r - l) / n;
    band(u - 0.016, u + 0.016, 0.46, 1.487, 0.199, t.tires, 0.168);
  }
  for (const u of [l, r]) {
    band(u - 0.194, u + 0.194, 0, 1.55, 0.382, t.masonry[0], -0.035);
    band(u - 0.224, u + 0.224, 1.55, 1.684, 0.416, t.stone, -0.07);
  }
}

export function hunterHouse(mass, brick, glass, decks, ring) {
  const entry = face(mass, ring[6], ring[7]);
  const f = face(mass, entry.point(entry.length - 8.27), ring[7]);
  const { point, band } = f;
  const alcove = stoneEntry(mass, glass, entry);
  const side = [...ring.slice(7, 10), ...ring.slice(12)];
  const lower = [ring[1], point(1.576, 0.431), point(3.496, 0.459), ring[6]];
  const upper = ring.slice(1, 7);
  const cut = [ring[0], ...lower, ...alcove, ...side];
  const body = [ring[0], ...upper, ...side];
  const attic = [point(0), ...side, ring[0]];
  mass.block(cut, { top: 4.84, tone: red, edges: false });
  mass.block(body, { base: 4.84, top: 5.61, tone: red, edges: false, soffit: true });
  mass.block(attic, { base: 5.61, top: eave, tone: red, edges: false, soffit: true });
  mass.block(upper, { base: 5.61, top: 8.43, tone: red, roof: t.slate, edges: false });
  bay(mass, brick, glass, lower, upper);
  // Carry the grey base and red brick round the short return
  // beside the canted bay, then pick up the side-wall belt course.
  const corner = face(mass, ring[0], ring[1]);
  brickFace(brick, ring[0], ring[1], 5.61, red, 0, { scale: 1 });
  corner.band(0, corner.length, 0, 1.32, 0.062, t.cornice);
  courses(corner, 0, corner.length, 0, 1.32, 4, 0.124, true);
  corner.band(0, corner.length, 1.32, 1.454, 0.144, t.precast);
  corner.band(0, corner.length, 5.58, 5.71, 0.148, t.stone);
  brickFace(brick, ring[0], point(0), eave, red, 5.61, { scale: 1 });
  brickFace(brick, point(0), ring[7], eave, red, 5.61);
  for (const [x, r] of [[1.036, 0.374], [2.27, 0.552], [3.502, 0.374]]) {
    roundLight(mass, glass, f, x, r, 9.062, 10.119, 0.196);
  }
  for (const x of [5.586, 6.921]) sash(glass, f, x, 1.045, 9.178, 10.506);
  band(4.96, 7.55, 10.51, 10.787, 0.169, t.stone);
  band(6.13, 6.38, 9.164, 10.53, 0.204, t.masonry[1]);

  // Retain the narrower two-storey rear ell behind the tall side bays.
  const ell = ring.slice(9, 13);
  mass.block(ell, { top: 7.68, tone: red, roof: t.roofs[1], edges: false });
  roofSheets(decks, ell, 7.71, 0, 0.72);
  around(mass, ell, (wall, i) => {
    if (i === 3) return;
    brickFace(brick, ell[i], ell[i + 1], 7.68, red);
    wall.band(0, wall.length, 7.53, 7.81, 0.163, t.patina, -0.245);
    for (const x of [wall.length * 0.29, wall.length * 0.71]) {
      for (const y of [1.23, 4.59]) sash(glass, wall, x, 0.96, y, y + 2.18);
    }
  });
  const rear = face(mass, ring[9], ring[12]);
  brickFace(brick, ring[9], ring[12], eave, red, 7.68);
  rear.band(0, rear.length, 11.08, 11.24, 0.174, t.patina, -0.175);
  for (const u of [1.33, rear.length - 1.33]) sash(glass, rear, u, 1.01, 9.14, 10.48);
  for (const i of [7, 8, 12, 13, 14, 15]) {
    const wall = face(mass, ring[i], ring[(i + 1) % ring.length]);
    const { length: w, band } = wall;
    brickFace(brick, wall.point(0), wall.point(w), eave, red, 0, { scale: 1 });
    band(0, w, 0, 1.32, 0.062, t.cornice);
    if (w > 3) courses(wall, 0, w, 0.02, 1.32, 4, 0.105, true);
    band(0, w, 1.32, 1.454, 0.144, t.precast);
    band(0, w, 5.58, 5.71, 0.148, t.stone);
    band(0, w, 11.08, 11.24, 0.174, t.patina, -0.175);
    if (w < 3) continue;
    const stations = i === 7 ? [2.32, 5.72, 9.13, 12.88] : i === 13 ? [1.29, 4.15] : [1.87, 2.87, 3.87, 6.56];
    for (const [j, x] of stations.entries()) {
      const width = i === 15 ? 0.718 : 1.1;
      sash(glass, wall, x, width, 1.68, 4.17);
      if (i !== 15 || j !== 1) sash(glass, wall, x, width, 5.74, 8.007);
      if (i === 15 && j === 3) roundLight(mass, glass, wall, x, 0.475, 9.09, 10.04, 0.225);
      else if (i !== 15 || j !== 2) sash(glass, wall, x, width, 9.14, 10.48);
    }
  }
  roof(mass, brick, decks, f);
  garden(f, -4.81, -0.212);
  garden(f, 8.48, 12.72);
}
