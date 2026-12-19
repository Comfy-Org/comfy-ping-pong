import { FRONTAGE as tones } from '../materials.js';
import { epworth } from './Epworth.js';
import { edge } from './Frontage.js';

const { recess, windows, slate, sky, silver, precast, officeGlass, lintel, cornice, roofs, masonry } = tones;

function walls(mass, ring, draw) {
  ring.forEach((a, i) => {
    const frame = edge(mass, a, ring[(i + 1) % ring.length]);
    const panel = (l, r, y, top, tone, depth, high) =>
      mass.panel(frame.point(l), frame.point(r), y, top, tone, depth, high);
    draw({ ...frame, panel }, i);
  });
}


// Vertical strips keep the sky reflection continuous across floors.
// Spandrels cross behind the projecting mullions, including at the crown.
function curtain({ panel, band }, left, right, base, top, rows, pitch) {
  const n = Math.max(1, Math.round((right - left) / pitch));
  const step = (right - left) / n;
  for (let i = 0; i < n; i++) {
    const x = left + step * i;
    const tone = officeGlass[(i + Math.floor(i / 3)) % 4];
    const horizon = base + (top - base) * 0.36;
    panel(x, x + step, base, horizon, windows[2], 0.094, tone);
    panel(x, x + step, horizon, top, tone, 0.094, i % 3 ? sky : silver);
    if (rows > 2 && i % 3 === 0) {
      // A few blinds are visible through the long Charlotte curtain wall.
      const dy = (top - base) / rows;
      const head = top - (1 + (i * 7) % (rows - 1)) * dy;
      panel(x, x + step, head - dy * 0.39, head, windows[3], 0.118, tones.shop);
    }
    band(x, x + 0.074, base, top, 0.19, windows[2]);
    if (base > 0) panel(x, x + 0.047, base, top, silver, 0.197);
  }
  for (let k = 0; k < rows; k++) {
    const y = base + (top - base) * k / rows;
    panel(left, right, y, y + 0.23, slate, 0.13, windows[0]);
    if (base > 0) panel(left, right, y + 0.23, y + 0.31, silver, 0.14);
  }
}

// The framed offices use a three-light module. Golden blinds are kept
// sparse so the glazing reads as one blue plane from across the fountain.
function offices(frame, left, right, base, top, floors, bays) {
  const { panel, band } = frame;
  const w = (right - left) / bays, h = (top - base) / floors;
  for (let j = 0; j < bays; j++) {
    const x = left + w * j;
    band(x, x + 0.48, base, top, 0.39, precast);
    panel(x, x + 0.09, base, top, lintel, 0.4);
    for (let k = 0; k < floors; k++) {
      const y = base + h * k, a = x + 0.51, b = x + w - 0.08;
      const head = y + h - 0.44;
      const tint = officeGlass[(k + j * 3) % 4];
      panel(a, b, y + 0.38, head, k < 3 ? recess : windows[2], 0.075, tint);
      panel(a, b, head - 0.63, head, tint, 0.103, (j * 7 + k * 11) % 17 ? sky : tones.shop);
      panel(a, b, y + 0.31, y + 0.39, silver, 0.12);
      for (const u of [1 / 3, 2 / 3]) {
        const p = a + u * (b - a);
        panel(p - 0.034, p + 0.034, y + 0.38, head, slate, 0.134);
      }
    }
  }
  for (let k = 0; k <= floors; k++) {
    const y = base + k * h;
    band(left, right, y - 0.19, y + 0.19, 0.27, precast);
  }
}

