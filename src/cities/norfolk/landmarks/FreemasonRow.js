import { FRONTAGE } from '../materials.js';
import { face, brickFace, lights } from './StreetFront.js';
import { dentils, gableBrick, gableRakes, panelDoor, rainLeader, shingleRoof } from './FreemasonJoinery.js';
import { bar } from './NorthTrim.js';
import { flight } from './FreemasonSteps.js';

const { masonry, lintel, cornice, slate, bronze, tires, recess, roofs } = FRONTAGE;
const eave = 8.73, landing = 1.44;

// The district inventory records four attached homes between Duke
// and the bend. Keep the garden openings on the same axes as the stairs.
// https://www.dhr.virginia.gov/historic-registers/122-0060/
export function rowFront(length) {
  const pitch = length / 4;
  return Array.from({ length: 4 }, (_, i) => {
    const left = i * pitch, right = left + pitch;
    const mirror = i % 2 === 1;
    const door = mirror ? left + 1.55 : right - 1.55;
    const centre = mirror ? left + 0.69 * pitch : left + 0.31 * pitch;
    return { left, right, door, centre, end: i === 0 || i === 3 };
  });
}

// The doors share the same shallow fanlight, even where the stairs
// mirror one another. Keep the glass and spokes behind the timber lip.
function transom(mass, f, half) {
  const { band, rect } = f;
  band(0, 2 * half, 4, 4.52, 0.096, lintel);
  const cut = (a, radius, depth) => {
    const w = Math.max(0.003, radius * Math.cos(a));
    return rect(half - w, half + w, depth, 0.09);
  };
  for (const [radius, depth, tone] of [[0.7, 0.126, cornice], [0.63, 0.139, slate]]) {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 16, b = (i + 1) * Math.PI / 16;
      const y = t => 4 + radius * 0.66 * Math.sin(t);
      mass.loft(cut(a, radius, depth), cut(b, radius, depth), y(a), y(b), tone);
    }
  }
  for (let i = 1; i < 6; i++) {
    const a = i * Math.PI / 6;
    bar(mass, f, half, 4, half + 0.63 * Math.cos(a), 4 + 0.416 * Math.sin(a), 0.028, 0.16, lintel);
  }
}

// The red brick heads flare above the opening. Turn the last course
// back to the sash and keep the joints visible against the mortar.
function jackArch(mass, f, x, half, head, depth, tone) {
  f.band(x - half, x + half, head, head + 0.245, 0.028, cornice, -depth);
  const count = Math.round(half / 0.106) * 2 + 1;
  const accent = tone === masonry[0] ? masonry[2] : masonry[0];
  for (let j = 0; j < count; j++) {
    const cut = r => f.rect(x - r + (j + 0.045) * 2 * r / count,
      x - r + (j + 0.955) * 2 * r / count, 0.064, 0.012);
    mass.loft(cut(half), cut(half + 0.105), head, head + 0.25,
      j % 3 ? tone : accent, { cap: true, soffit: true });
  }
}

