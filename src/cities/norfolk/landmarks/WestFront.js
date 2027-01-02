import { FRONTAGE, leafTints } from '../materials.js';
import { doors } from './NorthTrim.js';
import { dentils, flatArch, rainLeader } from './FreemasonJoinery.js';
import { courtRoof, roofLight } from './Tazewell.js';
import { roofSheets } from './parts.js';
import { around, balcony, brickFace, canopy, face, lights, sash, windowBay } from './StreetFront.js';
import { brickHead, crownBrackets, mansardDormer, mansardSeams, yorkBase, yorkCanopy, yorkWindow } from './BelmontTrim.js';
import { llewellynBay } from './BoulevardShops.js';
import { factoryLight } from './BoulevardTrim.js';
import { parkAwning, shopDoor, shopLight, shopSash } from './FarragutShops.js';
import { dukeCourt, dukeReturn, fusionLevels } from './Fusion.js';
import { belmontDeck } from './BelmontDeck.js';
import { belmontBay, dukeBay } from './WestApartments.js';
import { studioSpan } from './StudioTerrace.js';
import { recreation, studioBay, studioFrame, studioScreen } from './WestCivic.js';
import { basementGrille, corniceDrops, mewsBay, rowLight, sillBox, terraceHip, workshopBay, yarmouthWall } from './Yarmouth.js';
import { historicWindow, houseEntry, houseGrid, terraceSash } from './WestHouses.js';

const { bronze, cornice, lintel, masonry, precast, recess, silver, slate,
  patina, windows } = FRONTAGE;
const [, , brown, buff] = masonry;

// Return walls against another mapped building have no openings. The
// residential wings screen the parking floors on the long elevations.
const shared = new Map([
  [1367399195, [0, 4]], [407402585, [12]], [1180514589, [0]],
  [407403056, [2]], [407401925, [1]], [407401924, [0, 2]],
]);

// Short canopies are cantilevered. The threshold, jambs and glazing
// stay within the depth of the old window panels at walking height.
function entry(glass, f, x, width, head, frame, hood) {
  const { panel, band } = f;
  const l = x - width / 2, r = x + width / 2;
  const leaf = Math.min(1.72, width - 0.3);
  lights(glass, f, l, r, 0.07, head, Math.max(2, Math.round(width / 0.95)), frame);
  panel(l, r, 2.29, 2.4, frame, 0.1);
  for (const t of [x - leaf / 2, x, x + leaf / 2]) panel(t - 0.047, t + 0.047, 0.06, 2.36, frame, 0.11);
  panel(l, r, 0.06, 0.23, frame, 0.105);
  for (const t of [l, r]) band(t - 0.1, t + 0.1, 0, head, 0.13, frame);
  for (const s of [-1, 1]) {
    const a = x + s * 0.147;
    band(a - 0.025, a + 0.025, 0.84, 1.56, 0.168, silver, 0.112);
  }
  if (hood) {
    band(l - 0.32, r + 0.32, head, head + 0.18, 0.97, hood);
    band(l - 0.34, r + 0.34, head + 0.18, head + 0.26, 1, silver);
  }
}

// The mid-century flats at the end of the Bute row. Canted lights
// flank the stair, with a much narrower sash at the lane corner.
function pictureBay(mass, glass, f, l, r, sill, head, seed) {
  const bay = [f.point(l), f.point(l + 0.49, 0.38), f.point(r - 0.49, 0.38), f.point(r)];
  const slab = (base, top, tone) => mass.block(bay, { base, top, tone, edges: false, soffit: true });
  slab(sill - 0.12, sill, precast);
  slab(head, head + 0.11, lintel);
  for (let j = 0; j < 3; j++) {
    const side = face(mass, bay[j], bay[j + 1]);
    const w = side.length;
    side.panel(0, w, sill, head, lintel, 0);
    glass.panel(bay[j], bay[j + 1], sill + 0.065, head - 0.065,
      windows[(seed + j) % 3], 0.019, FRONTAGE.sky);
    for (const x of [0, w - 0.055]) side.panel(x, x + 0.055, sill, head, lintel, 0.036);
    if (j === 1) side.panel(w / 2 - 0.03, w / 2 + 0.03, sill, head, lintel, 0.036);
    side.panel(0, w, sill + 0.69, sill + 0.75, lintel, 0.04);
  }
}

// The district inventory and sketch map show three successive commercial
// fronts east of the bay house. The aerial shows low roofs behind the
// cornices. Keep the gates on the existing brick walks in buteStoops.
function buteDisplay(mass, glass, bricks, f, gate, tone, floors, head) {
  const { point, band, length: w } = f;
  const l = gate - 0.96, r = gate + 0.96;
  const a = gate < w / 2 ? r + 0.39 : 0.39, b = gate < w / 2 ? w - 0.39 : l - 0.39;
  const depth = 0.69;
  const door = face(mass, point(l, -depth), point(r, -depth));
  entry(glass, door, 0.96, 1.82, head, bronze);
  // A flush apron runs all the way to the stone key at the old stair foot.
  band(l, r, 0, 0.054, floors === 1 ? 1.2 : 1.42, precast, -depth);
  for (const d of [0, 0.71]) band(l, r, 0.054, 0.057, d + 0.012, cornice, d - 0.012);
  for (const x of [l, r]) {
    band(x - 0.092, x + 0.092, 0, head, 0.093, lintel, -0.095);
    band(x - 0.122, x + 0.122, 0, 0.29, 0.135, cornice);
    band(x - 0.073, x + 0.073, 1.65, 2.13, 0.16, bronze, 0.09);
    band(x - 0.053, x + 0.053, 1.73, 2.05, 0.205, FRONTAGE.shop, 0.16);
  }
  const display = face(mass, point(a, -0.27), point(b, -0.27));
  const span = b - a;
  lights(glass, display, 0, span, 0.58, head, Math.round(span), slate);
  shopLight(display, span / 2, span, 0.58, head, true, { panels: false });
  band(a, b, 0, 0.58, 0, tone, -0.27);
  brickFace(bricks, point(a), point(b), 0.58, tone, 0, {});
  band(a - 0.065, b + 0.065, 0.47, 0.58, 0.103, precast, -0.27);
  const jamb = (start, end) => {
    brickFace(bricks, point(start), point(end), head, tone, 0, { offset: -end });
    band(start, end, 0, 0.29, 0.073, cornice);
  };
  const [first, second] = l < a ? [[l, r, depth], [a, b, 0.27]] : [[a, b, 0.27], [l, r, depth]];
  jamb(0, first[0]);
  jamb(first[1], second[0]);
  jamb(second[1], w);
  band(0, w, head, head + 0.15, 0.16, precast);
  if (floors === 1) {
    // The low frontage has a pediment over the entrance alone.
    plantedCurbs(mass, f, gate, [[a + 0.04, b - 0.04]]);
    const section = (half, d) => f.rect(gate - half, gate + half, d, 0);
    band(l - 0.23, r + 0.23, head, 3.18, 0.35, lintel);
    mass.loft(section(1.16, 0.24), section(0.025, 0.24), 3.18, 3.76, lintel, { cap: true });
    mass.loft(section(0.83, 0.26), section(0.025, 0.26), 3.25, 3.65, cornice);
    for (const s of [-1, 1]) {
      const u = gate + s * 1.2;
      mass.loft(f.rect(u - 0.112, u + 0.112, 0.33, 0), section(0.112, 0.33),
        3.14, 3.76, lintel, { cap: true });
    }
  } else {
    canopy(mass, f, a - 0.12, b + 0.12, 2.81, 3.17, 0.94, floors === 2 ? patina : slate);
    band(l - 0.18, r + 0.18, head, 3.13, 0.85, bronze);
  }
  const opening = (start, end, d) => [point(start), point(start, -d), point(end, -d), point(end)];
  return [...opening(...first), ...opening(...second)];
}

