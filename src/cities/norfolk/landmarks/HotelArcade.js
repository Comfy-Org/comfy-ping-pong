import { FRONTAGE as t } from '../materials.js';
import { bar } from './NorthTrim.js';
import { brickFace, face, lights } from './StreetFront.js';

// Centre of the third of the four bays, shared with the walk below.
export const hotelAxis = width => width * 5 / 8;
export const pierOffset = 6.36;
export const endBay = axis => (axis - pierOffset - 0.59) / 2;
const recess = 0.92, side = 4.14, radius = 1.16, portal = 1.91;
const margin = radius + 0.18;
const arcadeBounds = x => [endBay(x) - margin, x + side + margin];

// The side windows sit behind the same stone face as the arcade.
// Leave masonry at the corners, including the short stepped return.
const returnDepth = 0.32, corner = 0.28;

export function hotelShell(mass, bricks, ring, top, tone, spans) {
  const outline = [];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], span = spans[i];
    outline.push(a);
    if (!span) return brickFace(bricks, a, b, top, tone);
    const { point, length } = span.wall;
    // At the survey rim the plain brick continues behind the last bay.
    if (span.start > 0) brickFace(bricks, a, point(0), top, tone);
    if (span.end < span.length) brickFace(bricks, point(length), b, top, tone);
    const front = i === 3, depth = front ? recess : returnDepth;
    const [l, r] = front ? arcadeBounds(hotelAxis(length)) : [corner, length - corner];
    outline.push(point(l), point(l, -depth), point(r, -depth), point(r));
  });
  mass.block(outline, { top, tone, roof: t.roofs[1] });
}

// Stone courses stop at the opening. The curved soffit, outer stone
// moulding and glass follow the same chords so the arch stays open
// all the way back to the fanlight, even from beneath the canopy.
function arch(mass, glass, f, x, r, y, depth, entrance) {
  const { rect, band } = f;
  const outer = r + (entrance ? 0.267 : 0.19), front = entrance ? 0.486 : 0.253;
  const half = (radius, h) => Math.sqrt(Math.max(0, radius * radius - h * h));
  const cut = (h, sign, edge, d, back) => {
    // Keep a finite section at the spring line under the glazing bar.
    const a = x + sign * Math.min(r - 0.001, half(r, h)), b = x + sign * edge;
    return rect(Math.min(a, b), Math.max(a, b), d, back);
  };
  const heights = Array.from({ length: 11 }, (_, i) => r * Math.sin(i * Math.PI / 20));
  const start = Math.asin(r / outer);
  for (let i = 1; i <= 4; i++) heights.push(outer * Math.sin(start + (Math.PI / 2 - start) * i / 4));
  for (let i = 1; i < heights.length; i++) {
    const a = heights[i - 1], b = heights[i];
    for (const sign of [-1, 1]) {
      const rim = h => cut(h, sign, Math.max(0.004, half(outer, h)), front, 0.038);
      mass.loft(rim(a), rim(b), y + a, y + b, t.lintel);
      if (i <= 10) {
        const wall = h => cut(h, sign, r, 0.038, -recess);
        mass.loft(wall(a), wall(b), y + a, y + b, t.lintel);
      }
    }
    if (i <= 10) {
      const pane = h => {
        const w = Math.max(0.004, half(r, h));
        return rect(x - w, x + w, depth + 0.068, depth + 0.052);
      };
      glass.loft(pane(a), pane(b), y + a, y + b, t.glass);
    }
  }
  for (let i = 1; i < 12; i++) {
    const a = i * Math.PI / 12;
    bar(mass, f, x + r * Math.cos(a), y + r * Math.sin(a),
      x + outer * Math.cos(a), y + outer * Math.sin(a), 0.018, front + 0.009, t.cornice);
  }
  band(x - r, x + r, y - 0.06, y + 0.034, depth + 0.144, t.tires, depth);
  for (const s of [-1, 1]) {
    const u = x + s * (entrance ? r / 2 : r / 3);
    band(u - 0.029, u + 0.029, y, y + half(r, u - x), depth + 0.122, t.tires, depth);
  }
}

