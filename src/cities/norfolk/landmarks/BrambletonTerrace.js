import { IcosahedronGeometry } from 'three';
import { FRONTAGE } from '../materials.js';
import { brickFace } from './StreetFront.js';
import { edge, edgeFrame } from './Frontage.js';
import { tube } from './NauticusSteel.js';

const { bronze, precast, cornice, lintel, slate } = FRONTAGE;
const plinth = 3.14, run = 7.2, offset = 4.86, landing = run + 1.86;
const depth = 1.52, soil = plinth + 0.31;
export { plinth as terraceHeight };

// From the pool-facing corner to the foot of each flight.
const reach = f => f.length - offset - run;

// The flights mirror one another across the planted prow. Both have
// a solid wall at the foot, so enter from the pool side and turn
// towards the glass at the head. Leave those two landings unguarded
// on opposite sides.
function terraceFlight(mass, { point, band }, foot, dir) {
  const turn = 1.26, sill = 0.06, steps = 18;
  const going = (run - turn) / steps, rise = (plinth - sill) / steps;
  const at = t => foot + dir * t;
  const span = (a, b) => dir > 0 ? [at(a), at(b)] : [at(b), at(a)];
  const section = t => {
    const [l, r] = span(t, t + 0.32 * going / rise);
    return [point(l, 0.08), point(r, 0.08), point(r, -1.25), point(l, -1.25)];
  };
  mass.loft(section(turn), section(run), sill, plinth, lintel);
  band(...span(0, turn + 0.32 * going / rise), 0, sill, 0.08, precast, -1.25);
  band(...span(run, landing), plinth - 0.32, plinth, 0.34, lintel);
  band(...span(landing, run + offset), plinth - 0.24, plinth, 0.19, lintel);
  // The pale nosing folds over each riser. A narrow traction
  // strip stops inside the post shoes on both sides.
  for (let j = 0; j < steps; j++) {
    const t = turn + j * going, y = sill + (j + 1) * rise;
    band(...span(t, t + going), y - rise, y - 0.042, 0.06, precast, -1.25);
    band(...span(t - 0.021, t + going), y - 0.042, y, 0.1, lintel, -1.25);
    band(...span(t + 0.016, t + 0.058), y, y + 0.003, -0.092, slate, -1.028);
  }

  for (const outside of [true, false]) {
    const d = outside ? 0.006 : -1.156;
    const pos = t => point(at(t), d);
    const rail = t => sill + (t - turn) * rise / going;
    const post = (t, base, y) => {
      const x = at(t);
      band(x - 0.072, x + 0.072, base, base + 0.035, d + 0.068, slate, d - 0.068);
      band(x - 0.036, x + 0.036, base + 0.035, y + 1.16, d + 0.036, bronze, d - 0.036);
    };
    const rails = (a, b, ya, yb) => {
      tube(mass, pos(a), ya + 1.16, pos(b), yb + 1.16, 0.043, bronze);
      tube(mass, pos(a), ya + 0.25, pos(b), yb + 0.25, 0.027, bronze);
    };
    const pickets = (a, b, ya, yb) => {
      const n = Math.ceil((b - a) / 0.125);
      for (let k = 1; k < n; k++) {
        const x = at(a + (b - a) * k / n), y = ya + (yb - ya) * k / n;
        const bar = [point(x - 0.014, d + 0.014), point(x + 0.014, d + 0.014),
          point(x + 0.014, d - 0.014), point(x - 0.014, d - 0.014)];
        mass.loft(bar, bar, y + 0.25, y + 1.16, bronze);
      }
    };
    const first = turn + going / 2;
    rails(first, run, rail(first), plinth);
    for (let j = 0; j < steps; j += 3) {
      const a = turn + (j + 0.5) * going, b = Math.min(a + 3 * going, run);
      post(a, sill + (j + 1) * rise, rail(a));
      pickets(a, b, rail(a), rail(b));
    }
    post(run, plinth, plinth);
    if (outside) {
      rails(run, landing, plinth, plinth);
      pickets(run, landing, plinth, plinth);
      post(landing, plinth, plinth);
    }
  }
}

