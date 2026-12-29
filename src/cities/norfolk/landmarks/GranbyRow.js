import * as THREE from 'three';
import { marquee, theatreDoors, theatrePier } from './GranbyTheatre.js';
import { FRONTAGE } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, lights, brickBlock, brickFace, canopy, face, shopWindows, windowBay } from './StreetFront.js';

const { lintel, cornice, precast, silver, slate, recess, masonry, bronze, windows, sky, shop, roofs, tires } = FRONTAGE;

// West side of the 400 block. Keep the mapped party walls, including
// the jog at the theatre. The Granby elevations run north to south.
export function addGranbyRow(granby, b, panes, decks, limestone) {
  switch (b.id) {
    case 408624608:
    case 407402133:
    case 407402127: diningRow(granby, b, panes, decks); break;
    case 408624607: moderne(granby, b, panes, decks, limestone); break;
    case 407402098: theatre(granby, b, panes, decks, limestone); break;
    case 407402119: narrowFront(granby, b, panes, decks); break;
    case 407402121:
    case 407402124: lowShops(granby, b, panes, decks); break;
    default: return false;
  }
  return true;
}

// Fit one continuous reflected shop interior across the display panes.
// Crop the texture at the entrance so the double doors remain recessed.
export function display(glass, f, x, w, door) {
  shopWindows(f, x, w, door);
  const [a, b] = f.point(0), [u, v] = f.point(f.length);
  const n = door ? 4 : Math.round(w / 1.4), pitch = w / n;
  for (let i = 0; i < n; i++) {
    if (door && (i === 1 || i === 2)) continue;
    const mid = x - w / 2 + (i + 0.5) * pitch;
    const pane = new THREE.PlaneGeometry(pitch - 0.12, 2.29);
    const uv = pane.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setX(k, (n - i - 1 + uv.getX(k)) / n);
    const [px, pz] = f.point(mid, 0.132);
    glass.add(pane, px, 1.595, pz, Math.atan2(v - b, a - u));
    f.band(mid - pitch / 2, mid + pitch / 2, 0, 0.45, 0.18, slate);
  }
  f.band(x - w / 2, x + w / 2, 2.74, 2.86, 0.2, bronze);
}

// Turn a display case into the door recess. Reverse the footprint
// on the right so both panes always face the pedestrian.
function displayWing(mass, glass, { point, band }, jamb, hinge, back, splay = 0.44) {
  const direction = Math.sign(hinge - jamb);
  const corner = hinge - direction * splay;
  const outline = [point(jamb, -0.32), point(corner, -0.32), point(hinge, -back), point(jamb, -back)];
  if (direction < 0) outline.reverse();
  mass.block(outline, { top: 3.86, tone: recess, edges: false });
  for (const i of direction > 0 ? [0, 1] : [1, 2]) {
    const wall = face(mass, outline[i], outline[i + 1]);
    display(glass, wall, wall.length / 2, wall.length, false);
  }
  band(corner - 0.09, corner + 0.09, 0, 3.86, -0.125, slate, -0.4);
}

// Move only the shop wall back where the public walk pinches down to
// the lot line. Preserve the mapped corners above the cantilever.
function setback(f, ring, i, depth) {
  const outline = ring.slice();
  outline[i] = f.point(0, -depth);
  outline[i + 1] = f.point(f.length, -depth);
  return outline;
}