// Open metal circles in the glass, including the two visible below
// the entrance canopy. Leave the sky reflections continuous behind them.
function tracery(mass, f, x, y, r, depth) {
  // Put a horizontal chord at the crown and foot of the circle.
  const step = Math.PI / 9;
  for (let i = 0; i < 18; i++) {
    const a = i * step, b = a + step;
    bar(mass, f, x + r * Math.cos(a), y + r * Math.sin(a),
      x + r * Math.cos(b), y + r * Math.sin(b), 0.036, depth, t.tires);
  }
}

// The dark drum turns back to the fixed sidelights. Its curved glazing
// stops at the two leading stiles, with the door leaves on the chord.
function vestibule(mass, glass, f, back, x) {
  const { point, band } = f;
  const width = 1.25, door = 0.84;
  const bow = u => -0.82 + 0.76 * (1 - (u / width) ** 2);
  const screen = face(mass, point(x - door, bow(door)), point(x + door, bow(door)));
  lights(glass, screen, 0, 2 * door, 0.042, 2.44, 2, t.tires);
  screen.band(door - 0.045, door + 0.045, 0.042, 2.44, 0.114, t.tires);
  screen.band(0, 2 * door, 0.042, 0.176, 0.126, t.slate);
  band(x - portal, x + portal, 0, 0.029, 0.09, t.precast, -recess);
  band(x - width, x + width, 0.029, 0.043, 0.013, t.slate, -recess);
  back.band(x - portal, x + portal, 2.53, 2.89, 0.213, t.bronze);
  const rim = d => Array.from({ length: 17 }, (_, i) => {
    const u = i / 8 - 1;
    return point(x + (width + d) * u, bow(width * u) + d);
  });
  mass.block(rim(0.092), { base: 2.41, top: 2.97, tone: t.slate, soffit: true, edges: false });
  for (const y of [2.4, 2.928]) {
    mass.block(rim(0.126), { base: y, top: y + 0.054, tone: t.bronze, soffit: true, edges: false });
  }
  for (const s of [-1, 1]) {
    const u = x + s * width, post = x + s * door;
    const l = Math.min(u, x + s * portal), r = Math.max(u, x + s * portal);
    lights(glass, back, l, r, 0.05, 2.53, 1, t.tires, 1);
    back.band(l, r, 0.038, 0.22, 0.154, t.slate);
    for (const y of [0.95, 1.76]) back.band(l, r, y, y + 0.067, 0.126, t.tires);
    back.band(u - 0.056, u + 0.056, 0.042, 2.54, 0.193, t.tires);
    band(post - 0.068, post + 0.068, 0.043, 2.44, bow(door) + 0.164, t.slate, bow(door) - 0.12);
    const leaf = door + s * door / 2;
    screen.band(leaf - 0.34, leaf + 0.34, 0.94, 1, 0.169, t.silver, 0.063);
    const at = i => {
      const u = door + (width - door) * i / 5;
      return point(x + s * u, bow(u));
    };
    for (let i = 0; i < 5; i++) {
      const [from, to] = s < 0 ? [at(i + 1), at(i)] : [at(i), at(i + 1)];
      glass.panel(from, to, 0.14, 2.43, t.recess, 0, t.windows[0]);
      const strip = face(mass, from, to);
      strip.band(0, strip.length, 0.043, 0.16, 0.039, t.slate, -0.031);
    }
  }
}

// The stone joints follow the same levels around the arcade and both wings.
function stoneCourses({ band, panel }, depth) {
  return (l, r, base, high, solid = true) => {
    if (solid) band(l, r, base, high, 0.038, t.lintel, -depth);
    else panel(l, r, base, high, t.lintel, 0.038);
    for (let i = 1; i <= 13; i++) {
      const y = i * 0.537;
      if (y >= base && y + 0.035 <= high) panel(l, r, y, y + 0.035, t.cornice, 0.044);
    }
  };
}

