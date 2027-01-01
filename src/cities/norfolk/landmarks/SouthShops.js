import { FRONTAGE as t, leafTints } from '../materials.js';
import { plan } from '../plan.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { edgeFrame } from '../frame.js';
import { rainPipe } from './SouthRows.js';
import { factoryLight } from './BoulevardTrim.js';
import { curvedBands } from './BoulevardShops.js';
import { brickPanel, roofSheets } from './parts.js';
import { bar, doors, roundel } from './NorthTrim.js';
import { brickFace, face, lights } from './StreetFront.js';

// On the rounded shop the projecting green course steps around the
// entire corner, including the short segments between display windows.
export function curvedCourse({ length: w, band, panel }, display) {
  band(0, w, 3.71, 3.79, 0.369, t.silver);
  band(0, w, 4.01, 4.11, 0.395, t.lintel);
  if (display) return;
  // Cast stone above the curved glazing replaces the flat backing
  // colour on the short facets. Both courses turn at each joint.
  if (w < 2.45) {
    band(0, w, 4.11, 4.37, 0.085, t.precast);
    band(0, w, 4.389, 4.72, 0.085, t.precast);
  }
  for (const h of [0.66, 0.87, 1.08]) band(0, w, h, h + 0.046, 0.056, t.cornice);
  panel(0, w, 0.39, 0.54, t.precast, 0.044);
}

// The low shop on Moseley has less space between the walk and the
// cornice. Keep the underside of its door lights above the approach
// and measure the brick recess and transom from the same moulding.
export const shopHeight = top => Math.max(3.16, Math.min(3.54, top - 0.86));

// The transom stays in the street plane above the angled sidelights.
// Close the cut in the brickwork at the head and the landing only.
function shopRecess(mass, bricks, { edge, point, x }, top, tone, half, jamb, depth, head = shopHeight(top) - 0.69) {
  const l = x - half, r = x + half;
  const a = point(l), b = point(x - jamb, -depth);
  const c = point(x + jamb, -depth), d = point(r);
  const cut = [a, d, c, b];
  mass.block(cut, { base: head, top, tone, edges: false, soffit: true });
  brickFace(bricks, a, d, top, tone, head, { offset: l, rise: head });
  mass.block(cut, { base: 0, top: 0.023, tone: t.precast, roof: t.precast, edges: false });
  return { edge, l, r, head, cut, returns: [a, b, c, d] };
}

// Centre the paired doors on the concrete landing. Wrap the display
// plinths, rails and glazing around both angled returns.
export function workshopEntry(mass, glass, bricks, layout, top, tone, frame = t.slate) {
  const depth = layout.entryDepth ?? 1.36, jamb = 1.06;
  const opening = shopRecess(mass, bricks, layout, top, tone, layout.pitch / 2 - 0.26, jamb, depth);
  const { head, cut, returns: [a, b, c, d] } = opening;
  const rail = Math.min(2.29, head - 0.19);
  const mouth = face(mass, a, d), back = face(mass, b, c);
  mass.block(cut, { base: head - 0.08, top: head, tone: frame, edges: false, soffit: true });
  for (const [p, q] of [[a, b], [c, d]]) {
    const f = face(mass, p, q), w = f.length;
    f.band(0, w, 0.023, 0.46, 0.11, frame);
    f.panel(0.09, w - 0.09, 0.1, 0.39, t.recess, 0.126);
    f.band(0, w, 0.46, 0.53, 0.16, t.precast);
    const panes = w > 2.4 ? 2 : 1;
    lights(glass, f, 0, w, 0.53, head - 0.08, panes, frame, layout.edge);
    if (panes === 2) f.band(w / 2 - 0.039, w / 2 + 0.039, 0.53, head - 0.08, 0.135, frame);
    for (const x of [0.045, w - 0.045]) f.band(x - 0.045, x + 0.045, 0.53, head - 0.08, 0.137, frame);
    for (const y of [0.962, rail]) f.band(0, w, y, y + 0.085, 0.131, frame);
  }
  lights(glass, back, 0, 2 * jamb, 0.055, head - 0.08, 2, frame, layout.edge);
  doors(back, jamb, 0.97, frame, rail);
  back.band(0, 2 * jamb, 0.023, 0.055, 0.213, t.silver);
  for (const s of [-1, 1]) {
    hoodBracket(mass, mouth, s < 0 ? 0 : mouth.length, frame, 2.85 - head);
    const x = jamb + s * 0.485;
    doorTrim(back, x, frame);
    back.band(x - 0.27, x + 0.27, head - 0.103, head - 0.08, 0.86, t.shop, 0.68);
    // Continue the two joints in the forecourt’s three paving slabs.
    const joint = jamb + s * 3.86 / 6;
    back.band(joint - 0.009, joint + 0.009, 0.023, 0.026, depth, t.cornice, 0.213);
  }
  return { ...opening, depth };
}

// The shallow display recesses stop at the same head as the deeper
// doorway. Leave the transom and the awning stays on the brick line.
export function boulevardDisplays(mass, glass, bricks, layout, top, tone, depth = 0.43, door = null) {
  const { point, start, end, pitch, edge } = layout;
  const count = Math.round((end - start) / pitch), half = pitch / 2 - 0.26;
  const head = shopHeight(top) - 0.69, displayRail = Math.min(2.354, head - 0.427);
  const returns = [];
  const front = face(mass, point(start), point(end));
  const back = face(mass, point(start, -depth), point(end, -depth));
  // Key the short piers to the uninterrupted courses over the glass.
  for (let j = 0; j <= count; j++) {
    const a = Math.max(start, start + j * pitch - 0.26), b = Math.min(end, start + j * pitch + 0.26);
    brickFace(bricks, point(a), point(b), top, tone, 0, { offset: a });
  }
  for (let j = 0; j < count; j++) {
    const x = (j + 0.5) * pitch, l = x - half, r = x + half;
    if (layout.x != null && j === Math.floor(count / 2)) {
      if (door) {
        returns.push(...door.returns);
        continue;
      }
      const entrance = workshopEntry(mass, glass, bricks, layout, top, tone, t.bronze);
      returns.push(...entrance.returns);
      // A thin metal border on the flush landing meets the two
      // edges of the existing concrete approach.
      for (const side of [-1, 1]) {
        const u = x + side * 1.09;
        front.band(u - 0.027, u + 0.027, 0.023, 0.028, 0, t.bronze, 0.14 - entrance.depth);
      }
      front.band(x - 1.06, x + 1.06, 0.023, 0.028, -0.16, t.bronze, -0.214);
      continue;
    }
    const bay = shopRecess(mass, bricks, { edge, point, x: start + x }, top, tone, half, half, depth, head);
    returns.push(...bay.returns);
    front.band(l, r, 0.023, 0.51, 0, t.bronze, -depth);
    // Each stone falls away from the bronze stops. Put the joints
    // below the mullions and return the course into both jambs.
    for (let k = 0; k < 3; k++) {
      const a = l + k * (r - l) / 3, b = l + (k + 1) * (r - l) / 3;
      const slab = d => front.rect(a + 0.009, b - 0.009, d, -depth);
      front.band(a + 0.009, b - 0.009, 0.38, 0.536, 0.19, t.lintel, -depth);
      mass.loft(slab(0.19), slab(0.14 - depth), 0.536, 0.593, t.lintel, { cap: true });
    }
    for (const u of [l, r]) back.band(u - 0.05, u + 0.05, 0.57, bay.head, 0.148, t.bronze);
    back.band(l, r, displayRail - 0.074, displayRail, 0.131, t.bronze);
    front.band(l, r, bay.head - 0.075, bay.head, 0.056, t.bronze, -depth);
  }
  return { edge, returns, displayWall: back, displayRail, head };
}

