import { roofSheets } from './parts.js';
import { roper } from './Roper.js';
import { walker } from './College.js';
import { FRONTAGE } from '../materials.js';
import { display } from './GranbyRow.js';
import { around, brickFace, canopy, face, lights, sash, windowBay } from './StreetFront.js';

const { lintel, precast, cornice, masonry, slate, recess, silver, roofs, windows, bronze } = FRONTAGE;

// The Waterside lamp rows run between the old theatre entrance and
// the switching centre. Both faces follow their own surveyed lot lines.
export function southRow(granby, b, glass, decks) {
  switch (b.id) {
    case 408722003: roper(granby, b, glass); break;
    case 408722005: walker(granby, b, glass); break;
    case 408624598: exchange(granby, b.ring, glass); break;
    case 408624597: westShops(granby, b.ring, glass); break;
    case 408721997: theatre(granby, b.ring, glass, decks); break;
    case 408722000:
    case 408722001: narrowShop(granby, b, glass, decks); break;
    default: return false;
  }
  return true;
}

// Cylindrical housings stand proud of the lower, pale roof at 325.
// A short rolled lip and a darker inset lid keep the outline legible
// from both the hotel and the near sidewalk.
function roofDrum(mass, [x, z], base, height, radius) {
  const circle = r => Array.from({ length: 24 }, (_, i) => {
    const a = Math.PI * i / 12;
    return [x + r * Math.cos(a), z + r * Math.sin(a)];
  });
  const top = base + height;
  mass.block(circle(radius + 0.24), { base, top: base + 0.35, tone: slate, edges: false });
  mass.loft(circle(radius), circle(radius), base + 0.35, top, cornice);
  mass.block(circle(radius + 0.035), { base: top - 0.47, top: top - 0.22, tone: silver, edges: false });
  mass.block(circle(radius + 0.075), { base: top, top: top + 0.16, tone: lintel, roof: roofs[1], edges: false });
}