// The six-storey Moderne block. The vertical glazing sits behind
// the pale stone piers, which turn back over the recessed shops.
function moderne({ mass, glass }, { ring, top }, panes, decks, limestone) {
  const f = face(mass, ring[5], ring[6]);
  const { band, point, length: w } = f;
  const lower = setback(f, ring, 5, 1.64);
  const reveal = 0.46;
  const upper = setback(f, ring, 5, reveal);
  // The diagonal footpath ends at the rear door. Pull the entire
  // ground floor wall behind the lot line here, including the jambs.
  const back = face(mass, ring[1], ring[3]);
  lower[1] = back.point(0, -1.46);
  lower[2] = back.point(face(mass, ring[1], ring[2]).length, -1.46);
  lower[3] = back.point(back.length, -1.46);
  mass.block(lower, { top: 3.8, tone: bronze, edges: false });
  mass.block(upper, { base: 3.8, top, tone: cornice, roof: roofs[1], soffit: true });
  const storefront = face(mass, lower[5], lower[6]);
  // One continuous slab over three deep doorways. The two display
  // cases fold back to the entrances under the outer edge of the slab.
  const pitch = (w - 1.6) / 5, floor = (top - 5.35) / 5;
  const slots = [];
  for (let j = 0; j < 5; j++) {
    const x = 0.8 + (j + 0.5) * pitch;
    if (j % 2 === 0) {
      display(glass, storefront, x, pitch - 0.18, true);
    } else {
      const l = x - pitch / 2, r = x + pitch / 2;
      const window = [point(l, -1.64), point(l + 0.44, -0.38),
        point(r - 0.44, -0.38), point(r, -1.64)];
      mass.block(window, { top: 3.8, tone: bronze, edges: false });
      for (let i = 0; i < 3; i++) {
        const wall = face(mass, window[i], window[i + 1]);
        display(glass, wall, wall.length / 2, wall.length, false);
      }
    }
    const half = j === 0 || j === 4 ? 1.06 : 1.24;
    const l = x - half, r = x + half;
    slots.push([l, r]);
    const split = x + (j % 2 ? 1 : -1) * half * 0.46;
    band(l, r, 4.57, top - 0.61, -0.39, slate, -reveal);
    band(split - 0.038, split + 0.038, 4.62, top - 0.73, -0.19, silver, -0.4);
    for (let k = 0; k < 5; k++) {
      const y = 4.62 + k * floor;
      for (const [a, b] of [[l + 0.07, split - 0.036], [split + 0.036, r - 0.07]]) {
        panes.panel(point(a), point(b), y + 0.09, y + floor - 0.29, windows[k % 3], -0.34, sky);
      }
      band(l, r, y, y + 0.085, -0.16, silver, -0.39);
      band(l, r, y + floor - 0.34, y + floor - 0.26, -0.22, silver, -0.39);
    }
  }
  // Use one coursing datum on the face, the deep reveals and the
  // party wall above the theatre. Stop each jamb at the roof fascia.
  for (let j = 0; j <= slots.length; j++) {
    const l = j ? slots[j - 1][1] : 0, r = j < slots.length ? slots[j][0] : w;
    band(l, r, 4.31, top, 0.28, precast, -reveal);
    const outline = f.rect(l, r, 0.28, -reveal);
    for (const i of [3, 0, 1]) {
      brickFace(limestone, outline[i], outline[(i + 1) % 4], top, lintel, 4.31,
        { offset: i === 3 ? l - 0.74 : i === 0 ? l : r, scale: 7, rise: 4.31 });
    }
  }
  for (const x of [0, w - 0.8]) band(x, x + 0.8, 0, 3.8, -0.28, cornice, -1.64);
  band(0, w, 3.79, 4.31, 0.28, slate, -1.64);
  const canopyPlan = d => [point(0, d - 1.12), point(1.12, d), point(w - 1.12, d),
    point(w, d - 1.12), point(w, -1.64), point(0, -1.64)];
  mass.block(canopyPlan(2.15), { base: 3.58, top: 3.89, tone: precast, soffit: true });
  mass.block(canopyPlan(2.21), { base: 3.89, top: 4.03, tone: silver, roof: slate });
  band(0, w, 4.31, 4.62, 0.37, lintel, -reveal);
  band(0, w, top - 0.73, top, 0.26, lintel, -reveal);
  // Return the coping around the front step, with a recessed shadow
  // joint under the continuous metal edge.
  band(0, w, top, top + 0.15, 0.18, slate, -0.74);
  band(0, w, top + 0.15, top + 0.69, 0.29, lintel, -0.74);
  band(0, w, top + 0.69, top + 0.81, 0.41, silver, -0.81);
  loftWalls(mass, limestone, panes, ring, lower, floor, top);
  roofSheets(decks, upper, top + 0.02, 3, 1.16);
  // The lift and the lower screened plant step down towards the alley.
  const lift = f.rect(3.12, 9.42, -7.6, -14.5);
  mass.block(lift, { base: top, top: top + 3.64, tone: precast });
  around(mass, lift, ({ point, length, band }) => {
    brickFace(limestone, point(0), point(length), top + 3.64, lintel, top, { scale: 7 });
    band(0.68, length - 0.68, top + 2.14, top + 2.96, 0.05, slate);
    band(-0.15, length + 0.15, top + 3.54, top + 3.79, 0.19, silver, -0.25);
  });
  roofSheets(decks, lift, top + 3.66, 0);
  plantScreen(mass, decks, f.rect(4.3, 14.8, -14.48, -21.6), top, 2.24);
  plantScreen(mass, decks, f.rect(11.5, 19.1, -33, -39.2), top, 1.53);
}

export function plantScreen(mass, decks, ring, base, height) {
  const top = base + height;
  mass.block(ring, { base, top, tone: slate, edges: false });
  around(mass, ring, ({ band, length: w }) => {
    const count = Math.ceil(w / 1.65);
    for (let j = 0; j <= count; j++) {
      const x = j * w / count;
      band(x - 0.055, x + 0.055, base, top, 0.12, cornice, -0.08);
    }
    for (let y = base + 0.23; y < top - 0.1; y += 0.27) band(0, w, y, y + 0.09, 0.084, windows[1]);
    band(-0.12, w + 0.12, top - 0.11, top + 0.065, 0.15, silver, -0.19);
  });
  roofSheets(decks, ring, top + 0.02, 0);
}

function loftWalls(mass, limestone, panes, ring, lower, floor, top) {
  // The north wall has grouped horizontal lights above the auditorium.
  // The opposite face is only exposed over the apartments and light well.
  for (const [a, b, bottom, count] of [[3, 4, 10.5, 5], [7, 0, 18.6, 2], [0, 1, 3.8, 3], [1, 3, 3.8, 3]]) {
    const f = face(mass, ring[a], ring[b]);
    const { length: w, band } = f;
    const rear = a === 1;
    brickFace(limestone, ring[a], ring[b], top, lintel, bottom, { scale: 7, rise: bottom });
    const pitch = w / count;
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * pitch;
      if (j) band(j * pitch - 0.05, j * pitch + 0.05, bottom, top, 0.09, cornice);
      for (let k = 0; k < 5; k++) {
        const y = 4.62 + k * floor;
        if (y + 0.4 < bottom) continue;
        for (const sign of [-1, 1]) {
          const t = x + sign * pitch * 0.17;
          const half = rear ? 0.9 : 1.16;
          const sill = y + (rear ? 0.47 : 1.08);
          lights(panes, f, t - half, t + half, sill, y + 2.98, 2, silver, j + k);
          band(t - half - 0.09, t + half + 0.09, sill - 0.12, sill, 0.2, precast);
        }
      }
    }
    band(0, w, top, top + 0.42, 0.05, lintel, -0.3);
    band(0, w, top + 0.42, top + 0.56, 0.12, silver, -0.37);
  }
  const passage = face(mass, lower[0], lower[1]);
  brickFace(limestone, lower[0], lower[1], 4, precast, 0, { scale: 7 });
  for (const x of [11.8, 17.3, 22.8]) {
    lights(panes, passage, x - 1.96, x + 1.96, 0.52, 3.24, 4, slate);
    passage.band(x - 2.11, x + 2.11, 3.24, 3.55, 0.43, silver);
  }
  const rear = face(mass, lower[1], lower[3]);
  for (const [x, width] of [[4.2, 4.96], [10.72, 4.96], [17.05, 3.74], [21.69, 2.89]]) {
    const l = x - width / 2, r = x + width / 2;
    lights(panes, rear, l, r, x < 14 ? 0.7 : 0.05, 3.24, 4, slate);
    rear.band(l, r, 2.53, 2.66, 0.17, silver);
    for (const t of [l, r]) rear.band(t - 0.12, t + 0.12, 0, 3.8, 0.33, precast);
  }
  rear.band(14.64, 19.46, 3.21, 3.45, 2.24, slate);
}

