import { curb } from '../PlazaApproach.js';
import { FRONTAGE } from '../materials.js';
import { around, brickBlock, face, shopWindows, storefront, windowBay } from './StreetFront.js';

const { brick, masonry, lintel, precast, cornice, roofs, slate, silver, sky, recess, windows, officeGlass, shop } = FRONTAGE;

// Continuous ribbons of glazing with a shadowed head and thin metal stops.
function lights({ band, panel }, l, r, base, top, cols, rows) {
  const dx = (r - l) / cols, dy = (top - base) / rows;
  panel(l, r, base, top, slate, 0.05);
  for (let j = 0; j < cols; j++) {
    const x = l + j * dx;
    for (let i = 0; i < rows; i++) {
      const y = base + i * dy;
      const high = (j + i * 5) % 13 === 2 ? shop : sky;
      panel(x + 0.05, x + dx - 0.05, y + 0.045, y + dy - 0.075,
        i ? officeGlass[(j + i) % 4] : recess, 0.084, high);
    }
    if (j) band(x - 0.04, x + 0.04, base, top, 0.15, windows[2]);
  }
  band(l, r, base - 0.13, base, 0.18, cornice);
  band(l, r, top, top + 0.12, 0.22, slate);
}

// Virginia Arts Festival. Bank Street faces the pavilion. A tall slot
// separates the office wing from the big rehearsal room window.
function artsCentre(mass, { ring }) {
  const bank = face(mass, ring[0], ring[1]);
  const north = face(mass, ring[1], ring[2]);
  mass.block(ring, { top: 13.9, tone: precast, roof: roofs[1] });
  around(mass, ring, (f, i) => {
    const { length: w, band, panel } = f;
    if (w < 2) return;
    band(0, w, 0, 0.52, 0.13, cornice);
    for (let y = 1.1; y < 13.7; y += 1.1) panel(0, w, y, y + 0.036, cornice, 0.03);
    band(0, w, 13.24, 13.94, 0.16, lintel, -0.28);
    if (i < 2 || w < 6) return;
    for (const y of [1.15, 6.15, 10.26]) {
      lights(f, 0.81, w - 0.81, y, y + 1.45, Math.ceil(w / 2), 1);
    }
  });
  // The stone is hung in large panels with narrow open joints.
  // Turn the pale reveals back to the glazing on all four sides.
  function cladding(f, l, r, base, top, depth, cols, rows) {
    const dx = (r - l) / cols, dy = (top - base) / rows;
    f.band(l, r, base, top, depth - 0.08, cornice);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x = l + i * dx, y = base + j * dy;
      f.band(x + 0.02, x + dx - 0.02, y + 0.019, y + dy - 0.019, depth, lintel, depth - 0.1);
      f.panel(x + 0.02, x + dx - 0.02, y + 0.019, y + dy - 0.019,
        (i + j) % 3 ? precast : FRONTAGE.masonry[4], depth + 0.012, lintel);
    }
  }
  const { band, panel, length: w } = bank;
  lights(bank, 0, 4.6, 1.1, 3.37, 4, 2);
  lights(bank, 0, 1.92, 3.45, 13.21, 2, 5);
  for (let j = 0; j <= 5; j++) {
    const y = 3.42 + j * 1.95;
    band(-0.24, 2.15, y, y + 0.14, 0.67, slate);
  }
  cladding(bank, 1.92, 13.34, 3.5, 13.97, 1.06, 5, 1);
  band(4.61, 13.34, 0.53, 3.49, 0.14, precast);
  for (const y of [1.48, 2.42, 3.37]) panel(4.61, 13.34, y, y + 0.045, cornice, 0.156);
  lights(bank, 13.34, 20.77, 3.79, 12.54, 6, 3);
  cladding(bank, 13.34, 20.77, 12.54, 13.97, 1.06, 3, 1);
  band(14.28, 16.37, 3.5, 12.54, 1.15, precast);
  shopWindows(bank, 17.04, 6.52, true);
  band(13.46, 20.77, 3.42, 3.76, 2.43, slate);
  band(13.38, 20.85, 3.76, 3.91, 2.56, silver);
  band(20.77, 23.15, 0, 3.4, 0.21, lintel);
  band(20.77, 23.15, 3.4, 16.24, 1.31, lintel, -4.3);
  panel(21.4, 21.6, 4.22, 15.65, slate, 1.34);
  band(20.63, 23.29, 16.24, 16.43, 1.46, slate, -4.44);
  lights(bank, 23.15, w, 0.86, 3.08, 12, 2);
  lights(bank, 24.32, w - 1.03, 4.39, 12.25, 10, 3);
  for (const x of [23.15, w - 1.03]) cladding(bank, x, x + 1.03, 3.08, 13.97, 1.38, 1, 5);
  cladding(bank, 24.18, w - 1.03, 3.08, 4.39, 1.38, 6, 1);
  cladding(bank, 24.18, w - 1.03, 12.25, 13.97, 1.38, 6, 1);
  // Recess the rehearsal window behind a bronze inner lining.
  for (const y of [4.39, 12.07]) band(24.18, w - 1.03, y, y + 0.18, 1.03, FRONTAGE.bronze);
  for (let j = 1; j < 10; j++) {
    const x = 24.32 + j * (w - 25.35) / 10;
    band(x - 0.07, x + 0.07, 4.39, 12.25, 0.46, slate);
    panel(x - 0.05, x + 0.05, 4.39, 12.25, silver, 0.48);
  }
  // Return the gallery glass and the projecting stone surround around
  // Charlotte's corner. The stair volume stands above the metal attic.
  lights(north, 0, 9.5, 0.86, 3.08, 7, 2);
  const stair = face(mass, ring[3], ring[4]);
  lights(stair, 0.44, stair.length - 0.44, 1.13, 13.22, 2, 6);
  for (let j = 0; j <= 6; j++) {
    const y = 1.08 + j * 12.09 / 6;
    stair.band(0.24, stair.length - 0.24, y, y + 0.13, j ? 0.49 : 0.2, slate);
  }
  stair.band(0, stair.length, 13.94, 15.47, 0.12, precast, -5.46);
  stair.band(-0.16, stair.length + 0.16, 15.47, 15.66, 0.32, slate, -5.62);
  for (const y of [5.45, 9.88]) lights(north, 1.22, 10.49, y, y + 1.72, 6, 1);
  cladding(north, 0, 1.22, 3.08, 13.97, 0.72, 1, 5);
  cladding(north, 10.49, north.length, 3.08, 13.97, 0.72, 2, 5);
  for (const [a, b] of [[3.08, 5.45], [7.17, 9.88], [11.6, 13.97]]) {
    cladding(north, 1.22, 10.49, a, b, 0.72, 4, 1);
  }
  // The dark metal penthouse steps up over the offices. A recessed
  // centre bay leaves the tall entry pier distinct against the sky.
  for (const [l, r, top] of [[0.32, 19.8, 15.83], [23.64, w - 0.52, 14.91]]) {
    const attic = bank.rect(l, r, -0.42, -15.32);
    mass.block(attic, { base: 13.9, top, tone: slate, roof: roofs[1] });
    around(mass, attic, ({ length, band, panel }) => {
      const n = Math.round(length / 2.4);
      for (let i = 0; i < n; i++) {
        panel(length * i / n + 0.025, length * (i + 1) / n - 0.025, 13.97, top,
          windows[2], 0.026, officeGlass[1]);
      }
      band(-0.16, length + 0.16, top, top + 0.21, 0.18, slate, -0.27);
    });
  }
}

