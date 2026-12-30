import { FRONTAGE as t } from '../materials.js';
import { fanlight } from './NorthTrim.js';
import { brickFace, face } from './StreetFront.js';

// Smooth buff bays between broad limestone piers. The uppermost
// arches interrupt the bottom moulding of the pale parapet.
export function hotelTrim(mass, f, base, top, floors, n, half) {
  const { length: w, panel, band } = f;
  const dy = (top - base) / floors, pitch = w / n;
  panel(0, w, top - 1.48, top - 0.46, t.lintel, 0.088);
  band(0, w, top - 1.57, top - 1.48, 0.114, t.cornice);
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * pitch;
    for (let k = 0; k < floors; k++) {
      const y = base + dy * k, last = k === floors - 1;
      const head = y + dy - (last ? 1.48 : 0.98);
      for (const side of [-1, 1]) {
        const u = x + side * (half + 0.052);
        panel(u - 0.049, u + 0.049, y + 0.9, head, t.precast, 0.082);
      }
      band(x - half - 0.09, x + half + 0.09, y + 0.8, y + 0.91, 0.155, t.lintel);
      if (last) {
        fanlight(mass, f, x, head, half, t.bronze);
        band(x - 0.132, x + 0.132, head + half - 0.094, top - 0.21, 0.205, t.lintel);
      } else {
        panel(x - half - 0.07, x + half + 0.07, head, head + 0.089, t.precast, 0.081);
      }
    }
  }
  // Return the end piers on both faces of a corner. Leave the
  // narrowest clipped bays free of projections beside the sashes.
  for (let j = 0; j <= n; j++) {
    if (j && j < n && j % 3) continue;
    const r = Math.min(0.55, pitch / 2 - half - 0.19);
    if (r < 0.16) continue;
    const a = Math.max(0, j * pitch - r), b = Math.min(w, j * pitch + r);
    band(a, b, base, top - 1.55, 0.211, t.paint[0]);
    band(a, b, base + 0.12, base + 0.59, 0.268, t.precast);
    band(a, b, top - 1.83, top - 1.56, 0.295, t.precast);
    band(a, b, top - 1.56, top - 1.43, 0.368, t.lintel);
  }
  band(0, w, base - 0.09, base + 0.048, 0.41, t.cornice);
}

// A stone frame around the short City Hall projection. The upper
// triplets have fixed sun blades and a dark sill course. Align the
// divisions in the lower lights to the existing glass, including
// the wider pair of doors in the single street-facing bay.
export function civicBay({ band, panel }, x, pitch, head, door) {
  const half = pitch * 0.41, a = x - half, b = x + half;
  const span = (2 * half - 0.26) / 3;
  band(a - 0.053, b + 0.053, 4.391, 4.662, 0.279, t.cornice);
  band(a - 0.103, b + 0.103, 4.61, 4.691, 0.331, t.lintel);
  band(a, b, head - 0.57, head - 0.42, 0.317, t.precast);
  for (let j = 0; j <= 3; j++) {
    const u = a + 0.13 + j * span;
    band(u - 0.052, u + 0.052, 4.671, head - 0.517, 0.221, t.bronze);
    band(u - 0.029, u + 0.029, 4.69, head - 0.565, 0.288, t.silver, 0.202);
    band(u - 0.034, u + 0.034, head - 1.26, head - 1.193, 0.607, t.bronze, 0.19);
  }
  for (const depth of [0.348, 0.501, 0.653]) {
    band(a, b, head - 1.201, head - 1.119, depth, t.silver, depth - 0.109);
  }
  panel(a + 0.12, b - 0.12, head - 1.28, head - 1.186, t.bronze, 0.109);
  for (const s of [-1, 1]) {
    const u = x + s * (half + 0.036);
    band(u - 0.091, u + 0.091, 4.185, head - 0.382, 0.228, t.precast);
    band(u - 0.143, u + 0.143, head - 0.773, head - 0.545, 0.326, t.lintel);
  }
  if (door) return;
  const l = x - pitch / 2 + 0.39, r = x + pitch / 2 - 0.39;
  const n = Math.max(2, Math.round((r - l) / 1.42));
  for (let j = 0; j <= n; j++) {
    const u = l + (r - l) * j / n;
    band(u - 0.042, u + 0.042, 0.454, 3.482, 0.139, t.bronze);
  }
  band(l - 0.089, r + 0.089, 0.321, 0.508, 0.197, t.lintel);
  panel(l, r, 1.012, 1.091, t.bronze, 0.135);
  band(l - 0.069, r + 0.069, 3.474, 3.609, 0.26, t.precast);
}