// Carry the two rounded corners up into a low clerestory. The long
// straight run faces the parking court. Keep the two back corners
// square, inside the narrower service wing on the mapped plan.
function roundedRoof(mass, glass, decks, front, base) {
  const { point, length } = front;
  const radius = 2.28, left = 2.28, right = length - 1.42, rear = 11.54;
  const arc = (x, start) => Array.from({ length: 6 }, (_, i) => {
    const a = start + i * Math.PI / 10;
    return point(x + radius * Math.sin(a), -1.74 - radius * (1 - Math.cos(a)));
  });
  const ring = [
    ...arc(left + radius, -Math.PI / 2), ...arc(right - radius, 0),
    point(right, -rear), point(left, -rear),
  ];
  const sill = base + 0.32, head = sill + 1.16, roof = head + 0.21;
  mass.block(ring, { base, top: roof, tone: t.precast, edges: false });
  const runs = ring.map((a, i) => ({ wall: face(mass, a, ring[(i + 1) % ring.length]) }));
  runs.forEach(({ wall }, i) => {
    const w = wall.length, band = curvedBands(mass, runs, i);
    // One continuous strip of glass with a narrow upper hopper. Use
    // mitres on the sill and both lips so the fascia turns without gaps.
    const count = Math.max(1, Math.round(w / 1.06));
    lights(glass, wall, 0, w, sill, head, count, t.bronze, i);
    band(0, w, base + 0.02, sill - 0.1, 0.08, t.patina);
    band(0, w, sill - 0.1, sill + 0.026, 0.19, t.lintel);
    band(0, w, head - 0.38, head - 0.331, 0.096, t.patina);
    band(0, w, head - 0.028, head + 0.067, 0.158, t.patina);
    band(0, w, head + 0.067, roof + 0.26, 0.24, t.lintel, -0.17);
    band(0, w, roof + 0.26, roof + 0.343, 0.292, t.patina, -0.21);
    for (let j = 0; j < count; j++) {
      const u = j * w / count;
      wall.band(u - 0.029, u + 0.029, sill, head, 0.127, t.bronze);
    }
  });

  // Fall to the straight back edge below the coping. Two short rows
  // of overlapping blades shelter the vents on the low side.
  roofSheets(decks, ring, roof + 0.03, ring.length - 2, 0.94, 0.018);
  for (const x of [left + 3.4, right - 3.4]) {
    const y = roof + 0.17;
    front.band(x - 1.54, x + 1.54, roof, y, -8.42, t.slate, -9.84);
    front.band(x - 1.45, x + 1.45, y, y + 0.29, -8.53, t.recess, -9.73);
    for (let j = 0; j < 6; j++) {
      const blade = d => front.rect(x - 1.47, x + 1.47, d, d - 0.063);
      const d = -8.48 - 0.203 * j;
      mass.loft(blade(d), blade(d - 0.22), y + 0.29, y + 0.41, t.silver, { cap: true });
    }
    for (const u of [x - 1.48, x, x + 1.48]) front.band(u - 0.044, u + 0.044, y, y + 0.425, -8.46, t.slate, -9.8);
  }
}

// Return the paving around the glass block. The lane pinches against
// the left corner, so taper the last stones before the tightest bend.
// Each pair is a wall vertex and its kerb station in the front frame.
function roundedApron(mass, ring, { point, x, end, band }) {
  const left = [
    [12, -1.91, -1.08], [13, -1.81, -0.29], [14, -1.59, 0.51],
    [15, -1.16, 1.22], [16, -0.53, 1.72], [null, 0.24, 1.9],
  ];
  const right = [
    [null, end - 0.24, 1.9], [17, end + 0.67, 1.78], [18, end + 1.59, 1.45],
    [19, end + 2.43, 0.9], [20, end + 3.05, 0.18], [21, end + 3.49, -0.84],
    [0, end + 3.68, -2.32],
  ];
  for (const turn of [left, right]) {
    const stations = turn.map(([i, u, d]) => {
      const at = edgeFrame(point(u, d), i == null ? point(u) : ring[i]);
      return { inner: at.point(at.length), curb: at.point };
    });
    for (let j = 1; j < stations.length; j++) {
      const a = stations[j - 1], b = stations[j];
      const inner = edgeFrame(a.inner, b.inner), outer = edgeFrame(a.curb(0.18), b.curb(0.18));
      yardFlags(mass, u => inner.point(u * inner.length), u => outer.point(u * outer.length), 1);
    }
    const curbs = stations.map(s => s.curb);
    if (turn === left) curbs.push(d => point(x - 1.34, 1.9 - d));
    else curbs.unshift(d => point(x + 1.34, 1.9 - d));
    sidewalkCurb(mass, curbs, 0.18);
  }

  // Match the brick apron and the clear strip through the parking
  // court in SouthCorners. Drop the kerb before the terrazzo landing.
  for (const [a, b] of [[0.24, x - 1.34], [x + 1.34, end - 0.24]]) {
    band(a, b, 0, 0.016, 1.72, t.bronze, 1.67);
  }
  yardFlags(mass, u => point(x + (u - 0.5) * 2.96), u => point(x + (u - 0.5) * 2.18, 1.9), 3, 2);
  yardDrain(band, x - 1.09, x + 1.09, 1.9);
}

// Set the display glass back on all three straight runs. Leave the
// glass-block corners and the leaded transoms on the original line.
export function roundedShop(mass, glass, bricks, decks, ring, layouts, top, tone) {
  const [main] = layouts;
  const front = face(mass, main.point(0), main.point(main.end));
  const door = roundedEntry(mass, glass, bricks, main, top, tone);
  const cuts = {}, displays = {};
  for (const layout of layouts) {
    const display = boulevardDisplays(mass, glass, bricks, layout, top, tone, 0.48, door);
    cuts[layout.edge] = display.returns;
    displays[layout.edge] = display;
  }
  roundedRoof(mass, glass, decks, front, top);
  roundedApron(mass, ring, { ...front, x: main.x, end: main.end });
  return { ...door, cuts, displays };
}

// Keep the rounded shop's stepped crown and leaded transom above
// the fluted jambs and terrazzo inlay.
function roundedEntry(mass, glass, bricks, layout, top, tone) {
  const opening = shopRecess(mass, bricks, layout, top, tone, 1.48, 1.09, 1.32);
  const { edge, head, cut, returns: [a, b, c, d] } = opening;
  const mouth = face(mass, a, d), back = face(mass, b, c);
  mass.block(cut, { base: head - 0.06, top: head, tone: t.patina, edges: false, soffit: true });

  // Carry the bronze border down the two angled display plinths.
  for (const [p, q] of [[a, b], [c, d]]) {
    const f = face(mass, p, q), w = f.length;
    f.band(0, w, 0.023, 0.46, 0.096, t.bronze);
    f.panel(0.09, w - 0.09, 0.11, 0.37, t.patina, 0.108);
    f.band(0, w, 0.46, 0.535, 0.128, t.lintel);
    lights(glass, f, 0, w, 0.53, head - 0.06, 2, t.bronze, edge);
    for (const u of [0.036, w / 2, w - 0.036]) {
      f.band(u - 0.034, u + 0.034, 0.53, head - 0.06, 0.112, t.bronze);
    }
    f.band(0, w, 2.38, 2.45, 0.115, t.patina);
    f.band(0, w, 0.023, 0.027, 0.188, t.bronze, 0.147);
  }
  mouth.band(0.16, mouth.length - 0.16, 0.023, 0.027, -0.042, t.bronze, -0.083);
  // Echo the three setbacks of the parapet in the terrazzo inlay.
  for (let j = 0; j < 3; j++) {
    const half = 0.91 - j * 0.24, z = -0.24 - j * 0.119;
    mouth.band(mouth.length / 2 - half, mouth.length / 2 + half, 0.023, 0.028, z, t.patina, z - 0.049);
  }
  const mid = back.length / 2;
  lights(glass, back, 0, back.length, 0.055, 2.42, 2, t.bronze, edge);
  lights(glass, back, 0, back.length, 2.42, head - 0.06, 4, t.patina, edge);
  const pane = back.length / 4;
  for (let j = 0; j < 4; j++) {
    const u = (j + 0.5) * pane;
    for (const s of [-1, 1]) bar(mass, back, u, 2.48, u + s * (pane / 2 - 0.04), 2.73, 0.026, 0.096, t.shop);
  }
  doors(back, mid, 0.99, t.bronze, 2.38);
  back.band(0, back.length, 0.023, 0.064, 0.195, t.silver);
  back.band(0, back.length, 2.37, 2.46, 0.158, t.patina);
  for (const u of [mid - 0.5, mid + 0.5]) {
    back.band(u - 0.435, u + 0.435, 0.93, 1.01, 0.115, t.bronze);
    back.band(u - 0.31, u + 0.31, 2.757, 2.79, 0.87, t.lintel, 0.694);
  }
  // Fluted jambs support the tall lamps beneath the projecting hood.
  for (const s of [-1, 1]) {
    const u = (s < 0 ? 0 : mouth.length) + s * 0.19;
    const outer = u + s * 0.31;
    mouth.band(outer - 0.12, outer + 0.12, 0.05, head, 0.089, t.patina);
    mouth.band(u - 0.19, u + 0.19, 0.05, head, 0.132, t.precast);
    for (const dx of [-0.146, 0.146]) mouth.band(u + dx - 0.018, u + dx + 0.018, 0.42, head, 0.151, t.patina);
    mouth.band(u - 0.19, u + 0.19, 0.04, 0.42, 0.172, t.stone);
  }
  return opening;
}