// Turn the light stone courses around the arcade. Run the joints only
// through the solid parts of the wall, including the narrow sash piers.
export function hotelPodium(mass, glass, f, top) {
  const { point, band, panel, length: w } = f;
  const count = Math.max(1, Math.round(w / 4.7)), pitch = w / count;
  const back = face(mass, point(0, -returnDepth), point(w, -returnDepth));
  const stone = stoneCourses(f, returnDepth);
  band(0, w, 0, 0.3, 0.048, t.bronze, -returnDepth);
  band(0, w, 0.3, 0.61, 0.13, t.precast, -returnDepth);
  band(0, w, 3.82, 4.17, 0.29, t.cornice);
  band(0, w, 4.17, 4.26, 0.23, t.lintel);
  for (let j = 0; j < count; j++) {
    const a = j * pitch, b = a + pitch, x = (a + b) / 2;
    const l = a + 0.39, r = b - 0.39;
    stone(a, l, 0.58, 3.47);
    stone(r, b, 0.58, 3.47);
    stone(a, b, 3.47, 4.754);
    stone(a, b, 7.08, top);
    stone(x - pitch * 0.05, x + pitch * 0.05, 4.754, 7.08);

    // Deep bronze glazing bars continue through the divided transom.
    // Slope the stone sill from the recessed frame to the drip edge.
    const panes = Math.max(2, Math.round((r - l) / 1.42));
    lights(glass, back, l, r, 0.692, 2.77, panes, t.bronze, j);
    lights(glass, back, l, r, 2.77, 3.47, panes * 2, t.bronze, j + 2);
    for (let k = 0; k <= panes; k++) {
      const u = l + k * (r - l) / panes;
      back.band(u - 0.039, u + 0.039, 0.692, 3.47, 0.151, t.bronze);
    }
    back.band(l, r, 2.7, 2.82, 0.164, t.bronze);
    back.band(l, r, 2.21, 2.26, 0.115, t.bronze);
    const sill = d => f.rect(l - 0.12, r + 0.12, d, -returnDepth);
    mass.loft(sill(0.214), sill(0.214), 0.59, 0.692, t.precast, { soffit: true });
    mass.loft(sill(0.214), sill(-0.214), 0.692, 0.748, t.lintel, { cap: true });
    band(l - 0.144, r + 0.144, 3.47, 3.568, 0.217, t.precast, 0.038);
    panel(l + 0.046, r - 0.046, 3.59, 3.799, t.cornice, 0.064);

    for (const sign of [-1, 1]) {
      const u = x + sign * pitch * 0.2, half = pitch * 0.15;
      const outer = u + sign * half, end = x + sign * pitch / 2;
      stone(Math.min(outer, end), Math.max(outer, end), 4.754, 7.08);
      lights(glass, back, u - half, u + half, 4.754, 7.08, 2, t.bronze, j + 1);
      back.band(u - half, u + half, 5.93, 6.01, 0.139, t.bronze);
      back.band(u - 0.032, u + 0.032, 4.754, 7.08, 0.128, t.bronze);
      for (const d of [u - half - 0.044, u + half + 0.044]) {
        band(d - 0.042, d + 0.042, 4.754, 7.08, 0.126, t.precast);
      }
      band(u - half - 0.12, u + half + 0.12, 4.604, 4.754, 0.176, t.precast, -returnDepth);
      band(u - half - 0.11, u + half + 0.11, 7.08, 7.211, 0.164, t.lintel);
      band(u - 0.105, u + 0.105, 7.038, 7.271, 0.194, t.precast);
      const jamb = x + sign * (pitch / 2 - 0.343);
      band(jamb - 0.045, jamb + 0.045, 0.69, 3.47, 0.116, t.precast);
      band(jamb - 0.052, jamb + 0.052, 2.7, 2.82, 0.153, t.bronze);
      band(jamb - 0.077, jamb + 0.077, 3.47, 3.801, 0.201, t.lintel);
      const p = end - sign * 0.129;
      band(p - 0.126, p + 0.126, 4.17, 4.44, 0.243, t.cornice);
      band(p - 0.126, p + 0.126, 7.19, 7.42, 0.248, t.precast);
    }
    if (j) band(a - 0.24, a + 0.24, 0.12, top - 0.35, 0.16, t.precast);
  }
}