// Station 1 across St Paul's. The tall apparatus bays have a lower,
// flat roof. The occupied wing carries a hipped metal roof.
function stationOne(mass, bricks, { ring }) {
  const tone = masonry[0];
  brickBlock(mass, bricks, ring, 6.58, tone);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (w < 2) return;
    band(0, w, 0, 2.46, 0.041, lintel);
    band(0, w, 2.46, 2.64, 0.047, precast);
    band(-0.17, w + 0.17, 6.4, 6.73, 0.36, slate, -0.26);
    if (i === 4 || i === 6) {
      const n = i === 4 ? 4 : 1, dx = w / n;
      for (let j = 0; j < n; j++) {
        const l = dx * j + 0.63, r = dx * (j + 1) - 0.63;
        lights(f, l, r, 0.14, 5.01, 6, 6);
        for (let k = 0; k <= 6; k++) {
          const t = l + k * (r - l) / 6;
          band(t - 0.055, t + 0.055, 0.05, 5.01, 0.19, lintel);
          const y = 0.14 + k * 4.87 / 6;
          f.panel(l, r, y - 0.056, y + 0.056, silver, 0.2);
        }
        band(l - 0.23, r + 0.23, 5.01, 5.4, 0.51, lintel);
      }
    } else if (i === 1) {
      lights(f, 0.72, 5.57, 0.8, 2.43, 5, 2);
      shopWindows(f, 10.23, 8.9, true);
      band(5.48, 15.02, 3.24, 3.58, 1.69, lintel);
    } else if (w > 5) {
      const n = Math.round(w / 5);
      for (let j = 0; j < n; j++) windowBay(f, (j + 0.5) * w / n, 2.62, 3.15, 2.24, j + i);
    }
  });
  const front = face(mass, ring[1], ring[2]), w = front.length;
  const hall = front.rect(0, w, 0.49, -14.3);
  mass.block(hall, { base: 3.64, top: 8.93, tone, soffit: true });
  around(mass, hall, (f, i) => {
    const { length, band } = f;
    lights(f, 3.27, length - 3.27, 5.34, 8.43, i % 2 ? 6 : 12, 3);
    for (const x of [1.92, length - 1.92]) {
      lights(f, x - 0.42, x + 0.42, 3.85, 8.75, 1, 4);
      for (const d of [-0.48, 0.48]) band(x + d - 0.056, x + d + 0.056, 3.64, 8.93, 0.19, lintel);
    }
  });
  const eaves = front.rect(-0.88, w + 0.88, 1.39, -15.18);
  const ridge = front.rect(6.42, w - 6.42, -6.78, -7.01);
  mass.block(eaves, { base: 8.93, top: 9.21, tone: silver, edges: false, soffit: true });
  mass.loft(eaves, ridge, 9.21, 11.74, windows[3], { cap: true });
  front.band(6.36, w - 6.36, 11.74, 11.91, -6.7, silver, -7.09);
}