function exchange({ mass, brick, formwork, glass: shops }, ring, glass) {
  const f = face(mass, ring[3], ring[4]);
  const { length: w, band, point, rect, panel } = f;
  const top = 9.68;
  mass.block(ring, { top, tone: masonry[1], roof: lintel });
  // The pale square panels stop at a deep blue-grey shop fascia.
  band(0, w, 4.11, 10.38, 0.24, precast, -0.55);
  brickFace(formwork, point(0, 0.24), point(w, 0.24), 10.38, lintel, 4.11);
  for (let i = 1; i < 12; i++) {
    const x = w * i / 12;
    panel(x - 0.02, x + 0.02, 4.11, 10.38, cornice, 0.28);
  }
  for (const y of [5.68, 7.25, 8.82]) panel(0, w, y, y + 0.045, cornice, 0.28);
  band(0, w, 10.38, 10.55, 0.32, silver, -0.65);
  band(0, w, 3.69, 4.36, 0.51, slate, -0.1);
  band(0, w, 4.36, 4.47, 0.56, silver, -0.1);
  for (let j = 0; j < 3; j++) {
    const x = (j + 0.5) * w / 3;
    display(shops, f, x, w / 3 - 0.54, j === 1);
    const bay = face(mass, point(x - 2.31, 0.28), point(x + 2.31, 0.28));
    lights(glass, bay, 0, 4.62, 5.66, 7.32, 4, slate, j);
    band(x - 2.39, x + 2.39, 5.52, 5.66, 0.45, silver);
    band(x - 2.39, x + 2.39, 7.32, 7.46, 0.41, lintel);
  }
  for (let j = 0; j <= 3; j++) {
    const x = j * w / 3;
    band(Math.max(0, x - 0.27), Math.min(w, x + 0.27), 0, 3.69, 0.22, slate);
  }
  // Long brick utility elevation on the hotel lane. The parapet steps
  // down towards the loading doors at the Madison Mews end.
  around(mass, ring, (wall, i) => {
    if (i > 2) return;
    const { length, band, panel, point } = wall;
    const n = i === 2 ? 9 : i === 1 ? 3 : 2;
    brickFace(brick, point(0), point(length), top, masonry[1]);
    band(0, length, 0, 0.56, 0.08, masonry[2]);
    for (let j = 0; j < n; j++) {
      const l = length * j / n, r = length * (j + 1) / n;
      const crown = i === 2 && j >= 6 ? 10.36 : 9.96;
      band(l, r, top, crown, 0.04, masonry[1], -0.45);
      band(l, r, crown, crown + 0.14, 0.16, lintel, -0.52);
      band(l, l + 0.49, 0.56, top, 0.16, masonry[1]);
      brickFace(brick, point(l, 0.16), point(l + 0.49, 0.16), top, masonry[1], 0.56, { scale: 1 });
      if (i === 2 && j >= 5) {
        lights(glass, wall, l + 1.04, r - 0.59, 5.66, 7.32, 4, slate, j);
        windowBay(wall, (l + r) / 2 + 0.23, 3.27, 1.21, 2.04, j, 0, 3);
      } else {
        panel(l + 1, r - 0.6, 5.49, 7.7, recess, 0.06);
        for (let k = 0; k < 9; k++) panel(l + 1.1, r - 0.7, 5.6 + k * 0.22, 5.7 + k * 0.22, windows[1], 0.1);
        if (i === 1 || j === 3) {
          panel(l + 0.92, r - 0.56, 0.02, 3.56, slate, 0.11);
          band(l + 0.78, r - 0.42, 3.56, 3.83, 0.47, cornice);
        }
      }
      band(l + 0.49, r, 5.32, 5.49, 0.12, precast);
    }
  });
  for (const [x, depth, h, r] of [[3.27, 5.3, 3.32, 1.34], [7.13, 7.3, 4.54, 1.55],
    [11.63, 5.89, 3.76, 1.43], [15.55, 8.2, 4.83, 1.28]]) {
    roofDrum(mass, point(x, -depth), top, h, r);
  }
  // Service plant is set back along the party wall, leaving the
  // white membrane visible around the banks of screened equipment.
  for (const d of [17, 32]) {
    const plant = rect(10.5, 16.7, -d, -d - 11);
    mass.block(plant, { base: top, top: top + 1.98, tone: cornice, roof: roofs[1] });
    around(mass, plant, ({ panel, band, length }) => {
      panel(0.27, length - 0.27, top + 0.32, top + 1.8, slate, 0.04);
      for (let x = 1.4; x < length - 0.36; x += 1.4) panel(x, x + 0.1, top + 0.32, top + 1.8, silver, 0.09);
      band(0, length, top + 1.98, top + 2.15, 0.09, silver, -0.29);
    });
  }
}