// Set the stay ends in the wall above the transom. The two suspended
// shelves stop inside the returns, away from the short street corners.
function shade(mass, f, l, r, y, out, tone) {
  f.band(l, r, y, y + 0.135, out, tone);
  f.band(l, r, y + 0.12, y + 0.19, out + 0.036, t.silver);
  for (const x of [l + 0.21, r - 0.21]) {
    const tie = z => f.rect(x - 0.027, x + 0.027, z, z - 0.068);
    mass.loft(tie(out - 0.08), tie(0.105), y + 0.17, y + 0.81, t.bronze);
    f.band(x - 0.084, x + 0.084, y - 0.052, y, out - 0.08, t.slate);
  }
}

function doorTrim({ band, panel }, leaf, frame) {
  band(leaf - 0.435, leaf + 0.435, 0.962, 1.047, 0.137, frame);
  panel(leaf - 0.429, leaf + 0.429, 0.101, 0.223, t.silver, 0.132);
}

function hoodBracket(mass, { band, panel, rect }, edge, frame, drop = 0) {
  const arm = d => rect(edge - 0.034, edge + 0.034, d, d - 0.08);
  mass.loft(arm(0.161), arm(1.083), 2.66 - drop, 3.077 - drop, frame);
  band(edge - 0.059, edge + 0.059, 3.022 - drop, 3.091 - drop, 1.21, frame);
  band(edge - 0.064, edge + 0.064, 1.57, 2.38, 0.223, frame);
  panel(edge - 0.044, edge + 0.044, 1.65, 2.29, t.shop, 0.234, t.lintel);
}

export function display(mass, f, id, l, r, high, frame, panes, entry, inset) {
  const { panel, band, point } = f;
  const w = r - l, x = (l + r) / 2;
  const rounded = id === 407401734;
  if (entry) {
    if (!inset) doors(f, x, Math.min(0.97, w / 2), frame, high - 0.91);
    if (rounded) shade(mass, f, l - 0.19, r + 0.19, 2.94, 1.82, t.patina);
  }
  if (rounded) {
    // A run of leaded lights under the green belt. Meet at the existing
    // centre muntin and stop at the frame on both sides of each pane.
    band(l, r, high - 0.598, high - 0.548, 0.153, t.patina);
    band(l, r, high - 0.074, high, 0.149, t.patina);
    if (entry) {
      band(l - 0.19, r + 0.19, 2.968, 3.012, 1.83, t.shop, 1.815);
      for (const u of [x - 0.68, x + 0.68]) {
        band(u - 0.16, u + 0.16, 2.91, 2.94, 1.12, t.shop, 0.85);
      }
    }
  }
  if (id === 407402631) {
    // Deep steel transom and a low opening light on each fixed bay.
    band(l, r, high - 0.72, high - 0.61, 0.181, t.slate);
    if (!entry) {
      inset.displayWall.band(l, r, 1.19, 1.264, 0.137, frame);
    }
  }
  for (let i = 0; i < panes; i++) {
    const a = l + i * w / panes, b = a + w / panes;
    const d = (a + b) / 2;
    panel(d - 0.022, d + 0.022, high - 0.55, high, frame, 0.108);
    if (rounded) {
      for (const u of [a + 0.043, b - 0.043]) {
        bar(mass, f, u, high - 0.08, d, high - 0.53, 0.034, 0.134, t.patina);
      }
      panel(d - 0.05, d + 0.05, high - 0.54, high - 0.39, t.shop, 0.14);
    }
    if (entry) continue;
    panel(a, b, 0.043, 0.37, frame, 0.103);
    panel(a + 0.094, b - 0.094, 0.12, 0.29, t.recess, 0.118);
    if (!i) continue;
    if (inset?.displayWall) {
      inset.displayWall.band(a - 0.042, a + 0.042, 0.48, high - 0.69, 0.129, frame);
      band(a - 0.042, a + 0.042, high - 0.69, high, 0.129, frame);
    } else band(a - 0.042, a + 0.042, 0.48, high, 0.129, frame);
  }
  for (const side of [-1, 1]) {
    const d = x + side * (w / 2 + 0.076);
    band(d - 0.066, d + 0.066, 0.08, high, 0.186, rounded ? t.lintel : frame);
    band(d - 0.09, d + 0.09, 0.05, 0.41, 0.207, t.stone);
    band(d - 0.094, d + 0.094, high - 0.14, high + 0.048, 0.242, t.precast);
  }
  const shop = [407402634, 407402639, 407401767, 407402789].includes(id);
  if (!entry && shop && [l, r].every(a => Math.hypot(...point(a, 1.09)) < 620)) {
    shade(mass, f, l, r, 2.91, 1.04, id === 407402634 ? t.patina : t.slate);
  }
}

// Folded steel drip edge with short ribs and two stays above each of
// the stepped workshop's rolling doors. Leave the lamp below the shelf.
function workshopHood(mass, f, x, half, h) {
  const y = h + 0.26;
  shade(mass, f, x - half - 0.2, x + half + 0.2, y, 1.17, t.slate);
  for (let j = -4; j <= 4; j++) {
    const u = x + half * j / 4;
    f.band(u - 0.026, u + 0.026, y + 0.19, y + 0.225, 1.18, t.slate, 0.09);
  }
}

// Use one set of stations for the brick openings and the shutter tracks.
export function workshopLayout(length, top, doors) {
  const count = Math.max(1, Math.round(length / (doors ? 5.4 : 4.15)));
  const pitch = length / count;
  return { count, pitch, half: Math.min(1.96, pitch * 0.42), head: Math.min(top - 0.63, 3.84) };
}

// The small garage has doors on adjacent faces. The workshop across
// the lane has two in line, sharing one cantilevered concrete hood.
// Cut to the same pitch and head as the shutter tracks in SouthFronts.
export function addisonBays(mass, bricks, { ring }, display, top, tone) {
  const bays = display
    ? rollingDoors(mass, bricks, ring, top, tone, [2], 0.86, true)
    : rollingDoors(mass, bricks, ring, top, tone, [1, 2], 0.58);
  const { pts, width } = plan.roads.find(r => r.id === 1456900071);
  const lane = edgeFrame(pts.at(-2), pts.at(-1));
  if (display) {
    bays.cuts[display.edge] = display.returns;
    workshopDrive(mass, ring, lane, width / 2);
  } else garageDrive(mass, ring, lane, width / 2);
  return { ...display, ...bays };
}

