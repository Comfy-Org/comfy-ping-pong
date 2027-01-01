import * as THREE from 'three';
import { FRONTAGE } from '../materials.js';
import { brickFace, face, lights, windowBay } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { blade, displayJamb, displays, paintedFront, showroomFront } from './GranbyDisplays.js';
import { doors } from './NorthTrim.js';
import { edgeFrame } from './Frontage.js';

const { masonry, cornice, lintel, silver, slate, recess, bronze, precast, roofs, windows } = FRONTAGE;

// One mapped outline from Brambleton to Olney. Frontage stations run
// south to north. The high street walls step down to rear service wings.
const lots = [
  // end, floors, eaves, finish, shop bays, depth of street block, rear eaves, shop type
  [0.13, 2, 8.16, FRONTAGE.wainwrightBrick, 4, 0.71, 7.42],
  [0.21, 2, 7.08, lintel, 2, 0.48, 5.63],
  [0.34, 2, 9.18, masonry[0], 3, 0.54, 5.96],
  [0.5, 2, 8.3, masonry[3], 3, 0.54, 5.25, 'arches'],
  [0.575, 1, 5.34, lintel, 2, 1, 5.34],
  // Individual shop houses between Starke and Olney.
  [0.631, 1, 5.17, lintel, 1, 0.49, 5.03, 'frame'],
  [0.676, 2, 7.14, slate, 3, 0.39, 4.59, 'tile'],
  [0.726, 1, 6.51, masonry[3], 2, 0.56, 4.81, 'buff'],
  [0.772, 2, 6.72, masonry[0], 3, 0.43, 5.03, 'brick'],
  [0.827, 2, 7.14, lintel, 1, 0.51, 4.59, 'ribbon'],
  [0.89, 1, 5.66, lintel, 3, 0.62, 4.81, 'showroom'],
  [1, 3, 12.21, masonry[2], 3, 0.33, 5.13],
];

