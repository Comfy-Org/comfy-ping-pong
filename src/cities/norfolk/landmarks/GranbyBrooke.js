import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
import { doors, fanlight, roundel } from './NorthTrim.js';
import { roofSheets } from './parts.js';

const { masonry, lintel, cornice, precast, slate, bronze, roofs, silver,
  wainwrightBrick, awnings, windows, paint } = FRONTAGE;

// The four west frontages between Brooke and City Hall, in walking order.
// Keep the mapped party walls. Cut the display bays back into the plan so
// the piers, thresholds and returns all lie behind the public walk.
export function granbyBrooke(site, { id, ring }, glass, decks) {
  switch (id) {
    case 408624568: shops(site, ring, glass, decks, 'corner'); break;
    case 408624569: shops(site, ring, glass, decks, 'ribbon'); break;
    case 408624571: shops(site, ring, glass, decks, 'brick'); break;
    case 408624572: royster(site, ring, glass, decks); break;
    default: return false;
  }
  return true;
}

function arcade(mass, ring, glass, spans, top, tone, frame) {
  const base = [];
  around(mass, ring, (f, i) => {
    base.push(ring[i]);
    const count = spans[i];
    if (!count) return;
    const pitch = (f.length - 1) / count;
    for (let j = 0; j < count; j++) {
      const l = 0.76 + j * pitch, r = l + pitch - 0.52;
      const entry = j === Math.floor(count / 2);
      const depth = entry ? -0.72 : -0.32;
      const a = f.point(l, depth), b = f.point(r, depth);
      base.push(f.point(l), a, b, f.point(r));
      const bay = face(mass, a, b);
      lights(glass, bay, 0, r - l, entry ? 0.03 : 0.42, 2.68, entry ? 4 : 3, frame, j);
      lights(glass, bay, 0, r - l, 2.68, top, 4, frame, j + 1);
      if (entry) doors(bay, (r - l) / 2, (r - l) / 4, frame, 2.61);
      else bay.band(0, r - l, 0, 0.43, 0.17, slate);
      bay.band(0, r - l, 2.61, 2.75, 0.14, frame);
    }
    f.band(0, f.length, top, top + 0.16, 0.21, cornice, -0.78);
  });
  mass.block(base, { top, tone, edges: false });
}

function parapet(mass, ring, decks, top) {
  roofSheets(decks, ring, top + 0.025, 0);
  around(mass, ring, f => {
    f.band(0, f.length, top, top + 0.47, 0, precast, -0.31);
    f.band(0, f.length, top + 0.47, top + 0.58, 0.07, cornice, -0.36);
  });
}

// Only the upper half is solid. Keep the door and sash below open.
function archHead(mass, f, x, y, radius, depth, tone, steps = 10) {
  const section = a => {
    const r = Math.max(0.004, radius * Math.cos(a));
    return f.rect(x - r, x + r, depth, 0);
  };
  for (let i = 0; i < steps; i++) {
    const a = i * Math.PI / (2 * steps), b = (i + 1) * Math.PI / (2 * steps);
    mass.loft(section(a), section(b), y + radius * Math.sin(a), y + radius * Math.sin(b), tone);
  }
}

// Fit the two outer edges of a projecting course to the same mitre,
// including the obtuse City Hall corner and the re-entrant light court.
function mitres(ring) {
  const angles = ring.map(([x, z], i) => {
    const [u, v] = ring[(i + 1) % ring.length];
    return Math.atan2(v - z, u - x);
  });
  return angles.map((a, i) => Math.tan((a - angles.at(i - 1)) / 2));
}

function brookeAwning(mass, ring) {
  // Bridge the shallow step in the Brooke wall with one fabric slope.
  const edges = [ring[2], ring[5], ring[6]];
  const joints = mitres(edges);
  for (let i = 0; i < 2; i++) {
    const f = face(mass, edges[i], edges[i + 1]);
    const section = (d, back) => [
      f.point(i ? -joints[1] * d : 0, d), f.point(f.length + (i ? 0 : joints[1] * d), d),
      f.point(f.length + (i ? 0 : joints[1] * back), back), f.point(i ? -joints[1] * back : 0, back),
    ];
    mass.block(section(1.76, 1.66), { base: 2.87, top: 3.06, tone: awnings[2], edges: false });
    mass.loft(section(1.76, -0.76), section(0.23, -0.76), 3.06, 4.16, awnings[2], { cap: true, soffit: true });
  }
}