// Smaller brick buildings behind the festival and at the bend.
function bankStreet(mass, bricks, { ring, id }) {
  const corner = id === 407402140;
  const top = corner ? 9.48 : 12.29;
  brickBlock(mass, bricks, ring, top, corner ? brick[0] : masonry[1]);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (w < 3) return;
    const main = i === (corner ? 2 : 7);
    const n = Math.max(1, Math.round(w / 5.18)), dx = w / n;
    band(0, w, 0, 0.56, 0.14, cornice);
    band(0, w, 4.14, 4.42, 0.38, lintel);
    band(0, w, top - 0.47, top + 0.46, 0.28, masonry[2], -0.34);
    band(-0.22, w + 0.22, top + 0.46, top + 0.68, 0.53, lintel, -0.49);
    for (let j = 0; j < n; j++) {
      const x = dx * (j + 0.5);
      if (main) storefront(f, x, dx - 0.64, j === Math.floor(n / 2), j % 2 ? slate : null);
      else windowBay(f, x, dx * 0.67, 1, 2.58, j, 0, 3);
      for (let k = 0; k < (corner ? 1 : 2); k++) {
        const y = 5.15 + 3.64 * k;
        windowBay(f, x, dx * 0.61, y, 2.48, j + k, 0, 3);
        band(x - dx * 0.33, x + dx * 0.33, y + 2.48, y + 2.74, 0.31, precast);
      }
      if (main) band(j * dx, j * dx + 0.32, 4.42, top - 0.47, 0.35, masonry[2]);
    }
    if (main) {
      band(w * 0.31, w * 0.69, top + 0.68, top + 1.59, 0.18, masonry[2], -0.43);
      band(w * 0.31 - 0.19, w * 0.69 + 0.19, top + 1.59, top + 1.79, 0.39, lintel, -0.58);
      band(2.8, 10.5, top, top + 2.12, -4.22, cornice, -9.71);
      band(2.6, 10.7, top + 2.12, top + 2.38, -4.02, slate, -9.88);
    }
  });
}

