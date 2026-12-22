import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, canopy, face } from './StreetFront.js';

const { masonry, recess, tires, slate, cornice, precast, silver, roofs, windows, officeGlass } = FRONTAGE;

// Double-sided parapets above the recessed roof surface. Carry the
// masonry round each return and let the folded cap overhang both edges.
function parapet(bricks, { length: w, point, band }, deck, top, tone) {
  band(0, w, deck, top, 0, tone, -0.31);
  brickFace(bricks, point(0), point(w), top, tone, deck);
  band(-0.04, w + 0.04, top, top + 0.088, 0.065, slate, -0.37);
}

function panes(glass, f, l, r, sill, head, cols, rows, frame = tires, depth = 0.06) {
  f.band(l, r, sill, head, depth, frame, depth - 0.18);
  const dx = (r - l) / cols, dy = (head - sill) / rows;
  for (let i = 0; i < cols; i++) {
    const a = l + dx * i;
    for (let j = 0; j < rows; j++) {
      const y = sill + dy * j;
      glass.panel(f.point(a + 0.032), f.point(a + dx - 0.032), y + 0.032, y + dy - 0.032,
        j ? windows[2] : recess, depth + 0.024, officeGlass[(i + j) % 4]);
    }
  }
}

// The York storefronts share a party wall but have different roof
// sections. A shallow truss rises behind the antique shop's front wall.
export function yorkShops(mass, bricks, glass, { ring, id, top }) {
  const attic = id === 407402838;
  const front = attic ? 3 : 1;
  const tone = masonry[attic ? 2 : 0], deck = top - (attic ? 1.21 : 0.43);
  brickBlock(mass, bricks, ring, deck, tone, attic ? -1 : 0);
  const f = face(mass, ring[front], ring[front + 1]);
  const { length: w, band, rect } = f;
  around(mass, ring, (side, i) => {
    if (!attic && (i === 0 || i === 5)) return; // under the higher neighbour
    const height = attic && i !== front ? top - 0.43 : top;
    parapet(bricks, side, deck, height, tone);
    if (i === front || side.length < 6) return;
    if (attic && i === 2) {
      // High service lights on the west wall, facing the parking court.
      for (let k = 0; k < 5; k++) {
        const a = 2.64 + k * 4.98;
        panes(glass, side, a, a + 2.58, 2.86, 4.36, 4, 2);
        side.band(a - 0.12, a + 2.7, 2.72, 2.86, 0.136, cornice);
      }
    } else if (!attic && i === 2) {
      // The workroom borrows daylight from the narrow garage alley.
      for (const x of [5.3, 11.7, 18.1, 24.5]) {
        panes(glass, side, x - 1.83, x + 1.83, 2.48, 3.61, 5, 2, silver);
        side.band(x - 1.92, x + 1.92, 2.36, 2.48, 0.13, cornice);
      }
    } else if (i === (attic ? 1 : 3)) {
      // Recessed loading doors at the back of the two workshops.
      side.band(0.62, 4.51, 0, 3.29, 0.075, slate);
      for (let j = 0; j < 8; j++) side.band(0.77, 4.36, j * 0.39, j * 0.39 + 0.36, 0.094, roofs[0]);
      panes(glass, side, 5.1, 6.42, 0, 2.58, 1, 2);
    }
  });
  const door = x => {
    band(x - 0.86, x + 0.86, 0, 3.49, 0.144, precast);
    panes(glass, f, x - 0.72, x + 0.72, 0.04, 3.34, 1, 1, tires, 0.164);
    band(x - 0.72, x + 0.72, 2.36, 2.45, 0.205, silver);
    band(x - 0.66, x + 0.66, 0.05, 0.32, 0.205, slate);
  };
  if (!attic) {
    // 223 West York. A single wide steel sash and a tall stone portal.
    door(w - 1.44);
    panes(glass, f, 0.54, w - 2.92, 1.02, 3.33, 5, 4, silver);
    band(0.43, w - 2.81, 0.91, 1.02, 0.149, precast);
    band(0.43, w - 2.81, 3.33, 3.47, 0.11, masonry[2]);
    // Low roof behind the street parapet, split at the rear workroom.
    band(0.35, w - 0.42, deck, deck + 0.24, -19.36, roofs[2], -30.37);
    band(0.35, w - 0.42, deck + 0.24, deck + 0.32, -19.29, slate, -19.47);
    return;
  }
  door(1.46);
  door(w - 1.46);
  panes(glass, f, 2.74, w - 2.74, 0.57, 3.65, 4, 1);
  band(2.66, w - 2.66, 0.43, 0.57, 0.165, precast);
  canopy(mass, f, 2.39, w - 2.39, 3.42, 4.38, 1.51, tires);
  // Corbelled brick courses and inset vent panels below the coping.
  for (const x of [1.46, w - 1.46]) {
    band(x - 0.65, x + 0.65, 4.74, 5.62, 0.1, cornice);
    for (let j = 0; j < 5; j++) band(x - 0.52, x + 0.52, 4.86 + j * 0.134, 4.94 + j * 0.134, 0.125, slate);
  }
  band(0, w, top - 0.69, top - 0.53, 0.1, masonry[0]);
  band(0, w, top - 0.35, top - 0.17, 0.16, tone);
  for (let i = 0; i < 32; i++) {
    const x = (i + 0.5) * w / 32;
    band(x - 0.102, x + 0.102, top - 0.53, top - 0.35, 0.12, tone);
  }
  mass.loft(rect(0.31, w - 0.31, -0.31, -26.94), rect(w / 2 - 0.13, w / 2 + 0.13, -0.31, -26.94),
    deck, top - 0.22, roofs[0], { cap: true });
  band(w / 2 - 0.18, w / 2 + 0.18, top - 0.23, top - 0.14, -0.3, slate, -26.96);
}

