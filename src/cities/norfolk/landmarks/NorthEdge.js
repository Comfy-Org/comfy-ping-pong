import { FRONTAGE } from '../materials.js';
import { distantFront } from './Frontage.js';
import { around, brickFace, face } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { masonry, brick, slate, roofs, precast, lintel, cornice, bronze, recess, windows, stone } = FRONTAGE;
const [red, clay, brown, buff, ash] = masonry;

// Only the complete blocks beyond the last detailed frontages. Wall
// heights are estimates by use and storey count where OSM has no height.
// A null height takes the mapped top, less any rise given for the roof.
const blocks = new Map([
  // Court apartments, garage and the narrow lots either side of Tazewell.
  [407401877, [null, red, 2.6]], [408624594, [13.4, precast]],
  [408624584, [11.2, brown]], [408624583, [8.3, clay]],
  [408624582, [11.5, buff]], [408624581, [14.8, red]],
  [408624578, [16.2, brick[0]]], [408624579, [11.7, brown]],
  [408624580, [8.5, red]],
  // Contiguous shop roofs. Keep the two thin party-wall lots distinct.
  [408624586, [null, buff]], [408624587, [8.2, brown]], [408624589, [14.6, red]],
  [613609608, [8.7, clay]], [408624585, [15.3, buff]],
  [408624577, [8.4, brick[0]]], [408624576, [12.1, red]], [408624575, [18.5, brown]],
  // Arts block, theatre and the stepped federal building across the street.
  [408721994, [15.5, clay]], [408721990, [11.7, buff]],
  [408721992, [14.9, red]], [408721995, [12.2, precast]], [407402951, [null, ash, 25.5]],
  // City Hall Avenue, from the large return and parking deck to the
  // low memorial buildings, the two towers and the churchyard.
  [722606830, [null, buff, 3.9]], [407402143, [null, precast, 2.4]],
  [407402659, [null, lintel, 1.2]], [407402097, [8.9, ash]],
  [407402144, [null, clay, 28.8]], [407402202, [null, red, 21.8]],
  [407401875, [7.4, brown]],
]);

// Leave the ends solid. Open decks have a single shadow band, while
// the hotel and apartments break each storey into shorter groups.
function ribbons(mass, ring, base, top, floors, span = Infinity, light = windows[1]) {
  const pitch = (top - base) / floors;
  around(mass, ring, ({ length, panel }) => {
    if (length < 5) return;
    const count = Math.max(1, Math.round(length / span)), bay = length / count;
    const margin = Math.min(bay * 0.17, 1.35);
    for (let j = 0; j < floors; j++) {
      const y = base + pitch * j;
      for (let k = 0; k < count; k++) {
        panel(k * bay + margin, (k + 1) * bay - margin, y + pitch * 0.28, y + pitch * 0.76,
          recess, 0.09, light);
      }
    }
  });
}

