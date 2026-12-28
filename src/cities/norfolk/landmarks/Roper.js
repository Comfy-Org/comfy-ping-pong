import { campusDisplay, roperDoor } from './College.js';
import { campusCore, campusFront } from './MonticelloCampus.js';
import * as THREE from 'three';
import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, windowBay } from './StreetFront.js';

const { lintel, precast, cornice, brick, roofs, slate, silver, recess, bronze } = FRONTAGE;

// Return the stone base and lighter upper floor down the loading court.
// The service doors sit behind a continuous lintel below the fly tower.
function loadingCourt(mass, bricks, glass, a, b, top) {
  const f = face(mass, a, b);
  const { band, length: w, point, panel } = f;
  band(0, w, 0, 0.51, 0.08, cornice);
  band(0, w, 0.51, 5.05, 0.04, precast);
  band(0, w, 5.05, 5.42, 0.42, lintel);
  brickFace(bricks, point(0), point(w), top, brick[1], 5.42);
  band(0, 6.7, 9.51, 9.85, 0.34, cornice);
  band(0, 6.7, 9.85, top + 0.4, 0.12, lintel, -0.48);
  band(0, 6.7, top + 0.4, top + 0.64, 0.37, cornice, -0.71);
  windowBay(f, 3.35, 4.21, 10.94, 2.55, 7, 0.12, 4);
  for (let j = 0; j < 5; j++) {
    const x = (j + 0.5) * w / 5;
    band(x - 3.05, x - 2.61, 0, 5.05, 0.24, lintel);
    if (j === 0 || j === 4) {
      lights(glass, f, x - 1.74, x + 1.74, 0.08, 3.68, 4, bronze, j);
      band(x - 1.79, x + 1.79, 2.73, 2.89, 0.19, bronze);
      windowBay(f, x, 4.42, 6.29, 2.42, j, 0, 4);
    } else {
      band(x - 2.32, x + 2.32, 0, 4.41, 0.08, recess);
      panel(x - 2.14, x + 2.14, 0, 4.19, silver, 0.11, cornice);
      for (let i = 1; i < 9; i++) panel(x - 2.14, x + 2.14, i * 0.47, i * 0.47 + 0.05, recess, 0.14);
      band(x - 2.43, x + 2.43, 4.38, 4.62, 0.74, slate);
      band(x - 2.81, x - 2.27, 5.42, top, 0.22, brick[0]);
    }
  }
}

