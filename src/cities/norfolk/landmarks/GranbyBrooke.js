import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
import { doors, fanlight } from './NorthTrim.js';
import { plantScreen } from './GranbyRow.js';
import { roofSheets } from './parts.js';

const { masonry, lintel, cornice, precast, slate, bronze, roofs, silver,
  wainwrightBrick, awnings, windows, paint } = FRONTAGE;

// The four west frontages between Brooke and City Hall, in walking order.
// Keep the mapped party walls. Cut the display bays back into the plan so
// the piers, thresholds and returns all lie behind the public walk.
export function granbyBrooke(site, { id, ring }, glass, decks) {
  switch (id) {
    case 408624568: cornerShop(site, ring, glass, decks); break;
    case 408624569: shops(site, ring, glass, decks, true); break;
    case 408624571: shops(site, ring, glass, decks, false); break;
    case 408624572: royster(site, ring, glass, decks); break;
    default: return false;
  }
  return true;
}

function arcade(mass, ring, glass, spans, top, tone, frame) {
  const base = [];
  around(mass, ring, (f, i) => {
    base.push(ring[i]);
    const count = spans[i];
    if (!count) return;
    const pitch = (f.length - 1) / count;
    for (let j = 0; j < count; j++) {
      const l = 0.76 + j * pitch, r = l + pitch - 0.52;
      const entry = j === Math.floor(count / 2);
      const depth = entry ? -0.72 : -0.32;
      const a = f.point(l, depth), b = f.point(r, depth);
      base.push(f.point(l), a, b, f.point(r));
      const bay = face(mass, a, b);
      lights(glass, bay, 0, r - l, entry ? 0.03 : 0.42, 2.68, entry ? 4 : 3, frame, j);
      lights(glass, bay, 0, r - l, 2.68, top, 4, frame, j + 1);
      if (entry) doors(bay, (r - l) / 2, (r - l) / 4, frame, 2.61);
      else bay.band(0, r - l, 0, 0.43, 0.17, slate);
      bay.band(0, r - l, 2.61, 2.75, 0.14, frame);
    }
    f.band(0, f.length, top, top + 0.16, 0.21, cornice, -0.78);
  });
  mass.block(base, { top, tone, edges: false });
}

function parapet(mass, ring, decks, top) {
  roofSheets(decks, ring, top + 0.025, 0);
  around(mass, ring, f => {
    f.band(0, f.length, top, top + 0.47, 0, precast, -0.31);
    f.band(0, f.length, top + 0.47, top + 0.58, 0.07, cornice, -0.36);
  });
}

// Only the upper half is solid. Keep the door and sash below open.
function archHead(mass, f, x, y, radius, depth, tone, steps = 10) {
  const section = a => {
    const r = Math.max(0.004, radius * Math.cos(a));
    return f.rect(x - r, x + r, depth, 0);
  };
  for (let i = 0; i < steps; i++) {
    const a = i * Math.PI / (2 * steps), b = (i + 1) * Math.PI / (2 * steps);
    mass.loft(section(a), section(b), y + radius * Math.sin(a), y + radius * Math.sin(b), tone);
  }
}

// Fit the two outer edges of a projecting course to the same mitre,
// including the obtuse City Hall corner and the re-entrant light court.
function mitres(ring) {
  const angles = ring.map(([x, z], i) => {
    const [u, v] = ring[(i + 1) % ring.length];
    return Math.atan2(v - z, u - x);
  });
  return angles.map((a, i) => Math.tan((a - angles.at(i - 1)) / 2));
}