export function northEdge(mass, bricks, decks, b) {
  const spec = blocks.get(b.id);
  if (!spec) return false;
  const { ring, id } = b;
  const [height, tone, rise = 0] = spec;
  const eaves = height ?? b.top - rise;
  const garage = b.use === 'parking';
  const masonryWall = [red, clay, brown, buff, ...brick].includes(tone);

  // The foundation, main wall and cap all follow the original polygon,
  // including the inner faces of the apartment court and the arts recess.
  mass.block(ring, { top: eaves, tone, roof: roofs[1] });
  ring.forEach((a, i) => {
    const next = ring[(i + 1) % ring.length];
    if (Math.hypot(next[0] - a[0], next[1] - a[1]) < 0.1) return;
    if (masonryWall) brickFace(bricks, a, next, eaves, tone);
    const foot = masonryWall ? stone : brown;
    mass.panel(a, next, 0, 0.58, bronze, 0.056, foot);
    mass.panel(a, next, eaves - 0.44, eaves, cornice, 0.056, lintel);
  });
  if (garage) ribbons(mass, ring, 0, eaves, id === 407402143 ? 5 : 4, Infinity, slate);
  else if (id === 407401877) ribbons(mass, ring, 0, eaves, 3, 5.5);
  else if (eaves >= 5) distantFront(mass, { ring, id, top: eaves });
  if (b.area > 450 && id !== 407401877 && id !== 407401875 && id !== 407402659) {
    roofSheets(decks, ring, eaves + 0.035, 0, garage ? 1.12 : 0.92);
  }

  // Dimensions along an OSM wall and inwards from it, so each return
  // follows its own street bearing. All setbacks start above the base.
  const wall = i => face(mass, ring[i], ring[(i + 1) % ring.length]);
  const step = (outline, top, finish, floors = 0, span) => {
    mass.block(outline, { base: eaves, top, tone: finish, roof: roofs[0] });
    if (floors) ribbons(mass, outline, eaves, top, floors, span);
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
    case 407401877: // Keep the courtyard open between the four roof runs.
      hip(25, 0.3, 15.2, 0.1, 66.2, b.top);
      hip(25, 15.2, 43.2, 53.2, 68.3, b.top);
      hip(25, 43.2, 58.4, 1.5, 68.3, b.top);
      hip(25, 24.3, 43.2, 1.5, 16.6, b.top);
      break;
    case 408624594: step(wall(6).rect(4, 12, -4, -21), 16.1, brown); break;
    case 408624578: step(wall(12).rect(6, 28, -4, -29), 19.6, clay, 1); break;
    case 408624581: step(wall(3).rect(2, 26, -0.8, -10.3), 18.3, buff, 1); break;
    case 408624589: step(wall(1).rect(3, 29, -4, -21), 17.8, brown, 1); break;
    case 408624585: step(wall(6).rect(1.5, 33.5, -1.6, -10.7), 18.9, ash, 1); break;
    case 408624575: step(wall(3).rect(4, 30, -3, -22), 22.1, red, 1); break;
    case 408721994: step(wall(3).rect(5, 41, -3, -18), 19.2, buff, 1); break;
    case 408721990: // Split the two ends at the recessed court.
      step(wall(0).rect(1, 25, -1, -12), 15.4, red, 1);
      step(wall(0).rect(37, 62, -1, -12), 14.2, clay);
      break;
    case 408721995: // Auditorium under a taller, narrower stage house.
      step(wall(3).rect(2, 14, -2, -27), 21.4, brown);
      hip(3, 14, 33.7, 2, 28, 15.7);
      break;
    case 407402951:
      step(wall(7).rect(1.2, 49, -1.2, -54.8), b.top, precast, 7);
      step(wall(7).rect(13.3, 38, -55, -99), 18.8, ash, 3);
      break;
    case 722606830:
      step(wall(12).rect(6, 74, -9, -89), b.top, precast);
      break;
    case 407402143: // Stair cores on the two ends of the open deck.
      step(wall(0).rect(2, 15, -3, -17), b.top, brown);
      step(wall(0).rect(119, 132, -12, -27), b.top, brown);
      break;
    case 407402659: hip(6, 0.1, 20.3, 0.1, 26.4, b.top); break;
    case 407402097: hip(2, 0.3, 39.3, 0.2, 18.4, 12.6); break;
    case 407402144:
      step(wall(2).rect(0.7, 21, -19.5, -60), b.top, buff, 8);
      break;
    case 407402202: {
      // The hotel turns back at the far end. Leave the shallow entrance
      // projection and the inside corner on the low brick podium.
      const { point } = wall(3);
      const tower = [[2, 1], [18.7, 1], [18.7, 9.6], [25.8, 9.6], [25.8, 56.6],
        [50, 56.6], [50, 76.4], [2, 76.4]].map(([s, d]) => point(s, -d));
      step(tower, b.top, buff, 6, 6.6);
      around(mass, tower, ({ length, panel }) => {
        panel(0, length, b.top - 0.72, b.top, cornice, 0.06, lintel);
      });
      break;
    }
    case 407401875:
      hip(7, 4.7, 15.8, 1.5, 7, 9.8);
      hip(7, 15.8, 27.8, -1.4, 9.6, 11.2);
      hip(7, 27.8, 36.8, -5.4, 13.6, 12.6);
      step(wall(7).rect(36.8, 41.7, 8.3, -2.1), 13.2, red);
      hip(7, 36.8, 41.7, -8.3, 2.1, 15.4, 13.2);
      break;
  }
  return true;
}