// A deep two-storey surround interrupts the regular grid over the
// Charlotte entrance. The blades start above the public walk.
function charlotteLobby({ length: w, band, panel }, n, bay, lobby) {
  const centre = Math.floor(n / 2), mid = centre * bay + 0.26;
  for (let j = 0; j < n; j++) {
    const x = j * bay;
    const jamb = Math.abs(j - centre) === 2;
    const outer = j < centre - 2 || j >= centre + 2;
    if (outer) {
      band(x + 0.52, x + bay, 0, 0.48, 0.21, slate);
      for (let k = 0; k < 3; k++) {
        const l = x + 0.55 + k * (bay - 0.58) / 3;
        panel(l, l + (bay - 0.58) / 3 - 0.071, 0.51, 3.52, recess, 0.17, officeGlass[(k + j) % 4]);
      }
      band(x + 0.52, x + bay, 3.52, 3.73, 0.55, silver);
    }
    if (Math.abs(j - centre) < 2) continue;
    const depth = jamb ? 1.12 : 0.61;
    band(x, x + 0.52, 3.02, lobby, depth, precast);
    band(x + 0.1, x + 0.42, 3.35, lobby, depth + 0.09, lintel);
    band(x, x + 0.52, 0, 0.76, 0.235, slate);
  }
  const l = mid - bay * 2, r = mid + bay * 2;
  band(l, r, lobby - 0.82, lobby + 0.11, 1.21, precast);
  band(l - 0.44, r + 0.44, lobby + 0.11, lobby + 0.27, 1.32, lintel);
  for (let j = -5; j <= 5; j++) {
    const x = mid + j * bay / 3;
    band(x - 0.058, x + 0.058, 4.23, lobby - 0.82, 0.61, silver);
  }
  // Paired doors sit beneath a broad, thin-edged canopy. Bronze ribs
  // return across its underside so it reads from the sidewalk below.
  for (const s of [-1, 1]) {
    const u = mid + s * bay / 2;
    panel(u - 1.39, u + 1.39, 0, 3.76, slate, 0.198);
    for (const side of [-1, 1]) {
      const a = u + side * 0.68;
      panel(a - 0.61, a + 0.61, 0.11, 2.82, windows[2], 0.218, tones.shop);
      panel(a - 0.61, a + 0.61, 2.93, 3.68, officeGlass[1], 0.218, sky);
      const handle = u + side * 0.17;
      panel(handle - 0.036, handle + 0.036, 0.73, 1.71, silver, 0.24);
    }
  }
  band(l + 0.35, r - 0.35, 3.79, 4.12, 3.29, slate);
  band(l + 0.25, r - 0.25, 4.12, 4.24, 3.41, silver);
  for (let j = -8; j <= 8; j++) {
    const x = mid + j * bay * 0.22;
    band(x - 0.06, x + 0.06, 3.69, 3.79, 3.17, tones.bronze, 0.24);
  }
  band(0, w, lobby - 0.16, lobby, 0.7, cornice);
}

