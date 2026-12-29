import { FRONTAGE } from '../materials.js';
import { around, balcony, brickFace, face, lights, sash } from './StreetFront.js';
import { plantScreen } from './GranbyRow.js';
import { roofSheets } from './parts.js';
import {
  baseWindow, brickHead, crownBrackets, dormerHead, dukeSteps, endOpenings, endPortal,
  endWindows, mansardSeams, towerWindow, yarmouthHood, yorkCrowns,
} from './BelmontTrim.js';
import { westWall } from './WestFront.js';

const { masonry, stationBrick, bronze, cornice, slate, recess, roofs, lintel, precast } = FRONTAGE;
const buff = masonry[3];

// Dark mansards cap the two end pavilions towards Brambleton. Stand the dormers
// on the slope, short of the ridge and behind the eave line.
function mansard(mass, glass, wall, start, end, base, top) {
  const lower = wall.rect(start, end, -0.28, -11.3);
  const upper = wall.rect(start + 2.35, end - 2.35, -2.63, -8.95);
  mass.loft(lower, upper, base, top, slate, { cap: true });
  around(mass, upper, ({ length, band }) => {
    band(-0.09, length + 0.09, top - 0.08, top + 0.16, 0.13, bronze, -0.15);
  });
  around(mass, lower, (f, side) => {
    mansardSeams(mass, f, base, top);
    // Keep a full cheek depth clear of the neighbouring slope.
    const centres = side % 2 ? [0.29, 0.71] : [0.25, 0.5, 0.75];
    for (const centre of centres) {
      const x = centre * f.length;
      const box = f.rect(x - 0.73, x + 0.73, -0.39, -1.93);
      mass.block(box, { base: base + 0.46, top: base + 2.55, tone: lintel, edges: false });
      dormerHead(mass, glass, face(mass, box[0], box[1]), base);
    }
  });
}

function mirrored(bays, width) {
  return bays.reverse().map(bay => ({ ...bay, x: width - bay.x }));
}

// Both end elevations show two stacks each side of the entrance
// recess. Reverse the order across the door so only the outer stacks
// get Juliet rails. The same centres locate the windows in the plinth.
function endBays(width, left) {
  const bays = [{ x: 2.1, rail: true }, { x: 3.73, vent: true }, { x: width - 2.16 }];
  return left ? bays : mirrored(bays, width);
}

// Continue the paired windows around each mansard corner. The vents
// line up beside the two rails, closer in here than on the wide ends.
function pavilionBays(width, cornerAtStart) {
  const pitch = width / 6, bays = [];
  for (let i = 0; i < 6; i++) {
    const x = (i + 0.5) * pitch + (i === 0 ? 0.18 : 0);
    if (i === 4) bays.push({ x: x - 1.42, vent: true });
    bays.push({ x, rail: i === 0 || i === 4 });
    if (i === 0) bays.push({ x: x + 1.42, vent: true });
  }
  return cornerAtStart ? bays : mirrored(bays, width);
}

// Carry the shallow joints through the solid spandrels and around
// the entrance reveal, below the white belt at the upper storey.
function floorJoints({ panel }, dy, a, b) {
  for (const y of [4 * dy, 5 * dy]) panel(a, b, y, y + 0.042, masonry[1], 0.045);
}