// Each tall slot goes back to the sash plane. Close just the
// spandrels, continuing the bond from the piers across the face.
function brickWall(mass, bricks, glass, outline, f, bays, tone, offset = null) {
  const { point, band, length } = f;
  const street = offset !== null;
  const skin = (l, r, y, h) => brickFace(bricks, point(l), point(r), h, tone, y,
    { offset: (offset ?? 0) + l, rise: y });
  const pier = (l, r) => {
    skin(l, r, 0, eave);
    band(l, r, 1.31, 1.43, 0.054, masonry[2]);
  };
  outline.push(point(0));
  let edge = 0;
  for (const { x, door, wide } of bays) {
    const half = door ? 0.83 : wide ? 1.11 : 0.65;
    const l = x - half, r = x + half, depth = door ? 0.46 : street ? 0.32 : 0.24;
    pier(edge, l);
    const a = point(l, -depth), b = point(r, -depth);
    outline.push(point(l), a, b, point(r));
    const back = face(mass, a, b);
    if (street) {
      // Continue the running bond around the two sides of each reveal.
      brickFace(bricks, point(l), a, eave, tone, 0, { offset: offset + l });
      brickFace(bricks, b, point(r), eave, tone, 0, { offset: offset + r - depth });
    }
    const fill = (lo, hi) => {
      band(l, r, lo, hi, 0, tone, -depth);
      skin(l, r, lo, hi);
    };
    let y = 0;
    if (door) {
      fill(0, landing);
      panelDoor(mass, back, half, 0.565, landing, 3.89, 0.08, bronze);
      for (const u of [0.12, 2 * half - 0.12]) {
        back.band(u - 0.117, u + 0.117, landing, 3.96, 0.157, lintel);
      }
      back.band(0, half * 2, 3.89, 4, 0.16, lintel);
      transom(mass, back, half);
      y = 4.52;
    }
    const sash = (sill, head, panes) => {
      fill(y, sill);
      band(l - 0.083, r + 0.083, sill - 0.103, sill, 0.119, cornice, -depth);
      lights(glass, back, 0, half * 2, sill, head, panes, lintel, Math.floor(x));
      const middle = (sill + head) / 2;
      back.band(0, half * 2, middle - 0.041, middle + 0.041, 0.135, lintel);
      if (wide) back.band(half - 0.061, half + 0.061, sill, head, 0.14, lintel);
      for (let i = 1; i < panes; i += 2) {
        const u = i * 2 * half / panes;
        back.panel(u - 0.013, u + 0.013, sill, head, lintel, 0.092);
      }
      if (street && head > landing) {
        for (const u of [0.044, half * 2 - 0.044]) {
          back.band(u - 0.042, u + 0.042, sill, head, 0.151, lintel, 0.035);
        }
        back.band(0, half * 2, head - 0.086, head, 0.154, lintel);
        for (const v of [(sill + middle) / 2, (middle + head) / 2]) {
          back.panel(0, half * 2, v - 0.014, v + 0.014, lintel, 0.093);
        }
        const lip = d => f.rect(l - 0.095, r + 0.095, d, -depth);
        mass.loft(lip(0.155), lip(0.058), sill - 0.048, sill + 0.026, FRONTAGE.precast, { cap: true });
        jackArch(mass, f, x, half, head, depth, tone);
      } else if (head > landing) band(l - 0.104, r + 0.104, head, head + 0.17, 0.071, lintel, -depth);
      y = head;
    };
    if (!door) {
      sash(0.37, 1.19, 2);
      band(l, r, 1.31, 1.43, 0.054, masonry[2]);
      sash(2.03, 4.46, wide ? 4 : 2);
    }
    sash(5.91, 7.96, wide ? 4 : 2);
    fill(y, eave);
    edge = r;
  }
  pier(edge, length);
  if (street) {
    band(0, length, eave - 0.47, eave - 0.34, 0.108, FRONTAGE.precast);
    dentils(f, 0, length, eave - 0.294, 0.248);
  }
  band(-0.052, length + 0.052, eave - 0.34, eave - 0.15, 0.17, cornice);
  band(-0.077, length + 0.077, eave - 0.15, eave, 0.29, lintel);
}

// Square porch piers rise from the brick cheeks. Keep the lowest
// tread behind the through walk even at its narrowest (western) end.
function porch(mass, bricks, f, x, tone) {
  const { point, band } = f;
  const l = x - 1.18, r = x + 1.18;
  band(l, r, 0, landing, 1.05, tone);
  brickFace(bricks, point(l, 1.05), point(r, 1.05), landing, tone);
  band(l - 0.048, r + 0.048, landing - 0.11, landing, 1.08, cornice, -0.46);
  flight(mass, f, x, 0.86, 3.04, 0.25, 8, landing / 8, [masonry[2], roofs[1], cornice]);
  for (const t of [x - 1.02, x + 1.02]) {
    band(t - 0.15, t + 0.15, landing, 2.53, 1.02, tone, 0.7);
    for (const [a, b] of [[1.02, 0.7], [0.7, 1.02]]) {
      const u = a > b ? t + 0.15 : t - 0.15;
      brickFace(bricks, point(u, a), point(u, b), 2.53, tone, landing, { rise: landing });
    }
    brickFace(bricks, point(t - 0.15, 1.02), point(t + 0.15, 1.02), 2.53, tone, landing, { rise: landing });
    band(t - 0.18, t + 0.18, 2.53, 2.64, 1.05, cornice, 0.67);
    band(t - 0.107, t + 0.107, 2.64, 4.76, 0.965, lintel, 0.75);
    for (const y of [2.64, 4.62]) band(t - 0.144, t + 0.144, y, y + 0.14, 1, lintel, 0.715);
    for (const y of [1.56, 2.4]) band(t - 0.031, t + 0.031, y, y + 0.053, 0.71, tires);
    for (let i = 1; i < 6; i++) {
      const d = i * 0.123;
      band(t - 0.016, t + 0.016, 1.6, 2.4, d + 0.016, tires, d - 0.016);
    }
  }
  band(l, r, 4.76, 5.06, 1.14, lintel);
  dentils(f, l, r, 4.93, 1.213, 0.165);
  const crown = d => f.rect(l - d, r + d, 1.14 + d, 0);
  mass.loft(crown(0.034), crown(0.108), 5.06, 5.19, cornice, { soffit: true });
  band(l - 0.12, r + 0.12, 5.19, 5.26, 1.26, slate);
}

