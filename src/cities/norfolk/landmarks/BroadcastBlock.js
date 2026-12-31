import * as THREE from 'three';
import { FRONTAGE } from '../materials.js';
import { STREET } from './Podium.js';
import { brickFace, face, lights, windowBay } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { lintel, precast, cornice, masonry, bronze, slate, recess, silver, roofs, tires, paint } = FRONTAGE;

function shade(shadows, [x, z], [u, v]) {
  shadows.pad((x + u) / 2, STREET, (z + v) / 2, Math.hypot(u - x, v - z),
    0.18, Math.atan2(z - v, u - x), 0.65);
}

// Norfolk Auto Row survey 122-5797, photographs 3 and 4. Measure north
// from the white studio wall. The long OSM outline includes the lower
// brick offices beyond the change in the building line at 740 Boush.
export function broadcastBlock({ mass, brick, formwork, stone }, ring, glass, decks, shadows) {
  const { point: p, rect, length: step } = face(mass, ring[5], ring[6]);
  const front = (l, r, depth) => face(mass, p(l, depth), p(r, depth));
  const block = (plan, base, top, tone, brightness) => {
    mass.block(plan, { base, top, tone, roof: roofs[1], soffit: base > 0 });
    roofSheets(decks, plan, top + 0.024, 0, brightness);
  };
  // Pull the two ground floors away from the mapped walks. The
  // continuous upper walls bridge the entrance recess and loading doors.
  const studio = 16.48, office = 12.82, hall = 10.42;
  const ground = [p(0, -2.13), p(8.18, -2.13), p(8.18, -0.52), p(52.4, -0.52),
    p(52.4, -1.35), p(step, -1.35), p(step, -29.25), p(0, -29.25)];
  mass.block(ground, { top: 3.84, tone: recess });
  ground.forEach((a, i) => shade(shadows, a, ground[(i + 1) % ground.length]));
  block(rect(0, 15.76, 0, -30.4), 3.84, studio, lintel, 1.05);
  block(rect(15.76, 36.95, -0.26, -30.4), 3.84, office, precast, 0.93);
  block(rect(36.95, 43.5, -0.51, -30.4), 3.84, 9.36, lintel, 0.87);
  block(rect(43.5, step, 0, -30.4), 3.84, hall, masonry[3], 0.99);

  // Deep stone jambs and continuous metal sills frame strips of
  // glazing. The shorter bottom ribbon rises clear of the lobby roof.
  function ribbon(f, l, r, base, head, n) {
    lights(glass, f, l, r, base, head, n, recess);
    f.band(l - 0.09, r + 0.09, base - 0.14, base, 0.23, lintel);
    f.band(l, r, head, head + 0.12, 0.15, precast);
    for (let i = 1; i < n; i++) {
      const x = l + (r - l) * i / n;
      f.band(x - 0.04, x + 0.04, base, head, 0.12, silver, 0.04);
    }
  }
  const main = front(0, 15.76, 0);
  brickFace(formwork, p(0), p(15.76), studio, lintel, 3.84);
  for (const y of [5.04, 9.14, 13.24]) ribbon(main, 1.1, 12.99, y, y + 1.92, 10);
  main.band(0, 15.76, studio, studio + 0.21, 0.1, lintel, -0.46);
  main.band(0.04, 0.74, 3.84, studio, 0.17, precast);
  main.band(13.94, 15.66, 3.84, studio + 0.28, 0.27, tires);
  for (let i = 0; i < 7; i++) {
    const x = 14.02 + i * 0.25;
    main.band(x, x + 0.08, 3.84, studio + 0.28, 0.42, bronze, 0.26);
  }
  const doors = front(0, 8.18, -2.13);
  lights(glass, doors, 0.28, 7.96, 0.09, 3.52, 6, tires);
  doors.band(0, 8.18, 2.72, 2.85, 0.17, silver);
  for (const x of [0.12, 2.84, 5.4, 8.07]) doors.band(x - 0.1, x + 0.1, 0, 3.84, 0.28, slate);
  main.band(0, 8.39, 3.49, 3.84, 1.05, tires, -2.15);
  main.band(0, 8.49, 3.78, 3.93, 1.17, silver, -2.15);
  brickFace(formwork, p(8.18, -0.52), p(36.95, -0.52), 3.84, tires);

  // The high, uninterrupted studio wall is visible all the way from
  // Brambleton. Return the pale facing above a dark brick plinth.
  const south = face(mass, p(0, -30.4), p(0));
  brickFace(formwork, south.point(0), south.point(30.4), studio, FRONTAGE.exchangeStone, 3.84);
  brickFace(formwork, p(0, -29.25), p(0, -2.13), 3.84, FRONTAGE.exchangeStone, 0.91);
  brickFace(brick, p(0, -29.25), p(0, -2.13), 0.91, masonry[2]);
  south.band(0, 30.4, studio, studio + 0.21, 0.09, lintel, -0.34);
  for (const x of [0.48, 7.3, 22.4, 29.97]) south.band(x, x + 0.13, 3.84, studio, 0.09, lintel);
  const middle = front(15.76, 36.95, -0.26);
  brickFace(formwork, middle.point(0), middle.point(middle.length), office, lintel, 3.84);
  for (const x of [1.16, 11.6]) {
    ribbon(middle, x, x + 8.4, 5.14, 7.2, 7);
    ribbon(middle, x, x + 8.4, 9.33, 11.38, 7);
  }
  middle.band(0, middle.length, office, office + 0.19, 0.16, lintel, -0.42);
  middle.band(10.08, 11.08, 3.84, office, 0.14, precast);
  ribbon(front(15.76, 36.95, -0.52), 4.32, 12.2, 2.24, 3.42, 6);
  brickFace(brick, p(36.95, -0.51), p(43.5, -0.51), 9.36, masonry[4]);
  const baseWall = front(8.18, 36.95, -0.52);
  // Black polished stone courses below the limestone (Norfolk
  // Historic Architecture Survey, fig. 123).
  baseWall.band(0, baseWall.length, 0, 0.32, 0.11, slate);
  for (let i = 1; i < 15; i++) {
    const x = i * baseWall.length / 15;
    baseWall.panel(x, x + 0.025, 0.32, 2.21, recess, 0.03);
  }
  const link = front(36.95, 43.5, -0.51);
  lights(glass, link, 2.08, 4.46, 0.09, 3.13, 2, slate);
  link.band(1.7, 4.84, 3.18, 3.37, 0.98, silver);

  // The brick floor projects over a recessed glass lobby. On the
  // south half a double-height window breaks through the floor band.
  const wing = front(43.5, step, 0);
  const w = wing.length;
  brickFace(brick, wing.point(0), wing.point(w), hall, masonry[3], 3.84);
  brickFace(brick, p(43.5, -0.52), p(52.4, -0.52), 3.84, masonry[3]);
  const lobby = front(52.4, step, -1.35);
  lights(glass, lobby, 13.22, lobby.length, 0.12, 3.81, 2, bronze);
  wing.band(3.1, 8.58, 2, 3.84, 0, masonry[3], -0.52);
  wing.band(8.98, 21.66, 1.12, 4.92, 0, recess, -1.35);
  for (const y of [1.12, 4.98]) {
    lights(glass, wing, 8.98, 21.66, y, y + 3.8, 8, slate);
    lights(glass, wing, 3.1, 8.58, y + 0.9, y + 3.08, 4, bronze);
  }
  wing.band(8.89, 21.76, 0, 1.12, 0.16, recess, -1.35);
  for (const x of [2.76, 8.78, 21.88]) wing.band(x - 0.16, x + 0.16, 0, hall, 0.11, bronze, -1.35);
  wing.band(0, w, hall, hall + 0.22, 0.12, precast, -0.3);

  graceWing(mass, brick, glass, decks, shadows, ring, p, step);

  // Service-side elevations step down along Voss, with high steel
  // sashes, continuous coping and recessed loading doors.
  for (const [l, r, top] of [[0, 15.76, studio], [15.76, 36.95, office], [36.95, 43.5, 9.36],
    [43.5, step, hall], [step, 90.9, hall]]) {
    const d = l === step ? -28.82 : -30.4;
    const f = front(r, l, d);
    const count = Math.round(f.length / 5), bay = f.length / count;
    brickFace(brick, f.point(0), f.point(f.length), top, masonry[4], 3.84);
    f.band(0, f.length, top, top + 0.17, 0.1, precast, -0.37);
    const base = front(r, l, l === step ? -28.82 : -29.25);
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * bay;
      windowBay(f, x, bay - 1.23, 6.09, 1.81, j, 0, 4);
      base.panel(x - 1.88, x + 1.88, 0.14, 3.64, tires, 0.07, slate);
      base.band(x - 2, x + 2, 3.58, 3.82, 0.46, silver);
    }
  }
  roofEquipment(mass, stone, p, rect, studio, office);
}