function rollingDoors(mass, bricks, ring, top, tone, edges, depth, sharedHood = false) {
  const cuts = {}, loading = {};
  for (const i of edges) {
    const f = face(mass, ring[i], ring[(i + 1) % ring.length]);
    const { length, point, band } = f;
    const { count, pitch, half, head } = workshopLayout(length, top, true);
    loading[i] = face(mass, point(0, -depth), point(length, -depth));
    cuts[i] = [];
    let pier = 0;
    for (let j = 0; j < count; j++) {
      const x = pitch * (j + 0.5), radius = half + 0.12;
      const { l, r, returns } = shopRecess(mass, bricks, { point, x }, top, tone, radius, radius, depth, head);
      cuts[i].push(...returns);
      brickFace(bricks, point(pier), point(l), top, tone, 0, { offset: length - l });
      pier = r;
      for (const [a, b] of [[returns[0], returns[1]], [returns[2], returns[3]]]) {
        brickFace(bricks, a, b, head, tone, 0, { offset: length - r });
      }
      for (const u of [l, r]) {
        band(u - 0.052, u + 0.052, 0.024, head, 0.065, t.slate, -depth);
        band(u - 0.097, u + 0.097, 0.024, 0.76, 0.128, t.bronze, -0.3);
        band(u - 0.11, u + 0.11, 0.76, 0.81, 0.14, t.silver, -0.31);
      }
      band(l, r, head - 0.064, head, 0.02, t.slate, -depth);
      band(l, r, 0, 0.024, 0.32, t.precast, -depth);
      if (!sharedHood) {
        band(l - 0.2, r + 0.2, head + 0.26, head + 0.41, 0.55, t.precast);
        band(l - 0.24, r + 0.24, head + 0.41, head + 0.47, 0.59, t.bronze);
      }
    }
    brickFace(bricks, point(pier), point(length), top, tone, 0, { offset: 0 });
    if (sharedHood) {
      const y = head + 0.29;
      band(0, length, y, y + 0.23, 2.17, t.precast);
      band(0, length, y + 0.23, y + 0.29, 2.22, t.bronze);
      for (const x of [0.41, pitch, length - 0.41]) {
        const rib = d => f.rect(x - 0.126, x + 0.126, d, 0);
        mass.loft(rib(0.29), rib(1.98), y - 0.53, y, t.cornice);
      }
    }
  }
  return { cuts, loading };
}

// The short return projects past the main shopfront. Keep a broad
// brick pier at the acute corner where the two displays meet Granby.
// The six lane shutters sit behind the same wall as their tracks.
export function granbyBays(mass, bricks, glass, ring, top, tone) {
  const yard = rollingDoors(mass, bricks, ring, top, tone, [4], 0.68);
  yard.cuts[2] = recessedLights(mass, bricks, glass, face(mass, ring[2], ring[3]), top, tone, 2);
  return { ...yard, displays: {} };
}

// Wilson has a second storey with its own window rhythm above the
// belt course. At Addison the steel lights run up to the roof fascia.
// Keep a solid pier beside the loading tracks at the short return.
export function workshopCourt(mass, bricks, glass, ring, cuts, top, tone, belt = top) {
  const wilson = belt < top;
  const windows = wilson ? [0, 1] : [7, 0, 1];
  const profile = wilson ? { sill: 1.48, head: 3.32, margin: 0.72 } : { sill: 1.34, head: 3.74, margin: 0.8 };
  for (const i of windows) {
    const wall = face(mass, ring[i], ring[(i + 1) % ring.length]);
    const { length: w, band, panel } = wall;
    const count = Math.max(1, Math.round(w / 4.3)), pitch = w / count;
    cuts[i] = recessedLights(mass, bricks, glass, wall, belt, tone, count, profile);
    if (wilson) {
      band(0, w, 3.56, 3.75, 0.122, t.cornice);
      band(0, w, 3.75, 3.81, 0.14, t.precast);
      for (let j = 0; j < count; j++) {
        const x = (j + 0.5) * pitch;
        panel(x - 0.47, x + 0.47, 0.55, 1.04, t.masonry[2], 0.057);
        panel(x - 0.41, x + 0.41, 0.61, 0.98, t.recess, 0.069);
        for (let k = 0; k < 4; k++) {
          const y = 0.64 + k * 0.088;
          panel(x - 0.41, x + 0.41, y, y + 0.035, t.slate, 0.094, t.roofs[1]);
        }
      }
    }
    if (i !== windows[0]) continue;
    // The downpipes must pass the jambs of both rows of windows.
    for (const x of [0.33, w - 0.33]) {
      rainPipe(wall, x, top);
      band(x - 0.19, x + 0.19, top - 0.26, top + 0.056, 0.35, t.bronze);
      band(x - 0.22, x + 0.22, top + 0.056, top + 0.12, 0.38, t.slate);
    }
  }
  if (wilson) wilsonApron(mass, ring);
  return windows;
}

// Share the rear mitre and splay the last two flags to the existing
// brick landing on Wilson. The outside edging is flush with the lot.
function wilsonApron(mass, ring) {
  const rear = face(mass, ring[0], ring[1]), side = edgeFrame(ring[1], ring[2]);
  const front = edgeFrame(ring[2], ring[3]);
  const width = 1.76, mitre = rear.point(rear.length + width, width);
  const bay = (inside, a, b, files) => {
    const edge = edgeFrame(a, b);
    yardFlags(mass, u => inside.point(u * inside.length), u => edge.point(u * edge.length), files);
  };
  bay(rear, rear.point(0, width), mitre, 6);
  bay(side, mitre, side.point(side.length, width), 12);
  const corner = edgeFrame(ring[2], front.point(0.24));
  bay(corner, side.point(side.length, width), front.point(0.24, 1.9), 1);
  const edge = face(mass, mitre, side.point(side.length, width));
  const count = Math.ceil(edge.length / 1.18), pitch = edge.length / count;
  for (let j = 0; j < count; j++) {
    const x = j * pitch;
    edge.band(x + 0.008, x + pitch - 0.008, 0, 0.023, 0.23, t.precast);
  }
  for (const x of [0.97, rear.length - 0.97]) yardDrain(rear.band, x - 0.94, x + 0.94, width);
}

// The shallow Moseley shop and the Addison garage both turn a corner
// beside a deep opening. Leave enough brick at the ends to clear the
// splayed entrance and the shutter guides on the adjoining walls.
export function yardWindows(mass, bricks, glass, ring, top, tone, entry, garage) {
  const cuts = entry.cuts ?? { [entry.edge]: entry.returns };
  const rear = garage ? 3 : 0, windows = garage ? [0, 3] : [0, 1, 3];
  const profile = { sill: garage ? 1.49 : 1.09, head: top - 0.76, margin: 0.78 };
  for (const i of windows) {
    const wall = face(mass, ring[i], ring[(i + 1) % ring.length]);
    const { length: w, band } = wall;
    const count = i === rear ? 2 : 1;
    cuts[i] = recessedLights(mass, bricks, glass, wall, top, tone, count, profile);
    if (i !== rear) continue;
    const x = w / 2;
    // Drop the scupper between the sills, clear of the loading doors.
    band(x - 0.24, x + 0.24, top - 0.26, top + 0.08, 0.35, t.bronze);
    band(x - 0.27, x + 0.27, top + 0.08, top + 0.14, 0.38, t.slate);
    rainPipe(wall, x, top);
    yardDrain(band, x - 1.24, x + 1.24, garage ? 1.14 : 1.12);
  }
  if (!garage) {
    // The rear pour extends past both corners. Terminate each side
    // strip on that line, even where the end wall is slightly skew.
    const rearWall = edgeFrame(ring[0], ring[1]), width = 1.12;
    const at = d => u => rearWall.point((rearWall.length + 2 * width) * u - width, d);
    yardFlags(mass, at(0), at(width), 8);
    for (const i of [1, 3]) {
      const side = edgeFrame(ring[i], ring[(i + 1) % ring.length]);
      const a = i === 1 ? at(0)(1) : side.point(0, width);
      const b = i === 1 ? side.point(side.length, width) : at(0)(0);
      const edge = edgeFrame(a, b);
      yardFlags(mass, u => side.point(side.length * u), u => edge.point(edge.length * u), 3);
    }
  }
  return { ...entry, cuts, windows };
}

