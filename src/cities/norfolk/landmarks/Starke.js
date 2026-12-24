import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, shopWindows, windowBay } from './StreetFront.js';

const { masonry, precast, cornice, lintel, bronze, officeGlass, windows, roofs, slate, recess, tires, sky } = FRONTAGE;

// 741 Monticello. The bronze grid spans several storeys without
// breaking at the floor slabs. Keep its blue reflected lights separate
// from the opaque spandrels in the same frame.
function curtain(glass, { band, point }, l, r, base, top) {
  const n = Math.round((r - l) / 1.54), w = (r - l) / n;
  const pitch = (top - base) / 3;
  band(l, r, base, top, 0.07, tires);
  for (let j = 0; j < n; j++) {
    const a = l + j * w;
    for (let k = 0; k < 3; k++) {
      const y = base + pitch * k;
      for (const [low, high, color] of [[0.05, 0.88, slate], [0.96, pitch - 0.05, officeGlass[(j * 7 + k) % 3]]]) {
        glass.panel(point(a + 0.04), point(a + w - 0.04), y + low, y + high, tires, 0.095, color);
      }
    }
    if (j) band(a - 0.038, a + 0.038, base, top, 0.145, bronze);
  }
  for (let k = 1; k < 3; k++) band(l, r, base + k * pitch - 0.05, base + k * pitch + 0.05, 0.15, bronze);
}

// Paired slot windows follow the pale vertical strips on the brick
// returns. Their deep jambs sit behind the outer faces of the piers.
function slots(glass, f, x, base, top) {
  const { band, point } = f, dy = (top - base) / 3;
  band(x - 0.85, x + 0.85, base, top, 0.11, precast);
  for (let k = 0; k < 3; k++) {
    const y = base + k * dy;
    band(x - 0.85, x + 0.85, y, y + 0.93, 0.2, precast);
    band(x - 0.85, x + 0.85, y + dy - 0.65, y + dy, 0.2, precast);
    for (const sign of [-1, 1]) {
      const u = x + sign * 0.48;
      glass.panel(point(u - 0.31), point(u + 0.31), y + 0.93, y + dy - 0.65, tires, 0.14, windows[2]);
      band(u - 0.33, u + 0.33, y + 0.93, y + 1.01, 0.24, bronze);
    }
  }
  band(x - 0.13, x + 0.13, base, top, 0.21, lintel);
}

function portal(f, glass, height) {
  const { length: w, band, point, panel } = f, x = w / 2;
  // Four broad treads climb entirely inside the mapped projection.
  for (let i = 0; i < 4; i++) {
    band(0.35, w - 0.35, 0, (i + 1) * 0.155, -i * 0.39, cornice, -i * 0.39 - 0.39);
    band(0.35, w - 0.35, i * 0.155 + 0.12, i * 0.155 + 0.155, 0.018 - i * 0.39, lintel, -i * 0.39 - 0.12);
  }
  band(0.35, w - 0.35, 0, 0.62, -1.56, precast, -2.91);
  band(0.35, w - 0.35, 0.62, height, -2.81, bronze, -2.94);
  for (let i = 0; i < 6; i++) {
    const a = x + (i - 3) * 0.97;
    glass.panel(point(a + 0.045), point(a + 0.925), 0.71, 3.12, tires, -2.77, officeGlass[i % 3]);
    if (i === 2 || i === 3) {
      const u = x + (i === 2 ? -0.16 : 0.16);
      band(u - 0.026, u + 0.026, 1.52, 2.16, -2.62, lintel, -2.8);
    }
  }
  panel(0.44, w - 0.44, 3.24, height - 0.25, slate, -2.75, officeGlass[0]);
  for (const a of [0, w - 0.39]) band(a, a + 0.39, 0, height, 0.04, precast, -2.92);
  band(0, w, height - 0.18, height, 0.1, cornice, -2.93);
}

