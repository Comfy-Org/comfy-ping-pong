import { edgeFrame } from '../frame.js';
import { FRONTAGE as t } from '../materials.js';
import { plan } from '../plan.js';
import { rainPipe } from './SouthRows.js';
import { brickFace, face, lights, sash } from './StreetFront.js';

// Retain the four service door axes. Only the wall behind each pair
// of stone jambs moves, leaving the mapped lane and its drains clear.
function serviceDoor(mass, glass, f, x, tall) {
  const { point, band } = f;
  const depth = 0.57, a = x - 0.68, b = x + 0.68;
  const back = face(mass, point(a, -depth), point(b, -depth));
  const paint = tall ? t.slate : t.bronze;
  back.band(0, 1.36, 0.025, 2.67, 0.053, paint);
  back.panel(0.1, 1.26, 0.14, 2.13, t.recess, 0.07);
  back.panel(0.16, 1.2, 0.2, 2.07, paint, 0.084);
  back.band(0.09, 1.27, 0.025, 0.22, 0.093, t.roofs[1]);
  back.band(1.06, 1.11, 0.92, 1.31, 0.16, t.silver, 0.08);
  lights(glass, back, 0.05, 1.31, 2.16, 2.61, 3, paint, 2);
  for (const u of [a, b]) {
    band(u - 0.055, u + 0.055, 0, 2.67, 0.08, t.stone, -depth);
    band(u - 0.089, u + 0.089, 0, 0.41, 0.13, t.cornice);
  }
  band(a, b, 0, 0.025, 0.05, t.precast, -depth);
  band(a - 0.14, b + 0.14, 2.67, 2.91, 0.17, t.cornice, -depth);
  band(a - 0.18, b + 0.18, 2.91, 2.98, 0.72, paint);
  for (const u of [a, b]) {
    const stay = d => f.rect(u - 0.023, u + 0.023, d, d - 0.05);
    mass.loft(stay(0.65), stay(0.08), 2.97, 3.41, paint);
  }
  return [point(a), back.point(0), back.point(1.36), point(b)];
}

// The curb in NorthLandings follows the skew service road, not the
// party lines. Cut the last course to its back edge on each side.
function lanePaving(mass, f, tall) {
  const { pts, width } = plan.roads.find(r => r.id === 408624590);
  const lane = edgeFrame(pts[1], pts[2]), side = tall ? 1 : -1;
  const at = lane.point(0, side * (width / 2 + 0.31));
  const next = lane.point(1, side * (width / 2 + 0.31));
  const [x, z] = f.point(0), [u, v] = f.point(1);
  const along = ([a, b]) => (a - x) * (u - x) + (b - z) * (v - z);
  const slope = along(next) - along(at);
  // At the rear the curb drops away before the door. Continue its
  // alignment to the last corner with the same flush flags.
  const rim = s => lane.point((s - along(at)) / slope, side * (width / 2 + 0.31));
  const n = Math.round(f.length / 1.55), pitch = f.length / n;
  for (let j = 0; j < n; j++) {
    const a = j * pitch + 0.008, b = (j + 1) * pitch - 0.008;
    mass.block([rim(a), rim(b), f.point(b), f.point(a)],
      { top: 0.022, tone: t.slate, roof: t.cornice, edges: false });
  }
}

// Keep the bond continuous around the reveals. The middle pier is
// full-depth brick between the two sashes, down to the common sill.
export function laneWall(mass, bricks, glass, ring, spec, top) {
  const { lane, head, brick: tone } = spec;
  const tall = lane === 4;
  const f = face(mass, ring[lane], ring[lane + 1]);
  const { length: w, point, band } = f;
  const base = [], upper = [];
  const skin = (a, b, low, high) => {
    brickFace(bricks, point(a), point(b), high, tone, low, { offset: w - b, rise: low });
  };
  let start = 0;
  for (const x of [2.2, w - 2.2]) {
    const a = x - 0.68, b = x + 0.68;
    base.push(...serviceDoor(mass, glass, f, x, tall));
    skin(start, a, 0, head);
    band(start, a, 0, 0.39, 0.052, t.cornice);
    band(a, b, 2.91, head, 0, tone, -0.57);
    skin(a, b, 2.91, head);
    start = b;
  }
  skin(start, w, 0, head);
  band(start, w, 0, 0.39, 0.052, t.cornice);
  // The shorter shop has a shallow jog before the first door.
  if (!tall) lanePaving(mass, edgeFrame(ring[1], ring[2]), tall);
  lanePaving(mass, f, tall);

  const n = Math.floor(w / 6), pitch = w / n, depth = 0.27;
  const sills = tall ? [5, 8.8] : [5];
  const back = face(mass, point(0, -depth), point(w, -depth));
  start = 0;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch;
    for (const centre of [x - 0.68, x + 0.68]) {
      const a = centre - 0.49, b = centre + 0.49;
      upper.push(point(a), back.point(a), back.point(b), point(b));
      skin(start, a, head, top);
      start = b;
      let low = head;
      for (const y of sills) {
        band(a, b, low, y, 0, tone, -depth);
        skin(a, b, low, y);
        sash(glass, back, centre, b - a, y, y + 2.18, i);
        for (const u of [a, b]) back.band(u - 0.04, u + 0.04, y, y + 2.18, 0.14, t.lintel);
        low = y + 2.18;
      }
      band(a, b, low, top, 0, tone, -depth);
      skin(a, b, low, top);
    }
    for (const y of sills) {
      band(x - 1.31, x + 1.31, y - 0.14, y, 0.19, t.precast, -depth);
      band(x - 1.3, x + 1.3, y + 2.18, y + 2.44, 0.091, t.masonry[2], -depth);
      for (let j = -7; j <= 7; j++) {
        const u = x + j * 0.17;
        f.panel(u - 0.008, u + 0.008, y + 2.18, y + 2.44, t.stone, 0.104);
      }
    }
  }
  skin(start, w, head, top);
  // Keep the pipes on the two end piers. The centre pilasters
  // die into the corbelled course just below the coping.
  for (let i = 2; i <= n - 2; i++) {
    const x = pitch * i;
    band(x - 0.26, x + 0.26, 0.39, top - 0.54, 0.11, tone);
    brickFace(bricks, point(x - 0.26, 0.11), point(x + 0.26, 0.11), top - 0.54,
      tone, 0.39, { offset: w - x - 0.26, rise: 0.39 });
    band(x - 0.31, x + 0.31, 0, 0.39, 0.16, t.cornice);
    band(x - 0.32, x + 0.32, top - 0.74, top - 0.54, 0.18, t.masonry[2]);
  }
  for (const x of [pitch, w - pitch]) {
    rainPipe(f, x, top);
    band(x - 0.15, x + 0.15, top - 0.36, top, 0.22, t.slate);
  }
  band(0, w, top - 0.54, top - 0.38, 0.125, t.masonry[2]);
  skin(0, w, top, top + 0.26);
  return { base, upper };
}
