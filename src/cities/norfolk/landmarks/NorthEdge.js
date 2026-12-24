import { FRONTAGE } from '../materials.js';
import { northFronts } from './NorthFronts.js';
import { distantFront } from './Frontage.js';
import { around, brickFace, face } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { masonry, brick, slate, roofs, precast, lintel, cornice, bronze, recess, windows, stone } = FRONTAGE;
const [red, clay, brown, buff, ash] = masonry;

// Mark the open decks in the same coordinate frame as the stair
// cores. Leave the outer circulation lane and paired aisles open.
function parkingRows({ band }, top, start, count, depths) {
  for (const d of depths) {
    for (let i = 0; i <= count; i++) {
      const x = start + 2.6 * i;
      band(x, x + 0.14, top, top + 0.024, -d, lintel, -d - 4.9);
    }
  }
}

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
  [408721992, [14.9, red]], [408721995, [12.2, buff]], [407402951, [null, ash, 25.5]],
  // City Hall Avenue, from the large return and parking deck to the
  // low memorial buildings, the two towers and the churchyard.
  [722606830, [null, buff, 3.9]], [407402143, [null, precast, 2.4]],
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
  if (id === 407401877) ribbons(mass, ring, 0, eaves, 3, 5.5);
  else {
    const spans = northFronts(mass, glass, ring, id, eaves);
    if (!garage) distantFront(mass, { ring, id, top: eaves }, 0, (i, j) => {
      const detail = spans[i];
      if (!detail) return false;
      const pitch = detail.length / Math.round(detail.length / 5.5);
      return (j + 1) * pitch > detail.start && j * pitch < detail.end;
    });
  }
  if (b.area > 450 && !garage && id !== 407401877 && id !== 407401875) {
    roofSheets(decks, ring, eaves + 0.035, 0, 0.92);
  }

  // Dimensions along an OSM wall and inwards from it, so each return
  // follows its own street bearing. All setbacks start above the base.
  const wall = i => face(mass, ring[i], ring[(i + 1) % ring.length]);
  const step = (outline, top, finish, floors = 0, span) => {
    mass.block(outline, { base: eaves, top, tone: finish, roof: roofs[0] });
    if (floors) {
      const spans = northFronts(mass, glass, outline, id, top, eaves, floors);
      ribbons(mass, outline, eaves, top, floors, span ?? Infinity, spans);
    } else if (id === 407401875) {
      around(mass, outline, ({ length: w, band, panel }) => {
        band(0, w, 9.58, 9.83, 0.22, cornice);
        const n = w > 6 ? 3 : 2;
        for (let j = 0; j < n; j++) {
          const x = w / n * (j + 0.5);
          panel(x - 0.71, x + 0.71, 10.16, 12.56, lintel, 0.08);
          panel(x - 0.59, x + 0.59, 10.3, 12.42, recess, 0.11);
          for (let k = 0; k < 8; k++) {
            const y = 10.34 + 0.26 * k;
            panel(x - 0.59, x + 0.59, y, y + 0.09, bronze, 0.14);
          }
        }
        band(0, w, 12.84, top, 0.31, lintel);
      });
    } else {
      // Screen the raised plant rooms and finish their exposed caps.
      around(mass, outline, ({ length: w, band, panel }) => {
        const n = Math.max(1, Math.round(w / 6));
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5) * w / n;
          panel(x - 1.12, x + 1.12, top - 1.87, top - 0.61, bronze, 0.06);
          for (let k = 0; k < 4; k++) {
            const y = top - 1.74 + k * 0.3;
            panel(x - 1.12, x + 1.12, y, y + 0.09, cornice, 0.09);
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
    case 407401877: // Keep the courtyard open between the four roof runs.
      hip(25, 0.3, 15.2, 0.1, 66.2, b.top);
      hip(25, 15.2, 43.2, 53.2, 68.3, b.top);
      hip(25, 43.2, 58.4, 1.5, 68.3, b.top);
      hip(25, 24.3, 43.2, 1.5, 16.6, b.top);
      break;
    case 408624594:
      step(wall(6).rect(4, 12, -4, -21), 16.1, brown);
      parkingRows(wall(6), eaves, 14, 7, [2, 13.4, 18.5, 30]);
      break;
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
      parkingRows(wall(0), eaves, 17, 38, [11, 22.5, 27.6, 39.1, 44.2, 55.7, 60.8, 72.3]);
      parkingRows(wall(0), eaves, -92, 32, [41, 52.5, 57.6, 69.1, 74.2, 85.7, 90.8, 102.3]);
      break;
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
    case 407401875: {
      // Ridge along the nave, with the taller transept set across it.
      const { rect } = wall(7);
      const gable = (l, r, near, far, ridge, across = false) => {
        const x = (l + r) / 2, d = (near + far) / 2;
        const crest = across ? rect(x - 0.05, x + 0.05, -near, -far) : rect(l, r, -d + 0.05, -d - 0.05);
        mass.loft(rect(l, r, -near, -far), crest, eaves, ridge, slate, { cap: true });
        // Thin triangular brick end walls just forward of the slate.
        for (const sign of [-1, 1]) {
          const a = sign < 0 ? l : r, b = sign < 0 ? near : far;
          const end = (u, v) => across
            ? rect(u, v, -b + 0.06, -b - 0.06) : rect(a - 0.06, a + 0.06, -u, -v);
          const centre = across ? x : d;
          mass.loft(across ? end(l, r) : end(near, far), end(centre - 0.04, centre + 0.04),
            eaves, ridge - 0.18, brown, { cap: true });
        }
      };
      gable(0.14, 4.61, 0.1, 8.77, 10.4);
      gable(4.55, 16.1, 1.51, 7, 9.8);
      gable(15.8, 32.1, -1.38, 9.6, 11.2);
      gable(27.87, 36.77, -5.45, 13.6, 12.6, true);
      step(wall(7).rect(36.8, 41.7, 8.3, -2.1), 13.2, red);
      hip(7, 36.8, 41.7, -8.3, 2.1, 15.4, 13.2);
      break;
    }
  }
  return true;
}
