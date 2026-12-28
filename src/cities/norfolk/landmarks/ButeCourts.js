import { FRONTAGE as t } from '../materials.js';
import { curvedBands } from './BoulevardShops.js';
import { courtWindow } from './EastWorkshop.js';
import { edgeFrame } from './Frontage.js';
import { pairedSills } from './MarinerShops.js';
import { doors } from './NorthTrim.js';
import { face, lights, sash } from './StreetFront.js';

// Follow each recessed doorway out to the near edge of the Bute
// sidewalk. Lay the through walk last so it cuts the slight skew.
const courts = new Map([[1, [0, 3, 2.12]], [7, [4, 13, 2.84]]]);
export function buteApproaches(brick, pave, ring, walk) {
  const [a, b] = walk;
  const street = edgeFrame(a, b);
  const station = ([x, z]) => ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / street.length;
  for (const [door, [first, last, width]] of courts) {
    const wall = edgeFrame(ring[door], ring[door + 1]);
    const start = wall.point(wall.length / 2, 0.04);
    const centre = station(start);
    pave([start, street.point(centre, 0.92)], width);
    // Square off at the street's brick strip. Taper the western
    // apron to the side of its path where the shop wall ends early.
    const end = door === 1 ? centre + width / 2 : station(ring[first]);
    brick.shape([...ring.slice(first, last + 1), street.point(station(ring[last]), 2.28), street.point(end, 2.28)]);
  }
}

// The two courts narrow at the back. Centre the doors on the actual
// recessed wall and suspend the shade from its jambs, clear of the walk.
function courtDoors(mass, glass, f, x, frame) {
  const { band, panel, rect } = f;
  const l = x - 1.39, r = x + 1.39;
  lights(glass, f, x - 0.91, x + 0.91, 0.06, 2.43, 2, frame);
  doors(f, x, 0.91, frame);
  lights(glass, f, l, r, 2.47, 3.62, 4, frame);
  band(l, r, 2.42, 2.53, 0.163, frame);
  for (const s of [-1, 1]) {
    const u = x + s * 1.15;
    lights(glass, f, u - 0.24, u + 0.24, 0.48, 2.45, 1, frame);
    band(u - 0.24, u + 0.24, 0.39, 0.51, 0.175, t.precast);
    const post = x + s * 1.47;
    band(post - 0.097, post + 0.097, 0.03, 3.68, 0.19, t.precast);
    band(post - 0.063, post + 0.063, 1.74, 2.36, 0.268, frame, 0.17);
    panel(post - 0.044, post + 0.044, 1.81, 2.29, t.shop, 0.276, t.lintel);
    const rod = d => rect(u - 0.025, u + 0.025, d, d - 0.067);
    mass.loft(rod(1.29), rod(0.14), 3.01, 3.77, t.slate);
  }
  band(l - 0.21, r + 0.21, 3.63, 3.84, 0.217, t.lintel);
  band(l - 0.18, r + 0.18, 2.84, 3.02, 1.36, frame);
  band(l - 0.18, r + 0.18, 2.97, 3.04, 1.388, t.silver, 1.301);
}

// Carry the paired upper sashes and the soldier courses into both
// recesses. The short offsets only take the storey band.
export function buteCourt(mass, glass, f, i) {
  const { length: w, band } = f;
  band(0, w, 3.99, 4.21, 0.23, t.lintel);
  band(0, w, 7.33, 7.59, 0.21, t.cornice);
  if (w < 1) return;
  const n = Math.max(1, Math.round(w / 5.9)), pitch = w / n;
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * pitch;
    if (courts.has(i)) courtDoors(mass, glass, f, x, i === 1 ? t.patina : t.slate);
    else courtWindow(glass, f, x, pitch, i + j, true);
    if (pitch < 3) {
      sash(glass, f, x, 1.19, 4.92, 6.89, i);
      band(x - 0.71, x + 0.71, 4.78, 4.92, 0.2, t.precast);
      band(x - 0.71, x + 0.71, 6.9, 7.1, 0.17, t.lintel);
    } else {
      pairedSills(f, x, pitch, 4.92, false);
      for (const s of [-1, 1]) sash(glass, f, x + s * pitch * 0.206, pitch * 0.264, 4.92, 6.89, i + j);
    }
  }
}

// Turn the display and its folded green visor around the three short
// faces of the projecting bay. Cut the stonework on the same mitres.
export function buteCorner(mass, glass, ring) {
  const runs = ring.slice(13, 18).map((a, i) => ({ wall: face(mass, a, ring[i + 14]) }));
  for (const i of [1, 2, 3]) {
    const f = runs[i].wall, { length: w, band, panel } = f;
    const course = curvedBands(mass, runs, i);
    const l = 0.133, r = w - l, panes = i === 2 ? 2 : 1;
    lights(glass, f, l, r, 0.53, 3.75, panes, t.patina, i);
    band(l, r, 2.74, 2.84, 0.157, t.patina);
    for (let j = 0; j < panes; j++) {
      const mid = l + (j + 0.5) * (r - l) / panes;
      panel(mid - 0.023, mid + 0.023, 2.84, 3.75, t.patina, 0.121);
    }
    for (const u of [l, r]) band(u - 0.062, u + 0.062, 0.42, 3.8, 0.149, t.patina);
    course(0, w, 0.38, 0.54, 0.185, t.precast);
    course(0, w, 3.1, 3.32, 0.456, t.patina);
    course(0, w, 3.32, 3.39, 0.476, t.cornice);
    course(0, w, 3.99, 4.21, 0.23, t.lintel);
    sash(glass, f, w / 2, w - 0.54, 4.92, 6.89, i);
    course(0, w, 4.78, 4.92, 0.204, t.precast);
    course(0, w, 6.9, 7.1, 0.168, t.lintel);
    course(0, w, 7.33, 7.59, 0.21, t.cornice);
  }
}