export function addCharlotte(mass, b, bricks) {
  switch (b.id) {
    case 407402134: artsCentre(mass, b); break;
    case 407402677: stationOne(mass, bricks, b); break;
    case 407402140:
    case 407402071: bankStreet(mass, bricks, b); break;
    default: return false;
  }
  return true;
}

// Charlotte ends of the two service courts. Keep the entire sidewalk
// at grade across each apron and raise the kerbs only beyond the walk.
function serviceCourts({ brick, walks, grass }, kerbs, asphalt, mass) {
  // Align the loading doors and garage with the gaps in the median.
  // The two flares meet in a short tongue of pavers at the centre pier.
  for (const [l, r] of [[-11.38, -1.23], [0.29, 9.83]]) {
    const apron = d => [[l - d, 124.97], [l - d, 122.88], [l - 0.28 - d, 121.77],
      [l - 1.14 - d, 120.94], [l - 2.06 - d, 120.54], [r + 2.06 + d, 120.54],
      [r + 1.14 + d, 120.94], [r + 0.28 + d, 121.77], [r + d, 122.88], [r + d, 124.97]];
    kerbs.shape(apron(0.33));
    asphalt.shape(apron(0));
  }
  walks.ribbon([[-41, 122.32], [-41, 125.12]], 8.31, false);
  walks.ribbon([[-21.38, 122.18], [14.54, 121.59]], 2.42, false);

  // A service lane runs from West Charlotte between the podium and
  // the backs of the shops. Join the existing east-west service aisle.
  const x = -217.6, half = 3.52, radius = 5.36, start = 109.68;
  const turn = (sign, extra) => Array.from({ length: 13 }, (_, j) => {
    const t = j * Math.PI / 24;
    return [x + sign * (half + radius - (radius - extra) * Math.sin(t)),
      start + radius - (radius - extra) * Math.cos(t)];
  });
  for (const [layer, extra] of [[kerbs, 0.36], [asphalt, 0]]) {
    const left = x - half - extra, right = x + half + extra;
    layer.shape([...turn(-1, extra), [left, 153.54 + extra], [-209.9, 153.54 + extra],
      [-209.9, 147.48 - extra], [right + 1.2, 146.9 - extra], [right, 145.61],
      ...turn(1, extra).reverse()]);
    // Complete the sweep from the loading aisle into the return
    // behind the shops. Keep the route across the forecourt flush.
    layer.shape([[left, 152], [left, 157.8], [left + 0.78, 159.63],
      [right - 0.78, 159.63], [right, 157.8], [right, 152]]);
  }
  brick.shape([[-226.4, 110], [-200.1, 110], [-200.1, 132.1], [-209.2, 132.1],
    [-209.2, 146.8], [-209.2, 162.92], [-226.4, 162.92]]);
  walks.ribbon([[-224.01, 111.26], [-223.95, 157.36]], 2.55, false);
  walks.ribbon([[-202.1, 111.54], [-202.1, 129.93], [-210.69, 129.92], [-210.69, 146.1]], 2.43);
  grass.shape([[-212.7, 115.4], [-204.48, 115.4], [-204.48, 127.95], [-212.7, 127.95]]);
  walks.ribbon([[-223.95, 157.36], [-223.95, 161.32], [-211.36, 161.32]], 2.55);
  // Span all four podium doors, which take bays five to eight on
  // the 44 m east wall. Leave a continuous walk across the apron.
  const from = 131.35, to = 150.3;
  walks.shape([[-226.1, from], [-221.12, from], [-221.12, to], [-226.1, to]]);
  for (const sign of [-1, 1]) {
    const a = x + sign * (half + 0.17);
    curb([...turn(sign, 0.17).slice(10), [a, sign < 0 ? from : 145.36]], kerbs, mass);
    if (sign < 0) curb([[a, to], [a, 157.54]], kerbs, mass);
  }
  // The lawn opposite follows the tapered road edge. Stop the raised
  // gutter before the flush Granby crossing at the tip of the green.
  curb([[-242.3, 103.4], [-237.8, 104.43], [-205.75, 104.54], [-196.2, 104.72],
    [-186.89, 105.06], [-181.65, 105.28], [-180, 105.39]], kerbs, mass);
}