function brookeAwning(mass, ring) {
  // Bridge the shallow step in the Brooke wall with one fabric slope.
  const edges = [ring[2], ring[5], ring[6]];
  const joints = mitres(edges);
  for (let i = 0; i < 2; i++) {
    const f = face(mass, edges[i], edges[i + 1]);
    const section = (d, back) => [
      f.point(i ? -joints[1] * d : 0, d), f.point(f.length + (i ? 0 : joints[1] * d), d),
      f.point(f.length + (i ? 0 : joints[1] * back), back), f.point(i ? -joints[1] * back : 0, back),
    ];
    mass.block(section(1.76, 1.66), { base: 2.87, top: 3.06, tone: awnings[2], edges: false });
    mass.loft(section(1.76, -0.76), section(0.23, -0.76), 3.06, 4.16, awnings[2], { cap: true, soffit: true });
  }
}

// The steel frontage and the narrower brick shop share a party wall.
// Measure both vestibules from the same jambs as their paving outside.
export function brookeEntry(width, steel) {
  const count = steel ? 5 : 2, index = Math.floor(count / 2);
  const pitch = (width - 1) / count, centre = 0.5 + pitch * (index + 0.5);
  return { count, index, pitch, centre, half: pitch / 2 - 0.26, splay: 0.48, depth: steel ? 1.46 : 1.09 };
}

function shopBase(mass, glass, ring, f, steel) {
  const { length: w, point, band } = f;
  const { count, index, pitch, centre, half, splay, depth } = brookeEntry(w, steel);
  const frame = steel ? silver : bronze;
  const plan = [ring[0]];
  for (let i = 0; i < count; i++) {
    const x = 0.5 + pitch * (i + 0.5);
    const l = x - half, r = x + half;
    const entry = i === index;
    const d = entry ? depth : 0.32, inset = entry ? splay : 0;
    const a = point(l), b = point(l + inset, -d), c = point(r - inset, -d), e = point(r);
    plan.push(a, b, c, e);
    const screen = (p, q, panes, door = false) => {
      const bay = face(mass, p, q);
      lights(glass, bay, 0, bay.length, door ? 0.03 : 0.4, 2.67, panes, frame, i);
      lights(glass, bay, 0, bay.length, 2.67, 3.78, panes, frame, i + 1);
      bay.band(0, bay.length, 2.61, 2.75, 0.14, frame);
      if (door) doors(bay, bay.length / 2, 0.94, frame, 2.61);
      else bay.band(0, bay.length, 0, 0.41, 0.13, slate);
    };
    if (entry) {
      screen(a, b, 1);
      screen(c, e, 1);
    }
    screen(b, c, entry ? 2 : 3, entry);
  }
  mass.block([...plan, ...ring.slice(1)], { top: 3.82, tone: steel ? paint[2] : paint[0], edges: false });
  // A deep dark portal interrupts the shallow display canopy.
  if (steel) {
    for (const [l, r] of [[0, centre - half], [centre + half, w]]) {
      band(l, r, 3.24, 3.49, 1.42, slate, -0.32);
      band(l, r, 3.49, 3.59, 1.46, silver);
    }
    band(centre - half - 0.48, centre + half + 0.48, 3.58, 4.27, 0.29, paint[2], -depth);
  } else {
    band(0, w, 3.82, 4.38, 0.27, paint[0], -depth);
    for (const u of [0.4, w - 0.4]) band(u - 0.38, u + 0.38, 0, 3.82, 0.09, paint[0]);
  }
}

// The mid-century frame spans ten bays. Keep both rows of glazing
// behind the slab edges and turn the pale end piers back to the glass.
function steelFront({ mass, formwork }, glass, f, top, back) {
  const { length: w, band, point } = f;
  const pitch = (w - 0.94) / 10;
  for (const [y, h] of [[3.82, 4.72], [7.24, 8.14], [10.66, top]]) {
    band(0, w, y, h, -0.08, paint[0], back);
    brickFace(formwork, point(0, -0.08), point(w, -0.08), h, paint[0], y);
    band(0, w, h - 0.14, h, 0.17, silver, -0.1);
    if (y > 4) band(0, w, y, y + 0.11, 0.11, slate, -0.1);
  }
  for (const l of [0, w - 0.47]) band(l, l + 0.47, 3.82, top, 0, paint[0], back);
  for (let j = 0; j <= 10; j++) {
    const x = 0.47 + j * pitch;
    band(x - 0.073, x + 0.073, 4.58, top - 0.14, 0.12, silver, back);
    if (j === 10) break;
    const bay = face(mass, point(x, back), point(x + pitch, back));
    for (const y of [4.72, 8.14]) {
      lights(glass, bay, 0, pitch, y, y + 1.86, 2, slate, j);
      lights(glass, bay, 0, pitch, y + 1.86, y + 2.52, 2, slate, j + 1);
      bay.band(0, pitch, y + 1.81, y + 1.91, 0.13, silver);
    }
  }
}

