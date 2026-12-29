import { FRONTAGE as t } from '../materials.js';
import { curvedBands } from './BoulevardShops.js';
import { roofSheets } from './parts.js';
import { boulevardDisplays } from './SouthShops.js';
import { rainPipe } from './SouthRows.js';
import { brickFace, face } from './StreetFront.js';

// The two display walls share a narrow corner pier. Keep their backs
// inside the 26 cm return on either side. Only the boulevard opening
// has doors, centred on the existing approach through the brick apron.
export function salterOpenings(mass, glass, bricks, ring, layout, top, tone) {
  const front = face(mass, ring[0], ring[1]);
  const side = face(mass, ring[3], ring[0]);
  const lane = { edge: 3, point: side.point, start: 0, end: side.length, pitch: side.length / 2 };
  const cuts = {}, displays = {};
  for (const run of [layout, lane]) {
    const opening = boulevardDisplays(mass, glass, bricks, run, top, tone, 0.22);
    cuts[run.edge] = opening.returns;
    displays[run.edge] = opening;
  }

  // Continue the width of the paving into the splayed doorway. A
  // brass-edged slotted mat sits between the two existing slab joints.
  const { x } = layout;
  const lip = d => front.rect(x - 1.09, x + 1.09, d, 0);
  mass.loft(lip(0.12), lip(0.08), 0, 0.023, t.precast, { cap: true });
  front.band(x - 0.59, x + 0.59, 0.023, 0.03, -0.32, t.bronze, -1.04);
  for (let j = 0; j < 10; j++) {
    const d = -0.365 - j * 0.066;
    front.band(x - 0.548, x + 0.548, 0.03, 0.034, d, t.silver, d - 0.036);
  }
  return { cuts, displays };
}

// The shop's two street walls meet at the first point of the outline.
// Step the parapet up over the middle pier of each pair of windows.
function parapet(bricks, f, top, tone) {
  const { length: w, band, point } = f;
  const step = w * 0.26, y = top + 0.51;
  band(step, w - step, y, y + 0.42, 0, tone, -0.31);
  brickFace(bricks, point(step), point(w - step), y + 0.42, tone, y, { offset: step, rise: y });
  band(step - 0.15, w - step + 0.15, y + 0.42, y + 0.51, 0.155, t.lintel, -0.39);
  for (const x of [step, w - step]) {
    band(x - 0.115, x + 0.115, y, y + 0.31, 0.095, t.stone);
    band(x - 0.147, x + 0.147, y + 0.31, y + 0.42, 0.149, t.precast);
  }
  // Corbelled ends to the brick frieze below the projecting cornice.
  for (const x of [0.25, w / 2, w - 0.25]) {
    band(x - 0.13, x + 0.13, top - 0.88, top - 0.65, 0.135, t.masonry[2]);
    band(x - 0.17, x + 0.17, top - 0.65, top - 0.53, 0.192, t.stone);
    band(x - 0.21, x + 0.21, top - 0.53, top - 0.44, 0.23, t.precast);
  }
}

// A suspended shade turns from the boulevard display onto Salter.
// Cut it short of the canvas entry hood and leave the walk free of posts.
function cornerShade(mass, front, side) {
  const end = front.length / 2 - 0.12, start = 0.13;
  const run = d => [side.point(start, d), front.point(-d, d), front.point(end, d)];
  const wrap = (back, out, base, top, tone) => {
    mass.block([...run(out), ...run(back).reverse()], { base, top, tone, roof: tone, edges: false, soffit: true });
  };
  wrap(0, 1.08, 2.9, 3.01, t.bronze);
  wrap(1.075, 1.13, 2.88, 3.063, t.patina);
  wrap(1.07, 1.145, 3.063, 3.1, t.lintel);
  for (const [f, stations] of [[front, [0.31, end - 0.18]], [side, [0.31, side.length / 2, side.length - 0.31]]]) {
    for (const x of stations) {
      const strap = d => f.rect(x - 0.022, x + 0.022, d, d - 0.074);
      mass.loft(strap(1.026), strap(0.137), 3.01, 3.94, t.bronze);
      f.band(x - 0.072, x + 0.072, 3.865, 4.025, 0.156, t.bronze);
      f.band(x - 0.043, x + 0.043, 2.835, 2.9, 1.065, t.bronze, 0.138);
    }
  }
}

// A low hipped roof light behind the stepped street walls. Its glazing
// bars climb both slopes from the flashed curb to the ridge cap.
function roofLight(mass, { rect, band, length }, top) {
  const x = length / 2;
  const strip = (r, a, b) => rect(x - r, x + r, -a, -b);
  band(x - 1.21, x + 1.21, top, top + 0.26, -2.71, t.slate, -6.99);
  band(x - 1.27, x + 1.27, top + 0.26, top + 0.35, -2.65, t.silver, -7.05);
  mass.loft(strip(1.16, 2.76, 6.94), strip(0.065, 3.46, 6.24),
    top + 0.35, top + 0.91, t.windows[1], { cap: true });
  for (const d of [3.46, 4.155, 4.85, 5.545, 6.24]) {
    const rib = r => strip(r, d - 0.032, d + 0.032);
    mass.loft(rib(1.21), rib(0.082), top + 0.35, top + 0.94, t.slate, { cap: true });
  }
  band(x - 0.103, x + 0.103, top + 0.91, top + 0.995, -3.41, t.slate, -6.29);
}

export function salterShop(mass, bricks, decks, ring, top, tone) {
  const runs = ring.map((p, i) => ({ wall: face(mass, p, ring[(i + 1) % ring.length]) }));
  roofSheets(decks, ring, top + 0.024, 0, 0.94);
  roofLight(mass, runs[0].wall, top);
  cornerShade(mass, runs[0].wall, runs[3].wall);
  for (const [i, { wall }] of runs.entries()) {
    const w = wall.length, band = curvedBands(mass, runs, i);
    // Mitre the lower coping all the way around the roof, including
    // the two short returns behind the higher street parapets.
    band(0, w, top + 0.09, top + 0.41, 0, tone, -0.31);
    brickFace(bricks, wall.point(0), wall.point(w), top + 0.41, tone, top + 0.09, { rise: top + 0.09 });
    band(0, w, top + 0.41, top + 0.51, 0.086, t.precast, -0.35);
    if (i === 0 || i === 3) {
      parapet(bricks, wall, top, tone);
      band(0, w, top - 0.233, top - 0.168, 0.238, t.bronze);
    } else {
      rainPipe(wall, w / 2, top - 0.36);
      wall.band(w / 2 - 0.172, w / 2 + 0.172, top - 0.62, top - 0.32, 0.252, t.bronze);
    }
  }
}