// The west parcel combines two storefronts. Raise only the three-storey
// southern shop over the mezzanine roof next door. Keep the surveyed
// service stair and the recesses around it on Madison Mews.
function westShops({ mass, brick, glass: shops }, ring, glass) {
  const f = face(mass, ring[6], ring[7]);
  const { length: w, point, band, rect } = f;
  const split = w * 0.42, top = 12.16;
  mass.block(ring, { top: 9.43, tone: masonry[2], roof: roofs[0] });
  const loft = [point(split), ring[7], ring[0], ring[1], point(split, -40.1)];
  mass.block(loft, { base: 9.43, top, tone: masonry[0], roof: roofs[1] });
  for (let j = 0; j < 5; j++) {
    const back = face(mass, ring[j], ring[j + 1]);
    const h = j === 0 ? top : 9.43;
    brickFace(brick, ring[j], ring[j + 1], h, masonry[0]);
    if (j === 0 || j === 2) {
      back.panel(0.71, 2.86, 0.05, 3.15, slate, 0.06);
      windowBay(back, back.length / 2, 2.58, 5, 2.19, j, 0, 3);
    }
  }
  brickFace(brick, loft[4], loft[0], top, masonry[0], 9.43);
  brickFace(brick, point(split), point(w), top, masonry[0]);
  band(0, split, 0, 10.04, 0.04, lintel, -0.47);
  for (const x of [0, split - 0.52]) band(x, x + 0.52, 0, 10.14, 0.24, precast);
  const upper = face(mass, point(0, 0.06), point(split, 0.06));
  lights(glass, upper, 0.55, split - 0.55, 4.24, 5.66, 4, bronze);
  for (let i = 0; i < 3; i++) sash(glass, upper, 1.53 + i * (split - 3.06) / 2, 1.26, 6.21, 8.71, i);
  band(0, split, 9.05, 9.33, 0.36, cornice);
  band(-0.06, split + 0.06, 10.04, 10.29, 0.54, lintel, -0.53);
  display(shops, upper, split / 2, split - 1, true);
  canopy(mass, f, 0.28, split - 0.28, 3.06, 3.89, 1.11, slate);
  for (let j = 0; j < 2; j++) {
    const l = split + j * (w - split) / 2, r = l + (w - split) / 2;
    display(shops, f, (l + r) / 2, r - l - 0.67, j === 0);
    for (const y of [4.63, 8.4]) {
      lights(glass, f, l + 0.49, r - 0.49, y, y + 2.65, 3, bronze, j);
      band(l + 0.38, r - 0.38, y - 0.17, y, 0.21, lintel);
    }
    band(l, l + 0.31, 0, top, 0.16, masonry[2]);
  }
  band(split, w, 3.74, 4.09, 0.3, bronze);
  band(split, w, top - 0.85, top - 0.53, 0.37, lintel);
  band(split, w, top, top + 0.63, 0.12, masonry[2], -0.46);
  band(split - 0.07, w, top + 0.63, top + 0.77, 0.25, cornice, -0.54);
  const centre = (split + w) / 2;
  mass.loft(rect(centre - 1.56, centre + 1.56, -8, -27), rect(centre - 0.15, centre + 0.15, -8, -27),
    top, top + 0.94, windows[1], { cap: true });
}