// The short civic projection at the survey edge.
export function civicEntry(f, x, pitch, top) {
  const { band, panel } = f;
  const w = pitch / 2;
  for (const s of [-1, 1]) {
    const d = x + s * (w - 0.256);
    band(d - 0.176, d + 0.176, 0.13, 3.84, 0.211, t.lintel);
    band(d - 0.21, d + 0.21, 0.02, 0.61, 0.229, t.cornice);
    band(d - 0.218, d + 0.218, 3.01, 3.3, 0.24, t.precast);
  }
  band(x - pitch * 0.41 - 0.2, x + pitch * 0.41 + 0.2, 3.29, 3.61, 1.23, t.bronze);
  band(x - pitch * 0.41 - 0.28, x + pitch * 0.41 + 0.28, 3.61, 3.76, 1.3, t.lintel);
  // Keep the pilasters and capitals within the surveyed frontage.
  for (const s of [-1, 1]) {
    const d = x + s * (w - 0.265);
    band(d - 0.158, d + 0.158, 4.16, top - 0.55, 0.218, t.lintel);
    band(d - 0.217, d + 0.217, top - 0.91, top - 0.62, 0.265, t.precast);
  }
  for (let i = 0; i < 10; i++) {
    const a = x - w * 0.87 + i * w * 0.19;
    panel(a, a + 0.146, 3.48, 3.62, t.lintel, 1.239);
  }
}

export const deckCount = width => Math.max(1, Math.round(width / 7.65));
export const deckFloors = 4;
// Shorter beams on the three lane faces clear the chamfer and stair.
// The party walls keep their shallow backing panels.
export function deckDepth(edge) {
  if (edge === 6) return 4.4;
  return edge >= 3 && edge <= 5 ? 3.1 : 0;
}

// The stair faces the paired grates on the West Tazewell landing.
// Share the same splay between the concrete cut and the glazed returns.
export const deckStair = { left: 0.48, right: 6.1, half: 1.34, depth: 1.05, head: 2.46 };
export function deckRecess(point) {
  const { left, right, half, depth } = deckStair, x = (left + right) / 2;
  return [point(x - half), point(x - 1.16, -depth), point(x + 1.16, -depth), point(x + half)];
}

// Splay the backs of the lane openings around the two chamfer
// piers. At the stair the same cut clears the recessed door jamb.
function deckRun(mass, ring, edge, top) {
  const { length, point, band } = face(mass, ring[edge], ring[edge + 1]);
  const count = deckCount(length), pitch = length / count, dy = top / deckFloors;
  const first = edge === 6 ? 1 : 0, depth = deckDepth(edge);
  const l = first * pitch + 0.28, r = length - 0.28;
  const splay = 1.44;
  const left = edge === 4 || edge === 5 ? splay : 0;
  const right = edge === 6 ? 0 : splay;
  const cut = [point(l), point(l + left, -depth), point(r - right, -depth), point(r)];
  const slab = cut.slice().reverse();
  mass.panel(cut[0], cut[1], 0, top, t.slate, 0.016);
  mass.panel(cut[2], cut[3], 0, top, t.slate, 0.016);
  const ceiling = top - 0.31;
  for (let i = first + 1; i < count; i++) {
    const x = i * pitch;
    band(x - 0.28, x + 0.28, 0, ceiling, 0, t.roofs[1], -0.75);
    band(x - 0.26, x + 0.26, 0, ceiling, -depth + 0.51, t.slate, -depth);
  }
  for (let i = 0; i < deckFloors; i++) {
    const y = i * dy, head = y + dy - 0.31;
    mass.panel(cut[1], cut[2], y, head, t.tires, 0.018, t.recess);
    mass.block(slab, { base: y, top: y + 0.12, tone: t.slate, edges: false });
    mass.block(slab, { base: head, top: y + dy, tone: t.roofs[1], roof: t.roofs[1], soffit: true, edges: false });
  }
  return cut;
}

// Follow the mapped perimeter, cutting the same openings that the
// floor slabs close. The Tazewell stair occupies the first bay.
export function deckShell(mass, ring, top, tone) {
  const opening = deckRecess(face(mass, ring[6], ring[7]).point);
  const outline = ring.flatMap((p, i) => {
    if (!deckDepth(i)) return [p];
    const cut = deckRun(mass, ring, i, top);
    return i === 6 ? [p, ...opening, ...cut] : [p, ...cut];
  });
  mass.block(outline, { top, tone, roof: t.roofs[1] });
  mass.block(opening.slice().reverse(), { base: deckStair.head, top, tone, roof: t.roofs[1], soffit: true, edges: false });
  for (const [a, b] of [[ring[6], opening[0]], [opening[3], ring[7]]]) {
    mass.panel(a, b, 0, 0.58, t.bronze, 0.056, t.masonry[2]);
  }
}