export function buteRow(mass, bricks, glass, decks, ring, front, rear, gate, floors, tone) {
  const head = 2.97, top = [4.08, 7.28, 10.24][floors - 1];
  const f = face(mass, ring[front], ring[front + 1]);
  const cuts = buteDisplay(mass, glass, bricks, f, gate, tone, floors, head);
  // The service lane flares at the shared corner. Splay the low shop
  // and recess the next loading bay below the original roof outlines.
  const back = face(mass, ring[rear], ring[rear + 1]);
  const lower = ring.slice();
  if (floors === 1) lower[rear] = back.point(1.47);
  if (floors === 2) {
    lower[rear] = face(mass, ring[rear], ring[rear - 1]).point(1.43);
    lower[rear + 1] = face(mass, ring[rear + 1], ring[rear + 2]).point(1.43);
  }
  const outline = [...lower.slice(0, front + 1), ...cuts, ...lower.slice(front + 1)];
  mass.block(outline, { top: head, tone, edges: false });
  mass.block(ring, { base: head, top, tone, roof: FRONTAGE.roofs[1], soffit: true, edges: false });
  roofSheets(decks, ring, top + 0.024, front);
  // Borrow light from above in the deep, windowless middle of each lot.
  if (floors < 3) {
    const d = floors === 1 ? -12 : -7;
    roofLight(mass, face(mass, f.point(0, d), f.point(f.length, d)), f.length / 2, top);
  }
  const vent = back.length * 0.64;
  back.band(vent - 0.68, vent + 0.68, top, top + 0.24, -2.07, slate, -3.54);
  back.band(vent - 0.56, vent + 0.56, top + 0.24, top + 0.62, -2.19, recess, -3.42);
  for (const y of [0.32, 0.46, 0.6]) {
    back.band(vent - 0.63, vent + 0.63, top + y, top + y + 0.055, -2.12, silver, -3.49);
  }
  around(mass, ring, (wall, i) => {
    const { length: w, band } = wall;
    const next = (i + 1) % ring.length;
    const splayed = ring[i] !== lower[i] || ring[next] !== lower[next];
    if (splayed) brickFace(bricks, lower[i], lower[next], head, tone, 0, {});
    const base = i === front || splayed ? head : 0;
    brickFace(bricks, ring[i], ring[next], top, tone, base, { rise: base });
    band(0, w, top, top + 0.24, 0, tone, -0.23);
    band(0, w, top + 0.24, top + 0.31, 0.045, precast, -0.27);
    if (i === front) {
      band(0, w, top - 0.15, top, 0.23, lintel);
      band(0, w, top - 0.22, top - 0.15, 0.14, cornice);
      if (floors === 2) {
        for (let j = 0; j < 3; j++) shopSash(glass, wall, (j + 0.5) * w / 3, 1.97, 3.56, j);
      } else if (floors === 3) {
        for (const y of [4.03, 7.21]) {
          pictureBay(mass, glass, wall, 2.84, w - 0.49, y, y + 2.08, 1);
          sash(glass, wall, gate, 1.26, y, y + 2.08, 2);
        }
      }
      return;
    }
    // Leave the party walls blind. Light the exposed east return and
    // the short ends facing the service lane, including the stepped ell.
    if (i !== rear && !(floors === 3 && i === 1)) return;
    const bays = i === rear ? 2 : 4;
    for (let k = 0; k < floors; k++) {
      const end = !k && splayed ? face(mass, lower[i], lower[next]) : wall;
      for (let j = 0; j < bays; j++) {
        const x = (j + 0.5) * end.length / bays, y = k * 3.18;
        if (i === rear && !k && !j) entry(glass, end, x, 1.83, 2.45, slate);
        else {
          sash(glass, end, x, 1.29, y + 1.02, y + 2.67, j + k);
          end.band(x - 0.77, x + 0.77, y + 0.92, y + 1.02, 0.17, precast);
        }
      }
    }
    if (i === rear && floors !== 2) rainLeader(mass, wall, w - 0.25, top, 0.13, bronze);
  });
}

function plantedCurbs(mass, { band, point }, x, spans) {
  // Return the curbs along the two grass strips. Keep the crowns
  // below the first bay sills and back from the lane crossing.
  for (const [a, b] of spans) {
    band(a, b, 0, 0.14, 0.74, precast, 0.62);
    band(a, b, 0, 0.1, 0.62, bronze, 0.05);
    const end = a < x ? a : b - 0.12;
    band(end, end + 0.12, 0, 0.14, 0.62, precast);
    const count = Math.round((b - a) / 0.67);
    for (let j = 0; j < count; j++) {
      const t = a + 0.16 + (b - a - 0.32) * (j + 0.5) / count;
      const crown = scale => Array.from({ length: 7 }, (_, k) => {
        const angle = j + k * 2 * Math.PI / 7;
        return point(t + scale * 0.39 * Math.cos(angle), 0.35 - scale * 0.29 * Math.sin(angle));
      });
      const high = 0.53 + 0.058 * Math.sin(2 * j);
      mass.loft(crown(0.65), crown(1), 0.1, high - 0.15, leafTints[4]);
      mass.loft(crown(1), crown(0.53), high - 0.15, high, leafTints[j % 4], { cap: true });
    }
  }
}

// Keep the two low brick cheeks outside the splayed walk in buteStoops.
// The short stone threshold meets its sill, even with the door set back.
function flatsEntry(mass, glass, bricks, f, x, depth) {
  const { point, band } = f;
  const door = face(mass, point(x - 1, -depth), point(x + 1, -depth));
  entry(glass, door, 1, 1.94, 2.62, bronze);
  band(x - 1, x + 1, 0, 0.075, 0.13, precast, -depth);
  for (const s of [-1, 1]) {
    const t = x + s * 1.14;
    band(t - 0.11, t + 0.11, 0, 0.43, 0.79, brown);
    brickFace(bricks, point(t - 0.11, 0.79), point(t + 0.11, 0.79), 0.43, brown, 0, {});
    band(t - 0.14, t + 0.14, 0.43, 0.5, 0.82, precast);
  }
  plantedCurbs(mass, f, x, [[2.7, x - 1.25], [x + 1.25, f.length - 0.31]]);
  for (let j = 0; j < 13; j++) {
    const a = x - 1.3 + j * 0.2;
    canopy(mass, f, a, a + 0.2, 2.66, 3.18, 1.18, j % 2 ? lintel : slate);
  }
}

export function buteFlats(mass, bricks, glass, decks, ring) {
  const red = masonry[0], top = 9.68;
  const front = face(mass, ring[2], ring[3]);
  const gate = 7.64, outline = [];
  around(mass, ring, (f, i) => {
    const { length: w, point, band } = f;
    outline.push(ring[i]);
    const brick = (a, b, low, high, back = 0) => {
      if (back) band(a, b, low, high, 0, red, -back);
      brickFace(bricks, point(a), point(b), high, red, low, { offset: -b, rise: low });
      if (!low) f.panel(a, b, 0, 0.27, bronze, 0.028, brown);
    };
    // Cut full-height reveals into the mapped wall, then close only
    // the spandrels. The large west windows face the parking lane.
    let start = 0;
    const stack = (x, width, type) => {
      const a = x - width / 2, b = x + width / 2;
      const stair = type === 'stair', bay = type === 'bay';
      const depth = stair ? 0.62 : 0.23;
      brick(start, a, 0, top);
      outline.push(point(a), point(a, -depth), point(b, -depth), point(b));
      if (stair) flatsEntry(mass, glass, bricks, f, x, depth);
      let low = stair ? 2.63 : 0;
      for (let k = stair ? 1 : 0; k < 3; k++) {
        const sill = k * 3.14 + (stair ? 0.22 : 0.8);
        const head = k * 3.14 + 2.58;
        brick(a, b, low, sill, depth);
        if (bay) pictureBay(mass, glass, f, a, b, sill, head, k);
        else {
          const panes = width > 1.5 ? 2 : 1;
          for (let j = 0; j < panes; j++) {
            sash(glass, f, a + width * (j + 0.5) / panes, width / panes - 0.055,
              sill, head, i + j + k, -depth);
          }
          band(a - 0.06, b + 0.06, sill - 0.097, sill, 0.083, precast, -depth);
        }
        low = head;
      }
      brick(a, b, low, top, depth);
      start = b;
    };
    if (i === 2) {
      stack(1.24, 1.08);
      stack(4.26, 3.16, 'bay');
      stack(gate, 2, 'stair');
      stack(10.38, 2.8, 'bay');
    } else if (i === 1 || i === 3) {
      for (let j = 0; j < 4; j++) {
        const x = w * (j + 0.5) / 4;
        stack(x - 1.76, 2.44);
        stack(x + 1.42, 1.04);
      }
    } else {
      for (const t of [0.17, 0.5, 0.83]) stack(w * t, 2.24);
    }
    brick(start, w, 0, top);
  });
  mass.block(outline, { top, tone: red, edges: false });
  // Close the reveals under a continuous parapet. The light membrane
  // and the plant sit down inside it, behind a thin folded coping.
  const { band, length } = front;
  const rear = face(mass, ring[0], ring[1]);
  const inside = [front.point(0.33, -0.33), rear.point(rear.length - 0.33, -0.33),
    rear.point(0.33, -0.33), front.point(length - 0.33, -0.33)];
  mass.block(ring, { base: top, top: top + 0.36, tone: red, holes: [inside], soffit: true, edges: false });
  mass.block(ring, { base: top + 0.36, top: top + 0.45, tone: lintel, holes: [inside], edges: false });
  roofSheets(decks, ring, top + 0.027, 2, 1.58);
  for (const d of [5.4, 23.6]) {
    band(1.23, 2.01, top, top + 1.38, -d, brown, -d - 0.64);
    band(1.16, 2.08, top + 1.38, top + 1.5, -d + 0.07, precast, -d - 0.71);
    band(7.4, 9.2, top, top + 0.23, -d, recess, -d - 1.4);
    band(7.48, 9.12, top + 0.23, top + 0.95, -d - 0.08, silver, -d - 1.32);
    band(7.6, 9, top + 0.95, top + 1, -d - 0.2, slate, -d - 1.2);
  }
}