function monticello(granby, { ring, top }, glass, decks) {
  const { mass, brick: bricks, formwork } = granby;
  loadingCourt(mass, bricks, glass, ring[4], ring[5], top);
  const f = face(mass, ring[3], ring[4]);
  const { length: w, rect } = f;
  campusFront(granby, glass, f, top, true);
  // Set the stage house back behind the low street parapet. Keep
  // the tall blind bays distinct from the lower brick auditorium.
  // The white fly house sits behind a lower transverse roof. Leave
  // an open strip of roof between it and the pitched Granby range.
  const eaves = 20.36, front = -15.6, back = -33.4;
  const tower = rect(3.4, w - 3.4, front, back);
  mass.block(tower, { base: top, top: eaves, tone: lintel, roof: roofs[1] });
  around(mass, tower, ({ length, band, point }, i) => {
    const count = i % 2 ? 4 : 6;
    const pitch = length / count;
    band(0, length, top, top + 0.56, 0.14, slate);
    for (let j = 0; j < count; j++) {
      const a = j * pitch, b = a + pitch;
      band(a, b, top + 0.56, eaves - 0.34, 0.07, cornice);
      brickFace(formwork, point(a + 0.036, 0.07), point(b - 0.036, 0.07),
        eaves - 0.34, FRONTAGE.exchangeStone, top + 0.56, { scale: 2.6 });
    }
    band(-0.18, length + 0.18, eaves - 0.34, eaves, 0.21, lintel);
    band(-0.26, length + 0.26, eaves, eaves + 0.13, 0.26, silver, -0.21);
  });
  roofSheets(decks, tower, eaves + 0.035, 0);
  // A shallow lean-to ties the stage wall to the auditorium. Stop
  // short of the street parapet so its shadow line remains visible.
  const shed = (a, b) => rect(1.1, w - 1.1, a, b);
  mass.loft(shed(-4.4, front), shed(front + 0.08, front), top + 0.08, top + 2.24,
    roofs[1], { cap: true });
  for (let i = 0; i <= 10; i++) {
    const t = 1.1 + (w - 2.2) * i / 10;
    const seam = d => rect(t - 0.05, t + 0.05, d, d - 0.13);
    mass.loft(seam(-4.4), seam(front), top + 0.16, top + 2.32, silver, { cap: true });
  }
  const monitor = rect(6.3, w - 6.3, front - 4, back + 4);
  mass.block(monitor, { base: eaves, top: eaves + 1.21, tone: slate });
  around(mass, monitor, ({ length, band }) => {
    for (const y of [0.26, 0.54, 0.82]) band(0, length, eaves + y, eaves + y + 0.08, 0.09, roofs[1]);
    band(-0.2, length + 0.2, eaves + 1.1, eaves + 1.24, 0.22, silver);
  });
  const ridge = (front + back) / 2;
  mass.loft(rect(6.1, w - 6.1, front - 3.8, back + 3.8), rect(10, w - 10, ridge + 0.15, ridge - 0.15),
    eaves + 1.24, eaves + 2.04, roofs[1], { cap: true });
}

// Shallow segmental faces on all three public sides of the canopy.
// Build the curved cap as a solid strip with an inset metal fascia.
function marquee({ mass, lamps }, f, x) {
  const half = 4.06, depth = 3.06;
  const outline = f.rect(x - half, x + half, depth, -0.14);
  f.band(x - half - 0.08, x + half + 0.08, 3.42, 3.58, depth + 0.08, precast, -0.16);
  mass.block(outline, { base: 3.58, top: 4.56, tone: lintel, edges: false });
  around(mass, outline, (side, i) => {
    if (i === 2) return;
    const mid = side.length / 2, span = i === 0 ? mid - 0.85 : mid - 0.12;
    const rise = i === 0 ? 0.84 : 0.54;
    const section = (a, out) => {
      const t = Math.max(0.005, span * Math.cos(a));
      return side.rect(mid - t, mid + t, out, -0.17);
    };
    for (let k = 0; k < 14; k++) {
      const a = k * Math.PI / 28, b = (k + 1) * Math.PI / 28;
      for (const trim of [0.1, 0]) {
        const y = angle => 4.56 + trim + rise * (1 - Math.cos(angle) ** 2);
        const out = trim ? 0.05 : 0.084;
        mass.loft(section(a, out), section(b, out), y(a), y(b), trim ? cornice : lintel, { cap: k === 13 });
      }
    }
    side.band(0, side.length, 3.58, 3.69, 0.08, lintel);
    side.band(mid - span, mid + span, 4.55, 4.67, 0.04, cornice, -0.17);
    for (const a of [0, mid + span]) side.band(a, a + mid - span, 4.56, 4.68, 0.05, slate, -0.17);
  });
  for (let i = -6; i <= 6; i++) {
    for (const d of [0.49, 1.48, 2.53]) {
      const [u, v] = f.point(x + 0.6 * i, d);
      lamps.add(new THREE.SphereGeometry(0.079, 8, 4), u, 3.42, v);
    }
  }
}

