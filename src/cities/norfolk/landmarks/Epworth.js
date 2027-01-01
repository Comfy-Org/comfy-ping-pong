import * as THREE from 'three';
import { FRONTAGE } from '../materials.js';
import { strips } from '../plan.js';
import { Massing } from '../geometry.js';
import { around, face } from './StreetFront.js';
import { bar, fanlight } from './NorthTrim.js';

export { EPWORTH as epworthId } from '../plan.js';
const { stone, cornice, slate, masonry, windows, bronze, lancet, recess, tires, silver, patina } = FRONTAGE;
const granite = silver, trim = masonry[3], tile = masonry[0];
const rect = (x, z, w, d) => [[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]];

// Build the curved heads in horizontal slices. Use the same outline
// for the coloured glass, stone reveals and the two circular windows.
function round(mass, f, x, y, r, out, tone, full = false) {
  const section = a => {
    const w = Math.max(0.006, r * Math.cos(a));
    return f.rect(x - w, x + w, out, out - 0.09);
  };
  const n = r > 1 ? 12 : 6;
  for (let j = full ? -n : 0; j < n; j++) {
    const a = j * Math.PI / (2 * n), b = (j + 1) * Math.PI / (2 * n);
    mass.loft(section(a), section(b), y + r * Math.sin(a), y + r * Math.sin(b), tone);
  }
}

function light(mass, f, x, sill, spring, r, glass, depth = 0) {
  const { band, panel } = f;
  const frame = Math.min(0.28, r * 0.34);
  for (const [w, out, tone] of [[r + frame, 0.08, trim], [r + 0.063, 0.13, stone], [r, 0.16, bronze]]) {
    band(x - w, x + w, sill, spring, depth + out, tone, depth);
    round(mass, f, x, spring, w, depth + out, tone);
  }
  round(mass, f, x, spring, r - 0.07, depth + 0.19, glass);
  panel(x - r + 0.07, x + r - 0.07, sill, spring, glass, depth + 0.19, glass === tires ? recess : windows[1]);
  band(x - r - frame, x + r + frame, sill - 0.16, sill, depth + 0.25, stone, depth);
  if (r < 0.8) return;
  for (const t of [-r - frame / 2, r + frame / 2]) {
    band(x + t - 0.12, x + t + 0.12, sill, spring, depth + 0.24, trim, depth);
    band(x + t - 0.2, x + t + 0.2, spring - 0.21, spring, depth + 0.32, stone, depth);
  }
  for (let h = spring; h > sill; h -= 1.06) panel(x - r, x + r, h - 0.068, h, bronze, depth + 0.23);
  for (const t of [-r / 3, r / 3]) panel(x + t - 0.031, x + t + 0.031, sill, spring + r * 0.91, bronze, depth + 0.23);
}

// Both roses have twelve round lights. The south one sits deep in
// its arch, with pale protective glazing on the street side.
function rose(mass, f, x, y, { scale = 1, depth = 0, pale = false } = {}) {
  const disc = (a, b, r, d, tone) =>
    round(mass, f, x + a * scale, y + b * scale, r * scale, depth + d, tone, true);
  for (const [r, d, tone] of [[3.87, 0.12, trim], [3.58, 0.19, bronze], [3.43, 0.24, stone],
    [2.04, 0.3, trim], [1.83, 0.36, pale ? FRONTAGE.precast : lancet]]) disc(0, 0, r, d, tone);
  for (let j = 0; j < 12; j++) {
    const a = j * Math.PI / 6;
    const u = 2.72 * Math.cos(a), v = 2.72 * Math.sin(a);
    disc(u, v, 0.65, 0.31, trim);
    disc(u, v, 0.52, 0.38, pale ? FRONTAGE.precast : j % 3 ? windows[0] : lancet);
  }
  for (const k of [-1, 0, 1]) {
    const d = k * 0.87 * scale, r = Math.sqrt((1.83 * scale) ** 2 - d * d);
    f.panel(x + d - 0.043, x + d + 0.043, y - r, y + r, bronze, depth + 0.41);
    f.panel(x - r, x + r, y + d - 0.043, y + d + 0.043, bronze, depth + 0.41);
  }
}

function lowerWindows({ band, panel }, x, n) {
  for (let j = 0; j < n; j++) {
    const u = x + (j - (n - 1) / 2) * 1.61;
    band(u - 0.8, u + 0.8, 1.08, 4.32, 0.11, trim);
    panel(u - 0.64, u + 0.64, 1.21, 4.04, bronze, 0.15);
    panel(u - 0.54, u + 0.54, 1.32, 3.95, slate, 0.18, windows[1]);
    panel(u - 0.035, u + 0.035, 1.25, 4.04, bronze, 0.21);
    panel(u - 0.61, u + 0.61, 2.78, 2.87, bronze, 0.21);
  }
  band(x - n * 0.81, x + n * 0.81, 0.92, 1.13, 0.21, stone);
}

