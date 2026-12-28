import { FRONTAGE } from '../materials.js';
import { brickFace, face, lights, sash, windowBay } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { blade, displays, paintedFront } from './GranbyDisplays.js';
import { display } from './GranbyRow.js';
import { edgeFrame } from './Frontage.js';

const { masonry, cornice, lintel, slate, recess, bronze, precast, roofs, windows } = FRONTAGE;

// One mapped outline from Brambleton to Olney. Frontage stations run
// south to north. The high street walls step down to rear service wings.
const lots = [
  // end, floors, eaves, finish, shop bays, depth of street block
  [0.13, 2, 8.85, masonry[2], 4, 0.71],
  [0.21, 1, 5.63, masonry[3], 2, 1],
  [0.34, 3, 12.94, masonry[0], 4, 0.62],
  [0.43, 2, 8.3, masonry[2], 3, 0.75],
  [0.575, 4, 16.83, lintel, 5, 0.8],
  // Individual shop houses between the taller studios and Olney.
  [0.631, 1, 5.17, lintel, 1, 0.49, 'frame'],
  [0.676, 2, 7.14, slate, 3, 0.39, 'tile'],
  [0.726, 1, 6.51, masonry[3], 2, 0.56, 'buff'],
  [0.772, 2, 6.72, masonry[0], 3, 0.43, 'brick'],
  [0.827, 2, 7.14, lintel, 1, 0.51, 'ribbon'],
  [0.89, 1, 5.66, masonry[4], 3, 0.62, 'saw'],
  [1, 2, 9.32, masonry[3], 3, 0.67],
];

// The concrete shop aprons stop at the two brick borders of the
// through walk. Project the mapped bend and the straight curb onto
// the same frontage stations so the joints line up across both strips.
export function artsAprons({ roads, paths, buildings }, { landings }, mass) {
  const { ring } = buildings.find(b => b.id === 407403198);
  const { length, point } = edgeFrame(ring[2], ring[3]);
  const walk = paths.find(p => p.id === 400665832);
  const road = roads.find(r => r.id === 47973198);
  const [x, z] = point(0), [u, v] = point(1);
  function station([a, b]) {
    return [(a - x) * (u - x) + (b - z) * (v - z), (a - x) * (v - z) - (b - z) * (u - x)];
  }
  const line = ([l, a], [r, b]) => s => a + (b - a) * (s - l) / (r - l);
  const [a, bend, b] = walk.pts.slice(2, 5).map(station);
  const north = line(a, bend), south = line(bend, b);
  const street = line(station(road.pts[12]), station(road.pts[11]));
  const inner = s => (s < bend[0] ? north(s) : south(s)) - walk.width / 2;
  for (const [i, lot] of lots.entries()) {
    const end = lot[0], style = lot[6];
    if (!style || style === 'saw') continue;
    const width = (end - lots[i - 1][0]) * length, centre = (1 - end) * length + width / 2;
    for (const outer of [false, true]) {
      const start = s => outer ? inner(s) + walk.width : 0;
      const finish = s => outer ? street(s) - road.width / 2 - 0.53 : inner(s);
      const depth = finish(centre) - start(centre);
      landings.push({ width, length: depth, files: Math.round(width / 1.53), at(t, d) {
        const s = centre - d;
        return point(s, start(s) + (finish(s) - start(s)) * t / depth);
      } });
      if (outer && style === 'buff') {
        accessLid(mass, (x, z) => point(centre + x, start(centre) + (depth - 0.3) / 2 + z));
      }
    }
  }
}

// Centre the iron access lid on a single flag clear of its
// brick headers. The raised ribs stay below the sill height.
export function accessLid(mass, point) {
  const circle = r => Array.from({ length: 32 }, (_, j) => {
    const a = j * Math.PI / 16;
    return point(r * Math.cos(a), -r * Math.sin(a));
  });
  mass.loft(circle(0.403), circle(0.39), 0, 0.005, FRONTAGE.tires, { cap: true });
  mass.loft(circle(0.363), circle(0.35), 0.005, 0.007, slate, { cap: true });
  for (let j = -5; j <= 5; j++) {
    const x = j * 0.055, half = Math.sqrt(0.32 ** 2 - x * x);
    const rail = r => [point(-half, x + r), point(half, x + r),
      point(half, x - r), point(-half, x - r)];
    mass.loft(rail(0.012), rail(0.009), 0.007, 0.009, windows[2], { cap: true });
  }
}

