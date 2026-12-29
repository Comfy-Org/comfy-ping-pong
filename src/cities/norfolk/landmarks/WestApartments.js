import { FRONTAGE as t } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { brickFace, face, lights } from './StreetFront.js';

// The Duke/Grace wings have pale masonry blades in front of continuous
// narrow strips of dark glazing. Inside the notch the spandrels wrap
// onto the balconies instead. Keep the supports out of the entry.
export function dukeBay(f, a, b, dy, half, central) {
  const { band, panel } = f;
  const top = dy * 5, x = (a + b) / 2;
  for (const s of [-1, 1]) {
    const l = s < 0 ? a : x + half, r = s < 0 ? x - half : b;
    // Butt the blades together along the centreline of each pier.
    band(l, r, 0.17, top - 0.11, 0.24, t.lintel);
    const edge = s < 0 ? r : l;
    band(edge - 0.04, edge + 0.04, 0.22, top - 0.18, 0.31, t.precast);
    for (let k = 1; k < 5; k++) {
      const y = k * dy;
      panel(l, r, y, y + 0.026, t.cornice, 0.246);
    }
  }
  if (central) band(a, b, top - 0.18, top + 0.19, 0.57, t.lintel);
  for (let k = 1; k < 5; k++) {
    const y = k * dy;
    panel(x - half, x + half, y - 0.55, y + 0.48, t.bronze, 0.079, t.stone);
    band(x - half, x + half, y - 0.14, y + 0.14, 0.137, t.cornice);
  }
}

// Duke Grace street wings, Virginia Housing Tidewater Gardens B2, p. 119.
// Broad white brick piers frame a paired centre light. The single slots
// flanking it sit closer together, with their spandrels deep in the wall.
const reveal = -0.28;
function dukeSlots(w) {
  const offsets = w > 13 ? [-5.05, -2.92, 0, 2.92, 5.05] : [-2.92, 0, 2.92];
  return offsets.map(offset => {
    const x = w / 2 + offset, half = offset ? 0.31 : 0.92;
    return { x, l: x - half, r: x + half, paired: offset === 0 };
  });
}

// Cut only the visible shell. The roof deck and sidewalk still follow
// the surveyed outline, including the tight turn at the short wing.
export function dukeOutline(ring) {
  return ring.flatMap((a, i) => {
    if (i !== 2 && i !== 6) return [a];
    const { length, point } = edgeFrame(a, ring[i + 1]);
    return [a, ...dukeSlots(length).flatMap(({ l, r }) =>
      [point(l), point(l, reveal), point(r, reveal), point(r)])];
  });
}

export function dukeWing(mass, bricks, glass, f, top) {
  const { point, band, panel, length: w } = f;
  const dy = top / 5, inset = face(mass, point(0, reveal), point(w, reveal));
  const pier = (a, b) => {
    band(a, b, 0, top + 0.13, 0.264, t.exchangeStone);
    brickFace(bricks, point(a, 0.264), point(b, 0.264), top + 0.13, t.exchangeStone, 0.09, { offset: a });
    band(a, b, 0, 0.09, 0.288, t.cornice);
  };
  // The path turns tightly around the short wing. Return the first
  // blade behind the walk at grade and carry it across above the turn.
  let start = w < 13 ? 0.48 : 0;
  if (start) {
    band(0, start, 2.74, top + 0.13, 0.264, t.exchangeStone);
    brickFace(bricks, point(0, 0.264), point(start, 0.264), top + 0.13, t.exchangeStone, 2.74, { rise: 2.65 });
  }
  for (const { x, l, r, paired } of dukeSlots(w)) {
    pier(start, l);
    start = r;
    // Turn the running bond into the opening, stopping at the bronze
    // jambs. Keep the courses level with the face above the plinth.
    const jamb = reveal + 0.13, outer = 0.264 + 0.017;
    brickFace(bricks, point(l, outer), point(l, jamb), top + 0.13, t.cornice, 0.09, { offset: l });
    brickFace(bricks, point(r, jamb), point(r, outer), top + 0.13, t.cornice, 0.09, { offset: r + jamb - outer });
    for (const edge of [l, r]) inset.band(edge - 0.033, edge + 0.033, 0.08, top, 0.158, t.bronze);
    band(l, r, 0, 0.09, 0.264, t.cornice, reveal);
    const bed = d => f.rect(l, r, d, reveal);
    const depth = paired ? 0.335 : 0.052;
    const sillAt = k => k * dy + (k ? 0.39 : 0.135);
    for (let k = 0; k < 5; k++) {
      const sill = sillAt(k), head = (k + 1) * dy - 0.5;
      lights(glass, inset, l, r, sill, head, paired ? 2 : 1, t.bronze, k);
      inset.band(l, r, sill + 0.74, sill + 0.81, 0.111, t.bronze, 0.06);
      // The paired bay has projecting stone panels. Keep the narrow
      // panels back in the slots, with a sloping sill above each.
      const high = k === 4 ? top + 0.13 : sillAt(k + 1) - 0.045;
      const lip = k ? depth + 0.024 : 0.276;
      mass.loft(bed(lip), bed(reveal + 0.134), sill - 0.045, sill, t.bronze, { cap: true });
      band(l, r, head, high, depth, t.cornice, reveal);
      band(l, r, head, head + 0.075, depth + 0.018, t.bronze, depth);
      if (paired) {
        inset.band(x - 0.047, x + 0.047, sill, head, 0.149, t.bronze);
        panel(x - 0.015, x + 0.015, head + 0.075, high, t.stone, depth + 0.01);
      }
    }
  }
  pier(start, w);
  // Small paired fixtures and a louvred plinth vent at the court turn.
  if (w > 13) {
    for (const u of [0.52, 1.13]) {
      band(u - 0.091, u + 0.091, 2.92, 3.087, 0.411, t.precast, 0.26);
      band(u - 0.068, u + 0.068, 2.891, 2.92, 0.394, t.lintel, 0.312);
    }
    panel(0.54, 1.11, 0.38, 0.72, t.recess, 0.289);
    for (let i = 0; i < 4; i++) {
      const y = 0.421 + i * 0.08;
      panel(0.54, 1.11, y, y + 0.031, t.slate, 0.298);
    }
  }
  // Fold the cap over the ends of the brickwork. Hold the roof rail
  // back behind the higher parapet on the court side.
  band(0, w, top + 0.13, top + 0.202, 0.362, t.silver, -0.26);
  const end = w - 0.52, n = Math.ceil((end - 0.52) / 1.65);
  for (let j = 0; j <= n; j++) {
    const u = 0.52 + j * (end - 0.52) / n;
    band(u - 0.022, u + 0.022, top, top + 0.96, -1.32, t.slate, -1.37);
  }
  for (const y of [top + 0.52, top + 0.94]) band(0.52, end, y, y + 0.047, -1.31, t.slate, -1.38);
}

