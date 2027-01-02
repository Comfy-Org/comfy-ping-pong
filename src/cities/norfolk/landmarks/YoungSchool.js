import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { masonry, lintel, cornice, slate, roofs, windows, silver, bronze, precast, patina } = FRONTAGE;
const parapet = 5.1;
const longWings = [6, 16, 34, 37];

// Measured from the east corner of the brick hall, shared with the
// landing and the lowered section of the school drive.
export const schoolEntry = { center: 5.55, width: 8.4, depth: 3.49, sideDoor: 1.35 };

// Keep the side doors and their paved approaches on the same bay grid.
export function schoolBays(w) {
  const n = Math.max(1, Math.round(w / 7.6));
  const pitch = (w - 1.2) / n;
  return { n, pitch, center: j => 0.6 + pitch * (j + 0.5) };
}

export function centerBays(w) {
  return Math.max(1, Math.round(w / 5.64));
}

// Two higher halls anchor opposite ends of the one-storey classroom wings.
// Measure their setbacks from the long walls so they follow the campus grid.
function hall(mass, bricks, glass, decks, loop, height, base = parapet, kind) {
  const shell = [], entryHall = kind === 'entry';
  roofSheets(decks, loop, height + 0.026, 0);
  around(mass, loop, (f, i) => {
    const { band, point, length: w } = f;
    shell.push(loop[i]);
    if (kind === 'north' || (kind === 'gym' && i === 3)) {
      // Adjacent reveals on the north hall need a brick corner
      // wider than the depth of either recessed frame.
      highBays(mass, bricks, glass, f, shell, base, height, kind === 'north' ? 0.5 : 0.38);
      return;
    }
    // The main entrance supplies the brick below its lintel.
    const streetWall = entryHall && i === 0;
    if (streetWall) brickFace(bricks, point(0), point(w), height, masonry[0], doorHead, { rise: doorHead });
    else brickFace(bricks, point(0), point(w), height, masonry[0], base);
    if (!streetWall && (i % 2 === 0 || height - base > 4)) {
      const bays = Math.floor(w / 4);
      for (let j = 0; j < bays; j++) {
        const a = j * w / bays, b = (j + 1) * w / bays;
        lights(glass, f, a + 0.38, b - 0.38, height - 2.21, height - 0.71, 3, slate, j);
        band(a + 0.23, b - 0.23, height - 2.34, height - 2.21, 0.19, lintel);
        if (j) band(a - 0.16, a + 0.16, base, height - 0.39, 0.17, masonry[2]);
      }
    }
    if (entryHall) {
      band(0, w, height - 0.16, height - 0.1, 0.073, slate);
      band(-0.105, w + 0.105, height - 0.1, height + 0.08, 0.105, bronze, -0.26);
    } else {
      band(0, w, height - 0.38, height - 0.21, 0.23, slate);
      band(-0.26, w + 0.26, height - 0.21, height + 0.08, 0.29, lintel, -0.39);
    }
  });
  mass.block(shell, { base, top: height, tone: masonry[0], roof: roofs[0] });
}

// The wing exits have a single sidelight on each side of the same
// paired doors as the main hall. Carry the frame spacing up through
// the transoms and into the underside of the folded metal canopy.
const doorPitch = 1.12, doorHead = 3.28;
export const wingOpening = 4 * doorPitch;
const wingJamb = wingOpening / 2 + 0.08;
function schoolDoors(glass, { band, point }, { center: x, width, depth }, files) {
  const l = x - width / 2, r = x + width / 2;
  const pitch = doorPitch, half = files / 2;
  band(x - half * pitch, x + half * pitch, 0.03, 3.26, 0.105, bronze);
  const pane = (a, b, y, top) => glass.panel(point(a + 0.042), point(b - 0.042),
    y, top, FRONTAGE.recess, 0.126, windows[1]);
  for (let j = -half; j < half; j++) {
    const a = x + pitch * j, b = a + pitch;
    const door = j === -1 || j === 0;
    pane(a, b, 2.48, 3.19);
    pane(a, b, 1.01, 2.35);
    pane(a, b, door ? 0.24 : 0.12, 0.88);
    band(a, b, 0.88, 1.01, 0.174, bronze, 0.105);
    if (door) {
      band(a + 0.022, b - 0.022, 0.053, 0.24, 0.155, slate, 0.1);
      const t = x + Math.sign(j + 0.5) * 0.17;
      for (const y of [0.9, 1.37]) band(t - 0.023, t + 0.023, y, y + 0.044, 0.234, silver, 0.124);
      band(t - 0.024, t + 0.024, 0.9, 1.414, 0.272, lintel, 0.223);
    }
  }
  for (let j = -half; j <= half; j++) {
    const t = x + pitch * j;
    band(t - 0.041, t + 0.041, 0.035, 3.27, 0.187, bronze, 0.098);
  }
  band(x - half * pitch, x + half * pitch, 2.35, 2.48, 0.193, bronze, 0.104);
  band(x - 1.15, x + 1.15, 0, 0.048, 0.33, silver);
  band(l, r, doorHead, 3.58, depth, cornice);
  band(l - 0.045, r + 0.045, 3.44, 3.74, depth + 0.068, silver);
  band(l - 0.07, r + 0.07, 3.71, 3.78, depth + 0.095, lintel);
  for (let i = 0; i < files; i++) {
    const a = l + i * width / files;
    band(a + 0.018, a + width / files - 0.018, 3.249, 3.283, depth - 0.086, lintel, 0.13);
  }
}

