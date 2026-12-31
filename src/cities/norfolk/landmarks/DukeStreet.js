import { FRONTAGE as t } from '../materials.js';
import { plan } from '../plan.js';
import { banks } from '../props/WalkRuns.js';
import { forkPans } from '../props/ChurchVerges.js';
import { edgeFrame } from '../frame.js';
import { brickFace, face, lights } from './StreetFront.js';
import { fusionEnd, fusionReturn, openRail } from './FusionDuke.js';
import { plantScreen } from './GranbyRow.js';
import { doors } from './NorthTrim.js';
import { roofSheets } from './parts.js';

// The exterior views show a dark brick plinth, paired blue frames and
// deep white reveals. Interpolate the Duke bays between the lower Grace
// terrace and the four tiers of windows on Olney. Distances are estimates.
const podium = 3.6;
const grace = [podium, 7.2, 10.8, 14.4];
const olney = [podium, 6.55, 9.5, 12.45, 15.4];

function baseBay(glass, f, a, b, seed, corner = false) {
  const { band, panel } = f;
  // At the Olney turn the footpath skims the corner. Omit the
  // projecting masonry there and keep the glazing between the piers.
  const l = a + 0.53, r = b - 0.53;
  if (!corner) {
    band(a, b, 0, 0.38, 0.09, t.slate);
    band(a, b, 0.38, 0.46, 0.13, t.cornice);
  }
  lights(glass, f, l, r, 0.82, 2.94, 3, t.tires, seed);
  panel(l, r, 2.39, 2.46, t.tires, corner ? 0.088 : 0.126);
  if (!corner) band(l - 0.05, r + 0.05, 0.72, 0.82, 0.16, t.precast);
  band(l - 0.05, r + 0.05, 2.94, 3.04, 0.13, t.slate);
}

// Project the window wall to the face of its frame. The balcony glass
// stays on the mapped wall, behind the slab edge and the open steel rail.
function windowStack(mass, glass, f, a, b, levels, seed, { wide, depth, accent }) {
  const wall = face(mass, f.point(a, depth), f.point(b, depth));
  const w = b - a, tone = wide ? t.paint[1] : t.lintel;
  f.band(a, b, podium, levels.at(-1), depth, tone);
  for (let i = 1; i < levels.length; i++) {
    const y = levels[i - 1], head = levels[i] - 0.48;
    const sill = y + (wide ? 0.29 : 0.57);
    if (accent && y >= accent.bottom) wall.panel(0, w, y, levels[i], accent.tone, 0.012);
    if (wide) {
      lights(glass, wall, 0.26, w - 0.26, sill, head, 4, t.tires, seed + i);
      wall.panel(0.26, w - 0.26, sill + 0.4, sill + 0.47, t.tires, 0.124);
    } else {
      for (const x of [w * 0.32, w * 0.68]) {
        wall.panel(x - 0.56, x + 0.56, sill - 0.06, head + 0.06, t.recess, 0.026);
        lights(glass, wall, x - 0.51, x + 0.51, sill, head, 1, t.tires, seed + i);
        wall.panel(x - 0.51, x + 0.51, sill + 0.38, sill + 0.44, t.tires, 0.124);
      }
    }
    if (i > 1) wall.panel(0, w, y, y + 0.03, t.cornice, 0.017);
  }
}

function loggia(mass, glass, f, a, b, levels, seed) {
  const { band, point } = f;
  const l = a + 0.16, r = b - 0.16;
  for (let i = 1; i < levels.length; i++) {
    const y = levels[i - 1], floor = y + 0.12;
    lights(glass, f, l + 0.32, r - 0.32, floor, levels[i] - 0.34, 3, t.tires, seed + i);
    band(l, r, y - 0.09, floor, 1.26, t.lintel);
    band(l, r, y - 0.11, floor, 1.31, t.slate, 1.24);
    openRail(mass, point(l, 1.19), point(r, 1.19), floor, floor + 1.05, 3, t.tires);
    for (const u of [l, r]) openRail(mass, point(u, 0.07), point(u, 1.19), floor, floor + 1.05, 1, t.tires);
  }
}

