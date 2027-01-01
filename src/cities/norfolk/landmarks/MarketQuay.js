// Waterside's river-facing seating and open stage. Both banks turn
// through the same angle as the stepped stone in the marina views.
// https://www.virginia.org/blog/post/wanderlove-williamsburg-norfolk/
import { FRONTAGE as t } from '../materials.js';
import { face } from './StreetFront.js';
import { tube } from './NauticusSteel.js';
import { STREET } from './Podium.js';

function seating(mass, shadows, { seats, tiers, tread }) {
  for (const { line, strip } of seats) {
    // Each nosing follows both legs through the mitre. A dark inset
    // under the lip separates the large warm aggregate treads.
    for (let i = 0; i < tiers; i++) {
      const a = i * tread, b = a + tread, y = (i + 1) * 0.32;
      mass.block(strip(a + 0.035, b), { top: y - 0.09, tone: t.cornice, edges: false });
      mass.block(strip(a + 0.05, b), { base: y - 0.09, top: y - 0.065, tone: t.roofs[1], edges: false });
      mass.block(strip(a, b), { base: y - 0.065, top: y, tone: t.precast, roof: t.lintel, soffit: true, edges: false });
      const front = line(a), back = line(b);
      for (let j = 0; j < 2; j++) {
        const lip = face(mass, front[j], front[j + 1]);
        const seat = face(mass, back[j], back[j + 1]);
        for (let k = 1; k < 5; k++) {
          const joint = face(mass, lip.point(k * lip.length / 5), seat.point(k * seat.length / 5));
          joint.band(0, joint.length, y - 0.01, y + 0.005, 0.012, t.cornice, -0.012);
        }
      }
    }
    // The last riser closes against the promenade. Return its coping
    // at the two ends and carry the panel joints around the angled back.
    const back = tiers * tread, backHeight = tiers * 0.32;
    // Stop short of the diagonal tip so the end stone sits wholly
    // on the final tread, even at the narrow end of the collision row.
    const rim = d => {
      const [a, b, c] = line(d);
      const end = face(mass, c, b).point(0.32);
      return a[0] < b[0] ? [a, b, end] : [end, b, a];
    };
    const rear = rim(back);
    const fascia = (width, base, top, tone) =>
      mass.block([...rear, ...rim(back - width).reverse()], { base, top, tone, edges: false });
    fascia(0.42, backHeight, backHeight + 0.25, t.cornice);
    fascia(0.46, backHeight + 0.25, backHeight + 0.33, t.lintel);
    for (let j = 0; j < 2; j++) {
      const wall = face(mass, rear[j], rear[j + 1]);
      const panels = Math.round(wall.length / 1.72);
      const pitch = wall.length / panels;
      for (let k = 0; k < panels; k++) {
        wall.panel(k * pitch + 0.014, (k + 1) * pitch - 0.014, 0.14, backHeight + 0.19,
          t.precast, 0.009, t.lintel);
      }
    }
    // The shadow fan needs convex contours. Split it at the mitre.
    for (let i = 0; i < 2; i++) {
      const pad = d => {
        const ring = strip(-d, tiers * tread + d);
        return [ring[i], ring[i + 1], ring[4 - i], ring[5 - i]];
      };
      shadows.patch(0, STREET, 0, 0, [[pad(0), 0.46], [pad(0.23), 0.18], [pad(0.72), 0]]);
    }
  }
}

