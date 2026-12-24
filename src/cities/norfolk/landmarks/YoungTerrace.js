import { PlaneGeometry } from 'three';
import { FRONTAGE } from '../materials.js';
import { brickFace, face } from './StreetFront.js';
import { edgeFrame } from './Frontage.js';

const { masonry, brick, slate, lintel, cornice, windows, bronze, sky, recess, lancet } = FRONTAGE;
const eaves = 5.96, landing = 2.94;
export const terraceRows = new Set([407247021, 407247034, 407247099, 407247036, 407246978, 407247067,
  407247103, 407247050, 407247019, 407247032, 407246934, 407247183, 407247120, 407247076]);

// Four complete rows behind the east bend face the interior courts.
export const courtRows = new Set([407246942, 407246967, 407247063, 407247124]);

// Two mirrored doors under separate hoods per pair of flats. Share the
// spacing with the branches off the court walk, including the short row.
export function rowDoors(w) {
  const pairs = Math.round(w / 13.72);
  const pitch = w / pairs;
  return Array.from({ length: pairs }, (_, j) => (j + 0.5) * pitch);
}

function sash({ panel, band }, x, y, w, h, tone) {
  const l = x - w / 2, r = x + w / 2;
  panel(l, r, y, y + h, lintel, 0.07);
  panel(l + 0.075, r - 0.075, y + 0.075, y + h - 0.075, recess, 0.09, tone);
  panel(l, r, y + h * 0.48, y + h * 0.48 + 0.06, lintel, 0.116);
  if (w > 1.2) {
    panel(x - 0.04, x + 0.04, y, y + h, lintel, 0.12);
    for (const t of [0.24, 0.74]) panel(l, r, y + t * h, y + t * h + 0.035, lintel, 0.117);
  }
  panel(l - 0.06, r + 0.06, y + h, y + h + 0.12, masonry[2], 0.07);
  band(l - 0.07, r + 0.07, y - 0.105, y, 0.18, cornice);
}

// Cut the paired entries back into the footprint. Keep the sill flush
// and the full width of the court path clear under each existing hood.
function courtWall(mass, bricks, f, tone, seed, outline) {
  const { length: w, point, rect, band, panel } = f;
  const pairs = rowDoors(w), half = w / pairs.length / 2;
  const depth = 0.42, head = 2.61;
  brickFace(bricks, point(0), point(w), eaves, tone, head, { rise: head });
  let start = 0;
  const pier = end => {
    brickFace(bricks, point(start), point(end), head, tone, 0, { offset: start });
    band(start, end, 0, 0.29, 0.1, masonry[2]);
  };
  for (const [j, x] of pairs.entries()) {
    // A darker panel of running bond spans the space between paired
    // upper windows. The centre party wall separates the two entrances.
    const span = half * 0.41;
    brickFace(bricks, point(x - span, 0.031), point(x + span, 0.031), eaves, masonry[2], 3.43);
    band(x - 0.11, x + 0.11, 0, eaves, 0.14, masonry[2]);
    for (const side of [-1, 1]) {
      const door = x + side * half * 0.36;
      const light = (j + seed) % 3 ? sky : windows[3];
      sash(f, x + side * half * 0.72, 0.91, 1.91, 1.43, light);
      sash(f, x + side * half * 0.55, 3.9, 1.54, 1.61, light);
      sash(f, x + side * half * 0.9, 4.07, 0.82, 1.38, windows[1]);
      const l = door - 0.76, r = door + 0.76;
      pier(l);
      outline.push(point(l), point(l, -depth), point(r, -depth), point(r));
      start = r;
      band(l, r, head, eaves, 0, tone, -depth);
      band(l, r, 0, 0.035, 0, cornice, -depth);
      panel(l, r, 0.035, head, recess, 0.02 - depth);
      panel(door - 0.61, door + 0.61, 0.035, 2.43, lintel, 0.05 - depth);
      panel(door - 0.51, door + 0.51, 0.08, 2.34, seed % 2 ? lancet : bronze, 0.08 - depth);
      panel(door - 0.43, door + 0.43, 1.03, 2.24, recess, 0.1 - depth, windows[0]);
      panel(door - 0.43, door + 0.43, 1.6, 1.66, slate, 0.12 - depth);
      const hood = (r, d) => rect(door - r, door + r, d, 0);
      band(door - 1.18, door + 1.18, 2.61, 2.77, 1.41, bronze);
      mass.loft(hood(1.18, 1.41), hood(0.39, 0.12), 2.77, 3.45, slate, { cap: true });
    }
  }
  pier(w);
}