export function hotelArcade(mass, glass, f, top) {
  const { length: w, point, band, panel } = f;
  const x = hotelAxis(w);
  const stone = stoneCourses(f, recess);
  // The second-storey sash pairs share a continuous stone sill.
  // Carry the horizontal joints across the narrow pier between them.
  const inset = -0.26;
  const sash = face(mass, point(0, inset), point(w, inset));
  function windowPair(u, l, r, base, seed) {
    const sill = 5.02, head = 6.84;
    stone(l, r, base, sill);
    stone(l, r, head, top);
    stone(u - 0.12, u + 0.12, sill, head);
    for (const [a, b] of [[l, u - 0.12], [u + 0.12, r]]) {
      lights(glass, sash, a, b, sill, head, 1, t.bronze, seed);
      sash.band(a, b, 5.89, 5.96, 0.124, t.bronze);
      sash.band(a, b, head - 0.07, head, 0.112, t.tires);
    }
    band(l - 0.07, r + 0.07, sill - 0.098, sill + 0.008, 0.174, t.precast, inset);
  }

  const [wallStart, wallEnd] = arcadeBounds(x);
  // Retain the thin end panels and plinth along the tapered sidewalk.
  for (const [l, r] of [[0, wallStart], [wallEnd, w]]) {
    stone(l, r, 0.01, top, false);
    panel(l, r, 0, 0.58, t.precast, 0.056, t.lintel);
  }
  let start = wallStart;
  const end = endBay(x);
  for (const u of [end, x - side, x, x + side]) {
    const entrance = u === x;
    const r = entrance ? portal : radius, spring = entrance ? 5.14 : 2.54;
    const depth = entrance ? -recess : -0.29;
    const l = u - r, right = u + r;
    stone(start, l, 0, top);
    if (entrance) stone(l, right, spring + r, top);
    else windowPair(u, l, right, spring + r, u === end ? 1 : 2);
    start = right;
    arch(mass, glass, f, u, r, spring, depth, entrance);
    const back = face(mass, point(0, depth), point(w, depth));
    if (entrance) {
      vestibule(mass, glass, f, back, x);
      lights(glass, back, l, right, 2.89, spring, 4, t.tires, 2);
      back.band(l, right, 3.04, 3.14, 0.14, t.tires);
      for (const post of [u - r / 2, u, u + r / 2]) {
        back.band(post - 0.029, post + 0.029, 3.14, spring, 0.135, t.tires);
      }
      for (const s of [-1, 1]) tracery(mass, back, u + s * r / 2, 3.58, 0.44, 0.159);
    } else {
      stone(l, right, 0, 0.61);
      lights(glass, back, l, right, 0.61, spring, 3, t.tires, 2);
      back.band(l, right, 2.22, 2.284, 0.135, t.tires);
      for (const s of [-1, 1]) {
        const post = u + s * r / 3;
        back.band(post - 0.029, post + 0.029, 0.61, spring, 0.122, t.tires);
        const jamb = u + s * (r + 0.042);
        band(jamb - 0.052, jamb + 0.052, 0.61, spring, 0.181, t.precast, depth);
      }
      tracery(mass, back, u, spring + 0.464, 0.39, 0.154);
      band(l - 0.09, right + 0.09, 0.48, 0.614, 0.218, t.precast, depth);
    }
  }
  stone(start, wallEnd, 0, top);
  panel(wallStart, x - portal, 0, 0.58, t.precast, 0.056, t.lintel);
  panel(x + portal, wallEnd, 0, 0.58, t.precast, 0.056, t.lintel);
}