// At the toe of each pier the display glass is set back into the lot.
// Keep the head of the shop at the lot line, closing the soffit above it.
function storefronts({ mass, glass }, f, count, tone, inset) {
  const { band, point, length: w } = f;
  const back = face(mass, point(0, -inset), point(w, -inset));
  const pitch = (w - 0.58) / count;
  for (let j = 0; j <= count; j++) {
    const x = 0.29 + j * pitch;
    band(x - 0.29, x + 0.29, 0, 4.07, 0.09, tone, -inset - 0.19);
    if (j === count) break;
    const door = j === Math.floor(count / 2);
    display(glass, back, x + pitch / 2, pitch - 0.55, door);
    if (door) {
      band(x + 0.08, x + pitch - 0.08, 3.42, 3.67, 1.62, bronze, -inset);
      band(x, x + pitch, 3.67, 3.76, 1.68, cornice, -inset);
    }
  }
  band(0, w, 3.86, 4.07, 0.12, bronze, -inset - 0.18);
}

// The light four-storey building opposite Starke has narrow paired
// sashes. Retain the tall exposed side planes above the low neighbours.
function studios(f, floors, top, bays, pale, glass) {
  const { length: w, band, panel } = f;
  const pitch = (w - 1.2) / bays, step = (top - 5.14) / (floors - 1);
  for (let j = 0; j < bays; j++) {
    const x = 0.6 + (j + 0.5) * pitch;
    for (let k = 0; k < floors - 1; k++) {
      const y = 4.73 + k * step;
      if (pale) {
        // Narrow paired sashes sit between full-height stone jambs.
        for (const dir of [-1, 1]) sash(glass, f, x + dir * 0.78, 1.16, y, y + 2.33, j + k);
        band(x - 1.56, x + 1.56, y - 0.18, y, 0.24, precast);
      } else {
        const width = pitch * 0.74, h = step * 0.72;
        lights(glass, f, x - width / 2, x + width / 2, y, y + h, Math.ceil(width / 1.16), recess, j + k);
        panel(x - width / 2, x + width / 2, y + h * 0.68, y + h * 0.68 + 0.085, slate, 0.1);
        band(x - width / 2 - 0.1, x + width / 2 + 0.1, y - 0.14, y, 0.24, cornice);
        band(x - width / 2 - 0.12, x + width / 2 + 0.12, y + h, y + h + 0.18, 0.17, precast);
      }
    }
    if (j && floors === 3) {
      const u = x - pitch / 2;
      panel(u - 0.45, u + 0.45, 4.15, top - 0.57, recess, 0.054);
      band(u - 0.35, u + 0.35, 4.1, top, 0.42, masonry[0]);
    }
  }
  if (pale) {
    band(0, w, 4.08, 4.36, 0.27, precast);
    for (let j = 0; j <= bays; j++) {
      const x = 0.6 + j * pitch;
      band(x - 0.37, x + 0.37, 4.36, top - 0.64, 0.19, lintel);
      band(x - 0.48, x + 0.48, top - 1.04, top - 0.64, 0.27, precast);
    }
  }
}

