import { WALK, edgeFrame } from '../frame.js';
import { STREET } from './Podium.js';
import { murrayCenter } from './MurrayCenter.js';
import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face, lights, shopWindows, windowBay } from './StreetFront.js';
import { firstBaptist } from './FirstBaptist.js';

const { masonry, windows, slate, lintel, silver, bronze, precast, cornice, roofs, recess, patina } = FRONTAGE;

// Long industrial footprints off Tulip Lane. Give the occupied ends
// taller, divided windows and the service walls a raised loading lintel.
function hallFace(f, top, street, seed) {
  const { length: w, band, panel } = f;
  band(0, w, top - 0.42, top + 0.18, 0.38, precast, -0.22);
  band(0, w, top + 0.18, top + 0.33, 0.42, slate, -0.25);
  if (w < 3.5) return;
  const n = Math.max(1, Math.round(w / 6.28)), pitch = w / n;
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * pitch, half = pitch * 0.39;
    const door = street && j === Math.floor(n / 2);
    band(j * pitch, j * pitch + 0.38, 0, top - 0.42, 0.2, masonry[2]);
    band(j * pitch, (j + 1) * pitch, 0, 0.59, 0.08, cornice);
    if (door) {
      shopWindows(f, x, 2 * half, true);
      band(x - half - 0.29, x + half + 0.29, 3.35, 3.62, 1.83, patina);
    } else if (!street && (j + seed) % 4 === 1 && pitch > 5.1) {
      panel(x - half, x + half, 0, 4.12, slate, 0.14, windows[3]);
      for (let k = 1; k < 8; k++) panel(x - half, x + half, k * 0.52, k * 0.52 + 0.051, silver, 0.17);
      band(x - half - 0.24, x + half + 0.24, 4.12, 4.42, 0.43, lintel);
    } else windowBay(f, x, half * 1.84, 0.99, 2.94, seed + j, 0, 4);
    windowBay(f, x, half * 1.84, 5.13, top - 6.27, j, 0, 4);
    band(x - half, x + half, top - 1.14, top - 0.89, 0.26, lintel);
  }
}

// In the state orthophoto the first three Tulip roofs are pale and
// the broad eastern one is dark with a lower strip along Bute.
// The lane shadows suggest relative heights, not surveyed eaves.
// List only exposed elevations. The narrow party walls stay solid.
const halls = new Map([
  [407246539, { top: 5.84, tint: 1, front: 0, side: 1, loading: 4, bays: 4, door: 3 }],
  [407246546, { top: 8.06, tint: 3, front: 3, side: 5, loading: 1, bays: 3, door: 1 }],
  [407246550, { top: 5.12, tint: 0, front: 1, loading: 5, bays: 3, door: 1 }],
  [407246564, { top: 5.53, tint: 2, front: 0, side: 5, loading: 2, bays: 6, door: 3 }],
]);

// Turn the masonry into each opening. Split the street skin at the
// jambs so the transoms, glass and loading shutters sit behind it.
function tulipWall(mass, bricks, glass, outline, wall, top, tone, count, door, loading) {
  const { point, length: w, band } = wall;
  // The Bute walk spurs terminate at the middle bay on the full
  // wall pitch. Keep the same centres through the recessed face.
  const pitch = w / count;
  const brick = (a, b, y, head) => brickFace(bricks, point(a), point(b), head, tone, y,
    { offset: a, rise: y });
  const fill = (a, b, y, head, depth) => {
    band(a, b, y, head, 0, tone, -depth);
    brick(a, b, y, head);
  };
  let last = 0;
  for (let i = 0; i < count; i++) {
    const x = pitch * (i + 0.5), entry = i === door;
    const half = Math.min(entry ? 2.05 : 2.38, pitch * (loading ? 0.31 : 0.386));
    const l = x - half, r = x + half, depth = entry ? 0.52 : 0.29;
    const a = point(l, -depth), b = point(r, -depth);
    outline.push(point(l), a, b, point(r));
    brick(last, l, 0, top);
    band(last, l, 0, 0.46, 0.068, cornice);
    last = r;
    const bay = face(mass, a, b);
    const light = (low, high) => {
      const panes = Math.max(2, Math.round(half * 2 / 0.98));
      lights(glass, bay, 0, 2 * half, low, high, panes, slate, i);
      const bar = high - Math.min(0.86, (high - low) * 0.33);
      bay.band(0, 2 * half, bar, bar + 0.073, 0.104, slate);
      band(l - 0.09, r + 0.09, low - 0.125, low, 0.117, precast, -depth);
    };
    const two = top > 7, head = two ? 3.52 : top - 0.94;
    if (entry && loading) {
      bay.panel(0, 2 * half, 0, head, slate, 0.045, silver);
      for (let y = 0.31; y < head - 0.06; y += 0.31)
        bay.panel(0, 2 * half, y, y + 0.032, recess, 0.065);
      band(l, r, 0, 0.06, 0.075, cornice, -depth);
    } else if (entry) {
      shopWindows(bay, half, 2 * half, true);
      band(l, r, 0, 0.057, 0.065, precast, -depth);
      band(l - 0.16, r + 0.16, 3.16, 3.34, 1.12, slate, -depth);
      band(l - 0.18, r + 0.18, 3.34, 3.4, 1.15, silver, -depth);
    } else {
      const sill = loading ? head - 1.21 : two ? 0.84 : 1.04;
      fill(l, r, 0, sill - 0.125, depth);
      band(l, r, 0, 0.46, 0.068, cornice);
      light(sill, head);
    }
    const lintelY = entry && !loading ? 3.86 : head;
    band(l - 0.1, r + 0.1, lintelY, lintelY + 0.17, 0.084, precast, -depth);
    if (two) {
      fill(l, r, lintelY + 0.17, 4.525, depth);
      light(4.65, top - 0.92);
      band(l - 0.1, r + 0.1, top - 0.92, top - 0.75, 0.084, precast, -depth);
    }
    fill(l, r, two ? top - 0.75 : lintelY + 0.17, top, depth);
  }
  brick(last, w, 0, top);
  band(last, w, 0, 0.46, 0.068, cornice);
}