// 440 Monticello. Interpolate across the original skewed footprint so
// the lower lobby follows both street walls. Above it, a narrow glazed
// link separates the taller Monticello end from the long Charlotte wing.
function monticello(mass, { ring, top }) {
  const [ne, se, sw, nw] = ring;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const at = (u, v) => mix(mix(nw, ne, u), mix(sw, se, u), v);
  const plan = (l, t, r, b) => [at(l, t), at(r, t), at(r, b), at(l, b)];
  const lobby = 8.5, podium = 34;
  mass.block(ring, { top: podium, tone: cornice, roof: roofs[2] });
  walls(mass, ring, (face, i) => {
    const { length: w, panel, band } = face;
    const n = Math.round(w / 4.65), bay = w / n;
    curtain(face, 0, w, 0.12, lobby, 2, bay / 3);
    for (let j = 0; j < n; j++) {
      band(j * bay, j * bay + 0.52, 0, lobby, 0.21, precast);
      panel(j * bay + 0.53, (j + 1) * bay, 3.79, 4.11, recess, 0.136, tones.shop);
    }
    band(0, w, lobby - 0.57, lobby - 0.22, 0.54, slate);
    if (i === 3) charlotteLobby(face, n, bay, lobby);
    if (i === 0) {
      const mid = Math.floor(n / 2) * bay + 0.26;
      band(mid - bay, mid + bay, 3.55, 3.87, 2.82, slate);
      band(mid - bay - 0.13, mid + bay + 0.13, 3.87, 4, 2.95, silver);
      for (const side of [-1, 1]) {
        const u = mid + side * bay / 2;
        panel(u - 1.23, u + 1.23, 0, 3.5, recess, 0.2, sky);
        panel(u - 0.05, u + 0.05, 0, 2.66, silver, 0.23);
        panel(u - 1.23, u + 1.23, 2.66, 2.74, silver, 0.23);
      }
    }
    offices(face, 0, w, lobby, podium - 0.6, 7, n);
    band(-0.42, w + 0.42, podium - 0.48, podium + 0.12, 0.51, lintel);
  });

  function wing(l, t, r, b, height, floors, west) {
    const outline = plan(l, t, r, b), head = height - 7.1;
    mass.block(outline, { base: podium, top: head, tone: cornice, edges: false });
    walls(mass, outline, (face, i) => {
      const { length: w, band } = face;
      if (west && (i === 1 || i === 3)) {
        const slot = (i === 3 ? 0.52 : 0.32) * w;
        offices(face, 0, slot, podium, head, floors, Math.round(slot / 4.45));
        curtain(face, slot, slot + 5.4, podium, head, floors, 1.35);
        offices(face, slot + 5.4, w, podium, head, floors, Math.round((w - slot - 5.4) / 4.45));
      } else if (!west && i % 2 === 0) {
        const split = w * 0.61;
        curtain(face, 0, split, podium, head, floors, 1.55);
        offices(face, split, w, podium, head, floors, 5);
      } else {
        offices(face, 0, w, podium, head, floors, Math.round(w / 4.45));
      }
      band(w - 0.32, w, podium, head, 0.4, precast);
      band(-0.45, w + 0.45, head - 0.32, head + 0.22, 0.52, lintel);
    });

    const crown = plan(l + 0.006, t + 0.013, r - 0.006, b - 0.013);
    mass.block(crown, { base: head, top: height - 0.48, tone: slate, edges: false });
    walls(mass, crown, (face) => {
      const { length: w, band } = face;
      curtain(face, 0, w, head + 0.2, height - 0.5, 1, 1.56);
      for (let i = 0; i < 3; i++) {
        const y = height - 1.87 + i * 0.37;
        band(0, w, y, y + 0.09, 0.48, silver);
      }
      band(-1.34, w + 1.34, height - 0.66, height - 0.24, 1.36, slate);
      band(-1.55, w + 1.55, height - 0.24, height, 1.58, silver, -0.32);
    });
  }
  wing(0.012, 0.025, 0.25, 0.963, top, 12, true);
  wing(0.316, 0.089, 0.957, 0.9, top - 7.6, 10, false);
  const link = plan(0.249, 0.16, 0.317, 0.84);
  mass.block(link, { base: podium, top: top - 10.4, tone: slate });
  walls(mass, link, (face, i) => {
    if (i % 2 === 0) curtain(face, 0, face.length, podium, top - 10.4, 11, 1.35);
  });
}

// The nine deep equipment floors at 500 Boush have much taller bays
// than the offices across York. The shorter returns frame the stair core.
function exchange(mass, { ring, top }) {
  const parapet = top - 6.5;
  mass.block(ring, { top: parapet, tone: cornice, roof: roofs[1] });
  walls(mass, ring, ({ length: w, panel, band }, i) => {
    if (w < 2) return;
    const count = Math.ceil(w / 5.7), bay = w / count;
    const floor = (parapet - 1) / 9;
    band(0, w, 0, 0.73, 0.19, slate);
    for (let j = 0; j < count; j++) {
      const left = j * bay, a = left + 0.55, b = left + bay - 0.55;
      const service = i === 0 || i === 4 || j === 0 || j === count - 1;
      band(left, left + 0.52, floor, parapet - 0.6, 0.68, precast);
      panel(a, b, 0.74, floor, service ? slate : windows[2], 0.09, service ? recess : sky);
      if (!service) panel((a + b) / 2 - 0.06, (a + b) / 2 + 0.06, 0.74, floor, slate, 0.14);
      for (let k = 1; k <= 8; k++) {
        const y = k * floor;
        if (service) {
          panel(a, b, y, y + floor - 0.09, precast, 0.08, cornice);
          panel(a + 0.33, a + 0.95, y + 0.69, y + floor - 0.56, recess, 0.13);
        } else {
          panel(a, b, y + 1.28, y + floor - 0.41, recess, 0.08, windows[(j + k) % 4]);
          panel(a, b, y + 0.22, y + 1.27, slate, 0.11);
          for (let m = 1; m <= 2; m++) {
            const x = a + m * (b - a) / 3;
            panel(x, x + 0.082, y + 1.28, y + floor - 0.41, silver, 0.15);
          }
        }
      }
    }
    for (const h of [floor, 5 * floor, parapet - 1]) band(0, w, h - 0.07, h + 0.21, 0.71, lintel);
    band(-0.5, w + 0.5, parapet - 0.72, parapet, 0.77, precast);
  });
  // Long inset screens parallel to West York, with an offset higher core.
  const { point } = edge(mass, ring[3], ring[4]);
  for (const [l, r, a, b, h] of [[6, 39, 7, 32, top - 2.1], [39, 57, 12, 42, top]]) {
    const screen = [point(l, -a), point(r, -a), point(r, -b), point(l, -b)];
    mass.block(screen, { base: parapet, top: h, tone: slate, roof: roofs[0] });
    walls(mass, screen, ({ length, band, panel }) => {
      for (let y = parapet + 0.55; y < h - 0.36; y += 0.44) panel(0, length, y, y + 0.15, cornice, 0.09);
      for (let x = 0; x < length; x += 3) band(x, x + 0.18, parapet, h, 0.23, precast);
      band(-0.3, length + 0.3, h - 0.32, h, 0.38, lintel);
    });
  }
}

