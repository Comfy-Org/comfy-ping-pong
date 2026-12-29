import { Color, ExtrudeGeometry, Float32BufferAttribute, Path, Shape } from 'three';
import { FRONTAGE as t, leafTints } from '../materials.js';
import { bar, roundel } from './NorthTrim.js';
import { brickFace, face, lights } from './StreetFront.js';
import { recessedDoor, revealDepth, revealHalf } from './TazewellEntry.js';

// Use the same shallow segment for the brick opening, steel frame and
// glass. The three display bays line up with the sashes above.
const inset = 0.34;
function paintedBays(width, top) {
  return [-1, 0, 1].map(j => ({
    j, x: width * (0.5 + j * 0.29),
    display: { sill: j ? 0.67 : 0.05, half: 1.04, spring: 3.17, rise: 0.192 },
    upper: Array.from({ length: 3 }, (_, i) => {
      const sill = 4.84 + (top - 4.54) * i / 3;
      return { sill, half: 0.53, spring: sill + 1.61, rise: 0.103 };
    }),
  }));
}

export function paintedShell(mass, bricks, ring, top, tone) {
  const { point, length: w } = face(mass, ring[2], ring[3]);
  const core = ring.slice();
  core[2] = point(0, -inset);
  core[3] = point(w, -inset);
  mass.block(core, { top, tone, roof: t.roofs[1], edges: false });

  // Cut all twelve lights out of one skin. The bond continues over the
  // spandrels, then turns into the jambs and the underside of each arch.
  const shape = new Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0, top);
  shape.lineTo(w, top);
  shape.lineTo(w, 0);
  shape.closePath();
  for (const { x, display, upper } of paintedBays(w, top)) {
    for (const { sill, half, spring, rise } of [display, ...upper]) {
      const cut = new Path();
      cut.moveTo(x - half, sill);
      cut.lineTo(x + half, sill);
      cut.lineTo(x + half, spring);
      cut.quadraticCurveTo(x, spring + 2 * rise, x - half, spring);
      cut.closePath();
      shape.holes.push(cut);
    }
  }
  const wall = new ExtrudeGeometry(shape, { depth: inset + 0.017, bevelEnabled: false, curveSegments: 12 });
  const { position, normal, uv } = wall.attributes;
  const tint = new Color(t.paint[3]), colors = [];
  for (let i = 0; i < position.count; i++) {
    const side = Math.abs(normal.getZ(i)) < 0.9;
    const u = side ? position.getZ(i) : position.getX(i);
    const v = Math.abs(normal.getY(i)) > 0.7 ? position.getX(i) : position.getY(i);
    uv.setXY(i, u / 1.76, v / 0.88);
    colors.push(tint.r, tint.g, tint.b);
  }
  wall.setAttribute('color', new Float32BufferAttribute(colors, 3));
  const [x, z] = core[3], [u, v] = core[2];
  bricks.add(wall, x, 0, z, Math.atan2(z - v, u - x));
}

function arch(mass, glass, wall, back, x, { half, spring, rise }) {
  const { rect } = back;
  // Follow the same twelve chords as the opening, including the two
  // shallowest segments at the crown. Stop the glass below the steel rim.
  const cut = (u, d) => {
    const r = Math.max(0.005, u * half);
    return rect(x - r, x + r, d, d - 0.01);
  };
  const y = u => spring + rise * (1 - u * u);
  for (let k = 0; k < 6; k++) {
    const a = (6 - k) / 6, b = (5 - k) / 6;
    mass.loft(cut(a, 0.061), cut(b, 0.061), y(a), y(b), t.tires);
    glass.loft(cut(a, 0.076), cut(b, 0.076), y(a) - 0.041, y(b) - 0.041, t.glass);
  }
  // The joints fan out from the intrados to the flat brick header.
  const count = half > 0.8 ? 19 : 11;
  const height = spring + rise + 0.23;
  for (let j = 0; j < count; j++) {
    const u = (2 * j + 1) / count - 1;
    const section = r => {
      const d = r / count - 0.008;
      return wall.rect(x + u * r - d, x + u * r + d, 0.055, 0.012);
    };
    mass.loft(section(half + 0.055), section(half + 0.23), y(u), height, t.paint[3], { soffit: true });
  }
  wall.band(x - half - 0.26, x + half + 0.26, height, height + 0.055, 0.087, t.masonry[2]);
}

