import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face, shopWindows, windowBay } from './StreetFront.js';
import { firstBaptist } from './FirstBaptist.js';

const { masonry, windows, slate, lintel, silver, bronze, precast, cornice, sky, roofs, lancet, patina } = FRONTAGE;

// Project a curved wall from the original chamfered corner. Quadratic
// fillets stay inside the occupied plan and meet the straight returns.
function roundCorner(ring) {
  const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const curve = [];
  for (let i = 5; i <= 7; i++) {
    const a = blend(ring[i], ring[i - 1], 0.5), b = blend(ring[i], ring[i + 1], 0.5);
    for (let j = 0; j < 6; j++) {
      const t = j / 6;
      curve.push(blend(blend(a, ring[i], t), blend(ring[i], b, t), t));
    }
  }
  return [...ring.slice(0, 5), ...curve, blend(ring[7], ring[8], 0.5), ...ring.slice(8)];
}

// Paired top lights on the aluminium ribbon windows. Mullions run
// through the turn at the same spacing as the short facets.
function ribbon({ panel, band }, l, r, sill, head, n, depth = 0) {
  band(l, r, sill - 0.09, head + 0.09, depth + 0.065, silver);
  for (let j = 0; j < n; j++) {
    const a = l + j * (r - l) / n, b = a + (r - l) / n;
    panel(a + 0.041, b - 0.041, sill, head, lancet, depth + 0.09, sky);
  }
  panel(l, r, head - 0.42, head - 0.36, silver, depth + 0.116);
}

// TCC's Murray Center photograph shows a low hall with a brick base,
// pale curved fascia and a projecting gable cut by a round arch.
function murrayCenter(mass, bricks, { ring }) {
  const plan = roundCorner(ring);
  const high = 7.64;
  mass.block(plan, { top: high, tone: lintel, roof: roofs[1], edges: false });
  let offset = 0;
  around(mass, plan, (f, i) => {
    const { length: w, band, point } = f;
    const front = i >= 4 && i <= plan.length - 5;
    const base = front ? 3.48 : high - 0.43;
    band(0, w, 0, base, 0.026, masonry[0]);
    // Keep the bond continuous across the short facets of the curve.
    brickFace(bricks, point(0, 0.026), point(w, 0.026), base, masonry[0], 0, { offset });
    offset += w;
    band(0, w, high - 0.23, high + 0.14, 0.12, cornice, -0.35);
    if (front) {
      if (i === 4) {
        band(0, 3.83, 0, high - 0.23, 0.055, masonry[0]);
        brickFace(bricks, point(0, 0.06), point(3.83, 0.06), high - 0.23, masonry[0]);
        ribbon(f, 3.94, 9.12, 1.46, 3.23, 4);
        shopWindows(f, 12.38, 5.38, true);
        ribbon(f, 15.63, w, 1.46, 3.23, 2);
      } else ribbon(f, 0, w, 1.46, 3.23, Math.max(1, Math.round(w / 1.42)));
    } else if (w > 6) {
      const count = Math.round(w / 10), pitch = w / count;
      for (let j = 0; j < count; j++) {
        const x = pitch * (j + 0.5);
        band(j * pitch, j * pitch + 0.42, 0, high - 0.26, 0.17, masonry[2]);
        if (j === 1 && i !== 3) {
          shopWindows(f, x, 5.1, true);
          band(x - 3.11, x + 3.11, 3.47, 3.74, 1.75, lintel);
        } else ribbon(f, x - pitch * 0.34, x + pitch * 0.34, 1.42, 3.18, 5);
        ribbon(f, x - pitch * 0.34, x + pitch * 0.34, 5.15, 6.46, 5);
      }
    }
  });
  const f = face(mass, ring[4], ring[5]), x = 12.38;
  // Keep the column bases against the jambs, clear of the public walk.
  for (const side of [-1, 1]) {
    const t = x + side * 2.88;
    f.band(t - 0.18, t + 0.18, 0, 3.88, 0.22, lintel);
    f.band(t - 0.3, t + 0.3, 3.61, 3.95, 0.48, precast);
    // A sloped haunch transfers the projecting hood to each jamb.
    mass.loft(f.rect(t - 0.21, t + 0.21, 0.22, 0), f.rect(t - 0.26, t + 0.26, 3.12, 0),
      3.09, 3.88, lintel);
    const course = (angle, trim = false) => {
      const edge = x + side * Math.cos(angle) * 1.48;
      const outside = x + side * (trim ? Math.sqrt(1.79 ** 2 - (1.48 * Math.sin(angle)) ** 2) : 3.41);
      if (trim) return f.rect(Math.min(edge, outside), Math.max(edge, outside), 3.55, 3.44);
      return f.rect(Math.min(edge, outside), Math.max(edge, outside), 3.46, -0.15);
    };
    for (let j = 0; j < 10; j++) {
      const a = j * Math.PI / 20, b = a + Math.PI / 20;
      const low = 3.88 + Math.sin(a) * 1.48, high = 3.88 + Math.sin(b) * 1.48;
      mass.loft(course(a), course(b), low, high, lintel, { soffit: j === 0 });
      mass.loft(course(a, true), course(b, true), low, high, precast, { soffit: j === 0 });
    }
    const slope = (d) => f.rect(x + side * d - 0.16, x + side * d + 0.16, 3.58, -0.16);
    mass.loft(slope(3.65), slope(0), 5.29, 8.14, slate, { cap: true, soffit: true });
  }
  mass.loft(f.rect(x - 3.41, x + 3.41, 3.46, -0.1), f.rect(x - 0.04, x + 0.04, 3.46, -0.1),
    5.36, 8.02, lintel, { cap: true });

  const radius = Math.sqrt(1.79 ** 2 - 1.48 ** 2);
  mass.loft(f.rect(x - radius, x + radius, 3.55, 3.44), f.rect(x - 0.32, x + 0.32, 3.55, 3.44),
    5.36, 5.67, precast, { cap: true });

  // Set the taller volume back from the low street wall. The long
  // roof follows Posey Lane through the offset in the middle of the site.
  const hall = face(mass, ring[11], ring[0]);
  const deck = hall.rect(5, hall.length - 6, -3.32, -29.33);
  mass.block(deck, { base: high, top: 10.2, tone: masonry[1], roof: roofs[0] });
  around(mass, deck, ({ length: w, band, panel }) => {
    band(0, w, 9.94, 10.29, 0.36, precast, -0.28);
    const bays = Math.round(w / 6.4);
    for (let j = 0; j < bays; j++) panel(j * w / bays + 0.38, (j + 1) * w / bays - 0.38, 8.1, 9.51, slate, 0.05, sky);
  });
}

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