// The inner door line sits well behind the ticket cases. Splay the
// returns so the central bay reads as an opening from both approaches.
function lobby(granby, f, x, pitch) {
  const { mass } = granby;
  const { band, panel, point } = f;
  const { half, inset } = roperDoor;
  const doors = face(mass, point(x - half, -inset), point(x + half, -inset));
  campusDisplay(granby, doors, 0.03, 3.65, 4, lintel, [2.49]);
  // Close the splays with glass and carry the canopy soffit back
  // to the inner transom. Keep the full recess inside the parcel.
  for (const sign of [-1, 1]) {
    const side = [point(x + sign * 2.81, -0.64), point(x + sign * half, -inset)];
    if (sign > 0) side.reverse();
    campusDisplay(granby, face(mass, ...side), 0.07, 3.65, 1, lintel, [2.49]);
  }
  band(x - 2.81, x + 2.81, 3.63, 4.08, -0.15, lintel, -inset - 0.03);
  doors.band(0, doors.length, 2.49, 2.65, 0.13, lintel);
  for (let j = 0; j < 4; j++) {
    const a = j * doors.length / 4;
    doors.band(a + 0.16, a + doors.length / 4 - 0.1, 1.04, 1.12, 0.17, silver, 0.06);
    doors.band(a, a + 0.1, 0, 2.5, 0.12, silver);
    doors.band(a, a + doors.length / 4, 0, 0.24, 0.13, precast);
  }
  for (const sign of [-1, 1]) {
    const t = x + sign * pitch / 2;
    band(t - 0.55, t + 0.55, 0, 3.42, 0.12, precast, -0.34);
    panel(t - 0.38, t + 0.38, 0.61, 2.54, bronze, 0.14);
    panel(t - 0.29, t + 0.29, 0.71, 2.44, slate, 0.16, FRONTAGE.windows[0]);
    band(t - 0.46, t + 0.46, 2.54, 2.69, 0.19, lintel);
  }
  doors.band(0, doors.length, 0, 0.018, 0.21, cornice, -0.02);
}

// Two tiers of glazing sit well back from the pale stone piers. The
// reveals turn all the way to the glass, including under the belt above
// the canopy. The central opening shares its jambs with the ticket cases.
function theatreBase(granby, glass, f, l, r, i) {
  const { mass } = granby;
  const { point, band } = f;
  const wall = face(mass, point(l, -0.62), point(r, -0.62));
  const span = r - l;
  function lightBank(low, high, count) {
    if (low < 4) {
      campusDisplay(granby, wall, low, high, count, silver, [1.69, 2.89]);
    } else {
      lights(glass, wall, 0, span, low, high, count, slate, i);
      for (let j = 1; j < count; j++) {
        const t = l + span * j / count;
        band(t - 0.038, t + 0.038, low, high, -0.47, lintel, -0.62);
      }
      for (const part of [1 / 3, 2 / 3]) {
        const y = low + (high - low) * part;
        band(l, r, y - 0.035, y + 0.035, -0.46, lintel, -0.62);
      }
    }
    // Deep painted returns tie the full window recess to the stone frame.
    for (const t of [l, r]) band(t - 0.073, t + 0.073, low, high, 0.05, lintel, -0.65);
    band(l, r, high - 0.11, high, 0.04, recess, -0.65);
  }
  if (i !== 2) {
    band(l, r, 0, 0.28, 0.09, cornice, -0.65);
    band(l, r, 0.28, 0.49, 0.18, lintel, -0.65);
    lightBank(0.49, 4.08, 3);
  }
  lightBank(4.92, 7.28, 3);
  for (const [low, high] of [[4.08, 4.92], [7.28, 8.3]]) {
    band(l, r, low, high, 0.045, cornice, -0.65);
    for (let j = 0; j < 3; j++) {
      const a = l + span * j / 3, b = l + span * (j + 1) / 3;
      band(a + 0.016, b - 0.016, low + 0.08, high - 0.13, 0.115, lintel, 0.04);
    }
  }
}