// Continue the stone bed around the pointed terrace above the pool.
// The west flight starts closer to the prow, so clip the soil and
// distribute the crowns to the length available on each side.
function terracePlanter(mass, ring) {
  const [x, z] = ring[10];
  const east = edgeFrame(ring[10], ring[9]), west = edgeFrame(ring[10], ring[11]);
  const [u, v] = east.point(0, -1), [a, b] = west.point(0, 1);
  const dx = u + a - 2 * x, dz = v + b - 2 * z;
  const mitre = 2 / (dx * dx + dz * dz);
  const corner = d => [x + dx * mitre * d, z + dz * mitre * d];
  // The course below the bed shares its mitre. Run it right up
  // to the two openings, leaving the coping clear of the stairs.
  const trim = d => [east.point(reach(east), -d), corner(d), west.point(reach(west), d),
    west.point(reach(west)), ring[10], east.point(reach(east))];
  mass.block(trim(0.08), { top: 0.26, tone: cornice, edges: false });
  mass.block(trim(0.1), { base: 0.26, top: 0.32, tone: lintel, edges: false });
  mass.block(trim(0.19), { base: plinth - 0.24, top: plinth, tone: lintel, soffit: true, edges: false });
  const bed = inset => {
    const e = reach(east) - 0.09 - inset, w = reach(west) - 0.09 - inset;
    return [east.point(e, inset), corner(-inset), west.point(w, -inset),
      west.point(w, inset - depth), corner(inset - depth), east.point(e, depth - inset)];
  };
  mass.block(bed(0.055), { base: plinth, top: plinth + 0.07, tone: bronze, edges: false });
  mass.block(bed(0), { base: plinth + 0.07, top: soil, tone: precast, roof: bronze, soffit: true, edges: false });
  mass.block(bed(-0.04), { base: soil, top: soil + 0.085, tone: cornice, roof: lintel,
    holes: [bed(0.13).reverse()], soffit: true, edges: false });
}

export function terracePlanting(shrubs, street, ring) {
  const [x, z] = ring[10];
  const east = edgeFrame(ring[10], ring[9]), west = edgeFrame(ring[10], ring[11]);
  for (const f of [east, west]) {
    const length = reach(f) - 0.09;
    const count = Math.round((length - 0.9) / 0.8);
    const pitch = (length - 1.36) / (count - 1);
    const [endX, endZ] = f.point(f.length);
    const turn = Math.atan2(z - endZ, endX - x);
    for (let j = 0; j < count; j++) {
      const [cx, cz] = f.point(0.71 + j * pitch, (f === east ? 1 : -1) * depth / 2);
      const rise = 0.34 + 0.045 * Math.sin(j * 2.1);
      const bush = new IcosahedronGeometry(1, 2).rotateY(j * 1.8).scale(0.64, rise, 0.565);
      shrubs.add(bush, cx, street + soil + rise * 0.48, cz, turn);
    }
  }
}

export function terraceStairs(mass, formwork, ring, terrace, pale) {
  terracePlanter(mass, ring);
  for (const i of [9, 10]) {
    const f = edge(mass, ring[i], ring[i + 1]);
    const { point, length: w } = f;
    const start = i === 9 ? offset : w - offset - run;
    const end = start + run;
    terrace.push(ring[i], point(start), point(start, -1.25), point(end, -1.25), point(end));
    for (const [a, b] of [[0, start], [end, w]]) {
      brickFace(formwork, point(a), point(b), plinth, pale, 0, { scale: 1.32 });
    }
    brickFace(formwork, point(start, -1.25), point(end, -1.25), plinth, cornice, 0, { scale: 1.32 });
    terraceFlight(mass, f, i === 9 ? end : start, i === 9 ? -1 : 1);
  }
}