// The original Granby entrance to the NorVa. A pediment, paired
// pilasters and two single openings interrupt the broad dark glazing
// of the side wings. The auditorium itself faces Monticello.
function theatre({ mass, brick, formwork, glass: shops }, ring, glass, decks) {
  const f = face(mass, ring[2], ring[3]);
  const { length: w, rect, band, point } = f;
  const c = w / 2, top = 12.41;
  // Carry the old lobby behind the two display wings. Lower the
  // connecting roof so the auditorium reads separately above it.
  const deck = 10.74, lobby = [ring[0], ring[1], point(0, -0.36), point(w, -0.36), ring[4]];
  mass.block(lobby, { top: deck, tone: masonry[1], roof: roofs[1] });
  brickFace(brick, lobby[3], lobby[4], deck, masonry[1], 7.53);
  roofSheets(decks, lobby, deck + 0.035, 2);
  const head = rect(0, w, -0.36, -6.17);
  roofSheets(decks, head, top + 0.035, 0);
  mass.block(head, { base: deck, top, tone: masonry[1], roof: roofs[2] });
  around(mass, head, (wall, i) => {
    if (i === 2) brickFace(brick, wall.point(0), wall.point(wall.length), top, masonry[1], deck);
  });
  const screen = face(mass, lobby[2], lobby[3]);
  brickFace(formwork, lobby[2], lobby[3], top, lintel, 3.74);

  // Return the coping to the taller auditorium wall. A narrow roof
  // light follows the axis of the former lobby behind the gable.
  for (const x of [0.24, w - 0.24]) {
    for (const [near, far, height] of [[0, 4.7, 13.62], [4.7, 8.4, 12.78], [8.4, 23.97, 11.36]]) {
      band(x - 0.24, x + 0.24, deck, height, -near, masonry[1], -far);
      const flank = x < c ? [point(0, -far), point(0, -near)] : [point(w, -near), point(w, -far)];
      brickFace(brick, ...flank, height, masonry[1], deck);
      band(x - 0.31, x + 0.31, height, height + 0.16, 0.06 - near, lintel, -far);
    }
  }
  // A raised glazed monitor runs down the centre of the lobby.
  const light = rect(c - 2.41, c + 2.41, -6.43, -20.4);
  mass.block(light, { base: deck, top: deck + 0.96, tone: slate });
  around(mass, light, (side, i) => lights(glass, side, 0.13, side.length - 0.13, deck + 0.22, deck + 0.94, i % 2 ? 9 : 3, bronze));
  mass.loft(rect(c - 2.55, c + 2.55, -6.31, -20.52), rect(c - 0.12, c + 0.12, -7.64, -19.19),
    deck + 0.96, deck + 1.78, windows[1], { cap: true, soffit: true });
  band(c - 0.14, c + 0.14, deck + 1.78, deck + 1.92, -7.61, silver, -19.22);
  for (const side of [-1, 1]) {
    const x = c + side * 7.13;
    display(shops, screen, x, 6.18, false);
    for (const y of [4.83, 8.41]) {
      lights(glass, screen, x - 3.01, x + 3.01, y, y + 2.83, 4, recess, y < 8 ? 2 : 3);
      band(x - 3.1, x + 3.1, y - 0.14, y, 0.16, precast, -0.36);
    }
    for (const [base, high] of [[3.86, 4.69], [7.66, 8.27], [11.24, 11.93]]) {
      band(x - 3.1, x + 3.1, base, high, 0, lintel, -0.36);
    }
    const end = side < 0 ? 0 : w - 0.87;
    band(end, end + 0.87, 0, 12.98, 0.13, lintel, -0.41);
    const jamb = c + side * 3.79;
    band(jamb - 0.35, jamb + 0.35, 0, 12.05, 0, lintel, -0.36);
  }
  band(c - 3.6, c + 3.6, 0, top, 0, cornice, -0.36);
  band(0, w, 11.93, top, 0.39, precast, -0.36);
  band(0, w, top, top + 0.57, 0.22, lintel, -0.43);
  band(0, w, top + 0.57, top + 0.68, 0.32, slate, -0.54);
  band(c - 3.56, c + 3.56, 3.75, top, 0.21, lintel);
  display(shops, f, c, 5.17, true);
  canopy(mass, f, c - 2.73, c + 2.73, 2.96, 3.92, 1.61, slate);
  const centre = face(mass, point(c - 3, 0.24), point(c + 3, 0.24));
  for (const y of [5.15, 9.05]) lights(glass, centre, 1.95, 4.05, y, y + 2.49, 2, bronze, 2);
  for (const side of [-1, 1]) {
    const x = c + side * 3.12;
    band(x - 0.51, x + 0.51, 0, 4.21, 0.26, precast);
    band(x - 0.42, x + 0.42, 4.21, 11.67, 0.47, lintel);
    band(x - 0.57, x + 0.57, 11.67, 12.07, 0.65, precast);
    const jamb = c + side * 1.24;
    band(jamb - 0.16, jamb + 0.16, 4.99, 7.79, 0.39, precast);
    const finial = (r, d) => rect(x - r, x + r, 0.34 + d, 0.34 - d);
    band(x - 0.39, x + 0.39, 12.98, 13.49, 0.8, precast, -0.13);
    mass.loft(finial(0.19, 0.19), finial(0.28, 0.28), 13.49, 14.13, lintel);
    mass.loft(finial(0.28, 0.28), finial(0.035, 0.035), 14.13, 14.52, lintel, { cap: true });
  }
  band(c - 1.76, c + 1.76, 7.84, 8.13, 0.56, precast);
  band(c - 3.74, c + 3.74, 4, 4.24, 0.58, lintel);
  band(c - 3.97, c + 3.97, 12.05, 12.39, 0.78, precast);
  const gable = (r, d) => rect(c - r, c + r, d, -1.63);
  mass.loft(gable(3.87, 0.64), gable(0.04, 0.64), 12.39, 14.21, lintel, { cap: true });
  mass.loft(gable(3.22, 0.71), gable(0.04, 0.71), 12.54, 14.02, precast, { cap: true });
  for (const sign of [-1, 1]) {
    const rake = u => rect(u - 0.24, u + 0.24, 0.93, 0.33);
    mass.loft(rake(c + sign * 3.93), rake(c), 12.5, 14.36, lintel, { cap: true, soffit: true });
  }
}