const halls = new Map([
  // Edge facing Bute or Brambleton, depth of the roof monitor, eaves, brick.
  [407246539, [0, 39, 9.42, 1]],
  [407246546, [3, 37, 8.74, 3]],
  [407246550, [1, 21, 8.22, 0]],
  [407246564, [0, 33, 9.2, 2]],
]);

function tulipHall(mass, bricks, { ring }, [front, depth, top, tint]) {
  brickBlock(mass, bricks, ring, top, masonry[tint]);
  around(mass, ring, (f, i) => hallFace(f, top, i === front, i));
  const { rect, length: w, band } = face(mass, ring[front], ring[front + 1]);
  // The two broad ends rise above the adjacent sheds in steps.
  if (w > 22) {
    for (let i = 0; i < 3; i++) {
      const y = top + 0.33 + i * 0.58, a = w * (0.12 + i * 0.12);
      band(a, w - a, y, y + 0.46, 0.18, masonry[tint], -0.52);
      band(a - 0.12, w - a + 0.12, y + 0.46, y + 0.58, 0.31, precast, -0.65);
    }
  }
  const roof = rect(w * 0.24, w * 0.76, -3, -depth);
  mass.block(roof, { base: top, top: top + 1.18, tone: slate });
  around(mass, roof, ({ length, panel }) => {
    const n = Math.round(length / 2.3);
    for (let j = 0; j < n; j++) panel(j * length / n + 0.065, (j + 1) * length / n - 0.065,
      top + 0.14, top + 1.05, lancet, 0.05, sky);
  });
  mass.loft(roof, rect(w * 0.5 - 0.05, w * 0.5 + 0.05, -3, -depth), top + 1.18, top + 2.62, roofs[1], { cap: true });
  band(w * 0.5 - 0.14, w * 0.5 + 0.14, top + 2.62, top + 2.73, -2.83, slate, -depth - 0.17);
}