// Return the beams into the shadow of the deck, with a strip light
// between them. Keep the guard posts seated on the brick coping.
function openBay({ band }, l, r, y, head, depth) {
  const mid = (l + r) / 2;
  band(l, r, y, y + 0.96, 0.106, t.masonry[2], -0.27);
  for (const s of [-1, 1]) {
    const x = mid + s * (r - l) / 4;
    band(x - 0.106, x + 0.106, head - 0.34, head, -0.16, t.roofs[1], -depth);
  }
  band(mid - 0.87, mid + 0.87, head - 0.136, head, -0.68, t.slate, -0.98);
  band(mid - 0.78, mid + 0.78, head - 0.174, head - 0.136, -0.71, t.lintel, -0.95);

  for (let k = 1; k < 4; k++) {
    const x = l + k * (r - l) / 4;
    band(x - 0.042, x + 0.042, y + 0.96, y + 1.63, 0.124, t.slate, 0.04);
  }
  for (const h of [1.16, 1.39]) band(l, r, y + h, y + h + 0.048, 0.148, t.silver, 0.086);
}

// The open top floor has a low concrete upstand and a steel guard.
// Align its posts with the piers and carry it around the lane chamfer.
function roofGuard({ band, length: w }, top, count, last) {
  band(0, w, top, top + 0.56, 0.083, t.precast, -0.27);
  band(0, w, top + 0.56, top + 0.63, 0.124, t.cornice, -0.31);
  // The next face starts with the shared corner post.
  for (let j = 0; j < count * 3 + (last ? 1 : 0); j++) {
    const x = j * w / (count * 3), r = j % 3 ? 0.041 : 0.08;
    band(x - r, x + r, top + 0.63, top + 1.15, r, t.slate, -r);
  }
  for (const y of [0.79, 0.95]) band(0, w, top + y, top + y + 0.036, 0.023, t.silver, -0.023);
  band(0, w, top + 1.11, top + 1.19, 0.066, t.slate, -0.066);
}

// The brick panels sit behind the pier faces. Recess the dark returns
// above each sill and hang the light housings under the floor beams.
function deckOpening(bricks, f, a, b, y, dy, depth) {
  const { band, point } = f;
  const l = a + 0.28, r = b - 0.28, head = y + dy - 0.31;
  brickFace(bricks, point(l, 0.11), point(r, 0.11), y + 0.78, t.masonry[0], y + 0.065);
  band(l, r, y + 0.72, y + 0.79, 0.158, t.stationBrick);
  for (const u of [l + 0.09, r - 0.09]) {
    band(u - 0.09, u + 0.09, y + 0.96, head, 0.163, t.tires);
    band(u - 0.09, u + 0.09, head - 0.37, head, 0.219, t.slate);
  }
  band(l, r, y + 1.61, y + 1.68, 0.195, t.slate, 0.112);
  openBay(f, l, r, y, head, depth);
}

// The remaining edges are shared with the adjoining blocks. Keep
// the exposed bays clear of the stair glazing at the Tazewell corner.
export function garageBays(bricks, f, top, floors, count, edge) {
  const { length: w, band, panel } = f;
  const pitch = w / count, dy = top / floors;
  const depth = deckDepth(edge), tazewell = edge === 6;
  if (depth) roofGuard(f, top, count, tazewell);
  for (let i = 0; i < count; i++) {
    const a = i * pitch, b = a + pitch;
    if (tazewell && !i) continue;
    for (let j = 0; j < floors; j++) {
      const y = j * dy;
      if (depth) {
        deckOpening(bricks, f, a, b, y, dy, depth);
        continue;
      }
      panel(a + 0.3, b - 0.3, y + dy - 0.62, y + dy - 0.31, t.tires, 0.072);
      panel(a + 0.3, b - 0.3, y + 0.07, y + 0.76, t.masonry[2], 0.092, t.masonry[1]);
      panel(a + 0.46, b - 0.46, y + 0.18, y + 0.65, t.masonry[0], 0.112);
      for (let k = 1; k < 4; k++) {
        const x = a + k * pitch / 4;
        panel(x - 0.043, x + 0.043, y + 0.91, y + 1.65, t.slate, 0.141);
      }
      for (const h of [1.39, 1.61]) panel(a + 0.27, b - 0.27, y + h, y + h + 0.033, t.silver, 0.149);
    }
    if (!i || i % 3) continue;
    band(a - 0.192, a + 0.192, 0.37, top, 0.354, t.precast);
    band(a - 0.41, a + 0.41, top - 0.39, top + 0.29, 0.456, t.cornice);
    band(a - 0.5, a + 0.5, top + 0.29, top + 0.384, 0.49, t.lintel);
  }
  if (!tazewell || w < 6) return;
  const { left, right: end, half } = deckStair;
  for (let j = 0; j < floors; j++) {
    const y = j * dy;
    if (j) band(0.35, end, y + 0.16, y + 0.28, 0.433, t.silver);
    else {
      const x = (left + end) / 2;
      band(0.35, x - half, 0.02, 0.28, 0.433, t.silver);
      band(x + half, end, 0.02, 0.28, 0.433, t.silver);
    }
    panel(0.35, end, y + dy - 0.86, y + dy - 0.79, t.slate, 0.376);
  }
}