// The dark brick shop beside the theatre. Step the front back
// twice, first into the doorway, then into the upper window reveals.
function narrowFront({ mass, brick, glass, stone }, { ring, top }, panes, decks) {
  const north = face(mass, ring[1], ring[2]), south = face(mass, ring[4], ring[5]);
  const a = north.point(north.length - 18.4), b = south.point(17.53);
  const f = face(mass, ring[2], ring[3]);
  const { band, panel, point, length: w } = f;
  const low = 8.72, jamb = 0.39, back = 1.46;
  const front = [a, ...ring.slice(2, 5), b], rear = [ring[0], ring[1], a, b, ring[5]];
  const recessWall = (depth, l) => [a, ring[2], point(l), point(l, -depth),
    point(w - l, -depth), point(w - l), ring[3], ring[4], b];
  mass.block(recessWall(back, jamb), { top: 3.85, tone: masonry[2], edges: false });
  mass.block(recessWall(0.36, 0.54), { base: 3.85, top, tone: masonry[2], soffit: true });
  brickFace(brick, a, ring[2], top, masonry[2]);
  brickFace(brick, b, a, top, masonry[2]);
  brickFace(brick, ring[4], b, top, masonry[2]);
  brickBlock(mass, brick, rear, low, masonry[1], 2);
  roofSheets(decks, front, top + 0.02, 0);
  roofSheets(decks, rear, low + 0.02, 0, 1.09);
  for (const [start, end, height, n] of [[ring[0], a, low, 6], [a, ring[2], top, 4], [b, a, top, 1]]) {
    const side = face(mass, start, end);
    const pitch = side.length / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      if (n > 1) side.band(j * pitch, j * pitch + 0.38, 5.35, height, 0.25, masonry[2]);
      if (height === top) windowBay(side, x, 2.18, 9.31, 2.38, j);
      if (n > 1) windowBay(side, x, 2.18, 6.39, 1.46, j);
    }
    side.band(0, side.length, height, height + 0.31, 0.12, masonry[2], -0.22);
    side.band(0, side.length, height + 0.31, height + 0.43, 0.21, lintel, -0.29);
  }
  const lane = face(mass, ring[5], ring[0]);
  display(glass, lane, lane.length / 2, 4.37, true);
  windowBay(lane, lane.length / 2, 3.81, 5.13, 2.27, 1, 0, 4);
  // Splayed shop windows and a continuous glass-block transom.
  const centre = w / 2;
  const door = face(mass, point(centre - 1.04, -back), point(centre + 1.04, -back));
  lights(panes, door, 0, 2.08, 0.06, 2.81, 2, bronze);
  lights(panes, door, 0, 2.08, 2.81, 3.85, 2, bronze);
  for (const side of [-1, 1]) {
    const end = side < 0 ? jamb : w - jamb;
    displayWing(mass, glass, f, end, centre + side * 1.04, back, 0.61);
    door.band(1.01 + side * 0.13, 1.07 + side * 0.13, 0.86, 1.67, 0.16, silver);
    for (const [width, bottom, head] of [[jamb, 0, 3.85], [0.54, 3.85, top]]) {
      const l = side < 0 ? 0 : w - width;
      brickFace(brick, point(l), point(l + width), head, masonry[2], bottom, { rise: bottom, offset: l });
    }
  }
  band(0, w, 3.55, 3.85, 0.43, bronze, -back);
  band(0, w, 3.85, 4.03, 0.56, lintel, -0.36);

  // The inset rectangles share the lines of the three transom grids.
  const wall = face(mass, point(0.54, -0.36), point(w - 0.54, -0.36));
  const pitch = wall.length / 3, row = (5.25 - 4.03) / 6;
  wall.panel(0, wall.length, 4.03, 5.25, FRONTAGE.glass, 0.2, sky);
  for (let i = 0; i < 3; i++) {
    const l = i * pitch, cell = pitch / 8;
    for (let j = 1; j < 8; j++) {
      const x = l + j * cell;
      wall.panel(x - 0.012, x + 0.012, 4.03, 5.25, slate, 0.225);
    }
    for (const y of [4.03 + 2 * row, 4.03 + 5 * row]) {
      wall.panel(l + 2 * cell, l + 6 * cell, y, y + 0.035, tires, 0.242);
    }
  }
  for (let i = 1; i < 6; i++) {
    const y = 4.03 + i * row;
    wall.panel(0, wall.length, y, y + 0.018, slate, 0.222);
  }
  for (let i = 0; i <= 3; i++) wall.band(i * pitch - 0.042, i * pitch + 0.042, 4.03, 5.25, 0.29, bronze);

  // The steel triplet has transoms. The upper sash has only a meeting
  // rail and a deep white surround with dark slots between the lights.
  for (const [y, head, cap, upper] of [[5.25, 6.02, 8.49, false], [8.49, 9.67, 11.71, true]]) {
    band(0.34, w - 0.34, y, head, 0.02, masonry[2], -0.36);
    brickFace(brick, point(0.34, 0.02), point(w - 0.34, 0.02), head, masonry[2], y, { rise: y });
    band(0.31, w - 0.31, head - 0.18, head, 0.23, lintel, -0.36);
    band(0.24, w - 0.24, head - 0.07, head, 0.31, lintel, 0.21);
    if (upper) {
      // Upright bricks span the head of the steel windows below.
      const count = Math.round(wall.length / 0.077), step = wall.length / count;
      band(0.54, w - 0.54, y, y + 0.26, 0.057, cornice, 0.02);
      for (let j = 0; j < count; j++) {
        const x = 0.54 + j * step;
        panel(x + 0.004, x + step - 0.004, y + 0.008, y + 0.251, masonry[2], 0.062);
      }
    } else {
      band(0.31, w - 0.31, y, y + 0.14, 0.16, lintel, -0.36);
      for (const x of [0.34, w - 0.34]) {
        band(x - 0.14, x + 0.14, y, head, 0.18, lintel);
        for (const u of [-0.06, 0, 0.06]) panel(x + u - 0.014, x + u + 0.014, y + 0.08, head - 0.21, cornice, 0.19);
      }
    }
    const halfPost = upper ? 0.24 : 0.068;
    for (let i = 0; i < 3; i++) {
      const l = pitch * i + halfPost, r = pitch * (i + 1) - halfPost;
      lights(panes, wall, l, r, head, cap, 1, bronze, i);
      for (const x of [l, r]) wall.band(x - 0.036, x + 0.036, head, cap, 0.17, FRONTAGE.patina);
      for (const t of upper ? [0.5] : [0.36, 0.72]) {
        const mid = head + (cap - head) * t;
        wall.band(l, r, mid - 0.042, mid + 0.042, 0.18, FRONTAGE.patina);
        wall.band(l, r, mid + 0.018, mid + 0.042, 0.196, silver, 0.17);
      }
    }
    for (let i = 0; i <= 3; i++) {
      const x = i * pitch;
      wall.band(x - halfPost, x + halfPost, head, cap, upper ? 0.49 : 0.24, upper ? lintel : FRONTAGE.patina);
      if (upper && i > 0 && i < 3) wall.panel(x - 0.044, x + 0.044, head + 0.21, cap - 0.21, bronze, 0.5);
    }
  }
  band(0.32, w - 0.32, 11.71, 11.92, 0.22, lintel, -0.36);
  band(0.44, w - 0.44, 11.92, top, 0.02, masonry[2], -0.36);
  brickFace(brick, point(0.44, 0.02), point(w - 0.44, 0.02), top, masonry[2], 11.92, { rise: 11.92 });
  // Three diamonds under the hood and a wider pair above the shop.
  const turn = Math.atan2(ring[3][1] - ring[2][1], ring[2][0] - ring[3][0]);
  for (const [y, offsets] of [[5.59, [-0.65, 0.65]], [12.23, [-1, 0, 1]]]) {
    for (const u of offsets) {
      const [x, z] = point(centre + u * pitch, 0.064);
      stone.add(new THREE.BoxGeometry(0.232, 0.232, 0.082).rotateZ(Math.PI / 4), x, y, z, turn);
    }
  }
  shopCornice(mass, f, top);
  band(0, w, top + 0.18, top + 0.78, 0.08, masonry[2], -0.44);
  brickFace(brick, point(0, 0.08), point(w, 0.08), top + 0.78, masonry[2], top + 0.18);
  band(0, w, top + 0.78, top + 0.9, 0.23, lintel, -0.54);
}

