import * as THREE from 'three';
import { theatreArch, theatreDoors, theatrePier } from './GranbyTheatre.js';
import { FRONTAGE, walnut } from '../materials.js';
import { edgeFrame } from '../frame.js';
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

// The three vertical strips over the shops also set out the doors
// and the splayed flags under the cantilever on Granby.
const shopBack = 1.94, shopInset = 0.34, loftBase = 4.17;
export function loftBays({ point, length }) {
  const pitch = length / 3;
  return [0, 1, 2].map(i => {
    const x = (i + 0.5) * pitch;
    const left = i * pitch + (i ? 0.21 : 0.76);
    const right = (i + 1) * pitch - (i === 2 ? 0.76 : 0.21);
    return { x, left, right, sill: [point(x - 1.16, -shopBack), point(x + 1.16, -shopBack)] };
  });
}

function loftShops(mass, glass, f, bays) {
  const { point, band, length: w } = f;
  const front = face(mass, point(0, -shopInset), point(w, -shopInset));
  let last = 0;
  for (const { x, left, right, sill } of bays) {
    band(last, left, 0, 3.8, -0.54, slate, -shopBack);
    last = right;
    displayWing(mass, glass, front, left, x - 1.16, shopBack - shopInset, 0.58);
    displayWing(mass, glass, front, right, x + 1.16, shopBack - shopInset, 0.58);
    const entry = face(mass, ...sill);
    const mid = entry.length / 2;
    for (const l of [0, mid]) {
      entry.panel(l + 0.06, l + mid - 0.06, 0.21, 2.6, tires, 0.09, windows[0]);
      entry.band(l, l + mid, 0.04, 0.21, 0.13, slate);
      entry.band(l, l + 0.06, 0, 2.67, 0.14, silver);
    }
    entry.band(entry.length - 0.06, entry.length, 0, 2.67, 0.14, silver);
    for (const x of [mid - 0.16, mid + 0.16]) entry.band(x - 0.03, x + 0.03, 0.9, 1.54, 0.18, silver);
    entry.band(0, entry.length, 2.61, 2.74, 0.17, slate);
    entry.panel(0, entry.length, 2.74, 3.76, recess, 0.11, windows[1]);
  }
  band(last, w, 0, 3.8, -0.54, slate, -shopBack);
  // Clipped ends and a narrow dark fascia wrap the pale soffit.
  const canopyPlan = d => [point(0, d - 0.87), point(0.91, d), point(w - 0.91, d),
    point(w, d - 0.87), point(w, -shopBack), point(0, -shopBack)];
  mass.block(canopyPlan(2.28), { base: 3.8, top: 4.07, tone: lintel, soffit: true });
  mass.block(canopyPlan(2.34), { base: 4.07, top: loftBase, tone: slate, roof: roofs[1] });
}

// A narrow full-height side light sits beside the two unequal panes.
// The dark metal spandrels sit behind the silver frame at each floor.
function loftStrip(panes, { point, band }, l, r, floor, reveal) {
  const split = r - 0.56;
  const head = loftBase + 5 * floor;
  band(l, r, loftBase, head, -0.45, slate, -reveal);
  for (const x of [l + 0.045, split, r - 0.045]) {
    band(x - 0.04, x + 0.04, loftBase, head, -0.21, silver, -0.47);
  }
  for (let k = 0; k < 5; k++) {
    const y = loftBase + k * floor, high = y + floor;
    panes.panel(point(l), point(split), y + 0.06, high - 0.36, windows[k % 3], -0.38, sky);
    panes.panel(point(split), point(r), y + 0.06, high - 0.36, slate, -0.38, windows[3]);
    band(l, split, y + 0.86, y + 0.95, -0.17, silver, -0.43);
    band(l, r, high - 0.36, high, -0.19, recess, -0.46);
    for (const h of [high - 0.41, high - 0.055]) band(l, r, h, h + 0.075, -0.14, silver, -0.23);
  }
}