// Set the six lights back into the hall. Carry the running bond around
// both jambs and line the head without moving the canopy's outer edge.
function schoolPorch(mass, bricks, glass, wall, shell) {
  const { point, band, rect, length } = wall;
  const { center: x, width, depth } = schoolEntry;
  const back = -0.84, half = 3 * doorPitch + 0.073;
  const left = x - half, right = x + half;
  shell.push(point(left), point(left, back), point(right, back), point(right));
  // Bury the lintel backing inside the canopy above the soffit joints.
  band(left, right, doorHead + 0.04, parapet, 0, masonry[0], back);
  // The brick skin is proud of the shell. Extend each course to meet
  // the neighbouring face at the outside corner.
  const skin = 0.017;
  brickFace(bricks, point(0), point(left + skin), doorHead, masonry[0], 0, { offset: 0 });
  brickFace(bricks, point(right - skin), point(length), doorHead, masonry[0], 0, { offset: right - skin });
  for (const u of [left, right]) {
    const jamb = [point(u, skin), point(u, back)];
    if (u === right) jamb.reverse();
    brickFace(bricks, ...jamb, doorHead, masonry[0], 0, { offset: u });
  }
  const frame = face(mass, point(0, back), point(length, back));
  schoolDoors(glass, frame, { ...schoolEntry, depth: depth - back }, 6);

  // Extend the landing flags through the reveal. A ribbed inset
  // between the two centre mullions stops at the aluminium threshold.
  band(left, right, 0, 0.012, 0.12, slate, back);
  for (let j = -3; j < 3; j++) {
    const a = x + j * doorPitch;
    band(a + 0.008, a + doorPitch - 0.008, 0.012, 0.026, 0.116, precast, back + 0.12);
    if (j !== -1 && j !== 0) frame.band(a, a + doorPitch, 0, 0.118, 0.194, bronze);
  }
  band(x - doorPitch, x + doorPitch, 0.026, 0.033, 0.073, silver, back + 0.33);
  band(x - 1.075, x + 1.075, 0.033, 0.038, 0.038, FRONTAGE.tires, back + 0.365);
  for (let i = 0; i < 8; i++) {
    const d = -0.061 * i;
    band(x - 1.075, x + 1.075, 0.038, 0.043, d, slate, d - 0.023);
  }

  // Taper the cantilevers into the soffit over the two wall plates.
  // Keep the full width of the paved approach free of posts.
  for (const side of [-1, 1]) {
    const u = x + side * (width / 2 - 0.35);
    band(u - 0.094, u + 0.094, 0, doorHead, 0.145, bronze);
    band(u - 0.12, u + 0.12, 0, 0.19, 0.175, slate);
    const beam = d => rect(u - 0.061, u + 0.061, d, 0.085);
    mass.loft(beam(0.255), beam(depth - 0.29), 2.89, 3.25, slate, { soffit: true });
    band(u - 0.093, u + 0.093, 3.215, 3.28, depth - 0.23, bronze, 0.109);
    const lamp = x + side * width / 4;
    band(lamp - 0.119, lamp + 0.119, 3.21, 3.25, depth - 0.55, slate, 0.33);
    band(lamp - 0.083, lamp + 0.083, 3.197, 3.21, depth - 0.595, lintel, 0.375);
  }
}

