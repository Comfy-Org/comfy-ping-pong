import { FRONTAGE as t } from '../materials.js';
import { doors } from './NorthTrim.js';
import { studioSpan } from './StudioTerrace.js';
import { gardenPlanting } from './StudioGarden.js';
import { brickFace, face, lights } from './StreetFront.js';
import { topLight } from './Yarmouth.js';

const darkBrick = t.windows[3];

// Keep the steel grids on their original centres around the angled
// workshop. Only the walls step back, leaving the roof edge continuous.
export function kilnOutline(mass, glass, bricks, ring, top, tone) {
  const outline = [], sill = 1.58, head = top - 0.7, depth = 0.34;
  for (let i = 0; i < 7; i++) {
    const f = face(mass, ring[i], ring[i + 1]);
    const { length: w, point, band } = f;
    const back = face(mass, point(0, -depth), point(w, -depth));
    const count = Math.max(1, Math.round(w / 4.8)), pitch = w / count;
    const span = Math.min(3.96, pitch - 0.71);
    outline.push(ring[i]);
    f.panel(0, w, 0, 0.32, t.bronze, 0.042, t.cornice);
    band(0, w, top - 0.23, top - 0.12, 0.19, t.cornice);
    band(0, w, top - 0.12, top + 0.04, 0.26, t.precast, -0.18);
    // The brick texture runs from the right corner. Keep the courses
    // aligned over the heads and below the sills, including short piers.
    const pier = (l, r) => brickFace(bricks, point(l), point(r), top, tone, 0, { offset: w - r });
    let start = 0;
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * pitch, l = x - span / 2, r = x + span / 2;
      const a = point(l), b = point(l, -depth), c = point(r, -depth), d = point(r);
      outline.push(a, b, c, d);
      pier(start, l);
      start = r;
      if (j) band(j * pitch - 0.16, j * pitch + 0.16, 0.29, top - 0.34, 0.128, tone);
      band(l, r, 0, sill - 0.15, 0, tone, -depth);
      band(l, r, head, top, 0, tone, -depth);
      brickFace(bricks, a, d, sill - 0.15, tone, 0, { offset: w - r });
      brickFace(bricks, a, d, top, tone, head, { offset: w - r, rise: head });
      for (const [p, q] of [[a, b], [c, d]]) {
        brickFace(bricks, p, q, head, tone, sill, { rise: sill });
      }
      // A sloped stone cap drains over the projecting drip edge.
      const cap = z => f.rect(l - 0.14, r + 0.14, z, -depth);
      band(l - 0.14, r + 0.14, sill - 0.15, sill - 0.052, 0.235, t.precast, -depth);
      mass.loft(cap(0.235), cap(-0.21), sill - 0.052, sill, t.precast, { cap: true });
      band(l - 0.1, r + 0.1, sill - 0.21, sill - 0.15, 0.14, t.masonry[2]);
      band(l - 0.17, r + 0.17, head, head + 0.22, 0.142, t.stationBrick);
      band(l - 0.21, r + 0.21, head + 0.22, head + 0.294, 0.208, t.cornice);
      kilnWindow(mass, glass, back, x, span, sill, head, j);
    }
    pier(start, w);
  }
  return outline.concat(ring.slice(7));
}