function canopy(mass, { point, band }, x) {
  const rim = scale => Array.from({ length: 19 }, (_, j) => {
    const a = Math.PI * j / 18;
    return point(x - 1.98 * scale * Math.cos(a), 0.035 + 1.54 * scale * Math.sin(a));
  });
  mass.block(rim(1), { base: 3.74, top: 3.97, tone: t.silver, edges: false, soffit: true });
  mass.block(rim(1.015), { base: 3.97, top: 4.025, tone: t.slate, edges: false });
  mass.block(rim(0.975), { base: 3.723, top: 3.74, tone: t.recess, edges: false, soffit: true });
  for (const u of [x - 0.66, x + 0.66]) {
    band(u - 0.091, u + 0.091, 3.715, 3.74, 1.07, t.lintel, 0.88);
    // The two stays angle back to separate anchors below the centre sash.
    const rod = (v, d) => [point(v - 0.017, d), point(v + 0.017, d)];
    const anchor = x + (u - x) * 1.45;
    mass.loft(rod(u, 1.33), rod(anchor, 0.102), 4.02, 4.61, t.silver);
    band(anchor - 0.164, anchor + 0.164, 4.536, 4.645, 0.134, t.stone);
  }
}

// Elliptical pots sit in the strip between the shop wall and the brick walk.
function pot(mass, { point }, x, tone) {
  const ring = (r, d) => Array.from({ length: 10 }, (_, j) => {
    const a = j * Math.PI / 5;
    return point(x + r * Math.cos(a), 0.236 - d * Math.sin(a));
  });
  mass.loft(ring(0.24, 0.143), ring(0.37, 0.19), 0.015, 0.41, tone);
  mass.block(ring(0.397, 0.202), { base: 0.41, top: 0.48, tone, edges: false });
  mass.loft(ring(0.28, 0.146), ring(0.425, 0.216), 0.48, 0.66, leafTints[4]);
  mass.loft(ring(0.425, 0.216), ring(0.223, 0.129), 0.66, 0.84, leafTints[0], { cap: true });
  for (let i = 0; i < 14; i++) {
    const a = i * Math.PI / 7;
    const u = x + Math.cos(a) * 0.35, d = 0.23 + Math.sin(a) * 0.172;
    const leaf = [point(u - 0.064, d), point(u + 0.064, d)];
    mass.loft([point(x - 0.038, 0.21), point(x + 0.038, 0.21)], leaf, 0.61, 0.87 + 0.078 * Math.sin(i * 13), leafTints[i % 5]);
  }
}

// Fluted terracotta tubs by the door and smaller pots under the two
// displays. Flatten the backs against the wall to clear the brick walk.
function entryPlant(mass, { point }, x, small) {
  const w = small ? 0.31 : 0.47, h = small ? 0.32 : 0.54;
  const section = (a, r) => point(x + w * r * Math.cos(a), 0.235 - 0.187 * r * Math.sin(a));
  const ring = r => Array.from({ length: 16 }, (_, j) => section(Math.PI * j / 8, r));
  const clay = small ? t.stone : t.masonry[0];
  mass.loft(ring(0.67), ring(0.94), 0, h - 0.08, clay);
  mass.block(ring(1), { base: h - 0.08, top: h, tone: clay, roof: t.bronze, edges: false });
  for (let j = 0; j < 9; j++) {
    const a = -Math.PI * (j + 0.5) / 9;
    const rib = r => [section(a - 0.048, r), section(a + 0.048, r)];
    mass.loft(rib(0.71), rib(0.97), 0.02, h - 0.08, small ? t.cornice : t.masonry[1]);
  }
  // Fold the leaves forward over the rim, clear of the projecting sill.
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4, r = i % 2 ? 0.87 : 1.19;
    const leaf = (d, s) => {
      const u = x + w * d * Math.cos(a), z = 0.33 + 0.081 * d * Math.sin(a);
      return [point(u - s, z), point(u + s, z)];
    };
    const y = h + (small ? 0.48 : 0.23) + 0.095 * Math.sin(i * 5);
    const tone = leafTints[i % leafTints.length];
    const crest = leaf(r * 0.76, 0.082);
    mass.loft(leaf(0.26, 0.025), crest, h, y, tone);
    mass.loft(leaf(r, 0.008), crest, y - 0.11, y, tone);
  }
}