// Turn the dark window wall back into the short wing beside the
// entrance hall. The door and upper ribbon share the left jamb.
// Keep the sill under the lower bank clear of the door landing.
function schoolReturn(mass, bricks, glass, f, shell) {
  const { length: w, band, point, rect } = f;
  const x = schoolEntry.sideDoor, l = x - 0.56, r = x + 0.56;
  const end = w - 0.35, back = -0.36;
  const a = point(l, back), b = point(end, back);
  shell.push(point(l), a, b, point(end));
  for (const [p, q, offset] of [[point(0), point(l), -l], [point(l), a, -l + back],
    [b, point(end), -end], [point(end), point(w), -w]]) {
    brickFace(bricks, p, q, parapet, masonry[2], 0, { offset });
  }
  band(r, end, 0, 0.66, 0, masonry[2], back);
  brickFace(bricks, point(r), point(end), 0.66, masonry[2], 0, { offset: -end });
  const frame = face(mass, point(0, back), point(w, back));
  const bank = (start, low, high, count, seed) => {
    lights(glass, frame, start, end, low, high, count, bronze, seed);
    for (let i = 0; i <= count; i++) {
      const u = start + i * (end - start) / count;
      frame.band(u - 0.036, u + 0.036, low, high, 0.142, bronze, 0.04);
    }
    frame.band(start, end, high - 0.066, high, 0.154, bronze);
  };
  bank(r, 0.74, 2.57, 4, 2);
  frame.band(r, end, 1.48, 1.553, 0.15, bronze);
  const sill = d => rect(r, end + 0.07, d, back);
  mass.loft(sill(0.164), sill(0.164), 0.66, 0.706, silver, { soffit: true });
  mass.loft(sill(0.164), sill(back + 0.124), 0.706, 0.766, precast, { cap: true });
  bank(l, 2.57, 3.44, 5, 1);
  bank(l, 3.6, 4.79, 5, 3);
  for (const u of [l, end]) band(u - 0.052, u + 0.052, 0, 4.79, 0.046, cornice, back);

  // Fit the narrow vision panel into a folded frame, with a return
  // handle, a metal kick plate and a bevel down to the existing walk.
  frame.band(l, r, 0, 2.57, 0.095, slate);
  for (const u of [l + 0.076, r - 0.046]) frame.band(u - 0.03, u + 0.03, 0, 2.57, 0.158, bronze);
  frame.band(l, r, 2.46, 2.57, 0.167, bronze);
  frame.band(l + 0.16, l + 0.48, 1.025, 2.305, 0.135, bronze);
  glass.panel(frame.point(l + 0.195), frame.point(l + 0.445), 1.06, 2.27, windows[0], 0.14, FRONTAGE.sky);
  frame.band(l + 0.125, r - 0.09, 0.083, 0.263, 0.113, silver);
  for (const y of [0.93, 1.22]) frame.band(l + 0.133, l + 0.169, y, y + 0.035, 0.224, silver, 0.09);
  frame.band(l + 0.133, l + 0.169, 0.906, 1.278, 0.25, silver, 0.215);
  const step = d => rect(l, r, d, back);
  mass.loft(step(0.105), step(0.105), 0, 0.025, cornice);
  mass.loft(step(0.105), step(back + 0.2), 0.025, 0.065, precast, { cap: true });

  // Fold the silver sunshade and coping back to the recessed lights.
  band(0, w, 3.44, 3.6, 0.76, cornice, back);
  band(0, w, 3.415, 3.605, 0.81, silver, 0.74);
  band(0, w, 4.79, parapet, 0.81, cornice, back);
  band(0, w, 4.79, 4.866, 0.846, bronze, 0.804);
  band(0, w, parapet - 0.065, parapet, 0.87, silver, 0.81);
}

// Set dark metal frames behind the concrete reveals. The transom and
// the smaller opening lights share their mullions with the tall panes.
function classroom(glass, f, x, width, seed) {
  const { band, panel } = f;
  const l = x - width / 2, r = x + width / 2;
  const count = Math.max(3, Math.round(width / 1.18));
  lights(glass, f, l, r, 0.94, 3.72, count, slate, seed);
  for (const t of [l, r]) band(t - 0.068, t + 0.068, 0.91, 3.74, 0.19, cornice);
  band(l - 0.13, r + 0.13, 0.78, 0.95, 0.27, lintel);
  panel(l, r, 2.89, 2.99, slate, 0.11);
  for (const j of [0, count - 1]) {
    const a = l + j * width / count;
    panel(a, a + width / count, 1.57, 1.66, slate, 0.11);
  }
}

// Cut the long window banks into the shell. Return the wall to the
// survey line below the sill and above the sunshade, so only the glass
// and its dark metal frame sit back from the brickwork.
function wingWindow(mass, glass, wall, shell, left, right, seed, roof = parapet) {
  const { point, rect, band } = wall;
  const back = -0.32;
  const a = point(left, back), b = point(right, back);
  shell.push(point(left), a, b, point(right));
  band(left, right, 0, 0.78, 0, masonry[2], back);
  band(left, right, 3.76, roof, 0, masonry[2], back);
  for (const x of [left, right]) {
    band(x - 0.068, x + 0.068, 0.91, 3.76, 0.065, cornice, back);
  }
  // The fall starts under the sash and runs out to a projecting drip.
  const sill = d => rect(left - 0.13, right + 0.13, d, back);
  mass.loft(sill(0.24), sill(0.24), 0.78, 0.88, cornice);
  mass.loft(sill(0.27), sill(-0.2), 0.88, 0.96, lintel, { cap: true, soffit: true });
  band(left, right, 3.65, 3.76, 0.045, cornice, back);

  const frame = face(mass, a, b);
  const count = Math.round(frame.length / 1.18), pitch = frame.length / count;
  // Separate transoms catch the shade under the projecting head.
  lights(glass, frame, 0, frame.length, 0.94, 2.94, count, slate, seed);
  lights(glass, frame, 0, frame.length, 2.94, 3.67, count, slate, seed + 1);
  for (let i = 1; i < count; i++) {
    const x = i * pitch;
    frame.band(x - 0.034, x + 0.034, 0.96, 3.65, 0.138, bronze, 0.046);
  }
  frame.band(0, frame.length, 2.89, 2.99, 0.15, bronze, 0.046);
  frame.band(0, frame.length, 0.96, 1.03, 0.16, slate, 0.046);
  // A smaller operable light at each end, with a stepped lower rail.
  for (const x of [0, frame.length - pitch]) {
    frame.band(x, x + pitch, 1.57, 1.66, 0.16, bronze, 0.046);
    for (const t of [x + 0.072, x + pitch - 0.072]) {
      frame.band(t - 0.022, t + 0.022, 1.03, 1.57, 0.128, slate, 0.06);
    }
    frame.band(x + 0.05, x + pitch - 0.05, 1.03, 1.084, 0.18, silver, 0.06);
  }
}