// Curbs, louvred housings and caps share a roof axis. The small
// isolated squares and paired banks follow the aerial roof pattern.
function roofVent(mass, { rect }, x, d, base, size = 1) {
  const box = r => rect(x - r * size, x + r * size, -d + r, -d - r);
  mass.block(box(0.99), { base, top: base + 0.17, tone: recess, edges: false });
  mass.block(box(0.81), { base: base + 0.17, top: base + 0.81, tone: silver, edges: false });
  around(mass, box(0.81), ({ panel, length }) => {
    panel(0.12, length - 0.12, base + 0.28, base + 0.72, slate, 0.012, roofs[1]);
  });
  mass.block(box(0.85), { base: base + 0.81, top: base + 0.9, tone: lintel, edges: false });
}

function tulipHall(mass, bricks, { ring, id }, { glass, decks }) {
  const { front, side, loading, top, tint, bays, door } = halls.get(id);
  const tone = masonry[tint], outline = [];
  const parapet = ({ band, length: w }, y) => {
    band(-0.055, w + 0.055, y - 0.28, y + 0.31, 0.064, tone, -0.31);
    band(-0.09, w + 0.09, y + 0.2, y + 0.31, 0.09, roofs[1], -0.33);
    band(-0.16, w + 0.16, y + 0.31, y + 0.44, 0.16, precast, -0.38);
  };
  around(mass, ring, (wall, i) => {
    outline.push(ring[i]);
    const n = i === front ? bays : Math.round(wall.length / (i === loading ? 7.2 : 5.78));
    if (i === front || i === side || i === loading) {
      const entry = i === front ? door : i === loading ? Math.floor(n / 2) : -1;
      tulipWall(mass, bricks, glass, outline, wall, top, tone, n, entry, i === loading);
    } else brickFace(bricks, wall.point(0), wall.point(wall.length), top, tone);
    parapet(wall, top);
  });
  mass.block(outline, { top, tone, edges: false });
  const f = face(mass, ring[front], ring[front + 1]);
  roofSheets(decks, ring, top + 0.028, front, id === 407246564 ? 1.14 : 3.06);
  if (id === 407246564) {
    // The seam in the dark roof turns across the entire front.
    // Keep the raised rear portion on the two skew party lines.
    const cut = (a, b) => edgeFrame(a, b).point(10.8);
    const rear = [cut(ring[0], ring[5]), cut(ring[1], ring[2]), ...ring.slice(2)];
    const high = 8.58;
    mass.block(rear, { base: top, top: high, tone, edges: false });
    roofSheets(decks, rear, high + 0.026, 0, 0.91);
    around(mass, rear, (wall, i) => {
      brickFace(bricks, wall.point(0), wall.point(wall.length), high, tone, top, { rise: top });
      parapet(wall, high);
      if (i !== 0 && i !== 2 && i !== 5) return;
      const n = Math.round(wall.length / 5.84), pitch = wall.length / n;
      for (let j = 0; j < n; j++) {
        const l = j * pitch + 0.57, r = (j + 1) * pitch - 0.57;
        lights(glass, wall, l, r, 6.45, 7.84, 5, slate, j);
        wall.band(l, r, 6.33, 6.45, 0.14, precast);
      }
    });
    roofVent(mass, f, 12, 5.1, top);
    roofVent(mass, f, 20, 28, high, 2.25);
  } else if (id === 407246546) {
    const patch = f.rect(-2.64, 6.44, -33.6, -41.5);
    mass.block(patch, { base: top, top: top + 0.16, tone: slate, roof: roofs[1], edges: false });
    roofVent(mass, f, 2.8, 37, top + 0.16);
  } else if (id === 407246550) roofVent(mass, f, 11.8, 16, top);
  else for (const x of [6.2, 18.6]) roofVent(mass, f, x, 37.4, top);
}