// Cut the Starke door back into the brick base. The canopy reaches
// over the walk, but both cheeks and all four steps stay inside the lot.
const jamb = 2.14, cut = jamb + 0.08;
function starkeEntry(bricks, glass, f, x, base) {
  const { band, point } = f;
  for (const a of [x - jamb - 0.42, x + jamb]) {
    band(a, a + 0.42, 0, base, 0.16, masonry[2], -2.61);
    brickFace(bricks, point(a, 0.16), point(a + 0.42, 0.16), base, masonry[1], 0, {});
  }
  brickFace(bricks, point(x - jamb, 0.16), point(x - jamb, -2.6), base, masonry[1]);
  brickFace(bricks, point(x + jamb, -2.6), point(x + jamb, 0.16), base, masonry[1]);
  for (let j = 0; j < 4; j++) {
    const y = 0.155 * (j + 1), d = -0.34 * j;
    band(x - jamb, x + jamb, 0, y, d, cornice, d - 0.34);
    band(x - jamb, x + jamb, y - 0.042, y, d + 0.025, lintel, d - 0.04);
  }
  band(x - jamb, x + jamb, 0, 0.62, -1.36, cornice, -2.65);
  band(x - jamb, x + jamb, 0.62, base, -2.57, bronze, -2.63);
  for (let j = 0; j < 4; j++) {
    const a = x + (j - 2) * jamb / 2;
    glass.panel(point(a + 0.06), point(a + jamb / 2 - 0.06), 0.76, 3.04, tires, -2.52, officeGlass[0]);
  }
  band(x - 2.8, x + 2.8, base - 0.29, base, 1.36, slate, -2.62);
  band(x - 2.86, x + 2.86, base, base + 0.08, 1.44, cornice, -0.1);
}

