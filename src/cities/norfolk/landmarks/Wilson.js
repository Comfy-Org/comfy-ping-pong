import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, windowBay } from './StreetFront.js';

const { bronze, theatreBlock, lintel, masonry, precast, recess, roofs, silver, slate, windows } = FRONTAGE;

// Olney and Wilson face the same way. Distances along the street
// elevations run east to west; negative offsets go into the lot.
function curtain(glass, wall, bays, door = false) {
  const { length: w, band, panel } = wall;
  const step = w / bays;
  for (const [y, h] of [[0.52, 4.36], [4.71, 8.54]]) {
    lights(glass, wall, 0, w, y, h, bays, silver, y > 4 ? 3 : 1);
    for (const level of [y + 1.6, y + 3.15]) panel(0, w, level, level + 0.069, silver, 0.11);
    for (let j = 0; j <= bays; j++) {
      const x = j * step;
      band(x - 0.039, x + 0.039, y, h, 0.155, silver);
    }
  }
  band(0, w, 0, 0.52, 0.09, lintel);
  band(0, w, 4.36, 4.71, 0.28, slate);
  band(0, w, 8.54, 8.98, 0.18, slate, -0.42);
  if (door) {
    const x = w / 2;
    band(x - 1.35, x + 1.35, 0, 2.91, 0.18, silver);
    for (const d of [-1, 1]) {
      const u = x + d * 0.63;
      panel(u - 0.56, u + 0.56, 0.13, 2.76, recess, 0.21, FRONTAGE.shop);
    }
    band(-0.22, w + 0.12, 4.31, 4.5, 1.84, silver);
    band(-0.22, w + 0.12, 4.5, 4.71, 1.88, slate);
  }
}

// An original arrangement of coloured planes on the tall studio wall.
// The bands meet edge to edge, so the elevation stays a single skin.
function studioColour(mass, f, a, b, h) {
  const colours = FRONTAGE.studioPaint;
  const slice = positions => positions.map(x => a + (b - a) * x);
  const levels = [[0, slice([0, 0.18, 0.35, 0.41, 0.86, 1])],
    [4.35, slice([0, 0.47, 0.59, 0.64, 0.76, 1])],
    [h, slice([0, 0.06, 0.21, 0.34, 0.49, 1])]];
  for (let k = 1; k < levels.length; k++) {
    const [y, lower] = levels[k - 1], [top, upper] = levels[k];
    for (let j = 0; j < lower.length - 1; j++) {
      const course = p => f.rect(p[j], p[j + 1], 0.074, 0);
      mass.loft(course(lower), course(upper), y, top, colours[j + k - 1]);
    }
  }
}