// Keep a full brick pier around the outer jambs where two recessed
// runs meet. The narrow end by the slip lane takes only one light.
export function recessedLights(mass, bricks, glass, { length, band, point }, top, tone, count,
  { sill = 0.86, head = 3.54, margin = 0.58 } = {}) {
  const depth = 0.42;
  const back = face(mass, point(0, -depth), point(length, -depth));
  const cuts = [];
  const pitch = length / count;
  let pier = 0;
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * pitch, half = pitch / 2 - margin;
    const { l, r, returns } = shopRecess(mass, bricks, { point, x }, top, tone, half, half, depth, head);
    cuts.push(...returns);
    brickFace(bricks, point(pier), point(l), top, tone, 0, { offset: length - l });
    brickFace(bricks, returns[0], returns[1], head, tone, sill, { offset: length - l - depth, rise: sill });
    brickFace(bricks, returns[2], returns[3], head, tone, sill, { offset: length - r, rise: sill });
    band(l, r, 0, sill, 0, tone, -depth);
    brickFace(bricks, point(l), point(r), sill, tone, 0, { offset: length - r });
    mass.panel(point(l), point(r), 0, 0.38, t.bronze, 0.034, t.stone);
    factoryLight(mass, glass, back, x, 2 * half, sill, head - sill, i);
    band(l - 0.12, r + 0.12, sill - 0.135, sill + 0.012, 0.18, t.lintel, -depth);
    band(l - 0.12, r + 0.12, head, head + 0.21, 0.23, t.precast, -depth);
    pier = r;
  }
  brickFace(bricks, point(pier), point(length), top, tone, 0, { offset: 0 });
  return cuts;
}

// Auto Row's low parapets conceal a roof falling toward the lane.
// Carry the pale coping around the jog in the OSM footprint, with
// higher brick panels over the entrance and the two short shop faces.
export function granbyRoof(mass, bricks, decks, ring, top, tone, entry) {
  const runs = ring.map((p, i) => ({ wall: face(mass, p, ring[(i + 1) % ring.length]) }));
  const lip = top + 0.39;
  roofSheets(decks, ring, top + 0.032, 4, 0.91, 0.023);
  runs.forEach(({ wall }, i) => {
    const { length: w, point, band } = wall;
    const wrap = curvedBands(mass, runs, i);
    wrap(0, w, top, lip, 0, tone, -0.28);
    brickFace(bricks, point(0), point(w), lip, tone, top, { rise: top });
    wrap(0, w, lip, lip + 0.06, 0.074, t.bronze, -0.32);
    wrap(0, w, lip + 0.06, lip + 0.18, 0.151, t.lintel, -0.36);
    if (i === 2 || i === 3) {
      // Mitre the taller course too, so the crown reads as one
      // continuous return from the boulevard to the Granby walk.
      const high = lip + 0.66;
      wrap(0, w, lip + 0.18, high, 0, tone, -0.25);
      brickFace(bricks, point(0), point(w), high, tone, lip + 0.18, { rise: lip + 0.18 });
      wrap(0, w, high, high + 0.13, 0.15, t.lintel, -0.36);
      const count = Math.round(w / 0.46);
      for (let j = 0; j < count; j++) {
        const x = (j + 0.5) * w / count;
        band(x - 0.105, x + 0.105, high - 0.17, high, 0.106, t.precast);
      }
    } else if (i === entry.edge) {
      const l = entry.x - entry.pitch / 2, r = entry.x + entry.pitch / 2, high = lip + 0.73;
      band(l, r, lip + 0.18, high, 0, tone, -0.25);
      brickFace(bricks, point(l), point(r), high, tone, lip + 0.18, { rise: lip + 0.18 });
      band(l - 0.09, r + 0.09, high, high + 0.13, 0.18, t.lintel, -0.38);
      for (const x of [l, r]) band(x - 0.1, x + 0.1, lip + 0.18, high, 0.11, t.precast, -0.29);
    }
  });

  // Two low banks of pitched roof lights. Set the curbs into the
  // sloping sheets and fold the glazing bars across both pitches.
  const rear = runs[4].wall, { pitch } = workshopLayout(rear.length, top, true);
  for (const x of [pitch, rear.length - pitch]) {
    rainPipe(rear, x, top);
    rear.band(x - 0.18, x + 0.18, top - 0.29, top + 0.17, 0.38, t.bronze);
    rear.band(x - 0.21, x + 0.21, top + 0.12, top + 0.19, 0.42, t.slate);
  }
  const y = top + 0.34;
  for (const x of [pitch * 1.5, pitch * 4.5]) {
    const l = x - pitch, r = x + pitch;
    const strip = (a, b, half) => rear.rect(a, b, -3.7 + half, -3.7 - half);
    rear.band(l, r, top, y, -2.61, t.slate, -4.79);
    mass.loft(strip(l, r, 1.02), strip(l, r, 0.045), y, y + 0.52, t.windows[1], { cap: true });
    for (let j = 0; j <= 10; j++) {
      const u = l + j * (r - l) / 10;
      const rib = half => strip(u - 0.042, u + 0.042, half);
      mass.loft(rib(1.08), rib(0.06), y, y + 0.56, t.slate, { cap: true });
    }
    rear.band(l - 0.06, r + 0.06, y + 0.51, y + 0.61, -3.61, t.slate, -3.79);
  }
}

export const boulevardDoors = [2, 6, 11];

// The two projecting wings face wheel stops. Keep their drains at the
// thresholds and reserve the deeper apron for the end of the building.
export function boulevardYard(mass, bricks, ring, display, foot, tone) {
  const bays = rollingDoors(mass, bricks, ring, foot, tone, boulevardDoors, 0.83);
  bays.cuts[display.edge] = display.returns;
  for (const i of boulevardDoors) {
    const { length, point, band } = face(mass, ring[i], ring[(i + 1) % ring.length]);
    band(0, length, 0, 0.019, 0.32, t.precast);
    yardDrain(band, 0.08, length - 0.08, 0.32);
    if (i !== 11) continue;

    // The service drive turns diagonally across the last pair of doors.
    // Follow its inside edge, dropping the curb before the turn.
    const drive = plan.roads.find(r => r.id === 753861668);
    const lane = edgeFrame(drive.pts.at(-2), drive.pts.at(-1));
    const curb = d => offset => point(0.41 - offset, d);
    sidewalkCurb(mass, [curb(0.56), curb(5.83)], 0.29);
    yardFlags(mass, u => point(0.41 + u * 11.55, 0.55),
      u => lane.point(-2.52 + u * 12.83, -drive.width / 2 - 0.12), 6, 2);
  }
  return { ...display, ...bays };
}

// Pour between two skew lines. Carry the joints through the full
// depth of the apron and leave the existing street visible between slabs.
function yardFlags(mass, inner, outer, files, rows = 1) {
  const at = (u, v) => {
    const [x, z] = inner(u), [a, b] = outer(u);
    return [x + v * (a - x), z + v * (b - z)];
  };
  for (let i = 0; i < files; i++) {
    const l = (i + 0.006) / files, r = (i + 0.994) / files;
    for (let j = 0; j < rows; j++) {
      const a = (j + 0.005) / rows, b = (j + 0.995) / rows;
      mass.block([at(l, b), at(r, b), at(r, a), at(l, a)],
        { top: 0.018, tone: t.slate, roof: t.roofs[2], edges: false });
    }
  }
}