// The York end pavilions sit on a two-storey brick base. Recessed
// panels join the window pairs vertically. At each change of finish
// the projecting sill course steps around the corner.
export function belmontBay(f, a, b, dy, floors, split, tower, rail, door) {
  const { panel, band } = f;
  const pitch = b - a, x = a + pitch / 2, base = split * dy;
  const half = Math.min(0.985, pitch * 0.31);
  if (pitch < 2.7) return;
  if (tower) {
    for (const d of [a + 0.19, b - 0.19]) {
      band(d - 0.089, d + 0.089, base, dy * floors - 0.47, 0.19, t.precast);
    }
  }
  for (let k = door ? 1 : 0; k < floors; k++) {
    const y = k * dy;
    if (rail && k >= split) {
      // Paired full-height casements behind the Juliet rails. The
      // projecting hood and stop ends cast a shadow over the transom.
      const half = Math.min(1.14, pitch * 0.35), head = y + dy - 0.55;
      band(x - half - 0.15, x + half + 0.15, head, head + 0.138, 0.233, t.precast);
      panel(x - half, x + half, head - 0.51, head - 0.439, t.bronze, 0.107);
      for (const u of [x - half, x, x + half]) {
        band(u - 0.042, u + 0.042, y + 0.15, head, 0.124, t.bronze, 0.052);
      }
      for (const s of [-1, 1]) {
        const u = x + s * 0.105;
        panel(u - 0.022, u + 0.022, y + 1.26, y + 1.54, t.shop, 0.132);
      }
      continue;
    }
    const head = y + dy - 0.55;
    band(x - half - 0.13, x + half + 0.13, y + 0.747, y + 0.87, 0.2, t.precast);
    for (const dx of [-0.49, 0.49]) {
      const d = x + dx * half;
      panel(d - 0.018, d + 0.018, y + 0.94, head - 0.07, t.lintel, 0.139);
    }
    if (k < split) {
      band(x - half - 0.14, x + half + 0.14, head + 0.064, head + 0.28, 0.126, t.masonry[2]);
      for (let j = -5; j <= 5; j++) {
        const d = x + j * (half + 0.09) / 5.5;
        panel(d - 0.012, d + 0.012, head + 0.07, head + 0.28, t.cornice, 0.131);
      }
      band(x - 0.117, x + 0.117, head, head + 0.34, 0.173, t.lintel);
    } else {
      band(x - half - 0.13, x + half + 0.13, head + 0.046, head + 0.16, 0.15, t.lintel);
      if (k === split) continue;
      const tone = tower ? t.stone : t.precast;
      panel(x - half, x + half, y - 0.37, y + 0.71, tone, 0.049);
      panel(x - half + 0.13, x + half - 0.13, y - 0.23, y + 0.57, tower ? t.masonry[3] : t.lintel, 0.06);
    }
  }
  if (door) {
    for (const s of [-1, 1]) {
      const d = x + s * (pitch / 2 - 0.22);
      band(d - 0.153, d + 0.153, 0.07, base, 0.2, t.precast);
      band(d - 0.19, d + 0.19, 0.04, 0.51, 0.24, t.cornice);
    }
    band(a, b, base - 0.39, base - 0.17, 0.36, t.precast);
  }
}

export function deckGuard({ band }, l, r, y) {
  // Return the cables into the jambs and seat the uprights on the cap.
  for (const z of [1.24, 1.44, 1.64]) {
    band(l, r, y + z, y + z + 0.033, 0.076, t.silver, 0.044);
  }
  for (const a of [l + 0.047, l + (r - l) / 3, r - (r - l) / 3, r - 0.047]) {
    band(a - 0.035, a + 0.035, y + 1.05, y + 1.7, 0.108, t.slate, 0.015);
    band(a - 0.079, a + 0.079, y + 1.055, y + 1.086, 0.144, t.bronze);
  }
}
