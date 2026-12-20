import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face, windowBay } from './StreetFront.js';
import { brickPanel } from './parts.js';

const { bronze, masonry, brick, slate, cornice, lintel, recess, windows, shop, awnings, roofs } = FRONTAGE;
const granite = masonry[4], trim = masonry[2], courses = { scale: 4.1 };

// Two curved sides meeting in a point. Keep the glass behind the stone
// surround and the whole opening within the wall clearance at grade.
function lancet(mass, f, x, r, base, spring, door = false) {
  const { band, panel, rect } = f;
  const rise = r * 1.51;
  for (const [half, out, tone] of [[r + 0.14, 0.09, trim], [r, 0.12, bronze]]) {
    band(x - half, x + half, base, spring, out, tone);
    const section = t => {
      const w = Math.max(0.006, half * (Math.sqrt(4 - 3 * t * t) - 1));
      return rect(x - w, x + w, out, 0);
    };
    const h = rise + (half - r) * 1.8;
    for (let i = 0; i < 6; i++) {
      mass.loft(section(i / 6), section((i + 1) / 6), spring + h * i / 6, spring + h * (i + 1) / 6, tone);
    }
  }
  const w = r - 0.055;
  panel(x - w, x + w, base + 0.04, spring, door ? trim : windows[2], 0.14, door ? awnings[0] : shop);
  if (!door) {
    const light = half => rect(x - half, x + half, 0.14, 0.12);
    mass.loft(light(w), light(0.01), spring, spring + rise * 0.92, shop);
  }
  band(x - 0.034, x + 0.034, base, spring + rise * 0.83, 0.166, door ? bronze : cornice);
  for (let y = spring; y > base + 0.4; y -= door ? 2.18 : 0.94) {
    band(x - w, x + w, y - 0.041, y + 0.041, 0.17, bronze);
  }
  if (!door) band(x - r - 0.2, x + r + 0.2, base - 0.13, base, 0.2, trim);
}