// 248 West Bute. Brick ends frame the dark continuous upper ribbon.
// At street level the middle of the facade steps back into the plan.
export function buteCommons(mass, bricks, glass, { ring, top }) {
  const deck = top - 0.79, brick = masonry[0];
  const front = face(mass, ring[3], ring[8]);
  const side = face(mass, ring[8], ring[9]);
  const w = front.length, d = side.length;
  // Clip the sharp tip of the brick pier clear of the sidewalk as it
  // rounds the corner. The continuous coping above retains its point.
  const corner = [...ring.slice(0, 8), front.point(w - 0.42), side.point(0.42), ...ring.slice(9)];
  brickBlock(mass, bricks, corner, deck, brick);
  // Bridge the recessed ground floor, leaving the approach underneath.
  front.band(5.52, w - 5.56, 3.42, deck, 0, brick, -2.13);
  const upper = [...ring.slice(0, 4), ...ring.slice(8)];
  around(mass, upper, (f, i) => {
    parapet(bricks, f, deck, top, brick);
    if (i === 3 || i === 4 || f.length < 4) return;
    const n = Math.max(1, Math.round(f.length / 4.74)), pitch = f.length / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      for (const y of [0.94, 4.64]) panes(glass, f, x - 1.16, x + 1.16, y, y + 1.98, 2, 1);
    }
  });
  // Full-width sunshades wrap the street corner, stopping just short
  // of the end walls. Thin folded edges stand clear of the glazing.
  for (const f of [front, side]) {
    const l = 0.78, r = f.length - l;
    canopy(mass, f, l, r, 6.96, 7.49, 1.13, slate);
    f.band(l, r, 6.89, 6.99, 1.18, tires, 0.94);
    f.band(l, r, 7.48, 7.56, 0.22, roofs[1]);
  }
  front.band(0.85, w - 0.85, 3.41, 7.21, 0.093, slate, -0.09);
  const bay = (w - 1.7) / 11;
  for (let i = 0; i < 11; i++) {
    const x = 0.85 + (i + 0.5) * bay;
    panes(glass, front, x - 0.53, x + 0.53, 4.58, 6.92, 1, 1, tires, 0.133);
    front.band(x - 0.54, x - 0.49, 3.43, 4.58, 0.126, recess);
  }
  front.band(0.84, w - 0.84, 3.36, 3.51, 0.207, tires, -0.28);
  for (const i of [3, 7]) {
    const f = face(mass, ring[i], ring[i + 1]);
    panes(glass, f, i === 3 ? 0.85 : 0.03, f.length - (i === 3 ? 0.03 : 0.85), 0.06, 3.38, 4, 1);
  }
  const porch = face(mass, ring[5], ring[6]);
  for (const x of [1.24, porch.length - 1.24]) {
    panes(glass, porch, x - 1.19, x + 1.19, 0.03, 3.35, 2, 1);
    porch.band(x - 1.19, x + 1.19, 2.42, 2.5, 0.103, tires);
  }
  // The Duke elevation has grouped lights punched through pale panels.
  side.band(1.03, d - 1.02, 3.58, 7.09, 0.055, roofs[2]);
  for (let i = 0; i < 4; i++) {
    const x = 3.34 + i * (d - 6.68) / 3;
    panes(glass, side, x - 1.82, x + 1.82, 4.91, 6.92, 3, 1, tires, 0.091);
    for (const t of [-1.06, 1.06]) panes(glass, side, x + t - 0.56, x + t + 0.56, 0.93, 2.98, 1, 1);
  }
  // A set-back roof plant enclosure and its raised louvred screen.
  front.band(5.35, 14.36, deck, top + 1.46, -17.36, roofs[0], -22.24);
  front.band(5.18, 14.53, top + 1.46, top + 1.62, -17.19, slate, -22.41);
  for (let j = 0; j < 7; j++) {
    const y = top - 0.37 + j * 0.23;
    front.band(6, 13.7, y, y + 0.12, -17.25, slate, -17.37);
    front.band(14.3, 14.43, y, y + 0.12, -17.79, slate, -21.81);
  }
  // The lower return sits behind the parapet from street level.
  front.band(6.4, 10.26, deck, top - 0.02, -7.3, roofs[1], -17.36);
  front.band(6.29, 10.37, top - 0.02, top + 0.12, -7.19, silver, -17.36);
}