// 128–132 West Olney. Pull the low vestibule back from the original
// masonry wall, wrap the glazing around the corner to the side entry
// and step the lift tower back beyond the two-storey canopy.
export function olneyStudios({ mass, brick }, { ring }, glass) {
  const f = face(mass, ring[2], ring[3]);
  const { point, length: w, rect, band } = f;
  const split = 13.31;
  const west = face(mass, ring[0], ring[4]).point(split);
  const east = [ring[0], ring[1], point(0, -1.42), point(6.16, -1.42),
    point(6.16), point(split), west];
  mass.block(east, { top: 8.66, tone: masonry[4], roof: roofs[0] });
  curtain(glass, face(mass, east[2], east[3]), 4);
  curtain(glass, face(mass, point(0, -7.46), east[2]), 4, true);
  const spine = rect(6.16, split, 0, -16.67);
  mass.block(spine, { base: 8.66, top: 11.87, tone: FRONTAGE.lancet, roof: roofs[1] });
  studioColour(mass, f, 6.16, split, 11.87);
  band(6.1, split + 0.06, 11.87, 12.04, 0.15, slate, -16.75);
  const tower = rect(0, 4.38, -8.01, -12.47);
  mass.block(tower, { base: 8.66, top: 11.23, tone: lintel, roof: roofs[0] });
  band(-0.11, 4.49, 11.23, 11.42, -7.88, slate, -12.61);
  const service = face(mass, ring[0], ring[1]);
  brickFace(brick, ring[0], ring[1], 8.66, masonry[1]);
  brickFace(brick, ring[1], east[2], 8.66, masonry[4]);
  service.band(0, service.length, 8.66, 8.94, 0.09, lintel, -0.32);
  for (const y of [1.19, 5.21]) {
    lights(glass, service, 0.89, service.length - 0.89, y, y + 2.21, 6, slate);
    service.band(0.71, service.length - 0.71, y - 0.16, y, 0.18, lintel);
  }
  const side = face(mass, ring[1], ring[2]);
  side.band(12.7, 17.13, 0, 8.66, 0.04, lintel, -0.32);
  for (const y of [1.19, 5.21]) {
    lights(glass, side, 0.36, 11.81, y, y + 2.21, 9, slate);
    side.band(0.2, 12, y - 0.16, y, 0.18, lintel);
  }
  const low = [west, point(split), ring[3], ring[4]];
  mass.block(low, { top: 7.91, tone: masonry[4], roof: roofs[2] });
  brickFace(brick, point(split), ring[3], 7.91, masonry[4]);
  brickFace(brick, ring[3], ring[4], 7.91, masonry[1]);
  const end = face(mass, ring[3], ring[4]);
  for (let j = 0; j < 8; j++) {
    const x = (j + 0.5) * end.length / 8;
    windowBay(end, x, 2.29, 1.17, 1.97, j, 0, 3);
    windowBay(end, x, 2.62, 4.79, 2.07, j, 0, 3);
  }
  end.band(0, end.length, 7.91, 8.31, 0.1, precast, -0.4);
  const mid = (split + w) / 2;
  for (const x of [split + 0.21, mid, w - 0.21]) band(x - 0.21, x + 0.21, 0, 7.75, 0.19, lintel);
  for (const x of [(split + mid) / 2, (mid + w) / 2]) {
    lights(glass, f, x - 2.55, x + 2.55, 4.59, 7.02, 5, bronze);
    lights(glass, f, x - 1.84, x + 1.84, 1.11, 3.16, 3, bronze);
  }
  band(mid - 1.03, mid + 1.03, 0, 3.78, 0.21, precast);
  f.panel(mid - 0.79, mid + 0.79, 0.05, 3.49, bronze, 0.25, windows[2]);
  band(split, w, 3.9, 4.27, 0.26, lintel);
  band(split, w, 7.46, 8.32, 0.29, precast, -0.49);
  band(split, w + 0.14, 8.32, 8.51, 0.46, lintel, -0.58);
  const rear = face(mass, ring[4], ring[0]);
  const shoulder = face(mass, west, ring[0]);
  shoulder.band(0, shoulder.length, 8.66, 8.94, 0.09, lintel, -0.32);
  brickFace(brick, west, ring[0], 8.66, masonry[1], 7.91);
  brickFace(brick, ring[4], ring[0], 7.91, masonry[1]);
  for (let j = 0; j < 6; j++) {
    const x = (j + 0.5) * rear.length / 6;
    windowBay(rear, x, 2.57, 4.75, 2.11, j, 0, 3);
    if (j === 2 || j === 4) rear.panel(x - 1.44, x + 1.44, 0, 3.71, slate, 0.06);
    else windowBay(rear, x, 2.19, 1.48, 1.79, j);
  }
}

// 112 Wilson. Sweep the ochre parapet along the old stable frontage.
// Individual sloping sections share their end profiles and cap line.
function wave(mass, { rect, length: w }) {
  const n = 24;
  const crest = t => 7.82 + 0.65 * Math.cos((t - 0.11) * Math.PI * 1.46);
  for (let i = 0; i < n; i++) {
    const a = w * i / n, b = w * (i + 1) / n;
    const y = crest(i / n), h = crest((i + 1) / n);
    const low = Math.min(y, h);
    mass.block(rect(a, b, 0.16, -0.44), { base: 5.94, top: low, tone: theatreBlock, edges: false });
    const ridge = y < h ? b : a;
    mass.loft(rect(a, b, 0.16, -0.44), rect(ridge - 0.003, ridge + 0.003, 0.16, -0.44),
      low, Math.max(y, h), theatreBlock);
    const lower = y < h ? a : b;
    const cap = x => rect(x - 0.008, x + 0.008, 0.23, -0.52);
    mass.loft(cap(lower), cap(ridge), low, Math.max(y, h), lintel, { cap: true });
  }
}