// The two deep wings share a low roof. Step the front bar up over
// them, cutting back the glazing between the original brick jambs.
function poseyOffices(mass, bricks, { ring }, { glass, decks }) {
  const top = 8.18;
  const front = ring.slice(12);
  const walls = ring.slice(0, 12);
  for (const i of [12, 14, 16]) {
    const f = face(mass, ring[i], ring[i + 1]);
    const lobby = i === 14;
    const { length: w, point, band } = f;
    const inset = lobby ? 0.8 : 0.43;
    const a = point(0.29, -inset), b = point(w - 0.29, -inset);
    walls.push(ring[i], point(0.29), a, b, point(w - 0.29), ring[i + 1]);
    const bay = face(mass, a, b);
    if (lobby) {
      lights(glass, bay, 0, bay.length, 0.04, 3.56, 4, bronze);
      bay.band(0, bay.length, 2.43, 2.54, 0.12, bronze);
      lights(glass, bay, 0, bay.length, 3.6, top, 4, silver, 2);
      band(-0.36, w + 0.36, 3.36, 3.62, 2.87, slate, -inset);
      band(-0.36, w + 0.36, 3.62, 3.77, 2.87, lintel, -inset);
      for (const x of [0, w - 0.29]) band(x, x + 0.29, 0, top, 0.1, precast);
      continue;
    }
    const pitch = bay.length / 4;
    for (let j = 0; j < 4; j++) {
      const l = j * pitch, r = l + pitch;
      for (const y of [0.82, 4.68]) {
        lights(glass, bay, l, r, y, y + 2.61, 3, bronze, i + j);
        bay.band(l, r, y + 1.95, y + 2.04, 0.11, bronze);
        bay.band(l, r, y - 0.14, y, inset + 0.12, precast);
      }
      if (j) {
        bay.band(l - 0.23, l + 0.23, 0, top, inset + 0.12, masonry[2]);
        brickFace(bricks, bay.point(l - 0.23, inset + 0.12), bay.point(l + 0.23, inset + 0.12),
          top, masonry[2], 0, { scale: 1 });
      }
    }
    band(0, w, 3.51, 3.79, 0.63, lintel, -inset);
    band(0, w, 3.79, 3.93, 0.58, slate, -inset);
  }
  brickBlock(mass, bricks, walls, top, masonry[1]);
  roofSheets(decks, ring, top + 0.03, 12, 3.16);
  // Two pale roofs with parallel rows of vents. The small dark
  // passage between them remains open all the way to the lane.
  const axis = face(mass, ring[14], ring[15]);
  for (const x of [-6.9, 12.3]) {
    for (const d of [17.6, 30.6, 39.4]) roofVent(mass, axis, x, d, top);
  }
  for (let i = 0; i < 12; i++) hallFace(face(mass, ring[i], ring[i + 1]), top, false, i);

  // The front bar turns back to each wing. Let its pale cap pass
  // above the recessed entrance, with the fanlight below the eaves.
  const bar = [ring[0], ring[11], ...front];
  mass.block(bar, { base: top, top: 8.66, tone: precast, soffit: true });
  roofSheets(decks, bar, 8.69, 2, 3.16);
  around(mass, bar, ({ band, length }) => {
    band(-0.17, length + 0.17, 8.25, 8.38, 0.17, lintel, -0.11);
    band(-0.21, length + 0.21, 8.66, 8.91, 0.21, slate, -0.32);
    band(-0.25, length + 0.25, 8.91, 8.99, 0.25, silver, -0.36);
  });
  for (const x of [12.4, 17.3]) roofVent(mass, axis, x, 6.4, 8.66, 1.64);
  for (const x of [0, axis.length - 0.29]) {
    axis.band(x, x + 0.29, 3.77, top, 0.24, lintel, -0.79);
  }
  const mid = axis.length / 2;
  axis.band(mid - 0.082, mid + 0.082, 3.77, top, -0.42, silver, -0.79);
  axis.band(0.29, axis.length - 0.29, 6.79, 6.91, -0.48, silver, -0.79);
}