// The two outer arches have splayed entrances. The middle bay
// has an uninterrupted display and the same upper window line.
function starkeBays(width) {
  const pitch = (width - 1.6) / 3;
  return [0, 1, 2].map(i => ({
    x: 0.8 + (i + 0.5) * pitch, radius: pitch / 2 - 0.7,
    start: i === 0 ? 0 : 0.8 + i * pitch, end: i === 2 ? width : 0.8 + (i + 1) * pitch,
    mouth: i === 1 ? 0 : 1.58, door: 1.04, depth: 1.48,
  }));
}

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
  const [a, bend, b, c] = walk.pts.slice(2, 6).map(station);
  const north = line(a, bend), middle = line(bend, b), south = line(b, c);
  const street = line(station(road.pts[12]), station(road.pts[11]));
  const inner = s => (s < bend[0] ? north(s) : s < b[0] ? middle(s) : south(s)) - walk.width / 2;
  for (const [i, lot] of lots.entries()) {
    const [end, , , , bays, , , style] = lot;
    const width = (end - (lots[i - 1]?.[0] ?? 0)) * length;
    const centre = (1 - end) * length + width / 2;
    if (i < 3) {
      // The walk cuts across the corner lot. Start the fan at its
      // actual inner border and finish on the recessed door line.
      for (const bay of gatewayBays(i, width, bays)) {
        if (!bay.entry) continue;
        const axis = centre - width / 2 + bay.x;
        const lip = bay.lip + 0.24;
        const depth = bay.back - lip;
        landings.push({ width: 2 * bay.door, length: depth, files: 2, at(t, d) {
          return point(axis - d * (1 + (bay.mouth / bay.door - 1) * t / depth), t - bay.back);
        } });
        const run = inner(axis) + lip;
        landings.push({ width: 2 * bay.mouth, length: run, files: 2, at(t, d) {
          return point(axis - d, (inner(axis - d) + lip) * t / run - lip);
        } });
      }
      continue;
    }
    if (style === 'arches') {
      for (const { x, mouth, door, depth } of starkeBays(width)) {
        if (!mouth) continue;
        const axis = centre - width / 2 + x;
        // Fan the first course between the jambs. The second course
        // ends at the inside brick header of the continuous walk.
        landings.push({ width: 2 * door, length: depth, files: 2, at(t, d) {
          return point(axis - d * (1 + (mouth / door - 1) * t / depth), t - depth);
        } });
        const run = inner(axis);
        landings.push({ width: 2 * mouth, length: run, files: 2, at(t, d) {
          return point(axis - d, inner(axis - d) * t / run);
        } });
      }
      continue;
    }
    const showroom = style === 'showroom';
    function apron(outer, from, to) {
      const mid = centre + (from + to) / 2, width = to - from;
      const start = s => outer ? inner(s) + walk.width : showroom ? -0.19 : 0;
      const finish = s => outer ? street(s) - road.width / 2 - 0.53 : inner(s);
      const depth = finish(mid) - start(mid);
      landings.push({ width, length: depth, files: Math.round(width / 1.53), at(t, d) {
        const s = mid - d;
        return point(s, start(s) + (finish(s) - start(s)) * t / depth);
      } });
      if (outer && style === 'buff') {
        accessLid(mass, (x, z) => point(centre + x, start(centre) + (depth - 0.3) / 2 + z));
      }
    }
    const span = width / 2;
    if (style === 'brick' || style === 'ribbon') {
      // The scored flags turn at the glazed corner. Keep the brick
      // borders on the through walk and the curb in their original runs.
      const cut = displayJamb(width, style === 'ribbon').corner - span;
      apron(false, -span, cut);
      apron(false, cut, span);
    } else apron(false, -span, span);
    // Leave the brick verge at the parking bays. The south end
    // of the Olney pull-in returns just before the showroom tree.
    if (!style) continue;
    if (showroom) {
      apron(true, 3.2, span);
    } else apron(true, -span, span);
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

// At the south entrance to the arts district the sidewalk is skew to
// the property line. Recess the entire lower tier under the corner
// building, then let the next two fronts come forward in steps.
function gatewayBays(lot, width, count) {
  const pier = [0.64, 0.49, 0.83][lot], pitch = (width - pier) / count;
  const lip = [0.78, 0.52, 0.19][lot];
  return Array.from({ length: count }, (_, j) => ({
    x: pier / 2 + (j + 0.5) * pitch, half: (pitch - pier) / 2,
    entry: lot === 0 ? j === 2 : lot === 1 || j === 1,
    lip, back: lip + (lot === 1 ? 1.36 : 1.68), mouth: lot === 0 ? 1.52 : 1.7, door: 1.03,
  }));
}

// Continuous brick courses under an original painted wave pattern.
// Carry the same colour boundaries over the break in roof height.
// The public end wall is blind all the way back to the service lane.
function paintedEnd({ mass, brick }, start, end, lip, step, high, low) {
  const { length, point, band } = face(mass, start, end);
  const turn = Math.atan2(end[1] - start[1], start[0] - end[0]);
  const [blue, green, gold, red, orange, violet] = FRONTAGE.studioPaint;
  const colours = [slate, blue, FRONTAGE.neonHouse, lintel, green, slate, gold, orange, red, violet, blue];
  const heights = x => {
    const a = Math.sin(x * 0.54), b = Math.sin(x * 0.33 + 1.8);
    const swell = 3.8 + 1.23 * a + 0.56 * b;
    return [0.12, 0.44, 1.24 + 0.56 * b, 1.62 + 0.53 * b,
      swell - 0.3, swell, swell + 0.15, swell + 0.84 - 0.33 * b,
      5.76 + 1.19 * a, 6.42 + 0.69 * a, 7.3 + 0.14 * b];
  };
  for (const [from, to, cap] of [[lip, step, high], [step, length, low]]) {
    // The painted field stops at the pier. Close the parapet all
    // the way to the front cornice and down below both roof decks.
    const edge = from === lip ? 0 : from;
    band(edge, to, cap - 1.04, cap, -0.015, slate, -0.38);
    band(edge, to, cap, cap + 0.11, 0.055, slate, -0.41);
    const n = Math.ceil((to - from) / 0.42), pitch = (to - from) / n;
    const cuts = Array.from({ length: n + 1 }, (_, i) => [...heights(from + i * pitch), cap]);
    const [x, z] = point((from + to) / 2, 0.024);
    for (const [k, tone] of colours.entries()) {
      const g = new THREE.PlaneGeometry(to - from, 1, n);
      const { position, uv } = g.attributes;
      const colour = new THREE.Color(tone), tint = [];
      for (let v = 0; v < position.count; v++) {
        const col = n - v % (n + 1);
        const y = cuts[col][v <= n ? k + 1 : k];
        position.setY(v, y);
        uv.setXY(v, (from + pitch * col) / 1.76, y / 0.88);
        tint.push(colour.r, colour.g, colour.b);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
      brick.add(g, x, 0, z, turn);
    }
  }
}

// A deep, glazed vestibule turns the plate glass into each pair of
// doors. The shop floor and its headers stop at the same splayed cut.
function gatewayShops({ mass, brick, glass: displays }, glass, f, bays, tone) {
  const { band, point, length } = f;
  const { lip, back } = bays[0];
  const pier = (l, r) => {
    band(l, r, 0, 4.07, -lip, tone, -back);
    brickFace(brick, point(l, -lip), point(r, -lip), 4.07, tone, 0, { offset: l });
    band(l, r, 0, 0.38, 0.045 - lip, slate, -back);
  };
  for (const [j, { x, half, entry, door, mouth }] of bays.entries()) {
    const l = x - half, r = x + half;
    pier(j ? bays[j - 1].x + half : 0, l);
    const display = (a, b, panes, offset) => {
      const wall = face(mass, a, b), w = wall.length;
      // Angled returns reflect the street independently of the front.
      if (offset === undefined) lights(glass, wall, 0, w, 0.39, 2.85, panes, slate, j);
      else {
        // Read one reflection across the entire storefront, including
        // the two narrow cases either side of the entrance.
        wall.panel(0, w, 0.39, 2.85, slate, 0.049);
        const pitch = w / panes, turn = Math.atan2(b[1] - a[1], a[0] - b[0]);
        for (let i = 0; i < panes; i++) {
          const pane = new THREE.PlaneGeometry(pitch - 0.076, 2.36);
          const { uv } = pane.attributes;
          for (let v = 0; v < uv.count; v++) {
            uv.setX(v, 1 - (offset + (i + 1 - uv.getX(v)) * pitch) / (2 * half));
          }
          const [px, pz] = wall.point((i + 0.5) * pitch, 0.068);
          displays.add(pane, px, 1.62, pz, turn);
        }
      }
      lights(glass, wall, 0, w, 2.85, 3.75, panes, slate, j + 1);
      wall.band(0, w, 0, 0.39, 0.09, slate, -0.18);
      wall.band(0, w, 2.8, 2.9, 0.13, bronze, -0.09);
    };
    const front = t => point(t, -lip - 0.24);
    if (entry) {
      const a = point(x - door, -back), b = point(x + door, -back);
      display(front(l), front(x - mouth), 1, 0);
      display(front(x - mouth), a, 1);
      display(b, front(x + mouth), 1);
      display(front(x + mouth), front(r), 1, half + mouth);
      const inset = face(mass, a, b);
      lights(glass, inset, 0, 2 * door, 0.02, 2.85, 2, bronze, j);
      lights(glass, inset, 0, 2 * door, 2.85, 3.75, 2, bronze);
      doors(inset, door, door, bronze, 2.75);
    } else display(front(l), front(r), Math.ceil(half / 0.87), 0);
  }
  pier(bays.at(-1).x + bays.at(-1).half, length);
  band(0, length, 3.75, 4.07, -lip + 0.12, slate, -back);
}

// Cut the actual storey outline back at each opening. The wrap at Olney
// needs the reveals on both streets in the same slab, including its soffit.
function recessedFloor({ mass, brick }, ring, base, top, tone, openings) {
  const plan = [];
  ring.forEach((a, side) => {
    const b = ring[(side + 1) % ring.length];
    const f = face(mass, a, b);
    plan.push(a);
    let start = 0;
    const bond = (l, r) => brickFace(brick, f.point(l), f.point(r), top, tone, base,
      { offset: l, rise: base });
    function recess(l, r, depth) {
      bond(start, l);
      const left = f.point(l, -depth), right = f.point(r, -depth);
      plan.push(f.point(l), left, right, f.point(r));
      start = r;
      return face(mass, left, right);
    }
    openings(f, side, recess);
    if (start) bond(start, f.length);
  });
  mass.block(plan, { base, top, tone, edges: false });
}

// The pale corner has a long band of metal windows. Next door a
// lower ribbon sits above two independent entries. The exposed brick
// shop has three groups of paired sashes and a raised middle parapet.
function gatewayFront(site, glass, decks, ring, f, lot, count, top, tone, wing, height) {
  const { mass, brick, formwork } = site;
  const { point, band, length: w, rect } = f;
  const bays = gatewayBays(lot, w, count);
  const { lip, back } = bays[0];
  const corner = lot === 0, ribbon = lot === 1;
  const finish = corner || ribbon ? formwork : brick;
  const sill = ribbon ? 4.42 : 4.94, head = top - (ribbon ? 0.71 : 0.93);
  const crown = top + [0.97, 0.32, 0.48][lot];
  const lower = [ring[0], ring[1], point(0, -back), point(w, -back)];
  mass.block(lower, { top: 4.07, tone: recess, edges: false });
  gatewayShops(site, glass, f, bays, tone);
  const skin = (l, r, low, high) => brickFace(finish, point(l), point(r), high, tone, low,
    { offset: l, rise: low, scale: ribbon ? 1.6 : 1 });
  for (const [base, y] of [[4.07, sill], [head, top]]) {
    mass.block(ring, { base, top: y, tone, roof: roofs[1], soffit: true, edges: false });
    skin(0, w, base, y);
  }
  // Cut the upper plan back to each window, including the masonry
  // between paired lights. Carry the same bond over the narrow webs.
  const outline = [ring[0], ring[1], ring[2]];
  let last = 0;
  const opening = (l, r, panes, seed) => {
    const depth = ribbon ? 0.59 : 0.42;
    const a = point(l, -depth), b = point(r, -depth);
    skin(last, l, sill, head);
    outline.push(point(l), a, b, point(r));
    const inset = face(mass, a, b);
    const frame = corner ? silver : slate, transom = head - (corner ? 0.54 : 0.72);
    lights(glass, inset, 0, r - l, sill, transom, panes, frame, seed);
    lights(glass, inset, 0, r - l, transom, head, panes, frame, seed + 1);
    inset.band(0, r - l, transom - 0.042, transom + 0.042, 0.14, frame);
    last = r;
  };
  if (ribbon) {
    opening(0.62, w - 0.62, 10, 1);
    for (const { x } of bays) band(x - 0.09, x + 0.09, sill, head, -0.19, silver, -0.59);
    band(0, w, sill - 0.18, sill, 0.22, slate, -0.59);
    band(0, w, head, head + 0.14, 0.33, lintel, -0.59);
  } else {
    for (const [j, { x, half }] of bays.entries()) {
      const l = x - half, r = x + half;
      if (corner) opening(l, r, 4, j);
      else {
        opening(l, x - 0.24, 3, j);
        opening(x + 0.24, r, 3, j + 1);
      }
      band(l - 0.1, r + 0.1, sill - 0.17, sill, 0.17, precast, -0.44);
      band(l - 0.14, r + 0.14, head, head + 0.23, 0.15, corner ? lintel : masonry[2], -0.44);
    }
  }
  skin(last, w, sill, head);
  outline.push(ring[3]);
  mass.block(outline, { base: sill, top: head, tone, edges: false });
  const reach = corner ? 0.82 : ribbon ? 0.42 : 0.26;
  mass.loft(rect(0, w, reach, -lip), rect(0, w, 0.09, -lip),
    4.07, 4.33, corner ? lintel : cornice, { soffit: true });
  band(0, w, 3.94, 4.07, reach, corner ? silver : bronze, -lip);
  const cap = (a, b, y) => {
    band(a, b, top, y, 0, tone, -0.4);
    skin(a, b, top, y);
    band(a, b, y, y + 0.11, 0.12, slate, -0.46);
  };
  if (lot === 2) {
    const end = bays[1].half;
    cap(0, w / 2 - end, crown);
    cap(w / 2 - end, w / 2 + end, crown + 0.54);
    cap(w / 2 + end, w, crown);
    band(0, w, top - 0.38, top - 0.17, 0.34, precast);
  } else cap(0, w, crown);
  roofSheets(decks, ring, top + 0.023, 2);
  // Close the parapets above the membrane. Step down behind the
  // street cornice so the long party walls have a lower coping.
  for (const side of corner ? [1] : [1, 3]) {
    const wall = face(mass, ring[side], ring[(side + 1) % 4]);
    const length = wall.length;
    for (const [a, b, cap] of [[0, 3.8, crown], [3.8, length, top + 0.22]]) {
      const [l, r] = side === 1 ? [length - b, length - a] : [a, b];
      wall.band(l, r, top, cap, 0, tone, -0.32);
      brickFace(brick, wall.point(l), wall.point(r), cap, tone, 5.3, { offset: l, rise: 5.3 });
      wall.band(l, r, cap, cap + 0.11, 0.06, slate, -0.38);
    }
  }
  if (corner) {
    // One uninterrupted painted wall across both roof levels. Step
    // the parapet well before the join with the lower service wing.
    const wall = face(mass, ring[3], wing[0]);
    paintedEnd(site, ring[3], wing[0], lip, 0.34 * wall.length, crown, top + 0.12);
    wall.band(lip, wall.length, 0, 0.12, 0.04, slate, -0.28);
    brickFace(brick, ring[3], wall.point(lip), crown, tone, 4.07);
    band(0, w, top - 0.34, top - 0.22, 0.21, lintel);
    band(0, w, top - 0.14, top, 0.29, silver);
  }
  if (ribbon) monitor(mass, f, w / 2, 1.55, top, 13.4);
  else {
    const rear = face(mass, ring[0], ring[1]);
    for (let j = 0; j < count; j++) {
      windowBay(rear, rear.length * (j + 0.5) / count, 2.86, height + 0.12, top - height - 0.29, j, 0, 4);
    }
  }
}

// The Auto Row survey shows a three-storey brick corner, five bays
// on Granby and two on Olney. Pale courses turn the corner between
// the shop windows, grouped upper sashes and overhanging cornice.
function olneyCorner(site, glass, decks, ring, top, tone) {
  const { mass, brick } = site;
  const bays = (f, side, draw) => {
    const count = side === 1 ? 2 : 5;
    const pitch = (f.length - 0.54) / count;
    for (let j = 0; j < count; j++) {
      const x = 0.27 + (j + 0.5) * pitch;
      draw(x, pitch - (side === 1 ? 1.32 : 0.84), j);
    }
  };
  recessedFloor(site, ring, 0, 4.16, tone, (f, side, reveal) => {
    if (side !== 1 && side !== 2) return;
    bays(f, side, (x, width, j) => {
      const entry = side === 2 && j === 2;
      const shop = reveal(x - width / 2, x + width / 2, entry ? 1.28 : 0.43);
      const sill = entry ? 0.04 : 0.62;
      if (!entry) {
        shop.band(0, width, 0, sill, 0.43, tone);
        shop.band(0, width, sill - 0.12, sill, 0.52, precast);
      }
      lights(glass, shop, 0, width, sill, 3.13, entry ? 2 : 3, bronze, j);
      lights(glass, shop, 0, width, 3.13, 4.16, 3, bronze, j + 1);
    });
  });
  for (const sill of [5.32, 8.94]) {
    const head = sill + 2.22;
    recessedFloor(site, ring, sill, head, tone, (f, side, reveal) => {
      if (side === 3) {
        brickFace(brick, f.point(0), f.point(f.length), head, tone, sill, { rise: sill });
        return;
      }
      bays(f, side, (x, width, j) => {
        const l = x - width / 2, r = x + width / 2;
        const inset = reveal(l, r, 0.26);
        const rail = sill + 1.26;
        lights(glass, inset, 0, width, sill, rail, 3, lintel, j);
        lights(glass, inset, 0, width, rail, head, 3, lintel, j + 1);
        f.band(l - 0.08, r + 0.08, sill - 0.13, sill, 0.16, lintel, -0.28);
        if (sill < 6 && side !== 0) {
          for (const y of [head + 0.21, head + 1]) f.panel(l, r, y, y + 0.08, precast, 0.055);
          for (const a of [l, r - 0.08]) f.panel(a, a + 0.08, head + 0.21, head + 1, precast, 0.055);
        }
      });
    });
  }
  for (const [base, y] of [[4.16, 5.32], [7.54, 8.94], [11.16, top]]) {
    mass.block(ring, { base, top: y, tone, roof: roofs[1], soffit: true, edges: false });
    ring.forEach((a, i) => brickFace(brick, a, ring[(i + 1) % 4], y, tone, base, { rise: base }));
  }
  ring.forEach((a, i) => {
    const { length: w, band } = face(mass, a, ring[(i + 1) % 4]);
    band(0, w, top, top + 0.51, 0, tone, -0.39);
    band(0, w, top + 0.51, top + 0.65, 0.09, precast, -0.45);
  });
  // Mitre the projecting courses at the skew corner.
  const olney = edgeFrame(ring[1], ring[2]), granby = edgeFrame(ring[2], ring[3]);
  const [x, z] = ring[2], [a, b] = olney.point(olney.length, 1), [c, d] = granby.point(0, 1);
  const miter = 1 + (a - x) * (c - x) + (b - z) * (d - z);
  function course(base, top, out, tone) {
    const corner = [x + (a + c - 2 * x) * out / miter, z + (b + d - 2 * z) * out / miter];
    mass.block([olney.point(0, out), corner, granby.point(granby.length, out), ring[3], ring[2], ring[1]],
      { base, top, tone, edges: false, soffit: true });
  }
  course(4.16, 4.39, 0.19, lintel);
  course(5, 5.15, 0.12, precast);
  course(top - 0.7, top - 0.51, 0.19, lintel);
  course(top - 0.51, top - 0.24, 0.31, bronze);
  course(top - 0.24, top, 0.48, precast);
  roofSheets(decks, ring, top + 0.023, 2);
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

function starkeDisplay(mass, glass, { point, band }, { x, radius, mouth, door, depth }, i) {
  const l = x - radius, r = x + radius, back = -depth;
  const displayCase = (a, b) => {
    const frame = face(mass, point(a, -0.32), point(b, -0.32));
    band(a, b, 0, 0.46, -0.08, bronze, back);
    band(a, b, 0.46, 0.56, -0.03, precast, back);
    band(a, b, 0.56, 3.4, -0.32, recess, back);
    const panes = Math.round((b - a) / 1.22);
    lights(glass, frame, 0, b - a, 0.56, 2.69, panes, bronze, i);
    lights(glass, frame, 0, b - a, 2.69, 3.4, panes, bronze, i + 1);
  };
  if (mouth) {
    displayCase(l, x - mouth);
    displayCase(x + mouth, r);
    for (const sign of [-1, 1]) {
      const a = point(x + sign * mouth, -0.32), b = point(x + sign * door, back);
      const side = sign < 0 ? face(mass, a, b) : face(mass, b, a);
      lights(glass, side, 0, side.length, 0.06, 2.69, 1, bronze);
      lights(glass, side, 0, side.length, 2.69, 3.4, 1, bronze, 1);
    }
    const entry = face(mass, point(x - door, back), point(x + door, back));
    lights(glass, entry, 0, door * 2, 0.04, 2.69, 2, bronze, 2);
    lights(glass, entry, 0, door * 2, 2.69, 3.4, 2, bronze);
    doors(entry, door, door, bronze, 2.63);
  } else displayCase(l, r);
}

// The Auto Row survey groups the shops opposite Starke as one
// two-storey building. The leasing photos show three broad arches in
// buff render, with an ochre inner return. Keep the display glass
// forward of the upper lights and cut both doors back into the lot.
function starkeShops({ mass, brick, formwork }, glass, decks, ring, f, top, rear, tone) {
  const { point, rect, band, length: w } = f;
  const bays = starkeBays(w), back = -bays[0].depth;
  const trim = FRONTAGE.awnings[3], spring = 4.83, rise = 2.17, trimWidth = 0.22;
  // The party walls run obliquely into the block. Intersect them
  // with each setback so the backing stays behind the exposed brick.
  const [x0, z0] = point(0), [x1, z1] = point(0, 1);
  const corner = ([x, z], [u, v], d) => {
    const t = d / ((u - x) * (x1 - x0) + (v - z) * (z1 - z0));
    return [x + t * (u - x), z + t * (v - z)];
  };
  const shell = d => [ring[0], ring[1], corner(ring[2], ring[1], d), corner(ring[3], ring[0], d)];
  mass.block(shell(back), { top: 3.4, tone: recess, edges: false });
  mass.block(shell(-0.71), { base: 3.4, top, tone: recess, roof: roofs[1], soffit: true });
  roofSheets(decks, ring, top + 0.027, 2);
  const wall = (a, b, low, high, out) => {
    band(a, b, low, high, out, tone, back);
    brickFace(formwork, point(a, out), point(b, out), high, tone, low,
      { scale: 1.8, offset: a, rise: low });
  };
  for (let i = 0; i <= bays.length; i++) {
    const a = i ? bays[i - 1].x + bays[i - 1].radius : 0;
    const b = i < bays.length ? bays[i].x - bays[i].radius : w;
    band(a, b, 0, 0.53, 0.14, bronze, back);
    wall(a, b, 0.53, spring, 0.05);
    band(a - 0.08, b + 0.08, spring - 0.22, spring, 0.23, precast, -0.67);
  }
  const upper = face(mass, point(0, -0.71), point(w, -0.71));
  for (const [i, { x, radius, start, end }] of bays.entries()) {
    const l = x - radius, r = x + radius;
    starkeDisplay(mass, glass, f, bays[i], i);
    band(l, r, 3.4, 3.62, 0.11, trim, back);
    band(l, r, 3.62, 4.19, -0.12, precast, -0.74);
    band(l, r, 4.19, 4.31, 0.02, lintel, -0.74);
    lights(glass, upper, l, r, 4.31, spring + rise, 6, bronze, i);
    upper.band(l, r, spring - 0.06, spring + 0.04, 0.13, bronze);

    // Cut both ellipses at the same heights. The outer curve
    // continues above the glass, keeping the lining deep at the crown.
    const key = 0.10;
    for (const sign of [-1, 1]) {
      const limit = sign < 0 ? start : end;
      const strip = (a, b, d) => rect(Math.min(a, b), Math.max(a, b), d, -0.74);
      const section = h => {
        const reach = r => Math.sqrt(Math.max(0, 1 - (h / r) ** 2));
        const cut = x + sign * (key + (radius - key) * reach(rise));
        const rim = x + sign * (key + trimWidth + (radius - key) * reach(rise + trimWidth));
        return { y: spring + h, lining: strip(cut, rim, 0.16), field: strip(rim, limit, 0.05) };
      };
      let prev = section(0);
      for (let k = 1; k <= 16; k++) {
        const h = k <= 12 ? rise * Math.sin(k * Math.PI / 24) : rise + trimWidth * (1 - ((16 - k) / 4) ** 2);
        const next = section(h);
        mass.loft(prev.lining, next.lining, prev.y, next.y, trim);
        mass.loft(prev.field, next.field, prev.y, next.y, tone);
        prev = next;
      }
    }
    band(x - key, x + key, spring + rise, spring + rise + trimWidth, 0.16, trim, -0.74);
  }
  wall(0, w, spring + rise + trimWidth, top, 0.05);
  // A continuous low cornice, with the centre parapet standing above
  // the adjoining roofs. Step both exposed cheeks down to the workshop.
  band(0, w, top - 0.42, top - 0.27, 0.28, trim, -0.44);
  mass.loft(rect(0, w, 0.27, -0.44), rect(0, w, 0.46, -0.44),
    top - 0.27, top, precast, { cap: true });
  const third = bays[0].end;
  for (const [a, b, h] of [[0, third, 0.39], [third, w - third, 0.86], [w - third, w, 0.39]]) {
    band(a, b, top, top + h, 0.04, tone, -0.42);
    band(a, b, top + h, top + h + 0.12, 0.17, lintel, -0.51);
  }
  for (const i of [1, 3]) {
    const side = face(mass, ring[i], ring[(i + 1) % 4]);
    brickFace(brick, side.point(0), side.point(side.length), top, tone, rear, { rise: rear });
    for (const [a, b, h] of [[0.5, 4.6, 0.39], [4.6, side.length, 0.16]]) {
      const [l, r] = i === 1 ? [side.length - b, side.length - a] : [a, b];
      side.band(l, r, top, top + h, 0, tone, -0.32);
      side.band(l, r, top + h, top + h + 0.12, 0.06, lintel, -0.4);
    }
  }
}

// The short storefronts north of Starke have independent street roofs
// over lower workrooms. Keep all six door recesses inside the mapped row.
function shopHouse(site, glass, decks, ring, f, style, top, tone, bays) {
  const { mass, brick, formwork } = site;
  const { length: w, point, band } = f;
  const stone = style === 'ribbon' || style === 'frame';
  const skin = stone ? formwork : brick;
  const pier = style === 'brick' ? 0.94 : stone ? 0.52 : 0.36;
  const ribbon = style === 'ribbon';
  const head = ribbon ? 3.09 : style === 'brick' ? 3.29 : 3.52;
  const sill = style === 'tile' ? 3.76 : style === 'brick' ? 4.62 : 4.18;
  const lintelY = Math.min(sill + 1.82, top - 0.38);
  const recessed = (x, d) => point(x, -d);
  const showroom = style === 'showroom';
  if (!showroom) displays(site, glass, ring, f, style, head, tone);

  const crown = top + (style === 'brick' ? 0.84 : 0.37);
  band(0, w, top, crown, 0, tone, -0.33);
  if (showroom) {
    showroomFront(mass, glass, ring, f, head, top, crown);
    monitor(mass, f, w / 2, 2.2, top, 13.2);
  } else if (style === 'frame') {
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
    const pitch = (w - pier * 2) / bays;
    const gap = style === 'brick' ? 0.32 : 0.09;
    const upper = [ring[0], ring[1], point(0)];
    for (let j = 0; j < bays; j++) {
      const x = pier + j * pitch, left = x + gap, right = x + pitch - gap;
      upper.push(point(left), recessed(left, 0.29), recessed(right, 0.29), point(right));
      const reveal = face(mass, recessed(left, 0.29), recessed(right, 0.29));
      const trim = style === 'tile' ? lintel : bronze;
      const panes = ribbon ? 6 : 1;
      lights(glass, reveal, 0, reveal.length, sill, lintelY, panes, trim, j);
      if (ribbon) {
        for (let k = 0; k <= panes; k++) {
          const t = left + k * (right - left) / panes;
          band(t - 0.048, t + 0.048, sill, lintelY, -0.122, FRONTAGE.tires, -0.29);
        }
      }
      for (const [a, b] of [[point(left), recessed(left, 0.29)], [recessed(right, 0.29), point(right)]]) {
        brickFace(skin, a, b, lintelY, tone, sill, { scale: 0.9, rise: sill });
      }
      if (ribbon) band(left, right, sill - 0.1, sill, 0, lintel, -0.29);
      else band(left - 0.05, right + 0.05, sill - 0.1, sill, 0.11, precast, -0.29);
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
  if (!showroom) band(0, w, crown, crown + 0.15, 0.14, stone ? lintel : cornice, -0.42);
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
  } else if (ribbon) {
    // The pale frame turns back to a single dark ribbon of glass.
    // The deep head spans the full lot, the lower band stops at the piers.
    const panelRun = (l, r, low, high, depth, n) => {
      const step = (r - l) / n;
      band(l, r, low, high, 0.027, cornice);
      for (let j = 0; j < n; j++) {
        band(l + j * step + 0.008, l + (j + 1) * step - 0.008,
          low, high, depth, lintel, 0.027);
      }
    };
    const { pier, right } = displayJamb(w, true);
    for (const x of [0, right]) {
      band(x, x + pier, 0, 0.085, 0.047, cornice);
      band(x, x + pier, 0.085, lintelY, 0.082, lintel);
    }
    panelRun(pier, right, head, sill, 0.112, 3);
    panelRun(0, w, lintelY, crown, 0.149, 4);
    band(pier, right, head - 0.047, head, 0.105, slate, -0.19);
    band(0.61, w - 0.61, lintelY - 0.048, lintelY, 0.118, bronze, -0.29);
  } else if (style === 'brick') {
    for (const x of [0, w - 0.45]) {
      band(x, x + 0.45, 0, crown + 0.21, 0.13, tone, -0.38);
      brickFace(brick, point(x, 0.13), point(x + 0.45, 0.13), crown + 0.21, tone, 0, { scale: 0.9 });
    }
    // Upright glazed headers pick out the spandrels. The two pale
    // inset courses are nearly flush with the running bond.
    for (const [y, count] of [[4.08, 5], [6.61, 9]]) {
      for (let i = 0; i < count; i++) {
        const x = 0.45 + (i + 0.5) * (w - 0.9) / count;
        band(x - 0.062, x + 0.062, y, y + 0.198, 0.039, lintel);
      }
    }
    for (const [y, high, n] of [[3.53, 3.91, 12], [6.96, crown, 6]]) {
      const dx = (w - 0.9) / n;
      for (let i = 0; i < n; i++) {
        const x = 0.45 + i * dx;
        band(x + 0.007, x + dx - 0.007, y, high, 0.054, lintel);
      }
    }
  }
}

export function artsBlock(granby, [sw, nw, ne, se], glass, decks) {
  const { mass, brick, formwork } = granby;
  const mix = (a, b, t) => a.map((v, i) => v + t * (b[i] - v));
  const section = (t, depth) => mix(mix(se, ne, t), mix(sw, nw, t), depth);
  lots.forEach(([end, floors, top, tone, bays, depth, height, style], i) => {
    const start = i ? lots[i - 1][0] : 0;
    const plan = (front, back) => [section(start, back), section(end, back), section(end, front), section(start, front)];
    const ring = plan(0, depth);
    const f = face(mass, ring[2], ring[3]);
    const { length: w, band } = f;
    const rear = face(mass, section(start, 1), section(end, 1));
    brickFace(brick, section(start, 1), section(end, 1), height, tone);
    rear.band(0, rear.length, height - 0.24, height, 0.18, cornice);
    for (let j = 0; j < bays; j++) {
      const x = (j + 0.5) * rear.length / bays;
      if (j) windowBay(rear, x, 2.35, 1.77, 1.87, i + j, 0, 3);
      else rear.band(x - 1.68, x + 1.68, 0, 3.93, 0.09, slate);
    }
    const wing = plan(depth, 1);
    if (depth < 1) {
      mass.block(wing, { top: height, tone, roof: roofs[1] });
      roofSheets(decks, wing, height + 0.023, 0, 0.92);
      if (floors !== 3) brickFace(brick, ring[0], ring[1], top, tone, height);
    }
    if (i < 3) {
      gatewayFront(granby, glass, decks, ring, f, i, bays, top, tone, wing, height);
      return;
    }
    if (style === 'arches') {
      starkeShops(granby, glass, decks, ring, f, top, height, tone);
      return;
    }
    if (style) {
      shopHouse(granby, glass, decks, ring, f, style, top, tone, bays);
      return;
    }
    if (floors === 3) {
      olneyCorner(granby, glass, decks, ring, top, tone);
      const side = face(mass, wing[1], wing[2]);
      brickFace(brick, wing[1], wing[2], height, tone);
      side.band(0, side.length, height - 0.27, height, 0.17, precast);
      for (let j = 0; j < 5; j++) {
        windowBay(side, side.length * (j + 0.5) / 5, 3.85, 1.68, 2.38, j, 0, 4);
      }
      monitor(mass, face(mass, wing[2], wing[3]), w / 2, 1.84, height, 20);
      return;
    }
    // The single-storey gallery immediately north of the arches.
    const inset = 1.23;
    const lower = [ring[0], ring[1], f.point(0, -inset), f.point(w, -inset)];
    mass.block(lower, { top: 4.07, tone: recess, edges: false });
    mass.block(ring, { base: 4.07, top, tone, roof: roofs[1], soffit: true });
    brickFace(formwork, ring[2], ring[3], top, tone, 4.07);
    showroom(mass, glass, f, tone, inset, bays);
    roofSheets(decks, ring, top + 0.023, 2, 0.89 + 0.07 * (i % 4));
    for (const side of [1, 3]) {
      const next = (side + 1) % 4;
      brickFace(brick, ring[side], ring[next], top, tone, 5.25);
      if (top <= lots[i + (side === 1 ? 1 : -1)][2]) continue;
      const wall = face(mass, ring[side], ring[next]);
      for (const [a, b, h] of [[0.53, 4.1, 0.32], [4.1, wall.length, 0.22]]) {
        const [l, r] = side === 1 ? [wall.length - b, wall.length - a] : [a, b];
        wall.band(l, r, top, top + h, 0, tone, -0.34);
        wall.band(l, r, top + h, top + h + 0.16, 0.08, cornice, -0.42);
      }
    }
    band(0, w, top - 0.38, top + 0.32, 0.14, tone, -0.42);
    const l = w * 0.09, r = w - l;
    band(l, r, top + 0.32, top + 0.61, 0.18, tone, -0.52);
    for (const [a, b, h] of [[0, l, 0.32], [r, w, 0.32], [l, r, 0.61]]) {
      band(a, b, top + h, top + h + 0.16, 0.23, cornice, -0.52);
    }
    band(0, w, 4.07, 4.31, 0.28, slate);
    monitor(mass, f, w / 2, 1.77, top, 26);
  });
}