// Five openings per floor. Run the bond continuously across the
// piers and spandrels, leaving real recesses between the jambs.
function brickFront({ brick }, glass, f, top, back) {
  const { length: w, band, point } = f;
  const pier = (l, r, y, h) => {
    band(l, r, y, h, 0, masonry[0], back);
    brickFace(brick, point(l), point(r), h, masonry[0], y, { offset: l, rise: y });
  };
  const pitch = (w - 0.66) / 5;
  let base = 3.82;
  for (let row = 0; row < 3; row++) {
    const y = 4.86 + row * 3.46, h = y + 2.47;
    pier(0, w, base, y);
    let last = 0;
    for (let k = 0; k < 5; k++) {
      const x = 0.33 + (k + 0.5) * pitch;
      pier(last, x - 0.56, y, h);
      sash(glass, f, x, 1.12, y, h, k + row, back);
      band(x - 0.66, x + 0.66, y - 0.14, y, 0.19, lintel, back);
      band(x - 0.63, x + 0.63, h, h + 0.24, 0.085, masonry[1], back);
      last = x + 0.56;
    }
    pier(last, w, y, h);
    base = h;
  }
  pier(0, w, base, top);
  band(0, w, 14.79, 15.04, 0.23, lintel);
  band(0, w, 15.04, 15.55, 0.36, bronze);
  band(0, w, 15.55, top, 0.62, cornice);
}

function shops(site, ring, glass, decks, steel) {
  const { mass, brick } = site;
  const f = face(mass, ring[0], ring[1]);
  const top = steel ? 11.65 : 15.84;
  const back = steel ? -0.44 : -0.32;
  const tone = steel ? masonry[4] : masonry[0];
  shopBase(mass, glass, ring, f, steel);
  const core = [f.point(0, back), f.point(f.length, back), ...ring.slice(2)];
  mass.block(core, { base: 3.82, top, tone, roof: roofs[1], soffit: true, edges: false });
  if (steel) steelFront(site, glass, f, top, back);
  else brickFront(site, glass, f, top, back);
  around(mass, core, (wall, i) => {
    if (!i) return;
    const rear = i === (steel ? 2 : 4);
    const base = rear ? 0 : 11.65;
    if (top > base) brickFace(brick, core[i], wall.point(wall.length), top, tone, base);
    if (!rear) return;
    const n = Math.floor(wall.length / 3.5);
    for (let j = 0; j < n; j++) {
      for (let y = 1; y < top - 2.5; y += 3.8) sash(glass, wall, (j + 0.5) * wall.length / n, 1.3, y, y + 2, j);
    }
  });
  // Step the street parapet down to the lower party walls, keeping
  // the roof access behind the cornice on the deep commercial lots.
  parapet(mass, ring, decks, top);
  const { band, rect, length: w } = f;
  const cap = steel ? silver : lintel;
  band(0, w, top + 0.58, top + 0.94, 0, steel ? paint[0] : masonry[0], -0.31);
  band(0, w, top + 0.94, top + 1.06, 0.11, cap, -0.4);
  for (const a of [0, w - 0.31]) {
    band(a, a + 0.31, top + 0.58, top + 0.94, -0.31, tone, -3.5);
    band(a - 0.05, a + 0.36, top + 0.94, top + 1.06, -0.4, cap, -3.55);
  }
  if (steel) plantScreen(mass, decks, rect(6.48, w - 5.67, -18.54, -23.26), top, 1.56);
  const l = steel ? w - 5.4 : 0.72, r = l + (steel ? 4.42 : 3.12);
  const d = steel ? -18 : -23, h = top + (steel ? 2.63 : 2.17);
  const stair = rect(l, r, d, d - 5.6);
  mass.block(stair, { base: top, top: h, tone, edges: false });
  around(mass, stair, (wall, i) => {
    brickFace(brick, stair[i], wall.point(wall.length), h, tone, top);
    wall.band(0, wall.length, h - 0.15, h, 0.09, slate);
  });
  const door = face(mass, stair[0], stair[1]);
  door.panel(0.57, 1.81, top, top + 2.05, slate, 0.042);
  door.panel(0.64, 1.74, top, top + 1.99, windows[0], 0.065);
  band(l - 0.17, r + 0.17, h, h + 0.18, d + 0.17, cap, d - 5.77);
  roofSheets(decks, stair, h + 0.2, 0);
}

