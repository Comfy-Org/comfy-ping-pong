import { brookeBays, rockefeller } from './Rockefeller.js';
import { boushCourt } from './BoushCourt.js';
import { annexRoof, civicShell, hotelRoof } from './CityHallDetails.js';
import { deckShell } from './CityHallFronts.js';
import { hotelShell } from './HotelArcade.js';
import { visitorShell } from './VisitorEntry.js';
import { collegeShops } from './CollegeShops.js';
import { FRONTAGE } from '../materials.js';
import { bellTower, churchRoof, churchyard } from './SaintPaulsChurch.js';
import { parishHall } from './ParishHall.js';
import { granbyTazewell } from './GranbyTazewell.js';
import { northFronts, wellsTheatre } from './NorthFronts.js';
import { stoneShell } from './TazewellEntry.js';
import { paintedShell } from './TazewellPair.js';
import { displayWall } from './TazewellDisplays.js';
import { recessedShopEdge, shopShell } from './Tazewell.js';
import { distantFront } from './Frontage.js';
import { around, brickFace, face } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { masonry, brick, slate, roofs, precast, lintel, cornice, bronze, recess, windows, stone } = FRONTAGE;
const [red, clay, brown, buff, ash] = masonry;

// Mark the open decks in the same coordinate frame as the stair
// cores. Leave the outer circulation lane and paired aisles open.
function parkingRows(mass, { band, rect }, top, start, count, depths) {
  for (const [row, d] of depths.entries()) {
    for (let i = 0; i <= count; i++) {
      const x = start + 2.6 * i;
      band(x, x + 0.14, top, top + 0.024, -d, lintel, -d - 4.9);
      if (i === count) continue;
      // Wheel stops face the ends of the paired rows, away from the aisles.
      const z = -d - (row % 2 ? 4.06 : 0.84);
      const stop = r => rect(x + 0.56, x + 2.18, z + r, z - r);
      mass.loft(stop(0.117), stop(0.069), top, top + 0.148, precast, { cap: true });
    }
  }
}

// The stair opens onto the clear strip between the roof guard and
// the brick core. Keep the doorway beside the central vent.
function roofExit({ panel, band }, base) {
  const x = 1.43;
  panel(x - 0.72, x + 0.72, base, base + 2.21, recess, 0.138);
  panel(x - 0.59, x + 0.59, base + 0.04, base + 2.11, slate, 0.154, FRONTAGE.paint[2]);
  panel(x - 0.51, x + 0.51, base + 0.08, base + 0.31, FRONTAGE.silver, 0.17);
  panel(x - 0.43, x - 0.12, base + 1.12, base + 1.94, bronze, 0.18);
  panel(x - 0.39, x - 0.16, base + 1.16, base + 1.9, windows[1], 0.194, FRONTAGE.sky);
  band(x + 0.39, x + 0.44, base + 0.9, base + 1.35, 0.24, FRONTAGE.silver, 0.147);
  for (const u of [x - 0.68, x + 0.68]) band(u - 0.055, u + 0.055, base, base + 2.21, 0.212, precast);
  band(x - 0.87, x + 0.87, base + 2.21, base + 2.34, 0.46, lintel);
  band(x - 0.36, x + 0.36, base + 2.16, base + 2.21, 0.39, FRONTAGE.shop, 0.25);
}

// Only the complete blocks beyond the last detailed frontages. Wall
// heights are estimates by use and storey count where OSM has no height.
// A null height takes the mapped top, less any rise given for the roof.
const blocks = new Map([
  // Garage and the narrow lots either side of Tazewell.
  [408624594, [13.4, precast]],
  [408624584, [11.2, brown]], [408624583, [8.3, clay]],
  [408624582, [11.5, buff]], [408624581, [14.8, red]],
  [408624579, [11.7, brown]],
  [408624580, [8.5, red]],
  [408624577, [8.4, brick[0]]],
  // City Hall Avenue, the low memorial buildings, towers and churchyard.
  [407402097, [8.9, ash]],
  [407402144, [null, clay, 28.8]], [407402202, [null, red, 21.8]],
  [407401875, [7.4, brown]],
]);