// The two-storey wing turns toward the parking court at Grace. The
// street wall and the higher end screen hang over a recessed glass base.
// Retain the jogs on both sides of the mapped outline all the way to Voss.
function graceWing(mass, brick, glass, decks, shadows, ring, p, step) {
  const sill = 3.84, roof = 10.42;
  const wall = (a, b, base, head, tone) =>
    brickFace(brick, a, b, head, tone, base, { rise: base, scale: 0.92 });
  const floor = (outline, base, top, tone) => {
    mass.block(outline, { base, top, tone, roof: roofs[1], soffit: true, edges: false });
    roofSheets(decks, outline, top + 0.024, 0, 0.94);
  };

  // A short service wing closes the back of the lobby. Leave clear
  // space below the projecting end walls beside the parking aisle.
  const base = [p(step, -2.96), p(83.2, -2.96), p(83.2, -4.46),
    p(108.6, -4.46), p(108.6, -16.48), ring[14], ring[0], ring[2]];
  mass.block(base, { top: sill, tone: bronze, edges: false });
  for (const i of [0, 1, 2, 3]) {
    const a = base[i], b = base[i + 1], f = face(mass, a, b);
    shade(shadows, a, b);
    const n = Math.ceil(f.length / 1.54);
    lights(glass, f, 0, f.length, 0.11, 2.88, n, bronze);
    lights(glass, f, 0, f.length, 2.88, sill, n, bronze, 2);
  }
  wall(base[4], base[5], 0, sill, masonry[2]);
  wall(base[5], base[6], 0, sill, masonry[2]);

  // Return the long horizontal light into the notch. The blind red
  // panel projects in front of the glazing, with a deep shaded soffit.
  const side = [ring[7], ring[8], p(98.71, -16.48), ring[14], ring[0], ring[2]];
  floor(side, sill, roof, masonry[3]);
  const street = face(mass, side[0], side[1]);
  const { length, band } = street;
  wall(side[0], side[1], sill, roof, masonry[3]);
  lights(glass, street, 13.8, length - 0.42, 5.85, 8.53, 10, bronze, 1);
  band(13.8, length, 5.72, 5.85, 0.17, bronze);
  band(0, length, roof, roof + 0.16, 0.09, precast, -0.38);
  const panel = street.rect(0, 13.8, 1.31, -0.22);
  floor(panel, sill, 9.61, masonry[1]);
  for (const i of [0, 1, 3]) {
    const a = panel[i], b = panel[(i + 1) % 4];
    wall(a, b, sill, 9.61, masonry[1]);
    const f = face(mass, a, b);
    f.band(0, f.length, 9.61, 9.76, 0.065, cornice, -0.28);
  }
  for (const t of [0.51, 12.96, 24.38]) {
    const pier = street.rect(t - 0.24, t + 0.24, -0.41, -1.2);
    mass.block(pier, { top: sill, tone: slate });
    shade(shadows, pier[0], pier[1]);
  }

  // Two broad brick planes step past one another at the north end.
  // The taller buff return stands proud of the roof as a screen wall.
  const flank = face(mass, ring[12], ring[13]);
  const end = [ring[8], ring[9], ring[10], ring[11], flank.point(0, -1.08),
    flank.point(6.92, -1.08), flank.point(6.92), ring[13], side[2]];
  const ribbon = face(mass, ring[9], ring[10]);
  const l = 0.53, r = ribbon.length - 0.62;
  const recessed = end.slice();
  recessed.splice(2, 0, ribbon.point(l), ribbon.point(l, -0.39), ribbon.point(r, -0.39), ribbon.point(r));
  mass.block(end, { base: sill, top: 5.85, tone: masonry[3], soffit: true });
  mass.block(recessed, { base: 5.85, top: 8.53, tone: bronze });
  floor(end, 8.53, 11.46, masonry[3]);
  const inset = face(mass, ribbon.point(l, -0.39), ribbon.point(r, -0.39));
  lights(glass, inset, 0, inset.length, 5.85, 8.53, 6, bronze, 2);
  ribbon.band(l, r, 5.72, 5.85, 0.09, bronze, -0.41);
  for (let i = 0; i < end.length - 1; i++) {
    const a = end[i], b = end[i + 1], f = face(mass, a, b);
    if (i === 1) {
      wall(a, b, sill, 5.85, masonry[3]);
      wall(a, b, 8.53, 11.46, masonry[3]);
      wall(a, f.point(l), 5.85, 8.53, masonry[3]);
      wall(f.point(r), b, 5.85, 8.53, masonry[3]);
    } else if (i !== 6) wall(a, b, sill, 11.46, masonry[1]);
    f.band(0, f.length, 11.46, 11.67, 0.06, cornice, -0.32);
  }
  const fin = flank.rect(6.92, flank.length, 0.06, -0.84);
  mass.block(fin, { base: sill, top: 13.22, tone: masonry[3], soffit: true });
  for (const i of [0, 1, 2, 3]) {
    const a = fin[i], b = fin[(i + 1) % 4];
    const f = face(mass, a, b);
    wall(a, b, i === 0 ? sill : 11.46, 13.22, masonry[3]);
    f.band(0, f.length, 13.22, 13.36, 0.065, precast, -0.2);
  }
  for (const t of [2.64, 8.16, 14.29]) {
    const pier = flank.rect(t - 0.22, t + 0.22, -1.38, -1.91);
    mass.block(pier, { top: sill, tone: slate });
    shade(shadows, pier[0], pier[1]);
  }
  // Keep the roof seam tucked behind the taller wing.
  wall(end.at(-1), end[0], roof, 11.46, masonry[1]);
  wall(side[2], side[3], sill, roof, masonry[1]);
  wall(side[3], side[4], sill, roof, masonry[1]);
  // High service lights face the back aisle, below the stepped roof.
  for (const [a, b] of [[ring[13], side[2]], [side[2], ring[14]], [ring[14], ring[0]]]) {
    const f = face(mass, a, b), count = Math.ceil(f.length / 5.8);
    const pitch = f.length / count;
    for (let j = 0; j < count; j++) {
      windowBay(f, (j + 0.5) * pitch, pitch - 1.09, 6.09, 1.81, j, 0, 4);
    }
  }
}