// The high vents pivot at the head. A pair of short steel stays
// reaches from the fixed jambs to the bottom of each tipped sash.
function kilnWindow(mass, glass, f, x, span, sill, head, index) {
  const { band, panel } = f;
  const l = x - span / 2, r = x + span / 2, rail = head - 0.78;
  const panes = Math.round(span), pitch = span / panes;
  lights(glass, f, l, r, sill, head, panes, t.slate, index);
  for (let j = 0; j <= panes; j++) {
    const u = l + j * pitch;
    band(u - 0.042, u + 0.042, sill, head, 0.149, t.slate);
    if (j === panes) continue;
    const mid = u + pitch / 2;
    if (j === Math.floor((panes - 1) / 2) && index % 2 === 0) {
      panel(u + 0.038, u + pitch - 0.038, rail, head - 0.05, t.tires, 0.083);
      const half = pitch / 2 - 0.052;
      topLight(mass, f, mid, half, rail, head);
      for (const side of [-1, 1]) {
        const hinge = mid + side * half;
        const stay = d => f.rect(hinge - 0.015, hinge + 0.015, d, d - 0.036);
        mass.loft(stay(0.329), stay(0.129), rail + 0.11, rail + 0.36, t.silver);
      }
    } else panel(mid - 0.018, mid + 0.018, rail, head, t.slate, 0.109);
  }
  band(l, r, rail, rail + 0.085, 0.169, t.slate);
  for (let j = 1; j <= 2; j++) {
    const y = sill + (rail - sill) * j / 3;
    panel(l, r, y - 0.028, y + 0.028, t.slate, 0.113);
  }
}

// The original studio on Duke has a broad, low concrete hood. Its
// pyramidal light sits on the hood, below the high slits in the hall.
function rooflight(mass, glass, { rect, band }, x) {
  const rim = 4.07, peak = 5.76, centre = 1.66;
  const curb = (w, d) => rect(x - w, x + w, centre + d, centre - d);
  band(x - 4.66, x + 4.66, 3.93, 4.014, 3.15, t.slate, 0.17);
  mass.loft(curb(4.64, 1.47), curb(4.54, 1.40), 4.014, rim, t.silver, { cap: true });
  glass.loft(curb(4.53, 1.39), curb(0.14, 0.11), rim, peak, t.sky);

  // Eight bays along each long slope and four on each end. Narrow
  // the bars as they meet the cap, keeping the hip bars continuous.
  const foot = (u, v, r) => rect(x + u - r, x + u + r, centre + v + r, centre + v - r);
  for (const s of [-1, 1]) {
    for (let j = -4; j <= 4; j++) {
      const hip = Math.abs(j) === 4;
      mass.loft(foot(j * 4.53 / 4, s * 1.39, hip ? 0.048 : 0.032),
        foot(j * 0.14 / 4, s * 0.11, hip ? 0.032 : 0.012), rim, peak, hip || !j ? t.slate : t.windows[2]);
    }
    for (let j = -1; j <= 1; j++) {
      mass.loft(foot(s * 4.53, j * 1.39 / 2, 0.039), foot(s * 0.14, j * 0.11 / 2, 0.018),
        rim, peak, t.slate);
    }
  }
  // A pressure cap follows the same section on all four slopes.
  const section = p => curb(4.53 - 4.39 * p + 0.022, 1.39 - 1.28 * p + 0.022);
  mass.loft(section(0.37), section(0.391), rim + (peak - rim) * 0.37, rim + (peak - rim) * 0.391, t.slate);
  mass.loft(curb(0.218, 0.19), curb(0.151, 0.123), peak - 0.01, peak + 0.083, t.slate, { cap: true });
}

// Individual cast units sit on a recessed toe. Leave the middle open
// for the existing entrance and stop both beds inside the canopy line.
function dukePlanter(mass, { point, band, rect }, l, r) {
  const n = Math.round((r - l) / 1.48), pitch = (r - l) / n;
  band(l + 0.065, r - 0.065, 0, 0.096, 0.80, t.slate, 0.13);
  band(l + 0.025, r - 0.025, 0.096, 0.436, 0.844, t.roofs[1], 0.08);
  for (let j = 0; j < n; j++) {
    const a = l + j * pitch + 0.009, b = l + (j + 1) * pitch - 0.009;
    band(a, b, 0.096, 0.431, 0.87, t.cornice, 0.06);
    mass.loft(rect(a, b, 0.91, 0.047), rect(a + 0.012, b - 0.012, 0.892, 0.065),
      0.431, 0.49, t.precast, { cap: true, soffit: true });
  }
  band(l + 0.124, r - 0.124, 0.49, 0.506, 0.782, t.bronze, 0.139);
  gardenPlanting(mass, point, l + 0.126, r - 0.126, 0.14, 0.78, 0.506, 0.46);
}