// On each end pavilion the dark rails sit flush with the ochre
// façade. Return the actual wall behind them, including around the
// mansard corner, with a solid spandrel between successive openings.
function pavilion(mass, glass, f, dy, cornerAtStart, stations, short = false) {
  const { length, point, band, panel } = f;
  const base = 3 * dy, height = 7 * dy;
  const outline = [point(0)];
  const depth = 0.61;
  const cuts = endOpenings(mass, glass, f, stations, dy, depth);
  let start = 0;
  for (const [l, r, d] of cuts) {
    panel(start, l, base, height, buff, 0.02);
    outline.push(point(l), point(l, -d), point(r, -d), point(r));
    start = r;
  }
  panel(start, length, base, height, buff, 0.02);
  floorJoints(f, dy, 0, length);
  const windows = stations.filter(bay => !bay.vent);
  for (const [j, { x, rail }] of windows.entries()) {
    if (!rail) continue;
    const l = x - 1, r = x + 1;
    const inset = face(mass, point(l, -depth), point(r, -depth));
    for (let k = 3; k < 7; k++) {
      // Keep the upper lights below the continuous cornice bed.
      const y = k * dy, head = y + dy - (k === 6 ? 0.85 : 0.53);
      if (!short) band(l + 0.02, r - 0.02, head, head + 0.1, 0.23, precast);
      lights(glass, inset, 0.09, 1.91, y + 0.17, head, 2, bronze, j + k);
      inset.band(0.09, 1.91, y + 2.17, y + 2.25, 0.112, bronze);
      balcony(inset, 1, 1.88, y + 0.14, depth + 0.044);
      band(l, r, head, y + dy - 0.05, 0.02, buff, -depth);
    }
  }
  const l = cornerAtStart ? -0.17 : 0, r = cornerAtStart ? length : length + 0.17;
  band(l, r, height - dy - 0.33, height - dy + 0.082, 0.17, lintel);
  return outline;
}

// The Yarmouth approach ends at the original wall line. Turn the
// masonry and the bands into the recess, above a flush stone sill.
function yarmouthEntry(mass, glass, back, depth) {
  const half = back.length / 2;
  endPortal(glass, back);
  yarmouthHood(mass, back);
  // A slotted heel grate between the two granite border stones.
  const reach = depth + 0.18;
  back.band(0.108, back.length - 0.108, 0, 0.016, reach, precast);
  back.band(half - 0.87, half + 0.87, 0.016, 0.022, reach - 0.08, slate, 0.32);
  for (let j = -10; j <= 10; j++) {
    const u = half + j * 0.08;
    back.band(u - 0.018, u + 0.018, 0.022, 0.028, reach - 0.11, FRONTAGE.silver, 0.35);
  }
}