function shops({ mass, brick, formwork }, ring, glass, decks, style) {
  const corner = style === 'corner', ribbon = style === 'ribbon';
  const top = corner ? 13.42 : ribbon ? 11.65 : 16.75;
  const tone = corner ? precast : ribbon ? paint[0] : masonry[0];
  const spans = corner ? { 2: 7, 5: 3 } : { 0: ribbon ? 5 : 2 };
  arcade(mass, ring, glass, spans, 3.82, corner ? paint[0] : tone, ribbon ? silver : bronze);
  mass.block(ring, { base: 3.82, top, tone, roof: roofs[1], soffit: true, edges: false });
  parapet(mass, ring, decks, top);
  if (corner) brookeAwning(mass, ring);
  around(mass, ring, (f, i) => {
    const w = f.length;
    if (w < 2) return;
    const rear = i === (corner ? 1 : ribbon ? 2 : 4);
    const base = rear ? 0 : spans[i] ? 4 : 11.7;
    if (top > base) brickFace(corner || ribbon ? formwork : brick, ring[i], f.point(w), top, tone, base);
    if (rear) {
      const n = Math.floor(w / 3.5);
      for (let j = 0; j < n; j++) {
        for (let y = 1; y < top - 2.5; y += 3.8) sash(glass, f, (j + 0.5) * w / n, 1.3, y, y + 2, j);
      }
    }
    if (corner && i === 4) {
      lights(glass, f, 0.22, w - 0.22, 0.4, 2.83, 2, bronze);
      for (const y of [5.05, 8.89]) {
        sash(glass, f, w / 2, 1.17, y, y + 2.42, 1);
        f.band(0.43, w - 0.43, y - 0.19, y, 0.29, lintel);
        f.band(0.48, w - 0.48, y + 2.49, y + 2.69, 0.22, lintel);
      }
      f.band(0, w + 0.3, 4.24, 4.51, 0.33, lintel);
      f.band(0, w + 0.71, top - 0.49, top - 0.17, 0.72, bronze);
      f.band(0, w + 0.78, top - 0.17, top, 0.79, precast);
    }
    if (!spans[i]) return;
    if (ribbon) {
      for (const y of [4.72, 8.14]) {
        lights(glass, f, 0.47, w - 0.47, y, y + 2.52, 20, slate);
        f.band(0.38, w - 0.38, y + 1.86, y + 1.96, 0.13, silver);
        f.band(0.22, w - 0.22, y - 0.19, y, 0.37, silver);
        f.band(0.22, w - 0.22, y + 2.52, y + 2.74, 0.48, paint[0]);
      }
      for (let j = 0; j <= 10; j++) {
        const x = 0.47 + j * (w - 0.94) / 10;
        f.band(x - 0.08, x + 0.08, 4.38, 11.1, 0.22, silver);
      }
      f.band(0, w, 3.32, 3.63, 1.65, slate, -0.74);
      f.band(0, w, 3.63, 3.75, 1.69, silver);
      return;
    }
    if (corner) {
      for (let k = 0; k < 15; k++) {
        const width = k % 2 ? 0.52 : 0.82;
        for (const x of [0, w - width]) f.band(x, x + width, 4.35 + k * 0.53, 4.84 + k * 0.53, 0.16, lintel);
      }
    }
    const n = corner ? (i === 5 ? 5 : 11) : 5;
    const pitch = (w - (corner ? 1.8 : 0.6)) / n;
    for (let j = 0; j < n; j++) {
      const x = w / 2 + (j - (n - 1) / 2) * pitch;
      for (let row = 0; row < (corner ? 2 : 3); row++) {
        const sill = 5.05 + row * 3.84;
        const arch = corner && !row;
        const head = sill + (arch ? 2.05 : 2.42);
        for (const offset of corner ? [-0.61, 0.61] : [0]) {
          const t = x + offset;
          if (arch) {
            archHead(mass, f, t, head, 0.6, 0.135, lintel);
            archHead(mass, f, t, head, 0.47, 0.154, windows[1]);
            fanlight(mass, f, t, head, 0.46, bronze);
          } else f.band(t - 0.69, t + 0.69, head + 0.07, head + 0.27, 0.22, lintel);
          sash(glass, f, t, corner ? 0.94 : 1.02, sill, head, j + row);
        }
        const half = corner ? 1.26 : 0.69;
        f.band(x - half, x + half, sill - 0.19, sill, 0.29, lintel);
      }
      f.band(x - 0.16, x + 0.16, top - 1.05, top - 0.45, 0.53, corner ? bronze : lintel);
    }
    f.band(0, w, 4.24, 4.51, 0.33, lintel);
    f.band(0, w, top - 1.21, top - 1.04, 0.31, cornice);
    f.band(0, w, top - 0.49, top - 0.17, 0.72, corner ? bronze : lintel);
    f.band(0, w, top - 0.17, top, 0.79, precast);
  });
}