// Pick up the four glazed panels in the paving joints. Finish the
// landing before the through sidewalk, with the grate between the jambs.
function dukeLanding({ band }, x) {
  band(x - 2, x + 2, 0, 0.012, 2.46, t.cornice);
  for (let i = -2; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      const d = 1.23 * j;
      band(x + i + 0.009, x + i + 0.991, 0.012, 0.02, d + 1.221, t.paint[0], d + 0.009);
    }
  }
  band(x - 1, x + 1, 0.02, 0.058, 0.163, t.silver);
  band(x - 0.98, x + 0.98, 0.02, 0.026, 1.18, t.slate, 0.163);
  for (let i = 0; i < 12; i++) {
    const d = 0.24 + 0.082 * i;
    band(x - 0.936, x + 0.936, 0.026, 0.031, d, t.roofs[1], d - 0.044);
  }
}

// Deep reveals on the pale wall, with two lights on the outside
// and a closer group of four towards the courtyard.
function clerestory({ band, panel, length: w }, h, slots) {
  let start = 0;
  for (const x of slots) {
    band(start, x - 0.15, 3.93, h, 0.19, t.lintel);
    band(x - 0.15, x + 0.15, 3.93, 4.51, 0.19, t.lintel);
    band(x - 0.15, x + 0.15, 5.85, h, 0.19, t.lintel);
    panel(x - 0.15, x + 0.15, 4.51, 5.85, t.tires, 0.039, t.glass);
    start = x + 0.15;
  }
  band(start, w, 3.93, h, 0.19, t.lintel);
  for (let i = 1; i < w / 1.22; i++) {
    const x = i * 1.22;
    if (slots.every(u => Math.abs(x - u) > 0.19)) panel(x - 0.01, x + 0.01, 3.93, h, t.precast, 0.199);
  }
  band(0, w, h, h + 0.08, 0.23, t.silver, -0.12);
}

function hood({ panel, band }, l, r, depth) {
  band(l, r, 3.09, 3.19, depth - 0.055, t.cornice);
  band(l, r, 3.19, 3.86, depth, t.lintel);
  band(l, r, 3.86, 3.93, depth + 0.035, t.paint[0]);
  const n = Math.ceil((r - l) / 3.8);
  // The joints in the concrete face continue across the soffit.
  // A recessed strip runs behind the lip, outside the light housings.
  band(l, r, 3.068, 3.09, depth - 0.137, t.slate, depth - 0.193);
  for (let j = 0; j < n; j++) {
    const x = l + (r - l) * (j + 0.5) / n;
    const light = depth * 0.63;
    band(x - 0.16, x + 0.16, 3.055, 3.09, light + 0.16, t.slate, light - 0.16);
    band(x - 0.12, x + 0.12, 3.04, 3.055, light + 0.12, t.shop, light - 0.12);
    panel(x - 0.012, x + 0.012, 3.19, 3.86, t.precast, depth + 0.009);
    band(x - 0.016, x + 0.016, 3.078, 3.09, light - 0.16, t.slate, 0.24);
    band(x - 0.016, x + 0.016, 3.078, 3.09, depth - 0.193, t.slate, light + 0.16);
  }
}