// Run the kerb down into a level apron between the two bevels.
function taper(x, z, sign, run, mass) {
  const strip = (length, w) => {
    const end = x + sign * length, l = Math.min(x, end), r = Math.max(x, end);
    return [[l, z - w], [r, z - w], [r, z + w], [l, z + w]];
  };
  mass.loft(strip(run, 0.16), strip(0.06, 0.134), 0, 0.105, cornice, { cap: true });
}

function pavilionWalk(walks, kerbs, asphalt, mass) {
  // Follow the public walk as it drifts away from the travel lane.
  // Ease back to the garage crossing and the radius at Bank Street.
  const edge = [[17.4, 120.08], [41, 120.25], [65.9, 120.46], [68.4, 120.73], [71, 120.73]];
  curb(edge, kerbs, mass);
  taper(17.4, 120.08, -1, 1.35, mass);
  asphalt.shape([[16.05, 119.3], [71, 119.3], ...edge.slice().reverse(), [16.05, 120.08]]);
  walks.shape([[16.05, 120.25], [41, 120.42], [65.9, 120.63], [68.4, 120.9],
    [68.4, 122.35], [16.05, 122.12]]);
  // Flare the two paved forecourts under the pavilion gables. Two
  // level walks from Charlotte pass between the trees and the posts.
  for (const [x, sign, end] of [[62, 1, 74.4], [20, -1, 14.4]]) {
    walks.shape([[x, 138.9], [x + sign * 1.9, 138.9], [x + sign * 4.2, 141.26],
      [end, 141.26], [end, 146.74], [x + sign * 4.2, 146.74], [x + sign * 1.9, 149.1], [x, 149.1]]);
  }
  for (const x of [30.5, 44.5]) {
    walks.shape([[x - 2.25, 122.36], [x + 2.25, 122.36], [x + 1.42, 124.5],
      [x + 1.42, 130.82], [x + 2.8, 132.4], [x - 2.8, 132.4], [x - 1.42, 130.82], [x - 1.42, 124.5]]);
  }
}