// The Monticello alley terminates in two open galleries and an
// exterior stair. Recess the back wall inside the Granby shop lot.
function rearGallery(mass, glass, { point, band, rect, length: w }, top) {
  const back = face(mass, point(0, -1.87), point(w, -1.87));
  back.panel(0, w, 0, top, masonry[2], 0.03);
  for (const a of [0, w - 0.71]) band(a, a + 0.71, 0, top, 0.04, masonry[0], -1.87);
  band(0.71, w - 0.71, 10.78, top, 0.04, masonry[0], -1.87);
  for (const y of [0, 3.73, 7.33]) {
    lights(glass, back, 1.07, 3.39, y + 0.07, y + 2.81, 2, bronze);
    lights(glass, back, 4.29, w - 1.06, y + 0.74, y + 2.81, 3, bronze);
    if (!y) continue;
    band(0.71, w - 0.71, y - 0.24, y, 0.08, slate, -1.87);
    for (const h of [y + 0.48, y + 1.02]) band(0.71, w - 0.71, h, h + 0.09, 0.08, bronze, -0.03);
    for (let i = 1; i < 6; i++) {
      const x = 0.71 + (w - 1.42) * i / 6;
      band(x - 0.05, x + 0.05, y, y + 1.02, 0.07, bronze, -0.02);
    }
  }
  mass.loft(rect(1.42, 1.76, 0.01, -0.91), rect(5.93, 6.27, 0.01, -0.91), 3.73, 7.33, slate, { cap: true });
  mass.loft(rect(1.48, 1.62, 0.01, -0.08), rect(5.99, 6.13, 0.01, -0.08), 4.75, 8.35, bronze, { cap: true });
}

