import { edgeFrame } from '../landmarks/Frontage.js';
import { STREET } from '../landmarks/Podium.js';
import { FRONTAGE } from '../materials.js';
import { banks } from './WalkRuns.js';

// The young trees along the flats have much smaller mulch rings than
// the established trees between the postal walk and the parking aisle.
function treeWell({ trees }, mass, shadows, id, at, size, radius) {
  const [x, z] = at;
  const ring = r => Array.from({ length: 12 }, (_, i) => {
    const a = i * Math.PI / 6;
    return [x + r * Math.cos(a), z + r * Math.sin(a)];
  });
  mass.loft(ring(radius), ring(radius - 0.06), 0, 0.022, FRONTAGE.bronze, { cap: true });
  shadows.disc(x, STREET, z, radius - 0.06, 0.16, 0.36, 12, 0.025);
  trees.push({ id, at, size, clearance: 2.75 });
}

// Small unmarked iron lids in square concrete collars between tree pits.
function valveBox(mass, at, t, d) {
  const square = r => [at(t - r, d - r), at(t + r, d - r), at(t + r, d + r), at(t - r, d + r)];
  const seat = r => Array.from({ length: 16 }, (_, i) => {
    const a = i * Math.PI / 8;
    return at(t + r * Math.cos(a), d + r * Math.sin(a));
  });
  mass.loft(square(0.32), square(0.305), 0, 0.021, FRONTAGE.lintel, { cap: true });
  mass.loft(seat(0.244), seat(0.232), 0.021, 0.03, FRONTAGE.tires, { cap: true });
  mass.loft(seat(0.205), seat(0.2), 0.03, 0.036, FRONTAGE.windows[0], { cap: true });
}

// The west walk drifts away from the curb towards Bute. Carry the grass
// under the scored flags and widen the planting cuts with the verge.
// Stations are measured from the start of the existing curb run.
export function churchFront(avenues, mass, shadows, bank, width, inlets) {
  const { point } = edgeFrame(...bank);
  const at = (t, d) => point(t, -width / 2 - d);
  avenues.grass.shape([at(23, 0.29), at(25, 1.76), at(25, 8.55),
    at(107, 8.29), at(107, 2.65), at(109, 0.29)]);
  for (const [i, station] of [45, 57, 71, 86, 100].entries()) {
    const radius = 0.32 + i * 0.065;
    treeWell(avenues, mass, shadows, 1324744815 + i, at(station, 0.85 + i * 0.12), 0.44, radius);
  }

  valveBox(mass, at, 51, 0.98);
  valveBox(mass, at, 91, 1.38);

  gutterPans(mass, bank, -1, width, inlets, 16, 3);
}

// Joint the light concrete gutter pan on alternate curb joints.
// Clip individual pours against the inlet seats, including the mitres.
export function gutterPans(mass, bank, side, width, inlets, start = 0, trim = 0) {
  const { length, point } = edgeFrame(...bank);
  const at = (t, d) => point(t, side * (width / 2 + d));
  const pitch = length / Math.round(length / 1.55);
  const [[x, z], [u, v]] = bank;
  const cuts = inlets.map(([a, b]) => ((a - x) * (u - x) + (b - z) * (v - z)) / length);
  const pour = (l, r) => {
    if (r - l < 0.08) return;
    const rim = d => {
      const ring = [at(l + d, -0.42 + d), at(r - d, -0.42 + d), at(r - d, -d), at(l + d, -d)];
      return side < 0 ? ring : ring.reverse();
    };
    mass.loft(rim(0.008), rim(0.016), 0, 0.016, FRONTAGE.roofs[2], { cap: true });
  };
  for (let t = start * pitch; t < length - trim * pitch; t += 2 * pitch) {
    const end = Math.min(length, t + 2 * pitch);
    const cut = cuts.find(k => k + 0.72 > t && k - 0.72 < end);
    if (cut === undefined) pour(t, end);
    else {
      pour(t, cut - 0.72);
      pour(cut + 0.72, end);
    }
  }
}

// On the opposite bank the drive diverges from the sidewalk. Turn its
// curb in towards the walk at each end, stopping short of the two ramps.
export function postalVerge(avenues, mass, shadows, drive) {
  const { point, length } = edgeFrame(...drive.pts);
  const at = (t, d) => point(t, drive.width / 2 + d);
  const end = length - 2.52;
  const near = [at(1.14, 2.2), at(1.45, 1.14), at(1.7, 0.67), at(2.09, 0.31),
    at(2.56, 0.08), at(3.1, 0)];
  const far = [at(end - 2, 0), at(end - 1.23, 0.15), at(end - 0.59, 0.59),
    at(end - 0.15, 1.23), at(end, 2), at(end, 5.6)];
  const lip = [...near, ...far];
  banks(mass, avenues.borders, lip, 0, [1]);
  avenues.grass.shape([...lip, at(end - 0.27, 6.16), at(end - 4, 6.18), at(2.65, 2.71)]);
  // Trim the square corners of the lot back to the two curb arcs.
  avenues.crossingBed.shape([...near, at(3.1, -0.1), at(0, -0.1), at(0, 2.2)]);
  avenues.crossingBed.shape([...far, at(length, 5.6), at(length, -0.1), at(end - 2, -0.1)]);
  for (const [i, t] of [13, 29, 47].entries()) {
    treeWell(avenues, mass, shadows, drive.id + i, at(t, 1.39 + t * 0.03), 0.83, 0.93);
  }
}