// Each coloured return encloses one solid bay and one open stack.
// Some begin a floor up, leaving the pale lower panels exposed.
function portal(f, a, b, bottom, top, tone) {
  for (const x of [a, b - 0.18]) f.band(x, x + 0.18, bottom + 0.17, top - 0.26, 1.48, tone);
  f.band(a, b, bottom - 0.13, bottom + 0.17, 1.48, tone);
  f.band(a, b, top - 0.26, top, 1.48, tone);
}

function entrance(mass, glass, decks, f, a, b, l, r) {
  const { band, point, rect } = f;
  const back = face(mass, point(l, -1.18), point(r, -1.18));
  lights(glass, back, 0, r - l, 0.05, 3.14, 4, t.tires);
  doors(back, (r - l) / 2, (r - l) / 4, t.silver, 2.43);
  back.band(0, r - l, 2.43, 2.52, 0.16, t.slate);
  // Flush jointed threshold between the recessed doors and the flags.
  for (let j = 0; j < 3; j++) {
    const x = l + j * (r - l) / 3;
    band(x + 0.01, x + (r - l) / 3 - 0.01, 0, 0.023, 1.06, t.precast, -1.18);
  }
  band(l - 0.58, r + 0.58, 3.08, 3.28, 2.05, t.slate, -1.18);
  band(l - 0.62, r + 0.62, 3.28, 3.36, 2.09, t.silver, -1.18);
  for (const x of [l + 0.42, r - 0.42]) band(x - 0.11, x + 0.11, 3.05, 3.08, 1.55, t.shop, 1.33);

  // A raised stair interrupts the roofline at the change of storey height.
  const top = 17.12, roof = rect(a, b, 0, -6.12);
  mass.block(roof, { base: olney.at(-1), top, tone: t.lintel, roof: t.roofs[1], edges: false });
  roofSheets(decks, roof, top + 0.024, 0);
  band(a + 1.05, b - 1.05, podium, top - 0.83, 0.31, t.slate);
  const stair = face(mass, point(a, 0.31), point(b, 0.31));
  const step = (top - podium - 0.83) / 4;
  for (let i = 0; i < 4; i++) {
    const y = podium + i * step;
    lights(glass, stair, 1.05, b - a - 1.05, y + 0.09, y + step - 0.36, 6, t.tires, i);
    stair.panel(1.05, b - a - 1.05, y + 0.61, y + 0.68, t.tires, 0.124);
  }
  for (const x of [a, b - 1.05]) band(x, x + 1.05, podium, top - 0.83, 1.19, t.lintel);
  const mid = (a + b) / 2;
  band(mid - 0.14, mid + 0.14, podium, top - 0.83, 0.76, t.paint[1], 0.31);
  for (let i = 1; i < 4; i++) {
    const y = podium + i * step;
    band(a + 1.05, b - 1.05, y - 0.32, y - 0.24, 0.56, t.silver, 0.31);
  }
  band(a, b, top - 0.83, top, 1.19, t.lintel);
  band(a - 0.06, b + 0.06, top, top + 0.1, 1.26, t.slate, -0.21);
}

// Follow the flat border in SouthWalks. The mapped footway spans the
// curb line, so keep the stones flush and the gutter on the asphalt.
// Use the same mitres for both courses and stop short of the landings.
function dukeCurb(mass) {
  const { pts, width } = plan.roads.find(r => r.id === 120335190);
  const points = [[-546.05, -115.39], ...pts.slice(2, 5)];
  const borders = [];
  banks(mass, borders, points, width, [-1], false);
  const [{ stations }] = borders;
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    forkPans(mass, a, b, -1, []);
    const count = Math.round(edgeFrame(a(0), b(0)).length / 1.55);
    const at = (j, d) => a(d).map((x, k) => x + (b(d)[k] - x) * j / count);
    for (let j = 0; j < count; j++) {
      const left = j + 0.007, right = j + 0.993;
      const stone = [at(left, 0), at(right, 0), at(right, 0.29), at(left, 0.29)];
      mass.block(stone, { top: 0.019, tone: t.cornice, roof: t.precast, edges: false });
    }
  }
}

