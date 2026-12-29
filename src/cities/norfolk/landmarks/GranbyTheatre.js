import * as THREE from 'three';
import { FRONTAGE } from '../materials.js';
import { roundel } from './NorthTrim.js';
import { face } from './StreetFront.js';

const { bronze, cornice, lintel, paint, recess, shop, silver, slate, tires, windows } = FRONTAGE;

// The three pairs of dark doors share a transom. Set the brass shoes,
// meeting stiles and pulls inside the splayed stone cheeks.
export function theatreDoors(panes, f) {
  const { length: w, point, band, panel } = f;
  const pitch = (w - 0.14) / 3;
  band(0, w, 0, 3.42, 0.046, tires);
  band(0, w, 0, 0.036, 0.36, silver);
  band(0, w, 2.48, 2.61, 0.146, bronze);
  band(0, w, 2.61, 2.66, 0.139, shop);
  for (let i = 0; i < 3; i++) {
    const a = 0.07 + i * pitch, b = a + pitch, x = (a + b) / 2;
    panes.panel(point(a + 0.08), point(b - 0.08), 2.67, 3.32, tires, 0.067, windows[2]);
    for (const s of [-1, 1]) {
      const l = s < 0 ? a + 0.068 : x + 0.009, r = s < 0 ? x - 0.009 : b - 0.068;
      band(l, r, 0.04, 2.48, 0.092, bronze);
      panel(l + 0.025, r - 0.025, 0.066, 0.226, shop, 0.106, lintel);
      panel(l + 0.057, r - 0.057, 0.34, 0.91, tires, 0.105);
      panel(l + 0.083, r - 0.083, 0.375, 0.874, bronze, 0.115);
      panes.panel(point(l + 0.079), point(r - 0.079), 1.04, 2.37, tires, 0.112, recess);
      const t = x + s * 0.073;
      band(t - 0.038, t + 0.038, 0.93, 1.39, 0.143, shop, 0.09);
      for (const y of [1, 1.3]) band(t - 0.018, t + 0.018, y, y + 0.035, 0.206, bronze, 0.14);
      band(t - 0.017, t + 0.017, 1, 1.335, 0.224, shop, 0.197);
    }
  }
  for (let i = 0; i <= 3; i++) {
    const x = 0.07 + i * pitch;
    band(x - 0.07, x + 0.07, 0.037, 3.42, 0.163, bronze);
    panel(x - 0.042, x + 0.042, 0.19, 3.34, recess, 0.172);
  }
}

// Faceted wall lanterns on the two outer piers. Keep the end caps
// and ribs in the masonry batch and the glass with the existing lamps.
function sconce(mass, f, put, lamps, x) {
  const { band, rect } = f;
  // Fit both crowns below the overhanging shop fascia next door.
  band(x - 0.175, x + 0.175, 2.5, 3.46, 0.24, bronze, 0.12);
  for (const s of [-1, 1]) {
    const a = x + s * 0.127;
    band(a - 0.022, a + 0.022, 2.55, 3.41, 0.394, slate, 0.231);
    band(a - 0.009, a + 0.009, 2.57, 3.39, 0.406, silver, 0.39);
  }
  put(lamps, new THREE.BoxGeometry(0.219, 0.78, 0.14), x, 2.98, 0.308);
  const cap = r => rect(x - r, x + r, 0.274 + r, 0.22);
  mass.loft(cap(0.052), cap(0.159), 2.464, 2.596, bronze, { cap: true, soffit: true });
  mass.loft(cap(0.159), cap(0.052), 3.364, 3.496, bronze, { cap: true, soffit: true });
}

// Two ranks of carved leaves flare out from the neck below a pair
// of scrolls. The central leaf sits proud of the two outer fans.
export function theatrePier({ mass, stone, lamps }, f, put, x, outer) {
  const { band, rect, panel } = f;
  if (outer) sconce(mass, f, put, lamps, x + Math.sign(f.length / 2 - x) * 0.124);
  band(x - 0.414, x + 0.414, 7.163, 7.24, 0.252, lintel);
  band(x - 0.42, x + 0.42, 7.24, 7.31, 0.294, slate);
  const cup = (w, d) => rect(x - w, x + w, d, 0.11);
  mass.loft(cup(0.36, 0.25), cup(0.49, 0.435), 7.31, 7.83, paint[1]);
  for (let j = -2; j <= 2; j++) {
    const t = x + j * 0.165, y = 7.69 - Math.abs(j) * 0.072;
    const leaf = (a, r, d) => rect(a - r, a + r, d, d - 0.132);
    mass.loft(leaf(x + j * 0.127, 0.049, 0.3), leaf(t, 0.086, 0.505), 7.304, y, silver);
    mass.loft(leaf(t, 0.086, 0.505), leaf(t, 0.03, 0.55), y, y + 0.071, lintel, { cap: true });
    const bud = x + j * 0.129;
    mass.loft(leaf(bud, 0.038, 0.335), leaf(bud, 0.065, 0.492), 7.31, 7.441, paint[1]);
    mass.loft(leaf(bud, 0.065, 0.492), leaf(bud, 0.026, 0.532), 7.441, 7.49, lintel, { cap: true });
  }
  for (const sign of [-1, 1]) {
    const t = x + sign * 0.326;
    put(stone, new THREE.TorusGeometry(0.103, 0.036, 5, 12), t, 7.716, 0.48);
    panel(t - 0.073, t + 0.073, 7.643, 7.789, slate, 0.46);
  }
  band(x - 0.51, x + 0.51, 7.817, 7.913, 0.51, lintel);
  band(x - 0.54, x + 0.54, 7.913, 7.973, 0.56, silver);
  band(x - 0.248, x + 0.248, 8.292, 8.78, 0.237, lintel, 0.19);
  panel(x - 0.048, x + 0.048, 8.49, 8.586, slate, 0.245);
}

