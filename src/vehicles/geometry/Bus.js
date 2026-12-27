import * as THREE from 'three';
import { BUS_TRIM, axles } from '../Kinds.js';
import { vehicleShadowGeometry } from '../VehicleShadow.js';
import { bar, cbox, crossQuad, densify, extrudeProfile, merge, sidePanel, sink, tint } from './Parts.js';
import { archLiners, sill } from './Arches.js';
import { deform } from './Shell.js';
import { AMBER, REVERSE, STOP, TAIL, lampGeometry } from './Lamps.js';
import { wingMirrors } from './Mirrors.js';
import { wheelFar, wheelGeo } from './Wheels.js';
import { hull } from './Hull.js';

// ------------------------------------------------------------------ the bus

/**
 * How far the glass stands off the panel behind it, and a frame off the glass, by level of detail.
 * (As the lamps: close to they're millimetres apart, and further off they have to be more for the
 * depth buffer to keep them in order.)
 */
const PROUD = [0.004, 0.02, 0.05], FRAME = [0.012, 0.016, 0.03];

/** A 40-foot low-floor city bus, at a level of detail (as geometry/Car.js: 0 near, 1 middle, 2 far). */
export function buildBus(k, level = 0) {
  const { L, W, H } = k;
  const [zf, zr] = axles(k);
  const F = L / 2, B = -L / 2;
  const near = level === 0, far = level === 2;
  const proud = PROUD[level], frame = proud + FRAME[level];

  const lower = [
    [B + 0.05, k.clr + 0.1],
    [B + 0.25, k.clr],
    ...sill(k, [zr, zf]),
    [F - 0.15, k.clr],
    [F, k.clr + 0.15],
    [F + 0.03, 1.1],
    [F - 0.02, H - 0.55], // the windshield, raked back a touch
    [F - 0.15, H - 0.05],
    [F - 0.4, H],
    [B + 0.3, H],
    [B + 0.05, H - 0.08],
    [B, H - 0.4],
  ];
  const body = [extrudeProfile(densify(lower, far ? 2.5 : 0.4), W, far ? 0 : 0.12)];
  // Roof pods: the hybrid batteries and the A/C.
  body.push(new THREE.BoxGeometry(W * 0.7, 0.32, 3.4).translate(0, H + 0.16, -1.2));
  body.push(new THREE.BoxGeometry(W * 0.62, 0.26, 1.8).translate(0, H + 0.13, F - 3.0));

  const glass = [];
  const bulk = [];
  const trim = far ? sink() : [];
  const fine = near ? [] : sink();
  const lights = [];
  const stops = [];
  const plus = [], minus = [];
  const band = BUS_TRIM, dark = '#17181a', seam = '#0e0f10', alloy = '#2a2d30';

  // The window band, front door to the engine bay. The glass is bonded on, and the posts and
  // rails between the panes stand a little proud of it.
  const y0 = 1.3, y1 = H - 0.35;
  const front = F - 0.25;
  const rearEnd = B + 1.7;
  const x = W / 2;
  const posts = [];
  for (let zz = front - 1.35; zz > rearEnd + 0.3; zz -= 1.42) posts.push(zz);
  const edges = [front, ...posts, rearEnd];
  // Doors on the kerb side (+x): the front door ahead of the first post, a rear door mid-bus.
  const rearDoor = [zr + k.r + 1.55, zr + k.r + 0.35];
  const doors = [[front, front - 1.2], rearDoor];
  for (const s of [-1, 1]) {
    const rail = (z0, z1, lo, hi) => tint(sidePanel([[z0, lo], [z1, lo], [z1, hi], [z0, hi]], s * (x + frame), s), seam);
    (far ? bulk : trim).push(rail(rearEnd - 0.04, front + 0.04, y1, y1 + 0.05), rail(rearEnd - 0.04, front + 0.04, y0 - 0.04, y0));
    for (const edge of edges) (far ? bulk : trim).push(rail(edge - 0.05, edge + 0.05, y0, y1));
    for (let i = 0; i < edges.length - 1; i++) {
      const z1 = edges[i] - 0.05, z0 = edges[i + 1] + 0.05;
      // (A door takes the place of the pane behind it.)
      if (s > 0 && doors.some(([a, b]) => z1 <= a + 0.06 && z0 >= b - 0.06)) continue;
      glass.push(sidePanel([[z0, y0], [z1, y0], [z1, y1], [z0, y1]], s * (x + proud), s));
      // The top third of each window tips in to open: a bar across marks where.
      fine.push(cbox(0.014, 0.03, z1 - z0, s * (x + proud + 0.007), y1 - 0.36, (z0 + z1) / 2, alloy));
    }
  }
  for (const [z1, z0] of doors) {
    // Door: a black frame, two glazed leaves that meet on a rubber seal, a plain kick panel under each.
    const mid = (z0 + z1) / 2;
    const post = (a, b, lo, hi, lift, color) => tint(sidePanel([[a, lo], [b, lo], [b, hi], [a, hi]], x + lift, 1), color);
    const bottom = k.clr + 0.1, top = y1 + 0.05;
    (far ? bulk : trim).push(post(z0 - 0.05, z1 + 0.05, top - 0.07, top, frame + 0.004, seam), post(z0 - 0.05, z0 + 0.04, bottom, top, frame + 0.004, seam),
      post(z1 - 0.04, z1 + 0.05, bottom, top, frame + 0.004, seam), post(mid - 0.02, mid + 0.02, bottom, top, frame + 0.004, '#050506'));
    for (const [a, b] of [[z0, mid - 0.02], [mid + 0.02, z1]]) {
      glass.push(sidePanel([[a + 0.04, k.clr + 0.45], [b - 0.04, k.clr + 0.45], [b - 0.04, top - 0.07], [a + 0.04, top - 0.07]], x + proud, 1));
      (far ? bulk : trim).push(post(a + 0.04, b - 0.04, bottom, k.clr + 0.45, proud, band));
      fine.push(cbox(0.02, 0.5, 0.03, x + proud + 0.016, 1.25, a === z0 ? b - 0.12 : a + 0.12, '#c9ccce')); // the grab handle inside each leaf
    }
  }
  // Wipers, windshield and blank destination displays.
  glass.push(crossQuad([F + 0.03, 1.2], [F - 0.02, H - 0.6], W, 0.12, [0.012, 0.03, 0.06][level]));
  // Each wiper is a long blade parked across the foot of its pane, on a pair of arms that keep
  // it upright as it sweeps.
  for (const s of [-1, 1]) {
    const face = (xx, yy, proud) => [xx, yy, F + 0.03 - (yy - 1.2) * 0.05 / (H - 1.8) + 0.012 + proud];
    fine.push(bar(face(s * 0.12, 1.29, 0.014), face(s * 1.02, 1.37, 0.014), 0.03, 0.02, dark, [0, 0, 1]));
    for (const dx of [-0.035, 0.035]) fine.push(bar(face(s * 0.2 + dx, 1.13, 0.012), face(s * 0.57 + dx, 1.33, 0.03), 0.016, 0.012, '#26292b', [0, 0, 1]));
    fine.push(cbox(0.11, 0.05, 0.03, s * 0.2, 1.13, F + 0.045, '#1d1f21'));
  }
  fine.push(cbox(0.03, 0.9, 0.02, 0, 1.75, F + 0.03, seam)); // the screen is two panes
  // The displays show nothing: no route, no number, no place.
  trim.push(cbox(W * 0.82, 0.3, 0.03, 0, H - 0.32, F - 0.07, '#0b0b0c'));
  lights.push(cbox(W * 0.76, 0.2, 0.02, 0, H - 0.32, F - 0.05, '#815429'));
  trim.push(cbox(0.012, 0.26, 1.2, x + frame + 0.004, y1 - 0.2, front - 1.95, '#0b0b0c'));
  lights.push(cbox(0.01, 0.18, 1.1, x + frame + 0.012, y1 - 0.2, front - 1.95, '#815429'));
  trim.push(cbox(0.5, 0.26, 0.02, 0, H - 0.4, B - 0.01, '#0b0b0c'));
  lights.push(cbox(0.42, 0.18, 0.01, 0, H - 0.4, B - 0.022, '#815429'));

  wingMirrors(k, far ? sink() : body, trim, far ? sink() : glass, { plus: sink(), minus: sink() });
  // Break the belt and skirt around the wheel openings and boarding doors.
  for (const s of [-1, 1]) {
    const [a, b] = s > 0 ? [rearDoor[1], rearDoor[0]] : [0, 0];
    const end = s > 0 ? front - 1.2 : F - .4;
    for (const [lo, hi] of [[B + .4, zr - .63], [zr + .63, a], [b, zf - .63], [zf + .63, end]]) {
      if (hi <= lo) continue;
      (far ? bulk : trim).push(cbox(.012, .18, hi - lo, s * (x + .008 + proud), k.clr + .12, (lo + hi) / 2, dark));
    }
    for (const [lo, hi] of [[B + .4, a], [b, end]]) {
      (far ? bulk : trim).push(cbox(.012, .12, hi - lo, s * (x + .008 + proud), y0 - .1, (lo + hi) / 2, band));
    }
    // Side markers: amber along the flank, red at the tail. The foremost flashes with the turn signal.
    for (const z of [B + .45, zr + .85, zf - .85, F - .35]) {
      const lamp = cbox(.025, .052, .14, s * (x + .014 + proud), .69, z, z < B + 1 ? '#a8101a' : z > F - 1 ? AMBER : '#ff9b2e');
      (z > F - 1 ? (s > 0 ? plus : minus) : lights).push(lamp);
    }
    stops.push(cbox(.17, .085, .032, s * (x - .25), H - .49, B - .018, STOP));
    // Clearance lamps at the corners of the roof.
    if (near) {
      lights.push(cbox(.1, .04, .03, s * (x - .32), H - .11, F - .33, '#ffb347'));
      lights.push(cbox(.1, .04, .03, s * (x - .32), H - .13, B + .07, '#c9141f'));
    }
  }
  if (near) for (const xx of [-.22, 0, .22]) { // and the three identification lamps between them
    lights.push(cbox(.07, .035, .03, xx, H - .1, F - .34, '#ffb347'));
    lights.push(cbox(.07, .035, .03, xx, H - .13, B + .07, '#c9141f'));
  }
  trim.push(...archLiners(k, [zf, zr], W - 0.16));
  (far ? bulk : trim).push(cbox(W - 2 * k.tw - 0.3, 0.2, L - 1.2, 0, k.clr / 2 + 0.06, 0, '#0d0d0e'));
  (far ? bulk : trim).push(cbox(W - 0.2, 0.32, 0.03, 0, 0.62, F + 0.02, band));
  (far ? bulk : trim).push(cbox(W * 0.9, 0.18, 0.08, 0, k.clr + 0.12, F, dark));
  (far ? bulk : trim).push(cbox(W * 0.9, 0.18, 0.08, 0, k.clr + 0.12, B, dark));
  (far ? bulk : trim).push(cbox(W * 0.8, 0.9, 0.02, 0, 1.25, B - 0.012, '#4a4d51')); // engine grille
  for (let j = 0; j < 6; j++) fine.push(cbox(W * 0.78, 0.02, 0.02, 0, 0.88 + j * 0.15, B - 0.025, '#2b2d30'));
  trim.push(cbox(0.31, 0.155, 0.015, 0, 0.45, B - 0.012, '#ecebe4')); // a blank plate

  // Folded bike rack on the nose: two trays and the arm.
  const bx = F + 0.16;
  for (const yy of [0.52, 0.72]) trim.push(cbox(1.5, 0.04, 0.05, 0, yy, bx, '#2b2d30'));
  for (const xx of [-0.7, 0.7]) trim.push(cbox(0.04, 0.5, 0.05, xx, 0.62, bx - 0.02, '#2b2d30'));
  trim.push(cbox(0.06, 0.55, 0.06, 0, 0.75, bx + 0.04, '#3a3c3f'));

  // Head and tail lamps: round, in pairs at the front and in a column of three at each rear corner.
  const round = (r, depth, xx, yy, zz, color, facing, sides = 16) =>
    tint(new THREE.CylinderGeometry(r, r, depth, sides).rotateX(facing * Math.PI / 2).translate(xx, yy, zz), color);
  for (const s of [-1, 1]) {
    (far ? bulk : trim).push(cbox(0.48, 0.24, 0.04, s * (W / 2 - 0.34), 0.55, F + 0.015, '#0f1215'));
    for (const xx of [W / 2 - 0.43, W / 2 - 0.25]) {
      fine.push(round(0.082, 0.03, s * xx, 0.55, F + 0.03, '#b9c3c9', 1));
      lights.push(round(0.066, 0.036, s * xx, 0.55, F + 0.032, '#fffaf0', 1, far ? 6 : 14));
    }
    (s > 0 ? plus : minus).push(cbox(0.12, 0.08, 0.04, s * (W / 2 - 0.1), 0.75, F + 0.03, AMBER));
    (far ? bulk : trim).push(cbox(0.24, 0.66, 0.03, s * (W / 2 - 0.19), 1.0, B - 0.005, '#101214'));
    const tx = s * (W / 2 - 0.19);
    stops.push(round(0.085, 0.03, tx, 1.2, B - 0.02, STOP, -1, far ? 6 : 14));
    fine.push(round(0.05, 0.034, tx, 1.2, B - 0.02, TAIL, -1));
    (s > 0 ? plus : minus).push(round(0.085, 0.03, tx, 1.0, B - 0.02, AMBER, -1, far ? 6 : 14));
    lights.push(round(0.085, 0.03, tx, 0.8, B - 0.02, REVERSE, -1, far ? 6 : 14));
  }

  // The steering axle has single wheels; the driven axle a pair each side.
  const wheelAt = [-1, 1].flatMap((s) => [[s * (W / 2 - k.tw / 2 - 0.08), zf, false], [s * (W / 2 - k.tw / 2 - 0.08), zr, true]]);
  if (far) return hull(k, { body, glass, bulk, lights: [...lights, ...plus, ...minus], stops }, wheelAt);

  const parts = { body: merge(body), glass: merge(glass), trim: merge([...trim, ...(near ? fine : [])]) };
  for (const key in parts) deform(parts[key], k);
  const lit = lampGeometry({ fixed: lights, stops, plus, minus }, k);
  if (!near) {
    const still = wheelAt.map(([xx, zz, dual]) => wheelFar(k.r, k.tw, 'truck', { dual }).rotateY(xx < 0 ? Math.PI : 0).translate(xx, k.r, zz));
    parts.trim = merge([parts.trim, ...still]);
    return { ...parts, ...lit };
  }
  return {
    ...parts,
    ...lit,
    shadow: vehicleShadowGeometry(k),
    wheel: wheelGeo(k.r, k.tw, 'truck'),
    wheelDual: wheelGeo(k.r, k.tw, 'truck', { dual: true }),
    wheelAt,
  };
}