// The Bute houses are narrow with an entrance to one side. Carry a
// separate entrance and cornice along each unit of the two longer rows.
function house(mass, glass, f, id, i, h, front, inset) {
  const { length: w, band } = f;
  const { floors, units, unit, bays, pitch, width, dy, opening, doorBay } = houseGrid(w, h, front, id);
  const trim = id % 2 ? lintel : precast;
  const detailed = yarmouthWall(id, i);
  const row = detailed && (id === 407401933 || id === 407403176);
  if (id === 407402941 && i >= 4 && i <= 6) mewsBay(f, h);
  if (detailed && w >= 5) corniceDrops(mass, f, h, units);
  if (front) {
    band(0, w, h - 0.46, h - 0.31, 0.16, trim);
    if (w > 4) {
      const n = Math.floor(w / 0.86);
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) * w / n;
        band(t - 0.075, t + 0.075, h - 0.34, h - 0.14, 0.24, trim);
      }
    }
  }
  for (let u = 0; u < units; u++) {
    if (u) band(u * unit - 0.14, u * unit + 0.14, 0.49, h - 0.48, 0.115, brown);
    for (let j = 0; j < bays; j++) {
      const x = u * unit + pitch * (j + 0.5);
      const door = front && j === doorBay;
      if (door) {
        const half = Math.min(0.77, pitch * 0.34);
        // Each jog in the Yarmouth row has its own front door. On
        // the straight terrace the doors repeat along a single face.
        const paint = row ? [bronze, patina, slate][(i + u) % 3] : id % 3 ? bronze : patina;
        const head = Math.min(2.63, dy - 0.52);
        houseEntry(mass, f, id, x, half, head, trim, detailed, paint, inset);
      }
      for (let k = door ? 1 : 0; k < floors; k++) {
        const { sill, head } = opening(k);
        const l = x - width / 2, r = x + width / 2;
        if (inset) {
          terraceSash(mass, glass, f, l, r, sill, head, id + i + j + k);
          if (k === 0) basementGrille(f, x);
        } else {
          sash(glass, f, x, width, sill, head, id + i + j + k);
          band(l - 0.12, r + 0.12, sill - 0.11, sill, 0.14, trim);
          if (detailed) rowLight(mass, f, x, width, sill, head, front, trim);
        }
        if (!front) continue;
        band(l - 0.12, r + 0.12, head + 0.07, head + 0.21, 0.14, trim);
        historicWindow(mass, f, id, l, r, sill, head, pitch, trim, row, inset);
        if (row && k === 1 && !door && (u + i + j) % 3 !== 0) {
          sillBox(mass, f, x, width, sill, i + u + j);
        }
      }
    }
  }
}

// The York service aisle ends at the wall. Return the brick into the
// opening, with a dark grille behind the last mapped point. Drop the
// protective curbs before they reach the crossing along the frontage.
function deckGate(mass, bricks, f, x, half, depth) {
  const { point, band } = f;
  const l = x - half, r = x + half;
  const gate = face(mass, point(l, -depth), point(r, -depth));
  gate.panel(0, gate.length, 0, 3.26, recess, 0.021);
  for (let j = 1; j < 15; j++) {
    const y = j * 0.216;
    gate.panel(0, gate.length, y, y + 0.05, FRONTAGE.windows[1], 0.051);
  }
  for (const u of [0.08, gate.length / 2, gate.length - 0.08]) {
    gate.band(u - 0.053, u + 0.053, 0, 3.26, 0.095, bronze);
  }
  // A jointed flush apron and a channel drain across the threshold.
  for (let j = 0; j < 4; j++) {
    const a = l + 0.28 + j * 1.6;
    band(a + 0.009, a + 1.591, 0, 0.014, 0.58, cornice, -depth);
  }
  band(l + 0.28, r - 0.28, 0, 0.018, 0.58, slate, 0.39);
  for (let j = 0; j < 32; j++) {
    const a = l + 0.31 + j * 0.2;
    band(a, a + 0.049, 0.018, 0.024, 0.57, silver, 0.4);
  }
  band(l, r, 3.26, 3.65, 0.12, precast, -depth);
  band(l - 0.26, r + 0.26, 3.23, 3.36, 0.23, lintel);
  for (const side of [-1, 1]) {
    const edge = x + side * half;
    const jamb = d => point(edge, d);
    brickFace(bricks, jamb(side < 0 ? 0 : -depth), jamb(side < 0 ? -depth : 0), 3.26, brown, 0, {});
    const kerb = (a, b, bevel) => {
      const mid = edge - side * 0.14;
      return f.rect(mid - 0.14 + bevel, mid + 0.14 - bevel, b, a);
    };
    for (const [a, b] of [[-depth, -1.12], [-1.1, 0.04], [0.06, 0.65]]) {
      mass.loft(kerb(a, b, 0), kerb(a, b > 0.1 ? b - 0.46 : b, 0.024),
        0, 0.145, precast, { cap: true });
    }
  }
}

// The companion wings share a garage but face opposite streets.
// Cut the ground floor independently so the York drive can pass
// under two upper bays without moving either row of windows.
function wingBase(mass, bricks, glass, f, count, driveBay, dy) {
  const { length: w, point, band } = f;
  const outline = [point(0)], pitch = w / count;
  let start = 0;
  const skin = (l, r, base, top) => brickFace(bricks, point(l), point(r), top, brown, base,
    { offset: w - r, rise: base });
  const pier = end => {
    skin(start, end, 0, dy);
    band(start, end, 0, 0.29, 0.087, cornice);
  };
  for (let j = 0; j < count; j++) {
    if (driveBay && j === 10) continue;
    const drive = driveBay && j === 9, door = j === 6;
    // Centre of the retained service aisle projected onto the York wall.
    const x = drive ? 42.49 : (j + 0.5) * pitch;
    const half = drive ? 3.48 : door ? 1.77 : 0.91;
    const depth = drive ? 2.36 : door ? 0.68 : 0.3;
    const l = x - half, r = x + half;
    pier(l);
    outline.push(point(l), point(l, -depth), point(r, -depth), point(r));
    start = r;
    if (drive) {
      deckGate(mass, bricks, f, x, half, depth);
      continue;
    }
    const back = face(mass, point(l, -depth), point(r, -depth));
    if (door) {
      entry(glass, back, half, 3.31, 2.97, bronze);
      yorkCanopy(mass, back, half, 4.38);
      band(l, r, 0, 0.038, 0.46, precast, -depth);
      for (const edge of [l, r]) {
        band(edge - 0.11, edge + 0.11, 0, 3.63, 0.19, lintel, -depth);
        band(edge - 0.11, edge + 0.11, 0, 0.14, 0.74, precast);
      }
      plantedCurbs(mass, f, x, [[x - 1.5 * pitch, l - 0.11], [r + 0.11, x + 1.5 * pitch]]);
    } else {
      band(l, r, 0, 0.89, 0, brown, -depth);
      skin(l, r, 0, 0.89);
      band(l, r, 0, 0.29, 0.087, cornice);
      sash(glass, back, half, 1.79, 0.89, 3.01, j);
      band(l - 0.09, r + 0.09, 0.78, 0.89, 0.16, lintel, -depth);
      brickHead(mass, f, x, 3.01);
    }
    band(l, r, 3.01, dy, 0, brown, -depth);
    skin(l, r, 3.01, dy);
  }
  pier(w);
  band(0, w, dy - 0.2, dy + 0.09, 0.28, lintel, -0.42);
  return outline;
}