function cornerShop({ mass, formwork }, ring, glass, decks) {
  const top = 13.42, tone = precast;
  const spans = { 2: 7, 5: 3 };
  arcade(mass, ring, glass, spans, 3.82, paint[0], bronze);
  mass.block(ring, { base: 3.82, top, tone, roof: roofs[1], soffit: true, edges: false });
  parapet(mass, ring, decks, top);
  brookeAwning(mass, ring);
  around(mass, ring, (f, i) => {
    const w = f.length;
    if (w < 2) return;
    const rear = i === 1;
    const base = rear ? 0 : spans[i] ? 4 : 11.7;
    if (top > base) brickFace(formwork, ring[i], f.point(w), top, tone, base);
    if (rear) {
      const n = Math.floor(w / 3.5);
      for (let j = 0; j < n; j++) {
        for (let y = 1; y < top - 2.5; y += 3.8) sash(glass, f, (j + 0.5) * w / n, 1.3, y, y + 2, j);
      }
    }
    if (i === 4) {
      lights(glass, f, 0.22, w - 0.22, 0.4, 2.83, 2, bronze);
      for (const y of [5.05, 8.89]) {
        sash(glass, f, w / 2, 1.17, y, y + 2.42, 1);
        f.band(0.43, w - 0.43, y - 0.19, y, 0.29, lintel);
        f.band(0.48, w - 0.48, y + 2.49, y + 2.69, 0.22, lintel);
      }
      f.band(0, w + 0.3, 4.24, 4.51, 0.33, lintel);
      f.band(0, w + 0.71, top - 0.49, top - 0.17, 0.72, bronze);
      f.band(0, w + 0.78, top - 0.17, top, 0.79, precast);
    }
    if (!spans[i]) return;
    for (let k = 0; k < 15; k++) {
      const width = k % 2 ? 0.52 : 0.82;
      for (const x of [0, w - width]) f.band(x, x + width, 4.35 + k * 0.53, 4.84 + k * 0.53, 0.16, lintel);
    }
    const n = i === 5 ? 5 : 11;
    const pitch = (w - 1.8) / n;
    for (let j = 0; j < n; j++) {
      const x = w / 2 + (j - (n - 1) / 2) * pitch;
      for (let row = 0; row < 2; row++) {
        const sill = 5.05 + row * 3.84;
        const arch = !row;
        const head = sill + (arch ? 2.05 : 2.42);
        for (const offset of [-0.61, 0.61]) {
          const t = x + offset;
          if (arch) {
            archHead(mass, f, t, head, 0.6, 0.135, lintel);
            archHead(mass, f, t, head, 0.47, 0.154, windows[1]);
            fanlight(mass, f, t, head, 0.46, bronze);
          } else f.band(t - 0.69, t + 0.69, head + 0.07, head + 0.27, 0.22, lintel);
          sash(glass, f, t, 0.94, sill, head, j + row);
        }
        const half = 1.26;
        f.band(x - half, x + half, sill - 0.19, sill, 0.29, lintel);
      }
      f.band(x - 0.16, x + 0.16, top - 1.05, top - 0.45, 0.53, bronze);
    }
    f.band(0, w, 4.24, 4.51, 0.33, lintel);
    f.band(0, w, top - 1.21, top - 1.04, 0.31, cornice);
    f.band(0, w, top - 0.49, top - 0.17, 0.72, bronze);
    f.band(0, w, top - 0.17, top, 0.79, precast);
  });
}