export function wilsonTheatre({ mass, brick }, { ring }, glass) {
  const f = face(mass, ring[4], ring[5]);
  const { length: w, point, band } = f;
  const rear = face(mass, ring[0], ring[1]);
  const theatre = [ring[2], ring[3], point(0, -1.36), point(w, -1.36)];
  mass.block(theatre, { top: 5.98, tone: masonry[0], roof: roofs[1] });
  brickFace(brick, ring[3], theatre[2], 5.98, masonry[0]);
  const lobby = face(mass, theatre[2], theatre[3]);
  lights(glass, lobby, 5.12, 7.13, 0.09, 3.65, 2, silver);
  lights(glass, lobby, 7.49, w - 0.79, 0.09, 3.65, 4, silver);
  for (let j = 1; j < 4; j++) lobby.panel(7.49, w - 0.79, j * 0.9, j * 0.9 + 0.09, silver, 0.11);
  band(0, w, 4.27, 5.94, 0.16, theatreBlock, -1.39);
  for (const [l, r] of [[0, 4.7], [w - 0.56, w]]) {
    band(l, r, 0, 4.27, 0.16, theatreBlock, -1.38);
    brickFace(brick, point(l, 0.16), point(r, 0.16), 4.27, theatreBlock, 0, { scale: 1.8 });
  }
  brickFace(brick, point(0, 0.16), point(w, 0.16), 5.94, theatreBlock, 4.27, { scale: 1.8 });
  const screen = face(mass, point(0.71, 0.2), point(4.07, 0.2));
  lights(glass, screen, 0, screen.length, 0.84, 3.42, 7, slate);
  for (let i = 1; i < 6; i++) screen.panel(0, screen.length, 0.84 + 0.43 * i, 0.89 + 0.43 * i, silver, 0.1);
  band(-0.09, w - 0.39, 4.07, 4.33, 1.09, slate, -1.41);
  wave(mass, f);

  // The angled workshop behind the theatre narrows towards the alley.
  const wing = [ring[0], ring[1], ring[2], ring[5], ring[6], ring[7]];
  mass.block(wing, { top: 5.42, tone: masonry[0], roof: roofs[0] });
  around(mass, wing, (wall, i) => {
    const { length: span, point, band } = wall;
    if (i === 2 || span < 3) return;
    brickFace(brick, point(0), point(span), 5.92, masonry[0]);
    band(0, span, 5.42, 5.92, 0, masonry[0], -0.37);
    band(0, span, 5.92, 6.05, 0.12, lintel, -0.41);
    const count = Math.round(span / 5.44), pitch = span / count;
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * pitch, door = i === 4 && (j === 0 || j === 4);
      const y = door ? 0.12 : 1.72;
      lights(glass, wall, x - 0.36 * pitch, x + 0.36 * pitch, y, 4.1, 5, slate, j);
      wall.panel(x - pitch * 0.36, x + pitch * 0.36, 2.87, 2.96, slate, 0.11);
      if (!door) band(x - pitch * 0.38, x + pitch * 0.38, y - 0.13, y, 0.15, lintel);
    }
  });
  for (const x of [6, 14, 22]) {
    const roof = d => rear.rect(x - 2.77, x + 2.77, -d, -10.55);
    mass.loft(roof(2.1), roof(9.74), 5.42, 6.71, roofs[1], { cap: true });
    lights(glass, face(mass, roof(2.1)[2], roof(2.1)[3]), 0, 5.54, 5.43, 6.62, 6, slate);
  }
}