// The gallery shows dark folded roofs above pale dormer cheeks and
// bracketed cornices. Carry the dormers round the exposed short end.
function wingRoof(mass, glass, f, l, r, h) {
  const foot = h + 1.37, rise = 3.14, inset = 2.14;
  const skirt = f.rect(l, r, 0.21, -9.85);
  const crown = f.rect(l + inset, r - inset, 0.21 - inset, inset - 9.85);
  mass.block(f.rect(l, r, 0, -9.85), { base: h, top: foot, tone: precast, edges: false });
  mass.loft(skirt, crown, foot, foot + rise, slate, { cap: true });
  around(mass, skirt, (side, i) => {
    mansardSeams(mass, side, foot, foot + rise, inset);
    if (i) side.band(-0.23, side.length + 0.23, foot - 0.18, foot, 0.27, lintel, -0.28);
    if (i === 2) return;
    const n = i ? 2 : 3;
    for (let j = 0; j < n; j++) {
      mansardDormer(mass, glass, side, side.length * (j + 1) / (n + 1), foot, inset / rise);
    }
  });
}

// Shallow arched transoms over the highest balcony lights. The dark
// drip follows the underside of the cream surround.
function wingArch(mass, f, x, y, half) {
  const section = (s, out) => f.rect(x - half * s, x + half * s, out, 0.025);
  for (const [width, rise, out, tone] of [[1.06, 0.44, 0.14, lintel], [0.97, 0.33, 0.17, patina]]) {
    for (let i = 0; i < 5; i++) {
      const a = 1 - i * 0.19, b = a - 0.19;
      mass.loft(section(a * width, out), section(b * width, out),
        y + rise * (1 - a * a), y + rise * (1 - b * b), tone, { cap: i === 4 });
    }
  }
}

// Cut through all three upper floors behind the balcony rails.
// The red brick wraps the free end of each wing beside the garage.
function wingUpper(mass, bricks, glass, f, count, york, dy, top) {
  const { length: w, point, band } = f;
  const outline = [point(0)], pitch = w / count;
  for (let j = 0; j < count; j++) {
    const bay = york ? j : count - 1 - j;
    const brick = count === 3 || bay >= 10;
    const rail = count === 3 ? j === 1 : [1, 4, 8, 10, 12].includes(bay);
    const a = j * pitch, b = a + pitch, x = (a + b) / 2;
    const half = rail ? 1.26 : 0.94, depth = rail ? 0.82 : 0.32;
    const l = x - half, r = x + half;
    const tone = brick ? masonry[0] : bay >= 5 && bay <= 7 ? buff : lintel;
    outline.push(point(l), point(l, -depth), point(r, -depth), point(r));
    const back = face(mass, point(l, -depth), point(r, -depth));
    const finish = (from, to, low, high) => {
      if (brick) {
        // Meet the perpendicular brick skin across the outside corner.
        const start = from === 0 ? -0.017 : from, end = to === w ? w + 0.017 : to;
        brickFace(bricks, point(start), point(end), high, tone, low, { offset: w - end, rise: low });
      } else f.panel(from, to, low, high, tone, 0.019);
    };
    finish(a, l, dy, top);
    finish(r, b, dy, top);
    let low = dy;
    for (let k = 1; k <= 3; k++) {
      const sill = k * dy + (rail ? 0.22 : 0.81), head = (k + 1) * dy - 0.69;
      band(l, r, low, sill, 0, tone, -depth);
      finish(l, r, low, sill);
      if (rail) {
        lights(glass, back, 0, 2 * half, sill, head, 2, bronze, k + j);
        back.panel(0, 2 * half, head - 0.56, head - 0.48, bronze, 0.11);
        balcony(back, half, 2 * half - 0.06, sill, depth + 0.25);
      } else {
        sash(glass, back, half, 1.84, sill, head, k + j);
        band(l - 0.07, r + 0.07, sill - 0.11, sill, 0.13, precast, -depth);
      }
      if (k === 3 && rail) wingArch(mass, f, x, head, half);
      if (brick || rail) band(l - 0.08, r + 0.08, head - 0.025, head + 0.1, 0.2, lintel, -depth);
      low = head;
    }
    band(l, r, low, top, 0, tone, -depth);
    finish(l, r, low, top);
  }
  band(0, w, top - 0.22, top + 0.13, 0.28, lintel, -0.3);
  return outline;
}

export function deckFront(mass, bricks, glass, ring, entrance, brickEnd, top) {
  const york = entrance === 0, dy = top / 4;
  const base = [], upper = [];
  around(mass, ring, (f, i) => {
    if (i !== entrance && i !== brickEnd) {
      base.push(ring[i]);
      upper.push(ring[i]);
      return;
    }
    const end = i === brickEnd, count = end ? 3 : 13;
    base.push(...wingBase(mass, bricks, glass, f, count, york && !end, dy));
    upper.push(...wingUpper(mass, bricks, glass, f, count, york, dy, top));

    // Mirror the skyline across the garage. The tall brick parapet
    // turns onto the side wall and steps down to the lower centre bays.
    const spans = end ? [[0, 3, 1.79]] :
      [[0, 3, 1.37], [3, 5, 0.42], [5, 8, 0.92], [8, 10, 0.42], [10, 13, 1.79]];
    const pitch = f.length / count;
    for (const [a, b, h] of spans) {
      const l = (york ? a : count - b) * pitch, r = (york ? b : count - a) * pitch;
      const brick = end || a === 10;
      f.band(l, r, top, top + h - 0.16, 0.17, brick ? masonry[0] : precast, -0.37);
      if (brick) brickFace(bricks, f.point(l, 0.17), f.point(r, 0.17), top + h - 0.16, masonry[0], top);
      f.band(l - 0.06, r + 0.06, top + h - 0.16, top + h, 0.48, lintel, -0.46);
      if (h > 1) crownBrackets(mass, f, l, r, top + h - 1.38);
      if (!end && a === 0) wingRoof(mass, glass, f, l, r, top);
    }
  });
  mass.block(base, { top: dy, tone: brown, edges: false });
  mass.block(upper, { base: dy, top, tone: precast, soffit: true, edges: false });
}

// The glazed stair occupies the second of the five bays on the west
// end. Carry its bronze divisions through the existing precast header.
// The headroom and cap are inferred from the storey below.
function belmontStair(mass, glass, decks, { band, rect }, x, top) {
  const l = x - 2.7, r = x + 2.7;
  const head = top + 3.03;
  const tower = rect(l, r, -0.28, -5.15);
  mass.block(tower, { base: top, top: head, tone: precast, edges: false });
  const screen = face(mass, tower[0], tower[1]);
  lights(glass, screen, 0.42, 4.98, top + 0.64, head, 4, bronze);
  for (const a of [l, r - 0.42]) band(a, a + 0.42, top + 0.53, head, 0.21, precast, -0.31);
  for (let j = -2; j <= 2; j++) {
    const u = x + j * 1.14;
    band(u - 0.047, u + 0.047, top + 0.64, head, 0.1, bronze, -0.24);
  }
  band(l + 0.42, r - 0.42, top + 2.12, top + 2.21, -0.11, bronze, -0.24);

  // Return the high lights along both cheeks. The doors face the
  // turning aisle, beneath a shallow hood clear of the parking row.
  for (const i of [1, 3]) {
    const side = face(mass, tower[i], tower[(i + 1) % 4]);
    lights(glass, side, 0.57, side.length - 0.57, top + 1.83, top + 2.75, 3, bronze, i);
    side.band(0, side.length, top + 1.69, top + 1.83, 0.16, lintel);
    side.band(0, side.length, top, top + 0.32, 0.09, cornice);
  }
  const exit = face(mass, tower[2], tower[3]);
  lights(glass, exit, 1.58, 3.82, top + 0.06, top + 2.42, 2, bronze);
  for (const a of [1.32, 3.82]) exit.band(a, a + 0.26, top, top + 2.5, 0.24, cornice);
  for (const u of [2.58, 2.82]) exit.band(u - 0.03, u + 0.03, top + 0.9, top + 1.53, 0.15, silver);
  exit.band(1.15, 4.25, top + 2.42, top + 2.56, 1.02, bronze);
  band(l - 0.14, r + 0.14, head, head + 0.24, 0.28, cornice, -5.31);
  const cap = rect(l - 0.29, r + 0.29, 0.43, -5.46);
  mass.block(cap, { base: head + 0.24, top: head + 0.39, tone: lintel, edges: false, soffit: true });
  roofSheets(decks, cap, head + 0.41, 0);
}