// The pressed metal hood has a projecting drip, a recessed fascia
// and paired curved brackets at its ends. Keep the return inside the lot.
function shopCornice(mass, { band, rect, length: w }, top) {
  const { patina } = FRONTAGE;
  const bracket = (x, half, profile) => {
    const section = d => rect(x - half, x + half, d, 0);
    for (let i = 1; i < profile.length; i++) {
      const [y, a] = profile[i - 1], [next, b] = profile[i];
      mass.loft(section(a), section(b), top + y, top + next, patina, { soffit: i === 1 });
    }
  };
  band(0.07, w - 0.07, top - 0.47, top - 0.1, 0.12, slate);
  for (const end of [0.43, w - 0.43]) {
    band(end - 0.29, end + 0.29, top - 0.93, top - 0.13, 0.14, recess);
    band(end - 0.31, end + 0.31, top - 0.94, top - 0.85, 0.36, patina);
    for (const u of [-0.156, 0.156]) {
      bracket(end + u, 0.078, [[-0.85, 0.28], [-0.61, 0.32], [-0.43, 0.43], [-0.27, 0.63], [-0.18, 0.86]]);
    }
    band(end - 0.32, end + 0.32, top - 0.18, top - 0.1, 0.9, patina);
  }
  for (let j = 1; j <= 9; j++) {
    bracket(0.43 + j * (w - 0.86) / 10, 0.061, [[-0.37, 0.24], [-0.26, 0.62], [-0.1, 0.74]]);
  }
  band(0.07, w - 0.07, top - 0.1, top - 0.02, 0.93, patina, -0.34);
  band(0.1, w - 0.1, top - 0.02, top + 0.16, 0.85, slate, -0.34);
  band(0.14, w - 0.14, top + 0.016, top + 0.126, 0.876, patina, 0.84);
  mass.loft(rect(0.09, w - 0.09, 0.87, -0.34), rect(0, w, 1.02, -0.34),
    top + 0.16, top + 0.29, patina, { cap: true, soffit: true });
  band(0, w, top + 0.29, top + 0.34, 1.04, patina, -0.34);
}

