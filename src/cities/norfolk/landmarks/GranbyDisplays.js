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
function entry(mass, glass, f, l, r, depth, head, light, end = 0.68) {
  const { point, rect, band } = f;
  const door = face(mass, point(l, -depth), point(r, -depth));
  const width = r - l, frame = light ? bronze : tires;
  lights(glass, door, 0, width, 0.02, 2.41, 2, frame);
  lights(glass, door, 0, width, 2.41, head, 1, frame, 2);
  doors(door, width / 2, width / 2 - 0.055, frame, 2.39);
  door.band(0, width, 0.01, 0.07, 0.18, silver);
  const pitch = (end + depth) / 3;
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

// The joint along the south end of the sill continues into the walk.
export function displayJamb(width, pale) {
  const pier = pale ? 0.54 : 0.49;
  const right = width - pier;
  return { pier, right, corner: right - (pale ? 2.28 : 1.71) };
}

// The brick shop and the pale shop next door have continuous display
// cases. Turn the window and its base into the south door pocket, with
// a single metal corner post instead of a masonry divider.
function cornerDisplay({ mass, brick }, glass, ring, f, head, tone, pale) {
  const { point, band, length: w } = f;
  const { pier: l, right: r, corner: turn } = displayJamb(w, pale);
  const sill = pale ? 0.47 : 1.12, depth = pale ? 1.68 : 1.32;
  const lip = pale ? 0.17 : 0.23;
  const start = point(l, -lip), corner = point(turn, -lip);
  const a = point(turn, -depth), b = point(r, -depth);
  mass.block([ring[0], ring[1], point(0), point(l), start, corner, a, b, point(r), point(w)],
    { top: head, tone, edges: false });
  const skin = (p, q, y) => brickFace(brick, p, q, y, tone, 0, { scale: 0.9 });
  if (!pale) {
    skin(point(0), point(l), head);
    skin(point(r), point(w), head);
    skin(b, point(r), head);
  }
  const panes = pale ? 3 : 4;
  for (const [p, q, count] of [[start, corner, panes], [corner, a, 1]]) {
    const wall = face(mass, p, q), width = wall.length;
    lights(glass, wall, 0, width, sill, head, count, tires, 2);
    if (!pale) skin(p, q, sill);
    else {
      for (let j = 0; j < count; j++) {
        wall.band(j * width / count + 0.009, (j + 1) * width / count - 0.009,
          0.049, sill - 0.07, 0.089, lintel);
      }
      wall.band(0, width, 0, 0.049, 0.058, slate);
    }
    wall.band(0, width, sill - 0.071, sill, 0.145, lintel);
    wall.band(0, width, sill, sill + 0.053, 0.119, tires);
    wall.band(0, width, head - 0.092, head, 0.12, tires);
  }
  for (let j = 0; j < panes; j++) {
    const x = l + j * (turn - l) / panes;
    band(x - 0.034, x + 0.034, sill, head, 0.113 - lip, tires, -lip);
  }
  band(turn - 0.04, turn + 0.113, sill, head, 0.113 - lip, tires, -lip - 0.04);
  band(turn, turn + 0.145, sill - 0.071, sill, 0.145 - lip, lintel, -lip);
  if (pale) band(turn, turn + 0.089, 0.049, sill - 0.071, 0.089 - lip, lintel, -lip);
  // Keep the door stiles clear of the returning sill. The dark
  // jamb continues past the glass corner to the transom above.
  const jamb = turn + 0.16;
  band(turn, jamb, 0, head, 0.156 - depth, tires, -depth);
  band(r - 0.063, r, 0, head, 0.156 - depth, tires, -depth);
  band(jamb, r, head - 0.148, head, 0.132 - depth, tires, -depth);
  entry(mass, glass, f, jamb, r, depth, head, false, 0);
  band(turn, jamb, 0, 0.008, 0, cornice, -depth);
  band(turn, r, head - 0.065, head, 0, recess, -depth);
  for (let j = 0; j < 3; j++) {
    band(turn + 0.04, r - 0.04, head - 0.077, head - 0.065,
      -j * depth / 3 - 0.012, pale ? lintel : bronze, -(j + 1) * depth / 3 + 0.012);
  }
}

// Read from north to south along the west facade. Each shop has its
// own pattern of masonry returns, plate glass and recessed entrances.
export function displays(site, glass, ring, f, style, head, tone) {
  if (style === 'ribbon' || style === 'brick') {
    return cornerDisplay(site, glass, ring, f, head, tone, style === 'ribbon');
  }
  const { mass, brick, formwork } = site;
  const { length: w, band, point } = f;
  const mid = w / 2, pale = style === 'frame';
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
  }
  pier(w);
  mass.block(lower, { top: head, tone, edges: false });
}