// The apartment wings share the long walls. Keep the ramp between
// the two cross aisles and one storey deep. Its low end continues
// under the west landing. Only the slab above that floor is cut.
export function belmontRoof(mass, glass, decks, ring, outline, top, tone) {
  const { rect, band, point } = face(mass, ring[0], ring[1]);
  const rise = top / 4, lower = top - rise;
  const start = 11.2, end = 44.8, near = 12.8, far = 18.6;
  const well = rect(start - 3, end, -near, -far);
  mass.block(outline, { top: lower, tone, roof: recess });
  mass.block(outline, { base: lower, top, holes: [well.reverse()], tone, roof: FRONTAGE.roofs[1], edges: false });
  band(start - 3, start, top - 0.28, top, -near, slate, -far);

  // The low end disappears into the shadow of the lower level.
  const throat = face(mass, point(start - 3, -near), point(start - 3, -far));
  throat.panel(0, throat.length, lower, top - 0.28, slate, 0.02, FRONTAGE.tires);
  for (const v of [near + 1.38, far - 1.38]) {
    band(start - 1.48, start - 1.32, top - 0.37, top - 0.28, 0.72 - v, lintel, -v - 0.72);
  }

  // Break the wearing surface at the opening, keeping the outer
  // edges on the surveyed skew, including the short west return.
  const [a, b, c, d] = rect(start, end, -near, -far);
  const [x, z] = ring[0], [u, v] = point(0, -1);
  const depthAt = ([a, b]) => (a - x) * (u - x) + (b - z) * (v - z);
  const left = depth => ring[0].map((a, i) => a + (ring[4][i] - a) * depth / depthAt(ring[4]));
  const right = depth => ring[1].map((a, i) => a + (ring[2][i] - a) * depth / depthAt(ring[2]));
  roofSheets(decks, [ring[0], ring[1], right(near), left(near)], top + 0.012, 0);
  roofSheets(decks, [b, right(near), right(far), c], top + 0.012, 0);
  roofSheets(decks, [left(far), right(far), ...ring.slice(2)], top + 0.012, 0);
  roofSheets(decks, [left(near), a, d, left(far)], top + 0.012, 0);
  roofSheets(decks, [d, a, b, c], lower + 0.012, 0, 1.16, rise / (end - start));

  // A low concrete upstand carries open rails along the drop.
  for (const v of [near - 0.15, far + 0.15]) {
    band(start, end, top, top + 0.26, 0.15 - v, precast, -v - 0.15);
    for (let j = 0; j <= 12; j++) {
      const u = start + 0.09 + (end - start - 0.18) * j / 12;
      band(u - 0.069, u + 0.069, top + 0.26, top + 1.13, 0.069 - v, bronze, -v - 0.069);
    }
    for (const y of [0.48, 0.77, 1.05]) {
      band(start, end, top + y, top + y + 0.08, 0.05 - v, silver, -v - 0.05);
    }
  }
  band(start - 0.34, start, top, top + 0.94, 0.3 - near, precast, -far - 0.3);
  band(start - 0.39, start + 0.05, top + 0.94, top + 1.07, 0.34 - near, lintel, -far - 0.34);

  for (const i of [1, 4]) {
    const wall = face(mass, ring[i], ring[(i + 1) % ring.length]);
    const stair = wall.length * 1.5 / 5;
    const spans = i === 4 ? [[0, stair - 2.7], [stair + 2.7, wall.length]] : [[0, wall.length]];
    for (const [l, r] of spans) {
      wall.band(l, r, top, top + 0.83, 0.085, precast, -0.2);
      wall.band(l, r, top + 0.83, top + 0.94, 0.14, lintel, -0.24);
    }
    if (i === 4) belmontStair(mass, glass, decks, wall, stair, top);
  }

  // Retain the two outside rows. Pull the centre stalls back from
  // the ramp mouth, leaving room to turn past the stair enclosure.
  for (const [depth, first, last] of [[1.2, 1, 16], [19.7, 3, 14], [31.2, 1, 16]]) {
    for (let i = first; i <= last; i++) {
      const x = 4 + i * 2.82;
      roofSheets(decks, rect(x - 0.052, x + 0.052, -depth, -depth - 5.1), top + 0.026, 0, 3.6);
      if (i === last) continue;
      const stop = depth + (depth > 30 ? 4.2 : 0.9);
      const shoe = inset => rect(x + 0.52 + inset, x + 2.3 - inset, -stop + 0.15 - inset, -stop - 0.15 + inset);
      mass.loft(shoe(0), shoe(0.066), top + 0.012, top + 0.16, precast, { cap: true });
    }
  }
}

// York has a three-storey podium under cream and tan upper bays.
// Group the paired windows and dark Juliet rails vertically, including
// the shorter companion wings across the street.
function apartments(mass, glass, f, id, h, front) {
  const { length: w, panel, band } = f;
  const york = id === 408753402, duke = id === 1180514588;
  const belmont = york || id === 407403056 || id === 407401925;
  const levels = id === 1367399195 ? fusionLevels(h) : null;
  const floors = levels ? levels.length - 1 : york ? 7 : duke ? 5 : 4;
  const dy = levels ? levels[1] : h / floors, split = york ? 3 : 1;
  const n = Math.max(1, Math.round(w / (duke ? 3.26 : 4.35))), pitch = w / n;
  const door = front ? Math.floor(n / 2) : -1;
  if (york) yorkBase(f, dy, pitch, door);
  for (let j = 0; j < n; j++) {
    const a = j * pitch, b = a + pitch, x = (a + b) / 2;
    const tower = j < 2 || j >= n - 2 || j % 9 < 2;
    const rail = !duke && n > 3 && (j % 5 === 1 || j === n - 1);
    const doorBay = j === door;
    if (belmont) {
      panel(a, b, dy * split, h - 0.16, tower ? buff : lintel, 0.033);
      if (tower) {
        band(a, b, h - 0.48, h - 0.29, 0.36, lintel);
        band(a, b, h - 0.29, h - 0.12, 0.46, precast);
        for (const t of [a + pitch * 0.21, b - pitch * 0.21]) {
          band(t - 0.13, t + 0.13, h - 0.78, h - 0.48, 0.28, lintel);
        }
      }
      if (j && (j % 9 === 2 || j % 9 === 0 || j === n - 2)) {
        band(a - 0.15, a + 0.15, dy * split, h - 0.23, 0.32, precast);
      }
    } else if (duke || id === 1367399195) {
      panel(a, b, dy, h - 0.23, j % 4 === 0 ? precast : lintel, 0.03);
      band(a, a + 0.22, dy, h - 0.19, 0.23, duke ? lintel : cornice);
    }
    const central = j === Math.floor(n / 2);
    const width = Math.min(duke ? 1.37 : 1.97, pitch * 0.62);
    if (duke) dukeBay(f, a, b, dy, width / 2, central);
    if (belmont) belmontBay(f, a, b, dy, floors, split, tower, rail, doorBay);
    if (york && !doorBay) yorkWindow(f, x, width / 2, dy - 0.55);
    if (doorBay) {
      entry(glass, f, x, Math.min(pitch - 0.61, 3.6), 2.97, slate, bronze);
      if (belmont) yorkCanopy(mass, f, x, pitch);
    }
    for (let k = doorBay ? 1 : 0; k < floors; k++) {
      const bottom = levels ? levels[k] : k * dy;
      const head = (levels ? levels[k + 1] : bottom + dy) - 0.55;
      if (rail && k >= split) {
        const half = Math.min(1.14, pitch * 0.35);
        lights(glass, f, x - half, x + half, bottom + 0.14, head, 2, bronze, k);
        balcony(f, x, half * 2 + 0.16, bottom + 0.15, 0.32);
      } else {
        const sill = bottom + (duke ? 0.48 : 0.87);
        if (duke) {
          lights(glass, f, x - width / 2, x + width / 2, sill, head, 2, bronze, j + k);
          panel(x - width / 2, x + width / 2, head - 0.58, head - 0.49, bronze, 0.108);
        } else sash(glass, f, x, width, sill, head, j + k, 0.017);
      }
    }
  }
  band(0, w, split * dy - 0.17, split * dy + 0.04, 0.26, lintel);
  if (belmont) band(0, w, h - dy - 0.06, h - dy + 0.07, 0.16, precast);
}