export function paintedFront(mass, glass, wall, top) {
  const { point, length: w } = wall;
  const f = face(mass, point(0, -inset), point(w, -inset));
  const { band, panel } = f;
  for (const { x, j, display, upper } of paintedBays(w, top)) {
    for (const [i, opening] of upper.entries()) {
      const { sill, spring, half } = opening;
      lights(glass, f, x - half, x + half, sill, spring, 2, t.tires, i + j + 1);
      panel(x - half, x + half, sill + 0.77, sill + 0.838, t.tires, 0.114);
      wall.band(x - 0.637, x + 0.637, sill - 0.102, sill + 0.01, 0.158, t.cornice, -inset);
      arch(mass, glass, wall, f, x, opening);
    }
    const l = x - display.half, r = x + display.half;
    if (j) lights(glass, f, l, r, display.sill, display.spring, 3, t.tires, j + 1);
    else {
      // The single glazed door has narrower sidelights than the display bays.
      for (const [a, b] of [[l, x - 0.532], [x - 0.532, x + 0.532], [x + 0.532, r]]) {
        lights(glass, f, a, b, display.sill, display.spring, 1, t.tires, 1);
      }
      for (const u of [l, x + 0.532]) panel(u, u + 0.508, 1.57, 1.632, t.tires, 0.119);
      band(x - 0.53, x + 0.53, 0.064, 0.167, 0.158, t.tires);
      wall.band(l, r, 0, 0.064, 0.28, t.precast, -inset);
      panel(x - 0.46, x + 0.46, 0.16, 0.294, t.tires, 0.128);
      for (const u of [x - 0.426, x + 0.426]) {
        panel(u - 0.039, u + 0.039, 0.29, 2.13, t.tires, 0.119);
      }
    }
    arch(mass, glass, wall, f, x, display);
    for (const u of [l, r]) band(u - 0.055, u + 0.055, display.sill, display.spring, 0.125, t.tires);
    panel(l, r, 2.62, 2.697, t.tires, 0.117);
    if (j) {
      wall.band(l - 0.11, r + 0.11, 0.554, display.sill, 0.218, t.precast, -inset);
      panel(l, r, 1.57, 1.632, t.tires, 0.119);
      // Low slatted openings between the brick returns below the displays.
      wall.panel(x - 0.61, x + 0.61, 0.06, 0.55, t.tires, 0.106);
      for (let i = 0; i < 4; i++) {
        const y = 0.112 + i * 0.1;
        wall.panel(x - 0.566, x + 0.566, y, y + 0.039, t.recess, 0.119);
      }
    } else {
      band(x - 0.57, x + 0.57, 2.13, 2.22, 0.158, t.tires);
      for (const s of [-1, 1]) {
        const u = x + s * 0.532;
        band(u - 0.047, u + 0.047, 0.06, 2.13, 0.156, t.tires);
        entryPlant(mass, wall, x + s * 1.78, false);
        entryPlant(mass, wall, x + s * 2.74, true);
      }
      band(x - 0.46, x - 0.423, 0.88, 1.36, 0.191, t.shop, 0.065);
    }
  }
  canopy(mass, wall, w / 2);
  wall.band(0, w, top - 0.49, top - 0.31, 0.142, t.paint[3]);
  wall.band(0, w, top - 0.31, top - 0.23, 0.213, t.masonry[2]);
  wall.band(0, w, top - 0.23, top, 0.276, t.paint[3]);
  wall.band(0, w, top, top + 0.074, 0.304, t.bronze, -0.17);
}