// The two single lots between the theatres have different street
// sections. The brick loft runs back to the open stair. Next door a
// high parapet screens a lower dining room and its recessed mezzanine.
function narrowShop({ mass, brick, formwork, glass: shops }, { ring, id }, glass, decks) {
  const north = id === 408722001;
  const f = face(mass, north ? ring.at(-1) : ring[0], north ? ring[0] : ring[1]);
  const { length: w, point, band, rect } = f, mid = w / 2;
  const back = face(mass, ring[1], ring[2]);
  const rear = north
    ? [back.point(0, -1.87), back.point(back.length, -1.87), ring[3]]
    : ring.slice(2);
  const roof = north ? 12.47 : 7.53;
  const inset = north ? 0.32 : 1.22;
  const body = [point(0, -inset), point(w, -inset), ...rear];
  mass.block(body, { top: roof, tone: masonry[2], roof: roofs[north ? 2 : 0] });
  roofSheets(decks, body, roof + 0.035, 0);
  around(mass, body, (side, i) => {
    if (!i) return;
    if (north && i === 2) rearGallery(mass, glass, side, roof);
    else brickFace(brick, side.point(0), side.point(side.length), roof, masonry[2]);
    side.band(0, side.length, roof, roof + 0.32, 0.02, masonry[2], -0.28);
    side.band(0, side.length, roof + 0.32, roof + 0.44, 0.08, cornice, -0.35);
  });
  // Pull the double door behind two angled display windows. The
  // limestone threshold stays inside the lot at the sidewalk level.
  const hood = north ? 1.9 : 2.31;
  const frame = [point(0.46, -0.16), point(mid - 1.45, -0.16), point(mid - 1.1, -inset + 0.03),
    point(mid + 1.1, -inset + 0.03), point(mid + 1.45, -0.16), point(w - 0.46, -0.16)];
  for (let i = 0; i < frame.length - 1; i++) {
    const pane = face(mass, frame[i], frame[i + 1]);
    if (i === 2) lights(glass, pane, 0, pane.length, 0.04, 3.1, 2, bronze, 2);
    else if (i % 2) lights(glass, pane, 0, pane.length, 0.39, 3.1, 1, bronze, 1);
    else display(shops, pane, pane.length / 2, pane.length, false);
    pane.band(0, pane.length, 0, i === 2 ? 0.04 : 0.39, 0.11, bronze, -0.09);
  }
  band(0, w, 0, 0.025, 0, lintel, -inset);
  band(0, w, 3.08, 3.39, 0.09, bronze, -inset);
  const transom = face(mass, point(0, -0.085), point(w, -0.085));
  lights(glass, transom, 0.44, w - 0.44, 3.39, 4.22, 6, bronze, 1);
  band(mid - hood, mid + hood, 3.06, 3.26, 0.59, bronze, -0.16);
  band(0, w, 4.22, 4.54, 0.24, north ? slate : lintel, -inset);

  if (north) {
    // Three deep bays over the shop. The outer brick piers rise past
    // the eaves, enclosing the recessed attic between the party walls.
    brickFace(brick, body[0], body[1], roof, masonry[0], 4.54);
    const upper = face(mass, body[0], body[1]);
    const pitch = (w - 0.9) / 3;
    for (let j = 0; j <= 3; j++) {
      const x = 0.45 + j * pitch, outer = j === 0 || j === 3;
      const r = outer ? 0.44 : 0.21, top = outer ? 13.61 : 11.62;
      band(x - r, x + r, outer ? 0 : 4.54, top, 0.13, masonry[0], -inset);
      brickFace(brick, point(x - r, 0.13), point(x + r, 0.13), top, masonry[0], outer ? 0 : 4.54, { scale: 1 });
      if (outer) {
        band(x - r, x + r, 0, 0.66, 0.18, precast);
        band(x - r - 0.04, x + r + 0.04, top, top + 0.19, 0.29, lintel, -0.61);
      }
      if (j === 3) break;
      const centre = x + pitch / 2;
      for (const y of [4.91, 8.46]) {
        sash(glass, upper, centre, 1.37, y, y + 2.53, j + 1);
        band(centre - 0.84, centre + 0.84, y - 0.17, y, 0.04, lintel, -inset);
        band(centre - 0.84, centre + 0.84, y + 2.55, y + 2.84, -0.06, precast, -inset);
      }
    }
    band(0, w, 11.58, 11.88, 0.29, precast, -inset);
    band(0.6, w - 0.6, 11.88, 12.64, 0, masonry[0], -0.54);
    brickFace(brick, point(0.89), point(w - 0.89), 12.64, masonry[0], 11.88);
    band(0.73, w - 0.73, 12.64, 13.12, 0.03, precast, -0.62);
    mass.loft(rect(0, w, 0.25, -0.61), rect(0, w, 0.87, -0.61), 13.12, 13.46, cornice, { soffit: true });
    band(0, w, 13.46, 13.63, 0.93, lintel, -0.67);
    return;
  }

  // Set the gallery and its continuous dark glazing a full bay back
  // from the pale street frame. Carry the high screen down in steps
  // towards the low roof over the rear rooms.
  for (const x of [0, w - 0.57]) {
    band(x, x + 0.57, 0, 10.16, 0.13, precast, -1.39);
    band(x, x + 0.57, 0, 0.68, 0.18, cornice, -0.1);
    band(x, x + 0.57, roof, 9.64, -1.39, masonry[1], -3.33);
    band(x, x + 0.57, roof, 8.86, -3.33, masonry[1], -5.49);
  }
  const upper = face(mass, body[0], body[1]);
  lights(glass, upper, 0.49, w - 0.49, 4.54, 7.24, 5, bronze, 2);
  for (const y of [4.66, 5.51]) band(0.57, w - 0.57, y, y + 0.09, 0.03, bronze, -0.065);
  for (let i = 0; i < 32; i++) {
    const x = 0.57 + (w - 1.14) * (i + 0.5) / 32;
    band(x - 0.022, x + 0.022, 4.54, 5.51, 0, bronze, -0.04);
  }
  band(0, w, 7.24, 7.53, 0.49, lintel, -1.39);
  band(0, w, 7.53, 10.16, 0, precast, -1.39);
  brickFace(formwork, point(0.58), point(w - 0.58), 10.16, lintel, 7.53);
  band(0.56, w - 0.56, 9.5, 9.72, 0.17, cornice, -0.04);
  band(0, w, 10.16, 10.39, 0.34, lintel, -1.49);
  const light = rect(1.55, w - 1.55, -5.5, -15.54);
  mass.block(light, { base: roof, top: roof + 0.55, tone: slate });
  mass.loft(light, rect(mid - 0.12, mid + 0.12, -6.34, -14.7), roof + 0.55, roof + 1.41, windows[1], { cap: true });
}