// The dish rims and open steel lattice break the skyline even at
// the long approach from York. Keep the roof plant behind the parapet.
function roofEquipment(mass, stone, p, rect, studio, office) {
  const square = (t, d, r) => rect(t - r, t + r, d + r, d - r);
  const corners = [[0, 1], [-0.866, -0.5], [0.866, -0.5]];
  const stages = 10, rise = 2.47;
  const leg = (i, k, r) => {
    const [x, z] = corners[i % 3], width = 1.45 - k * 0.073;
    return square(7.8 + x * width, -23.6 + z * width, r);
  };
  for (let i = 0; i < 3; i++) {
    mass.block(leg(i, 0, 0.43), { base: studio, top: studio + 0.62, tone: slate });
    for (let k = 0; k < stages; k++) {
      const y = studio + k * rise;
      const tone = Math.floor(k / 2) % 2 ? lintel : paint[3];
      mass.loft(leg(i, k, 0.091), leg(i, k + 1, 0.091), y, y + rise, tone, { cap: true });
      for (const j of [i + 1, i + 2]) {
        mass.loft(leg(i, k, 0.049), leg(j, k + 1, 0.049), y, y + rise, tone);
      }
    }
  }
  const tip = studio + stages * rise;
  mass.block(square(7.8, -23.6, 0.82), { base: tip, top: tip + 0.17, tone: slate });
  mass.block(square(7.8, -23.6, 0.09), { base: tip, top: tip + 4.87, tone: silver });
  for (const [t, d, roof, radius, yaw] of [[4.2, -3.6, studio, 2.12, -0.74],
    [11.7, -8.8, studio, 1.78, -1.68], [23.4, -4.7, office, 2.26, -2.48]]) {
    const [x, z] = p(t, d);
    const h = radius + 0.45;
    mass.block(square(t, d, 0.92), { base: roof, top: roof + 0.38, tone: slate });
    mass.block(square(t, d, 0.21), { base: roof + 0.38, top: roof + h, tone: silver });
    // Close both faces of the shallow parabola through the folded rim.
    const bowl = Array.from({ length: 9 }, (_, i) => new THREE.Vector2(radius * i / 8, radius * 0.24 * (i / 8) ** 2));
    const section = [...bowl.map(v => new THREE.Vector2(v.x, v.y - 0.1)), ...bowl.reverse()];
    const tilt = g => g.rotateX(0.96).rotateY(yaw);
    stone.add(tilt(new THREE.LatheGeometry(section, 32)), x, roof + h, z);
    stone.add(tilt(new THREE.CylinderGeometry(0.062, 0.14, radius * 0.84, 8).translate(0, radius * 0.42, 0)),
      x, roof + h, z);
  }
  for (const t of [19, 29]) {
    mass.block(rect(t, t + 4, -15, -23), { base: office, top: office + 1.66, tone: silver, roof: roofs[0] });
    for (let j = 0; j < 3; j++) {
      const d = -16 - j * 2.7;
      mass.block(rect(t + 0.39, t + 3.61, d, d - 1.34), { base: office + 1.66, top: office + 1.77, tone: slate });
    }
  }
}