// Broad framed display lights either side of a recessed entrance.
// All three planes stay behind the lot line, including the sloping
// glass returns between the display cases and the pair of doors.
function showroom(mass, glass, front, tone, inset, bays) {
  const { point, band, length: w } = front;
  const centre = w / 2, back = -inset, lip = -0.24;
  const opening = bays === 3 ? 1.92 : 1.44;
  for (const side of [-1, 1]) {
    const left = side < 0 ? 0.47 : centre + opening;
    const right = w - (side < 0 ? centre + opening : 0.47);
    const edge = side < 0 ? 0 : w - 0.47;
    band(edge, edge + 0.47, 0, 4.07, 0.03, tone, back - 0.12);
    const shop = face(mass, point(left, lip), point(right, lip));
    const width = shop.length, panes = Math.ceil(width / 1.64);
    shop.band(0, width, 0, 0.51, 0.09, cornice, back - lip);
    shop.band(0, width, 0.51, 4.07, 0, recess, back - lip);
    lights(glass, shop, 0, width, 0.51, 3.14, panes, slate);
    lights(glass, shop, 0, width, 3.14, 3.94, panes, slate, 1);
    const outer = point(centre + side * opening, lip);
    const inner = point(centre + side * 1.04, back);
    const reveal = side < 0 ? face(mass, outer, inner) : face(mass, inner, outer);
    lights(glass, reveal, 0, reveal.length, 0.09, 3.94, 1, slate);
  }
  const door = face(mass, point(centre - 1.04, back), point(centre + 1.04, back));
  lights(glass, door, 0, 2.08, 0.04, 2.81, 2, slate, 2);
  lights(glass, door, 0, 2.08, 2.81, 3.94, 2, slate);
  band(0, w, 3.94, 4.07, 0.04, bronze, back);
}

// Glazed ridge lights on low curbs, with a continuous folded cap.
// Split the sloped glazing at the steel frames along the shop depth.
function monitor(mass, f, x, width, top, depth) {
  const strip = (half, a, b) => f.rect(x - half, x + half, -a, -b);
  const start = 4.4;
  mass.block(strip(width + 0.12, start, depth), { base: top, top: top + 0.34, tone: slate });
  const count = Math.ceil((depth - start) / 2.28);
  for (let i = 0; i < count; i++) {
    const a = start + i * (depth - start) / count;
    const b = start + (i + 1) * (depth - start) / count;
    mass.loft(strip(width, a, b), strip(0.16, a, b), top + 0.34, top + 1.24, windows[3]);
    mass.loft(strip(width + 0.06, a, a + 0.1), strip(0.22, a, a + 0.1), top + 0.34, top + 1.24, slate);
  }
  mass.block(strip(0.23, start, depth), { base: top + 1.24, top: top + 1.36, tone: cornice });
}

// The Brambleton end has a long masonry wall with a stepped
// parapet. Carry the high workshop lights around the Granby corner.
// The Olney windows continue on both levels along the whole return.
function endWall(f, top, olney, tone, setback) {
  const { band, length: w } = f;
  band(setback, w, 0, 0.53, 0.14, cornice);
  const bays = olney ? 5 : 4;
  const pitch = (w - 0.55) / bays;
  for (let j = 0; j < bays; j++) {
    const a = j * pitch, x = a + 0.275 + pitch / 2;
    const pier = j === 0 ? setback : a;
    band(pier, pier + 0.55, 0.53, top, 0.2, tone);
    if (olney) windowBay(f, x, 3.2, 1.19, 2.72, j, 0, 3);
    windowBay(f, x, pitch - 1.48, olney ? 5.17 : 5.82, olney ? 2.49 : 1.57, j, 0, 4);
    if (!olney) band(a + 0.5, a + pitch, 4.86, 5.06, 0.22, cornice);
  }
  band(w - 0.55, w, 0.53, top, 0.2, tone);
  band(0, w, top - 0.28, top, 0.25, lintel);
  if (!olney) {
    band(0, w * 0.59, top, top + 0.74, 0.08, tone, -0.52);
    band(0, w * 0.59, top + 0.74, top + 0.87, 0.23, cornice, -0.58);
  }
}