// Brick borders around the mapped concrete walks, below the crossings.
// Keep the three broad stairs and the drive at the east end in stone.
export function charlottePaving({ brick, walks, grass }, roads, kerbs, asphalt, mass) {
  serviceCourts({ brick, walks, grass }, kerbs, asphalt, mass);
  bankJunction(roads, { brick, walks, grass }, kerbs, asphalt, mass);
  // The stair aprons are cut to the actual flight widths in Podium.
  // Brick fills the spaces between them, including the verge beside
  // the crossing. Turn the stone kerb down before the zebra stripes.
  brick.shape([[-72, 95.88], [138, 94.75], [138, 104.42], [-72, 104.25]]);
  const edge = [[77.92, 104.39], [83.1, 104.32], [118.38, 104.38], [137.3, 104.41]];
  curb(edge, kerbs, mass);
  asphalt.shape([...edge, [137.3, 105.13], [77.92, 105.23]]);
  for (const [x, sign] of [[71, 1], [77.92, -1]]) taper(x, 104.39, sign, 1.6, mass);
  walks.shape([[70.97, 103.72], [77.93, 103.72], [76.71, 104.56], [72.31, 104.56]]);
  brick.ribbon([[-66.8, 122.7], [10.6, 122.7]], 3.88, false);
  brick.ribbon([[65.7, 126], [65.7, 160]], 6.86, false);
  brick.ribbon([[90.15, 125], [89.7, 163.7]], 4.12, false);
  brick.ribbon([[112, 127], [150, 127]], 7.3, false);
  pavilionWalk(walks, kerbs, asphalt, mass);
  // West of Granby the street narrows beside the long triangular green.
  grass.shape([[-243, 98.74], [-178.94, 98.74], [-179.35, 104.92], [-237.6, 104.13], [-243, 102.84]]);
  brick.ribbon([[-240, 98.42], [-179, 98.42]], 1.07, false);
  brick.ribbon([[-235, 111.28], [-179, 111.86]], 3.12, false);
}

// The east end of the terrace looks down Bank between the festival
// lawn and the arts centre. Curve the gutters into the two corners,
// leaving the entire crossing flush between the tangents.
function bankJunction(roads, { brick, walks, grass }, kerbs, asphalt, mass) {
  const bank = roads.find(r => r.id === 20587031);
  const [[x, z], [u, v]] = bank.pts.slice(1, 3);
  for (const side of [-1, 1]) {
    const edge = (t, offset) => [x + (u - x) * (t - z) / (v - z) + side * (bank.width / 2 + offset), t];
    const strip = (a, b, l, r) => {
      const loop = [edge(a, l), edge(b, l), edge(b, r), edge(a, r)];
      return side < 0 ? loop : loop.reverse();
    };
    kerbs.shape(strip(126, 164, -0.12, 0.52));
    mass.loft(strip(126, 164, 0, 0.32), strip(126, 164, 0.032, 0.288),
      0, 0.116, cornice, { cap: true });
    brick.shape(strip(120.4, 166, 0, side < 0 ? 9.9 : 5.4));
    grass.shape(strip(129.3, 162, 0.52, side < 0 ? 3.48 : 1.19));
    const r = 5.45, start = 120.52;
    for (const [layer, inset] of [[kerbs, 0.45], [asphalt, 0]]) {
      const arc = Array.from({ length: 13 }, (_, i) => {
        const angle = i * Math.PI / 24;
        return edge(start + r - (r - inset) * Math.sin(angle), r - (r - inset) * Math.cos(angle));
      });
      layer.shape([edge(start - 0.28, -0.3), ...arc]);
    }
  }
  // Carry the Charlotte walk around the theatre and along the glazed
  // entry. Leave a broad paved forecourt on the axis of the canopy.
  // The mapped line hugs the stair tower. Widen the concrete out to
  // the Charlotte gutter for a clear route along the whole frontage.
  walks.shape([[89.9, 121.63], [92.3, 120.86], [113.5, 120.86], [115.9, 121.55],
    [115.9, 123.04], [89.9, 123.04]]);
  walks.shape([[87.8, 142.1], [89.6, 140.3], [92.2, 140.3], [92.1, 150.2], [89.4, 150.2], [87.8, 148.6]]);
  brick.shape([[86, 120.25], [145, 120.3], [145, 132], [111, 132], [111, 123.7], [86, 124.5]]);
  grass.shape([[117, 133.1], [142, 132.8], [142, 144.8], [117, 144.8]]);
  grass.shape([[117, 150], [138.5, 150], [141.3, 152.8], [141.3, 162.5], [117, 162.5]]);
  brick.shape([[108, 128], [117.2, 128], [117.2, 165.7], [108, 165.7]]);
}