// Wrap three exposed sides in one run of brick, keeping the courses
// on the same datum as the wall behind both doors and windows.
function wingPier(bricks, f, l, r, head, depth, base = 0.42) {
  f.band(l, r, base, head, depth, masonry[0]);
  const pier = f.rect(l, r, depth, 0);
  let offset = 0;
  for (const k of [3, 0, 1]) {
    brickFace(bricks, pier[k], pier[(k + 1) % 4], head, masonry[0], base, { rise: base, offset });
    offset += k === 0 ? r - l : depth;
  }
}

// The three wing exits share the porch's four central lights. Cut the
// shell between the inside faces of the piers and extend each paved
// file to its own sill. Keep the canopy edge on the original drive line.
function wingExit(mass, bricks, glass, f, shell, x) {
  const { point, band, rect } = f;
  const back = -0.64, left = x - wingJamb, right = x + wingJamb;
  const a = point(left, back), b = point(right, back);
  shell.push(point(left), a, b, point(right));
  band(left, right, doorHead + 0.04, 3.76, 0, masonry[2], back);
  const frame = face(mass, point(0, back), point(f.length, back));
  schoolDoors(glass, frame, { center: x, width: wingOpening + 1.4, depth: 2.25 - back }, 4);
  band(left, right, 0, 0.011, 0.12, slate, back);
  for (let i = -2; i < 2; i++) {
    const u = x + i * doorPitch, door = i === -1 || i === 0;
    band(u + 0.008, u + doorPitch - 0.008, 0.011, 0.026, 0.116, precast, back + (door ? 0.33 : 0.18));
    if (!door) frame.band(u, u + doorPitch, 0, 0.094, 0.196, bronze);
  }
  for (const side of [-1, 1]) {
    const jamb = x + side * wingJamb, pier = jamb + side * 0.26;
    const ends = [point(jamb), point(jamb, back)];
    if (side > 0) ends.reverse();
    brickFace(bricks, ...ends, 3.25, masonry[0], 0.42, { rise: 0.42, offset: side < 0 ? 0.86 + back : 0.34 });
    // Return the plinth just inside the brick face, clear of the
    // shell and the four full-width paving files between the piers.
    const foot = pier - side * 0.02;
    band(foot - 0.28, foot + 0.28, 0, 0.42, 0.37, cornice, back);
    wingPier(bricks, f, pier - 0.26, pier + 0.26, 3.25, 0.34);
    // Cantilever from the brick pier so the full landing stays open.
    const web = d => rect(pier - 0.044, pier + 0.044, d, 0.32);
    mass.loft(web(0.5), web(2.04), 2.956, 3.25, slate, { soffit: true });
    const flange = d => rect(pier - 0.081, pier + 0.081, d, d - 0.18);
    mass.loft(flange(0.5), flange(2.04), 2.956, 3.25, bronze, { soffit: true });
    const lamp = x + side * doorPitch;
    band(lamp - 0.101, lamp + 0.101, 3.206, 3.28, 1.83, slate, 0.22);
    band(lamp - 0.074, lamp + 0.074, 3.19, 3.206, 1.79, lintel, 0.26);
  }
}

// Carry the clerestory grid down the blind north wall. The brick
// recesses and planting beds share the same clear width between piers.
const hallInset = 0.7;
export function northHallGrid(width) {
  const span = width - 2 * hallInset;
  const count = Math.floor(span / 4);
  const axes = Array.from({ length: count + 1 }, (_, i) => hallInset + i * span / count);
  return { axes, jamb: 0.41 };
}