// Rear studio windows start above the service roof. The penthouses
// are set behind the parapet, clear of the side walls on the taper.
function upperStudios(mass, decks, f, ring, bays, floors, height, top) {
  const { length: w, rect } = f;
  const back = face(mass, ring[0], ring[1]);
  for (let j = 0; j < bays; j++) {
    for (let k = 0; k < floors - 1; k++) {
      windowBay(back, (j + 0.5) * back.length / bays, 2.72, height + 0.64 + k * 3.45, 2.07, j + k, 0, 3);
    }
  }
  const tall = floors === 4;
  const left = w * (tall ? 0.16 : 0.31), right = w * 0.79;
  const front = tall ? -6.8 : -9, rear = tall ? -14 : -17;
  const house = rect(left, right, front, rear), head = top + (tall ? 2.81 : 2.12);
  mass.block(house, { base: top, top: head, tone: tall ? precast : slate });
  const cap = rect(left - 0.34, right + 0.34, front + 0.34, rear - 0.34);
  mass.block(cap, { base: head, top: head + 0.23, tone: cornice, soffit: true });
  roofSheets(decks, cap, head + 0.25, 0);
  house.forEach((p, i) => {
    const wall = face(mass, p, house[(i + 1) % 4]);
    const n = Math.ceil(wall.length / 3.2);
    for (let j = 0; j < n; j++) {
      const l = wall.length * j / n + 0.17, r = wall.length * (j + 1) / n - 0.17;
      wall.panel(l, r, top + 0.53, head - 0.28, recess, 0.04);
      for (let y = top + 0.66; y < head - 0.36; y += 0.27) wall.panel(l, r, y, y + 0.08, slate, 0.08);
    }
  });
}

// The last workshop retains its splayed glass returns under the monitor.
function workshop(mass, brick, glass, ring, f, tone, bays, head, pier) {
  const { length: w, point, band } = f;
  const entry = w / 2, depth = 1.24;
  const a = entry - 0.98, b = entry + 0.98;
  const l = Math.max(pier, a - 0.46), r = Math.min(w - pier, b + 0.46);
  const recessed = (x, d) => point(x, -d);
  const leftJamb = recessed(a, depth), rightJamb = recessed(b, depth);
  // Pull the display cases back between masonry piers, turning the
  // glass into each lobby. A continuous soffit closes the splayed head.
  const lower = [ring[0], ring[1], point(0), point(pier), recessed(pier, 0.23)];
  if (l > pier) lower.push(recessed(l, 0.23));
  lower.push(leftJamb, rightJamb);
  if (r < w - pier) lower.push(recessed(r, 0.23));
  lower.push(recessed(w - pier, 0.23), point(w - pier), point(w));
  mass.block(lower, { top: head, tone: recess, edges: false });
  const door = face(mass, leftJamb, rightJamb);
  lights(glass, door, 0, door.length, 0.04, 2.53, 2, bronze);
  lights(glass, door, 0, door.length, 2.53, head, 1, slate);
  door.band(0, door.length, 0, 0.19, 0.11, bronze);
  door.band(0, door.length, 2.47, 2.61, 0.13, bronze);
  for (const x of [0.08, door.length / 2, door.length - 0.08]) {
    door.band(x - 0.06, x + 0.06, 0.19, 2.47, 0.12, bronze);
  }
  for (const [x, y] of [[0, pier], [w - pier, w]]) {
    brickFace(brick, point(x), point(y), head, tone, 0, { scale: 0.9 });
    band(x, y, 0, 0.24, 0.04, slate);
  }
  const shop = (p, q, turn) => {
    const wall = face(mass, p, q), width = wall.length;
    const count = turn ? 1 : Math.ceil(width / 1.65);
    const sill = 0.42;
    lights(glass, wall, 0, width, sill, 2.82, count, bronze, bays);
    lights(glass, wall, 0, width, 2.82, head, count, slate, 1);
    wall.band(0, width, 0, sill - 0.07, 0.07, slate);
    wall.band(0, width, sill - 0.07, sill, 0.12, cornice);
    wall.band(0, width, 2.76, 2.87, 0.13, bronze);
  };
  if (l > pier) shop(recessed(pier, 0.23), recessed(l, 0.23));
  shop(recessed(l, 0.23), leftJamb, true);
  shop(rightJamb, recessed(r, 0.23), true);
  if (r < w - pier) shop(recessed(r, 0.23), recessed(w - pier, 0.23));

}