// The middle two supports on Granby are round, set into the deep
// shop reveals. Keep their plinths behind the existing pier line.
function stoneColumn(mass, f, x, height) {
  const section = radius => Array.from({ length: 16 }, (_, i) => {
    const angle = Math.PI * i / 8;
    return f.point(x + radius * Math.cos(angle), -0.35 - radius * Math.sin(angle));
  });
  mass.loft(section(0.46), section(0.39), 0.42, 0.63, precast);
  mass.loft(section(0.39), section(0.33), 0.63, height - 0.54, lintel);
  mass.loft(section(0.33), section(0.5), height - 0.54, height - 0.24, precast, { cap: true });
  f.band(x - 0.55, x + 0.55, height - 0.24, height, 0.23, lintel, -0.94);
}

// The Granby and City Hall elevations share one tall glazed base.
// Lay the piers on the same axes as the paired sashes and attic bays.
// Recess the entire display wall, including the returns at each door.
function towerBase(mass, ring, fronts, glass, height) {
  const foot = [];
  around(mass, ring, (f, i) => {
    foot.push(ring[i]);
    if (!fronts[i]) return;
    const pitch = (f.length - 1.2) / fronts[i];
    for (let j = 0; j < fronts[i]; j++) {
      const door = i === 2 && j === 1;
      const l = 0.6 + j * pitch + 0.42, r = l + pitch - 0.84;
      const d = door ? -1.24 : -0.52;
      const a = f.point(l, d), b = f.point(r, d);
      const setback = i === 2 ? -0.48 : 0;
      foot.push(f.point(l, j ? setback : 0), a, b, f.point(r, j + 1 < fronts[i] ? setback : 0));
      const bay = face(mass, a, b), w = bay.length;
      lights(glass, bay, 0, w, door ? 0.03 : 0.41, 3.25, 4, bronze, j);
      lights(glass, bay, 0, w, 3.64, height, 3, bronze, j + 2);
      bay.band(0, w, 3.24, 3.66, 0.19, bronze);
      // Deep bronze jambs frame the clear lights and the top transom.
      for (let k = 0; k <= 3; k++) {
        const u = 0.07 + k * (w - 0.14) / 3;
        bay.band(u - 0.07, u + 0.07, 3.64, height, 0.2, bronze);
      }
      for (const u of [0, w - 0.14]) bay.band(u, u + 0.14, 0, 3.24, 0.22, bronze);
      if (door) doors(bay, w / 2, w / 4, bronze, 3.14);
      else bay.band(0, w, 0, 0.41, 0.18, slate);
      // The stone paving runs all the way back to the door sill.
      f.band(l, r, 0, 0.024, 0, cornice, d);
    }
    for (let j = 0; j <= fronts[i]; j++) {
      const u = 0.6 + j * pitch;
      f.band(u - 0.52, u + 0.52, 0, 0.42, 0.1, cornice, -0.82);
      if (i === 2 && j > 0 && j < fronts[i]) {
        stoneColumn(mass, f, u, height);
        continue;
      }
      f.band(u - 0.4, u + 0.4, 0.42, height - 0.35, 0.08, lintel, -0.18);
      mass.loft(f.rect(u - 0.4, u + 0.4, 0.08, -0.18),
        f.rect(u - 0.6, u + 0.6, 0.35, -0.22), height - 0.35, height, precast);
    }
  });
  mass.block(foot, { top: height, tone: precast, edges: false });
}