// Extend the planted edge of the boulevard into the elbow of the
// lane. The path behind the grass meets the skew shop apron beyond
// its drain, with a level opening at both ends of the walk.
function yardVerge(mass, { point }, apron) {
  const path = (u, d) => {
    const x = -24.44 + d * 1.08, z = 7.31 + d * 2.14;
    const [a, b] = point(x, z), [c, e] = apron(0.59 + d * 0.30);
    return [a + u * (c - a), b + u * (e - b)];
  };
  yardFlags(mass, u => path(u, 0), u => path(u, 1), 16, 2);
  const verge = [[-18.92, -4.28], [-5.16, -4.22], [-4.51, -4.09], [-3.95, -3.72],
    [-3.58, -3.16], [-3.45, -2.51], [-3.41, 6.22], [-18.92, 6.81]];
  const rim = verge.map(([x, z]) => point(x, z));
  mass.block(rim.slice().reverse(), { top: 0.097, tone: t.bronze, roof: leafTints[3], edges: false });
  const stations = verge.map(([x, z], i) => {
    const [a, b] = verge[Math.max(0, i - 1)], [c, e] = verge[Math.min(i + 1, verge.length - 1)];
    const length = Math.hypot(c - a, e - b);
    return d => point(x - d * (e - b) / length, z + d * (c - a) / length);
  });
  sidewalkCurb(mass, stations, 0.28);

  // Low clipped beds face the footpath. Stop before the turning
  // radius so drivers can see across the inside of the bend.
  for (const [l, r] of [[-17.96, -12.41], [-10.73, -5.12]]) {
    const bed = face(mass, point(l, 5.27), point(r, 5.05));
    clippedBed(mass, bed, 8);
  }
}

function clippedBed(mass, bed, count) {
  bed.band(0, bed.length, 0.097, 0.135, 0.57, t.bronze, -0.57);
  for (let j = 0; j < count; j++) {
    const x = bed.length * (j + 0.5) / count;
    const crown = radius => Array.from({ length: 7 }, (_, k) => {
      const a = 2 * Math.PI * k / 7 + j;
      return bed.point(x + radius * Math.cos(a), 0.06 * Math.cos(x * 4) - radius * Math.sin(a));
    });
    const rim = crown(0.49);
    mass.loft(crown(0.31), rim, 0.135, 0.41, leafTints[4]);
    mass.loft(rim, crown(0.26), 0.41, 0.58 + 0.054 * Math.sin(x * 5), leafTints[j % 3], { cap: true });
  }
}

// Granby cuts obliquely across three parallel displays. Scribe the
// outside row of each apron to the near edge of the mapped walk.
// Plant only the two blind corners behind the line of the displays.
function steppedCourt(mass, ring) {
  const path = plan.paths.find(p => p.id === 1272229004);
  const walk = edgeFrame(...path.pts);
  const [a, b] = walk.point(0), [u, v] = walk.point(0, 1);
  const gap = ([x, z]) => (x - a) * (u - a) + (z - b) * (v - b) - path.width / 2;
  for (const i of [1, 5, 9]) {
    const { length, point } = edgeFrame(ring[i], ring[i + 1]);
    const rate = gap(point(0)) - gap(point(0, 1));
    const outer = t => point(length * t, gap(point(length * t)) / rate);
    yardFlags(mass, t => point(length * t), outer, 6, 2);
  }
  for (const i of [3, 7]) {
    const { length, point, rect } = face(mass, ring[i], ring[i + 1]);
    const x = length / 2, end = i === 3 ? 3.18 : 4.12;
    const rim = cut => rect(x - 0.81 + cut, x + 0.81 - cut, end - cut, 0.25 + cut);
    mass.loft(rim(0), rim(0.035), 0, 0.118, t.cornice, { cap: true });
    const bed = face(mass, point(x, 0.47), point(x, end - 0.22));
    clippedBed(mass, bed, i === 3 ? 4 : 5);
  }
}

// The drive turns twice between the two buildings. Meet the existing
// workshop trench at one end and keep the full turn open at the other.
function workshopDrive(mass, ring, lane, half) {
  const shop = edgeFrame(ring[2], ring[3]);
  const drain = u => shop.point(0.18 + u * (shop.length - 0.36), 5.74);
  const road = u => lane.point(15.4 - 13.21 * u, half);
  yardFlags(mass, drain, road, 4, 3);
  const [x, z] = road(1), [a, b] = drain(1);
  yardVerge(mass, lane, t => [x + (a - x) * t, z + (b - z) * t]);

  // Keep the return past the end wall open to the Addison sidewalk.
  const lip = x => d => lane.point(x, half + 0.21 + d);
  sidewalkCurb(mass, [lip(15.53), lip(24.17)], 0.31);
  yardFlags(mass, u => lip(15.53 + 8.64 * u)(0.31),
    u => lane.point(14.79 + 9.38 * u, half + 2.7), 6);
}

// The short door opens directly onto the last leg of the drive.
// Flare the longer apron towards the diagonal approach round the bend.
function garageDrive(mass, garage, lane, half) {
  const short = edgeFrame(garage[2], garage[3]), long = edgeFrame(garage[1], garage[2]);
  yardFlags(mass, u => short.point(short.length * u), u => lane.point(2.58 + 6.46 * u, -half), 3);
  yardFlags(mass, u => long.point(long.length * u),
    u => long.point(-0.61 + (long.length + 1.13) * u, 1.51 - 0.87 * u), 4);

  // The strip between the parking stalls and the lane was plain
  // ground. Lower its kerb before both the garage and Addison.
  const bank = t => d => lane.point(t, -half - 0.2 - d);
  sidewalkCurb(mass, [bank(9.18), bank(23.62)], 0.31);
  yardFlags(mass, u => bank(23.62 - 14.44 * u)(0.31),
    u => lane.point(23.62 - 14.44 * u, -4.61 - 0.22 * u), 9);
  const rear = edgeFrame(garage[3], garage[0]);
  yardFlags(mass, u => rear.point(rear.length * u), u => rear.point(rear.length * u, 1.14), 5);
}

function serviceApron(mass, { point, band }, start, end) {
  // The boulevard's brick border crosses the first bay at a slight angle.
  // Scribe both concrete pours to that line and leave a joint at each pier.
  const left = d => Math.max(start, 1.91 + d * 0.021);
  for (const [near, far] of [[0.62, 3.32], [3.36, 6.06]]) {
    const slab = [point(left(far), far), point(end, far), point(end, near), point(left(near), near)];
    mass.block(slab, { top: 0.021, tone: t.slate, roof: t.roofs[2], edges: false });
  }
  // Flush iron trench covers along the outer edge of the apron.
  yardDrain(band, left(6.29), end, 6.06);
}

function yardDrain(band, l, end, near) {
  band(l, end, 0, 0.014, near + 0.23, t.slate, near);
  for (let j = 0; j < 3; j++) {
    const a = l + j * (end - l) / 3, b = a + (end - l) / 3;
    band(a + 0.025, b - 0.025, 0.014, 0.018, near + 0.205, t.roofs[1], near + 0.025);
    for (const z of [near + 0.055, near + 0.13]) {
      band(a + 0.092, b - 0.092, 0.018, 0.021, z + 0.045, t.tires, z);
    }
  }
}