// Sweep the stepped stone section around the opening. Local +Z faces
// the street. Split the normals at the fillets to keep the ledges crisp.
function moulding(profile, angle, segments) {
  const section = profile.map(([r, depth]) => new THREE.Vector2(r, -depth));
  const g = new THREE.LatheGeometry(section, segments, -Math.PI / 2, angle)
    .rotateX(-Math.PI / 2).toNonIndexed();
  g.computeVertexNormals();
  return g;
}

// Two round lights sit in curved triangular frames above the fanlight.
// Cut the openings in the same slab so the stone returns to the glass.
export function theatreArch({ mass, stone }, f, put, c, half, inset) {
  const { band, rect, panel } = f;
  const spring = 5.22, rx = 2.54, ry = 2.07;
  const slab = new THREE.Shape();
  slab.moveTo(-half, 0);
  slab.lineTo(-half, 2.7);
  slab.lineTo(half, 2.7);
  slab.lineTo(half, 0);
  slab.absellipse(0, 0, rx, ry, 0, Math.PI, false);
  slab.closePath();
  const arch = moulding([
    [2.47, 0], [2.47, 0.14], [2.51, 0.18], [2.55, 0.18], [2.55, 0.12],
    [2.6, 0.12], [2.64, 0.215], [2.72, 0.215], [2.74, 0.19], [2.74, 0.04],
  ], Math.PI, 48);
  put(stone, arch.scale(1, ry / rx, 1), c, spring, 0);

  for (const sign of [-1, 1]) {
    const dx = sign * 2.23, x = c + dx, y = 7.13;
    const eye = new THREE.Path();
    eye.absarc(dx, y - spring, 0.33, 0, 2 * Math.PI, false);
    slab.holes.push(eye);
    panel(x - 0.34, x + 0.34, y - 0.34, y + 0.34, slate, -0.05, windows[0]);
    put(stone, moulding([
      [0.31, 0], [0.31, 0.14], [0.34, 0.17], [0.36, 0.17], [0.39, 0.11], [0.39, 0.04],
    ], 2 * Math.PI, 32), x, y, 0);

    const frame = new THREE.Shape();
    frame.moveTo(sign * 0.59, 7.63);
    frame.lineTo(sign * 2.69, 7.63);
    frame.lineTo(sign * 2.69, 6.02);
    frame.quadraticCurveTo(sign * 1.97, 7.1, sign * 0.59, 7.63);
    const field = new THREE.Path();
    field.moveTo(sign * 0.87, 7.574);
    field.quadraticCurveTo(sign * 1.97, 7.09, sign * 2.634, 6.2);
    field.lineTo(sign * 2.634, 7.574);
    field.closePath();
    frame.holes.push(field);
    put(stone, new THREE.ExtrudeGeometry(frame, {
      depth: 0.072, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 1,
    }), c, 0, 0.05);

    // Small dark bosses follow the outer border and the curve of the arch.
    const boss = (u, v) => roundel(mass, f, c + sign * u, v, 0.022, 0.082, bronze, 5);
    for (let j = 0; j < 6; j++) boss(0.34 + j * 0.44, 7.754);
    for (let j = 0; j < 4; j++) boss(2.785, 7.42 - j * 0.36);
    // The gap narrows where the frame meets the arch.
    boss(0.34, 7.55);
    boss(0.79, 7.45);
    boss(1.23, 7.275);
    boss(1.61, 7.065);
    boss(1.94, 6.823);
  }
  put(stone, new THREE.ExtrudeGeometry(slab, { depth: 0.45, bevelEnabled: false }), c, spring, inset);

  band(c - half, c + half, 7.862, 7.92, 0.118, bronze);

  // Flared key under the cornice with three ribs running into its cap.
  const key = (r, d) => rect(c - r, c + r, d, 0);
  mass.loft(key(0.105, 0.27), key(0.177, 0.36), 7.22, 7.83, cornice, { soffit: true });
  for (const i of [-1, 0, 1]) {
    const rib = (pitch, w, depth) => rect(c + i * pitch - w, c + i * pitch + w, depth, depth - 0.09);
    mass.loft(rib(0.065, 0.019, 0.285), rib(0.107, 0.037, 0.41), 7.25, 7.83, lintel);
  }
  band(c - 0.118, c + 0.118, 7.21, 7.27, 0.31, lintel);
  band(c - 0.205, c + 0.205, 7.83, 7.92, 0.427, lintel);
}