// The north rose faces the school court above the classroom link.
function northTransept(mass, f, x) {
  for (const t of [-6.02, 6.02]) {
    light(mass, f, x + t, 5.92, 8.66, 0.99, windows[2]);
    lowerWindows(f, x + t, 1);
  }
  lowerWindows(f, x, 4);
  f.band(x - 3.37, x + 3.37, 4.56, 5.46, 0.14, stone);
  rose(mass, f, x, 9.2);
  for (const t of [-1.21, 0, 1.21]) {
    light(mass, f, x + t, 14.23, 16.09, 0.43, cornice, 0.05);
  }
}

// The Freemason elevation as seen on the approach up Boush. The
// lower triplet, plain panel and deep round head form one tall bay.
// https://fotospot.com/attractions/virginia/epworth-united-methodist-church
function southTransept(mass, rock, f, x, edge, top) {
  const { band, rect, point, panel } = f;
  const back = -1.16, spring = 9.02, radius = 2.63, rim = 0.38;
  const half = 3.37;
  const wall = (l, r, base, head) =>
    rock.block(rect(l, r, 0, back), { base, top: head, tone: granite, edges: false });
  // Continue the courses across the short return into the tower.
  const tower = f.length - 2 * porch.w;
  for (const [y, h, tone] of [[0.91, 1.09, stone], [4.21, 4.56, trim],
    [6.36, 6.5, trim], [8.91, 9.03, stone]]) {
    band(x + edge, tower, y, h, 0.12, tone, -0.16);
  }
  wall(x - edge, x + edge, 0, 1.09);
  band(x - edge, x + edge, 0.91, 1.09, 0.19, stone, back);

  // The sill and paired shafts frame three separate deep reveals.
  const sash = (u, w) => {
    band(u - w, u + w, 1.09, 4.21, -0.34, bronze, back);
    for (const [a, b] of [[1.22, 2.74], [2.83, 4.08]]) {
      panel(u - w + 0.08, u + w - 0.08, a, b, lancet, -0.31, windows[1]);
    }
    band(u - w, u + w, 1.09, 1.22, 0.07, cornice, back);
  };
  for (const t of [-1.93, 0, 1.93]) sash(x + t, 0.74);
  for (const t of [-0.965, 0.965]) {
    band(x + t - 0.225, x + t + 0.225, 1.09, 4.21, -0.1, stone, back);
    for (const d of [-0.111, 0.111]) shaft(mass, f, x + t + d, 1.09, 4.21, 0.1);
  }
  band(x - radius, x + radius, 4.21, 6.31, -0.09, stone, back);
  for (const y of [4.21, 4.54, 5.89, 6.13]) band(x - radius, x + radius, y, y + 0.16, 0.14, trim, back);
  // The roundel is inset behind the spring line, leaving a real
  // stone soffit above it. Keep the spandrel below completely blank.
  band(x - radius, x + radius, 6.31, spring, -0.78, stone, back);
  rose(mass, f, x, spring, { scale: (radius + 0.06) / 3.87, depth: -0.85, pale: true });
  archHead(mass, rock, f, x, spring, radius, rim, half, back, true);
  wall(x - half, x + half, spring + radius + rim, top);
  for (const sign of [-1, 1]) {
    const span = (a, b) => sign < 0 ? [x - b, x - a] : [x + a, x + b];
    wall(...span(radius + rim, half), 1.09, spring);
    band(...span(radius, radius + rim), 1.09, spring, 0.09, stone, back);
    shaft(mass, f, x + sign * (radius + 0.16), 1.09, spring, 0.136);
    // Narrow arched lights either side of the rose. Stop each
    // granite course at the opening instead of covering the glass.
    const u = x + sign * 5.83, w = 0.72, sill = 6.36, head = 9.03;
    for (const [a, b] of [[half, 5.83 - w], [5.83 + w, edge]]) {
      wall(...span(a, b), 1.09, head);
      band(...span(a, b), sill, sill + 0.14, 0.09, trim, back);
    }
    sash(u, w);
    for (const d of [-0.81, 0.81]) band(u + d - 0.09, u + d + 0.09, 1.09, 4.21, 0.09, stone, -0.39);
    wall(u - w, u + w, 4.21, sill);
    band(...span(half, edge), 4.21, 4.56, 0.13, trim, back);
    band(u - w, u + w, sill, head, -0.38, bronze, back);
    panel(u - w + 0.06, u + w - 0.06, sill + 0.1, head, cornice, -0.34, FRONTAGE.precast);
    round(mass, f, u, head, w, -0.34, FRONTAGE.precast);
    band(u - w, u + w, head - 0.91, head - 0.85, -0.28, bronze, -0.38);
    const shoulder = 5.83 - half;
    archHead(mass, rock, f, u, head, w, 0.26, shoulder, back, true);
    wall(...span(5.83 + shoulder, edge), head, head + w + 0.26);
    wall(...span(half, edge), head + w + 0.26, top);
    for (const d of [-0.84, 0.84]) shaft(mass, f, u + d, sill, head, 0.1);
    for (const [a, b] of [[half, 4.85], [6.81, edge]]) band(...span(a, b), head - 0.12, head, 0.15, stone, back);
  }
  // The two blind lancets are set below a horizontal stone hood.
  for (const d of [-0.68, 0.68]) light(mass, f, x + d, 14.12, 15.76, 0.48, cornice, 0.06);
  band(x - 3.45, x + 3.45, 16.32, 16.52, 0.22, trim);
  band(x - 5.91, x + 5.91, 13.87, 14.12, 0.17, stone);
  // Recess the east door under the low return beside the turret.
  const end = x - edge, mid = end / 2;
  arcade(mass, rock, f, mid, mid, 0, 2.54, 1.29, 0.98);
  entranceDoors(mass, face(mass, point(0, -0.98), point(end, -0.98)), mid, 1.29, 2.54);
  wall(0, end, 4.19, top);
  for (const y of [4.21, 9.86, top - 0.32]) band(0, end, y, y + 0.24, 0.17, stone, back);
  for (const d of [-1.08, 0, 1.08]) light(mass, f, mid + d, 6.12, 8.14, 0.4, windows[0]);
}