function storefront(glass, f, l, r, entrance = false) {
  const { band, panel } = f;
  const n = entrance ? 4 : Math.round((r - l) / 1.38);
  const pitch = (r - l) / n;
  lights(glass, f, l, r, entrance ? 0.06 : 0.37, 3.08, n, t.tires);
  for (let i = 1; i < n; i++) {
    const x = l + i * pitch;
    band(x - 0.034, x + 0.034, entrance ? 0.06 : 0.37, 3.09, 0.121, t.slate);
  }
  panel(l, r, 2.35, 2.43, t.slate, 0.129);
  if (!entrance) {
    band(l, r, 0.23, 0.37, 0.163, t.precast);
    return;
  }
  const x = (l + r) / 2;
  doors(f, x, pitch, t.slate, 2.35);
  // Full-height sidelights flank the entrance and the glazed link.
  // Carry the rails through both, leaving the pulls proud of the glass.
  for (const s of [-1, 1]) {
    const u = x + s * pitch * 1.5, leaf = x + s * pitch / 2;
    const a = u - pitch / 2, b = u + pitch / 2;
    band(a, b, 0.06, 0.286, 0.139, t.slate);
    panel(a + 0.074, b - 0.074, 0.115, 0.236, t.recess, 0.15);
    band(a, b, 0.962, 1.033, 0.131, t.slate);
    band(leaf - pitch * 0.446, leaf + pitch * 0.446, 0.962, 1.033, 0.126, t.slate);
    panel(leaf - pitch * 0.43, leaf + pitch * 0.43, 0.107, 0.274, t.silver, 0.13);
    const end = x + s * (pitch * 2 - 0.046);
    band(end - 0.047, end + 0.047, 0.06, 3.09, 0.148, t.tires);
  }
}

// Edges run from the short north return around the street front
// and into the cut between the two studios. Keep the piers against
// the wall and carry only the overhead slab out over the pavement.
export function originalStudio(mass, glass, bricks, f, i, h) {
  const { band, panel, length: w } = f;
  const street = i === 9, court = i === 10;
  panel(0, w, 0, 3.09, t.cornice, 0.026, t.recess);
  if (i === 11) {
    // The darker glazed link closes the far end of the court.
    band(0, w, 3.09, 3.32, 1.51, t.silver);
    brickFace(bricks, f.point(0), f.point(w), h, darkBrick, 3.32);
    for (let j = 1; j < 6; j++) {
      const x = w * j / 6;
      panel(x - 0.018, x + 0.018, 3.32, h, t.tires, 0.037);
    }
    band(0, w, h, h + 0.08, 0.18, t.silver);
    storefront(glass, f, 0.08, w / 2 - 0.09, true);
    storefront(glass, f, w / 2 + 0.09, w - 0.08);
    return;
  }
  if (street) {
    hood(f, -1.24, w + 1.24, 3.36);
    clerestory(f, h, [5.4, 6.62, 18.9, 20.42, 21.94, 23.46]);
    rooflight(mass, glass, f, 12.73);
    dukePlanter(mass, f, 0.38, 5.88);
    dukePlanter(mass, f, 11.22, w - 0.55);
    dukeLanding(f, 8.56);
    storefront(glass, f, 0.42, 6.18);
    storefront(glass, f, 6.56, 10.56, true);
    band(10.56, 16.79, 0.1, 3.09, 0.16, t.paint[0]);
    band(10.56, 16.79, 0.04, 0.193, 0.175, t.slate);
    band(10.56, 16.79, 2.987, 3.09, 0.219, t.precast);
    for (let j = 1; j < 8; j++) {
      const x = 10.56 + j * 6.23 / 8;
      panel(x - 0.012, x + 0.012, 0.1, 3.09, t.precast, 0.172);
    }
    storefront(glass, f, 17.19, w - 0.42);
    for (const x of [0.21, 6.37, 16.99, w - 0.21]) band(x - 0.21, x + 0.21, 0, 3.09, 0.23, t.lintel);
  } else {
    hood(f, -0.025, w + 0.025, 1.24);
    clerestory(f, h, court ? [2.2, 3.72, 5.24] : []);
    const bays = court ? 3 : 1;
    for (let j = 0; j < bays; j++) {
      const x = j * w / bays;
      band(x, x + 0.34, 0, 3.09, 0.21, t.lintel);
      storefront(glass, f, x + 0.34, x + w / bays - 0.13);
    }
    band(w - 0.13, w, 0, 3.09, 0.21, t.lintel);
  }
}