// The avenue looks straight into the ends of the rows. Set the stacked
// entries behind brick returns, with the upper landing within the notch.
const bay = 1.46, inset = 1.13;
function endWall(bricks, f, tone) {
  const { length: w, point, panel, band } = f;
  const x = w / 2, l = x - bay, r = x + bay;
  for (const [a, b] of [[0, l], [r, w]]) {
    brickFace(bricks, point(a), point(b), eaves, tone);
    band(a, b, 0, 0.29, 0.1, masonry[2]);
    for (const y of [1.14, 4.11]) sash(f, (a + b) / 2, y, 1.85, 1.21, sky);
  }
  for (const y of [0, landing]) {
    band(l, r, y, y + 2.78, 0.05 - inset, masonry[2], -inset);
    band(x - 0.6, x + 0.6, y, y + 2.35, 0.14 - inset, lintel, -inset);
    panel(x - 0.49, x + 0.49, y + 0.07, y + 2.26, slate, 0.17 - inset);
    panel(x - 0.45, x + 0.45, y + 1.01, y + 2.21, recess, 0.19 - inset, windows[1]);
  }
  band(l, r, landing - 0.19, landing, 0.23, cornice, -inset);
  band(l, r, landing + 1, landing + 1.09, 0.16, bronze, 0.07);
  for (let j = 0; j <= 14; j++) {
    const t = l + 0.06 + (r - l - 0.12) * j / 14;
    panel(t - 0.024, t + 0.024, landing, landing + 1, bronze, 0.12);
  }
}

// Measure the two roof slopes in metres so the courses keep their scale
// as the rows turn and the long ridges step back from the avenue.
function roof(mass, shingles, sides, tone) {
  const ridge = eaves + 1.83;
  const ends = [sides[1], sides[3]];
  const points = ends.map(({ length: w, point }) => {
    const x = w / 2;
    return [point(-0.48, 0.37), point(x, 0.37), point(w + 0.48, 0.37)];
  });
  const run = edgeFrame(points[0][1], points[1][1]);
  const strip = d => [run.point(0, d), run.point(run.length, d), run.point(run.length, -d), run.point(0, -d)];
  mass.loft(strip(0.21), strip(0.05), ridge - 0.08, ridge + 0.045, slate, { cap: true });
  // Close the gables and the soffits under the two shingled faces.
  const foot = [points[1][2], points[0][0], points[0][2], points[1][0]];
  const peak = ends.map(({ length, point }) => [point(length / 2 - 0.04, 0.37), point(length / 2 + 0.04, 0.37)]);
  mass.loft(foot, [peak[1][1], peak[0][0], peak[0][1], peak[1][0]], eaves - 0.08, ridge - 0.08,
    tone, { soffit: true, cap: true });
  for (const { length: w, band, rect } of ends) {
    const x = w / 2;
    band(x - bay, x + bay, eaves - 0.33, eaves, 0, tone, -inset);
    for (const s of [-1, 1]) {
      const rake = t => rect(x + t * s - 0.18, x + t * s + 0.18, 0.39, -0.02);
      mass.loft(rake(x + 0.38), rake(0), eaves - 0.14, ridge, bronze, { cap: true, soffit: true });
    }
  }
  for (const i of [0, 1]) {
    const { length: w, band } = sides[i * 2];
    band(-0.35, w + 0.35, eaves - 0.21, eaves - 0.09, 0.46, cornice);
    band(-0.37, w + 0.37, eaves - 0.11, eaves, 0.51, bronze);
    const a = points[i], b = points[1 - i];
    const plane = new PlaneGeometry();
    const { position, uv } = plane.attributes;
    for (const [k, [x, z]] of [b[1], a[1], b[2], a[0]].entries()) {
      position.setXYZ(k, x, k < 2 ? ridge : eaves, z);
      uv.setXY(k, uv.getX(k) * (w + 0.74) / 4, uv.getY(k) * 2.75);
    }
    plane.setIndex([0, 1, 2, 2, 1, 3]);
    plane.computeVertexNormals();
    shingles.add(plane);
  }
}

// The last Olney row crosses the survey limit. Retain two complete
// pairs of flats and square off the gable, roof and court together.
export function eastRow({ id, ring }) {
  if (id !== 407247163) return ring;
  const [a, b, c, d] = ring;
  return [a, b, edgeFrame(b, c).point(20.9), edgeFrame(a, d).point(20.9)];
}

export function youngTerrace(mass, bricks, shingles, { ring, id }) {
  const length = i => edgeFrame(ring[i], ring[i + 1]).length;
  const loop = length(0) > length(1) ? ring : [...ring.slice(1), ring[0]];
  const sides = loop.map((a, i) => face(mass, a, loop[(i + 1) % 4]));
  const tone = [masonry[0], brick[2], masonry[0], masonry[2]][id % 4];
  const outline = [];
  for (const [i, f] of sides.entries()) {
    outline.push(loop[i]);
    if (i % 2) {
      const x = f.length / 2;
      outline.push(f.point(x - bay), f.point(x - bay, -inset), f.point(x + bay, -inset), f.point(x + bay));
      endWall(bricks, f, tone);
    } else courtWall(mass, bricks, f, tone, id + i, outline);
  }
  mass.block(outline, { top: eaves, tone, edges: false });
  roof(mass, shingles, sides, tone);
}
