import { brookeBays, rockefeller } from './Rockefeller.js';
import { boushCourt } from './BoushCourt.js';
import { annexRoof, civicShell, hotelRoof } from './CityHallDetails.js';
import { tazewellDeck } from './TazewellDeck.js';
import { hotelShell } from './HotelArcade.js';
import { visitorShell } from './VisitorEntry.js';
import { collegeShops } from './CollegeShops.js';
import { FRONTAGE } from '../materials.js';
import { saintPaulsChurch } from './SaintPaulsChurch.js';
import { parishHall } from './ParishHall.js';
import { granbyTazewell } from './GranbyTazewell.js';
import { northFronts, wellsTheatre } from './NorthFronts.js';
import { stoneShell } from './TazewellEntry.js';
import { paintedShell } from './TazewellPair.js';
import { brookeCourt, courtMonitor, courtRoof, tazewellCorner, tazewellRoofs } from './Tazewell.js';
import { displayWall } from './TazewellDisplays.js';
import { tazewellOffices } from './TazewellOffices.js';
import { distantFront } from './Frontage.js';
import { around, brickFace, face } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { masonry, brick, slate, roofs, lintel, cornice, bronze, recess, windows, stone } = FRONTAGE;
const [red, clay, brown, buff, ash] = masonry;

// Only the complete blocks beyond the last detailed frontages. Wall
// heights are estimates by use and storey count where OSM has no height.
// A null height takes the mapped top, less any rise given for the roof.
const blocks = new Map([
  // Narrow lots either side of Tazewell.
  [408624582, [11.5, buff]], [408624581, [14.8, red]],
  [408624579, [11.7, brown]],
  [408624580, [8.5, red]],
  [408624577, [8.4, red]], // Two-storey base below the corner shaft.
  // City Hall Avenue, the low memorial buildings, towers and churchyard.
  [407402097, [8.9, ash]],
  [407402144, [null, clay, 28.8]], [407402202, [null, red, 21.8]],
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
  if (b.id === 407401875) {
    saintPaulsChurch(mass, bricks, glass, decks, b.ring);
    return true;
  }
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
  if (b.id === 408624594) {
    tazewellDeck(mass, bricks, glass, decks, b.ring);
    return true;
  }
  if (b.id === 408721995) {
    wellsTheatre(mass, bricks, glass, decks, b.ring);
    return true;
  }
  if (tazewellOffices(mass, bricks, glass, decks, b)) return true;
  const spec = blocks.get(b.id);
  if (!spec) return false;
  const { ring, id } = b;
  const [height, tone, rise = 0] = spec;
  const eaves = height ?? b.top - rise;
  const hotel = id === 407402202, civic = id === 407402144;
  const court = id === 408624579 || id === 408624580;
  const garage = b.use === 'parking';
  const masonryWall = [red, clay, brown, buff, ...brick].includes(tone);

  if (id === 407402097) visitorShell(mass, glass, ring, eaves, tone);
  else if (id === 408624581) paintedShell(mass, bricks, ring, eaves, tone);
  else if (id === 408624582) stoneShell(mass, bricks, ring, eaves, brown);
  else if (id === 408624577) displayWall(mass, bricks, glass, ring, eaves, tone);
  else if (court) brookeCourt(mass, bricks, glass, ring, eaves, tone, id === 408624579);
  else if (!hotel && !civic) mass.block(ring, { top: eaves, tone, roof: roofs[1] });
  ring.forEach((a, i) => {
    const next = ring[(i + 1) % ring.length];
    if (Math.hypot(next[0] - a[0], next[1] - a[1]) < 0.1) return;
    if (court && i === 0) return; // Court windows and doors cut into the wall.
    if (hotel && i === 3) return; // Stone arcade and recessed glazing.
    if (id === 407402097 && i === 13) return; // Recessed visitor centre entrance.
    if (civic && i >= 1 && i <= 3) return; // City Hall projection and both returns.
    if (id === 408624581 && i === 2) return; // Arched openings in paintedShell.
    if (id === 408624582 && i === 3) return; // Recesses in stoneShell.
    if (id === 408624577 && i === 3) return; // Recessed displays opposite the deck.
    if (masonryWall && !hotel) brickFace(bricks, a, next, eaves, tone);
    const foot = masonryWall ? stone : brown;
    mass.panel(a, next, 0, 0.58, bronze, 0.056, foot);
    if (id !== 408624577) mass.panel(a, next, eaves - 0.44, eaves, cornice, 0.056, lintel);
  });
  const spans = northFronts(mass, glass, bricks, ring, id, eaves);
  if (civic) civicShell(mass, bricks, ring, eaves, tone, spans);
  if (hotel) hotelShell(mass, bricks, ring, eaves, tone, spans);
  if (id === 408624579) brookeBays(glass, face(mass, ring[3], ring[4]), eaves);
  if (!garage) distantFront(mass, { ring, id, top: eaves }, 0, (i, j) => {
    if (id === 408624579 && i === 3) return true;
    const detail = spans[i];
    if (!detail) return false;
    const pitch = detail.length / Math.round(detail.length / 5.5);
    return (j + 1) * pitch > detail.start && j * pitch < detail.end;
  });
  if (b.area > 450 && !garage) {
    roofSheets(decks, ring, eaves + 0.035, 0, 0.92);
  }

  // Dimensions along an OSM wall and inwards from it, so each return
  // follows its own street bearing. All setbacks start above the base.
  const wall = i => face(mass, ring[i], ring[(i + 1) % ring.length]);
  const step = (outline, top, finish, floors, span) => {
    mass.block(outline, { base: eaves, top, tone: finish, roof: roofs[0] });
    const spans = northFronts(mass, glass, bricks, outline, id, top, eaves, floors);
    ribbons(mass, outline, eaves, top, floors, span ?? Infinity, spans);
    if (outline.every(p => Math.hypot(...p) < 620)) roofSheets(decks, outline, top + 0.035, 0);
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
    case 408624577:
      tazewellCorner(mass, bricks, glass, decks, ring, eaves, tone);
      break;
    case 408624579:
      courtMonitor(mass, decks, wall(0), eaves);
      break;
    case 408624580:
      courtRoof(mass, bricks, wall(0), eaves);
      break;
    case 408624581:
    case 408624582:
      tazewellRoofs(mass, bricks, glass, decks, ring, eaves, id === 408624581);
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
      // The complete L extends past the survey. Sheet just the front
      // wing, from the return parapet to the inside corner.
      roofSheets(decks, [tower[0], tower[1], tower[2], point(2, -9.6), tower[8], tower[9]], b.top + 0.035, 0);
      hotelRoof(mass, wall(3), b.top);
      around(mass, tower, ({ length, panel }) => {
        panel(0, length, b.top - 0.72, b.top, cornice, 0.06, lintel);
      });
      break;
    }
  }
  return true;
}