export function humanServices(mass, bricks, { ring, top }, glass, decks) {
  const base = 4.13, roof = top + 0.46;
  const entrance = face(mass, ring[2], ring[3]);
  const south = face(mass, ring[5], ring[6]), door = south.length / 2;
  const inset = 0.54;
  // The centre projects over the entry. On either side the bronze
  // grid returns behind deep brick bookends, below a continuous cap.
  const northWing = face(mass, ring[0], ring[1]), southWing = face(mass, ring[4], ring[5]);
  const northEnd = [ring[0], northWing.point(2.3), northWing.point(2.3, -inset),
    northWing.point(northWing.length, -inset)];
  const southEnd = [southWing.point(0, -inset), southWing.point(southWing.length - 2.3, -inset),
    southWing.point(southWing.length - 2.3), ring[5]];
  const lower = [...northEnd, entrance.point(0, -2.87),
    entrance.point(entrance.length, -2.87), ...southEnd,
    south.point(door - cut), south.point(door - cut, -2.61),
    south.point(door + cut, -2.61), south.point(door + cut), ...ring.slice(6)];
  mass.block(lower, { top: base, tone: precast });
  const upper = [...northEnd, ring[2], ring[3], ...southEnd, ...ring.slice(6)];
  mass.block(upper, { base, top, tone: masonry[1], roof: roofs[1], soffit: true });
  roofSheets(decks, upper, top + 0.023, 0);
  // Close the raised head over the centre bay with a recessed flat
  // roof and turn the cap back to meet the two lower parapets.
  entrance.band(0, entrance.length, top, roof + 0.78, -0.12, roofs[1], -2.54);
  entrance.band(0, entrance.length, top, roof + 0.86, -2.31, masonry[1], -2.54);
  entrance.band(-0.18, entrance.length + 0.18, roof + 0.86, roof + 0.99, -2.2, bronze, -2.66);
  portal(entrance, glass, base);
  starkeEntry(bricks, glass, south, door, base);
  around(mass, ring, (f, i) => {
    const { length: w, point, band } = f;
    const front = i === 0 || i === 4;
    const depth = front ? -inset - 0.08 : -0.21;
    band(0, w, base, base + 0.54, 0.28, precast, depth);
    band(0, w, base + 0.54, base + 0.63, 0.21, cornice, depth);
    const cap = i >= 1 && i <= 3 ? roof + 0.86 : roof;
    band(0, w, top - 0.19, cap, 0.19, masonry[1], depth);
    band(-0.24, w + 0.24, cap, cap + 0.13, 0.26, bronze, depth);
    if (i === 2) {
      curtain(glass, f, 0, w, base + 0.63, top - 0.19);
    } else if (front) {
      const a = i === 0 ? 2.3 : 0, b = i === 0 ? w : w - 2.3;
      const bay = face(mass, point(a, -inset), point(b, -inset));
      curtain(glass, bay, 0, bay.length, base + 0.63, top - 0.19);
      const end = i === 0 ? 0 : w - 2.3;
      brickFace(bricks, point(end), point(end + 2.3), roof, masonry[1], 0, {});
      band(a, b, 0, 0.69, -0.13, cornice, depth);
      const pitch = bay.length / 3;
      for (let j = 0; j < 3; j++) {
        const l = a + j * pitch, r = l + pitch;
        band(l, l + 0.38, 0, base, 0, precast, depth);
        band(l + 0.38, r, 0.69, 1.03, -0.08, lintel, depth);
        lights(glass, bay, j * pitch + 0.38, (j + 1) * pitch, 1.03, base, 3, bronze, j);
        band(l + 0.38, r, 3.24, 3.34, -0.38, bronze, depth);
      }
    } else {
      if (i === 5) {
        brickFace(bricks, point(0), point(w), roof, masonry[1], base, { rise: base });
        for (const [a, b] of [[0, door - cut], [door + cut, w]]) {
          brickFace(bricks, point(a), point(b), base, masonry[1], 0, { offset: a });
        }
      } else brickFace(bricks, point(0), point(w), roof, masonry[1]);
      if (w < 6) return;
      for (const t of [0.16, 0.39, 0.7, 0.9]) slots(glass, f, w * t, base + 0.63, top - 0.19);
      for (let k = 1; k < 9; k++) {
        const x = k * w / 9;
        if (i === 5 && Math.abs(x - door) < 2.7) continue;
        band(x - 0.11, x + 0.11, 0, base, 0.15, precast);
      }
      if (i === 6) {
        const x = w / 2;
        shopWindows(f, x, 3.84, true);
        for (const a of [x - 2.6, x + 2.17]) band(a, a + 0.43, 0, base, 0.19, masonry[2]);
        band(x - 2.89, x + 2.89, 3.93, base, 1.92, slate);
      }
    }
  });
  // Set the louvred plant enclosure back from the perimeter. A lower
  // connecting roof runs to the stair over the rear service court.
  const side = face(mass, ring[5], ring[6]);
  for (const [a, b, front, back, h] of [[11, 25, -12, -21, 2.73], [24.8, 32, -13, -19, 1.54]]) {
    const box = side.rect(a, b, front, back);
    mass.block(box, { base: top, top: top + h, tone: cornice, roof: roofs[0] });
    around(mass, box, ({ length: w, band, panel }) => {
      panel(0.53, w - 0.53, top + 0.24, top + h - 0.28, slate, 0.03);
      for (let y = top + 0.35; y < top + h - 0.32; y += 0.24) panel(0.53, w - 0.53, y, y + 0.074, roofs[1], 0.055);
      band(-0.12, w + 0.12, top + h - 0.14, top + h, 0.15, lintel, -0.16);
    });
  }
}