// Five overhead doors face the service lane. Set the tracks behind the
// brick piers but leave the steel hoods and their stays at the wall line.
export function workshopYard(mass, bricks, ring, top, tone) {
  steppedCourt(mass, ring);
  for (const i of [3, 4, 7, 8]) {
    brickFace(bricks, ring[i], ring[i + 1], top, tone, 0, { offset: 0 });
  }
  const edge = 11, wall = face(mass, ring[edge], ring[0]);
  const { length, point, band } = wall;
  const { count, pitch, half, head } = workshopLayout(length, top, true);
  const depth = 0.64;
  const back = face(mass, point(0, -depth), point(length, -depth));
  const returns = [];
  // These piers are narrower than the usual brick-face cutoff. Keep
  // the running bond aligned across the piers and over the lintels.
  const pier = (l, r) => {
    brickFace(bricks, point(l), point(r), top, tone, 0, { offset: l });
    // The boulevard walk grazes the first corner. Stop the projecting
    // courses short of it, leaving the brick flush with the side wall.
    const start = Math.max(l, 0.25);
    band(start, r, 0.38, 0.49, 0.105, t.cornice);
    band(start, r, head, head + 0.21, 0.107, t.cornice);
  };
  let previous = 0;
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * pitch, l = x - half - 0.12, r = x + half + 0.12;
    const a = point(l), b = point(l, -depth), c = point(r, -depth), d = point(r);
    returns.push(a, b, c, d);
    pier(previous, l);
    previous = r;
    mass.block([a, d, c, b], { base: head, top, tone, edges: false, soffit: true });
    brickFace(bricks, a, d, top, tone, head, { offset: l, rise: head });
    band(l, r, head - 0.064, head, 0.025, t.slate, -depth);
    workshopHood(mass, wall, x, half, head);
    // Wrap the jamb guards into the reveal. Leave the shutter's black
    // rubber weather strip visible just above the concrete threshold.
    for (const side of [-1, 1]) {
      const u = x + side * (half + 0.14);
      band(u - 0.055, u + 0.055, 0.019, head, 0.055, t.slate, -depth);
      band(u - 0.095, u + 0.095, 0.018, 0.84, 0.114, t.bronze, -0.36);
      band(u - 0.11, u + 0.11, 0.84, 0.893, 0.13, t.silver, -0.37);
    }
    band(l, r, 0, 0.018, 0.61, t.cornice, -depth);
    band(l, r, 0.018, 0.021, 0.128, t.slate, 0.055);

    serviceApron(mass, wall, i * pitch, (i + 1) * pitch - 0.034);
  }
  pier(previous, length);
  return { edge, returns, back };
}

// Industrial sash rows and raised monitor windows. Group the steel
// mullions under one continuous head instead of dividing the masonry.
export function steelSash({ band, panel }, x, w, sill, h) {
  const a = x - w / 2, b = x + w / 2;
  panel(a, b, sill + h * 0.34, sill + h * 0.34 + 0.046, t.slate, 0.132);
  for (let i = 1; i < 3; i++) {
    const d = a + w * i / 3;
    panel(d - 0.032, d + 0.032, sill, sill + h, t.slate, 0.14);
  }
  band(a - 0.11, b + 0.11, sill + h, sill + h + 0.136, 0.183, t.precast);
}

export function loadingBay({ band, panel }, x, half, h, wall) {
  for (const s of [-1, 1]) {
    const u = x + s * (half - 0.045), d = x + s * half * 0.43;
    band(u - 0.067, u + 0.067, 0.07, h, 0.128, t.slate);
    band(u - 0.092, u + 0.092, 0.09, 0.73, 0.199, t.tires);
    panel(d - 0.068, d + 0.068, 1.2, 1.59, t.silver, 0.126);
    panel(u - 0.081, u + 0.081, h - 0.29, h, t.bronze, 0.142);
  }
  wall.band(x - half - 0.18, x + half + 0.18, h + 0.17, h + 0.26, 0.411, t.silver);
  band(x - 0.37, x + 0.37, h - 0.08, h, 0.31, t.shop, 0.16);
  panel(x - 0.28, x + 0.28, 0.67, 0.73, t.bronze, 0.126);
}

// The doors sit back from the diagonal wall. Keep the piers, hood
// and wheel on the original face and turn the stone into the jambs.
function chapelEntry(mass, bricks, glass, f, top, tone) {
  const { length: w, point, band } = f;
  const x = w / 2, depth = 0.82, half = x - 0.61, head = 3.26;
  const { l, r, returns } = shopRecess(mass, bricks, { point, x }, top, tone, half, half, depth, head);
  const back = face(mass, point(0, -depth), point(w, -depth));
  for (const [a, b] of [[0, l], [r, w]]) {
    brickFace(bricks, point(a), point(b), top, tone, 0, { offset: w - b });
  }
  band(0.28, w - 0.28, 3.23, 3.51, 0.48, t.precast, -depth);
  band(l, r, 3.15, 3.23, 0.081, t.lintel, -depth);
  for (const u of [l, r]) {
    band(u - 0.044, u + 0.044, 0.023, 3.15, 0.06, t.cornice, -depth);
    for (let j = 0; j < 5; j++) {
      const y = 0.38 + j * 0.554;
      band(u - 0.057, u + 0.057, y, y + 0.542, 0.045, t.lintel, -depth);
    }
    band(u - 0.074, u + 0.074, 0.023, 0.38, 0.092, t.cornice, -depth);
  }
  chapelDoors(mass, glass, back);
  for (const s of [-1, 1]) {
    const pier = x + s * (x - 0.49);
    band(pier - 0.133, pier + 0.133, 0.06, 3.47, 0.236, t.lintel);
    band(pier - 0.19, pier + 0.19, 3.02, 3.26, 0.323, t.precast);
    // The hood bears on paired brackets above the walking line.
    const brace = d => f.rect(pier - 0.069, pier + 0.069, d, d - 0.15);
    mass.loft(brace(0.313), brace(1.054), 2.71, 3.36, t.cornice);
    band(pier - 0.103, pier + 0.103, 3.35, 3.41, 1.12, t.lintel);
    band(pier - 0.089, pier + 0.089, 1.78, 2.39, 0.274, t.slate, 0.21);
    band(pier - 0.068, pier + 0.068, 1.87, 2.3, 0.33, t.shop, 0.27);
    for (const y of [1.82, 2.28]) band(pier - 0.092, pier + 0.092, y, y + 0.052, 0.352, t.bronze, 0.25);
  }
  // The last diagonal walk panel ends just under a metre from the
  // doors. Let the two stone flags lap its skew edge at grade.
  band(x - 1.49, x + 1.49, 0, 0.012, 1.04, t.cornice);
  for (const u of [x - 0.74, x + 0.74]) {
    band(u - 0.731, u + 0.731, 0.012, 0.019, 1.027, t.precast, 0.166);
  }
  for (const u of [x - 0.71, x + 0.71]) {
    band(u - 0.7, u + 0.7, 0.023, 0.032, 0.166, t.precast, -depth);
  }
  back.band(x - 1.36, x + 1.36, 0.032, 0.05, 0.216, t.lintel);
  band(0.23, w - 0.23, 3.39, 3.54, 1.17, t.lintel);
  band(0.19, w - 0.19, 3.54, 3.65, 1.21, t.slate);
  wheel(mass, f, x, 4.29, 0.477);
  return returns;
}

// The leaded diamonds repeat the motif in the tall nave windows.
function chapelDoors(mass, glass, f) {
  const { length: w, point, band, panel } = f, x = w / 2;
  const half = x - 0.75;
  panel(0.63, w - 0.63, 0.04, 3.18, t.lintel, 0.041);
  panel(0.75, w - 0.75, 0.05, 2.54, t.bronze, 0.11);
  band(x - 0.04, x + 0.04, 0.05, 2.54, 0.14, t.cornice);
  lights(glass, f, 0.75, w - 0.75, 2.54, 3.15, 4, t.bronze);
  band(0.69, w - 0.69, 2.48, 2.61, 0.177, t.lintel);
  for (let j = -2; j <= 2; j++) {
    const u = x + j * half / 2;
    band(u - 0.024, u + 0.024, 2.61, 3.15, 0.125, t.lintel);
  }
  for (const s of [-1, 1]) {
    const u = x + s * half / 2;
    panel(u - 0.49, u + 0.49, 1.01, 2.34, t.lintel, 0.14);
    glass.panel(point(u - 0.412), point(u + 0.412), 1.09, 2.26, t.lancet, 0.159, t.sky);
    for (const y of [1.45, 1.85]) band(u - 0.42, u + 0.42, y, y + 0.045, 0.178, t.lintel, 0.14);
    band(u - 0.026, u + 0.026, 1.07, 2.28, 0.18, t.lintel, 0.14);
    for (const fraction of [0.25, 0.75]) {
      const c = x + s * half * fraction;
      for (const sign of [-1, 1]) {
        bar(mass, f, c, 2.635, c + sign * 0.21, 2.85, 0.027, 0.113, t.lintel);
        bar(mass, f, c, 3.065, c + sign * 0.21, 2.85, 0.027, 0.113, t.lintel);
      }
    }
    panel(u - 0.47, u + 0.47, 0.24, 0.84, t.masonry[2], 0.14);
    for (const y of [0.18, 0.84]) band(u - 0.51, u + 0.51, y, y + 0.056, 0.164, t.bronze);
    for (const edge of [u - 0.49, u + 0.49]) band(edge - 0.029, edge + 0.029, 0.23, 0.84, 0.16, t.bronze);
    const d = x + s * 0.12;
    band(d - 0.028, d + 0.028, 0.89, 1.43, 0.21, t.shop, 0.134);
  }
}