// Five broad bays in the TCC campus photographs. The lower tier of
// the historic facade is blind brick, with alternating single and paired
// lights above and pale terra cotta pilasters over the glazed lobby.
function granbyFront(granby, glass, f, top) {
  const { brick: bricks, formwork } = granby;
  const { length: w, point, band, panel } = f;
  const pitch = w / 5;
  const sill = 8.3, belt = 11.87, head = 15.98;
  brickFace(bricks, point(0), point(w), top, FRONTAGE.masonry[3], sill);
  for (let i = 0; i <= 5; i++) {
    const t = Math.max(0.53, Math.min(w - 0.53, i * pitch));
    band(t - 0.51, t + 0.51, 0, sill, 0.09, cornice, -0.66);
    // Stack dressed blocks above the plinth. Keep the outer face on
    // the old building line below the shelf beside the public walk.
    band(t - 0.53, t + 0.53, 0, 0.36, 0.105, precast, -0.31);
    for (let k = 0; k < 10; k++) {
      const y = 0.36 + k * 0.794;
      band(t - 0.48, t + 0.48, y, y + 0.772, k < 4 ? 0.105 : 0.26, lintel, 0.08);
    }
    band(t - 0.53, t + 0.53, 7.83, sill, 0.36, precast, 0.08);
    band(t - 0.55, t + 0.55, sill, head + 0.22, 0.21, brick[0]);
    brickFace(bricks, point(t - 0.55, 0.21), point(t + 0.55, 0.21), head + 0.22, brick[0], sill, { scale: 1 });
    for (const d of [-0.43, 0.43]) {
      const x = t + d;
      band(x - 0.045, x + 0.045, sill, head + 0.31, 0.26, lintel, 0.16);
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = pitch * (i + 0.5);
    const l = Math.max(1.03, i * pitch + 0.51), r = Math.min(w - 1.03, (i + 1) * pitch - 0.51);
    theatreBase(granby, glass, f, l, r, i);
    const left = l + 0.12, right = r - 0.12;
    // A rusticated band spans the recessed buff infill between piers.
    band(left, right, belt - 0.62, belt + 0.54, 0.145, brick[0]);
    brickFace(bricks, point(left, 0.145), point(right, 0.145), belt + 0.54, brick[0], belt - 0.62);
    band(left, right, belt - 0.62, belt - 0.52, 0.22, bronze);
    for (const t of [left, right]) band(t - 0.1, t + 0.1, sill, head, 0.16, brick[0]);
    band(left, right, belt + 0.54, belt + 0.69, 0.32, lintel);
    for (const d of [-0.76, 0.76]) {
      const a = x + d;
      band(a - 0.18, a + 0.18, sill, belt - 0.64, 0.19, precast);
      band(a - 0.25, a + 0.25, belt - 0.87, belt - 0.62, 0.26, lintel);
      panel(a - 0.19, a + 0.19, belt - 0.15, belt - 0.02, lintel, 0.21);
      panel(a - 0.06, a + 0.06, belt - 0.32, belt + 0.15, lintel, 0.22);
    }
    for (const d of i % 2 ? [-1.26, 1.26] : [0]) {
      const t = x + d;
      lights(glass, f, t - 0.78, t + 0.78, belt + 0.69, head, 1, bronze, i);
      for (const y of [13.68, 14.81]) panel(t - 0.73, t + 0.73, y, y + 0.068, silver, 0.094);
      for (const side of [-1, 1]) {
        const a = t + side * 0.89;
        band(a - 0.15, a + 0.15, belt + 0.69, head, 0.23, lintel);
        band(a - 0.22, a + 0.22, head - 0.26, head, 0.32, precast);
      }
    }
  }
  for (const y of [4.08, 4.79, 7.28, 8.17]) band(0, w, y, y + 0.13, 0.32, lintel, -0.29);
  // Step the stone entablature out over the upper lights.
  granby.mass.loft(f.rect(0, w, 0.36, -0.24), f.rect(0, w, 0.66, -0.24),
    8.08, 8.29, precast, { soffit: true });
  band(0, w, 8.29, 8.43, 0.69, lintel, -0.27);
  band(0, w, head, top, 0.31, precast);
  brickFace(formwork, point(0, 0.31), point(w, 0.31), top, lintel, head, { scale: 0.45 });
  for (const [y, depth, tone] of [[16.24, 0.48, cornice], [16.56, 0.68, lintel], [16.87, 0.92, precast]]) {
    band(0, w, y, y + 0.23, depth, tone);
  }
  for (let i = 0; i <= 5; i++) {
    const x = 0.57 + (w - 1.14) * i / 5;
    band(x - 0.25, x + 0.25, 16.32, 17.12, 1.02, lintel);
  }
  band(0, w, top, top + 0.56, 0.14, brick[0], -0.46);
  band(0, w, top + 0.56, top + 0.72, 0.28, lintel, -0.58);
}

export function roper(granby, building, glass, decks) {
  const { mass, brick: bricks } = granby;
  const { ring, top } = building;
  // Join the two almost collinear Granby edges across the doorway.
  const f = face(mass, ring[0], ring[2]);
  const { point, length: w, rect } = f;
  const x = w / 2;
  const core = campusCore(mass, ring, 3);
  const { half, inset } = roperDoor;
  const ground = [point(0, -0.64), point(x - 2.81, -0.64), point(x - half, -inset),
    point(x + half, -inset), point(x + 2.81, -0.64), point(w, -0.64), ...core.slice(3)];
  mass.block(ground, { top: 4.08, tone: recess, edges: false });
  mass.block([ground[0], ...ground.slice(5)], { base: 4.08, top: 8.3, tone: cornice, soffit: true });
  mass.block([core[0], ...core.slice(2)], { base: 8.3, top, tone: brick[1], roof: roofs[1], soffit: true });
  // The north return is exposed above Walker's low wing.
  const side = face(mass, ring[2], ring[3]);
  const court = face(mass, ring[5], ring[0]);
  brickFace(bricks, ring[5], ring[0], top, brick[1], 8.3);
  brickFace(bricks, ring[2], ring[3], top, brick[1], 11.32);
  const depth = 14.4;
  for (const [wall, a, b] of [[court, 0, court.length - depth], [side, depth, side.length]]) {
    wall.band(a, b, top, top + 0.31, 0.04, brick[1], -0.44);
    wall.band(a, b, top + 0.31, top + 0.46, 0.14, cornice, -0.52);
  }
  roofSheets(decks, [core[0], ...core.slice(2)], top + 0.035, 1);
  // Lift the front range above the auditorium. A short pitched span
  // steps down between the street cornice and the rear fly house.
  const crown = 17.28;
  const upper = rect(0, w, 0, -depth);
  mass.block(upper, { base: top, top: crown, tone: brick[1], roof: roofs[2] });
  roofSheets(decks, upper, crown + 0.035, 0, 1.12);
  around(mass, upper, (wall, i) => {
    if (i === 0) return;
    brickFace(bricks, wall.point(0), wall.point(wall.length), crown, brick[1], top);
    wall.band(0, wall.length, crown, crown + 0.48, 0.02, brick[0], -0.36);
    wall.band(0, wall.length, crown + 0.48, crown + 0.65, 0.13, lintel, -0.45);
  });
  // Both pitches drain into the side channels. Run the membrane
  // up from opposite eaves and close the joint with a raised ridge.
  const front = -depth, rear = -39.1, rise = 2.13, slope = rise / (x - 1.1);
  mass.loft(rect(1.1, w - 1.1, front, rear), rect(x - 0.01, x + 0.01, front, rear),
    top, top + rise, roofs[1], { cap: true });
  roofSheets(decks, rect(1.1, x, front, rear), top + 0.05, 3, 0.94, slope);
  roofSheets(decks, rect(x, w - 1.1, front, rear), top + 0.05, 1, 0.94, slope);
  f.band(x - 0.21, x + 0.21, top + rise - 0.06, top + rise + 0.17, front, cornice, rear);
  granbyFront(granby, glass, f, crown);
  lobby(granby, f, x, w / 5);
  marquee(granby, f, x);
  monticello(granby, building, glass, decks);
}