// The cross gables are narrower than the nave. Carry sandstone coping
// up both rakes and continue the red tile courses across the intersection.
function gable(mass, rock, f, x, half, run, eave, rise) {
  const slice = (r, front, back) => f.rect(x - r, x + r, front, back);
  const peak = eave + rise;
  mass.loft(slice(half, 0, -run), slice(0.085, 0, -run), eave, peak, tile, { cap: true });
  rock.loft(slice(half, 0.052, -0.46), slice(0.09, 0.052, -0.46), eave, peak, granite, { soffit: true });
  f.band(x - 0.15, x + 0.15, peak - 0.04, peak + 0.16, 0.2, masonry[2], -run);
  round(mass, f, x, peak + 0.31, 0.29, 0.29, stone, true);
  round(mass, f, x, peak + 0.31, 0.14, 0.31, cornice, true);
  for (const s of [-1, 1]) {
    const rake = r => f.rect(x + s * r - 0.21, x + s * r + 0.21, 0.26, -0.52);
    mass.loft(rake(half), rake(0), eave, peak + 0.27, stone, { cap: true, soffit: true });
    for (let j = 1; j < 28; j++) {
      const r = s * (half - (half - 0.085) * j / 28), h = eave + rise * j / 28;
      f.band(x + r - 0.11, x + r + 0.11, h - 0.055, h + 0.035, -0.44, masonry[2], -run);
    }
  }
}

// Cut the passage out of each wall. The arch has a real soffit and
// returns into the shade of the porch, with no steps on the sidewalk.
function arcade(mass, rock, f, x, half, bottom, spring, r, depth) {
  const rim = Math.min(0.36, half - r - 0.02);
  for (const side of [-1, 1]) {
    const a = x + side * r, b = x + side * half;
    const left = Math.min(a, b), right = Math.max(a, b);
    if (bottom === 0) {
      rock.block(f.rect(left, right, 0.08, -depth), { top: spring, tone: granite, edges: false });
      for (const y of [0, 0.34, 1.9]) {
        f.band(left, right, y, y + (y ? 0.13 : 0.34), 0.12, y ? stone : cornice, -depth);
      }
    } else f.band(left, right, bottom, spring, 0.08, trim, -depth);
    const centre = a + side * 0.22;
    f.band(centre - 0.24, centre + 0.24, spring - 0.15, spring, 0.2, stone, -depth);
  }
  archHead(mass, rock, f, x, spring, r, rim, half, -depth, bottom === 0);
}