// The paired shops share one survey outline. The brick corner across
// the lane rises a storey above the neighbouring Moderne storefront.
// Step each roof down at the kitchen or workshop, inside the party walls.
function diningRow({ mass, brick, glass }, { ring, id }, panes, decks) {
  const pair = id === 408624608, print = id === 407402127;
  const i = pair ? 3 : 1;
  const front = face(mass, ring[i], ring[i + 1]);
  const { length: w, band, point, panel } = front;
  const tone = print ? masonry[4] : pair ? masonry[0] : masonry[2];
  const level = print ? 4.96 : pair ? 5.48 : 8.64;
  const low = print ? 4.18 : pair ? 4.51 : 4.72;
  const back = 1.46;
  // Interpolate along the two actual sides. On the north side of the
  // paired lot the party wall jogs twice before it reaches the alley.
  const cut = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
  const fraction = print ? 0.42 : pair ? 0.58 : 0.64;
  const north = pair ? cut(ring[2], ring[1], 0.56) : cut(ring[1], ring[0], fraction);
  const south = cut(ring[i + 1], ring[i + 2], fraction);
  const yard = [north, south, ...ring.slice(i + 2), ...ring.slice(0, pair ? 2 : 1)];
  brickBlock(mass, brick, yard, low, masonry[1], 0);
  roofSheets(decks, yard, low + 0.024, 0, 0.8);
  // Retain the low screened plant behind the roof step, clear of
  // the street parapet and the narrow brick return along the lane.
  if (!print) plantScreen(mass, decks, front.rect(1.7, 5.58, -22.4, -28.42), low, 1.36);
  const line = pair ? cut(north, south, 0.5) : south;
  const bays = pair ? 2 : 1;
  for (let j = 0; j < bays; j++) {
    const l = j * w / bays, r = (j + 1) * w / bays;
    const top = level + (j ? 0.52 : 0);
    const lot = [point(l, -back), point(r, -back), j ? south : line, j ? line : north];
    if (pair && !j) lot.push(ring[2]);
    brickBlock(mass, brick, lot, top, tone, 0);
    roofSheets(decks, lot, top + 0.024, 0, j ? 1.08 : 0.93);
    // A raised parapet above the display turns along the sides of
    // each roof. Close the shorter back parapet over the service wing.
    const cap = print ? silver : lintel;
    const head = top + (print ? 0.31 : 0.66);
    around(mass, lot, (side, k) => {
      if (!k) return;
      const h = k === 2 ? top + 0.24 : head;
      side.band(0, side.length, top, h, 0, tone, -0.29);
      side.band(0, side.length, h, h + 0.12, 0.035, cap, -0.34);
    });

    // Fold the glass back to the door instead of painting the door on
    // the front plane. Keep the angled glass and plinth behind the piers.
    const pier = print ? 0.28 : 0.48;
    const mid = (l + r) / 2 + (print ? 0.94 : 0);
    const entry = face(mass, point(mid - 1.02, -back), point(mid + 1.02, -back));
    lights(panes, entry, 0, 2.04, 0.06, 2.74, 2, bronze);
    lights(panes, entry, 0, 2.04, 2.74, 3.86, 2, bronze, 2);
    for (const dir of [-1, 1]) {
      const jamb = dir < 0 ? l + pier : r - pier;
      const corner = mid + dir * 1.57;
      const hinge = mid + dir * 1.02;
      const wall = [point(jamb, -0.32), point(corner, -0.32), point(hinge, -back), point(jamb, -back)];
      if (dir > 0) wall.reverse();
      mass.block(wall, { top: 3.86, tone: recess, edges: false });
      for (const k of dir < 0 ? [0, 1] : [1, 2]) {
        const f = face(mass, wall[k], wall[k + 1]);
        display(glass, f, f.length / 2, f.length, false);
      }
      band(corner - 0.08, corner + 0.08, 0, 3.86, -0.1, bronze, -0.38);
      const start = dir < 0 ? l : r - pier;
      band(start, start + pier, 0, 3.86, 0, print ? slate : tone, -back);
      if (!print) brickFace(brick, point(start), point(start + pier), 3.86, tone, 0, { offset: start });
      band(start, start + pier, 0, 0.46, 0.055, cap, -0.19);
    }
    band(l, r, 3.86, head, 0, print ? slate : tone, -back);
    band(l, r, head, head + 0.12, 0.21, cap, -back);
    band(l + pier, r - pier, 3.76, 3.86, -0.09, bronze, -back);
    if (print) {
      // Continuous dark glass fascia over the silver-edged blade.
      lights(panes, front, l, r, 3.86, head, 8, slate, 3);
      band(l, r, 3.43, 3.78, 1.27, slate, -back);
      band(l, r, 3.78, 3.89, 1.31, silver, -back);
      continue;
    }
    brickFace(brick, point(l), point(r), head, tone, 3.86, { rise: 3.86 });
    band(l, r, 3.86, 4.04, 0.26, cornice);
    band(l, r, top - 0.16, top, 0.22, lintel);
    if (pair) {
      // Inset brick panels and two different lintel heights separate
      // the shop fronts without adding an upper floor.
      for (const a of [l, r - pier]) {
        band(a, a + pier, 4.04, head, 0.14, tone);
        brickFace(brick, point(a, 0.14), point(a + pier, 0.14), head, tone, 4.04, { rise: 4.04, offset: a });
      }
      band(l + pier, r - pier, 4.17, top - 0.3, 0.055, bronze);
      brickFace(brick, point(l + 0.62, 0.06), point(r - 0.62, 0.06), top - 0.41,
        masonry[2], 4.28, { rise: 4.28 });
      if (j) canopy(mass, front, l + 0.14, r - 0.14, 3.04, 3.92, 1.38, FRONTAGE.awnings[1]);
      else {
        band(l, r, 3.67, 3.86, 0.81, bronze, -back);
        band(l + pier, r - pier, 2.79, 3.67, 0, bronze, -0.36);
        lights(panes, front, l + pier, r - pier, 2.81, 3.67, 12, bronze, 1);
      }
    } else {
      canopy(mass, front, l + 0.14, r - 0.14, 3.12, 3.88, 1.24, slate);
      band(l, r, 4.12, 4.49, 0.13, masonry[1]);
      for (const x of [mid - 2.29, mid, mid + 2.29]) {
        lights(panes, front, x - 0.9, x + 0.9, 4.86, 7.64, 3, bronze);
        panel(x - 0.9, x + 0.9, 6.79, 6.88, bronze, 0.09);
        band(x - 1, x + 1, 4.71, 4.86, 0.23, lintel);
        band(x - 1, x + 1, 7.64, 7.92, 0.15, precast);
      }
    }
  }
  if (print) return;

  // Return the window rhythm around the corner. The high brick piers
  // stop at the roof step, leaving the delivery doors on the low wing.
  const side = pair ? face(mass, point(w, -back), south) : face(mass, north, point(0, -back));
  const rear = pair ? face(mass, south, ring[5]) : face(mass, ring[0], north);
  const top = level + (pair ? 0.52 : 0);
  const n = pair ? 4 : 5, pitch = side.length / n;
  // Wrap the exposed jamb and parapet back to the inset shop wall.
  const turn = pair ? face(mass, point(w), point(w, -back)) : face(mass, point(0, -back), point(0));
  brickFace(brick, turn.point(0), turn.point(back), top + 0.66, tone, 0, { offset: w });
  turn.band(0, back, top - 0.16, top, 0.19, lintel);
  side.band(0, side.length, top - 0.16, top, 0.19, lintel);
  brickFace(brick, side.point(0), side.point(side.length), top + 0.66, tone, top, { rise: top });
  for (let k = 0; k < n; k++) {
    const x = pitch * (k + 0.5);
    if (!pair) windowBay(side, x, 1.86, 4.86, 2.78, k);
    windowBay(side, x, 2.61, 1.77, 1.54, k, 0, 3);
    if (k) {
      const a = pitch * k;
      side.band(a - 0.19, a + 0.19, 0, top - 0.16, 0.11, tone);
      brickFace(brick, side.point(a - 0.19, 0.11), side.point(a + 0.19, 0.11), top - 0.16, tone, 0, { offset: a });
    }
  }
  const door = pair ? rear.length - 2.35 : 2.35;
  rear.band(0, rear.length, low, low + 0.26, 0.05, tone, -0.28);
  rear.band(0, rear.length, low + 0.26, low + 0.39, 0.13, cornice, -0.35);
  rear.panel(door - 1.22, door + 1.22, 0, 3.2, slate, 0.06, windows[1]);
  rear.band(door - 1.42, door + 1.42, 3.23, 3.46, 0.54, bronze);
  for (const d of [4, 7.4]) windowBay(rear, door + (pair ? -d : d), 2.24, 2.09, 1.27, 2, 0, 3);
}