function northWall(mass, bricks, f, shell) {
  const { length, point, band, rect } = f;
  const { axes, jamb } = northHallGrid(length);
  const back = -0.21, skin = 0.017;
  const sill = 0.61, head = 4.29;
  const brick = (l, r, bottom, top, depth = 0) => brickFace(bricks, point(l, depth), point(r, depth),
    top, masonry[2], bottom, { offset: -r, rise: bottom });
  brick(0, length, 0, sill);
  brick(0, length, head, parapet);
  band(0, length, 0, 0.42, 0.08, cornice);
  band(0, length, parapet - 0.21, parapet + 0.05, 0.33, lintel, -0.35);
  band(0, length, parapet - 0.31, parapet - 0.21, 0.29, bronze);
  let start = 0;
  for (const [i, x] of axes.entries()) {
    wingPier(bricks, f, x - 0.235, x + 0.235, parapet - 0.31, 0.23);
    band(x - 0.27, x + 0.27, 0, 0.42, 0.28, cornice);
    band(x - 0.27, x + 0.27, 4.64, parapet - 0.31, 0.29, precast);
    if (!i) continue;
    const l = axes[i - 1] + jamb, r = x - jamb;
    shell.push(point(l), point(l, back), point(r, back), point(r));
    brick(start, l, sill, head);
    brick(l, r, sill, head, back);
    start = r;
    // Turn the bond into each recess. A sloping stone wash closes
    // the base and sheds water beyond the projecting plinth.
    brickFace(bricks, point(l - skin, skin), point(l - skin, back), head, masonry[2], sill,
      { rise: sill, offset: -l + back });
    brickFace(bricks, point(r + skin, back), point(r + skin, skin), head, masonry[2], sill,
      { rise: sill, offset: -r - skin });
    band(l, r, 0, sill, 0, masonry[2], back);
    band(l, r, head, parapet, 0, masonry[2], back);
    mass.loft(rect(l, r, 0.14, back), rect(l, r, back + 0.04, back),
      sill - 0.103, sill + 0.02, precast, { cap: true, soffit: true });
    band(l, r, head - 0.084, head, 0.036, bronze, back);
  }
  brick(start, length, sill, head);
}

export function youngSchool(mass, bricks, glass, decks, { ring }) {
  const shell = [];
  roofSheets(decks, ring, parapet + 0.025, 6);
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    shell.push(ring[i]);
    if (i === 30) return schoolPorch(mass, bricks, glass, f, shell);
    if (i === 8) return northWall(mass, bricks, f, shell);
    if (i === 32) return schoolReturn(mass, bricks, glass, f, shell);
    const recessed = w >= 6 && i !== 24;
    if (!recessed) brickFace(bricks, ring[i], ring[(i + 1) % ring.length], parapet, masonry[2], 0,
      i === 31 ? { offset: -w } : undefined);
    const exit = i === 37 || i === 6 || i === 34;
    const { n, pitch, center } = schoolBays(w);
    const last = center(n - 1);
    if (exit) {
      band(0, last - wingJamb - 0.52, 0, 0.42, 0.08, cornice);
      band(last + wingJamb + 0.52, w, 0, 0.42, 0.08, cornice);
    } else band(0, w, 0, 0.42, 0.08, cornice);
    band(0, w, parapet - 0.21, parapet + 0.05, 0.22, lintel, -0.35);
    if (w < 1) return;
    band(0, w, parapet - 0.48, parapet - 0.31, 0.12, bronze);
    if (!recessed) return;
    band(0.34, w - 0.34, 3.76, 3.98, 0.58, cornice);
    // Split the low courses at an exit. Keep the horizontal bond
    // continuous across both window banks and the door returns.
    const edge = exit ? last - wingJamb : w;
    brickFace(bricks, point(0), point(edge), 0.78, masonry[2], 0, { offset: -edge });
    brickFace(bricks, point(0), point(w), parapet, masonry[2], 3.76, { offset: -w, rise: 3.76 });
    let start = 0;
    for (let j = 0; j < n; j++) {
      const x = center(j);
      if (exit && j === n - 1) {
        brickFace(bricks, point(start), point(edge), 3.76, masonry[2], 0.78, { offset: -edge, rise: 0.78 });
        wingExit(mass, bricks, glass, f, shell, x);
        start = x + wingJamb;
        brickFace(bricks, point(start), point(w), 0.78, masonry[2], 0, { offset: -w });
      } else {
        const half = (pitch - 1.12) / 2;
        brickFace(bricks, point(start), point(x - half), 3.76, masonry[2], 0.78, { offset: half - x, rise: 0.78 });
        wingWindow(mass, glass, f, shell, x - half, x + half, i + j);
        start = x + half;
      }
      if (j) {
        const t = 0.6 + pitch * j;
        wingPier(bricks, f, t - 0.24, t + 0.24, 3.76, 0.2);
      }
    }
    brickFace(bricks, point(start), point(w), 3.76, masonry[2], 0.78, { offset: -w, rise: 0.78 });
  });
  mass.block(shell, { top: parapet, tone: masonry[2], roof: roofs[1] });

  const wing = i => face(mass, ring[i], ring[(i + 1) % ring.length]);
  const north = wing(8), entry = wing(30);
  hall(mass, bricks, glass, decks, north.rect(hallInset, north.length - hallInset, -0.6, -21), 9.46, parapet, 'north');
  hall(mass, bricks, glass, decks, entry.rect(0, entry.length, 0, -16), 7.04, parapet, 'entry');

  // Low banks of roof lights parallel the classroom runs. Keep the
  // equipment screens on the deeper portion of each wing.
  for (const i of longWings) {
    const { rect, length: w } = wing(i);
    for (let x = 3; x < w - 16; x += 7) {
      mass.block(rect(x, x + 4.7, -5, -8), { base: parapet, top: parapet + 0.47, tone: slate });
      mass.loft(rect(x, x + 4.7, -5, -8), rect(x + 0.48, x + 4.22, -6.3, -6.7),
        parapet + 0.47, parapet + 1.18, windows[3], { cap: true });
      for (const t of [0, 1.5, 3, 4.5]) {
        mass.loft(rect(x + t, x + t + 0.16, -4.98, -8.02),
          rect(x + 0.47 + t * 0.8, x + 0.63 + t * 0.8, -6.28, -6.72),
          parapet + 0.47, parapet + 1.21, silver, { cap: true });
      }
    }
    const plant = rect(w - 12, w - 4, -5, -9.5);
    mass.block(plant, { base: parapet, top: parapet + 1.74, tone: windows[2], roof: roofs[1] });
    around(mass, plant, ({ length, band }) =>
      band(0, length, parapet + 1.53, parapet + 1.85, 0.16, cornice, -0.18));
  }
}