function turret(mass, rock, x, z, r, y, h, courses = []) {
  const circle = w => Array.from({ length: 12 }, (_, i) =>
    [x + w * Math.cos(i * Math.PI / 6), z + w * Math.sin(i * Math.PI / 6)]);
  rock.block(circle(r), { base: y, top: h, tone: granite, edges: false });
  for (const t of [y, h - 0.27]) mass.block(circle(r + 0.09), { base: t, top: t + 0.27, tone: stone, edges: false });
  for (const [base, top] of courses) {
    mass.block(circle(r + 0.08), { base, top, tone: stone, edges: false });
  }
  // Corbel the stone caps in courses. The lip of each ring stands
  // proud of the one below, including the four pinnacles at the belfry.
  const pitch = r * 2.62 / 6;
  for (let i = 0; i < 6; i++) {
    const radius = r * (1 - i / 6), base = h + pitch * i;
    mass.loft(circle(radius + 0.08), circle(radius - r / 6 + 0.025),
      base, base + pitch, stone, { soffit: true, cap: i === 5 });
  }
}

const porch = { x: -286.97, z: 256.4, w: 2.79, opening: 1.33 };

function naveFootprint(ring) {
  const { x, z, w } = porch;
  return [...ring.slice(0, 4), [x + w, z + w], [x + w, z - w], [x - w, z - w], ...ring.slice(5)];
}

// Retain just the three piers at ground level so walkers can turn
// from Boush onto Freemason through the arcade.
export function epworthWalls(ring) {
  const { x, z, w, opening } = porch;
  return [
    ...strips(naveFootprint(ring)),
    { minX: x - w, maxX: x - opening, minZ: z + opening, maxZ: z + w, name: 'wall' },
    { minX: x - w, maxX: x - w + 0.93, minZ: z - w, maxZ: z - opening, name: 'wall' },
    { minX: x + opening, maxX: x + w, minZ: z + w - 0.93, maxZ: z + w, name: 'wall' },
  ];
}

// Lay the granite shoulders and sandstone arch around a real opening.
// Carry the inner curve back to the glazing or through to the open
// bell chamber. Both materials share the same horizontal cuts.
function archHead(mass, rock, f, x, spring, radius, rim, half, back, entrance = false) {
  const outer = radius + rim;
  const section = (sign, a, b, front) => {
    const u = x + sign * a, v = x + sign * b;
    return f.rect(Math.min(u, v), Math.max(u, v), front, back);
  };
  const cuts = [];
  for (let i = 0; i <= 10; i++) cuts.push(radius * Math.sin(i * Math.PI / 20));
  for (let i = 1; i <= 4; i++) cuts.push(radius + rim * i / 4);
  const span = (r, h) => Math.sqrt(Math.max(0, r * r - h * h));
  for (const sign of [-1, 1]) {
    const stoneCut = h => section(sign, span(radius, h), Math.max(0.004, span(outer, h)), 0.135);
    const wallCut = h => section(sign, span(outer, h), half, 0);
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i];
      mass.loft(stoneCut(a), stoneCut(b), spring + a, spring + b, !entrance && i % 3 === 0 ? stone : trim);
      rock.loft(wallCut(a), wallCut(b), spring + a, spring + b, granite);
    }
  }
  if (!entrance) return;
  // The joints radiate from the spring line and turn into the soffit.
  // Leave a full stone at the crown, between the two central cuts.
  for (let j = 1; j < 15; j++) {
    const a = Math.PI * j / 15;
    const at = r => [x + r * Math.cos(a), spring + r * Math.sin(a)];
    bar(mass, f, ...at(radius), ...at(outer), 0.018, 0.144, FRONTAGE.roofs[1]);
    const [u, y] = at(radius - 0.006);
    f.band(u - 0.01, u + 0.01, y - 0.01, y + 0.01, 0.138, FRONTAGE.roofs[1], back);
  }
  const key = half => f.rect(x - half, x + half, 0.185, 0.11);
  mass.loft(key(radius * 0.1), key(outer * 0.101), spring + radius - 0.016,
    spring + outer + 0.04, stone, { cap: true, soffit: true });
}

// Both returns of the tower porch and the smaller entrance up Boush
// have paired timber leaves. Keep the threshold flat through the turn.
function entranceDoors(mass, f, x, half, spring) {
  const { band, panel } = f;
  round(mass, f, x, spring, half, 0.053, bronze);
  round(mass, f, x, spring, half - 0.095, 0.069, lancet);
  fanlight(mass, f, x, spring, half - 0.085, bronze, 0.123);
  band(x - half, x + half, 0, spring, 0.058, tires);
  band(x - half, x + half, 0, 0.037, 0.19, cornice);
  for (const side of [-1, 1]) {
    const u = x + side * half / 2, edge = x + side * half;
    const l = u - half / 2, r = u + half / 2;
    band(l + 0.012, r - 0.012, 0.04, spring - 0.045, 0.078, bronze, 0.05);
    band(edge - 0.065, edge + 0.065, 0.035, spring, 0.145, stone);
    for (const [a, b] of [[0.22, 0.81], [0.98, spring - 0.23]]) {
      band(l + 0.14, r - 0.14, a, b, 0.098, FRONTAGE.hotelGlass[0], 0.075);
      panel(l + 0.18, r - 0.18, a + 0.04, b - 0.04, tires, 0.105, bronze);
      panel(l + 0.22, r - 0.22, a + 0.08, b - 0.08, bronze, 0.112, FRONTAGE.hotelGlass[0]);
    }
    const pull = x + side * 0.089;
    band(pull - 0.021, pull + 0.021, 0.91, 1.27, 0.142, FRONTAGE.shop, 0.075);
  }
}