// The shallow Starke lot turns a chamfer towards the service lane.
// Keep the long, low rear wing below the two-storey avenue frontage.
export function starkeOffices(mass, bricks, { ring }) {
  const base = 4.42, top = 8.16;
  const side = face(mass, ring[0], ring[1]);
  // The mapped east lot line overlaps the sidewalk. Recess the
  // street-level wall and cantilever the upper floor over it.
  const lower = ring.slice();
  lower[1] = side.point(side.length - 0.97);
  lower[2] = face(mass, ring[2], ring[3]).point(0.97);
  const upper = [side.point(5.3), ring[1], ring[2], side.point(5.3, -6.63)];
  mass.block(lower, { top: base, tone: masonry[2], roof: roofs[0] });
  mass.block(upper, { base, top, tone: masonry[0], roof: roofs[1], soffit: true });
  around(mass, lower, (f, i) => {
    const { length: w, point, band } = f;
    brickFace(bricks, point(0), point(w), base, masonry[2]);
    band(0, w, 0, 0.54, 0.13, cornice);
    band(0, w, base - 0.38, base, 0.29, precast, -0.32);
    band(0, w, base, base + 0.13, 0.38, slate, -0.37);
    const n = Math.max(1, Math.round(w / 4.45)), pitch = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      if ((i === 0 && j === n - 2) || (i === 2 && j === 2)) {
        shopWindows(f, x, pitch - 0.57, true);
        band(x - pitch / 2, x + pitch / 2, 3.27, 3.46, 1.27, bronze);
      } else {
        windowBay(f, x, Math.min(3.5, pitch - 0.84), 1.12, 2.32, j + i, 0, 3);
      }
    }
  });
  around(mass, upper, (f, i) => {
    const { length: w, point, band } = f;
    brickFace(bricks, point(0), point(w), top, masonry[0], base);
    const n = i % 2 ? 2 : 5;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w / n;
      windowBay(f, x, 2.26, base + 0.72, 2.13, j + 2 * i);
      band(x - 1.29, x + 1.29, top - 0.78, top - 0.57, 0.25, precast);
    }
    band(-0.23, w + 0.23, top - 0.25, top + 0.27, 0.27, masonry[2], -0.29);
    band(-0.43, w + 0.43, top + 0.27, top + 0.46, 0.45, precast, -0.41);
  });
}

// A recessed showroom below a solid brick return. Fold the roof back
// behind the high street parapet, exposing its rake on the side walls.
export function cornerShop(mass, bricks, { ring }, glass) {
  const front = face(mass, ring[3], ring[0]);
  const { length: w, point, band } = front;
  const low = 5.24, high = 7.51;
  const lower = [point(w, -0.44), ring[1], ring[2], point(0, -0.44)];
  const plan = [...lower, point(1.18, -0.44), point(1.18, -0.91),
    point(w - 2.02, -0.91), point(w - 2.02, -0.44)];
  mass.block(plan, { top: low, tone: masonry[0], roof: roofs[1] });
  around(mass, lower, (f, i) => {
    if (i === 3) return;
    const { length, point, band } = f;
    brickFace(bricks, point(0), point(length), low, masonry[0]);
    band(0, length, 0, 0.63, 0.16, masonry[2]);
    band(0, length, low - 0.19, low + 0.1, 0.18, bronze, -0.24);
    for (let j = 0; j < 3; j++) windowBay(f, (j + 0.5) * length / 3, 2.53, 1.08, 2.41, i + j, 0, 3);
  });
  const ridge = [point(0, -0.04), point(w, -0.04), point(w, -0.49), point(0, -0.49)];
  mass.loft(front.rect(0, w, -0.04, -10.2), ridge, low, high, roofs[1], { cap: true });
  for (const [l, r] of [[0, 1.18], [w - 2.02, w]]) brickFace(bricks, point(l, -0.44), point(r, -0.44), 3.62, masonry[0]);
  const shop = face(mass, point(1.18, -0.91), point(w - 2.02, -0.91));
  shopWindows(shop, shop.length * 0.81, shop.length * 0.38, true);
  const pitch = shop.length * 0.62 / 4;
  for (let i = 0; i < 4; i++) {
    const a = i * pitch;
    glass.panel(shop.point(a + 0.046), shop.point(a + pitch - 0.046), 0.51, 3.3, bronze, 0.069, sky);
    shop.band(a, a + 0.078, 0, 3.33, 0.13, bronze);
  }
  band(1.18, w - 2.02, 3.37, 3.62, 1.45, slate, -0.97);
  band(0, w, 3.62, high + 0.22, 0.12, masonry[0], -0.96);
  brickFace(bricks, point(0, 0.12), point(w, 0.12), high + 0.22, masonry[0], 3.62);
  windowBay(front, w / 2, w - 3.2, 4.59, 1.42, 3, 0.15, 7);
  band(-0.24, w + 0.24, high + 0.22, high + 0.39, 0.32, precast, -1.03);
}