// Dark brick piers interrupt the two horizontal runs of glazing on
// Duke. Leave the projecting pale belts continuous in front of them.
export function studioPiers(bricks, { band, point, length: w }) {
  const bay = w / Math.round(w / 4.7);
  const span = studioSpan(w, 2)[1] - 2.6;
  const pane = span / Math.round(span / 1.48);
  function pier(l, r, base, top, depth) {
    band(l, r, base, top, depth, t.slate);
    brickFace(bricks, point(l, depth), point(r, depth), top, darkBrick, base);
  }
  pier(0, bay / 2 - 1.73, 0.34, 3.21, 0.17);
  pier(bay, 2 * bay, 0.34, 3.21, 0.17);
  pier(3.5 * bay + 1.73, 4.5 * bay - 1.73, 0.34, 3.21, 0.17);
  pier(2.6 + pane, 2.6 + 5 * pane, 3.89, 6.64, 0.4);
  pier(2.6 + 10 * pane, 2.6 + 11 * pane, 3.89, 6.64, 0.4);
}

// At the garden end a taller brick bay wraps the corner. Cut the two
// curtain walls back to its jambs, using the last two bays of each run.
export function gardenTower(mass, bricks, glass, garden, side, top) {
  const corner = side.point(0);
  const a = garden.point(garden.length * 8 / 10), b = side.point(side.length * 2 / 9);
  const inner = a.map((v, i) => v + b[i] - corner[i]);
  const cap = top + 1.35;
  // The corner walls screen a small open equipment well. Keep its
  // coping on the two surveyed axes, including the skew inner bend.
  const well = [a, corner, b, inner];
  mass.block(well, { base: top, top: top + 0.21, tone: t.recess, roof: t.roofs[1], edges: false });
  for (let i = 0; i < well.length; i++) {
    const rim = face(mass, well[i], well[(i + 1) % well.length]);
    rim.band(0, rim.length, top + 0.19, cap, 0, t.recess, -0.25);
    rim.band(-0.032, rim.length + 0.032, cap, cap + 0.09, 0.084, t.roofs[2], -0.28);
  }
  const deck = face(mass, a, corner);
  for (const x of [2.12, 4.53, 6.94]) {
    deck.band(x - 0.94, x + 0.94, top + 0.21, top + 1.49, -4.21, t.roofs[1], -7.46);
    deck.band(x - 0.98, x + 0.98, top + 1.49, top + 1.61, -4.17, t.silver, -7.5);
    for (const d of [-5.04, -6.63]) {
      deck.band(x - 0.59, x + 0.59, top + 1.61, top + 1.68, d + 0.59, t.slate, d - 0.59);
    }
  }
  for (const f of [face(mass, a, corner), face(mass, corner, b)]) {
    const { band, panel, point, length: w } = f;
    brickFace(bricks, point(0), point(w), cap, darkBrick);
    band(0, w, 0, 0.25, 0.095, t.slate);
    const x = w / 2;
    storefront(glass, f, x - 2.16, x + 2.16);
    band(x - 2.41, x + 2.41, 3.09, 3.26, 0.82, t.slate);
    band(x - 2.44, x + 2.44, 3.26, 3.32, 0.85, t.silver);
    // The short sun hoods return around the garden corner. Keep the
    // outriggers on the brick jambs and the sill above them continuous.
    for (const sign of [-1, 1]) {
      const u = x + sign * 1.94;
      const stay = d => f.rect(u - 0.025, u + 0.025, d, d - 0.056);
      mass.loft(stay(0.769), stay(0.12), 3.32, 3.92, t.slate);
      band(u - 0.075, u + 0.075, 3.842, 4.001, 0.136, t.silver);
      band(u - 0.057, u + 0.057, 3.032, 3.09, 0.813, t.slate);
    }
    lights(glass, f, x - 1.42, x + 1.42, 4.24, 7.08, 2, t.tires, 2);
    band(x - 1.53, x + 1.53, 4.13, 4.24, 0.34, t.slate);
    band(x - 1.53, x + 1.53, 7.08, 7.19, 0.34, t.slate);
    for (const u of [x - 1.47, x + 1.47]) band(u - 0.06, u + 0.06, 4.24, 7.08, 0.34, t.slate);
    panel(x - 0.044, x + 0.044, 4.24, 7.08, t.tires, 0.108);
  }
  return { garden: a, side: b };
}