function shaft(mass, f, x, bottom, top, radius) {
  const ring = r => Array.from({ length: 10 }, (_, j) => {
    const a = j * Math.PI / 5;
    return f.point(x + r * Math.cos(a), 0.025 - r * Math.sin(a));
  });
  for (const [a, b, low, high, tone] of [[1.45, 1.45, bottom, bottom + 0.18, stone],
    [1.45, 1, bottom + 0.18, bottom + 0.34, trim], [1, 1, bottom + 0.34, top - 0.32, stone],
    [1, 1.5, top - 0.32, top - 0.12, trim], [1.5, 1.5, top - 0.12, top, stone]]) {
    mass.loft(ring(radius * a), ring(radius * b), low, high, tone, { cap: high === top });
  }
}

// The Boush gable stands forward of the narrow north entrance. The
// three arches share colonnettes, with a raised spring at the centre.
function westFront(mass, rock, f, centre, top) {
  const { point, rect, band, panel, length } = f;
  const left = 2 * porch.w, right = centre + 7.65;
  const wall = (a, b, base, h, d = 0) =>
    rock.block(rect(a, b, d, -1.47), { base, top: h, tone: granite, edges: false });
  const sill = 5.58;
  wall(left, right, 0, sill);
  const pitch = 3.54;
  for (const side of [-1, 0, 1]) {
    const x = centre + side * pitch, r = side ? 1.26 : 1.71, spring = side ? 8.22 : 9.67;
    // Split the shared pier on its centreline.
    const half = (pitch + (side ? -0.45 : 0.45)) / 2;
    const a = side === -1 ? left : x - half;
    const b = side === 1 ? right : x + half;
    // The two inner piers carry both neighbouring arches.
    wall(a, x - r, sill, spring);
    wall(x + r, b, sill, spring);
    archHead(mass, rock, f, x, spring, r, 0.28, half, -1.47, true);
    wall(x - half, x + half, spring + r + 0.28, top);
    if (side < 0) wall(a, x - half, spring, top);
    if (side > 0) wall(x + half, b, spring, top);
    panel(x - r, x + r, sill, spring, lancet, -0.42, windows[1]);
    round(mass, f, x, spring, r, -0.42, windows[1]);
    for (let i = -1; i <= 1; i++) {
      const offset = i * r / 2;
      panel(x + offset - 0.034, x + offset + 0.034, sill, spring + Math.sqrt(r * r - offset * offset), bronze, -0.37);
    }
    for (let y = spring; y > sill; y -= 0.97) panel(x - r, x + r, y - 0.07, y, bronze, -0.36);
    lowerWindows(f, x, side ? 1 : 2);
  }
  for (const d of [-5.06, -1.995, 1.995, 5.06]) {
    shaft(mass, f, centre + d, 1.09, 4.23, 0.17);
    shaft(mass, f, centre + d, 4.49, 8.22, 0.19);
    if (Math.abs(d) < 2) band(centre + d - 0.14, centre + d + 0.14, 8.22, 9.67, 0.12, trim, -0.23);
  }
  // The two low openings sit only below the central pair of sashes.
  // Break the granite footing at the jambs and splay it back at the sill.
  for (const [a, b] of [[left, centre - 1.04], [centre - 0.14, centre + 0.14], [centre + 1.04, right]]) {
    rock.block(rect(a, b, 0.18, -0.04), { top: 0.81, tone: granite, edges: false });
    rock.loft(rect(a, b, 0.18, -0.04), rect(a, b, 0.1, -0.04), 0.81, 0.93, granite);
  }
  for (const side of [-1, 1]) {
    const u = centre + side * 0.59;
    panel(u - 0.45, u + 0.45, 0, 0.93, tires, 0.02, recess);
    for (let j = -2; j <= 2; j++) {
      const t = u + 0.15 * j;
      band(t - 0.014, t + 0.014, 0, 0.93, 0.1, bronze, 0.06);
    }
  }
  for (const [y, h, tone] of [[0.93, 1.09, stone], [4.21, 4.49, trim], [5.39, sill, stone]]) {
    band(left, right, y, h, 0.18, tone, -0.52);
  }
  // Blind bull's-eye with a granite centre set behind the stone rim.
  round(mass, f, centre, 15.28, 1.61, 0.17, stone, true);
  round(mass, f, centre, 15.28, 1.31, 0.21, bronze, true);
  round(rock, f, centre, 15.28, 1.19, 0.25, granite, true);

  const entry = face(mass, point(right, -0.34), point(length, -0.34));
  const mid = entry.length / 2;
  arcade(mass, rock, entry, mid, mid, 0, 2.24, 1.03, 0.93);
  entranceDoors(mass, face(mass, entry.point(0, -0.93), entry.point(entry.length, -0.93)), mid, 1.03, 2.24);
  wall(right, length, 3.63, top, -0.34);
  for (const d of [-0.54, 0.54]) light(mass, entry, mid + d, 5.52, 8.36, 0.39, lancet);
  for (const y of [4.21, 9.42, top - 0.22]) entry.band(0, entry.length - 0.41, y, y + 0.22, 0.19, trim, -0.43);
}