// Each pair of stays ties one folded wing to the frieze above the
// arch. Match the anchor and clevis to the slope of the same rod.
function stays(mass, { band, rect }, c) {
  for (const s of [-1, 1]) {
    for (const [span, depth] of [[1.12, 2.51], [2.49, 1.47]]) {
      const x = c + s * span;
      const pin = (d, r) => rect(x - r, x + r, d + r, d - r);
      band(x - 0.073, x + 0.073, 8.42, 8.66, 0.314, slate, 0.18);
      band(x - 0.096, x + 0.096, 6.19, 6.31, depth + 0.097, slate, depth - 0.097);
      mass.loft(pin(depth, 0.024), pin(0.28, 0.024), 6.26, 8.54, silver);
      mass.loft(pin(depth, 0.047), pin(depth + (0.28 - depth) * 0.1, 0.042), 6.26, 6.488, paint[1], { cap: true });
    }
  }
}

// The two blank panels turn into a rounded metal nose. Use the same
// outline for the rolled edges, the soffit and the projecting seams.
export function marquee({ mass, lamps }, f, put, l, r, inset) {
  const { point, band } = f, c = (l + r) / 2;
  const rim = d => {
    const outline = [point(l - d, 1.36 + d)];
    for (let i = -6; i <= 6; i++) {
      const a = i * Math.PI / 16;
      outline.push(point(c + (0.71 + d) * Math.sin(a), 2.76 + (0.71 + d) * Math.cos(a)));
    }
    return [...outline, point(r + d, 1.36 + d), point(r + d, inset), point(l - d, inset)];
  };
  for (const [base, top, d, tone] of [
    [4.11, 4.17, 0.14, paint[1]], [4.17, 4.38, 0.13, silver], [4.38, 4.43, 0.15, paint[1]],
    [4.43, 5.97, 0, lintel], [5.97, 6.01, 0.14, slate], [6.01, 6.18, 0.13, silver],
    [6.18, 6.21, 0.17, paint[0]],
  ]) mass.block(rim(d), { base, top, tone, soffit: true, edges: false });
  const edge = rim(0);
  for (const i of [0, 13, 14, 16]) {
    const wing = face(mass, edge[i], edge[(i + 1) % edge.length]);
    const w = wing.length;
    for (const x of [0, w - 0.122]) wing.band(x, x + 0.122, 4.43, 5.97, 0.084, silver);
    for (const y of [4.45, 4.94, 5.43, 5.92]) {
      wing.band(0.104, w - 0.104, y, y + 0.042, 0.056, slate);
      wing.band(0.104, w - 0.104, y + 0.027, y + 0.052, 0.064, silver, 0.048);
    }
  }
  const nose = rim(0.093).slice(1, 14);
  mass.block(nose, { base: 4.36, top: 6.06, tone: silver, edges: false });
  for (let i = 0; i < nose.length - 1; i++) {
    const strip = face(mass, nose[i], nose[i + 1]);
    strip.panel(0, strip.length, 4.39, 6.03, [paint[1], silver, paint[0], silver][i % 4], 0.008);
  }
  stays(mass, f, c);

  // Flush downlights in jointed metal trays under the projecting
  // wings and in the deeper vestibule. Follow the taper of the nose.
  const lamp = new THREE.CylinderGeometry(0.065, 0.065, 0.016, 10);
  for (let j = -5; j <= 5; j++) {
    const x = c + j * 0.49, end = 3.25 - Math.abs(j) * 0.35;
    const tip = t => point(c + t, end + (Math.abs(j * 0.49) - Math.abs(t)) * 0.75);
    mass.block([tip(j * 0.49 - 0.235), tip(j * 0.49 + 0.235), point(x + 0.235, inset), point(x - 0.235, inset)],
      { base: 4.086, top: 4.11, tone: paint[5], edges: false, soffit: true });
    for (const d of [0.12, end - 0.21]) {
      band(x - 0.108, x + 0.108, 4.057, 4.086, d + 0.108, bronze, d - 0.108);
      put(lamps, lamp.clone(), x, 4.052, d);
    }
  }
  for (let j = -3; j <= 3; j++) {
    const x = c + j * 0.658;
    band(x - 0.32, x + 0.32, 3.374, 3.42, -0.41, cornice, -3.05);
    put(lamps, lamp.clone(), x, 3.37, -1.7);
  }
}