// The blind rose straddles the eaves. Cut its two concentric discs in
// courses so it shares the massing mesh with the surrounding gable.
function rose(mass, f, x, y) {
  for (const [r, depth, tone] of [[1.91, 0.085, trim], [1.62, 0.11, FRONTAGE.stone]]) {
    const slice = a => {
      const w = Math.max(0.005, r * Math.cos(a));
      return f.rect(x - w, x + w, depth, 0);
    };
    for (let i = -12; i < 12; i++) {
      const a = i * Math.PI / 24, b = (i + 1) * Math.PI / 24;
      mass.loft(slice(a), slice(b), y + r * Math.sin(a), y + r * Math.sin(b), tone);
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, t = x + 1.89 * Math.cos(a), h = y + 1.89 * Math.sin(a);
    f.band(t - 0.2, t + 0.2, h - 0.2, h + 0.2, 0.098, trim);
  }
}

// Square stone tower at the Boush corner, with paired belfry lights
// and a shallow peaked coping on each of the four parapets.
function tower(mass, bricks, f) {
  const w = 3.08, ring = f.rect(f.length - w, f.length, 0.065, 0.065 - w);
  mass.block(ring, { base: 8, top: 15.13, tone: granite, roof: slate });
  around(mass, ring, (wall, i) => {
    const { point, band, rect } = wall, mid = w / 2;
    const base = i === 1 ? 0 : i === 0 ? 7.3 : 8;
    if (i < 2) band(0, w, base, 8, 0, granite, -0.16);
    brickFace(bricks, point(0), point(w), 15.13, granite, base, courses);
    if (i < 2) {
      lancet(mass, wall, mid, 0.39, 7.61, 9.54);
      if (i === 1) lancet(mass, wall, mid, 0.57, 1.48, 4.27);
      for (const x of [0.14, w - 0.14]) {
        band(x - 0.14, x + 0.14, 0, 11.45, 0.125, granite);
        band(x - 0.15, x + 0.15, 6.21, 6.49, 0.19, trim);
      }
    }
    band(-0.16, w + 0.16, 11.36, 11.65, 0.16, trim, -0.26);
    lancet(mass, wall, mid, 0.83, 11.97, 13.26);
    for (let j = 0; j < 5; j++) {
      const y = 12.05 + j * 0.25;
      band(mid - 0.8, mid + 0.8, y, y + 0.115, 0.19, cornice);
    }
    for (const x of [0.2, w - 0.2]) {
      band(x - 0.2, x + 0.2, 11.64, 15.47, 0.12, granite, -0.41);
      band(x - 0.25, x + 0.25, 15.47, 15.6, 0.16, cornice, -0.47);
    }
    mass.loft(rect(0.34, w - 0.34, 0.14, -0.25), rect(mid - 0.035, mid + 0.035, 0.14, -0.25),
      15.08, 15.74, granite, { cap: true });
  });
}

export function abbey(mass, bricks, { ring }) {
  const f = face(mass, ring[6], ring[7]);
  const { length: w, rect, point, band } = f;
  const mid = w / 2, eaves = 8, peak = 13.87;
  const join = face(mass, ring[1], ring[2]).point(1.42);
  const kitchen = [join, ...ring.slice(2, 5)];
  const nave = [...ring.slice(0, 2), join, ...ring.slice(4)];
  mass.block(nave, { top: eaves, tone: masonry[0], roof: roofs[1] });
  brickBlock(mass, bricks, kitchen, 4.74, trim, 3);
  around(mass, kitchen, (wall, i) => {
    if (i === 3) return;
    const { length, band } = wall;
    band(0, length, 4.57, 4.89, 0.23, cornice, -0.29);
    windowBay(wall, length / 2, 2.27, 1.55, 1.91, i);
  });
  // The rear kitchen steps down behind the long slate ridge.
  const roof = rect(-0.18, w + 0.18, -0.27, -29.85);
  roof[1] = point(w - 0.11, -0.27); // tuck the eave behind the belfry
  mass.loft(roof, rect(mid - 0.06, mid + 0.06, -0.27, -26.14),
    eaves, peak, slate, { cap: true, soffit: true });
  mass.loft(rect(0, w, 0, -0.42), rect(mid - 0.035, mid + 0.035, 0, -0.42), eaves, peak, granite);
  // Continue the ashlar courses to the apex without stretching the bond.
  const a = point(0), b = point(w);
  brickFace(bricks, a, b, eaves, granite, 0, courses);
  const [px, pz] = point(mid, 0.017);
  const gable = brickPanel(w, peak - eaves, granite, courses);
  const pos = gable.attributes.position, tex = gable.attributes.uv;
  const repeat = tex.getX(1), height = tex.getY(0);
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0) {
      pos.setX(i, pos.getX(i) * 0.006);
      tex.setX(i, repeat * (pos.getX(i) + mid) / w);
    }
    tex.setY(i, tex.getY(i) + height * eaves / (peak - eaves));
  }
  bricks.add(gable, px, (peak + eaves) / 2, pz, Math.atan2(b[1] - a[1], a[0] - b[0]));
  for (const x of [0, w]) {
    const cap = t => rect(t - 0.14, t + 0.14, 0.17, -0.52);
    const t = x ? 3.04 / mid : 0;
    mass.loft(cap(x + (mid - x) * t), cap(mid), eaves + (peak + 0.19 - eaves) * t,
      peak + 0.19, slate, { cap: true, soffit: true });
  }
  band(0, w, 0, 0.52, 0.08, roofs[1]);
  for (const x of [1.48, 3.96, 4.98, 6]) lancet(mass, f, x, 0.37, 1.47, 3.85);
  rose(mass, f, mid - 0.62, 8.05);
  lancet(mass, f, mid, 0.16, 11.33, 12.12);
  const entry = w - 1.54;
  lancet(mass, f, entry, 1.04, 0.02, 3.26, true);
  for (const side of [-1, 1]) {
    const rake = t => rect(t - 0.14, t + 0.14, 0.56, -0.04);
    mass.loft(rake(entry + side * 1.64), rake(entry), 3.56, 6.17, trim, { cap: true, soffit: true });
  }
  tower(mass, bricks, f);
  around(mass, nave, (wall, i) => {
    if (i === 5) return;
    const { length, point, band } = wall;
    const start = i === 6 ? 3.02 : 0;
    brickFace(bricks, point(start), point(length), eaves, masonry[0]);
    if (length < 3) return;
    band(start, length, 0, 0.79, 0.085, trim);
    band(start, length, 7.57, 7.81, 0.29, masonry[1]);
    band(start, length, 7.81, eaves, 0.39, slate);
    if (i === 6 || i === 4) {
      const n = i === 6 ? 4 : 6;
      const step = (length - start) / n;
      for (let j = 0; j < n; j++) {
        const x = start + j * step;
        lancet(mass, wall, x + step / 2, 0.82, 1.53, 5.61);
        band(x, x + 0.37, 0, 7.57, 0.2, masonry[0]);
        band(x - 0.07, x + 0.44, 4.13, 4.38, 0.31, trim);
      }
    } else if (i === 2) {
      for (const x of [1.83, 4.95]) windowBay(wall, x, 1.32, 5.47, 1.65, i);
    } else if (i === 8) {
      windowBay(wall, 1.93, 2.1, 1.32, 2.65, 0);
      windowBay(wall, 5, 2.1, 1.32, 2.65, 1);
    }
  });
}