// The short storefronts north of Starke have independent street roofs
// over lower workrooms. Keep all six door recesses inside the mapped row.
function shopHouse(site, glass, decks, ring, f, style, top, tone, bays) {
  const { mass, brick, formwork } = site;
  const { length: w, point, band } = f;
  const stone = style === 'ribbon' || style === 'frame';
  const skin = stone ? formwork : brick;
  const pier = style === 'brick' ? 0.94 : stone ? 0.52 : 0.36;
  const head = 3.52, recessed = (x, d) => point(x, -d);
  if (style === 'saw') workshop(mass, brick, glass, ring, f, tone, bays, head, pier);
  else displays(site, glass, ring, f, style, head, tone);

  const crown = top + (style === 'brick' ? 0.84 : 0.37);
  band(0, w, top, crown, 0, tone, -0.33);
  if (style === 'frame') {
    mass.block(ring, { base: head, top, tone, roof: roofs[1], soffit: true, edges: false });
    brickFace(formwork, point(0), point(w), crown, tone, head);
    band(0, w, crown - 0.07, crown, 0.09, slate);
  } else if (style === 'buff') {
    // Blind parapet with a soldier lintel and raised brick end piers.
    mass.block(ring, { base: head, top, tone, roof: roofs[1], soffit: true, edges: false });
    brickFace(brick, point(0), point(w), crown, tone, head, { scale: 0.9 });
    for (const x of [0, w - 0.44]) {
      band(x, x + 0.44, head, crown + 0.32, 0.18, tone, -0.44);
      brickFace(brick, point(x, 0.18), point(x + 0.44, 0.18), crown + 0.32, tone, head, { scale: 0.9 });
      band(x - 0.03, x + 0.47, crown + 0.32, crown + 0.42, 0.23, cornice, -0.47);
    }
    // Pick out scattered fired headers on the same courses as the
    // running bond. Turn the bottom course upright over the displays.
    for (let row = 5; row < 46; row++) {
      const y = head + row * 0.066;
      for (let col = 4; col < 39; col++) {
        const variation = Math.sin(row * 11.3 + col * 8.7 + row * col * 0.37);
        if (variation < 0.984) continue;
        const x = w - (col + (row % 2) / 2) * 0.198;
        f.panel(x, x + 0.187, y + 0.004, y + 0.063, variation > 0.998 ? masonry[2] : masonry[1], 0.027);
      }
    }
    const step = (w - 0.88) / 79;
    for (let j = 0; j < 79; j++) {
      const x = 0.44 + j * step;
      f.panel(x, x + step - 0.008, head, head + 0.24, j % 5 ? tone : FRONTAGE.stone, 0.038);
    }
    blade(mass, f);
  } else {
    // Set the clerestory back behind the parapet. Carry brick or cast
    // panels right around the jambs so the oblique approach has depth.
    const sill = style === 'tile' ? 3.76 : style === 'brick' ? 4.83 : 4.18;
    const lintelY = Math.min(sill + 1.82, top - 0.38);
    const pitch = (w - pier * 2) / bays;
    const gap = style === 'brick' ? 0.32 : 0.09;
    const upper = [ring[0], ring[1], point(0)];
    for (let j = 0; j < bays; j++) {
      const x = pier + j * pitch, left = x + gap, right = x + pitch - gap;
      upper.push(point(left), recessed(left, 0.29), recessed(right, 0.29), point(right));
      const reveal = face(mass, recessed(left, 0.29), recessed(right, 0.29));
      const trim = style === 'tile' ? lintel : bronze;
      const panes = style === 'ribbon' ? 6 : style === 'saw' ? 3 : 1;
      lights(glass, reveal, 0, reveal.length, sill, lintelY, panes, trim, j);
      for (const [a, b] of [[point(left), recessed(left, 0.29)], [recessed(right, 0.29), point(right)]]) {
        brickFace(skin, a, b, lintelY, tone, sill, { scale: 0.9, rise: sill });
      }
      band(left - 0.05, right + 0.05, sill - 0.1, sill, 0.11, stone ? slate : precast, -0.29);
      const start = j ? x - gap : 0;
      brickFace(skin, point(start), point(left), lintelY, tone, sill, { scale: 0.9, rise: sill });
    }
    brickFace(skin, point(w - pier - gap), point(w), lintelY, tone, sill, { scale: 0.9, rise: sill });
    upper.push(point(w));
    mass.block(ring, { base: head, top: sill, tone, soffit: true, edges: false });
    mass.block(upper, { base: sill, top: lintelY, tone, edges: false });
    mass.block(ring, { base: lintelY, top, tone, roof: roofs[1], soffit: true, edges: false });
    for (const [low, high] of [[head, sill], [lintelY, crown]]) {
      brickFace(skin, point(0), point(w), high, tone, low, { scale: 0.9, rise: low });
    }
  }
  band(0, w, crown, crown + 0.15, 0.14, stone ? lintel : cornice, -0.42);
  for (const side of [1, 3]) {
    const end = (side + 1) % 4;
    brickFace(brick, ring[side], ring[end], top, tone, 4.45);
    const wall = face(mass, ring[side], ring[end]);
    wall.band(0, wall.length, top, top + 0.19, 0, tone, -0.28);
    wall.band(0, wall.length, top + 0.19, top + 0.28, 0.04, cornice, -0.32);
  }
  roofSheets(decks, ring, top + 0.022, 2);
  if (style === 'tile') {
    paintedFront(mass, f, 5.58, crown);
  } else if (style === 'brick') {
    for (const x of [0, w - 0.45]) {
      band(x, x + 0.45, 0, crown + 0.21, 0.13, tone, -0.38);
      brickFace(brick, point(x, 0.13), point(x + 0.45, 0.13), crown + 0.21, tone, 0, { scale: 0.9 });
    }
    // Flecks of pale glazed brick in the spandrels above and below the three windows.
    for (const y of [4.15, 4.55, 6.61, 6.93]) {
      for (let i = 0; i < 9; i++) {
        const x = 0.91 + 0.71 * i + 0.18 * Math.sin(i * 7 + y);
        f.panel(x, x + 0.18, y, y + 0.087, i % 3 ? precast : lintel, 0.039);
      }
    }
    band(0.45, w - 0.45, 7.16, crown, 0.07, lintel);
    band(0, w, 3.53, 3.81, 0.46, precast, -0.12);
  } else if (style === 'saw') {
    monitor(mass, f, w / 2, 2.2, top, 13.2);
    band(0, w, 3.52, 3.77, 0.95, slate, -0.21);
  }
}

