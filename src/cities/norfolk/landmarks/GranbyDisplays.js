import { FRONTAGE } from '../materials.js';
import { brickFace, face, lights } from './StreetFront.js';
import { doors, roundel } from './NorthTrim.js';

const { bronze, cornice, lintel, precast, recess, silver, slate, tires, studioPaint } = FRONTAGE;

// The painted shop has a low dark lintel and three tall windows above.
// Sweep original bands of colour through the parapet, with the edges of
// adjacent fields sharing every cut. Keep the paint off the glass.
export function paintedFront(mass, f, base, top) {
  const { length: w, rect, band } = f;
  const colours = [slate, studioPaint[5], FRONTAGE.neonHouse, FRONTAGE.wilsonBlue,
    studioPaint[5], studioPaint[3], FRONTAGE.rotundaGreen, FRONTAGE.patina, tires];
  const cut = t => {
    const wave = Math.sin(t * Math.PI);
    return [0, 0.13 + 0.09 * wave, 0.26 + 0.08 * t, 0.35 + 0.13 * wave,
      0.53 + 0.07 * wave, 0.56 + 0.074 * wave, 0.7 - 0.09 * t, 0.76 + 0.075 * wave, 0.95 - 0.1 * t, 1];
  };
  const strip = (row, i) => rect(row[i] * w, row[i + 1] * w, 0.048, 0.025);
  for (let j = 0; j < 12; j++) {
    const a = j / 12, b = (j + 1) / 12;
    const lower = cut(a), upper = cut(b);
    colours.forEach((tone, i) => mass.loft(strip(lower, i), strip(upper, i),
      base + (top - base) * a, base + (top - base) * b, tone));
  }
  roundel(mass, f, w * 0.2, (base + top) / 2, 0.54, 0.077, tires);
  roundel(mass, f, w * 0.2, (base + top) / 2, 0.47, 0.095, studioPaint[2]);
  // Painted fins continue between the three lights, with a narrow
  // aluminium return catching the light on either side of the joint.
  for (let i = 1; i < 3; i++) {
    const x = 0.36 + i * (w - 0.72) / 3;
    band(x - 0.105, x + 0.105, 3.66, base, 0.044, silver);
    band(x - 0.066, x + 0.066, 3.66, base, 0.058, colours[i * 3]);
  }
  band(0, w, 3.34, 3.43, 0.27, tires);
  mass.loft(rect(0, w, 0.27, 0), rect(0, w, 0.05, 0), 3.43, 3.66, slate);
}

// Projecting enamel blade on two steel outriggers. Retain the rolled
// outer corner and thin red piping, leaving both faces unlettered.
export function blade(mass, { band, rect }) {
  const x = 0.82;
  for (const y of [4.32, 6.41]) band(x - 0.06, x + 0.06, y, y + 0.085, 0.52, tires);
  function shell(half, lip, tone) {
    const section = a => rect(x - half, x + half, 1.19 + (0.48 - lip) * Math.cos(a), 0.34 + lip);
    const y = a => 6.28 + (0.48 - lip) * Math.sin(a);
    const bottom = section(0);
    mass.loft(bottom, bottom, 4 + lip, y(0), tone, { soffit: true });
    for (let j = 0; j < 8; j++) {
      const a = j * Math.PI / 16, b = (j + 1) * Math.PI / 16;
      mass.loft(section(a), section(b), y(a), y(b), tone, { cap: j === 7 });
    }
  }
  shell(0.11, 0, FRONTAGE.paint[3]);
  shell(0.122, 0.044, tires);
  band(x - 0.096, x + 0.096, 3.72, 4, 1.59, precast, 0.42);
}

// Paired glass-block jambs and inset panels on the white shop.
function vitrine(f, width) {
  const { band, panel } = f;
  for (const start of [0, width - 0.43]) {
    panel(start, start + 0.43, 0.74, 3.48, silver, 0.104);
    for (let i = 0; i < 2; i++) {
      const x = start + i * 0.215;
      for (let j = 0; j < 13; j++) {
        const y = 0.74 + j * 0.21;
        panel(x + 0.01, x + 0.205, y + 0.009, y + 0.201, FRONTAGE.windows[(i + j) % 3], 0.12, silver);
        panel(x + 0.03, x + 0.05, y + 0.055, y + 0.185, lintel, 0.127);
      }
    }
  }
  band(0, width, 0, 0.76, 0.13, lintel);
  const pitch = width / 5;
  for (let i = 0; i < 5; i++) {
    const x = i * pitch;
    panel(x + 0.066, x + pitch - 0.066, 0.1, 0.65, tires, 0.14);
    panel(x + 0.09, x + pitch - 0.09, 0.118, 0.62, slate, 0.145);
  }
}