// The long Brambleton elevation has seven occupied levels. The first
// three form a continuous plinth. Above it the balconies cut back into
// the wall, with paired projecting bays either side of the centre.
export function belmont(mass, bricks, { ring, top, id }, glass, decks) {
  const height = top - 3.6, dy = height / 7, base = 3 * dy;
  const street = face(mass, ring[2], ring[3]);
  const pitch = street.length / 24;
  const wall = i => face(mass, ring[i], ring[(i + 1) % ring.length]);
  // The two short ends have matching window stacks. At Duke the
  // stairs run back under the shallower recess in the upper wall.
  const opening = (f, depth) => {
    const l = f.length / 2 - 1.44, r = l + 2.88;
    return [f.point(l), f.point(l, -depth), f.point(r, -depth), f.point(r)];
  };
  const recessDepth = 0.78, stairDepth = 2.38;
  const duke = opening(wall(5), 0.56), stairs = opening(wall(5), stairDepth);
  const yarmouth = opening(wall(7), recessDepth);
  // The brickwork follows the shallower doorway above the Duke
  // stairs. Only the footprint at grade goes back to the landing.
  function endBase(i, cut, entrance, tone) {
    const run = [ring[i], ...cut, ring[(i + 1) % ring.length]];
    const outline = [];
    let offset = 0;
    for (let j = 0; j < run.length - 1; j++) {
      const f = face(mass, run[j], run[j + 1]);
      if (j) outline.push(entrance[j - 1]);
      if (j === 0 || j === run.length - 2) {
        const bays = endBays(f.length, j === 0);
        outline.push(...endWindows(mass, bricks, glass, f, bays, dy, offset, tone));
      } else brickFace(bricks, run[j], run[j + 1], base, tone, dy, { offset });
      offset += f.length;
    }
    return outline;
  }
  const bays = i => pavilionBays(wall(i).length, i === 0);
  const wingBase = i => endWindows(mass, bricks, glass, wall(i), bays(i), dy, 0, stationBrick);
  const plinth = [ring[0], ...wingBase(0), ...ring.slice(1, 5), ...wingBase(4),
    ring[5], ...endBase(5, duke, stairs, stationBrick),
    ring[6], ring[7], ...endBase(7, yarmouth, yarmouth, masonry[0])];
  mass.block(plinth, { top: base, tone: precast, edges: false });
  mass.block([duke[1], duke[2], stairs[2], stairs[1]],
    { base: dy, top: base, tone: precast, edges: false, soffit: true });

  function lowerBands(f, door = false) {
    const { length: w, band } = f;
    // Rusticated base below the two storeys of dark brick.
    if (door) {
      band(0, w / 2 - 0.81, 0, 0.32, 0.105, cornice);
      band(w / 2 + 0.81, w, 0, 0.32, 0.105, cornice);
    } else band(0, w, 0, 0.32, 0.105, cornice);
    for (let k = 1; k < 6; k++) {
      const y = k * dy / 6;
      f.panel(0, w, y, y + 0.029, cornice, 0.035);
    }
    band(0, w, dy - 0.16, dy, 0.1, cornice);
    band(0, w, base - 0.18, base + 0.1, 0.23, lintel, -0.19);
  }

  around(mass, ring, (f, i) => {
    if (i === 0 || i === 4 || i === 5 || i === 7) return;
    if (i === 6) {
      brickFace(bricks, ring[i], ring[i + 1], base, stationBrick, dy);
      westWall(mass, glass, f, id, i, height, true, false);
      return;
    }
    if (f.length < 3) return;
    const count = i === 2 ? 24 : 6;
    brickFace(bricks, ring[i], ring[i + 1], base, stationBrick, dy);
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * f.length / count;
      for (let k = 0; k < 3; k++) {
        const sill = k * dy + 0.72, head = (k + 1) * dy - 0.53;
        sash(glass, f, x, 1.65, sill, head, j + k, 0.02);
        f.band(x - 0.925, x + 0.925, sill - 0.09, sill, 0.144, precast);
        if (k) brickHead(mass, f, x, head);
        else baseWindow(f, x, sill, head);
      }
    }
    lowerBands(f);
  });

  const end = i => pavilion(mass, glass, wall(i), dy, i === 0, bays(i));

  // Carry the bay centres up from the stone base through the brick
  // floors to the paired balcony recesses in the roof outline.
  function shortEnd(i, cut) {
    const wing = (a, b, first) => {
      const f = face(mass, a, b), bays = endBays(f.length, first);
      return pavilion(mass, glass, f, dy, first, bays, true);
    };
    for (let j = 1; j < cut.length; j++) {
      const f = face(mass, cut[j - 1], cut[j]);
      if (i === 7) {
        lowerBands(f, j === 2);
        if (j === 2) yarmouthEntry(mass, glass, f, recessDepth);
      } else {
        f.band(0, f.length, base - 0.18, base + 0.1, 0.23, lintel, -0.19);
      }
      f.panel(0, f.length, base, height, buff, 0.02);
      floorJoints(f, dy, 0, f.length);
      f.band(0, f.length, height - dy - 0.33, height - dy + 0.082, 0.17, lintel);
    }
    return [...wing(ring[i], cut[0], true), ...cut.slice(0, 3),
      ...wing(cut[3], ring[(i + 1) % ring.length], false)];
  }
  dukeSteps(mass, glass, face(mass, stairs[1], stairs[2]), stairDepth, dy);
  const profile = [...end(0), ring[1]];
  let previousDepth;
  for (let j = 0; j < 24; j++) {
    const bay = Math.min(j, 23 - j);
    const well = bay === 2 || bay === 3 || bay === 7 || bay === 10;
    const tower = bay === 8 || bay === 9;
    const depth = well ? -1.57 : tower ? 0.78 : 0;
    const a = street.point(j * pitch, depth), b = street.point((j + 1) * pitch, depth);
    if (previousDepth !== depth) profile.push(a);
    previousDepth = depth;
    profile.push(b);
    const f = face(mass, a, b);
    if (well) {
      f.panel(0, pitch, base, height, recess, 0.02);
      f.band(0, pitch, height - 0.51, height - 0.22, -depth + 0.09, lintel);
      f.band(0, 0.24, base, height, -depth, precast);
      f.band(pitch - 0.24, pitch, base, height, -depth, precast);
      for (let k = 3; k < 7; k++) {
        const y = k * dy;
        lights(glass, f, 0.39, pitch - 0.39, y + 0.17, y + dy - 0.54, 2, bronze, k);
        // Glazed transoms and deep jambs sit behind the existing rail.
        f.band(0.36, pitch - 0.36, y + 2.18, y + 2.26, 0.116, bronze);
        for (const u of [0.362, pitch - 0.362]) {
          f.band(u - 0.051, u + 0.051, y + 0.14, y + dy - 0.51, 0.153, bronze);
        }
        balcony(f, pitch / 2, pitch - 0.49, y + 0.14, -depth - 0.09);
        f.band(0.24, pitch - 0.24, y - 0.12, y + 0.08, -depth + 0.07, lintel, -depth - 0.16);
        f.band(0.36, pitch - 0.36, y + dy - 0.54, y + dy - 0.45, 0.21, precast);
      }
    } else {
      f.panel(0, pitch, base, height, tower ? buff : lintel, 0.02);
      f.band(0, pitch, height - dy - 0.13, height - dy + 0.04, 0.13, precast);
      if (tower) f.band(0, pitch, base, base + 0.22, 0.22, lintel);
      for (let k = 3; k < 7; k++) {
        const x = pitch / 2, sill = k * dy + 0.66;
        sash(glass, f, x, 1.79, sill, (k + 1) * dy - 0.53, j + k, 0.02);
        f.band(x - 0.99, x + 0.99, sill - 0.1, sill, 0.158, precast);
        if (tower) towerWindow(f, x, sill, (k + 1) * dy - 0.53, k === 3);
      }
    }
  }
  profile.push(...end(4), ...shortEnd(5, duke), ring[6], ...shortEnd(7, yarmouth));
  mass.block(profile, { base, top: height, tone: precast, roof: roofs[1], soffit: true, edges: false });
  roofSheets(decks, profile, height + 0.024, 0);

  // The tall, corbelled ends of the flat roof stand behind the
  // mansards. Return their crown toward the recessed balcony bays.
  for (const i of [0, 4, 5, 7]) {
    const f = wall(i);
    const atStart = i === 0 || i === 5;
    const [l, r] = atStart ? [11.7, f.length] : [0, f.length - 11.7];
    const a = atStart ? 0 : r, b = atStart ? l : f.length;
    // Bridge each short end with a continuous cornice over its reveal.
    const recessed = i === 7 || i === 5;
    f.band(-0.36, f.length + 0.36, height - 0.3, height + 0.12, 0.37, lintel, recessed ? -recessDepth : -0.38);
    f.band(a - 0.27, b + 0.27, height - 0.74, height - 0.58, 0.27, lintel, recessed ? -recessDepth : 0);
    for (let x = a + 0.61; x < b; x += 1.19) {
      const bracket = (w, d) => f.rect(x - w, x + w, d, 0);
      mass.loft(bracket(0.089, 0.14), bracket(0.12, 0.36), height - 0.58, height - 0.3, lintel);
    }
    f.band(a, b, height + 0.12, height + 0.22, 0.43, precast, -0.42);
    f.band(l, r, height + 0.12, height + 1.22, 0.18, buff, -0.68);
    f.band(l, r, height + 0.38, height + 0.53, 0.33, lintel);
    f.band(l - 0.43, r + 0.43, height + 1.22, height + 1.55, 0.68, lintel, -0.8);
    crownBrackets(mass, f, l, r, height);
  }
  // Break the long parapet into paired high caps with a lower link.
  for (const [l, r, depth, rise] of [[0, 8, 0, 0.61], [8, 10, 0.78, 1.59],
    [10, 14, 0, 0.33], [14, 16, 0.78, 1.59], [16, 24, 0, 0.61]]) {
    const a = l * pitch, b = r * pitch, cap = height + rise;
    street.band(a, b, height - 0.25, cap, depth + 0.22, lintel, -1.64);
    street.band(a - 0.24, b + 0.24, cap, cap + 0.2, depth + 0.51, precast, -1.78);
  }
  const east = wall(4);
  mansard(mass, glass, east, east.length - 11.28, east.length - 0.23, height, top);
  mansard(mass, glass, wall(0), 0.23, 11.28, height, top);
  yorkCrowns(mass, wall(6), height);
  for (const x of [28, 57, 88]) plantScreen(mass, decks, wall(6).rect(x, x + 7, -9.4, -14.6), height, 1.55);
}