// The small commercial lot opposite the hall has a narrow dogleg
// at each end. Line the higher bay up with the path on Brambleton
// and keep the low loading wing behind the stepped street parapet.
function poseyShop(mass, bricks, ring, { glass, decks }) {
  const top = 7.56;
  brickBlock(mass, bricks, ring, top, masonry[1]);
  roofSheets(decks, ring, top + 0.032, 6);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (i < 4 || i === 7) {
      hallFace(f, top, i === 0, i);
      return;
    }
    if (i === 5) return;
    if (i === 4) {
      const tower = f.rect(0, w, 0, -4.57);
      mass.block(tower, { base: top, top: 9.28, tone: masonry[2], roof: roofs[0] });
      around(mass, tower, ({ length, band, point }) => {
        brickFace(bricks, point(0), point(length), 9.28, masonry[1], top, { scale: 1 });
        band(-0.13, length + 0.13, 8.98, 9.24, 0.17, precast, -0.32);
        band(-0.19, length + 0.19, 9.24, 9.38, 0.21, slate, -0.32);
      });
      shopWindows(f, w / 2, w - 0.51, true);
      lights(glass, f, 0.3, w - 0.3, 4.21, 8.36, 2, bronze);
      for (const y of [5.97, 7.4]) band(0.29, w - 0.29, y, y + 0.12, 0.154, bronze);
      return;
    }
    brickFace(bricks, ring[5], ring[6], top, masonry[2], 0, { scale: 1 });
    for (const y of [0.63, 4.46]) {
      band(0.24, w - 0.24, y - 0.14, y, 0.26, precast);
      lights(glass, f, 0.31, w - 0.31, y, y + 2.52, 4, silver);
      band(0.31, w - 0.31, y + 1.97, y + 2.06, 0.14, silver);
    }
    band(0, w, top - 0.35, top + 0.24, 0.24, precast, -0.42);
    band(-0.14, w + 0.32, top + 0.24, top + 0.37, 0.34, slate, -0.47);
    const canopy = d => f.rect(-2.68, w + 0.1, d, 0);
    mass.loft(canopy(1.78), canopy(0.12), 3.54, 4.11, patina, { cap: true });
    band(-2.68, w + 0.1, 3.38, 3.54, 1.78, bronze, 1.63);
  });
}