// Both walk branches use the same door axes as the brick returns.
// Only the main entrance has a window bank on each side of the recess.
export function centerEntry(i, width) {
  if (i === 16) return { x: width / 5, inset: 1.18, reach: 3.78, half: 5.58, span: 6.2, main: true };
  if (i === 14) return { x: 1.5 * width / centerBays(width), inset: 0.83, reach: 1.92, half: 2.98, span: 3.86, main: false };
}
const opening = 2.08, centerRoof = 4.76;

// The wide entrance takes the first two modules. The side entrance
// takes just the second. Use the masonry openings to set out the beds.
export function centerGrid(length, entry) {
  const count = entry?.main ? 5 : centerBays(length), pitch = length / count;
  const bays = [];
  for (let j = entry?.main ? 1 : 0; j < count; j++) {
    const a = j * pitch, b = (j + 1) * pitch;
    if (entry && j === 1) bays.push({ door: true, l: entry.x - opening, r: entry.x + opening });
    else bays.push({ j, a, b, l: a + 0.555, r: b - 0.555 });
  }
  return bays;
}

// Tuck paired bronze doors behind the brick line. Turn the stone
// base into the jambs and return the transom over both sidelights.
function centerDoors(mass, bricks, glass, f, entry) {
  const { x, inset, half, main } = entry;
  const { point, band, rect } = f;
  const l = x - opening, r = x + opening, back = -inset;
  const doors = face(mass, point(l, back), point(r, back));
  const pitch = opening / 2;
  band(l, r, 0, 3.65, back + 0.03, bronze, back);
  for (let j = 0; j < 4; j++) {
    const a = pitch * j, b = a + pitch;
    const leaf = j === 1 || j === 2;
    const pane = (lo, hi, tint) => glass.panel(doors.point(a + 0.055), doors.point(b - 0.055),
      lo, hi, FRONTAGE.recess, 0.061, tint);
    pane(2.63, 3.55, FRONTAGE.sky);
    pane(1.06, 2.46, windows[1]);
    pane(leaf ? 0.27 : 0.48, 0.93, windows[2]);
    doors.band(a, b, 0.93, 1.06, 0.112, bronze);
    if (leaf) {
      doors.band(a + 0.047, b - 0.047, 0.054, 0.25, 0.085, silver);
      const grip = opening + (j === 1 ? -0.17 : 0.17);
      for (const y of [0.92, 1.49]) doors.band(grip - 0.023, grip + 0.023, y, y + 0.04, 0.19, bronze);
      doors.band(grip - 0.022, grip + 0.022, 0.9, 1.55, 0.22, silver, 0.18);
    } else doors.band(a, b, 0, 0.45, 0.134, cornice);
  }
  for (let i = 0; i <= 4; i++) {
    const t = i * pitch;
    doors.band(t - 0.047, t + 0.047, 0.04, 3.63, 0.128, bronze);
  }
  doors.band(0, 2 * opening, 2.46, 2.63, 0.146, bronze);
  doors.band(pitch, 3 * pitch, 0, 0.048, 0.26, silver);
  // Set a ribbed mat between two stone flags. Bevel the outer
  // course down to the first joint of the landing.
  band(l, r, 0, 0.022, 0, slate, back);
  for (let i = 0; i < 4; i++) {
    const a = l + pitch * i;
    band(a + 0.008, a + pitch - 0.008, 0.022, 0.035, -0.06, roofs[0], back);
    mass.loft(rect(a, a + pitch, 0.12, -0.06), rect(a + 0.008, a + pitch - 0.008, 0, -0.06),
      0.002, 0.035, precast, { cap: true });
  }

  band(x - pitch, x + pitch, 0.035, 0.041, -0.085, silver, back + 0.26);
  band(x - 1, x + 1, 0.041, 0.045, -0.11, FRONTAGE.tires, back + 0.29);
  for (let d = -0.14; d > back + 0.33; d -= 0.082) band(x - 1, x + 1, 0.045, 0.048, d, slate, d - 0.033);

  for (const side of [-1, 1]) {
    const u = x + side * opening;
    const jamb = [point(u), point(u, back)];
    if (side > 0) jamb.reverse();
    brickFace(bricks, ...jamb, 3.62, FRONTAGE.brick[2], 0.42, { rise: 0.42 });
    band(u - 0.046, u + 0.046, 0, 0.42, 0.08, cornice, back);
    if (main) {
      const end = x + side * (half - 0.68);
      const a = Math.min(u, end) + 0.18, b = Math.max(u, end) - 0.18;
      lights(glass, f, a, b, 0.55, 3.61, 3, bronze, side + 1);
      band(a, b, 2.46, 2.63, 0.142, bronze);
      band(a - 0.08, b + 0.08, 0.41, 0.55, 0.19, precast);
    }
    const pier = x + side * (half - 0.38);
    band(pier - 0.24, pier + 0.24, 0, 3.64, 0.14, cornice);
    for (let j = 0; j < 5; j++) {
      const y = 0.44 + j * 0.64;
      band(pier - 0.24, pier + 0.24, y, y + 0.62, 0.21, precast);
    }
  }
  // Line the recessed ceiling separately from the outdoor trays.
  for (let j = 0; j < 4; j++) {
    const a = l + j * pitch;
    band(a + 0.014, a + pitch - 0.014, 3.609, 3.65, 0, precast, back + 0.12);
  }
  band(l, r, 3.56, 3.65, back + 0.15, bronze, back);
  band(l, r, 3.65, centerRoof, 0, FRONTAGE.brick[2], back);
  centerCanopy(mass, f, entry);
}