// A pale frame wraps the addition, turning the corner above the entry.
function studio(mass, glass, f, i, w) {
  const [start, end] = studioSpan(w, i);
  f.panel(start, end, 0, 0.32, bronze, 0.042, cornice);
  studioFrame(mass, glass, f, i, start, end);
  const n = Math.round(w / 4.7);
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * w / n;
    if (x < start || x > end) continue;
    if (i === 2 && j === 1) continue; // Full brick pier on Duke.
    const entrance = i === 3 && j === n - 1;
    studioBay(glass, f, x, w / n, entrance, j);
  }
}

function recessedBrick(mass, bricks, tone) {
  // Return the brick into each opening. Fill back to the recessed
  // plane above the lintel and below the stone without covering glass.
  return function wall(f, base, top, openings, depth) {
    const { length, band, point } = f;
    const back = face(mass, point(0, -depth), point(length, -depth));
    const cuts = [point(0)];
    function bond(l, r, y, h) {
      brickFace(bricks, point(l), point(r), h, tone, y, { offset: length - r, rise: y });
    }
    let start = 0;
    for (const [l, r, sill, head] of openings) {
      bond(start, l, base, top);
      const left = point(l), right = point(r), p = back.point(l), q = back.point(r);
      cuts.push(left, p, q, right);
      for (const [u, v] of [[left, p], [q, right]]) {
        brickFace(bricks, u, v, head, tone, sill, { rise: sill });
      }
      if (sill > base) {
        band(l, r, base, sill - 0.115, 0, tone, -depth);
        bond(l, r, base, sill - 0.115);
        band(l - 0.084, r + 0.084, sill - 0.115, sill, 0.107, precast, -depth);
      }
      if (top > head) {
        band(l, r, head, top, 0, tone, -depth);
        bond(l, r, head, top);
      }
      start = r;
    }
    bond(start, length, base, top);
    return { cuts, back };
  };
}

// Two low shopfronts on the west walks. The openings and roof fittings
// are estimates. Keep the existing wall heights and door axes, especially
// the offset stone landing in mewsPassage and the tight rear bend on York.
export function laneShop(mass, bricks, glass, decks, ring, { entrance, top, tone, york }) {
  const street = face(mass, ring[entrance], ring[entrance + 1]);
  const { length: w, band } = street;
  const wall = recessedBrick(mass, bricks, tone);
  const x = w * (york ? 0.5 : 0.75), head = york ? 3.18 : 2.82;
  const door = [x - 1.77, x + 1.77, 0, head];
  const bays = [[0.52, york ? door[0] - 0.59 : w / 2 - 0.34, 0.54, head], door];
  if (york) bays.push([door[1] + 0.59, w - 0.52, 0.54, head]);
  const depth = york ? 0.62 : 0.44;
  const { cuts, back } = wall(street, 0, top, bays, depth);
  entry(glass, back, x, 3.39, head, bronze);
  band(door[0], door[1], 0, 0.027, 0.13, precast, -depth);
  for (const u of [door[0], door[1]]) {
    band(u - 0.092, u + 0.092, 0, head, 0.088, lintel, -depth);
    band(u - 0.13, u + 0.13, 0, 0.36, 0.119, cornice);
  }
  function display(frame, [l, r, sill, h], seed) {
    lights(glass, frame, l, r, sill, h, Math.round(r - l), slate, seed);
    shopLight(frame, (l + r) / 2, r - l, sill, h, true, { panels: false });
  }
  for (const [j, bay] of bays.entries()) {
    if (bay === door) continue;
    display(back, bay, j);
    const [l, r] = bay;
    if (york) {
      canopy(mass, street, l - 0.12, r + 0.12, 2.87, 3.48, 1.07, patina);
      band(l - 0.12, r + 0.12, 2.71, 2.75, 1.08, lintel, 1.03);
    } else band(l - 0.12, r + 0.12, head, head + 0.17, 0.09, precast);
  }

  // High lights around the garden, with solid brick on the short
  // returns of the Mews dogleg. Stop the side coping behind the front.
  const outline = [], cap = top + (york ? 0.48 : 0.32);
  around(mass, ring, (f, i) => {
    if (i === entrance) {
      outline.push(...cuts);
      return;
    }
    const n = Math.floor(f.length / 3), pitch = f.length / (n || 1);
    const width = Math.min(2.79, pitch - 0.7);
    const openings = Array.from({ length: n }, (_, j) => {
      const middle = pitch * (j + 0.5);
      return [middle - width / 2, middle + width / 2, york ? 1.22 : 1.49, head];
    });
    const side = wall(f, 0, top, openings, 0.29);
    outline.push(...side.cuts);
    for (const [j, bay] of openings.entries()) {
      display(side.back, bay, i + j);
      f.band(bay[0] - 0.12, bay[1] + 0.12, head, head + 0.17, 0.075, brown);
    }
    f.band(0, f.length, top, top + 0.19, 0, tone, -0.24);
    f.band(i === entrance + 1 ? 0.29 : -0.04, f.length + (i === entrance - 1 ? -0.29 : 0.04),
      top + 0.19, top + 0.27, 0.058, precast, -0.3);
  });
  mass.block(outline, { top, tone, roof: FRONTAGE.roofs[1], edges: false });
  roofSheets(decks, ring, top + 0.024, entrance);
  band(0, w, top, cap, 0, tone, -0.3);
  brickFace(bricks, street.point(0), street.point(w), cap, tone, top, { rise: top });
  if (york) {
    // Raised centre between the two awnings. Leave the brick field bare.
    flatArch(mass, street, x, head, 1.82, 0.16);
    dentils(street, 0.09, w - 0.09, top - 0.18, 0.215);
    band(-0.06, w + 0.06, top - 0.05, top + 0.082, 0.31, lintel);
    const l = x - 2.11, r = x + 2.11;
    band(l, r, cap, cap + 0.47, 0, tone, -0.3);
    brickFace(bricks, street.point(l), street.point(r), cap + 0.47, tone, cap, { rise: cap });
    band(l - 0.08, r + 0.08, cap + 0.47, cap + 0.59, 0.14, precast, -0.39);
    for (const [a, b] of [[-0.06, l], [r, w + 0.06]]) {
      band(a, b, cap, cap + 0.11, 0.12, precast, -0.37);
    }
    for (const u of [w / 4, 3 * w / 4]) roofLight(mass, street, u, top + 0.024);
  } else {
    band(x - 2.04, x + 2.04, head, head + 0.1, 0.89, slate, -depth);
    band(x - 2.07, x + 2.07, head + 0.1, head + 0.16, 0.93, silver);
    band(0, w, top - 0.16, top - 0.05, 0.102, brown);
    band(-0.05, w + 0.05, cap, cap + 0.09, 0.124, precast, -0.36);
    courtRoof(mass, bricks, street, top + 0.024, x);
  }
}