function tower(mass, rock) {
  const { x, z, w, opening } = porch;
  const square = r => rect(x, z, r, r);
  const tier = (r, base, top, tone) => mass.block(square(r), { base, top, tone, edges: false, soffit: true });
  // Southwest entrance. The two passages meet under the tower.
  rock.block(square(w), { base: 4.12, top: 18.52, tone: granite, soffit: true });
  around(mass, square(w), (f, i) => {
    if (i < 2) return;
    arcade(mass, rock, f, w, 1.84, 0, 2.43, opening, 0.78);
    for (const a of [0, w + 1.84]) {
      rock.block(f.rect(a, a + w - 1.84, 0, -0.93), { top: 4.16, tone: granite, edges: false });
    }
    for (const d of [-opening - 0.22, opening + 0.22]) shaft(mass, f, w + d, 0, 2.43, 0.14);
    // Two square-headed lights below a single one with a blind arch.
    for (const [u, sill, head] of [[w - 0.54, 4.81, 6.34], [w + 0.54, 4.81, 6.34], [w, 7.62, 9.14]]) {
      f.panel(u - 0.46, u + 0.46, sill, head, bronze, 0.033);
      f.panel(u - 0.37, u + 0.37, sill + 0.07, head - 0.08, slate, 0.05, windows[1]);
      f.panel(u - 0.027, u + 0.027, sill, head, bronze, 0.062);
      f.panel(u - 0.4, u + 0.4, head - 0.49, head - 0.43, bronze, 0.066);
      for (const d of [-0.46, 0.46]) f.band(u + d - 0.08, u + d + 0.08, sill, head, 0.16, stone);
    }
    round(mass, f, w, 9.32, 0.72, 0.15, trim);
    round(rock, f, w, 9.32, 0.48, 0.17, granite);
    for (const [y, r] of [[4.64, 1.19], [6.34, 1.17], [7.45, 0.68], [9.14, 0.69]]) {
      f.band(w - r, w + r, y, y + 0.18, 0.21, trim);
    }
  });
  const courses = [4.13, 6.84, 10.79];
  for (const y of courses) tier(w + 0.12, y, y + 0.32, trim);
  turret(mass, rock, x - 2.38, z + 2.38, 0.56, 0, 18.94);
  tier(w + 0.15, 18.38, 18.91, stone);
  for (const y of [...courses, 18.38]) {
    const ring = Array.from({ length: 12 }, (_, i) =>
      [x - 2.38 + 0.69 * Math.cos(i * Math.PI / 6), z + 2.38 + 0.69 * Math.sin(i * Math.PI / 6)]);
    mass.block(ring, { base: y, top: y + 0.32, tone: trim, edges: false });
  }

  // The tall lower chamber is open across both axes. A central
  // shaft carries the paired heads inside each larger arch.
  const half = 2.54;
  around(mass, square(half), f => {
    for (const a of [0, half + 1.63]) {
      rock.block(f.rect(a, a + half - 1.63, 0, -0.72), { base: 18.91, top: 25.52, tone: granite });
    }
    archHead(mass, rock, f, half, 25.52, 1.63, 0.34, half, -0.72);
    const inner = face(mass, f.point(0, -0.23), f.point(half * 2, -0.23));
    for (const t of [half - 0.815, half + 0.815]) {
      archHead(mass, rock, inner, t, 24.55, 0.655, 0.15, 0.815, -0.41);
    }
    shaft(mass, inner, half, 18.91, 24.55, 0.17);
    for (const d of [-1.61, 1.61]) shaft(mass, f, half + d, 18.91, 25.52, 0.14);
    inner.band(half - 1.63, half + 1.63, 25.35, 25.54, 0.03, stone, -0.42);
    round(mass, inner, half, 26.15, 0.61, 0.08, stone, true);
    round(mass, inner, half, 26.15, 0.42, 0.13, slate, true);
  });
  // Cross beams and the flared bell break up the view through the
  // deep openings without sealing the chamber behind the shafts.
  for (const h of [20.12, 23.76]) {
    mass.block(rect(x, z, 1.96, 0.14), { base: h, top: h + 0.24, tone: bronze, soffit: true });
    mass.block(rect(x, z, 0.14, 1.96), { base: h, top: h + 0.24, tone: bronze, soffit: true });
  }
  const bell = r => Array.from({ length: 16 }, (_, i) =>
    [x + r * Math.cos(i * Math.PI / 8), z + r * Math.sin(i * Math.PI / 8)]);
  const profile = [[1.06, 21.58], [1.12, 21.73], [0.86, 21.96], [0.69, 22.41],
    [0.58, 23.16], [0.32, 23.39], [0.18, 23.42], [0.18, 23.82]];
  for (let i = 1; i < profile.length; i++) {
    const [r, y] = profile[i - 1], [s, h] = profile[i];
    mass.loft(bell(r), bell(s), y, h, bronze, { soffit: i === 1 });
  }
  tier(2.69, 27.48, 27.94, stone);
  // Step the upper arcade in behind the round corner shafts. The
  // four pointed caps finish below the projecting square eaves.
  around(mass, square(2.14), f => {
    for (const t of [1.07, 3.21]) arcade(mass, rock, f, t, 1.07, 27.94, 31.37, 0.76, 0.62);
    shaft(mass, f, 2.14, 27.94, 31.37, 0.21);
    f.band(0, f.length, 32.42, 32.68, 0.11, stone, -0.65);
  });
  for (const [a, b] of square(2.48)) {
    turret(mass, rock, a, b, 0.55, 18.82, 29.53, [[27.48, 27.94]]);
  }
  mass.loft(square(2.25), square(2.82), 32.65, 32.96, trim, { soffit: true });
  tier(2.82, 32.96, 33.25, stone);
  tier(2.99, 33.25, 33.49, bronze);
  // Overlap the red tile courses above the deep eave.
  for (let i = 0; i < 18; i++) {
    const y = 33.49 + i * 0.24, r = 3.03 - i * 2.96 / 18;
    mass.loft(square(r), square(r), y, y + 0.052, masonry[2], { soffit: i === 0 });
    mass.loft(square(r), square(r - 2.96 / 18), y + 0.052, y + 0.24, tile, { cap: i === 17 });
  }
  tier(0.07, 37.81, 39.21, patina);
  mass.block(rect(x, z, 0.47, 0.067), { base: 38.61, top: 38.74, tone: patina, edges: false });
}