// The waterfront stage is a fabric barrel on open box trusses.
// https://watersidedistrict.com/events-and-entertainment/events/weekends-at-waterside-summer-concert-series
// Keep the towers on the surveyed pads. All rigging is above head height.
export function marketStage(mass, shadows, quay) {
  seating(mass, shadows, quay);
  const { at, rect, feet, bases } = quay;
  const strut = (a, y, b, h, r, tint = t.silver) => tube(mass, a, y, b, h, r, tint, r, 4);
  const crown = x => 6.64 - 0.053 * x * x;
  const span = 4.65, front = 10.81, rear = 4.19;
  // Fold the skin around the spring lines. Give each strip a real
  // underside so daylight shows between it and the lower chord.
  for (const side of [-1, 1]) {
    const rib = x => rect(x - 0.108, x + 0.108, front, rear);
    for (let i = 0; i < 8; i++) {
      const a = side * span * (1 - i / 8), b = a - side * span / 8;
      mass.loft(rib(a), rib(b), crown(a), crown(b), t.paint[0], { soffit: !i, cap: i === 7 });
      for (const d of [front, rear]) {
        const p = at(a, d), q = at(b, d);
        strut(p, crown(a), q, crown(b), 0.063);
        strut(p, crown(a) - 0.46, q, crown(b) - 0.46, 0.057);
        strut(p, crown(a) - (i % 2 ? 0.46 : 0), q, crown(b) - (i % 2 ? 0 : 0.46), 0.034);
      }
    }
    for (const d of [front, rear]) {
      const p = at(side * span, d);
      strut(p, crown(span) - 0.46, p, crown(span), 0.043);
    }
    const high = crown(4) - 0.44;
    for (const x of [side * 4, side * 2]) {
      strut(at(x, rear), crown(x) - 0.08, at(x, front), crown(x) - 0.08, 0.068, t.slate);
    }
    strut(at(side * 4, rear), high, at(side * 4, front), high, 0.075);
    // Paired dark hanging arrays flank the opening below the arch.
    const hanger = at(side * 3.44, 10.47);
    strut(hanger, 5.19, hanger, crown(3.44), 0.055, t.slate);
    for (let k = 0; k < 3; k++) {
      const u = side * (3.44 - k * 0.04), y = 5.24 - k * 0.43;
      mass.block(rect(u - 0.34, u + 0.34, 10.68, 10.02),
        { base: y - 0.4, top: y, tone: t.tires, edges: false, soffit: true });
    }
  }
  feet.forEach(([x, d], i) => {
    mass.block(bases[i], { top: 0.34, tone: t.slate, edges: false });
    const corners = rect(x - 0.186, x + 0.186, d + 0.186, d - 0.186);
    const top = crown(x) - 0.06;
    corners.forEach((p, j) => {
      const q = corners[(j + 1) % 4];
      strut(p, 0.34, p, top, 0.048);
      const pitch = (top - 0.34) / 8;
      for (let k = 0; k < 8; k++) {
        const y = 0.34 + k * pitch;
        strut(k % 2 ? p : q, y, k % 2 ? q : p, y + pitch, 0.031, t.paint[1]);
      }
    });
  });
  const pad = d => rect(-span - d, span + d, front + d, rear - d);
  shadows.patch(0, STREET, 0, 0, [[pad(-0.65), 0.36], [pad(0), 0.27], [pad(1.5), 0]]);
}

// Cut the paving around the flanks, with a continuous brick aisle
// through the seating. Keep all the stone bands flush with the walk.
export function stageCourt({ rect, seats, tiers, tread, at }, flags) {
  flags.shape(rect(-4.78, 4.78, 11.13, 3.86));
  for (const { line } of seats) {
    flags.ribbon(line(-0.38), 0.43, false);
    flags.ribbon(line(tiers * tread + 0.33), 0.42, false);
  }
  // Spread a pair of flush stone courses from the stage into the
  // angled seat banks. Leave the centre of the brick aisle continuous.
  for (const side of [-1, 1]) {
    const turn = (x, y) => at(side * x, y);
    flags.shape([turn(4.78, 4.21), turn(5.7, 5.13), turn(5.7, 10.08),
      turn(7.66, 12.04), turn(8.12, 12.04), turn(13.55, 6.61),
      turn(13.88, 6.94), turn(8.38, 12.44), turn(7.46, 12.44),
      turn(5.24, 10.22), turn(5.24, 5.29), turn(4.78, 4.83)]);
  }
  flags.shape([at(-4.38, 22.72), at(4.38, 22.72), at(3.74, 21.03), at(-3.74, 21.03)]);
  for (const side of [-1, 1]) {
    flags.ribbon([at(side * 2.21, 11.1), at(side * 2.21, 16.93), at(side * 4.38, 22.72)], 0.31, false);
  }

  // The chain break is 51–70 m along this reach, with the local
  // origin 15 m from its start. Fan both ferry paths into that opening
  // without extending the apron out over the water.
  const edge = (a, b, c) => Array.from({ length: 13 }, (_, j) => {
    const u = j / 12, v = 1 - u;
    return at(...a.map((x, k) => v * v * x + 2 * u * v * b[k] + u * u * c[k]));
  });
  const west = edge([36.2, 1.4], [36.2, 8.2], [41.3, 13.92]);
  const east = edge([54.8, 1.4], [54.8, 8.2], [50.2, 14.48]);
  flags.shape([...west.slice(0, 6), ...east.slice(0, 6).reverse()]);
  for (const side of [west, east]) flags.ribbon(side, 0.45, false);
  flags.shape([west.at(-1), east.at(-1), east[10], west[10]]);
  flags.ribbon([at(45.5, 6.1), at(45.5, 12.34)], 0.33, false);
}