// Two shallow shop roofs step down into the loading court. The split
// follows the dogleg in the shared wall, so both shops meet at the jog.
function lowShops({ mass, brick, glass }, { id, ring, top }, panes, decks) {
  const wide = id === 407402124, i = wide ? 0 : 3;
  const f = face(mass, ring[i], ring[i + 1]);
  const { length: w, point, band } = f;
  const [a, b] = wide ? [ring.at(-1), ring[0]] : [ring[5], ring[4]];
  const t = (ring[2][0] - a[0]) / (b[0] - a[0]);
  const split = [ring[2][0], a[1] + t * (b[1] - a[1])];
  const wing = wide ? [...ring.slice(2), split] : [...ring.slice(0, 3), split, ...ring.slice(5)];
  const back = wide ? 1.56 : 1.18;
  const front = [point(0, -back), point(w, -back), ...(wide ? [ring[2], split] : [split, ring[2]])];
  const tone = wide ? masonry[2] : slate;
  const low = top - (wide ? 1.04 : 0.72);
  brickBlock(mass, brick, wing, low, masonry[1], wide ? wing.length - 1 : 2);
  brickBlock(mass, brick, front, top, tone, 0);
  roofSheets(decks, wing, low + 0.02, 0);
  roofSheets(decks, front, top + 0.02, 0, 1.08);

  // Splay the display returns into a single recessed entrance. The
  // narrow storefront has its door to one side of the display.
  const pier = wide ? 0.52 : 0.33;
  const door = wide ? w / 2 : w - pier - 1.07;
  const left = door - 1.07, right = door + 1.07;
  displayWing(mass, glass, f, pier, left, back);
  if (wide) displayWing(mass, glass, f, w - pier, right, back);
  const entry = face(mass, point(left, -back), point(right, -back));
  entry.band(0, entry.length, 0, 3.89, 0.03, tires);
  lights(panes, entry, 0, entry.length, 0.18, 2.81, 2, bronze);
  lights(panes, entry, 0, entry.length, 2.81, 3.84, 2, bronze, 2);
  for (const x of [0.96, 1.18]) entry.band(x - 0.025, x + 0.025, 0.86, 1.63, 0.16, silver);
  for (const l of [0, w - pier]) {
    band(l, l + pier, 0, 3.86, 0, tone, -back);
    brickFace(brick, point(l), point(l + pier), 3.86, tone, 0, { offset: l });
    band(l, l + pier, 0, 0.46, 0.04, wide ? cornice : bronze, -0.34);
  }
  band(0, w, 3.86, top + 0.28, 0, tone, -back);
  brickFace(brick, point(0), point(w), top + 0.28, tone, 3.86, { rise: 3.86 });
  const cap = (l, r) => band(l, r, top + 0.28, top + 0.43, 0.14, wide ? lintel : silver, -back);
  if (wide) {
    cap(0, left - 0.6);
    cap(right + 0.6, w);
    band(left - 0.6, right + 0.6, top + 0.28, top + 0.43, -0.67, cornice, -back);
  } else cap(0, w);
  for (const l of [0, w - 0.26]) {
    band(l, l + 0.26, top, top + 0.28, -back, tone, -15.96);
    band(l, l + 0.26, top + 0.28, top + 0.43, -back, cornice, -15.96);
  }
  if (wide) {
    // A raised centre over paired banks of steel-framed clerestories.
    band(0, w, 3.82, 4.09, 0.34, lintel, -back);
    for (const l of [pier, door + 0.26]) {
      const r = l + door - pier - 0.26;
      lights(panes, f, l, r, 4.14, 5.56, 5, slate, 1);
      band(l - 0.09, r + 0.09, 5.56, 5.73, 0.17, precast);
    }
    band(0, w, 5.94, 6.07, 0.19, cornice);
    band(left - 0.6, right + 0.6, 6.07, top + 0.91, 0.15, tone, -0.67);
    brickFace(brick, point(left - 0.6, 0.15), point(right + 0.6, 0.15), top + 0.91, tone, 6.07);
    band(left - 0.72, right + 0.72, top + 0.91, top + 1.06, 0.28, lintel, -0.78);
  } else {
    canopy(mass, f, pier, w - pier, 3.14, 3.99, 1.16, slate);
    band(0, w, top - 0.11, top + 0.02, 0.21, bronze);
  }
  if (wide) {
    // The low rear wing closes the view down the Charlotte service
    // lane. Return its parapet over the loading doors and side lights.
    const rear = face(mass, ring[7], ring[8]);
    const side = face(mass, ring[8], ring[9]);
    const w = rear.length;
    for (const wall of [rear, side]) {
      wall.band(0, wall.length, 0, 0.37, 0.11, cornice);
      wall.band(0, wall.length, low - 0.21, low + 0.48, 0.1, masonry[2], -0.42);
      wall.band(-0.21, wall.length + 0.21, low + 0.48, low + 0.65, 0.23, precast, -0.48);
    }
    shopWindows(rear, 1.93, 2.78, true);
    rear.band(3.84, w - 0.49, 0, 4.32, 0.12, bronze);
    for (let j = 0; j < 9; j++) {
      const y = 0.12 + j * 0.45;
      rear.panel(4, w - 0.65, y, y + 0.4, slate, 0.15, j === 5 ? sky : windows[1]);
    }
    rear.band(0.21, w - 0.16, 4.16, 4.49, 1.29, slate);
    for (const x of [1.94, 5.48]) windowBay(side, x, 2.64, 1.18, 2.14, 2, 0, 3);
  }
}

