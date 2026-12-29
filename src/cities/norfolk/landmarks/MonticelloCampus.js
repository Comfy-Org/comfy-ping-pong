import { FRONTAGE } from '../materials.js';
import { brickFace, face, lights } from './StreetFront.js';

const { bronze, slate, silver, cornice, lintel, precast, masonry, brick, recess } = FRONTAGE;

// Use the same centres for the theatre shutters, aprons and curb cuts.
export const courtDepth = 1.64;
export function courtBays(length) {
  const pitch = length / 5;
  return Array.from({ length: 5 }, (_, i) => {
    const dock = i > 0 && i < 4;
    const x = (i + 0.5) * pitch, half = dock ? 2.32 : 1.74;
    return { a: i * pitch, b: (i + 1) * pitch, l: x - half, r: x + half, dock };
  });
}

// Both campus buildings present five bays to the tracks. Pull the
// solid backing in from Monticello so the doors sit behind the piers.
// The side walls still meet the surveyed corners at the outer reveals.
export function campusCore(mass, ring, i) {
  const f = face(mass, ring[i], ring[i + 1]);
  const core = ring.slice();
  core.splice(i, 2, f.point(0, -0.93), f.point(f.length, -0.93));
  return core;
}

export function campusFront({ mass, brick: bricks, formwork }, glass, f, top, theatre) {
  const { band, point, length: w } = f;
  const pitch = w / 5;
  const tone = masonry[1];
  const base = theatre ? 5.42 : 4.55;
  const cap = theatre ? 9.51 : top;
  const sill = theatre ? 6.23 : 6.79;
  const head = theatre ? 8.81 : 9.61;
  const reveal = (a, b, d) => face(mass, point(a, d), point(b, d));
  const course = (a, b, low, high, d = 0) => {
    band(a, b, low, high, d, tone, -0.96);
    brickFace(bricks, point(a, d), point(b, d), high, tone, low, { offset: a, rise: low });
  };

  // Deep glazed openings under a continuous lintel. The taller
  // transoms and pale stone piers turn down the theatre alley.
  const spring = base - 0.5;
  band(0, w, spring, base, 0.28, theatre ? lintel : masonry[2], -0.96);
  band(0, w, spring - 0.12, spring, 0.12, cornice, -0.96);
  course(0, w, base, sill);
  course(0, w, head, cap);
  for (let j = 0; j < 5; j++) {
    const a = pitch * j, b = a + pitch, x = (a + b) / 2;
    const l = a + 0.53, r = b - 0.53;
    const door = theatre ? j === 0 || j === 4 : j === 1;
    const depth = door ? -0.91 : -0.35;
    const opening = reveal(l, r, depth);
    for (const [left, right] of [[a, l], [r, b]]) {
      if (theatre) {
        band(left, right, 0, spring, 0.09, precast, -0.96);
        band(left, right, 0, 0.54, 0.15, cornice);
      } else course(left, right, 0, spring, 0.02);
    }
    if (!theatre && j >= 3) {
      // Sectional service doors, with a row of lights above the fold.
      opening.band(0, opening.length, 0, spring, 0, recess, -0.61);
      for (let k = 0; k < 7; k++) {
        const y = 0.04 + k * 0.41;
        opening.panel(0.08, opening.length - 0.08, y, y + 0.38, slate, 0.064, silver);
      }
      lights(glass, opening, 0, opening.length, 2.91, spring, 5, bronze, j);
    } else {
      const n = door ? 4 : 5;
      const floor = door ? 0.06 : 0.48;
      const frame = door ? slate : theatre ? silver : bronze;
      if (!door) band(l, r, 0, floor, 0.06, cornice, -0.96);
      lights(glass, opening, 0, opening.length, floor, spring, n, frame, j);
      for (const y of [2.65, theatre ? 3.83 : 3.44]) {
        opening.band(0, opening.length, y, y + 0.093, 0.135, frame);
      }
      if (door) {
        for (const u of [0.25, 0.5, 0.75]) {
          const t = u * opening.length;
          opening.band(t - 0.049, t + 0.049, 0, 2.65, 0.14, slate);
        }
        opening.band(0, opening.length, 0, 0.19, 0.12, slate);
        for (const dx of [-0.15, 0.15]) {
          const u = opening.length / 2 + dx;
          opening.band(u - 0.035, u + 0.035, 0.91, 1.74, 0.2, silver, 0.07);
        }
        band(l - 0.18, r + 0.18, 3.02, 3.22, 1.23, slate, depth);
        band(l - 0.22, r + 0.22, 3.22, 3.3, 1.28, silver, depth);
      }
    }

    // Brick spandrels and returns around grouped upper lights.
    const half = theatre ? 2.62 : 1.53;
    course(a, x - half, sill, head);
    course(x + half, b, sill, head);
    if (!theatre) course(x - 0.13, x + 0.13, sill, head);
    const sash = (l, r, y, h, panes, frame) => {
      const back = reveal(l, r, -0.28);
      lights(glass, back, 0, r - l, y, h, panes, frame, j);
      back.band(0, r - l, h - 0.83, h - 0.74, 0.14, frame);
      band(l - 0.08, r + 0.08, y - 0.15, y, 0.14, cornice, -0.32);
      band(l, r, h, h + 0.16, 0.046, theatre ? precast : masonry[2]);
    };
    if (theatre) sash(x - half, x + half, sill, head, 5, bronze);
    else {
      sash(x - half, x - 0.13, sill, head, 1, bronze);
      sash(x + 0.13, x + half, sill, head, 1, bronze);
    }
  }

  if (theatre) {
    // The upper range steps back from the brick belt. The end bays
    // stand forward and return around the corner to the loading doors.
    band(0, w, cap, cap + 0.34, 0.34, cornice, -0.96);
    for (let j = 0; j < 5; j++) {
      const a = j * pitch, b = a + pitch;
      const end = j === 0 || j === 4;
      const d = end ? 0.12 : -0.32;
      const high = top + (end ? 1.22 : 0.08);
      const l = a + 1.36, r = b - 1.36;
      const panel = (u, v, y, h) => {
        band(u, v, y, h, d, lintel, -0.96);
        brickFace(formwork, point(u, d), point(v, d), h, FRONTAGE.exchangeStone, y, { offset: u, rise: y, scale: 2.6 });
      };
      panel(a, b, cap + 0.34, 10.94);
      panel(a, l, 10.94, 13.51);
      panel(r, b, 10.94, 13.51);
      panel(a, b, 13.51, high);
      // Three tall lights in each limestone bay, separated by
      // projecting stone mullions on the upper floor.
      const upper = reveal(l, r, d - 0.47);
      lights(glass, upper, 0, r - l, 10.94, 13.51, 3, bronze, j + 3);
      for (const t of [l + (r - l) / 3, r - (r - l) / 3]) {
        band(t - 0.105, t + 0.105, 10.94, 13.51, d + 0.03, lintel, d - 0.47);
      }
      upper.band(0, r - l, 12.61, 12.7, 0.12, silver);
      band(l - 0.13, r + 0.13, 10.8, 10.94, d + 0.13, precast, d - 0.44);
      if (end) {
        // Return each projecting pavilion above the main roof, with
        // a recessed stone field between the two full-height piers.
        for (const [u, v] of [[a, a + 0.66], [b - 0.66, b]]) {
          band(u, v, 9.85, high, 0.34, precast, 0.09);
          brickFace(formwork, point(u, 0.34), point(v, 0.34), high, FRONTAGE.exchangeStone,
            9.85, { offset: u, rise: 9.85, scale: 2.6 });
        }
        band(a, b, 14.02, 14.31, 0.41, cornice, 0.09);
        band(a, b, top + 0.43, high - 0.19, 0.31, lintel, 0.09);
      }
      band(a, b, high - 0.19, high, d + (end ? 0.36 : 0.08), cornice, -0.96);
      band(a, b, high, high + 0.24, d + (end ? 0.52 : 0.25), lintel, -1.2);
    }
  } else {
    // Continue the terracotta belt around the Freemason corner.
    band(0, w, 4.83, 5.01, 0.19, masonry[2]);
    band(0, w, 6.32, 6.5, 0.16, brick[0]);
    band(0, w, top - 0.5, top, 0.32, cornice);
    for (let j = 0; j < 5; j++) {
      const a = j * pitch, b = a + pitch;
      const high = top + (j === 0 || j === 4 ? 0.91 : 0.45);
      course(a, b, top, high, 0.08);
      band(a, b, high, high + 0.17, 0.26, lintel, -1.01);
    }
  }
}