// The eastern service wall crosses the walk limit. Cut that one corner
// back far enough to finish the coping and keep the full Tulip entrance.
export function eastCorner(mass, bricks, { glass, decks }, ring, shadows) {
  const cut = ([x, z]) => {
    const limit = WALK.maxX - 0.7;
    return [limit, z + (ring[0][1] - z) * (limit - x) / (ring[0][0] - x)];
  };
  const walls = [cut(ring[7]), cut(ring[1]), ...ring.slice(1)];
  const top = 4.82;
  mass.block(walls, { top, tone: lintel, roof: roofs[1] });
  roofSheets(decks, walls, top + 0.035, 7, 0.87);
  around(mass, walls, ({ point, length: w, band }, i) => {
    brickFace(bricks, point(0), point(w), top, lintel, 0, { scale: 1.86 });
    band(0, w, top - 0.17, top + 0.21, 0.13, lintel, -0.38);
    band(-0.14, w + 0.14, top + 0.21, top + 0.31, 0.18, patina, -0.43);
    if (w < 6 || i === 0 || i === 8) return;
    const [x, z] = point(w / 2);
    const [a, b] = point(0);
    shadows.pad(x, STREET, z, w - 0.6, 0.19, Math.atan2(b - z, x - a), 1.8);
  });

  // The loading door is on the long wall left of the recessed shop.
  const dock = face(mass, ring[4], ring[5]);
  const right = dock.length - 0.62, left = right - 3.71;
  dock.band(left - 0.16, right + 0.16, 0, 3.94, 0.08, slate);
  dock.panel(left, right, 0, 3.78, patina, 0.1, FRONTAGE.wilsonSage);
  for (let y = 0.32; y < 3.78; y += 0.32) dock.panel(left, right, y, y + 0.022, patina, 0.12);
  dock.band(left - 0.3, right + 0.3, 3.94, 4.19, 0.23, lintel);
  dock.band(0, left - 0.16, 0, 0.34, 0.08, cornice);

  // A single shallow folded canopy aligned with the step in the plan.
  // Its deep end shades the glass doors without posts in the walk.
  const entry = face(mass, ring[2], ring[3]);
  const { band, length: w } = entry;
  const hood = d => entry.rect(-0.38, w + 0.14, d, -0.22);
  mass.loft(hood(2.64), hood(0.16), 4.43, 4.97, patina, { cap: true, soffit: true });
  band(-0.38, w + 0.14, 4.22, 4.43, 2.64, patina, -0.1);
  band(w - 6.13, w, 0, 4.22, 0.042, slate);
  lights(glass, entry, w - 6, w - 0.14, 0.04, 3.41, 6, silver);
  band(w - 6, w - 0.14, 2.42, 2.54, 0.13, silver);
  band(w - 6.13, w, 3.41, 4.22, 0.25, patina);
  for (const a of [0, 5.86, w - 6.46]) band(a, a + 0.32, 0, 4.22, 0.29, lintel);
  lights(glass, entry, 1.49, 4.39, 0.78, 2.86, 3, patina);
  const [x, z] = entry.point(w / 2, 0.88);
  shadows.pad(x, STREET, z, w - 0.4, 1.88, Math.atan2(ring[2][1] - ring[3][1], ring[3][0] - ring[2][0]), 1.26, 0.42);

  // Turn the deeper glazed bays around the avenue corner, then drop
  // to high industrial lights above the uninterrupted warehouse walls.
  for (const i of [5, 6]) {
    const f = face(mass, ring[i], ring[i + 1]);
    const pitch = f.length / 8;
    for (let j = 0; j < 8; j++) {
      const a = pitch * j, b = a + pitch;
      if (i === 6 && j === 0) {
        lights(glass, f, 0.42, b - 0.32, 0.06, 3.64, 5, silver);
        f.band(0.42, b - 0.32, 2.43, 2.54, 0.12, patina);
        f.band(-0.19, b, 3.64, 3.89, 2.31, patina);
        continue;
      }
      const low = i === 6 ? j < 3 : j >= 6;
      const sill = low ? 0.84 : 2.78, head = low ? 3.64 : 4.06;
      const inset = low ? 0.36 : 0.86;
      lights(glass, f, a + inset, b - inset, sill, head, 4, patina, j);
      f.band(a + inset, b - inset, sill - 0.14, sill, 0.22, precast);
      f.band(a, a + 0.27, 0, top, 0.17, lintel);
      f.band(a, b, 0, 0.37, 0.09, cornice);
      // The high strip windows sit in a deeper painted block frame.
      // Return the projecting heads to the wall along both jambs.
      if (!low) {
        for (const x of [a + inset - 0.16, b - inset])
          f.band(x, x + 0.16, sill - 0.14, head, 0.23, lintel);
        f.band(a + inset - 0.21, b - inset + 0.21, head, head + 0.12, 0.29, silver);
        f.band(a + inset, b - inset, head - 0.39, head - 0.34, 0.12, patina);
      } else {
        f.band(a, b, 3.64, 3.89, 1.08, patina);
        f.band(a, b, 2.89, 2.98, 0.12, patina);
      }
    }
  }
  const front = face(mass, ring[6], ring[7]);
  // One continuous dark membrane behind the pale coping. The
  // orthophoto shows two isolated square cowls and a raised east
  // service bank, set well in from the clipped map edge.
  for (const x of [22.4, 35.6]) roofVent(mass, front, x, 20.1, top, 1.38);
  roofVent(mass, front, 39.2, 7.8, top);
  const bank = front.rect(36.1, 43.4, -11.7, -17.9);
  mass.block(bank, { base: top, top: 6.13, tone: slate, edges: false });
  roofSheets(decks, bank, 6.15, 0, 0.77);
  around(mass, bank, ({ band, length: w, panel }) => {
    band(-0.12, w + 0.12, 6.02, 6.22, 0.12, silver, -0.16);
    for (let j = 0; j < 5; j++) {
      const y = 5.04 + j * 0.18;
      panel(0.21, w - 0.21, y, y + 0.085, roofs[1], 0.024);
    }
  });
}

export function addEastBrambleton(mass, b, bricks, surfaces) {
  if (b.id === 407247331) murrayCenter(mass, bricks, b.ring, surfaces);
  else if (b.id === 407246527) firstBaptist(mass, bricks, b.ring, surfaces);
  else if (b.id === 407246552) poseyOffices(mass, bricks, b, surfaces);
  else if (halls.has(b.id)) tulipHall(mass, bricks, b, surfaces);
  else if (b.id === 407246542) poseyShop(mass, bricks, b.ring, surfaces);
  else return false;
  return true;
}