function moderne({ mass, glass }, { ring, top }, panes, decks, limestone) {
  const f = face(mass, ring[5], ring[6]);
  const { band, length: w } = f;
  const lower = setback(f, ring, 5, shopBack);
  const reveal = 0.61;
  const upper = setback(f, ring, 5, reveal);
  const north = face(mass, ring[3], ring[4]);
  upper[3] = north.point(0, -0.36);
  upper[4] = north.point(north.length, -0.36);
  // The diagonal footpath ends at the rear door. Pull the entire
  // ground floor wall behind the lot line here, including the jambs.
  const back = face(mass, ring[1], ring[3]);
  lower[1] = back.point(0, -1.46);
  lower[2] = back.point(face(mass, ring[1], ring[2]).length, -1.46);
  lower[3] = back.point(back.length, -1.46);
  mass.block(lower, { top: 3.8, tone: bronze, edges: false });
  mass.block(upper, { base: 3.8, top, tone: cornice, roof: roofs[1], soffit: true });
  const bays = loftBays(f), head = top - 1.52, floor = (head - loftBase) / 5;
  loftShops(mass, glass, f, bays);
  // Cut the slots out of one uninterrupted field of limestone. Carry
  // the same courses across the solid head and down both reveals.
  const stone = (l, r, bottom, high) => {
    band(l, r, bottom, high, 0.12, precast, -reveal);
    const outline = f.rect(l, r, 0.12, -reveal);
    for (const i of [3, 0, 1]) {
      const offset = i === 3 ? l - reveal - 0.12 : i === 0 ? l : r;
      brickFace(limestone, outline[i], outline[(i + 1) % 4], high, lintel, bottom,
        { offset, scale: 6, rise: bottom });
    }
  };
  let start = 0;
  for (const { x } of bays) {
    stone(start, x - 1.21, loftBase, head);
    loftStrip(panes, f, x - 1.21, x + 1.21, floor, reveal);
    start = x + 1.21;
  }
  stone(start, w, loftBase, head);
  stone(0, w, head, top + 0.46);
  band(0, w, top + 0.46, top + 0.56, 0.18, silver, -0.81);
  loftReturn(panes, limestone, north, floor, top);
  loftWalls(mass, limestone, panes, ring, lower, floor, top);
  roofSheets(decks, upper, top + 0.02, 3, 1.16);
  // The lift and the lower screened plant step down towards the alley.
  const lift = f.rect(3.12, 9.42, -22.6, -29.5);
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

// Above the auditorium the cool party wall has punched pairs of
// horizontal lights. Keep the street end solid behind the front pier.
function loftReturn(panes, limestone, f, floor, top) {
  const { point, band, length: w } = f;
  const panel = (a, b, low, high) => {
    band(a, b, low, high, 0, silver, -0.36);
    brickFace(limestone, point(a), point(b), high, FRONTAGE.exchangeStone, low,
      { scale: 7, offset: a, rise: low });
  };
  const pitch = (w - 5.6) / 5;
  let bottom = 10.5;
  for (let k = 2; k < 5; k++) {
    const y = loftBase + k * floor, sill = y + 1.16, head = y + 2.92;
    panel(0, w, bottom, sill);
    let start = 0;
    for (let j = 0; j < 5; j++) {
      const x = (j + 0.5) * pitch;
      panel(start, x - 1.55, sill, head);
      panes.panel(point(x - 1.55), point(x + 1.55), sill, head, windows[2], -0.29, windows[3]);
      band(x - 0.05, x + 0.05, sill, head, -0.1, silver, -0.32);
      band(x - 1.58, x + 1.58, sill - 0.08, sill, 0.08, lintel, -0.33);
      start = x + 1.55;
    }
    panel(start, w, sill, head);
    bottom = head;
  }
  panel(0, w, bottom, top + 0.46);
  band(0, w, top + 0.46, top + 0.56, 0.12, silver, -0.46);
}

function loftWalls(mass, limestone, panes, ring, lower, floor, top) {
  // The south face is only exposed over the apartments and light well.
  for (const [a, b, bottom, count] of [[7, 0, 18.6, 2], [0, 1, 3.8, 3], [1, 3, 3.8, 3]]) {
    const f = face(mass, ring[a], ring[b]);
    const { length: w, band } = f;
    const rear = a === 1;
    brickFace(limestone, ring[a], ring[b], top, lintel, bottom, { scale: 7, rise: bottom });
    const pitch = w / count;
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * pitch;
      if (j) band(j * pitch - 0.05, j * pitch + 0.05, bottom, top, 0.09, cornice);
      for (let k = 0; k < 5; k++) {
        const y = loftBase + k * floor;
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
function narrowFront({ mass, brick, glass }, building, panes, decks) {
  const { ring, top } = building;
  const { centre, back, half } = rowEntry(building);
  const north = face(mass, ring[1], ring[2]), south = face(mass, ring[4], ring[5]);
  const a = north.point(north.length - 18.4), b = south.point(17.53);
  const f = face(mass, ring[2], ring[3]);
  const { band, point, length: w } = f;
  // The tall street range stands above a much lower lane wing.
  // Carry the glass-block mezzanine in front of the first floor.
  const low = 8.72, jamb = 0.36;
  const brickTone = bronze;
  const crown = top + 0.86;
  const front = [a, ...ring.slice(2, 5), b], rear = [ring[0], ring[1], a, b, ring[5]];
  const recessWall = (depth, l) => [a, ring[2], point(l), point(l, -depth),
    point(w - l, -depth), point(w - l), ring[3], ring[4], b];
  mass.block(recessWall(back, jamb), { top: 3.85, tone: brickTone, edges: false });
  // Step the masonry in behind the lower steel window and bring the
  // stone triplet forward under the cornice. Return each brick cheek.
  for (const [base, head, depth, pier] of [[3.85, 9.34, 0.67, 0.41], [9.34, crown, 0.39, 0.52]]) {
    const outline = recessWall(depth, pier);
    mass.block(outline, { base, top: head, tone: brickTone, edges: false, soffit: true });
    for (const i of [1, 2, 4, 5]) {
      brickFace(brick, outline[i], outline[i + 1], head, brickTone, base, { rise: base });
    }
  }
  brickFace(brick, a, ring[2], crown, brickTone);
  brickFace(brick, b, a, crown, brickTone);
  brickFace(brick, ring[4], b, crown, brickTone);
  brickBlock(mass, brick, rear, low, masonry[1], 2);
  roofSheets(decks, front, crown + 0.02, 0);
  roofSheets(decks, rear, low + 0.02, 0, 1.09);
  for (const [start, end, height, n] of [[ring[0], a, low, 6], [a, ring[2], crown, 4], [b, a, crown, 1]]) {
    const side = face(mass, start, end);
    const pitch = side.length / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      if (n > 1) side.band(j * pitch, j * pitch + 0.38, 5.35, height, 0.25, brickTone);
      if (height === crown) windowBay(side, x, 2.18, 9.92, 2.56, j);
      if (n > 1) windowBay(side, x, 2.18, 6.39, 1.46, j);
    }
    side.band(0, side.length, height, height + 0.31, 0.12, brickTone, -0.22);
    side.band(0, side.length, height + 0.31, height + 0.43, 0.21, lintel, -0.29);
  }
  const lane = face(mass, ring[5], ring[0]);
  display(glass, lane, lane.length / 2, 4.37, true);
  windowBay(lane, lane.length / 2, 3.81, 5.13, 2.27, 1, 0, 4);
  // Splayed shop windows and a continuous glass-block transom.
  const door = face(mass, point(centre - half, -back), point(centre + half, -back));
  lights(panes, door, 0, door.length, 0.06, 2.81, 2, bronze);
  lights(panes, door, 0, door.length, 2.81, 3.85, 2, bronze);
  for (const side of [-1, 1]) {
    const end = side < 0 ? jamb : w - jamb;
    displayWing(mass, glass, f, end, centre + side * half, back, 0.61);
    door.band(1.01 + side * 0.13, 1.07 + side * 0.13, 0.86, 1.67, 0.16, silver);
    const l = side < 0 ? 0 : w - jamb;
    brickFace(brick, point(l), point(l + jamb), 3.85, brickTone, 0, { offset: l });
  }
  // The glass blocks run across the full storefront above the splayed
  // displays. Keep their reveal separate from the steel sash behind it.
  band(0, w, 3.55, 3.85, 0.14, bronze, -back);
  band(0, w, 3.85, 4.03, 0.24, lintel, -0.67);
  const blocks = face(mass, point(0.41, -0.23), point(w - 0.41, -0.23));
  band(0.41, w - 0.41, 4.03, 5.57, -0.23, recess, -0.67);
  lights(panes, blocks, 0, blocks.length, 4.03, 5.57, 24, silver);
  for (let i = 1; i < 6; i++) {
    const y = 4.03 + i * 1.54 / 6;
    blocks.panel(0, blocks.length, y, y + 0.035, silver, 0.085);
  }
  for (const x of [0.41, centre, w - 0.41]) band(x - 0.046, x + 0.046, 4.03, 5.57, 0.04, bronze, -0.24);

  const spandrel = (base, head, depth) => {
    band(0.41, w - 0.41, base, head, 0.02, brickTone, -depth);
    brickFace(brick, point(0.41, 0.02), point(w - 0.41, 0.02), head, brickTone, base, { rise: base });
  };
  spandrel(5.57, 6.38, 0.67);
  spandrel(8.99, 9.8, 0.67);
  spandrel(12.52, crown, 0.39);
  for (const y of [5.57, 6.29, 9.01, 9.74, 12.48]) {
    band(0, w, y - 0.1, y + 0.09, 0.19, lintel, -0.69);
  }
  for (const [sill, head, inset, jamb, frame] of [
    [6.38, 8.99, 0.61, 0.41, bronze], [9.8, 12.52, 0.34, 0.52, lintel],
  ]) {
    const bay = face(mass, point(jamb, -inset), point(w - jamb, -inset));
    const pitch = bay.length / 3, half = frame === bronze ? 0.04 : 0.105;
    lights(panes, bay, 0, bay.length, sill, head, 3, frame, 2);
    for (let j = 0; j <= 3; j++) {
      const t = j * pitch;
      bay.band(t - half, t + half, sill, head, inset + 0.045, frame);
    }
    for (const fraction of [0.49, 0.77]) {
      const y = sill + (head - sill) * fraction;
      bay.band(0, bay.length, y, y + 0.061, 0.14, frame);
    }
  }

  // The deep metal hood wraps both corners above a corbel at
  // either jamb. Fold its soffit up to the projecting drip edge.
  band(0, w, crown - 0.68, crown - 0.31, 0.29, bronze);
  for (const x of [0.28, w - 0.28]) {
    mass.loft(f.rect(x - 0.16, x + 0.16, 0.26, -0.08),
      f.rect(x - 0.16, x + 0.16, 1.08, -0.08), crown - 1.31, crown - 0.35, slate, { soffit: true });
  }
  mass.loft(f.rect(0, w, 0.47, -0.36), f.rect(-0.06, w + 0.06, 1.18, -0.42),
    crown - 0.41, crown - 0.09, slate, { soffit: true });
  band(-0.09, w + 0.09, crown - 0.09, crown + 0.17, 1.27, FRONTAGE.paint[2], -0.65);
  band(-0.13, w + 0.13, crown + 0.17, crown + 0.24, 1.34, silver, -0.68);
  band(0, w, crown + 0.24, crown + 0.82, 0.08, brickTone, -0.44);
  brickFace(brick, point(0, 0.08), point(w, 0.08), crown + 0.82, brickTone, crown + 0.24);
  band(0, w, crown + 0.82, crown + 0.96, 0.23, lintel, -0.54);
}

// The paired shops share one survey outline. The brick corner across
// the lane rises a storey above the neighbouring Moderne storefront.
// Step each roof down at the kitchen or workshop, inside the party walls.
function diningRow({ mass, brick, glass }, building, panes, decks) {
  const { ring, id } = building;
  const pair = id === 408624608, print = id === 407402127;
  const i = pair ? 3 : 1;
  const front = face(mass, ring[i], ring[i + 1]);
  const { length: w, band, point, panel } = front;
  const tone = print ? masonry[4] : pair ? masonry[0] : masonry[2];
  const level = print ? 4.96 : pair ? 5.48 : 8.64;
  const low = print ? 4.18 : pair ? 4.51 : 4.72;
  const shop = print ? rowEntry(building) : null;
  const { back, half } = shop ?? { back: 1.46, half: 1.02 };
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
    const mid = shop?.centre ?? (l + r) / 2;
    const entry = face(mass, point(mid - half, -back), point(mid + half, -back));
    lights(panes, entry, 0, entry.length, 0.06, 2.74, 2, bronze);
    lights(panes, entry, 0, entry.length, 2.74, 3.86, 2, bronze, 2);
    for (const dir of [-1, 1]) {
      const jamb = dir < 0 ? l + pier : r - pier;
      const corner = mid + dir * 1.57;
      const hinge = mid + dir * half;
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
      // Pale enamel panels over a thin folded metal canopy. Return
      // the fascia down both jambs beside the offset entrance.
      const pitch = w / 6;
      for (let k = 0; k < 6; k++) {
        band(k * pitch + 0.012, (k + 1) * pitch - 0.012, 3.82, head, 0.095, lintel);
      }
      for (const a of [l, r - pier]) band(a, a + pier, 0.46, 3.82, 0.095, lintel);
      band(l, r, 3.47, 3.62, 1.48, slate, -back);
      band(l, r, 3.62, 3.79, 1.52, silver, -back);
      band(l, r, 3.49, 3.56, 1.5, lintel, 1.42);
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
  if (print) {
    // Two six-over-six steel windows in the low brick wall facing
    // the alley (Norfolk Architectural Review Board, August 2025).
    const rear = face(mass, ring[3], ring[0]);
    for (const x of [rear.length * 0.26, rear.length * 0.74]) {
      lights(panes, rear, x - 0.76, x + 0.76, 0.84, 3.48, 3, slate);
      for (let j = 1; j < 4; j++) {
        const y = 0.84 + j * 0.66;
        rear.band(x - 0.76, x + 0.76, y - 0.03, y + 0.03, 0.104, slate, 0.05);
      }
      rear.band(x - 0.86, x + 0.86, 0.71, 0.84, 0.19, masonry[2]);
    }
    return;
  }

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

// Carry the four door axes and their different setbacks out to the paving.
export function rowEntry({ ring, id }) {
  const [i, back, half, offset] = {
    407402127: [1, 1.46, 1.02, 0.94],
    407402124: [0, 2.08, 1.15, 0],
    407402121: [3, 1.24, 0.81, null],
    407402119: [2, 1.78, 1.04, 0],
  }[id];
  const { length, point } = edgeFrame(ring[i], ring[i + 1]);
  const centre = offset === null ? length - 0.35 - half : length / 2 + offset;
  return { centre, back, half, sill: d => point(centre - d, -back) };
}

// Broad timber doors behind splayed display glass. The upper lights
// and recessed lower panels follow the same pair of stiles on each leaf.
function timberDoors(panes, f) {
  const wood = walnut().color, pitch = f.length / 2;
  f.band(0, f.length, 0, 3.86, 0.04, bronze);
  for (let i = 0; i < 2; i++) {
    const l = i * pitch + 0.014, r = (i + 1) * pitch - 0.014;
    f.band(l, r, 0.05, 2.88, 0.087, wood, 0.04);
    panes.panel(f.point(l + 0.13), f.point(r - 0.13), 0.76, 2.73, windows[2], 0.1, sky);
    for (const a of [l, r - 0.12]) f.band(a, a + 0.12, 0.05, 2.88, 0.135, wood, 0.08);
    for (const y of [0.16, 0.63, 2.73]) f.band(l, r, y, y + 0.117, 0.132, wood, 0.08);
    f.panel(l + 0.14, r - 0.14, 0.29, 0.62, bronze, 0.091);
    const grip = i ? l + 0.067 : r - 0.067;
    f.band(grip - 0.024, grip + 0.024, 0.99, 1.62, 0.21, FRONTAGE.churchGold, 0.13);
  }
  lights(panes, f, 0, f.length, 2.91, 3.83, 4, bronze);
  f.band(0, f.length, 2.84, 2.96, 0.18, wood, 0.04);
}

// Two shallow shop roofs step down into the loading court. The split
// follows the dogleg in the shared wall, so both shops meet at the jog.
function lowShops({ mass, brick, glass }, building, panes, decks) {
  const { id, ring, top } = building;
  const wide = id === 407402124, i = wide ? 0 : 3;
  const f = face(mass, ring[i], ring[i + 1]);
  const { length: w, point, band } = f;
  const [a, b] = wide ? [ring.at(-1), ring[0]] : [ring[5], ring[4]];
  const t = (ring[2][0] - a[0]) / (b[0] - a[0]);
  const split = [ring[2][0], a[1] + t * (b[1] - a[1])];
  const wing = wide ? [...ring.slice(2), split] : [...ring.slice(0, 3), split, ...ring.slice(5)];
  const { centre: door, back, half } = rowEntry(building);
  const front = [point(0, -back), point(w, -back), ...(wide ? [ring[2], split] : [split, ring[2]])];
  const tone = wide ? masonry[0] : tires;
  const low = top - (wide ? 1.04 : 0.72);
  brickBlock(mass, brick, wing, low, masonry[1], wide ? wing.length - 1 : 2);
  brickBlock(mass, brick, front, top, tone, 0);
  roofSheets(decks, wing, low + 0.02, 0);
  roofSheets(decks, front, top + 0.02, 0, 1.08);

  // Splay the display returns into a single recessed entrance. The
  // narrow storefront has its door to one side of the display.
  const pier = wide ? 0.59 : 0.35;
  const left = door - half, right = door + half;
  displayWing(mass, glass, f, pier, left, back, wide ? 0.76 : 0.42);
  if (wide) displayWing(mass, glass, f, w - pier, right, back, 0.76);
  const entry = face(mass, point(left, -back), point(right, -back));
  if (wide) timberDoors(panes, entry);
  else {
    lights(panes, entry, 0, entry.length, 0.05, 2.77, 1, tires);
    lights(panes, entry, 0, entry.length, 2.77, 3.86, 2, tires);
    entry.band(0.11, 0.16, 0.93, 1.63, 0.15, silver);
  }

  // Cut the clerestory back into the facade. Carry the brick bond
  // round its deep end reveals and the centre pier above the doors.
  const pierFace = (l, r, base, head) => {
    band(l, r, base, head, 0, tone, -back);
    brickFace(brick, point(l), point(r), head, tone, base, { offset: l, rise: base });
  };
  const head = top + 0.28;
  for (const l of [0, w - pier]) {
    pierFace(l, l + pier, 0, head);
    band(l, l + pier, 0, 0.46, 0.04, wide ? cornice : bronze, -0.34);
  }
  const cap = wide ? lintel : slate;
  band(0, w, head, head + 0.13, 0.14, cap, -0.38);
  // Return along the surveyed party walls to the roof step. The
  // splayed lot lines diverge from an orthogonal extrusion at the rear.
  for (const side of [face(mass, front[3], point(0)), face(mass, point(w), front[2])]) {
    side.band(0, side.length, top, head, 0, tone, -0.24);
    side.band(0, side.length, head, head + 0.13, 0.03, cap, -0.29);
  }
  if (wide) {
    const sill = 4.1, high = 5.65;
    pierFace(pier, w - pier, 3.86, sill);
    pierFace(pier, w - pier, high, head);
    pierFace(door - 0.24, door + 0.24, sill, high);
    for (const [l, r] of [[pier, door - 0.24], [door + 0.24, w - pier]]) {
      const bay = face(mass, point(l, -0.44), point(r, -0.44));
      band(l, r, sill, high, -0.44, recess, -back);
      lights(panes, bay, 0, bay.length, sill, high, 5, bronze, 1);
      bay.band(0, bay.length, 5.12, 5.19, 0.13, bronze);
      brickFace(brick, point(l), point(l, -0.44), high, tone, sill, { rise: sill });
      brickFace(brick, point(r, -0.44), point(r), high, tone, sill, { rise: sill });
      band(l - 0.09, r + 0.09, high, high + 0.14, 0.12, precast, -0.46);
    }
    band(0, w, 3.8, 3.95, 0.37, bronze, -back);
    band(0, w, 3.95, sill, 0.46, lintel, -0.45);
    // The centre parapet rises over the vestibule and steps back
    // onto the flat roof. Keep the coping continuous at both shoulders.
    band(left - 0.47, right + 0.47, 5.84, head + 0.53, 0.18, tone, -0.62);
    brickFace(brick, point(left - 0.47, 0.18), point(right + 0.47, 0.18),
      head + 0.53, tone, 5.84, { rise: 5.84, offset: left - 0.47 });
    band(left - 0.56, right + 0.56, head + 0.53, head + 0.67, 0.28, lintel, -0.7);
    plantScreen(mass, decks, f.rect(1.4, 4.65, -8.4, -12.35), top, 1.18);
  } else {
    // A tall painted frieze over the steel transom, with paired
    // downlights under the horizontal cornice beside the theatre.
    pierFace(pier, w - pier, 3.86, head);
    const transom = face(mass, point(pier, -0.083), point(w - pier, -0.083));
    band(pier, w - pier, 2.82, 3.66, -0.083, tires, -0.37);
    lights(panes, transom, 0, transom.length, 2.82, 3.66, 6, tires, 3);
    band(0, w, 3.66, 3.86, 0.23, tires, -back);
    band(0, w, 3.86, 3.96, 0.3, slate);
    band(0, w, head - 0.26, head - 0.18, 0.13, slate);
    for (const x of [w * 0.26, w * 0.74]) {
      band(x - 0.033, x + 0.033, head - 0.31, head - 0.25, 0.52, tires);
      mass.loft(f.rect(x - 0.18, x + 0.18, 0.66, 0.3),
        f.rect(x - 0.05, x + 0.05, 0.53, 0.43), head - 0.44, head - 0.28, slate, { soffit: true });
    }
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
  const { mass, lamps } = granby;
  const f = face(mass, ring[1], ring[2]);
  const { point, band, length: w } = f;
  const c = w / 2, half = 2.91, l = c - half, r = c + half;
  const turn = Math.atan2(ring[2][1] - ring[1][1], ring[1][0] - ring[2][0]);
  const put = (batch, g, x, y, depth) => {
    const [u, v] = point(x, depth);
    batch.add(g, u, y, v, turn);
  };
  // Splay both stone cheeks inward to a bronze-framed entrance.
  // Close the notch above the transom so the roof covers the lobby.
  const inset = -0.54, back = -3.14, reveal = 0.58;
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
    // Opaque lower panels and a deep steel sash above each one.
    // Keep the broad outer frames proud of the small divided lights.
    for (let i = 0; i < 3; i++) {
      const a = i * pitch, b = a + pitch;
      wall.band(a, b, 0.31, 2.56, 0.16, lintel);
      wall.band(a + 0.11, b - 0.11, 0.42, 2.46, 0.18, FRONTAGE.paint[1], 0.15);
      lights(panes, wall, a, b, 2.67, 3.26, 1, bronze, i);
    }
    for (const [y, head] of [[3.26, 4.19], [5.19, 7.13]]) {
      lights(panes, wall, 0, wall.length, y, head, 9, lintel, 2);
      const rows = y < 4 ? 2 : 4;
      for (let k = 1; k < rows; k++) {
        const h = y + (head - y) * k / rows;
        wall.band(0, wall.length, h - 0.026, h + 0.026, 0.12, lintel);
      }
    }
    wall.band(0, wall.length, 3.19, 3.31, 0.19, lintel);
    for (const x of [pitch, 2 * pitch]) wall.band(x - 0.07, x + 0.07, 0.31, 7.13, 0.32, lintel);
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

  const fanlight = face(mass, point(l, inset), point(r, inset));
  lights(panes, fanlight, 0, fanlight.length, 4.22, 7.52, 7, bronze);
  theatreArch(granby, f, put, c, half, inset);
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

  // The silver drum projects beyond the two reader boards. The
  // folded wings leave a clear pocket beside the existing tree.
  const rim = d => {
    const outline = [point(l - 0.22 - d, 1.14 + d)];
    for (let i = -6; i <= 6; i++) {
      const a = i * Math.PI / 16;
      outline.push(point(c + (0.71 + d) * Math.sin(a), 3.09 + (0.71 + d) * Math.cos(a)));
    }
    return [...outline, point(r + 0.22 + d, 1.14 + d), point(r + 0.22 + d, inset), point(l - 0.22 - d, inset)];
  };
  for (const [base, height, depth, tone] of [
    [3.86, 4.04, 0.12, bronze], [4.04, 4.26, 0.18, silver],
    [4.26, 6.02, 0, precast], [6.02, 6.14, 0.12, slate], [6.14, 6.29, 0.17, silver],
  ]) mass.block(rim(depth), { base, top: height, tone, soffit: true, edges: false });
  // Recess the two blank panels inside folded metal surrounds.
  // The curved nose runs through both fascia bands as a single drum.
  const outline = rim(0);
  for (const i of [0, outline.length - 4]) {
    const wing = face(mass, outline[i], outline[i + 1]);
    wing.band(0, wing.length, 4.26, 6.02, 0.09, silver);
    wing.panel(0.12, wing.length - 0.12, 4.37, 5.91, lintel, 0.1);
    for (const h of [4.37, 5.91]) wing.band(0, wing.length, h - 0.045, h + 0.045, 0.15, slate);
  }
  mass.block(rim(0.13).slice(1, -3), { base: 4.12, top: 6.22, tone: silver, edges: false });
  for (const side of [-1, 1]) {
    for (const [offset, reach] of [[0.68, 3.05], [2.76, 1.18]]) {
      const x = c + side * offset;
      const hanger = d => f.rect(x - 0.036, x + 0.036, d + 0.036, d - 0.036);
      mass.loft(hanger(reach), hanger(0.16), 6.26, 8.66, slate);
    }
  }
  for (let j = -5; j <= 5; j++) {
    for (const d of [-1.7, 0.1, 0.83, 2.63 - Math.abs(j) * 0.3]) {
      put(lamps, new THREE.SphereGeometry(0.075, 8, 5), c + j * 0.46, d < 0 ? 3.4 : 3.84, d);
    }
  }
}
