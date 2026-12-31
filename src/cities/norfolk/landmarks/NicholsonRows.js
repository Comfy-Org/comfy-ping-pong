import { edgeFrame } from '../frame.js';
import { FRONTAGE as t } from '../materials.js';
import { courtGable, courtTrim, rowDoors } from './LincolnRows.js';
import { boulevardSash } from './SouthRows.js';
import { setback, stairEntry } from './SouthStairs.js';
import { brickFace, face, sash } from './StreetFront.js';

// Follow each shared porch walk in order. The Nicholson rows on
// either side of Whitaker face the same street across the lane.
export const nicholsonRows = [407246969, 407247095, 407247134, 407247012];
export const whitakerRows = [407247165, 407247078, 407247126, 407247181, 407247113, 407247082, 407247157];
export const monticelloRows = [407246928, 407247150, 407247006, 407247145];
export const longRows = new Map([nicholsonRows, whitakerRows, monticelloRows]
  .flatMap(rows => rows.map(id => [id, rows])));

// Only the end facing Nicholson or the service lane needs room for
// an outside flight. Mirror the stairs across the paired courts.
export function nicholsonPlan(ring, id) {
  const walls = ring.map((p, i) => i < 2 ? p : edgeFrame(p, ring[3 - i]).point(setback));
  const rank = longRows.get(id);
  const pair = rank.indexOf(id) + (rank === monticelloRows ? 1 : 0);
  const direction = pair % 2 ? -1 : 1;
  return { walls, direction };
}

// A deep porch faces the transverse walk. The jambs return into
// the recess below a full storey of brick and a louvred gable.
function courtPorch(mass, glass, bricks, f, tone, outline, top) {
  const { point, band, length: w } = f;
  const x = w / 2, half = 1.46, depth = 1.13, head = 2.61;
  const l = x - half, r = x + half;
  const returns = [point(l), point(l, -depth), point(r, -depth), point(r)];
  outline.push(...returns);
  for (let i = 1; i < returns.length; i++) {
    brickFace(bricks, returns[i - 1], returns[i], head, tone, 0, { offset: 0 });
  }
  band(l, r, head, top, 0, tone, -depth);
  brickFace(bricks, point(l), point(r), top, tone, head, { offset: l, rise: head });
  band(l, r, 0, 0.032, 0.16, t.precast, -depth);
  for (const [a, b] of [[0, l], [r, w]]) {
    brickFace(bricks, point(a), point(b), top, tone, 0, { offset: a });
    band(a, b, 0, 0.29, 0.1, t.masonry[2]);
    for (const y of [1.14, 4.11]) sash(glass, f, (a + b) / 2, 1.85, y, y + 1.21, 3);
  }
  courtGable(mass, f, depth, half);
}

function streetEnd(mass, glass, bricks, f, tone, direction, top) {
  const { length: w, point, band, panel } = f;
  brickFace(bricks, point(0), point(w), top, tone);
  stairEntry(mass, glass, f, direction);
  for (const s of [-1, 1]) {
    // Leave the lower stair wall solid behind the rising treads.
    const x = w * (0.5 + s * 0.307);
    for (const y of s === direction ? [1.16, 4.13] : [4.13]) {
      sash(glass, f, x, 1.91, y, y + 1.21, 2);
      boulevardSash(f, x, y, 1.91, 1.21);
      band(x - 1.04, x + 1.04, y - 0.13, y - 0.052, 0.17, t.cornice);
    }
  }
  const x = w / 2;
  band(x - 0.46, x + 0.46, 6.16, 6.57, 0.097, t.lintel);
  panel(x - 0.38, x + 0.38, 6.23, 6.5, t.recess, 0.11);
  for (const y of [6.25, 6.37]) band(x - 0.37, x + 0.37, y, y + 0.055, 0.16, t.precast);
}

// The NRHA and Aspire exterior photographs show separate dark
// hoods and pale divided sashes on the long brick walls. Use the
// same recessed bays and individual porch pads as the Lincoln courts.
export function nicholsonWalls(mass, glass, bricks, { walls, direction }, tone, top, id) {
  const outline = [];
  for (const [i, a] of walls.entries()) {
    const f = face(mass, a, walls[(i + 1) % 4]);
    outline.push(a);
    if (i === 0) courtPorch(mass, glass, bricks, f, tone, outline, top);
    else if (i === 2) streetEnd(mass, glass, bricks, f, tone, direction, top);
    else {
      const pairs = rowDoors(f.length);
      courtTrim(mass, f, pairs, id + i, { bricks, tone, outline, eaves: top, corner: 0.22 });
      f.band(0, f.length, top - 0.24, top - 0.11, 0.46, t.lintel);
      f.band(0, f.length, top - 0.11, top - 0.052, 0.48, t.bronze);
    }
  }
  mass.block(outline, { top, tone, roof: t.slate, edges: false });
}