// Two deep rear wings behind the stepped street facade. Fold the
// canopy around the raised central bay instead of bridging the court.
function poseyOffices(mass, bricks, { ring }) {
  brickBlock(mass, bricks, ring, 8.18, masonry[1]);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (i < 12) {
      hallFace(f, 8.18, false, i);
      return;
    }
    // The raised bay itself closes both narrow returns. Extruding
    // those faces separately would run their coping through the glass.
    if (i === 13 || i === 15) return;
    const entry = i === 14, h = entry ? 11.16 : 8.97;
    band(0, w, 8.18, h, 0.09, precast, -4.52);
    band(-0.12, w + 0.12, h, h + 0.22, 0.46, slate, -4.75);
    if (w < 4) return;
    if (entry) {
      shopWindows(f, w / 2, w - 0.54, true);
      ribbon(f, 0.4, w - 0.4, 4.26, 10.33, 4, 0.09);
      band(-0.16, w + 0.16, 3.48, 3.84, 2.21, slate);
      for (const a of [0, w - 0.29]) band(a, a + 0.29, 0, h, 0.21, precast);
    } else {
      for (const y of [1.06, 4.99]) ribbon(f, 0.62, w - 0.62, y, y + 2.36, Math.round(w / 1.42));
      band(0, w, 3.66, 4.06, 0.79, lintel);
      for (let j = 1; j < 4; j++) {
        const x = j * w / 4;
        band(x - 0.18, x + 0.18, 0, 8.21, 0.2, masonry[2]);
        band(x - 0.18, x + 0.18, 4.07, 8.21, 0.56, masonry[2]);
      }
    }
  });
}

// The last footprint straddles the border. Only replace its two
// complete street elevations, keeping the underlying mass intact.
export function eastCorner(mass, bricks, { ring, top }) {
  for (const i of [5, 6]) {
    const f = face(mass, ring[i], ring[i + 1]), { length: w, band } = f;
    brickFace(bricks, ring[i], ring[i + 1], top, masonry[0]);
    const n = Math.round(w / 7.8), pitch = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      const tower = j === 0 && i === 6 || j === n - 1 && i === 5;
      const h = tower ? top + 2.88 : top;
      if (tower) {
        band(x - pitch / 2, x + pitch / 2, 3.66, h, 0.42, precast, -6.78);
        shopWindows(f, x, pitch - 0.76, true);
        band(x - pitch / 2, x + pitch / 2, 3.37, 3.66, 1.91, bronze);
        ribbon(f, x - pitch * 0.37, x + pitch * 0.37, 4.13, h - 0.74, 5, 0.43);
      } else {
        for (let k = 0; k < 3; k++) {
          const y = 0.83 + k * 4.19;
          windowBay(f, x, pitch * 0.78, y, 2.85, j + k, 0, 4);
        }
        band(j * pitch, j * pitch + 0.49, 0, top, 0.21, precast);
      }
      band(j * pitch, (j + 1) * pitch, h - 0.42, h, 0.77, lintel, -0.6);
    }
  }
}

export function addEastBrambleton(mass, b, bricks) {
  if (b.id === 407247331) murrayCenter(mass, bricks, b);
  else if (b.id === 407246527) firstBaptist(mass, bricks, b.ring);
  else if (b.id === 407246552) poseyOffices(mass, bricks, b);
  else if (halls.has(b.id)) tulipHall(mass, bricks, b, halls.get(b.id));
  else if (b.id === 407246542 || b.id === 407402517 || b.id === 407402669) {
    brickBlock(mass, bricks, b.ring, 7.86, masonry[b.id % 3]);
    around(mass, b.ring, (f, i) => hallFace(f, 7.86, i === 4 || i === 0, i));
  } else return false;
  return true;
}