// Intersect the two short cross gables with the main slope. Their
// ridges die inside the long roof instead of crossing its far pitch.
function pitchedRoof(mass, shingles, f, half, reach, rise) {
  const foot = f.rect(-0.22, half * 2 + 0.22, 0.28, -reach);
  const ridge = f.rect(half - 0.012, half + 0.012, 0.28, -reach);
  mass.loft(foot, ridge, eave, eave + rise, slate, { cap: true, soffit: true });
  shingleRoof(shingles, f, half, half + 0.22, 0.28, -reach, eave + 0.018, eave + rise + 0.026);
}

function pediment(mass, bricks, f, half, rise, tone) {
  gableBrick(bricks, f, half, half + 0.22, eave, rise, tone, 0.302);
  const rake = gableRakes(mass, f, half, half + 0.22, eave, eave + rise);
  rake(-0.2, -0.055, 0.368, 0.23, lintel);
  rake(-0.055, 0.051, 0.425, 0.22, cornice);
}

export function freemasonRow(mass, bricks, glass, shingles, ring) {
  const front = face(mass, ring[1], ring[2]), width = front.length;
  const duke = face(mass, ring[2], ring[3]), half = duke.length / 2;
  const rear = face(mass, ring[3], ring[0]), west = face(mass, ring[0], ring[1]);
  const outline = [];
  const homes = rowFront(width);
  for (const [i, { left, right, centre, door, end }] of homes.entries()) {
    const tone = masonry[i === 1 || i === 3 ? 2 : 0];
    const bays = [{ x: centre - 1.07 }, { x: centre + 1.07 }, { x: door, door: true }];
    const unit = face(mass, front.point(left), front.point(right));
    brickWall(mass, bricks, glass, outline, unit,
      bays.sort((a, b) => a.x - b.x).map(b => ({ ...b, x: b.x - left })), tone, left);
    porch(mass, bricks, front, door, tone);
    if (i) rainLeader(mass, front, left, eave, 0.26, bronze);
    if (end) {
      const gable = face(mass, front.point(centre - 2.04), front.point(centre + 2.04));
      pitchedRoof(mass, shingles, gable, 2.04, 3.86, 1.68);
      pediment(mass, bricks, gable, 2.04, 1.68, tone);
    }
  }
  const ends = [{ x: 2.34 }, { x: half, wide: true }, { x: 2 * half - 2.34 }];
  brickWall(mass, bricks, glass, outline, duke, ends, masonry[2]);
  const lane = Array.from({ length: 8 }, (_, i) => ({ x: (i + 0.5) * rear.length / 8, wide: i % 2 === 0 }));
  brickWall(mass, bricks, glass, outline, rear, lane, masonry[0]);
  brickWall(mass, bricks, glass, outline, west, ends, masonry[0]);
  mass.block(outline, { top: eave, tone: masonry[2], edges: false });
  pitchedRoof(mass, shingles, duke, half, width + 0.28, 3.86);
  for (const end of [duke, west]) {
    pediment(mass, bricks, end, half, 3.86, end === duke ? masonry[2] : masonry[0]);
    for (const t of [half - 0.78, half + 0.78]) {
      end.band(t - 0.57, t + 0.57, 9.12, 10.85, 0.373, lintel, 0.29);
      end.panel(t - 0.48, t + 0.48, 9.21, 10.76, slate, 0.398);
      for (let j = 0; j < 11; j++) {
        const y = 9.21 + j * 0.14;
        end.band(t - 0.48, t + 0.48, y, y + 0.061, 0.435, cornice, 0.38);
      }
    }
  }
  for (const x of [homes[0].right, homes[2].right]) {
    const stack = front.rect(x - 0.51, x + 0.51, -4.53, -5.88);
    mass.block(stack, { base: 11.12, top: 13.13, tone: masonry[2], edges: false });
    stack.forEach((a, i) => brickFace(bricks, a, stack[(i + 1) % 4], 13.13, masonry[2], 11.12, { rise: 11.12 }));
    front.band(x - 0.59, x + 0.59, 12.94, 13.22, -4.44, masonry[0], -5.97);
    front.band(x - 0.64, x + 0.64, 13.22, 13.33, -4.39, cornice, -6.02);
  }
}