// VIA's conversion of the Rotunda added a mezzanine within the masonry
// base and a glazed penthouse above six radial floors. Sample the actual
// round wall at column spacing rather than placing a window per OSM edge.
function rotunda(mass, { ring, box, top }) {
  const x = (box.minX + box.maxX) / 2, z = (box.minZ + box.maxZ) / 2;
  const r = (box.maxX - box.minX + box.maxZ - box.minZ) / 4;
  const circle = (dr) => Array.from({ length: 48 }, (_, i) => {
    const a = i * Math.PI / 24;
    return [x + (r + dr) * Math.cos(a), z + (r + dr) * Math.sin(a)];
  });
  const rim = top - 4.62, body = circle(-0.08);
  const disc = (dr, base, h, tone) =>
    mass.block(circle(dr), { base, top: h, tone, roof: roofs[1], soffit: true, edges: false });
  mass.block(ring, { top: 5.98, tone: masonry[0] });
  mass.block(body, { base: 5.98, top: rim, tone: slate, edges: false });
  const floor = (rim - 5.98) / 6;
  walls(mass, body, ({ length: w, band, panel }, i) => {
    panel(0.16, w - 0.16, 0.39, 5.52, recess, 0.21, sky);
    panel(0.16, w - 0.16, 2.87, 3.11, slate, 0.23);
    if (i % 2 === 0) band(-0.15, 0.15, 5.98, rim, 0.44, lintel);
    for (let j = 0; j < 6; j++) {
      const y = 5.98 + j * floor;
      panel(0, w, y, y + 0.89, cornice, 0.15, precast);
      panel(0.07, w - 0.07, y + 0.89, y + floor - 0.12, windows[2], 0.094, i % 4 ? sky : silver);
    }
  });
  for (let i = 0; i <= 6; i++) {
    const y = 5.98 + floor * i;
    disc(i % 6 ? 0.13 : 0.61, y - 0.16, y + 0.12, lintel);
  }
  const attic = circle(-1.25);
  mass.block(attic, { base: rim, top: top - 0.43, tone: slate, edges: false });
  walls(mass, attic, (face) => curtain(face, 0, face.length, rim + 0.12, top - 0.43, 1, 1.2));
  disc(-0.49, top - 0.44, top, lintel);
  disc(-0.75, top - 0.64, top - 0.44, slate);
}

export function addSkyline(mass, b) {
  if (b.id === 833942976 && b.ring.length === 4) monticello(mass, b);
  else if (b.id === 408722029 && b.ring.length === 6) exchange(mass, b);
  else if (b.id === 407402081) rotunda(mass, b);
  else if (b.id === 408624618 && b.ring.length === 9) epworth(mass, b);
  else return false;
  return true;
}