// The former showroom near Olney has an offset entrance. The blue
// hood extends past the stone jamb over part of the wider display.
export function showroomFront(mass, glass, ring, f, head, top, crown) {
  const { length: w, point, rect, band } = f;
  const { wilsonBlue, roofs } = FRONTAGE;
  const centre = w * 0.6, left = centre - 1.28, right = centre + 1.28;
  const depth = 1.34, lip = 0.19;
  const a = point(centre - 1, -depth), b = point(centre + 1, -depth);
  const lower = [ring[0], ring[1], point(0)];
  function display(l, r, panes) {
    const p = point(l, -lip), q = point(r, -lip);
    lower.push(point(l), p, q, point(r));
    const wall = face(mass, p, q), width = r - l;
    lights(glass, wall, 0, width, 0.16, 2.74, panes, tires);
    lights(glass, wall, 0, width, 2.74, head, panes, tires, 2);
    for (let j = 0; j <= panes; j++) {
      const x = width * j / panes;
      wall.band(x - 0.022, x + 0.022, 0.16, head, 0.111, silver, 0.04);
    }
    wall.band(0, width, 2.716, 2.764, 0.105, slate, 0.04);
    wall.band(0, width, 0, 0.16, 0.124, slate);
    wall.band(0, width, 0.16, 0.193, 0.142, silver);
  }
  display(0.38, left - 0.46, 4);
  lower.push(point(left), a, b, point(right));
  display(right + 0.26, w - 0.38, 2);
  lower.push(point(w));
  mass.block(lower, { top: head, tone: lintel, edges: false });
  mass.block(ring, { base: head, top, tone: precast, roof: roofs[1], edges: false, soffit: true });

  for (const [p, q, entry] of [[point(left), a], [a, b, true], [b, point(right)]]) {
    const wall = face(mass, p, q), n = wall.length;
    lights(glass, wall, 0, n, 0.05, 2.43, entry ? 2 : 1, slate);
    lights(glass, wall, 0, n, 2.43, 3.14, 1, slate, 1);
    wall.band(0, n, 2.4, 2.49, 0.11, silver);
    if (entry) doors(wall, n / 2, n / 2 - 0.05, silver, 2.41);
    wall.band(0, n, 0.009, 0.075, 0.15, slate);
  }
  // Splay the joints with the side lights, stopping flush at the apron.
  const cut = (t, i, gap) => {
    const half = 1 + 0.28 * t;
    return point(centre + (i / 2 - 1) * half + gap, depth * (t - 1));
  };
  band(left, right, 0, 0.002, 0, recess, -depth);
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 4; i++) {
      const tile = gap => {
        const back = j / 3 + gap, front = (j + 1) / 3 - gap;
        return [cut(front, i, gap), cut(front, i + 1, -gap),
          cut(back, i + 1, -gap), cut(back, i, gap)];
      };
      mass.loft(tile(0.003), tile(0.009), 0.002, 0.009, (i + j) % 2 ? precast : cornice, { cap: true });
    }
  }

  // The canopy is lined over the entrance. Only the portion
  // cantilevered over the display has exposed ribs underneath.
  const l = left - 2.36, r = right + 0.09;
  band(0, w, head - 0.08, head + 0.12, 0.12, lintel, -lip);
  band(l, r, 3.14, 3.49, 1.42, wilsonBlue, 1.35);
  mass.loft(rect(l, r, 1.42, 0), rect(l, r, 0.15, 0), 3.49, 3.91, wilsonBlue,
    { cap: true, soffit: true });
  for (const x of [l, r - 0.058]) band(x, x + 0.058, 3.14, 3.49, 1.35, wilsonBlue);
  band(l, r, 3.11, 3.15, 1.424, silver, 1.34);
  band(left, right, 3.14, head, 0, lintel, -depth);
  band(left, r - 0.058, 3.14, 3.19, 1.35, lintel);
  band(l, left, 3.13, 3.49, 0.064, silver, 0.018);
  for (let i = 0; i <= 3; i++) {
    const x = l + 0.065 + (left - l - 0.09) * i / 3;
    band(x - 0.024, x + 0.024, 3.13, 3.19, 1.35, slate, 0.064);
  }
  const disk = radius => Array.from({ length: 12 }, (_, i) =>
    point(centre + radius * Math.cos(i * Math.PI / 6), 0.56 - radius * Math.sin(i * Math.PI / 6)));
  mass.block(disk(0.13), { base: 3.122, top: 3.14, tone: slate, edges: false, soffit: true });
  mass.block(disk(0.097), { base: 3.117, top: 3.122, tone: lintel, edges: false, soffit: true });

  // Cream panel joints, low relief along the frieze and stepped coping.
  const pitch = w / 5;
  for (let i = 0; i < 5; i++) {
    band(i * pitch + 0.009, (i + 1) * pitch - 0.009, head + 0.12, crown - 0.23, 0.052, lintel);
  }
  band(0, w, crown - 0.23, crown, 0.078, precast);
  for (let i = 0; i < 30; i++) {
    const x = w * (i + 0.5) / 30;
    const course = half => rect(x - half, x + half, 0.108, 0.077);
    mass.loft(course(0.027), course(w / 60 - 0.005), crown - 0.21, crown - 0.054, lintel, { soffit: true });
  }
  band(0, w, crown - 0.054, crown, 0.128, lintel, 0.075);
  for (let i = 0; i < 3; i++) {
    const a = i * w / 3, b = (i + 1) * w / 3, y = crown + (2 - i) * 0.135;
    if (y > crown) band(a, b, crown, y, 0.067, lintel, -0.33);
    band(a, b, y, y + 0.09, 0.17, cornice, -0.41);
    band(a, b, y + 0.09, y + 0.14, 0.18, lintel, -0.42);
  }
}