// A tall bronze screen spans both stories between the pale piers.
// Carry the intermediate floor in a recessed band between the lights.
function atticBay(glass, f, frame, x, pitch, attic) {
  const half = (pitch - 1.24) / 2;
  const panes = pitch > 4 ? 3 : 2;
  const l = x - half, r = x + half;
  f.band(l, r, attic + 0.37, attic + 7.15, 0.09, bronze);
  for (const y of [attic + 0.57, attic + 4.13]) {
    lights(glass, frame, l + 0.1, r - 0.1, y, y + 2.77, panes, bronze);
    f.band(l, r, y + 1.93, y + 2.03, 0.23, bronze, 0.09);
  }
  for (let k = 1; k < panes; k++) {
    const u = l + 0.1 + (r - l - 0.2) * k / panes;
    f.band(u - 0.056, u + 0.056, attic + 0.44, attic + 7.08, 0.24, bronze, 0.09);
  }
  f.band(l, r, attic + 3.47, attic + 3.62, 0.28, bronze, 0.09);
  f.band(l, r, attic + 6.98, attic + 7.22, 0.51, precast, 0.08);
}

// Royster. Preserve the splayed City Hall wall and pull a light court
// into the upper shaft above the neighbouring shop roofs. The two tall
// attic levels sit together behind the projecting terra-cotta order.
function royster({ mass, brick, formwork }, ring, glass, decks) {
  const base = 5.48, belt = 9.35, court = 17.05, attic = 38.55, top = 47.8;
  const fronts = { 2: 3, 3: 9, 4: 5 };
  towerBase(mass, ring, fronts, glass, base);
  mass.block(ring, { base, top: belt, tone: lintel, soffit: true, edges: false });
  mass.block(ring, { base: belt, top: court, tone: wainwrightBrick, roof: roofs[1], edges: false });
  const [a, b, ...rest] = ring;
  const cut = [a, b, [b[0], 653.7], [a[0], 653.7]];
  const shaft = [cut[2], b, ...rest, a, cut[3]];
  roofSheets(decks, cut, court + 0.026, 0);
  mass.block(shaft, { base: court, top: attic, tone: wainwrightBrick, edges: false });
  mass.block(shaft, { base: attic, top, tone: paint[0], edges: false, roof: roofs[1] });
  parapet(mass, shaft, decks, top);
  // Lift the stepped roof enclosure behind the broad white cornice.
  // Keep the west edge clear of the light court.
  const roof = face(mass, ring[2], ring[3]);
  const plinth = roof.rect(0.72, 16.31, -1.45, -13.27);
  const upper = roof.rect(1.66, 14.79, -3.56, -12.46);
  mass.block(plinth, { base: top, top: top + 2.42, tone: wainwrightBrick, edges: false });
  around(mass, plinth, f => {
    brickFace(brick, f.point(0), f.point(f.length), top + 2.42, wainwrightBrick, top);
    f.band(-0.18, f.length + 0.18, top + 2.42, top + 2.68, 0.18, lintel, -0.36);
  });
  roofSheets(decks, plinth, top + 2.45, 0);
  mass.block(upper, { base: top + 2.42, top: top + 4.36, tone: slate, edges: false });
  around(mass, upper, f => {
    const bays = Math.round(f.length / 2.15);
    for (let i = 0; i <= bays; i++) {
      const x = f.length * i / bays;
      f.band(x - 0.08, x + 0.08, top + 2.42, top + 4.36, 0.09, roofs[0], -0.09);
    }
    for (let i = 0; i < 6; i++) {
      const y = top + 2.58 + i * 0.29;
      f.band(0, f.length, y, y + 0.14, 0.07, roofs[1]);
    }
    f.band(-0.17, f.length + 0.17, top + 4.36, top + 4.53, 0.17, silver, -0.25);
  });
  roofSheets(decks, upper, top + 4.39, 0);
  for (let i = 0; i < 4; i++) {
    const x = 1.82 + i * 1.44;
    roof.band(x, x + 0.29, top + 0.76, top + 2.97, -1.02, precast, -1.84);
  }

  const joints = mitres(shaft);
  around(mass, shaft, (f, i) => {
    const w = f.length, n = fronts[i] || Math.floor(w / 3.2);
    const pitch = (w - 1.2) / n;
    const reveal = i === 0 || i >= 6;
    const frame = face(mass, f.point(0, 0.1), f.point(w, 0.1));
    brickFace(brick, shaft[i], f.point(w), attic, wainwrightBrick, fronts[i] ? belt : court);
    brickFace(formwork, shaft[i], f.point(w), top, FRONTAGE.exchangeStone, attic, { scale: 1.8 });
    if (fronts[i]) {
      brickFace(formwork, shaft[i], f.point(w), belt, lintel, base, { rise: base });
      f.band(0, w, base, base + 0.35, 0.44, precast);
      f.band(0, w, base + 0.35, base + 0.88, 0.19, cornice);
      for (let k = 0; k < 5; k++) {
        const y = base + 0.88 + 0.5 * k;
        f.panel(0, w, y, y + 0.045, cornice, 0.031);
      }
      f.band(0, w, 8.89, belt, 0.48, lintel);
    }
    for (let j = 0; j < n; j++) {
      const x = 0.6 + (j + 0.5) * pitch;
      const pair = pitch > 3.68;
      const width = pair ? Math.min(1.5, pitch * 0.29) : 1.28;
      const spacing = Math.min(0.93, pitch * 0.2);
      // Single dark sash frames with a horizontal meeting rail. The
      // tight pairs on Granby leave broad, uninterrupted brick piers.
      for (let row = fronts[i] ? -1 : 2; row < 8; row++) {
        const sill = row < 0 ? 6.62 : 10.14 + row * 3.65;
        const head = sill + (row < 0 ? 2.05 : 2.18);
        for (const dx of pair ? [-spacing, spacing] : [0]) {
          const l = x + dx - width / 2, r = l + width;
          f.panel(l - 0.06, r + 0.06, sill, head + 0.11, slate, 0.04);
          lights(glass, f, l, r, sill, head, 1, bronze, j + row + 1);
          f.band(l, r, sill + 1.03, sill + 1.12, 0.12, bronze, 0.04);
          f.band(l - 0.06, r + 0.06, sill - 0.11, sill, 0.18, precast);
        }
      }
      atticBay(glass, f, frame, x, pitch, attic);
    }
    if (!reveal) {
      for (let j = 0; j <= n; j++) {
        const x = 0.6 + j * pitch;
        // Flared brackets carry the overhang across the deep screens.
        f.band(x - 0.53, x + 0.53, attic + 0.1, 45.79, 0.55, lintel);
        f.panel(x - 0.29, x + 0.29, attic + 0.68, 44.12, cornice, 0.565);
        mass.loft(f.rect(x - 0.23, x + 0.23, 0.57, 0.25),
          f.rect(x - 0.5, x + 0.5, 1.12, 0.25), 43.72, 45.79, precast);
        f.band(x - 0.59, x + 0.59, 45.79, 46.27, 1.23, paint[0]);
        f.band(x - 0.35, x + 0.35, 46.27, 46.91, 1.12, lintel);
      }
    }
    const course = (base, high, d, tone) => {
      const outline = [f.point(-d * joints[i], d), f.point(w + d * joints[(i + 1) % shaft.length], d),
        f.point(w), f.point(0)];
      mass.block(outline, { base, top: high, tone, soffit: true, edges: false });
    };
    course(attic - 0.36, attic, 0.42, precast);
    course(attic, attic + 0.19, 0.55, lintel);
    course(46.83, 47.09, 1.12, cornice);
    course(47.09, 47.52, 1.52, paint[0]);
    course(47.52, top, 1.73, lintel);
  });
}