// The narrow service annex drops below the auditorium at Greens Court.
// Leave the lane wall unbroken at the tight bend, with loading doors
// on the wider return and a higher brick stage house over the stalls.
function stageHouse({ mass, brick }, ring, f, top, decks) {
  const annex = [ring[0], ...ring.slice(5)];
  const hall = ring.slice(0, 6);
  const low = 7.32;
  brickBlock(mass, brick, annex, low, masonry[2], 0);
  roofSheets(decks, annex, low + 0.02, 1);
  roofSheets(decks, hall, top + 0.02, 1, 1.06);
  around(mass, annex, (side, i) => {
    if (!i) return;
    const { band, panel, length: w } = side;
    band(0, w, low, low + 0.29, 0.04, masonry[2], -0.31);
    band(0, w, low + 0.29, low + 0.41, 0.09, lintel, -0.35);
    if (w < 4) return;
    const n = Math.floor(w / 2.15);
    for (let k = 0; k < n; k++) windowBay(side, (k + 0.5) * w / n, 1.56, 4.69, 1.45, k);
    if (i === 1) {
      band(1.18, w - 1.18, 0.02, 3.68, 0.08, slate);
      for (let y = 0.47; y < 3.68; y += 0.42) panel(1.18, w - 1.18, y, y + 0.055, windows[0], 0.11);
      band(0.93, w - 0.93, 3.68, 3.94, 0.56, precast);
    }
  });
  around(mass, hall, ({ point, length: w, band }, i) => {
    if (i === 1 || i === 2) return;
    brickFace(brick, point(0), point(w), top, masonry[1]);
    band(0, w, top, top + 0.42, 0.07, masonry[2], -0.31);
    band(0, w, top + 0.42, top + 0.54, 0.12, lintel, -0.39);
  });
  const stage = f.rect(0.86, f.length - 0.86, -32.2, -44.2);
  const head = top + 3.52;
  mass.block(stage, { base: top, top: head, tone: masonry[1] });
  around(mass, stage, ({ length: w, point, band, panel }) => {
    brickFace(brick, point(0), point(w), head, masonry[1], top);
    for (let i = 0; i <= 3; i++) {
      const x = (w - 0.52) * i / 3;
      band(x, x + 0.52, top, head, 0.21, masonry[2]);
      if (i < 3) panel(x + 0.93, x + (w - 0.52) / 3 - 0.39, head - 1.25, head - 0.57, slate, 0.05);
    }
    band(-0.24, w + 0.24, head - 0.13, head + 0.11, 0.26, lintel, -0.33);
  });
  roofSheets(decks, stage, head + 0.02, 0);
  plantScreen(mass, decks, f.rect(3.2, 8.47, -18, -24.5), top, 1.34);
}