// The deep tile and brick entries open straight onto the brick verge.
// Keep both the stone apron and the narrow metal sill flush and end the
// last row short of the scored through walk, which bends at this block.
function entry(mass, glass, f, l, r, depth, head, light) {
  const { point, rect, band } = f;
  const door = face(mass, point(l, -depth), point(r, -depth));
  const width = r - l, frame = light ? bronze : tires;
  lights(glass, door, 0, width, 0.02, 2.41, 2, frame);
  lights(glass, door, 0, width, 2.41, head, 1, frame, 2);
  doors(door, width / 2, width / 2 - 0.055, frame, 2.39);
  door.band(0, width, 0.01, 0.07, 0.18, silver);
  const end = 0.68, pitch = (end + depth) / 3;
  band(l, r, 0, 0.003, end, recess, -depth);
  for (let j = 0; j < 3; j++) {
    const back = j * pitch - depth, front = back + pitch;
    for (let i = 0; i < 3; i++) {
      const x = l + i * width / 3;
      const tile = d => rect(x + d, x + width / 3 - d, front - d, back + d);
      mass.loft(tile(0.003), tile(0.011), 0.003, 0.008, j === 2 ? precast : cornice, { cap: true });
    }
  }
}

// Read from north to south along the west facade. Each shop has its
// own pattern of masonry returns, plate glass and recessed entrances.
export function displays({ mass, brick, formwork }, glass, ring, f, style, head, tone) {
  const { length: w, band, point } = f;
  const mid = w / 2, pale = style === 'frame' || style === 'ribbon';
  const skin = pale ? formwork : brick;
  const lower = [ring[0], ring[1], point(0)];
  let last = 0;
  function pier(end) {
    brickFace(skin, point(last), point(end), head, tone, 0, { scale: 0.9, offset: last });
    band(last, end, 0, 0.13, 0.037, pale ? cornice : slate);
    lower.push(point(end));
  }
  function opening(l, r, depth, sill = 0, panes = 1) {
    pier(l);
    const a = point(l, -depth), b = point(r, -depth);
    lower.push(a, b, point(r));
    last = r;
    for (const [p, q] of [[point(l), a], [b, point(r)]]) {
      brickFace(skin, p, q, head, tone, 0, { scale: 0.9 });
    }
    if (!sill) {
      entry(mass, glass, f, l, r, depth, head, pale);
      return;
    }
    const wall = face(mass, a, b), width = r - l;
    const ceiling = style === 'tile' ? 2.84 : head;
    lights(glass, wall, 0, width, sill, ceiling, panes, tires, 1);
    wall.band(0, width, sill, sill + 0.064, 0.104, tires);
    for (const x of [0, width - 0.065]) wall.band(x, x + 0.065, sill, ceiling, 0.105, tires);
    if (style === 'frame') vitrine(wall, width);
    else {
      band(l, r, 0, sill, 0, tone, -depth);
      brickFace(skin, point(l), point(r), sill, tone, 0, { scale: 0.9, offset: l });
      band(l - 0.04, r + 0.04, sill - 0.075, sill, 0.065, pale ? lintel : bronze, -depth);
    }
    if (ceiling < head) {
      band(l, r, ceiling, head, 0, tone, -depth);
      brickFace(brick, point(l), point(r), head, tone, ceiling, { scale: 0.9, rise: ceiling });
    }
  }
  if (style === 'frame') {
    opening(0.54, 2.22, 0.98);
    opening(2.33, w - 0.48, 0.21, 0.74, 3);
    band(0.49, w - 0.43, head - 0.05, head + 0.28, 0.11, tires, -0.26);
    for (const x of [0.21, w - 0.39]) {
      for (let i = 0; i < 5; i++) band(x + i * 0.04, x + i * 0.04 + 0.017, 0.15, head + 0.29, 0.05, bronze);
    }
  } else if (style === 'tile') {
    opening(0.49, mid - 1.17, 0.19, 0.92);
    opening(mid - 0.94, mid + 0.94, 1.31);
    opening(mid + 1.17, w - 0.49, 0.19, 0.92);
  } else if (style === 'buff') {
    opening(0.49, 2.39, 1.68);
    const pitch = (w - 2.72) / 3;
    for (let i = 0; i < 3; i++) opening(2.72 + pitch * i, 2.42 + pitch * (i + 1), 0.23, 0.46);
    band(2.61, w - 0.18, 0.03, 0.16, 0.089, FRONTAGE.stationBrick);
  } else {
    opening(0.49, w - 2.44, 0.28, style === 'brick' ? 0.94 : 0.52, 4);
    opening(w - 2.22, w - 0.48, 1.13);
  }
  pier(w);
  mass.block(lower, { top: head, tone, edges: false });
}