// Royster. Preserve the splayed City Hall wall and pull a light court
// into the upper shaft above the neighbouring shop roofs. The two tall
// attic levels sit together behind the projecting terra-cotta order.
function royster({ mass, brick, formwork }, ring, glass, decks) {
  const belt = 9.35, court = 17.05, attic = 38.55, top = 47.8;
  const fronts = { 2: 3, 3: 9, 4: 5 };
  arcade(mass, ring, glass, fronts, 4.18, slate, bronze);
  mass.block(ring, { base: 4.18, top: belt, tone: lintel, soffit: true, edges: false });
  mass.block(ring, { base: belt, top: court, tone: wainwrightBrick, roof: roofs[1], edges: false });
  const [a, b, ...rest] = ring;
  const cut = [a, b, [b[0], 653.7], [a[0], 653.7]];
  const shaft = [cut[2], b, ...rest, a, cut[3]];
  roofSheets(decks, cut, court + 0.026, 0);
  mass.block(shaft, { base: court, top: attic, tone: wainwrightBrick, edges: false });
  mass.block(shaft, { base: attic, top, tone: paint[0], edges: false, roof: roofs[1] });
  parapet(mass, shaft, decks, top);
  const street = face(mass, ring[2], ring[3]);
  street.band(4.25, 12.8, top, top + 3.42, -6, precast, -11.65);
  street.band(4, 13.05, top + 3.42, top + 3.74, -5.74, cornice, -11.91);
  street.band(6, 11, top + 3.74, top + 4.42, -7.8, slate, -10.14);

  const joints = mitres(shaft);
  around(mass, shaft, (f, i) => {
    const w = f.length, n = fronts[i] || Math.floor(w / 3.2);
    const pitch = (w - 1.2) / n;
    const reveal = i === 0 || i >= 6;
    brickFace(brick, shaft[i], f.point(w), attic, wainwrightBrick, fronts[i] ? belt : court);
    if (fronts[i]) {
      brickFace(formwork, shaft[i], f.point(w), belt, lintel, 4.18);
      f.band(0, w, 4.2, 4.57, 0.36, precast);
      f.band(0, w, 8.67, 9.02, 0.42, cornice);
      f.band(0, w, 9.02, belt, 0.58, lintel);
    }
    for (let j = 0; j < n; j++) {
      const x = 0.6 + (j + 0.5) * pitch;
      const pair = pitch > 3.68;
      const half = pair ? 1.32 : 0.81;
      if (i === 2 && j === 1) {
        f.panel(x - pitch / 2, x + pitch / 2, 4.18, 8.67, slate, 0.06);
      } else if (fronts[i]) {
        lights(glass, f, x - half, x + half, 4.92, 7.94, pair ? 4 : 2, bronze, j);
        f.band(x - half - 0.1, x + half + 0.1, 4.77, 4.92, 0.26, precast);
      }
      for (let row = fronts[i] ? 0 : 2; row < 10; row++) {
        const high = row >= 8;
        const sill = high ? attic + 0.85 + (row - 8) * 3.49 : 10.14 + row * 3.65;
        const head = sill + (high ? 2.85 : 2.18);
        if (high) f.panel(x - half, x + half, sill - 0.45, head + 0.12, bronze, 0.034);
        for (const dx of pair ? [-0.66, 0.66] : [0]) {
          sash(glass, f, x + dx, pair ? 1.08 : 1.28, sill, head, j + row, high ? 0.028 : 0);
        }
        f.band(x - half, x + half, sill - 0.13, sill, 0.19, high ? bronze : precast);
      }
    }
    if (!reveal) {
      for (let j = 0; j <= n; j++) {
        const x = 0.6 + j * pitch;
        if (fronts[i]) {
          f.band(x - 0.38, x + 0.38, 4.55, 8.4, 0.21, lintel);
          f.band(x - 0.52, x + 0.52, 8.29, 8.67, 0.39, precast);
        }
        f.band(x - 0.41, x + 0.41, attic + 0.1, 45.94, 0.43, lintel);
        f.band(x - 0.57, x + 0.57, 45.79, 46.27, 0.71, precast);
        f.band(x - 0.35, x + 0.35, 46.27, 46.91, 0.94, paint[0]);
      }
    }
    const course = (base, high, d, tone) => {
      const outline = [f.point(-d * joints[i], d), f.point(w + d * joints[(i + 1) % shaft.length], d),
        f.point(w), f.point(0)];
      mass.block(outline, { base, top: high, tone, soffit: true, edges: false });
    };
    course(attic - 0.36, attic, 0.42, precast);
    course(attic, attic + 0.19, 0.55, lintel);
    course(46.83, 47.09, 0.84, cornice);
    course(47.09, 47.52, 1.16, paint[0]);
    course(47.52, top, 1.31, lintel);
  });
  // The central Granby portal rises through the dark base to the belt.
  const x = street.length / 2;
  for (const side of [-1, 1]) {
    const t = x + side * 2.18;
    street.band(t - 0.31, t + 0.31, 0, 4.24, 0.08, lintel, -0.72);
    street.band(t - 0.46, t + 0.46, 3.84, 4.24, 0.4, precast);
  }
  archHead(mass, street, x, 4.22, 2.45, 0.48, lintel, 24);
  archHead(mass, street, x, 4.22, 2.08, 0.53, precast, 24);
  street.band(x - 2.48, x + 2.48, 3.16, 4.22, 0.54, lintel, -0.72);
  roundel(mass, street, x, 4.57, 0.94, 0.58, lintel);
  roundel(mass, street, x, 4.57, 0.69, 0.62, bronze);
  roundel(mass, street, x, 4.57, 0.54, 0.66, silver);
}