// Granby Theater. The three bays sit behind the four stone piers.
// Cut the centre right back to the doors under the projecting marquee.
function theatre(granby, { ring, top }, panes, decks, limestone) {
  const { mass, stone } = granby;
  const f = face(mass, ring[1], ring[2]);
  const { point, band, panel, length: w } = f;
  const c = w / 2, half = 2.91, l = c - half, r = c + half;
  const turn = Math.atan2(ring[2][1] - ring[1][1], ring[1][0] - ring[2][0]);
  const put = (batch, g, x, y, depth) => {
    const [u, v] = point(x, depth);
    batch.add(g, u, y, v, turn);
  };
  // Splay both stone cheeks inward to a bronze-framed entrance.
  // Close the notch above the transom so the roof covers the lobby.
  const inset = -0.39, back = -3.14, reveal = 0.58;
  const cut = [point(0, inset), point(l, inset), point(l + reveal, back),
    point(r - reveal, back), point(r, inset), point(w, inset)];
  mass.block([ring[0], ...cut, ...ring.slice(3, 6)], { top, tone: precast, roof: roofs[1], edges: false });
  const entry = face(mass, cut[2], cut[3]);
  for (const i of [1, 3]) {
    const cheek = face(mass, cut[i], cut[i + 1]);
    brickFace(limestone, cut[i], cut[i + 1], 3.24, lintel, 0, { scale: 5 });
    cheek.band(0, cheek.length, 0, 0.36, 0.07, slate);
    cheek.band(0, cheek.length, 3.14, 3.29, 0.13, bronze);
    // Empty bronze cases on the two returns, clear of the doors.
    const mid = cheek.length / 2;
    cheek.band(mid - 0.52, mid + 0.52, 0.76, 2.49, 0.113, bronze);
    cheek.panel(mid - 0.481, mid + 0.481, 0.802, 2.45, shop, 0.121);
    panes.panel(cheek.point(mid - 0.46), cheek.point(mid + 0.46), 0.824, 2.426, tires, 0.129, recess);
  }
  theatreDoors(panes, entry);
  mass.block(cut.slice(1, 5).reverse(), { base: 3.42, top, tone: recess, soffit: true, edges: false });
  band(l, r, 3.23, 4.21, 0.09, lintel, inset);
  brickFace(limestone, point(l, 0.09), point(r, 0.09), 4.21, lintel, 3.23, { scale: 6 });
  band(l, r, 3.18, 3.26, 0.17, bronze, inset);
  // Recessed steel lights in two deep, pale stone surrounds.
  for (const start of [0.78, r + 0.78]) {
    const end = start + l - 1.56;
    const wall = face(mass, point(start, inset), point(end, inset));
    const pitch = wall.length / 3;
    lights(panes, wall, 0, wall.length, 0.31, 2.56, 3, lintel, 2);
    // A clear pane under each six-light transom. The upper sashes
    // have twelve lights apiece, divided by a heavier meeting rail.
    lights(panes, wall, 0, wall.length, 2.67, 3.36, 3, lintel, 1);
    lights(panes, wall, 0, wall.length, 3.36, 4.19, 9, lintel, 1);
    lights(panes, wall, 0, wall.length, 5.19, 7.13, 9, lintel, 1);
    for (const h of [3.36, 3.775, 5.675, 6.16, 6.645]) {
      const rail = h === 3.36 || h === 6.16 ? 0.043 : 0.018;
      wall.band(0, wall.length, h - rail, h + rail, 0.12, lintel);
    }
    for (const x of [0, wall.length - 0.084]) wall.band(x, x + 0.084, 0.31, 7.13, 0.21, lintel);
    for (const x of [pitch, 2 * pitch]) wall.band(x - 0.07, x + 0.07, 0.31, 7.13, 0.19, lintel);
    for (const [base, head] of [[0, 0.31], [2.56, 2.67], [4.19, 5.19], [7.13, 7.92]]) {
      band(start, end, base, head, -0.07, lintel, inset);
      brickFace(limestone, point(start, -0.07), point(end, -0.07), head, lintel, base, { scale: 6 });
      band(start, end, head - 0.1, head, 0.08, precast, -0.1);
    }
    for (const y of [7.2, 7.71]) band(start, end, y, y + 0.054, 0.02, lintel, -0.08);
    for (const a of [start, end - 0.05]) band(a, a + 0.05, 7.25, 7.71, 0.02, lintel, -0.08);
  }
  for (const x of [0.39, l - 0.39, r + 0.39, w - 0.39]) {
    band(x - 0.39, x + 0.39, 0, 7.39, 0.12, cornice, inset);
    brickFace(limestone, point(x - 0.39, 0.12), point(x + 0.39, 0.12), 7.39, lintel, 0, { scale: 6 });
    band(x - 0.39, x + 0.39, 0, 0.52, 0.21, precast);
    theatrePier(granby, f, put, x, x < 1 || x > w - 1);
    for (const s of [-1, 1]) {
      band(x + s * 0.31 - 0.046, x + s * 0.31 + 0.046, 0.52, 7.27, 0.2, lintel);
    }
  }

  // Cut the arch out of the spandrel. Its curved soffit runs back
  // to the recessed fanlight, visible over the wings of the canopy.
  const spandrel = new THREE.Shape();
  spandrel.moveTo(-half, 0);
  spandrel.lineTo(-half, 2.7);
  spandrel.lineTo(half, 2.7);
  spandrel.lineTo(half, 0);
  spandrel.absellipse(0, 0, 2.54, 2.07, 0, Math.PI, false);
  spandrel.closePath();
  const radius = 2.18;
  for (const x of [-radius, radius]) {
    const oculus = new THREE.Path();
    oculus.absarc(x, 1.81, 0.34, 0, Math.PI * 2, false);
    spandrel.holes.push(oculus);
    put(stone, new THREE.TorusGeometry(0.38, 0.075, 6, 24), c + x, 7.03, 0.13);
    panel(c + x - 0.36, c + x + 0.36, 6.67, 7.39, slate, -0.05);
  }
  const fanlight = face(mass, point(l, inset), point(r, inset));
  lights(panes, fanlight, 0, fanlight.length, 4.22, 7.52, 7, bronze);
  put(stone, new THREE.ExtrudeGeometry(spandrel, { depth: 0.45, bevelEnabled: false }), c, 5.22, inset);
  put(stone, new THREE.TorusGeometry(2.54, 0.14, 8, 36, Math.PI).scale(1, 2.07 / 2.54, 1), c, 5.22, 0.1);
  band(c - 0.17, c + 0.17, 7.1, 7.66, 0.31, precast, inset);
  band(0, w, 7.92, 8.21, 0.44, lintel, inset);
  band(0, w, 8.21, 8.86, 0.19, cornice, inset);
  brickFace(limestone, point(0, 0.19), point(w, 0.19), 8.86, lintel, 8.21, { scale: 6 });
  band(0, w, 8.86, 9.04, 0.43, slate, inset);
  // Fine dentils below the deeper modillions, with a continuous lip
  // casting a thin shadow over both orders.
  for (let i = 0; i < 110; i++) {
    const x = (i + 0.5) * w / 110;
    band(x - 0.044, x + 0.044, 8.86, 9.02, 0.526, lintel, 0.419);
  }
  band(0, w, 8.997, 9.052, 0.57, precast, 0.4);
  band(0, w, 9.04, 9.39, 0.39, bronze, inset);
  for (let x = 0.19; x < w; x += 0.38) band(x - 0.095, x + 0.095, 9.04, 9.39, 0.79, lintel, 0.37);
  band(0, w, 9.39, 9.61, 0.94, lintel, inset);
  band(0, w, 9.61, top + 0.42, 0.08, precast, -0.58);
  brickFace(limestone, point(0, 0.08), point(w, 0.08), top + 0.42, lintel, 9.61, { scale: 6 });
  for (const x of [0.39, l - 0.39, r + 0.39, w - 0.39]) {
    band(x - 0.39, x + 0.39, 9.61, top + 0.42, 0.19, lintel);
  }
  band(0, w, top + 0.42, top + 0.56, 0.28, lintel, -0.64);
  stageHouse(granby, ring, f, top, decks);

  marquee(granby, f, put, l, r, inset);
}