// The original classroom range projects from the nave into the
// school court. Fold the low roof up under the main east-west pitch.
function classroomReturn(mass, f, top) {
  const { length: w, rect, band } = f;
  const pitch = w / 3;
  for (let j = 0; j < 3; j++) {
    const x = (j + 0.5) * pitch;
    lowerWindows(f, x, 2);
    light(mass, f, x, 5.61, 8.93, 1.34, lancet);
  }
  for (const y of [0.58, 4.21, 10.86, top - 0.29]) {
    band(0, w, y, y + 0.26, 0.22, y === 4.21 ? trim : stone);
  }
  const slope = t => rect(-0.23 + 3.3 * t, w + 5.08 - 3.5 * t, 0.29 - 8.27 * t, -8.24);
  mass.loft(slope(0), slope(1), top, top + 2.74, tile, { cap: true, soffit: true });
  for (let i = 1; i < 20; i++) {
    const t = i / 20, h = top + 2.74 * t;
    band(-0.23 + 3.3 * t, w + 5.08 - 3.5 * t, h - 0.03, h + 0.03,
      0.32 - 8.27 * t, masonry[2], -8.27 * t);
  }
}

// Virginia DHR 122-0178. The west front has three tall sanctuary
// lights and a blind bull's-eye. The roses face Freemason and the school.
export function epworth(mass, { ring, top }) {
  const rock = new Massing();
  const nave = naveFootprint(ring);
  const west = face(mass, ring[4], ring[5]), south = face(mass, ring[3], ring[4]);
  // Keep the mapped ground walls. Set the backing stone behind both
  // the sanctuary openings and the smaller recessed side entrance.
  const wx = 13.45, sx = 13.69, half = 8.77;
  rock.block([...nave.slice(0, 4), south.point(0, -1.12), south.point(sx + half, -1.12),
    south.point(sx + half), ...nave.slice(4, 6), west.point(2 * porch.w, -1.4),
    west.point(west.length, -1.4), ...nave.slice(8)], { top, tone: granite, roof: slate });
  const side = face(mass, ring[0], ring[1]);
  const north = face(mass, ring[5], ring[6]), nx = north.length / 2;
  // Stop the north courses inside the corner pier. The west door
  // sits back from the survey line and exposes their ends otherwise.
  for (const [f, l, r] of [[side, 0, side.length], [north, 0.72, north.length]]) {
    for (const y of [0.62, 1.09, 4.21, 6.87, 9.86]) {
      f.band(l, r, y, y + (y === 4.21 ? 0.32 : 0.17), 0.065, y === 4.21 ? trim : stone);
    }
    f.band(l, r, 0, 0.54, 0.12, recess);
  }
  // The return walls close the shaded passage inside the tower.
  for (const i of [4, 5]) {
    const f = face(mass, nave[i], nave[i + 1]);
    const mid = f.length / 2;
    entranceDoors(mass, f, mid, 1.1, 2.43);
    for (const side of [-1, 1]) {
      const u = mid + side * 1.27;
      shaft(mass, f, u, 0, 2.43, 0.12);
    }
    round(mass, f, mid, 2.43, 1.43, 0.028, trim);
    for (const y of [0.24, 1.9]) {
      f.band(0, mid - 1.17, y, y + 0.13, 0.09, stone);
      f.band(mid + 1.17, f.length, y, y + 0.13, 0.09, stone);
    }
  }
  tower(mass, rock);
  westFront(mass, rock, west, wx, top);
  gable(mass, rock, west, wx, 7.65, 35.58, top, 7.48);
  // The two arms meet the high west ridge separately. Terminating
  // both under that ridge avoids a tiled end wall over the court.
  gable(mass, rock, south, sx, half, wx + 0.1, top, 7.48);
  gable(mass, rock, north, nx, 7.56, west.length - wx + 0.1, top, 7.48);
  for (const x of [0.72, north.length - 0.72]) {
    rock.block(north.rect(x - 0.45, x + 0.45, 0.35, -0.4), { top, tone: granite });
    for (const y of [4.21, 9.86, top - 0.28]) north.band(x - 0.51, x + 0.51, y, y + 0.27, 0.43, trim);
  }
  southTransept(mass, rock, south, sx, half, top);
  northTransept(mass, north, nx);
  classroomReturn(mass, face(mass, ring[7], ring[8]), top);
  for (let j = 0; j < 6; j++) {
    const t = (j + 0.5) * side.length / 6;
    lowerWindows(side, t, 2);
    light(mass, side, t, 5.72, 8.77, 1.28, lancet);
  }
  const hall = face(mass, ring[1], ring[2]);
  lowerWindows(hall, 2.69, 2);
  light(mass, hall, 2.69, 5.84, 8.48, 1.36, windows[0]);
  const vestibule = face(mass, ring[2], ring[3]);
  for (const t of [1.24, 3.13]) light(mass, vestibule, t, 5.98, 8.03, 0.63, windows[0]);
  for (const f of [hall, vestibule, side]) f.band(0, f.length, top - 0.27, top, 0.28, trim);
  // A low tiled hip over the projecting bay. The eaves wrap both
  // exposed faces and the short ridge runs back into the main roof.
  const hip = t => rect(-256.78, 260.58 - 0.85 * t, 3.08 - 2.94 * t, 3.21 - 2.18 * t);
  mass.block(hip(0), { base: top, top: top + 0.18, tone: bronze, soffit: true, edges: false });
  for (let i = 0; i < 12; i++) {
    const y = top + 0.18 + i * 0.24;
    mass.loft(hip(i / 12), hip((i + 1.18) / 12), y, y + 0.24, tile, { cap: i === 11, soffit: true });
  }
  turret(mass, rock, -289.06, 234.74, 0.56, 0, top + 1.48,
    [[0.27, 0.47], [1.9, 2.03], [4.21, 4.53], [9.42, 9.64]]);
  turret(mass, rock, -260.19, 258.49, 0.82, 0, top + 1.48);

  // World-metre UVs keep the granite courses level across the gables,
  // nave, round turrets and each setback of the bell tower.
  const g = rock.geometry(), { position, normal } = g.attributes;
  const uv = new THREE.BufferAttribute(new Float32Array(position.count * 2), 2);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    if (Math.abs(normal.getY(i)) > 0.9) uv.setXY(i, x / 6, z / 4);
    else uv.setXY(i, (Math.abs(normal.getX(i)) > 0.7 ? z : x) / 6, y / 4);
  }
  return g.setAttribute('uv', uv);
}