// York Street beside the deck. Retain the two storeys at the street
// and step down to high workshop lights along the parking aisle. The
// split is estimated. Both halves follow the taper of the mapped walls.
export function yorkWorkshop(mass, bricks, glass, decks, ring) {
  const [a, b, c, d] = ring;
  const east = face(mass, b, c), west = face(mass, d, a);
  const split = 9.6;
  const turn = east.point(split), opposite = west.point(west.length - split);
  const front = [a, b, turn, opposite], rear = [opposite, turn, c, d];
  const street = face(mass, a, b), w = street.length;
  const red = masonry[0], head = 3.28, low = 4.32, high = 7.18;

  const wall = recessedBrick(mass, bricks, red);

  // An offset stone portal beside a single wide steel display. The
  // grille and the splayed stone approach sit flush with the brick walk.
  const door = [0.54, 2.5, 0, head], display = [3.01, w - 0.47, 0.63, head];
  const { cuts, back } = wall(street, 0, low, [door, display], 0.56);
  const x = (door[0] + door[1]) / 2;
  lights(glass, back, door[0], door[1], 0.045, head, 2, bronze);
  doors(back, x, 0.925, bronze);
  for (const u of [door[0] - 0.1, door[1] + 0.1]) {
    street.band(u - 0.1, u + 0.1, 0, head, 0.103, precast, -0.56);
    street.band(u - 0.14, u + 0.14, 0, 0.39, 0.152, cornice);
  }
  street.band(0.26, 2.78, head, head + 0.25, 0.157, lintel, -0.56);
  const edge = (i, d) => street.point(x + (i - 1.5) * (0.65 + d * 0.15), d * 1.89);
  for (let j = 0; j < 3; j++) {
    const l = j + 0.012, r = j + 0.988;
    mass.block([edge(l, 1), edge(r, 1), edge(r, 0), edge(l, 0)],
      { top: 0.026, tone: precast, edges: false });
  }
  street.band(door[0], door[1], 0, 0.036, 0, slate, -0.56);
  for (let j = 0; j < 5; j++) street.band(0.62, 2.42, 0.036, 0.041, -0.08 * j, silver, -0.08 * j - 0.027);
  const [l, r, sill] = display;
  lights(glass, back, l, r, sill, head, 4, slate);
  shopLight(back, (l + r) / 2, r - l, sill, head, true, { panels: false });
  canopy(mass, street, l - 0.19, r + 0.19, 3.07, 3.79, 1.21, FRONTAGE.tires);
  street.band(l - 0.19, r + 0.19, 2.91, 2.96, 1.222, precast, 1.18);

  // Thin brick piers between the high steel lights, set further apart
  // towards the deck. Keep a solid strip below the sashes by the cars.
  function side(f, count, base, top, sill, head, width) {
    const bays = Array.from({ length: count }, (_, j) => {
      const x = f.length * (j + 0.5) / count;
      return [x - width / 2, x + width / 2, sill, head];
    });
    const { cuts, back } = wall(f, base, top, bays, 0.34);
    for (const [j, [l, r]] of bays.entries()) {
      lights(glass, back, l, r, sill, head, 3, slate, j);
      back.panel(l, r, head - 0.57, head - 0.5, slate, 0.105);
      f.band(l - 0.11, r + 0.11, head, head + 0.18, 0.07, brown);
      if (j) {
        const u = l - (f.length / count - width) / 2;
        f.band(u - 0.19, u + 0.19, base, top, 0.096, red);
        brickFace(bricks, f.point(u - 0.19, 0.096), f.point(u + 0.19, 0.096), top, brown, base, { rise: base });
      }
    }
    return cuts;
  }

  // The planted bed behind the deck runs across this end wall.
  // Keep both lights above it and the narrow passage free of steps.
  const lane = face(mass, c, d);
  const lower = [...cuts, ...side(east, 6, 0, low, 1.86, 3.61, 3.08),
    ...side(lane, 2, 0, low, 1.65, 3.61, 2.28), ...side(west, 5, 0, low, 2.16, 3.61, 2.46)];
  mass.block(lower, { top: low, tone: red, roof: FRONTAGE.roofs[1], edges: false });
  roofSheets(decks, rear, low + 0.024, 1);

  // Three tall casements under a corbelled street parapet. The high
  // roof stops at the second pier, leaving a skylight on the lower span.
  const pitch = w / 3;
  const bays = [0, 1, 2].map(j => [j * pitch + 0.44, (j + 1) * pitch - 0.44, 4.49, 6.55]);
  const upper = wall(street, low, high, bays, 0.36);
  for (const [j, [l, r, sill, head]] of bays.entries()) {
    const mid = (l + r) / 2;
    lights(glass, upper.back, l, r, sill, head, 2, slate, j);
    upper.back.band(l, r, 5.83, 5.91, 0.12, slate);
    street.band(mid - 0.94, mid + 0.94, 6.55, 6.74, 0.108, brown);
    street.band(mid - 0.133, mid + 0.133, 6.53, 6.81, 0.146, precast);
  }
  const left = face(mass, opposite, a), right = face(mass, b, turn);
  const upperRing = [...upper.cuts, ...side(right, 2, low, high, 4.72, 6.55, 2.69),
    turn, ...side(left, 2, low, high, 4.72, 6.55, 2.69)];
  mass.block(upperRing, { base: low, top: high, tone: red, roof: FRONTAGE.roofs[1], edges: false });
  brickFace(bricks, turn, opposite, high, red, low, { rise: low });
  roofSheets(decks, front, high + 0.024, 1);
  around(mass, front, (f, i) => {
    const cap = i ? high + 0.32 : high + 0.84;
    f.band(0, f.length, high, cap, 0, red, -0.29);
    brickFace(bricks, f.point(0), f.point(f.length), cap, red, high, { rise: high });
    // Stop the lower coping behind the tall brick face on York.
    f.band(i === 1 ? 0.28 : -0.04, f.length + (i === 3 ? -0.28 : 0.04),
      cap, cap + 0.096, 0.07, precast, -0.36);
    if (i === 2) return;
    f.band(0, f.length, 4.03, 4.19, 0.139, precast);
  });
  street.band(0, w, 6.92, 7.02, 0.13, brown);
  for (let j = 0; j < 18; j++) {
    const u = (j + 0.5) * w / 18;
    street.band(u - 0.115, u + 0.115, 7.02, 7.24, 0.17, red);
  }
  street.band(-0.048, w + 0.048, 7.24, 7.38, 0.23, precast);
  yorkRoof(mass, bricks, rear, low);
  yorkCurb(mass, east);
}

// Fold the two glazed slopes over a low curb, with the ridge running
// parallel to the long walls. Keep the ridge back from the parapet.
function yorkRoof(mass, bricks, rear, base) {
  around(mass, rear, (f, i) => {
    if (!i) return;
    f.band(0, f.length, base, base + 0.31, 0, brown, -0.24);
    brickFace(bricks, f.point(0), f.point(f.length), base + 0.31, brown, base, { rise: base });
    f.band(-0.034, f.length + 0.034, base + 0.31, base + 0.4, 0.055, slate, -0.31);
    if (i !== 2) rainLeader(mass, f, i === 1 ? f.length - 0.44 : 0.44, base + 0.28, 0.16, slate);
  });
  const { length, band, rect } = face(mass, rear[0], rear[1]);
  const x = length / 2;
  band(x - 1.53, x + 1.53, base, base + 0.29, -3, slate, -14.6);
  const section = (half, d, end) => rect(x - half, x + half, -d, -end);
  mass.loft(section(1.48, 3.06, 14.54), section(0.064, 3.06, 14.54),
    base + 0.29, base + 1.13, FRONTAGE.windows[1]);
  for (let j = 0; j <= 8; j++) {
    const d = 3.06 + j * 1.435;
    mass.loft(section(1.53, d - 0.043, d + 0.043), section(0.092, d - 0.043, d + 0.043),
      base + 0.29, base + 1.17, silver, { cap: true });
  }
  band(x - 0.102, x + 0.102, base + 1.12, base + 1.21, -2.98, slate, -14.62);
}

// The lot narrows almost to nothing against the rear corner. Taper
// the last kerb stone to grade before the two lines meet.
function yorkCurb(mass, f) {
  const edge = u => 0.62 - 0.0198 * u;
  const inside = u => f.point(u, edge(u) - 0.15);
  const stone = (a, b) => [f.point(a, edge(a)), f.point(b, edge(b)), inside(b), inside(a)];
  for (let j = 0; j < 14; j++) {
    const a = 0.8 + j * 1.41, b = a + 1.39;
    mass.block([inside(a), inside(b), f.point(b), f.point(a)],
      { top: 0.023, tone: cornice, edges: false });
    mass.loft(stone(a, b), stone(j ? a : a + 0.77, j === 13 ? b - 0.77 : b),
      0, 0.115, precast, { cap: true });
  }
}