function centerCanopy(mass, { band, rect }, { x, half, reach, main }) {
  for (const pier of [x - half + 0.38, x + half - 0.38]) {
    // Taper the two cantilever beams up into the canopy. No posts
    // stand in the path that runs diagonally across the frontage.
    const beam = d => rect(pier - 0.124, pier + 0.124, d, 0.14);
    mass.loft(beam(0.28), beam(reach - 0.22), 3.08, 3.61, slate, { cap: true });
  }

  // Fold the green rim over the roof pan and return the drip below it.
  band(x - half, x + half, 3.65, 4.09, reach, slate);
  band(x - half - 0.04, x + half + 0.04, 3.77, 4.13, reach + 0.032, cornice);
  band(x - half - 0.04, x + half + 0.04, 3.724, 3.77, reach + 0.071, silver, reach - 0.022);
  band(x - half, x + half, 4.13, 4.17, reach, roofs[1]);
  band(x - half - 0.07, x + half + 0.07, 4.09, 4.23, reach + 0.09, patina, reach - 0.09);
  for (const t of [x - half, x + half]) band(t - 0.07, t + 0.07, 4.09, 4.23, reach - 0.09, patina);
  const panels = main ? 9 : 5;
  for (let i = 0; i < panels; i++) {
    const a = x - half + 2 * half * i / panels, b = a + 2 * half / panels;
    band(a + 0.011, b - 0.011, 3.77, 4.09, reach + 0.059, lintel, reach + 0.032);
    band(a + 0.016, b - 0.016, 3.609, 3.65, reach - 0.095, precast, 0);
    if (i % 2) {
      const mid = (a + b) / 2;
      band(mid - 0.101, mid + 0.101, 3.582, 3.609, reach - 0.41, bronze, 0.35);
      band(mid - 0.07, mid + 0.07, 3.571, 3.582, reach - 0.46, lintel, 0.4);
    }
  }
}