// Match the spokes of the smaller light over the doors to the nave
// window, with an inner ring of warm glass around the centre boss.
function wheel(mass, f, x, y, r) {
  roundel(mass, f, x, y, r * 1.21, 0.119, t.precast, 24);
  roundel(mass, f, x, y, r * 1.093, 0.162, t.lintel, 24);
  roundel(mass, f, x, y, r, 0.184, t.lancet, 24);
  roundel(mass, f, x, y, r * 0.54, 0.193, t.precast);
  roundel(mass, f, x, y, r * 0.453, 0.206, t.shop);
  for (let j = 0; j < 8; j++) {
    const a = j * Math.PI / 4;
    bar(mass, f, x, y, x + r * Math.cos(a), y + r * Math.sin(a), r * 0.073, 0.228, t.lintel);
  }
  roundel(mass, f, x, y, r * 0.186, 0.259, t.lintel, 12);
}

// Cut the eight tall boulevard windows into the brick shell. Align the
// short piers with the bond above and below each opening. The brick
// panels' horizontal texture coordinates run back from the right jamb.
export function chapelOpenings(mass, bricks, glass, ring, top, tone) {
  const edge = 6, wall = face(mass, ring[edge], ring[edge + 1]);
  const { length, point, band, rect } = wall;
  const pitch = length / 8, half = 0.81, depth = 0.39;
  const back = face(mass, point(0, -depth), point(length, -depth));
  const returns = [];
  const brick = (l, r, base, head) => brickFace(bricks, point(l), point(r), head, tone, base,
    { offset: length - r, rise: base });
  let previous = 0;
  for (let i = 0; i < 8; i++) {
    const x = (i + 0.5) * pitch, l = x - half, r = x + half;
    const a = point(l), b = point(l, -depth), c = point(r, -depth), d = point(r);
    returns.push(a, b, c, d);
    brick(previous, l, 0, top);
    previous = r;
    for (const [base, head] of [[0, 0.73], [4.68, top]]) {
      band(l, r, base, head, 0, tone, -depth);
      brick(l, r, base, head);
    }
    wall.panel(l, r, 0, 0.38, t.bronze, 0.034, t.stone);
    brickFace(bricks, a, b, 4.49, tone, 0.91, { offset: length - l, rise: 0.91 });
    brickFace(bricks, c, d, 4.49, tone, 0.91, { offset: length - r - depth, rise: 0.91 });
    leadedSash(mass, back, x, half, glass);

    // Pitch the sill down from the frame to the drip. A tapered key
    // crosses the stone lintel above each centre mullion.
    band(l - 0.1, r + 0.1, 0.73, 0.84, 0.21, t.precast, -depth);
    const sill = out => rect(l - 0.1, r + 0.1, out, -depth);
    mass.loft(sill(0.21), sill(0.024), 0.84, 0.91, t.lintel, { cap: true });
    band(l - 0.14, r + 0.14, 4.49, 4.68, 0.18, t.precast, -depth);
    const key = w => rect(x - w, x + w, 0.22, -0.04);
    mass.loft(key(0.098), key(0.164), 4.45, 4.79, t.lintel, { cap: true, soffit: true });
  }
  brick(previous, length, 0, top);
  const entrance = face(mass, ring[8], ring[9]);
  return { cuts: { [edge]: returns, 8: chapelEntry(mass, bricks, glass, entrance, top, tone) } };
}

// Share the leaded pattern with the flush lights on the short returns.
function leadedSash(mass, f, x, r, glass) {
  const { panel, band, rect, point } = f;
  panel(x - r, x + r, 0.88, 4.51, t.lintel, 0.07);
  if (glass) glass.panel(point(x - r + 0.1), point(x + r - 0.1), 1.01, 4.37, t.lancet, 0.1, t.sky);
  else panel(x - r + 0.1, x + r - 0.1, 1.01, 4.37, t.lancet, 0.1, t.sky);
  for (const y of [2.01, 3.26]) panel(x - r, x + r, y, y + 0.065, t.lintel, 0.13);
  panel(x - 0.038, x + 0.038, 1, 4.4, t.lintel, 0.15);
  for (const s of [-1, 1]) {
    const u = x + s * r * 0.47;
    panel(u - 0.023, u + 0.023, 1.02, 4.38, t.lintel, 0.147);
    panel(u - r * 0.39, u + r * 0.39, 3.99, 4.36, t.awnings[2], 0.121, t.patina);
    const cut = (w, d) => rect(u - w, u + w, d, d - 0.034);
    for (const [half, h, d, tone] of [[0.29, 0.276, 0.161, t.slate], [0.215, 0.204, 0.172, t.shop]]) {
      const tip = cut(0.003, d), waist = cut(r * half, d);
      mass.loft(tip, waist, 2.66 - h, 2.66, tone);
      mass.loft(waist, tip, 2.66, 2.66 + h, tone);
    }
  }
  band(x - r, x + r, 3.94, 4.01, 0.156, t.lintel);
}

export function chapelLight(mass, f, x, r) {
  const { band } = f;
  leadedSash(mass, f, x, r);
  band(x - r - 0.1, x + r + 0.1, 0.73, 0.91, 0.21, t.precast);
  band(x - r - 0.14, x + r + 0.14, 4.49, 4.68, 0.18, t.precast);
  band(x - 0.134, x + 0.134, 4.45, 4.79, 0.22, t.lintel);
}

// Trim both brick panels and their mortar courses to the fascia.
// The survey circle can cut through either rake before the eave.
export function brickGable(mass, bricks, f, base, rise, start, end, tone,
  rakes = [[0, 0.17, 0.236, t.lintel], [0.21, 0.083, 0.171, t.cornice]]) {
  const x = f.length / 2;
  const height = u => rise * (1 - Math.abs(u - x) / x);
  const [a, b] = f.point(0), [c, d] = f.point(x);
  for (const [l, r] of [[start, x], [x, end]]) {
    const wall = brickPanel(r - l, rise, tone, { offset: -r, rise: base });
    const { position, uv } = wall.attributes;
    // Local +X runs back along the facade.
    for (const [i, u] of [r, l].entries()) {
      const h = height(u);
      position.setY(i, h - rise / 2);
      uv.setY(i, uv.getY(2) + (uv.getY(i) - uv.getY(2)) * h / rise);
    }
    if (!l) wall.setIndex([0, 2, 3]);
    if (r === f.length) wall.setIndex([1, 2, 3]);
    const [u, v] = f.point((l + r) / 2, 0.046);
    bricks.add(wall, u, base + rise / 2, v, Math.atan2(d - b, a - c));
    for (const [drop, width, depth, tone] of rakes) {
      bar(mass, f, l, base + height(l) - drop, r, base + height(r) - drop, width, depth, tone);
    }
  }
}

export function chapelGable(mass, bricks, f, base, rise, end) {
  brickGable(mass, bricks, f, base, rise, 0, end, t.masonry[0]);
  wheel(mass, f, f.length / 2, base + 1.82, 0.855);
}