// The narrower parcel opposite the studios. Follow the two parking
// aisles to the step in the south wall. The front walk passes under
// the projecting office floor, with the entrance one bay further in.
export function westOffice({ mass, brick }, ring, glass, decks, shadows) {
  const frontage = face(mass, ring[8], ring[9]);
  const { length: w, point: p, rect, band } = frontage;
  const front = [ring[8], ring[9], p(w, -12.2), p(0, -12.2)];
  // Follow the narrowing rear workshop and its projecting loading bay.
  const along = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const rear = [front[3], front[2], ring[0], ring[1], along(ring[1], ring[2], 0.32), along(ring[8], ring[7], 0.62)];
  const shop = [rear[5], rear[4], ...ring.slice(2, 8)];
  const lower = [p(0, -1.38), p(5.52, -1.38), p(5.52, -2.63), p(w - 5.52, -2.63),
    p(w - 5.52, -1.38), p(w, -1.38), ...rear.slice(1), rear[0]];
  mass.block(lower, { top: 3.74, tone: masonry[2] });
  mass.block(front, { base: 3.74, top: 8.63, tone: masonry[0], roof: roofs[2], soffit: true });
  mass.block(rear, { base: 3.74, top: 6.48, tone: masonry[2], roof: roofs[0] });
  roofSheets(decks, front, 8.65, 0);
  roofSheets(decks, rear, 6.51, 0, 0.91);
  brickFace(brick, ring[8], ring[9], 8.63, masonry[0], 3.74);
  brickFace(brick, front[2], front[3], 8.63, masonry[2], 6.48);
  for (let i = 0; i < 3; i++) {
    const f = face(mass, lower[2 * i], lower[2 * i + 1]);
    lights(glass, f, 0.21, f.length - 0.21, i === 1 ? 0.07 : 0.54, 3.58, 4, bronze);
    f.band(0, f.length, 2.72, 2.83, 0.14, bronze);
    shade(shadows, lower[2 * i], lower[2 * i + 1]);
  }
  for (let i = 0; i < 3; i++) {
    const x = (i + 0.5) * w / 3;
    lights(glass, frontage, x - 2.12, x + 2.12, 4.83, 7.21, 4, bronze);
    band(x - 2.24, x + 2.24, 4.67, 4.83, 0.28, lintel);
  }
  band(0, w, 3.64, 3.94, 0.11, precast, -1.4);
  band(0, w, 8.61, 9.06, 0.1, masonry[2], -0.36);
  band(-0.24, w + 0.24, 9.06, 9.25, 0.29, lintel, -0.47);
  mass.block(rect(1.49, 6.21, -7.28, -11.9), { base: 8.63, top: 10.27, tone: slate });
  band(1.31, 6.39, 10.27, 10.46, -7.1, silver, -12.08);
  // Draw the lower bands on the actual inset wall. At the jog the
  // angle changes slightly and a single projected sash would disappear.
  function side(a, b, count, high = false, start = 0, trim = 0) {
    const f = face(mass, a, b);
    const head = high ? 8.63 : 6.48, coping = head + (high ? 0.43 : 0.18);
    const stop = f.length - trim;
    brickFace(brick, a, b, head, high ? masonry[0] : masonry[2], 3.74);
    brickFace(brick, f.point(start), f.point(stop), 3.74, masonry[2]);
    shade(shadows, f.point(start), f.point(stop));
    for (let j = 0; j < count; j++) {
      const x = start + (j + 0.5) * (stop - start) / count;
      windowBay(f, x, 2.68, 1.02, 2.22, j, 0, 3);
      windowBay(f, x, 2.68, 4.83, high ? 2.38 : 1.07, j, 0, 3);
    }
    f.band(0, f.length, head, coping, 0.12, masonry[2], -0.31);
    f.band(0, f.length, coping, coping + 0.19, 0.24, lintel, -0.36);
  }
  side(front[1], front[2], 3, true, 1.38);
  side(front[3], front[0], 3, true, 0, 1.38);
  side(rear[1], ring[0], 2);
  side(ring[1], rear[4], 2);
  side(rear[5], rear[0], 4);
  const roof = 5.08;
  mass.block(shop, { top: roof, tone: masonry[2], roof: roofs[1] });
  roofSheets(decks, shop, roof + 0.024, 0, 0.91);
  brickFace(brick, rear[4], rear[5], 6.48, masonry[2], roof);
  for (let i = 1; i < shop.length; i++) {
    const a = shop[i], b = shop[(i + 1) % shop.length];
    const f = face(mass, a, b);
    brickFace(brick, a, b, roof, masonry[2], 0, { scale: 0.92 });
    shade(shadows, a, b);
    f.band(0, f.length, roof, roof + 0.24, 0, masonry[2], -0.26);
    f.band(0, f.length, roof + 0.24, roof + 0.35, 0.06, precast, -0.31);
    if (i === 4) {
      f.band(0.68, f.length - 0.68, 0, 3.93, 0.06, slate);
      f.band(0.48, f.length - 0.48, 3.93, 4.16, 0.47, bronze);
    } else if (f.length > 3) {
      const n = Math.ceil(f.length / 5.2), pitch = f.length / n;
      for (let j = 0; j < n; j++) {
        windowBay(f, (j + 0.5) * pitch, pitch - 1.03, 2.17, 1.87, j, 0, 4);
      }
    }
  }
}