// The adjoining brown frontage has tapered brick heads, pale keystones
// and small diamond lights. The middle spandrels carry inset cast panels.
function stoneWindow(mass, glass, f, x, sill, head, seed) {
  const { band, panel, rect } = f;
  const l = x - 0.657, r = x + 0.657;
  lights(glass, f, l, r, sill, head, 1, t.tires, seed);
  panel(l, r, (sill + head) / 2 - 0.19, (sill + head) / 2 - 0.117, t.tires, 0.098);
  band(l - 0.119, r + 0.119, sill - 0.1, sill, 0.241, t.precast);
  const y = head - 0.429;
  band(l, r, y - 0.064, y, 0.133, t.tires);
  for (let j = 0; j < 4; j++) {
    const u = l + j * (r - l) / 4, v = u + (r - l) / 4;
    bar(mass, f, u, y, v, head - 0.066, 0.027, 0.129, t.tires);
    bar(mass, f, v, y, u, head - 0.066, 0.027, 0.129, t.tires);
  }
  const headCut = r => rect(x - r, x + r, 0.11, 0.026);
  mass.loft(headCut(0.688), headCut(0.89), head, head + 0.312, t.masonry[0], { cap: true });
  for (const s of [-1, 1]) {
    for (let j = 1; j < 6; j++) {
      bar(mass, f, x + s * 0.114 * j, head, x + s * 0.148 * j, head + 0.31, 0.018, 0.124, t.cornice);
    }
    const u = x + s * 0.739;
    band(u - 0.106, u + 0.106, head - 0.172, head, 0.169, t.lintel);
  }
  const key = r => rect(x - r, x + r, 0.211, 0.092);
  mass.loft(key(0.103), key(0.185), head - 0.042, head + 0.381, t.precast, { cap: true });
}

function relief(mass, f, x, y, carved) {
  const { band, panel } = f;
  band(x - 0.582, x + 0.582, y, y + 0.55, 0.131, t.precast);
  panel(x - 0.51, x + 0.51, y + 0.068, y + 0.482, t.stone, 0.142, t.cornice);
  if (!carved) {
    band(x - 0.451, x + 0.451, y + 0.117, y + 0.433, 0.17, t.lintel, 0.137);
    return;
  }
  for (const s of [-1, 1]) {
    const end = x + s * 0.45, mid = x + s * 0.253;
    for (const h of [-1, 1]) {
      const tip = y + 0.275 + h * 0.145;
      bar(mass, f, x, y + 0.275, mid, tip, 0.049, 0.188, t.lintel);
      bar(mass, f, mid, tip, end, y + 0.275, 0.049, 0.188, t.lintel);
    }
  }
  band(x - 0.087, x + 0.087, y + 0.185, y + 0.365, 0.218, t.precast, 0.13);
}