function workshop(mass, glass, f, h, front, id, i, inset) {
  const steelBays = id === 407402909 && i === 7;
  const park = id === 407402823;
  const { length: w, panel, band } = f;
  const floors = Math.max(1, Math.round(h / 4.1));
  // The diagonal walk grazes the end wall at Llewellyn. End the
  // last sill on a broader brick pier before the walk turns.
  const fork = id === 407403206 && (i === 0 || i >= 11);
  const width = fork && i === 0 ? w - 1.32 : w;
  const n = Math.max(1, Math.round(width / 4.8)), pitch = width / n;
  const dy = h / floors;
  for (let j = 0; j < n; j++) {
    const a = j * pitch, x = a + pitch / 2;
    const door = front && j === Math.floor(n / 2);
    const span = Math.min(3.96, pitch - 0.71);
    if (door) {
      const head = Math.min(3.05, dy - 0.54);
      if (park) shopDoor(mass, glass, f, x, span, head);
      else if (!inset) entry(glass, f, x, span, head, bronze, slate);
    } else {
      const sill = front ? 0.42 : 0.98;
      const top = dy - 0.7;
      lights(glass, f, x - span / 2, x + span / 2, sill, top, Math.max(2, Math.round(span)), slate, j);
      if (park) shopLight(f, x, span, sill, top, front);
      else panel(x - span / 2, x + span / 2, top - 0.78, top - 0.69, slate, 0.108);
      if (fork) llewellynBay(f, x, span, top);
    }
    if (steelBays) workshopBay(mass, glass, f, x, span, dy, front, door, j);
    else if (park && floors === 2) shopSash(glass, f, x, span * 0.79, dy, j);
    else {
      for (let k = 1; k < floors; k++) windowBay(f, x, span * 0.79, dy * k + 0.73, dy - 1.46, j + k, 0, 3);
    }
    if (park && i === 2) parkAwning(mass, f, x, pitch, span);
    if (front && !door) {
      const l = x - span / 2, r = x + span / 2;
      const y = 0.42;
      band(l - 0.087, r + 0.087, y - 0.096, y, 0.17, precast);
      band(l - 0.087, r + 0.087, dy - 0.7, dy - 0.52, 0.17, cornice);
      for (const d of [l, r]) band(d - 0.055, d + 0.055, y, dy - 0.7, 0.126, bronze);
    }
    if (j) band(a - 0.16, a + 0.16, 0.29, h - 0.34, 0.128, cornice);
  }
  if (floors > 1) band(0, w, dy - 0.16, dy + 0.04, 0.25, precast);
}

export function westWall(mass, glass, f, id, i, h, front, home, inset) {
  if (shared.get(id)?.includes(i)) return;
  if (id === 1180514588) {
    if (front) return dukeCourt(glass, f, h);
    if (i === 3 || i === 5) return dukeReturn(glass, f, i, h);
  }
  const { length: w, panel, band } = f;
  if (w < 0.24) return;
  if (!inset && id !== 1180514589) panel(0, w, 0, home ? 0.49 : 0.32, bronze, 0.042, cornice);
  band(0, w, h - 0.23, h - 0.12, 0.19, home ? bronze : cornice);
  band(0, w, h - 0.12, h + 0.04, 0.26, home ? lintel : precast, -0.18);
  if (w < 2.36) {
    if (home && w > 1.46) {
      const floors = h > 8.6 ? 3 : 2;
      for (let k = 0; k < floors; k++) {
        sash(glass, f, w / 2, 0.88, k * h / floors + 0.79, (k + 1) * h / floors - 0.68, i + k);
      }
    }
    return;
  }
  if (home) house(mass, glass, f, id, i, h, front, inset);
  else if (id === 407401924) belmontDeck(glass, f, h, front);
  else if (id === 407401693) recreation(mass, glass, f, front, i);
  else if (id === 1180514589) studio(mass, glass, f, i, w);
  else if ([408753402, 407403056, 407401925, 1367399195, 1180514588].includes(id)) {
    apartments(mass, glass, f, id, h, front);
  } else workshop(mass, glass, f, h, front, id, i, inset);
}

// Raised upper storeys retain the surveyed setbacks. Differentiate
// the continuous high windows of the halls from residential floor bays.
export function westUpper(mass, glass, outline, id, base, top) {
  around(mass, outline, (f, i) => {
    const { band, length: w } = f;
    const hall = id === 407401693;
    const screen = id === 407402585;
    const n = Math.max(1, Math.round(w / (hall ? 5.9 : 4.25)));
    const pitch = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      if (screen) {
        const l = x - pitch / 2, r = x + pitch / 2;
        f.panel(l, r, base, top, slate, 0.032);
        for (let t = 0; t < 5; t++) {
          const a = l + t * pitch / 5;
          f.panel(a, a + pitch * 0.15, base + 0.2, top - 0.31, recess, 0.073, windows[1]);
        }
      } else if (hall) {
        const half = pitch / 2 - 0.63;
        lights(glass, f, x - half, x + half, top - 2.61, top - 0.81, 4, bronze, i + j);
        band(x - half, x + half, top - 2.74, top - 2.61, 0.24, lintel);
      } else if (id === 407402909) {
        factoryLight(mass, glass, f, x, pitch - 0.89, base + 0.76, top - base - 1.51, i + j, true);
      } else sash(glass, f, x, 1.85, base + 0.69, top - 0.64, i + j);
    }
    if (screen) studioScreen(mass, f, base, top);
    band(0, w, top - 0.42, top - 0.25, 0.18, screen ? bronze : cornice);
    band(0, w, top - 0.25, top + 0.08, 0.34, screen ? slate : lintel, -0.38);
  });
}

// The narrow outbuilding between the two Yarmouth drives sits right
// against the brick crossing. Recess the doors and all their hardware
// inside the stone skirt. Only the roof projects over the end wall.
export function laneStore(mass, bricks, glass, ring) {
  const eave = 2.92, wall = masonry[2], paint = FRONTAGE.paint[4];
  const outline = [];
  around(mass, ring, (f, i) => {
    const { point, band, panel, length: w } = f;
    const brick = (l, r, base, high) => brickFace(bricks, point(l), point(r), high, wall, base,
      { offset: w - r, rise: base });
    outline.push(ring[i]);
    band(0, w, eave - 0.16, eave, 0.105, lintel, -0.18);
    if (i % 2) {
      brick(0, w, 0, eave);
      const x = w / 2;
      band(x - 0.39, x + 0.39, 1.93, 2.5, 0.043, recess);
      for (let k = 0; k < 6; k++) {
        const y = 1.96 + k * 0.09;
        band(x - 0.37, x + 0.37, y, y + 0.052, 0.078, slate);
      }
      return;
    }
    const door = i === 2, half = door ? 1.04 : 0.76;
    let start = 0;
    for (let j = 0; j < 3; j++) {
      const x = w * (j + 0.5) / 3, l = x - half, r = x + half;
      outline.push(point(l), point(l, -0.24), point(r, -0.24), point(r));
      brick(start, l, 0, eave);
      start = r;
      band(l, r, 2.48, eave, 0, wall, -0.24);
      brick(l, r, 2.48, eave);
      band(l - 0.098, r + 0.098, 2.48, 2.62, 0.083, precast, -0.25);
      const sill = door ? 2.05 : 1.52;
      band(l, r, sill, 2.48, -0.146, lintel, -0.25);
      for (let k = 0; k < 4; k++) {
        const a = l + half * k / 2;
        glass.panel(point(a + 0.035), point(a + half / 2 - 0.035), sill + 0.06, 2.42, windows[1], -0.121, FRONTAGE.sky);
      }
      if (!door) {
        band(l, r, 0, sill, 0, wall, -0.24);
        brick(l, r, 0, sill);
        band(l - 0.06, r + 0.06, sill - 0.12, sill, 0.079, precast, -0.25);
        continue;
      }
      band(l, r, 0, 0.085, 0.085, precast, -0.25);
      band(l, r, 0.085, sill, -0.154, recess, -0.25);
      for (const s of [-1, 1]) {
        const mid = x + s * half / 2;
        for (let k = 0; k < 6; k++) {
          const a = mid + half * (k / 6 - 0.5);
          panel(a + 0.009, a + half / 6 - 0.009, 0.1, sill, paint, -0.132);
        }
        for (const y of [0.22, 1.76]) {
          band(mid - 0.487, mid + 0.487, y, y + 0.135, -0.089, paint, -0.16);
          const pin = mid + s * 0.28;
          band(pin - 0.206, pin + 0.206, y + 0.046, y + 0.089, -0.071, bronze, -0.101);
        }
        // Brace each leaf from the bottom hinge to the meeting stile.
        const brace = u => f.rect(u - 0.062, u + 0.062, -0.098, -0.14);
        mass.loft(brace(mid + s * 0.416), brace(mid - s * 0.416), 0.35, 1.77, paint);
        const pull = x + s * 0.095;
        band(pull - 0.024, pull + 0.024, 0.91, 1.17, -0.047, bronze, -0.16);
      }
    }
    brick(start, w, 0, eave);
  });
  mass.block(outline, { top: eave, tone: wall, edges: false });
  const f = face(mass, ring[2], ring[3]);
  const foot = f.rect(-0.04, f.length + 0.04, 0.06, -2.25);
  const ridge = f.rect(0.98, f.length - 0.98, -1.06, -1.13);
  mass.loft(foot, ridge, eave, eave + 0.76, slate, { cap: true, soffit: true });
  terraceHip(mass, foot, 1.02, 1.12, eave, 0.76);
  f.band(0.94, f.length - 0.94, eave + 0.74, eave + 0.84, -1.003, bronze, -1.17);
}