// Continue the existing windows on the distant portions of long walls.
function ribbons(mass, ring, base, top, floors, span, spans) {
  const pitch = (top - base) / floors;
  around(mass, ring, ({ length, panel }, i) => {
    if (length < 5) return;
    const count = Math.max(1, Math.round(length / span)), bay = length / count;
    const margin = Math.min(bay * 0.17, 1.35);
    const detail = spans?.[i];
    const run = (a, b) => {
      if (b - a < 0.5) return;
      for (let j = 0; j < floors; j++) {
        const y = base + pitch * j;
        panel(a, b, y + pitch * 0.28, y + pitch * 0.76, recess, 0.09, windows[1]);
      }
    };
    for (let k = 0; k < count; k++) {
      const a = k * bay + margin, b = (k + 1) * bay - margin;
      if (!detail) run(a, b);
      else {
        run(a, Math.min(b, detail.start));
        run(Math.max(a, detail.end), b);
      }
    }
  });
}

export function northEdge(mass, bricks, decks, b, glass) {
  if (parishHall(mass, bricks, decks, b, glass)) return true;
  if (collegeShops(mass, bricks, decks, b, glass)) return true;
  if (b.id === 408624578) {
    rockefeller(mass, bricks, glass, decks, b.ring);
    return true;
  }
  if (b.id === 407401877) {
    boushCourt(mass, bricks, glass, decks, b.ring);
    return true;
  }
  if (granbyTazewell(mass, bricks, decks, b, glass)) return true;
  if (b.id === 408721995) {
    wellsTheatre(mass, bricks, glass, decks, b.ring);
    return true;
  }
  const spec = blocks.get(b.id);
  if (!spec) return false;
  const { ring, id } = b;
  const [height, tone, rise = 0] = spec;
  const eaves = height ?? b.top - rise;
  const garage = b.use === 'parking';
  const masonryWall = [red, clay, brown, buff, ...brick].includes(tone);
  const shopEdge = recessedShopEdge(id);

  if (shopEdge >= 0) shopShell(mass, bricks, glass, b, shopEdge, eaves, tone);
  else if (id === 408624594) deckShell(mass, ring, eaves, tone);
  else if (id === 407402144) civicShell(mass, bricks, ring, eaves, tone);
  else if (id === 407402202) hotelShell(mass, ring, eaves, tone);
  else if (id === 407402097) visitorShell(mass, glass, ring, eaves, tone);
  else if (id === 408624581) paintedShell(mass, bricks, ring, eaves, tone);
  else if (id === 408624582) stoneShell(mass, bricks, ring, eaves, brown);
  else if (id === 408624577) displayWall(mass, bricks, glass, ring, eaves, tone);
  else mass.block(ring, { top: eaves, tone, roof: roofs[1] });
  ring.forEach((a, i) => {
    const next = ring[(i + 1) % ring.length];
    if (Math.hypot(next[0] - a[0], next[1] - a[1]) < 0.1) return;
    if (id === 407402202 && i === 3) return; // Stone arcade and recessed glazing.
    if (i === shopEdge) return; // Splayed shop entrance below the transom.
    if (id === 407402097 && i === 13) return; // Recessed visitor centre entrance.
    if (id === 407402144 && i === 2) return; // Recessed frontage in civicShell.
    if (id === 408624581 && i === 2) return; // Arched openings in paintedShell.
    if (id === 408624582 && i === 3) return; // Recesses in stoneShell.
    if (id === 408624577 && i === 3) return; // Recessed displays opposite the deck.
    if (masonryWall) brickFace(bricks, a, next, eaves, tone);
    const foot = masonryWall ? stone : brown;
    mass.panel(a, next, 0, 0.58, bronze, 0.056, foot);
    mass.panel(a, next, eaves - 0.44, eaves, cornice, 0.056, lintel);
  });
  const spans = northFronts(mass, glass, bricks, ring, id, eaves);
  if (id === 408624579) brookeBays(glass, face(mass, ring[3], ring[4]), eaves);
  if (!garage) distantFront(mass, { ring, id, top: eaves }, 0, (i, j) => {
    if (id === 408624579 && i === 3) return true;
    const detail = spans[i];
    if (!detail) return false;
    const pitch = detail.length / Math.round(detail.length / 5.5);
    return (j + 1) * pitch > detail.start && j * pitch < detail.end;
  });
  if (b.area > 450 && !garage && id !== 407401875) {
    roofSheets(decks, ring, eaves + 0.035, 0, 0.92);
  }

  // Dimensions along an OSM wall and inwards from it, so each return
  // follows its own street bearing. All setbacks start above the base.
  const wall = i => face(mass, ring[i], ring[(i + 1) % ring.length]);
  const step = (outline, top, finish, floors = 0, span) => {
    mass.block(outline, { base: eaves, top, tone: finish, roof: roofs[0] });
    if (floors) {
      const spans = northFronts(mass, glass, bricks, outline, id, top, eaves, floors);
      ribbons(mass, outline, eaves, top, floors, span ?? Infinity, spans);
    } else if (id === 407401875) {
      bellTower(mass, bricks, outline, eaves, top);
    } else {
      // Brick stair core on the Tazewell deck.
      around(mass, outline, (f, side) => {
        const { length: w, band, panel, point } = f;
        brickFace(bricks, point(0), point(w), top, finish, eaves);
        band(0, w, eaves, eaves + 0.18, 0.12, slate);
        if (side === 0) roofExit(f, eaves);
        const n = Math.max(1, Math.round(w / 6));
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5) * w / n;
          panel(x - 1.12, x + 1.12, top - 1.87, top - 0.61, bronze, 0.06);
          band(x - 1.23, x + 1.23, top - 1.96, top - 1.87, 0.21, precast);
          for (const u of [x - 1.12, x, x + 1.12]) band(u - 0.041, u + 0.041, top - 1.87, top - 0.61, 0.18, slate);
          for (let k = 0; k < 4; k++) {
            const y = top - 1.74 + k * 0.3;
            band(x - 1.12, x + 1.12, y, y + 0.09, 0.15, cornice);
          }
        }
        band(0, w, top - 0.3, top + 0.12, 0.23, lintel, -0.23);
      });
    }
    if (id !== 407401875 && outline.every(p => Math.hypot(...p) < 620)) roofSheets(decks, outline, top + 0.035, 0);
  };
  const hip = (i, a, b, near, far, high, base = eaves) => {
    const { rect } = wall(i);
    const w = b - a, d = far - near;
    const u = w > d ? d * 0.4 : w * 0.495;
    const v = w > d ? d * 0.495 : w * 0.4;
    mass.loft(rect(a, b, -near, -far), rect(a + u, b - u, -near - v, v - far),
      base, high, slate, { cap: true });
  };
  switch (id) {
    case 408624594:
      step(wall(6).rect(4, 12, -4, -21), 16.1, brown);
      parkingRows(mass, wall(6), eaves, 14, 7, [2, 13.4, 18.5, 30]);
      break;
    case 408624581:
      // Keep the upper addition behind the low painted cornice on Tazewell.
      step(wall(3).rect(11, 26, -0.8, -10.3), 18.3, buff, 1);
      break;
    case 407402097:
      hip(2, 0.3, 39.3, 0.2, 18.4, 12.6);
      annexRoof(mass, glass, wall(13), eaves);
      break;
    case 407402144:
      step(wall(2).rect(0.7, 21, -19.5, -60), b.top, buff, 8);
      break;
    case 407402202: {
      // Carry the entrance piers up to the parapet. The short front
      // wing steps back to the original tower line behind the corner.
      const { point, length: w } = wall(3);
      const tower = [[0, 0.48], [w, 0.48], [w, 9.6], [25.8, 9.6], [25.8, 56.6],
        [50, 56.6], [50, 76.4], [2, 76.4], [2, 1], [0, 1]].map(([s, d]) => point(s, -d));
      step(tower, b.top, buff, 6, 6.6);
      hotelRoof(mass, wall(3), b.top);
      around(mass, tower, ({ length, panel }) => {
        panel(0, length, b.top - 0.72, b.top, cornice, 0.06, lintel);
      });
      break;
    }
    case 407401875: {
      churchyard(mass, wall(7));
      churchRoof(mass, bricks, decks, wall(7), eaves);
      step(wall(7).rect(36.8, 41.7, 8.3, -2.1), 13.2, red);
      break;
    }
  }
  return true;
}