export function artsBlock(granby, [sw, nw, ne, se], glass, decks) {
  const { mass, brick, formwork } = granby;
  const mix = (a, b, t) => a.map((v, i) => v + t * (b[i] - v));
  const section = (t, depth) => mix(mix(se, ne, t), mix(sw, nw, t), depth);
  lots.forEach(([end, floors, top, tone, bays, depth, style], i) => {
    const start = i ? lots[i - 1][0] : 0;
    const plan = (front, back) => [section(start, back), section(end, back), section(end, front), section(start, front)];
    const ring = plan(0, depth);
    const f = face(mass, ring[2], ring[3]);
    const { length: w, band } = f;
    const height = style ? 4.59 + 0.22 * (i % 3) : floors === 1 ? top : (i % 2 ? 5.25 : 6.48);
    const rear = face(mass, section(start, 1), section(end, 1));
    brickFace(brick, section(start, 1), section(end, 1), height, tone);
    rear.band(0, rear.length, height - 0.24, height, 0.18, cornice);
    for (let j = 0; j < bays; j++) {
      const x = (j + 0.5) * rear.length / bays;
      if (j) windowBay(rear, x, 2.35, 1.77, 1.87, i + j, 0, 3);
      else rear.band(x - 1.68, x + 1.68, 0, 3.93, 0.09, slate);
    }
    if (style) {
      shopHouse(granby, glass, decks, ring, f, style, top, tone, bays);
      const wing = plan(depth, 1);
      mass.block(wing, { top: height, tone, roof: roofs[1] });
      roofSheets(decks, wing, height + 0.023, 0, 0.92);
      brickFace(brick, ring[0], ring[1], top, tone, height);
      return;
    }
    const pale = floors === 4, gallery = floors === 1;
    // The sidewalk cuts inside the lot line near Brambleton. Pull the
    // piers back with the glazing, leaving the upper storeys in place.
    const setback = i < 2 ? 0.7 : 0;
    const front = face(mass, f.point(0, -setback), f.point(w, -setback));
    const inset = pale ? 1.08 : gallery ? 1.23 : 0.69;
    const lower = ring.slice();
    lower[2] = front.point(0, -inset);
    lower[3] = front.point(w, -inset);
    mass.block(lower, { top: 4.07, tone: recess, edges: false });
    mass.block(ring, { base: 4.07, top, tone, roof: roofs[i % roofs.length], soffit: true });
    roofSheets(decks, ring, top + 0.023, 2, 0.89 + 0.07 * (i % 4));
    if (gallery) showroom(mass, glass, front, tone, inset, bays);
    else storefronts(granby, front, bays, tone, inset);
    if (setback) band(0, w, 3.86, 4.07, 0.12, bronze, -setback);

    // Use the depth-biased running bond behind glazing. On the blind
    // party walls the pale, vertically formed finish is uninterrupted.
    brickFace(pale || gallery ? formwork : brick, ring[2], ring[3], top, tone, 4.07);
    if (!gallery) studios(f, floors, top, bays, pale, glass);
    const parapet = pale ? 1.09 : gallery ? 0.32 : 0.58;
    // Return the taller street parapet down each exposed party wall,
    // stepping to a low coping along the service roofs.
    const trim = pale ? slate : cornice;
    for (const side of [1, 3]) {
      const next = (side + 1) % 4;
      const neighbor = lots[i + (side === 1 ? 1 : -1)];
      if (!neighbor && setback) {
        const g = face(mass, ring[side], ring[next]);
        brickFace(brick, g.point(setback), ring[next], 4.07, tone);
        brickFace(brick, ring[side], ring[next], top, tone, 4.07);
      } else if (neighbor && pale) {
        brickFace(formwork, ring[side], ring[next], top, tone, 5.25, { scale: 0.43 });
      } else {
        brickFace(brick, ring[side], ring[next], top, tone, neighbor ? 5.25 : 0);
      }
      const wall = face(mass, ring[side], ring[next]);
      if (!neighbor) endWall(wall, top, side === 1, tone, setback);
      else if (top + parapet > neighbor[2] + 0.32) {
        const length = wall.length;
        const coping = (a, b, h) => {
          const [l, r] = side === 1 ? [length - b, length - a] : [a, b];
          wall.band(l, r, top, top + h, 0, tone, -0.34);
          wall.band(l, r, top + h, top + h + 0.16, 0.08, trim, -0.42);
        };
        coping(0.53, 4.1, parapet);
        coping(4.1, length, 0.22);
      }
    }
    band(0, w, top - 0.38, top + parapet, 0.14, tone, -0.42);
    const corner = i === 0 || i === lots.length - 1;
    const step = gallery ? 0.09 : corner ? 0.19 : 0;
    const cap = (a, b, h) => band(a, b, h, h + 0.16, 0.23, trim, -0.52);
    if (step) {
      const l = step * w, r = w - l;
      const high = top + (corner ? 1.34 : 0.61);
      cap(0, l, top + parapet);
      cap(r, w, top + parapet);
      band(l, r, top + parapet, high, 0.18, tone, -0.52);
      cap(l, r, high);
    } else cap(0, w, top + parapet);
    if (gallery) {
      band(0, w, 4.07, 4.31, 0.28, slate);
    } else {
      band(0, w, top - 0.64, top - 0.38, 0.49, pale ? precast : lintel);
      band(0, w, top - 0.77, top - 0.64, 0.26, bronze);
    }
    if (gallery) {
      const n = w > 18 ? 2 : 1;
      for (let j = 0; j < n; j++) monitor(mass, f, w * (j + 0.5) / n, 1.77, top, 26);
    } else {
      const wing = plan(depth, 1);
      roofSheets(decks, wing, height + 0.023, 0, 0.92);
      mass.block(wing, { top: height, tone, roof: roofs[(i + 1) % roofs.length] });
      brickFace(brick, ring[0], ring[1], top, tone, height);
      if (corner) {
        const a = i === 0 ? wing[3] : wing[1], b = i === 0 ? wing[0] : wing[2];
        brickFace(brick, a, b, height, tone);
        const end = face(mass, a, b);
        end.band(0, end.length, height - 0.32, height, 0.18, lintel);
        for (const t of [0.25, 0.75]) windowBay(end, end.length * t, 3, 2.42, 1.92, i, 0, 3);
      }
      if (floors >= 3) upperStudios(mass, decks, f, ring, bays, floors, height, top);
    }
  });
}