export function stoneFront(mass, glass, bricks, f, top) {
  const { band, length: w } = f;
  const pitch = w / 3;
  const entry = w - pitch / 2;
  const back = face(mass, f.point(0, -revealDepth), f.point(w, -revealDepth));
  band(0, entry - revealHalf, 0, 0.43, 0.12, t.precast, -revealDepth);
  band(entry + revealHalf, w, 0, 0.43, 0.12, t.precast);
  // Projecting brick courses stop at each reveal. Carry the same
  // joints across the low spandrels beneath the two windows.
  for (let i = 0; i < 12; i++) {
    const y = 0.53 + i * 0.26;
    const strip = (a, b) => band(a, b, y, y + 0.072, 0.076, t.masonry[0]);
    if (y < 0.92) strip(0, entry - 1.034);
    else {
      strip(0, pitch / 2 - 0.81);
      strip(pitch / 2 + 0.81, pitch * 1.5 - 0.81);
      strip(pitch * 1.5 + 0.81, entry - 1.034);
    }
    strip(entry + 1.034, w);
  }
  band(0, w, 3.61, 3.78, 0.27, t.precast, -revealDepth);
  band(0, w, 3.78, 3.86, 0.34, t.lintel, -revealDepth);
  for (let i = 0; i < 3; i++) {
    const x = (i + 0.5) * pitch;
    if (i < 2) {
      stoneWindow(mass, glass, back, x, 1.08, 3.11, i);
      band(x - revealHalf, x + revealHalf, 0.943, 1.06, 0.177, t.lintel, -revealDepth);
      band(x - revealHalf, x + revealHalf, 3.11, 3.61, 0.097, t.precast, -revealDepth);
      band(x - 0.62, x + 0.62, 3.18, 3.53, 0.109, t.cornice);
      roundel(mass, f, x, 3.35, 0.141, 0.169, t.lintel, 10);
      for (const s of [-1, 1]) {
        bar(mass, f, x + s * 0.124, 3.34, x + s * 0.51, 3.46, 0.051, 0.157, t.precast);
        bar(mass, f, x + s * 0.124, 3.34, x + s * 0.46, 3.24, 0.051, 0.157, t.precast);
      }
      for (const s of [-1, 1]) {
        const u = x + s * 0.792;
        band(u - 0.124, u + 0.124, 0.95, 3.18, 0.128, t.precast, -revealDepth);
        for (const d of [-0.056, 0.056]) band(u + d - 0.018, u + d + 0.018, 1.06, 2.91, 0.154, t.lintel, 0.122);
        band(u - 0.15, u + 0.15, 2.95, 3.13, 0.191, t.lintel, 0.11);
      }
    } else {
      recessedDoor(mass, glass, f, x);
      for (const s of [-1, 1]) {
        const u = x + s * 1.034;
        band(u - 0.147, u + 0.147, 0, 3.28, 0.254, t.precast);
        band(u - 0.182, u + 0.182, 0, 0.44, 0.29, t.stone);
        band(u - 0.218, u + 0.218, 3.07, 3.28, 0.34, t.lintel);
        for (let j = 1; j < 5; j++) {
          const y = 0.44 + j * 0.526;
          f.panel(u - 0.147, u + 0.147, y, y + 0.018, t.cornice, 0.262);
        }
        for (let j = -2; j <= 2; j++) {
          const flute = u + j * 0.059;
          band(flute - 0.017, flute + 0.017, 3.083, 3.256, 0.387, t.precast, 0.326);
        }
        pot(mass, f, x + s * 1.24, t.bronze);
      }
      band(x - 1.27, x + 1.27, 3.28, 3.52, 0.42, t.precast);
      band(x - 1.36, x + 1.36, 3.52, 3.62, 0.54, t.lintel);
    }
    for (const y of [4.03, 7.42]) {
      relief(mass, back, x, y, y > 7);
      stoneWindow(mass, glass, back, x, y + 0.791, y + 2.62, i);
    }
  }
  for (let j = 0; j <= 3; j++) {
    const x = j === 0 ? 0.28 : j === 3 ? w - 0.28 : pitch * j;
    // The small cast rosettes sit directly on the brick piers.
    band(x - 0.278, x + 0.278, top - 1.018, top - 0.69, 0.083, t.precast);
    roundel(mass, f, x, top - 0.85, 0.148, 0.137, t.cornice, 10);
    roundel(mass, f, x, top - 0.85, 0.091, 0.183, t.lintel, 8);
    for (const s of [-1, 1]) {
      bar(mass, f, x + s * 0.116, top - 0.93, x + s * 0.226, top - 0.764, 0.047, 0.124, t.lintel);
    }
  }
  band(0, w, top - 0.62, top - 0.47, 0.18, t.bronze);
  band(0, w, top - 0.47, top + 0.04, 0.23, t.masonry[2]);
  brickFace(bricks, f.point(0, 0.23), f.point(w, 0.23), top + 0.04, t.masonry[2],
    top - 0.47, { rise: top - 0.47 });
  band(0, w, top + 0.04, top + 0.12, 0.262, t.stone, -0.19);
}