export function dukeStreet(mass, glass, bricks, decks, ring) {
  const [court, party, end, corner, north, join] = ring;
  const f = face(mass, corner, north), { point, length: w, band } = f;
  const p = w / 20, split = 9 * p, l = 10 * p + 0.32, r = 11 * p - 0.32;
  const foot = [court, party, end, corner, point(l), point(l, -1.18), point(r, -1.18), point(r), north, join];
  mass.block(foot, { top: podium, tone: t.slate, edges: false });
  brickFace(bricks, corner, point(2 * p), podium, t.masonry[4]);
  brickFace(bricks, point(2 * p), point(l), podium, t.paint[2]);
  brickFace(bricks, point(r), north, podium, t.paint[2]);
  brickFace(bricks, north, join, podium, t.paint[2]);

  // Split the actual roof and courtyard elevation on the same line.
  // The two short party walls remain blind against the adjoining wing.
  const back = edgeFrame(court, party);
  const station = ([x, z]) => (x - corner[0]) * (north[0] - corner[0]) / w +
    (z - corner[1]) * (north[1] - corner[1]) / w;
  const seam = back.point(back.length * (station(court) - split) / (station(court) - station(party)));
  const wings = [
    [[corner, point(split), seam, party, end], grace, seam, party, 18],
    [[point(split), north, join, court, seam], olney, court, seam, 62],
  ];
  for (const [outline, levels, start, finish, x] of wings) {
    const top = levels.at(-1), rear = face(mass, start, finish);
    mass.block(outline, { base: podium, top, tone: t.lintel, roof: t.roofs[1], soffit: true, edges: false });
    roofSheets(decks, outline, top + 0.024, 0);
    plantScreen(mass, decks, f.rect(x, x + 6.5, -6, -9.7), top, 1.16);
    const n = Math.round(rear.length / p);
    for (let i = 0; i < n; i++) {
      const a = i * rear.length / n, b = (i + 1) * rear.length / n;
      baseBay(glass, rear, a, b, i);
      windowStack(mass, glass, rear, a, b, levels, i, { wide: i % 3 === 0, depth: 0.16 });
    }
    rear.band(0, rear.length, top, top + 0.28, 0.16, t.precast, -0.14);
  }
  fusionEnd(mass, glass, bricks, decks, face(mass, end, corner), grace.at(-1));
  fusionReturn(mass, glass, f, p, grace.at(-1));
  band(0, w, podium - 0.17, podium, 0.32, t.slate);
  for (const [a, b, top] of [[0, p, grace.at(-1)], [2 * p, split, grace.at(-1)], [11 * p, w, olney.at(-1)]]) {
    band(a, b, top - 0.15, top + 0.32, 1.32, t.lintel, -0.21);
    band(a, b, top + 0.32, top + 0.41, 1.39, t.slate, -0.28);
  }
  entrance(mass, glass, decks, f, split, 11 * p, l, r);
  const accents = new Map();
  // Window, adjoining balcony, first painted floor and finish.
  for (const [j, balcony, floor, tone] of [[4, 3, 0, t.wilsonBlue], [5, 6, 1, t.studioPaint[0]],
    [13, 12, 1, t.studioPaint[5]], [14, 15, 0, t.wilsonBlue]]) {
    const levels = j < 9 ? grace : olney;
    accents.set(j, { bottom: levels[floor], tone });
    portal(f, Math.min(j, balcony) * p, (Math.max(j, balcony) + 1) * p, levels[floor], levels.at(-1) - 0.15, tone);
  }
  for (let j = 2; j < 20; j++) {
    const a = j * p, b = a + p, levels = j < 9 ? grace : olney;
    if (j !== 10) baseBay(glass, f, a, b, j, j === 19);
    if (j === 9 || j === 10) continue;
    if ([3, 6, 7, 12, 15, 16].includes(j)) loggia(mass, glass, f, a, b, levels, j);
    else {
      const wide = [2, 8, 11, 18, 19].includes(j);
      windowStack(mass, glass, f, a, b, levels, j, { wide, depth: wide ? 0.48 : 1.08, accent: accents.get(j) });
    }
  }
  const turn = face(mass, north, join);
  for (let j = 0; j < 2; j++) {
    const a = j * turn.length / 2, b = a + turn.length / 2;
    baseBay(glass, turn, a, b, j, j === 0);
    windowStack(mass, glass, turn, a, b, olney, j, { wide: j === 0, depth: 0.48 });
  }
  turn.band(0, turn.length, olney.at(-1), olney.at(-1) + 0.41, 0.55, t.lintel, -0.2);
  dukeCurb(mass);
}