// The school hall and gym share a three-light clerestory with a
// continuous transom line and a folded metal cap above the lintel.
function highBays(mass, bricks, glass, f, shell, base, top, jamb) {
  const { length, band, point, rect } = f;
  const count = Math.floor(length / 4), pitch = length / count;
  const sill = top - 2.21, head = top - 0.71, back = -0.38;
  const brick = (l, r, y, h) => brickFace(bricks, point(l), point(r), h,
    masonry[0], y, { offset: -r, rise: y });
  brick(0, length, base, sill);
  brick(0, length, head, top);
  let start = 0;
  for (let i = 0; i < count; i++) {
    const l = i * pitch + jamb, r = (i + 1) * pitch - jamb;
    const a = point(l, back), b = point(r, back);
    shell.push(point(l), a, b, point(r));
    brick(start, l, sill, head);
    start = r;
    band(l, r, base, sill, 0, masonry[0], back);
    band(l, r, head, top, 0, masonry[0], back);
    brickFace(bricks, point(l), a, head, masonry[0], sill, { offset: -l + back, rise: sill });
    brickFace(bricks, b, point(r), head, masonry[0], sill, { offset: -r, rise: sill });
    const frame = face(mass, a, b);
    lights(glass, frame, 0, frame.length, sill, head, 3, slate, i);
    for (let j = 0; j <= 3; j++) {
      const x = frame.length * j / 3;
      frame.band(x - 0.039, x + 0.039, sill, head, 0.145, bronze);
    }
    frame.band(0, frame.length, head - 0.46, head - 0.38, 0.159, slate);
    const cap = d => rect(l - 0.12, r + 0.12, d, back);
    band(l - 0.12, r + 0.12, sill - 0.13, sill - 0.04, 0.17, cornice, back);
    mass.loft(cap(0.21), cap(back + 0.15), sill - 0.04, sill + 0.047, lintel, { cap: true, soffit: true });
    band(l - 0.07, r + 0.07, head - 0.07, head + 0.06, 0.106, bronze, back);
    if (i) wingPier(bricks, f, i * pitch - 0.16, i * pitch + 0.16, top - 0.39, 0.17, base);
  }
  brick(start, length, sill, head);
  band(0, length, top - 0.38, top - 0.21, 0.23, slate);
  band(-0.26, length + 0.26, top - 0.21, top + 0.014, 0.29, lintel, -0.39);
  band(-0.26, length + 0.26, top + 0.014, top + 0.08, 0.312, patina, -0.41);
}

// Continue the campus window profile around the two entrance wings.
// The canopy already contains the door and sidelights. Leave a full
// pier beside each canopy, and keep the bond in phase across the cuts.
function centerFront(mass, bricks, glass, f, shell, i, entry) {
  const { length, point, band } = f;
  const brick = (l, r, y, h) => brickFace(bricks, point(l), point(r), h,
    FRONTAGE.brick[2], y, { offset: -r, rise: y });
  let start = 0, afterWindow = false;
  for (const { j, a, b, l, r, door } of centerGrid(length, entry)) {
    brick(start, l, 0, centerRoof);
    if (door) {
      shell.push(point(l), point(l, -entry.inset), point(r, -entry.inset), point(r));
      brick(l, r, 3.65, centerRoof);
    } else {
      brick(l, r, 0, 0.78);
      brick(l, r, 3.76, centerRoof);
      wingWindow(mass, glass, f, shell, l, r, i + j, centerRoof);
      band(a, b, 3.76, 3.95, 0.34, precast, -0.04);
      band(l - 0.12, r + 0.12, 3.72, 3.77, 0.36, bronze, 0.04);
      if (afterWindow) wingPier(bricks, f, a - 0.19, a + 0.19, 3.76, 0.18);
    }
    afterWindow = !door;
    start = r;
  }
  brick(start, length, 0, centerRoof);
}

// Fold the two entrances into the low wing. Keep the two high halls
// and roof membrane on the original campus grid.
export function communityCenter(mass, bricks, glass, decks, { ring }) {
  const base = centerRoof;
  const shell = [];
  roofSheets(decks, ring, base + 0.025, 16);
  around(mass, ring, (f, i) => {
    const { band, length: w } = f;
    shell.push(ring[i]);
    const front = [13, 14, 16, 18, 19, 21].includes(i);
    if (!front) brickFace(bricks, ring[i], ring[(i + 1) % ring.length], base, FRONTAGE.brick[2]);
    if (w < 0.5) return;
    const entry = centerEntry(i, w);
    if (entry) {
      band(0, entry.x - opening, 0, 0.42, 0.08, cornice);
      band(entry.x + opening, w, 0, 0.42, 0.08, cornice);
      centerDoors(mass, bricks, glass, f, entry);
    } else band(0, w, 0, 0.42, 0.08, cornice);
    band(0, w, base - 0.33, base, 0.17, lintel, -0.29);
    band(0, w, base, base + 0.13, 0.2, patina, -0.34);
    if (w < 5) return;
    if (front) return centerFront(mass, bricks, glass, f, shell, i, entry);
    const n = centerBays(w), pitch = w / n;
    for (let j = 0; j < n; j++) {
      classroom(glass, f, (j + 0.5) * pitch, pitch - 1.11, i + j);
      band(j * pitch, (j + 1) * pitch, 3.72, 3.95, 0.27, precast);
    }
  });
  mass.block(shell, { top: base, tone: FRONTAGE.brick[2], roof: roofs[1] });
  const { rect } = face(mass, ring[17], ring[18]);
  hall(mass, bricks, glass, decks, rect(1.6, 55.4, -0.5, -22.35), 10.16, base, 'gym');
  hall(mass, bricks, glass, decks, rect(10.1, 41.3, -41.8, -59.6), 7.26, base);
}