// 211 West Freemason. The shopfront is a single deep glazed opening
// below the canopy. The upper apartment has its own set-back roof deck.
export function abbeyNeighbor(mass, bricks, { ring }) {
  const f = face(mass, ring[2], ring[3]);
  const { length: w, band, rect, panel } = f;
  const tone = brick[0], top = 9.12;
  brickBlock(mass, bricks, ring, top, tone);
  for (const t of [0, w - 0.42]) {
    band(t, t + 0.42, 0, top + 0.29, 0.19, tone, -0.38);
  }
  panel(0.45, w - 0.45, 0, 5.05, recess, 0.052);
  for (let j = 0; j < 5; j++) {
    const l = 0.49 + j * (w - 0.98) / 5;
    const r = l + (w - 0.98) / 5 - 0.071;
    panel(l, r, 0.15, 2.72, slate, 0.081, j === 3 ? shop : windows[3]);
    panel(l, r, 2.81, 4.93, windows[2], 0.081, FRONTAGE.sky);
  }
  band(5.14, 5.49, 0, 5.11, 0.18, tone);
  band(-0.18, w + 0.18, 4.99, 5.25, 2.51, slate);
  band(-0.24, w + 0.24, 5.25, 5.37, 2.62, recess);
  for (const [x, half] of [[1.71, 0.59], [w / 2, 1.05], [w - 1.71, 0.59]]) {
    windowBay(f, x, 2 * half, 5.79, 1.97, 2, 0, half > 1 ? 4 : 2);
    mass.loft(rect(x - half - 0.13, x + half + 0.13, 0.94, 0), rect(x - half - 0.13, x + half + 0.13, 0.09, 0),
      7.63, 8.09, slate, { cap: true, soffit: true });
  }
  band(0, w, top, top + 0.14, 0.22, slate, -0.41);
  const east = face(mass, ring[3], ring[0]);
  for (const y of [4.99, 8.78]) east.band(0, east.length, y, y + 0.21, 0.13, masonry[1]);
  const rear = face(mass, ring[0], ring[1]);
  for (let i = 0; i < 3; i++) {
    for (const y of [1.23, 5.76]) windowBay(rear, 1.42 + i * 2.36, 1.54, y, 2.06, i);
  }
  const side = face(mass, ring[1], ring[2]);
  for (let j = 0; j < 8; j++) {
    const x = (j + 0.5) * side.length / 8;
    windowBay(side, x, 1.67, 5.84, 1.98, j);
    windowBay(side, x, 1.67, 1.61, 2.48, j + 2);
  }
  band(0.91, 4.28, top, top + 2.32, -15.5, tone, -20.4);
  band(0.74, 4.45, top + 2.32, top + 2.54, -15.3, slate, -20.6);
  around(mass, rect(0.41, w - 0.41, -7, -15.41), ({ length, band }) => {
    band(0, length, top + 0.95, top + 1.06, 0.06, slate, -0.06);
    for (let j = 0; j < 5; j++) {
      const x = j * length / 5;
      band(x, x + 0.07, top, top + 0.95, 0.05, slate, -0.04);
    }
  });
}
