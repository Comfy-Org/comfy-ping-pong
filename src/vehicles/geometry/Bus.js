import * as THREE from 'three';
import { BUS_TRIM, axles } from '../Kinds.js';
import { vehicleShadowGeometry } from '../VehicleShadow.js';
import { cbox, crossQuad, densify, extrudeProfile, merge, sidePanel, tint } from './Parts.js';
import { archLiners, sill } from './Arches.js';
import { deform } from './Shell.js';
import { lampGeometry } from './Lamps.js';
import { wingMirrors } from './Mirrors.js';
import { wheelGeo } from './Wheels.js';

// ------------------------------------------------------------------ the bus

export function buildBus(k) {
  const { L, W, H } = k;
  const [zf, zr] = axles(k);
  const F = L / 2, B = -L / 2;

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
  const body = [extrudeProfile(densify(lower, 0.4), W, 0.12)];
  // Roof pods: the hybrid batteries and the A/C.
  body.push(new THREE.BoxGeometry(W * 0.7, 0.32, 3.4).translate(0, H + 0.16, -1.2));
  body.push(new THREE.BoxGeometry(W * 0.62, 0.26, 1.8).translate(0, H + 0.13, F - 3.0));

  const glass = [];
  const trim = [];
  const lights = [];
  const stops = [];
  const band = BUS_TRIM, dark = '#17181a', seam = '#0e0f10';

  // The window band in a black surround, front door to the engine bay, broken by posts.
  const y0 = 1.3, y1 = H - 0.35;
  const front = F - 0.25;
  const rearEnd = B + 1.7;
  const x = W / 2;
  const posts = [];
  for (let zz = front - 1.35; zz > rearEnd + 0.3; zz -= 1.42) posts.push(zz);
  const edges = [front, ...posts, rearEnd];
  // Doors on the kerb side (+x): the front door ahead of the first post, a rear door mid-bus.
  const rearDoor = [zr + k.r + 1.55, zr + k.r + 0.35];
  for (const s of [-1, 1]) {
    trim.push(tint(sidePanel([[rearEnd - 0.04, y0 - 0.04], [front + 0.04, y0 - 0.04], [front + 0.04, y1 + 0.05], [rearEnd - 0.04, y1 + 0.05]], s * (x + 0.003), s), seam));
    for (let i = 0; i < edges.length - 1; i++) {
      const z1 = edges[i] - 0.05, z0 = edges[i + 1] + 0.05;
      glass.push(sidePanel([[z0, y0], [z1, y0], [z1, y1], [z0, y1]], s * (x + 0.006), s));
    }
  }
  for (const [z1, z0] of [[front, front - 1.2], rearDoor]) {
    // Door: black frame, two glazed leaves split down the middle, a plain kick panel.
    trim.push(tint(sidePanel([[z0 - 0.05, k.clr + 0.1], [z1 + 0.05, k.clr + 0.1], [z1 + 0.05, y1 + 0.05], [z0 - 0.05, y1 + 0.05]], x + 0.017, 1), seam));
    const mid = (z0 + z1) / 2;
    for (const [a, b] of [[z0, mid - 0.02], [mid + 0.02, z1]]) {
      glass.push(sidePanel([[a + 0.04, k.clr + 0.45], [b - 0.04, k.clr + 0.45], [b - 0.04, y1 - 0.02], [a + 0.04, y1 - 0.02]], x + 0.021, 1));
      trim.push(cbox(0.006, 0.3, b - a - 0.08, x + 0.021, k.clr + 0.28, (a + b) / 2, band));
    }
  }
  // Wipers, windshield and blank destination displays.
  glass.push(crossQuad([F + 0.03, 1.2], [F - 0.02, H - 0.6], W, 0.12, 0.012));
  for (const xx of [-0.55, 0.55]) trim.push(cbox(0.9, 0.025, 0.03, xx, 1.25, F + 0.05, dark, 0));
  trim.push(cbox(W * 0.82, 0.3, 0.03, 0, H - 0.32, F - 0.07, '#0b0b0c'));
  lights.push(cbox(W * 0.76, 0.2, 0.02, 0, H - 0.32, F - 0.05, '#815429'));
  trim.push(cbox(0.012, 0.26, 1.2, x + 0.01, y1 - 0.2, front - 1.95, '#0b0b0c'));
  lights.push(cbox(0.01, 0.18, 1.1, x + 0.018, y1 - 0.2, front - 1.95, '#815429'));
  trim.push(cbox(0.5, 0.26, 0.02, 0, H - 0.4, B - 0.01, '#0b0b0c'));
  lights.push(cbox(0.42, 0.18, 0.01, 0, H - 0.4, B - 0.022, '#815429'));

  wingMirrors(k, body, trim, glass, lights);
  // Break the belt and skirt around the wheel openings and boarding doors.
  for (const s of [-1, 1]) {
    const [a, b] = s > 0 ? [rearDoor[1], rearDoor[0]] : [0, 0];
    const end = s > 0 ? front - 1.2 : F - .4;
    for (const [lo, hi] of [[B + .4, zr - .63], [zr + .63, a], [b, zf - .63], [zf + .63, end]]) {
      if (hi <= lo) continue;
      trim.push(cbox(.012, .18, hi - lo, s * (x + .008), k.clr + .12, (lo + hi) / 2, dark));
    }
    for (const [lo, hi] of [[B + .4, a], [b, end]]) {
      trim.push(cbox(.012, .12, hi - lo, s * (x + .008), y0 - .1, (lo + hi) / 2, band));
    }
    for (const z of [B + .45, zr + .85, zf - .85, F - .35]) {
      lights.push(cbox(.025, .052, .14, s * (x + .014), .69, z, z < B + 1 ? '#a8101a' : '#ff9b2e'));
    }
    stops.push(cbox(.17, .085, .032, s * (x - .25), H - .49, B - .018, '#821a25'));
  }
  trim.push(...archLiners(k, [zf, zr], W - 0.16));
  trim.push(cbox(W - 2 * k.tw - 0.3, 0.2, L - 1.2, 0, k.clr / 2 + 0.06, 0, '#0d0d0e'));
  trim.push(cbox(W - 0.2, 0.32, 0.03, 0, 0.62, F + 0.02, band));
  trim.push(cbox(W * 0.9, 0.18, 0.08, 0, k.clr + 0.12, F, dark));
  trim.push(cbox(W * 0.9, 0.18, 0.08, 0, k.clr + 0.12, B, dark));
  trim.push(cbox(W * 0.8, 0.9, 0.02, 0, 1.25, B - 0.012, '#4a4d51')); // engine grille
  for (let j = 0; j < 6; j++) trim.push(cbox(W * 0.78, 0.02, 0.02, 0, 0.88 + j * 0.15, B - 0.025, '#2b2d30'));
  trim.push(cbox(0.31, 0.155, 0.015, 0, 0.45, B - 0.012, '#ecebe4'));

  // Folded bike rack on the nose: two trays and the arm.
  const bx = F + 0.16;
  for (const yy of [0.52, 0.72]) trim.push(cbox(1.5, 0.04, 0.05, 0, yy, bx, '#2b2d30'));
  for (const xx of [-0.7, 0.7]) trim.push(cbox(0.04, 0.5, 0.05, xx, 0.62, bx - 0.02, '#2b2d30'));
  trim.push(cbox(0.06, 0.55, 0.06, 0, 0.75, bx + 0.04, '#3a3c3f'));

  // Head and tail lights.
  for (const s of [-1, 1]) {
    trim.push(cbox(0.46, 0.22, 0.04, s * (W / 2 - 0.34), 0.55, F + 0.015, '#0f1215'));
    lights.push(cbox(0.16, 0.12, 0.03, s * (W / 2 - 0.42), 0.55, F + 0.035, '#fffaf0'));
    lights.push(cbox(0.16, 0.12, 0.03, s * (W / 2 - 0.24), 0.55, F + 0.035, '#fffaf0'));
    lights.push(cbox(0.12, 0.08, 0.04, s * (W / 2 - 0.1), 0.75, F + 0.03, '#ff9b2e'));
    lights.push(cbox(0.2, 0.42, 0.04, s * (W / 2 - 0.18), 0.9, B - 0.01, '#a8101a'));
    stops.push(cbox(0.16, 0.12, 0.02, s * (W / 2 - 0.18), 1.2, B - 0.025, '#821a25'));
  }

  const parts = { body: merge(body), glass: merge(glass), trim: merge(trim) };
  for (const key in parts) deform(parts[key], k);
  return {
    ...parts,
    ...lampGeometry(lights, stops, k),
    shadow: vehicleShadowGeometry(k),
    wheel: wheelGeo(k.r, k.tw),
    wheelAt: [-1, 1].flatMap((s) => [zf, zr].map((zz) => [s * (W / 2 - k.tw / 2 - 0.08), zz])),
  };
}
