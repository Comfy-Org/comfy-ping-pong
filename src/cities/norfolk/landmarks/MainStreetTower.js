import * as THREE from 'three';
import { plan } from '../plan.js';
import { edgeFrame } from './Frontage.js';
import { FRONTAGE as t, leafTints } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { doors } from './NorthTrim.js';
import { roofSheets } from './parts.js';

// Set the recessed entrance and the fan of stone flags from the same survey
// line. Both ends of the entrance turn out to the two granite piers.
export function towerEntry(ring) {
  const { length, point } = edgeFrame(ring[2], ring[3]);
  const at = (d, depth) => point(length / 2 + d, depth);
  return [at(-3.73, -1.35), at(-2.79, -3.12), at(2.79, -3.12), at(3.73, -1.35)];
}

// The mapped footway joins a vertex of the garage to one on Atlantic.
// Span the street in one piece above the drive, with a deep steel
// floor beam and two glazed sides under the folded metal coping.
function atlanticBridge(mass, glass) {
  const { pts: [garage, tower], width } = plan.paths.find(p => p.id === 408470350);
  const { length, rect } = face(mass, garage, tower);
  const half = width / 2 + 0.23;
  const slab = (r, base, top, tone) => mass.block(rect(-0.32, length + 0.32, r, -r),
    { base, top, tone, soffit: true, edges: false });
  slab(half, 6.25, 6.92, t.slate);
  slab(half + 0.06, 6.92, 7.16, t.silver);
  slab(half - 0.13, 7.16, 9.96, t.recess);
  slab(half + 0.1, 9.96, 10.23, t.silver);
  slab(half, 10.23, 10.32, t.roofs[0]);
  for (const [a, b] of [[garage, tower], [tower, garage]]) {
    const { point, band } = face(mass, a, b);
    const outer = half - 0.13;
    glass.panel(point(0), point(length), 7.16, 9.96, t.glass, outer + 0.03, t.officeGlass[2]);
    band(0, length, 7.92, 8.04, half, t.slate, outer);
    for (let j = 0; j <= 12; j++) {
      const x = j * length / 12, r = j % 3 ? 0.041 : 0.095;
      band(x - r, x + r, 7.16, 9.96, half, t.slate, outer);
    }
  }
}

// The glass folds into full-height shadow slots at the ends of the
// broad street walls. Stop the slots one floor below the roof beam.
function curtain(glass, f, base, shoulder, head, tint, floors = 12, recessed = false) {
  const { point, length: w, band, panel } = f;
  const panes = Math.max(1, Math.round(w / 1.54));
  const rise = (shoulder - base) / floors;
  // Carry the reflection up each stack of panes. Adjacent stacks
  // pick up slightly different sky tones, with the slot kept in shade.
  const frame = recessed ? t.tires : t.slate;
  const a = point(0), b = point(w);
  const pitch = w / panes;
  const skyline = [tint, t.officeGlass[2], tint, t.sky, tint, t.officeGlass[1]];
  const low = recessed ? t.tires : floors === 1 ? t.officeGlass[1] : t.windows[2];
  for (let j = 0; j < panes; j++) {
    const high = recessed ? t.glass : skyline[j % skyline.length];
    glass.panel(point(j * pitch), point((j + 1) * pitch), base, shoulder, low, 0.047, high);
  }
  for (let k = 0; k < floors; k++) {
    const y = base + k * rise;
    panel(0, w, y, y + 0.112, t.tires, 0.092);
    panel(0, w, y + 1.035, y + 1.115, frame, 0.09);
  }
  if (head > shoulder) glass.panel(a, b, shoulder, head, t.lancet, 0.047, tint);
  for (let j = 1; j < panes; j++) {
    const x = j * pitch;
    band(x - 0.045, x + 0.045, base, head, 0.102, frame);
    if (!recessed) panel(x - 0.032, x + 0.024, base, head, t.windows[3], 0.114, t.silver);
  }
  if (recessed) return;
  // Bright arrises on the sawtooth bays and a doubled head rail on
  // the highest projection. The flat side walls stop at the first rail.
  for (const x of [0, w]) band(x - 0.055, x + 0.055, base, head, 0.13, t.silver, -0.1);
  for (let y = shoulder; y < head - 0.2; y += 1.64) {
    band(0, w, y - 0.16, y + 0.08, 0.23, t.slate);
    panel(0, w, y, y + 0.08, t.silver, 0.24);
  }
  band(0, w, head - 0.18, head, 0.2, t.tires, -0.22);
  panel(0, w, head - 0.09, head, t.silver, 0.21);
}

// The revolving entrance sits back between two flat door leaves.
// Keep the entire drum and both splayed jambs behind the building line.
function portal(mass, glass, f) {
  const x = f.length / 2;
  const arc = Array.from({ length: 11 }, (_, i) => {
    const angle = i * Math.PI / 10;
    return f.point(x - 1.32 * Math.cos(angle), 0.18 + 1.32 * Math.sin(angle));
  });
  mass.block(arc, { base: 2.88, top: 3.17, tone: t.slate, edges: false, soffit: true });
  for (let i = 1; i < arc.length; i++) {
    const side = face(mass, arc[i - 1], arc[i]);
    glass.panel(arc[i - 1], arc[i], 0.1, 2.88, t.glass, 0, t.sky);
    side.band(0, side.length, 0, 0.1, 0.03, t.slate, -0.06);
    if (i % 3 === 1) side.band(0, 0.046, 0.1, 2.88, 0.04, t.silver, -0.04);
  }
  for (const sign of [-1, 1]) doors(f, x + sign * 2.02, 0.64, t.slate, 2.95);
}

// The glass starts above a two-storey stone base. Return the dark
// mezzanine ribbon around the folds, recessed under the deep head.
function stoneBase(mass, glass, ring, base, high, cx, cz) {
  const inset = ring.map(([x, z]) => [cx + (x - cx) * 0.974, cz + (z - cz) * 0.974]);
  const sill = base + 0.36, lintel = high - 1.65;
  mass.block(ring, { base: base - 0.56, top: sill, tone: t.tires, soffit: true, edges: false });
  mass.block(inset, { base: sill, top: lintel, tone: t.tires, edges: false });
  mass.block(ring, { base: lintel, top: high, tone: t.tires, soffit: true, edges: false });
  around(mass, inset, (f, i) => {
    const { band, panel, length: w } = face(mass, ring[i], ring[(i + 1) % ring.length]);
    const n = Math.ceil(w / 2.42);
    // Deep granite returns divide pairs of mezzanine lights. Carry the
    // polished slab joints down through the sill over the colonnade.
    lights(glass, f, 0, f.length, sill, lintel, n, t.tires, i);
    band(0, w, sill - 0.12, sill, 0.09, t.slate);
    band(0, w, high - 0.21, high, 0.1, t.tires);
    panel(0, w, high - 0.12, high - 0.06, t.silver, 0.115);
    for (let j = 0; j < n; j++) {
      const l = w * j / n, r = w * (j + 1) / n;
      panel(l + 0.018, r - 0.018, base - 0.53, sill - 0.12, t.tires, 0.032, t.paint[6]);
      panel(l + 0.018, r - 0.018, lintel, high - 0.21, t.paint[6], 0.032, t.slate);
      if (j % 2 === 0) {
        const end = Math.min(l + 0.56, r);
        band(l, end, sill, lintel, 0.01, t.tires, -0.87);
        panel(l + 0.018, end - 0.018, sill, lintel, t.slate, 0.032, t.paint[6]);
      }
    }
  });
}

// Above the clipped shoulders the dark metal slopes turn inwards
// to an open well. Use similar octagons so every hip and seam shares
// an endpoint, even on the unequal diagonal faces.
function towerCrown(mass, decks, rear, shoulder, top) {
  const corners = [[-2.8, 9.4], [0.8, 5.8], [19.6, 5.8], [24.1, 10.3],
    [24.1, 22.4], [20.5, 26], [2.6, 26], [-2.8, 20.6]];
  const loop = k => corners.map(([x, d]) => rear.point(10.65 + k * (x - 10.65), -15.9 - k * (d - 15.9)));
  const foot = loop(1), rim = loop(0.69), inside = loop(0.655).reverse();
  const eave = top + 0.88, peak = top + 4.82;
  mass.block(foot, { base: shoulder, top: eave, tone: t.recess, edges: false });
  mass.loft(foot, rim, eave, peak, t.slate);
  mass.loft(inside, inside, eave, peak, t.recess);
  mass.block(loop(0.7), { holes: [inside], base: peak, top: peak + 0.18, tone: t.tires, edges: false });
  roofSheets(decks, foot, eave + 0.025, 0, 0.82);

  around(mass, foot, (f, i) => {
    const j = (i + 1) % foot.length;
    const { length: w, band, rect } = f;
    const ridge = face(mass, rim[i], rim[j]);
    const [x, z] = foot[i], [u, v] = foot[j], [p, q] = rim[i];
    const run = ((u - x) * (q - z) - (v - z) * (p - x)) / w;
    roofSheets(decks, [foot[i], foot[j], rim[j], rim[i]], eave + 0.03, 0, 2.16, (peak - eave) / run, t.slate);
    const n = Math.ceil(w / 1.31);
    for (let k = 0; k < n; k++) {
      const a = k * w / n, b = k * ridge.length / n;
      mass.loft(rect(a - 0.046, a + 0.046, 0.095, -0.04), ridge.rect(b - 0.046, b + 0.046, 0.095, -0.04),
        eave, peak, t.slate, { cap: true });
    }
    for (let k = 0; k < 5; k++) {
      const y = shoulder + 0.27 + k * 0.46;
      band(0, w, y, y + 0.14, 0.12, t.windows[0]);
    }
    band(-0.09, w + 0.09, eave - 0.17, eave, 0.21, t.tires, -0.12);
  });
  // The service spine and intake trays sit below the metal rim.
  const spine = rear.rect(3.1, 18.2, -13.32, -18.48);
  mass.block(spine, { base: eave, top: peak - 1.18, tone: t.slate, edges: false });
  roofSheets(decks, spine, peak - 1.15, 0);
  for (const d of [10.91, 20.89]) {
    for (let i = 0; i < 4; i++) {
      const a = 3.85 + 3.48 * i;
      rear.band(a, a + 3.1, eave, eave + 0.74, 1.06 - d, t.silver, -d - 1.06);
      rear.band(a + 0.18, a + 2.92, eave + 0.74, eave + 0.81, 0.88 - d, t.recess, -d - 0.88);
    }
  }
}

// The two long elevations either side of the clipped corner have a
// recessed slot below the last floor and a second setback above it.
// Use the same shoulder cuts for glass, returns and roof membranes.
function shoulderCuts({ point, length }) {
  const end = 3.54, far = length - end;
  return [point(end), point(end, -3.16), point(far, -3.16), point(far)];
}

function upperGallery(mass, glass, decks, cuts, shoulder, top, left, right) {
  const [a, b, c, d] = cuts;
  for (const [p, q, head] of [[a, b, left], [b, c, top], [c, d, right]]) {
    const { band, length: w, panel } = face(mass, p, q);
    const low = shoulder + 0.12;
    glass.panel(p, q, low, head, t.glass, 0.052, t.sky);
    const count = Math.ceil(w / 1.46);
    for (let i = 0; i <= count; i++) {
      const x = i * w / count;
      band(x - 0.045, x + 0.045, low, head, 0.106, t.slate);
      panel(x - 0.026, x + 0.026, low, head, t.silver, 0.124);
    }
    band(0, w, shoulder, low, 0.15, t.slate, -0.16);
    band(0, w, head - 0.17, head, 0.15, t.tires, -0.16);
    if (head > top) panel(0, w, top - 0.07, top + 0.07, t.silver, 0.085);
  }
  const f = face(mass, b, c);
  const roof = f.rect(0, f.length, 0, -1.92);
  mass.block(roof, { base: shoulder, top, tone: t.slate, edges: false });
  roofSheets(decks, roof, top + 0.026, 0);
}

export function mainStreetTower(mass, glass, decks, { ring, top }) {
  const base = 5.28, shoulder = top - 1.64;
  const centre = face(mass, ring[8], ring[9]);
  const [cx, cz] = centre.point(centre.length / 2, -20);
  const lobby = ring.map(([x, z]) => [cx + (x - cx) * 0.88, cz + (z - cz) * 0.88]);
  const entry = towerEntry(ring);
  lobby.splice(3, 0, ...entry);
  mass.block(lobby, { top: base, tone: t.recess, edges: false });
  around(mass, lobby, (f, i) => {
    const w = f.length;
    lights(glass, f, 0.06, w - 0.06, 0.23, base - 0.51, Math.ceil(w / 1.66), t.slate, i);
    f.band(0, w, 3.18, 3.33, 0.14, t.silver);
    if (i === 4) portal(mass, glass, f);
    else f.band(0, w, 0, 0.26, 0.16, t.slate);
  });
  const rise = (shoulder - base) / 13, glassBase = base + rise;
  stoneBase(mass, glass, ring, base, glassBase, cx, cz);

  // Wrap the roof over all three projecting bays and the smaller
  // end bays on Main and Atlantic. The centre rises one panel higher.
  const west = face(mass, ring[12], ring[13]);
  const rear = face(mass, ring[17], ring[18]);
  const north = shoulderCuts(rear);
  const bank = shoulderCuts(face(mass, ring[19], ring[20]));
  const peak = top + 1.64;
  const westReturn = 4.21;
  const beam = shoulder - rise;
  const crowns = [
    [[bank[2], bank[3], ...ring.slice(20), ...ring.slice(0, 3), rear.point(23.9, -30.2)], top],
    [[...ring.slice(3, 8), rear.point(13.2, -35.8)], top],
    [[...ring.slice(7, 11), rear.point(5.3, -28.1)], peak],
    [[...ring.slice(10, 13), west.point(westReturn), rear.point(-2.3, -20.6)], top],
    [[...ring.slice(13, 18), north[0], north[1], rear.point(-1.6, -8.2)], top],
    [[north[2], north[3], ring[18], ring[19], bank[0], bank[1]], peak],
  ];
  upperGallery(mass, glass, decks, north, shoulder, top, top, peak);
  upperGallery(mass, glass, decks, bank, shoulder, top, peak, top);
  const shell = [];
  around(mass, ring, (f, i) => {
    const { point, length: w, band } = f;
    const raised = i !== 2 && i !== 12;
    const head = (i >= 7 && i <= 9) || i === 18 ? peak : raised ? top : shoulder;
    const fold = i === 6 || i === 7 || i === 9 || i === 10;
    const tint = fold ? t.lancet : t.officeGlass[i % 3 + 1];
    const count = i === 2 ? 2 : Math.ceil(w / 6);
    for (let j = 0; j < count; j++) {
      const x = i === 2 ? (j ? w - 1.09 : 1.09) : (j + 0.5) * w / count;
      band(x - 0.42, x + 0.42, 0, base - 0.53, -0.42, t.tires, -1.59);
      // Flared granite shoes and polished reveals under the overhang.
      mass.loft(f.rect(x - 0.53, x + 0.53, -0.27, -1.65),
        f.rect(x - 0.42, x + 0.42, -0.42, -1.59), 0, 0.86, t.slate);
      f.panel(x - 0.33, x + 0.33, 0.86, base - 0.71, t.slate, -0.4, t.windows[0]);
    }
    shell.push(ring[i]);
    const gallery = i === 17 ? north : i === 19 ? bank : null;
    if (!gallery && raised) {
      curtain(glass, f, glassBase, shoulder, head, tint);
      return;
    }
    const width = gallery ? 3.46 : 2.87;
    const l = i === 12 ? westReturn : (w - width) / 2, r = l + width;
    const cut = [point(l), point(l, -1.76), point(r, -1.76), point(r)];
    shell.push(...cut);
    const lip = gallery ? shoulder : head;
    const left = gallery ? gallery[0] : ring[i], right = gallery ? gallery[3] : ring[i + 1];
    if (gallery) {
      curtain(glass, face(mass, ring[i], left), glassBase, shoulder, i === 19 ? peak : top, t.sky);
      curtain(glass, face(mass, right, ring[i + 1]), glassBase, shoulder, i === 17 ? peak : top, t.sky);
    }
    curtain(glass, face(mass, left, cut[0]), glassBase, shoulder, i === 12 ? top : lip, tint);
    for (let j = 0; j < 3; j++) {
      curtain(glass, face(mass, cut[j], cut[j + 1]), glassBase, beam, beam, t.glass, 11, true);
    }
    curtain(glass, face(mass, cut[3], right), glassBase, shoulder, lip, tint);
    band(l, r, beam, shoulder, 0, t.slate, -1.76);
    // The warm metal soffit returns to the back of the glass slot.
    band(l, r, beam - 0.09, beam, 0.02, t.hotelGlass[1], -1.76);
    curtain(glass, face(mass, cut[0], cut[3]), beam, shoulder, lip, tint, 1);
  });
  mass.block(shell, { base: glassBase, top: shoulder, tone: t.slate, roof: t.roofs[1], edges: false });
  roofSheets(decks, ring, shoulder + 0.024, 8);
  for (const [outline, height] of crowns) {
    mass.block(outline, { base: shoulder, top: height, tone: t.slate, edges: false });
    roofSheets(decks, outline, height + 0.026, 0);
  }
  atlanticBridge(mass, glass);
  towerCrown(mass, decks, rear, shoulder, top);
}

// The Atlantic storefront turns in on both sides of the double doors.
// The same four corners set the cuts in the paving outside.
export function atlanticEntry(ring) {
  const { point, length } = edgeFrame(ring[2], ring[3]);
  const half = (length - 0.84) / 10 - 0.26;
  const at = (d, depth) => point(length / 2 + d, depth);
  return [at(-half, -0.43), at(-1.04, -1.64), at(1.04, -1.64), at(half, -0.43)];
}

// Run the cornice around the skewed plan. The uppermost courses
// wrap an open parapet, leaving the planted roof down in the well.
function atlanticRoof(mass, bricks, decks, ring) {
  const centre = ring.reduce(([x, z], [u, v]) => [x + u / 4, z + v / 4], [0, 0]);
  const rim = k => ring.map(p => p.map((v, i) => centre[i] + k * (v - centre[i])));
  const course = (k, base, top, tone, open = false) => mass.block(rim(k), {
    base, top, tone, edges: false, soffit: true, holes: open ? [rim(0.935).reverse()] : [],
  });
  course(1.025, 14.66, 14.86, t.precast);
  course(1, 14.86, 15.39, t.stationBrick);
  around(mass, ring, ({ length, point, band }, i) => {
    brickFace(bricks, point(0), point(length), 15.39, t.stationBrick, 14.86);
    const count = i % 2 ? 14 : 10;
    for (let j = 0; j <= count; j++) {
      const x = 0.25 + (length - 0.5) * j / count;
      band(x - 0.12, x + 0.12, 14.86, 15.39, 0.24, t.precast);
      band(x - 0.17, x + 0.17, 15.15, 15.39, 0.37, t.lintel);
    }
  });
  mass.loft(ring, rim(1.055), 15.33, 15.56, t.cornice);
  course(1.064, 15.56, 15.78, t.lintel);
  course(1.01, 15.78, 16.28, t.stationBrick, true);
  course(1.026, 16.28, 16.43, t.precast, true);
  roofSheets(decks, rim(0.94), 15.81, 0);
  plantedDeck(mass, decks, ring);
}

function plantedDeck(mass, decks, ring) {
  // Sedum mats cover the deck except for the gravel margin and the
  // service strip. Interpolate the beds between the two end walls.
  const front = edgeFrame(ring[2], ring[3]), rear = edgeFrame(ring[1], ring[0]);
  const at = (s, d) => {
    const [x, z] = front.point(front.length * s), [u, v] = rear.point(rear.length * s);
    return [x + d * (u - x), z + d * (v - z)];
  };
  const green = new THREE.Color(leafTints[1]), gold = new THREE.Color(leafTints[3]);
  for (const [l, r, limit] of [[0.067, 0.6, 0.95], [0.655, 0.934, 0.64]]) {
    const field = [at(l, 0.05), at(r, 0.05), at(r, limit), at(l, limit)];
    mass.block(field, { base: 15.79, top: 15.95, tone: t.slate, edges: false });
    // Vary the growth across the metre-wide mats. Keep the perimeter
    // down at the tray lip and reuse the grain of the roof batch.
    const mat = new THREE.PlaneGeometry(1, 1, Math.ceil((r - l) * 16), Math.ceil(limit * 23));
    const { position, uv } = mat.attributes;
    const colors = [];
    for (let j = 0; j < uv.count; j++) {
      const u = uv.getX(j), v = 1 - uv.getY(j);
      const [x, z] = at(l + (r - l) * u, 0.05 + (limit - 0.05) * v);
      const growth = 0.5 + 0.25 * Math.cos(x + 1.6 * z) + 0.25 * Math.sin(3.7 * x - z);
      const edge = u === 0 || v === 0 || u === 1 || v === 1;
      position.setXYZ(j, x, 15.963 + (edge ? 0 : growth * 0.09), z);
      uv.setXY(j, x / 13, z / 13);
      const tone = gold.clone().lerp(green, growth).multiplyScalar(1.94 - growth * 0.47);
      colors.push(tone.r, tone.g, tone.b);
    }
    mat.computeVertexNormals();
    mat.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    decks.add(mat);
  }
  const f = face(mass, ring[3], ring[0]);
  for (const [a, b, top] of [[15.75, 18.58, 17.05], [19.07, 21.9, 17.59]]) {
    f.band(a, b, 15.8, top, -1.52, t.silver, -4.78);
    f.band(a - 0.09, b + 0.09, top, top + 0.14, -1.43, t.slate, -4.87);
    for (const side of [face(mass, f.point(a, -1.52), f.point(b, -1.52)),
      face(mass, f.point(b, -4.78), f.point(a, -4.78))]) {
      side.panel(0.18, side.length - 0.18, 16.17, top - 0.16, t.recess, 0.02);
      for (let y = 16.25; y < top - 0.2; y += 0.18) side.panel(0.18, side.length - 0.18, y, y + 0.07, t.silver, 0.04);
    }
    f.band(a + 0.18, b - 0.18, top + 0.14, top + 0.19, -1.74, t.recess, -4.56);
  }
}

// Continuous masonry piers between the tall windows, with running
// bond on the reveals. The shared wall is blind up to the lower roof.
function atlanticBuilding(mass, glass, bricks, decks, ring) {
  const shops = [], walls = [];
  around(mass, ring, (f, i) => {
    const { length: w, point, band } = f;
    shops.push(ring[i]);
    walls.push(ring[i]);
    const count = i % 2 ? 7 : 5, pitch = (w - 0.84) / count;
    const first = i === 3 ? 8.05 : 4.22;
    const brick = (a, b, base, top, offset) => brickFace(bricks, a, b, top, t.stationBrick, base,
      { offset, rise: base });
    if (i === 3) {
      band(0, w, 4.22, first, 0, t.stationBrick, -0.51);
      brick(point(0), point(w), 0, first, 0);
    }
    for (let j = 0; j < count; j++) {
      const x = 0.42 + pitch * (j + 0.5);
      const l = x - pitch / 2 + 0.26, r = x + pitch / 2 - 0.26;
      if (i !== 3) {
        const door = i === 2 && j === 2;
        const opening = door ? atlanticEntry(ring) : [point(l, -0.43), point(r, -0.43)];
        shops.push(point(l), ...opening, point(r));
        for (let k = 1; k < opening.length; k++) {
          const pane = face(mass, opening[k - 1], opening[k]);
          lights(glass, pane, 0, pane.length, door ? 0.04 : 0.52, 3.84, door && k !== 2 ? 1 : 2, t.bronze, j);
          pane.band(0, pane.length, 2.82, 2.98, 0.12, t.bronze);
          if (door && k === 2) doors(pane, pane.length / 2, 0.95, t.bronze, 2.82);
        }
        if (!door) band(l, r, 0, 0.52, -0.12, t.slate, -0.46);
        const a = j ? l - 0.52 : 0;
        band(a, l, 0, 0.57, 0.045, t.cornice, -0.5);
        band(a, l, 3.47, 3.86, 0.09, t.lintel, -0.46);
      }

      const a = x - 1.04, b = x + 1.04;
      const left = j ? x - pitch + 1.04 : 0;
      walls.push(point(a), point(a, -0.48), point(b, -0.48), point(b));
      brick(point(left), point(a), first, 14.66, left);
      brick(point(a), point(a, -0.48), first, 14.66, a);
      brick(point(b, -0.48), point(b), first, 14.66, b - 0.48);
      if (j === count - 1) brick(point(b), point(w), first, 14.66, b);
      const sash = face(mass, point(a, -0.47), point(b, -0.47));
      let low = first;
      for (let k = i === 3 ? 1 : 0; k < 3; k++) {
        const sill = 4.77 + 3.52 * k, head = sill + 2.49;
        band(a, b, low, sill, -0.14, t.stationBrick, -0.5);
        brick(point(a, -0.14), point(b, -0.14), low, sill, a);
        lights(glass, sash, 0, b - a, sill, head, 2, t.bronze, j + k);
        sash.band(0, b - a, sill + 1.54, sill + 1.63, 0.11, t.bronze);
        band(a - 0.09, b + 0.09, sill - 0.15, sill, 0.12, t.precast, -0.5);
        band(a - 0.13, b + 0.13, head, k === 2 ? 14.66 : head + 0.29, 0.09, t.precast, -0.5);
        band(x - 0.2, x + 0.2, head - 0.05, head + 0.39, 0.17, t.lintel, -0.14);
        low = head + 0.29;
      }
    }
    if (i !== 3) {
      band(w - 0.68, w, 0, 0.57, 0.045, t.cornice, -0.5);
      band(w - 0.68, w, 3.47, 3.86, 0.09, t.lintel, -0.46);
    }
  });
  mass.block(shops, { top: 3.86, tone: t.precast, edges: false });
  mass.block(ring, { base: 3.86, top: 4.22, tone: t.cornice, soffit: true, edges: false });
  mass.block(walls, { base: 4.22, top: 14.66, tone: t.stationBrick, edges: false });
  atlanticRoof(mass, bricks, decks, ring);
}

// The two street elevations have the same sash size but different
// pier widths. The public entrance occupies the middle bay on Plume.
// Exterior and roof references: https://viadesignarchitects.com/essex-case-study/
const plumeHalf = 1.15;
export function plumeDoor(ring) {
  const { length, point } = edgeFrame(ring[4], ring[5]);
  const at = (d, depth) => point(length / 2 + d, depth);
  return [at(-plumeHalf, 0), at(-0.98, -1.07), at(0.98, -1.07), at(plumeHalf, 0)];
}

function cornerTerrace(mass, bricks, decks, ring) {
  const { band, rect, point } = face(mass, ring[4], ring[5]);
  const centre = point(9, -6.5);
  const rim = k => ring.map(p => p.map((v, i) => centre[i] + k * (v - centre[i])));
  // Wrap the stepped back wall as well as the street corner. Preserve
  // the open well behind the cornice so the terrace sits below its cap.
  mass.loft(ring, rim(1.046), 11.24, 11.49, t.cornice);
  mass.block(rim(1.058), { base: 11.49, top: 11.77, tone: t.lintel, edges: false, soffit: true });
  roofSheets(decks, ring, 11.795, 4, 1.48);
  for (const [base, top, scale, tone] of [[11.77, 12.62, 1, t.precast], [12.62, 12.77, 1.012, t.lintel]]) {
    mass.block(rim(scale), { base, top, tone, holes: [rim(0.94).reverse()], edges: false });
  }
  around(mass, ring, f => {
    brickFace(bricks, f.point(0), f.point(f.length), 12.62, t.lintel, 11.77, { rise: 11.77 });
  });

  // Two broad timber platforms behind the front parapet. The stairs
  // face the small roof access structure at the rear of the block.
  const deck = (a, b, near, far, y) => {
    band(a, b, 11.79, y, -near, t.bronze, -far);
    const rows = Math.round((far - near) / 0.24), pitch = (far - near) / rows;
    for (let j = 0; j < rows; j++) {
      const d = near + j * pitch;
      roofSheets(decks, rect(a, b, -d, -d - pitch + 0.014), y + 0.016, 0, 1.62, 0, t.stone);
    }
  };
  deck(3.1, 13.9, 2.36, 5.33, 12.06);
  deck(3.1, 13.9, 5.33, 7.86, 12.28);
  for (const [a, b] of [[3.1, 5.85], [8.25, 13.9]]) deck(a, b, 7.86, 8.34, 12.28);
  band(5.85, 8.25, 11.79, 12.1, -7.86, t.stone, -8.17);
  band(5.85, 8.25, 11.79, 11.95, -8.17, t.stone, -8.48);
  for (const [a, b, y] of [[3.1, 5.85, 12.28], [8.25, 13.9, 12.28]]) {
    const n = Math.ceil((b - a) / 1.42);
    for (let j = 0; j <= n; j++) {
      const u = a + j * (b - a) / n;
      band(u - 0.033, u + 0.033, y, y + 1.02, -8.24, t.slate, -8.31);
    }
    band(a - 0.05, b + 0.05, y + 1.02, y + 1.1, -8.22, t.slate, -8.33);
  }
  for (const u of [3.1, 13.35]) {
    band(u, u + 0.55, 12.06, 12.87, -2.4, t.slate, -7.92);
    band(u + 0.06, u + 0.49, 12.87, 13.01, -2.48, leafTints[1], -7.84);
  }
  const house = rect(10.54, 15.96, -9.45, -12.38);
  mass.block(house, { base: 11.77, top: 14.07, tone: t.cornice, edges: false });
  const lid = rect(10.41, 16.09, -9.32, -12.51);
  mass.block(lid, { base: 14.07, top: 14.24, tone: t.slate, edges: false });
  roofSheets(decks, lid, 14.26, 0);
  const front = face(mass, point(10.54, -9.45), point(15.96, -9.45));
  front.panel(0.44, 1.65, 11.8, 13.87, t.bronze, 0.025);
}

// Cut the storefronts and paired upper sashes into separate wall
// outlines. Keep the entire shop recess inside the surveyed footprint.
function plumeCorner(mass, glass, bricks, decks, ring) {
  const base = [], upper = [], door = plumeDoor(ring);
  const stone = t.lintel;
  around(mass, ring, (f, i) => {
    const { length: w, point, band, panel, rect } = f;
    base.push(ring[i]);
    upper.push(ring[i]);
    const front = i === 4 || i === 5;
    if (!front) {
      // The rear wall jogs around the service court. Carry smaller
      // punched openings around the jog and leave the alley end blind.
      const bays = [2, 0, 3, 2][i];
      const brick = (a, b, low, high) => brickFace(bricks, point(a), point(b), high,
        t.masonry[4], low, { rise: low, offset: a });
      const end = i === 3 ? w - 4.2 : w;
      const service = i === 2;
      if (service) {
        const a = w / 2 - 1.12, b = w / 2 + 1.12;
        base.push(point(a), point(a, -0.6), point(b, -0.6), point(b));
        const entry = face(mass, point(a, -0.6), point(b, -0.6));
        entry.panel(0, 2.24, 0, 3.68, t.slate, 0.025);
        doors(entry, 1.12, 1.04, t.bronze, 2.81);
        lights(glass, entry, 0, 2.24, 2.93, 3.64, 3, t.bronze);
        for (const [l, r] of [[0, a], [b, w]]) brick(l, r, 0, 3.68);
      } else brick(0, w, 0, 3.68);
      band(0, w, 3.68, 4.09, 0.09, t.cornice, -0.13);
      let left = 0;
      for (let j = 0; j < bays; j++) {
        const x = end * (j + 0.5) / bays, a = x - 0.71, b = x + 0.71;
        brick(left, a, 4.09, 11.24);
        upper.push(point(a), point(a, -0.25), point(b, -0.25), point(b));
        const sash = face(mass, point(a, -0.25), point(b, -0.25));
        for (const [low, high] of [[4.09, 5.16], [7.04, 8.4], [10.28, 11.24]]) {
          band(a, b, low, high, 0, t.masonry[4], -0.27);
          brick(a, b, low, high);
        }
        for (const y of [5.16, 8.4]) {
          lights(glass, sash, 0, 1.42, y, y + 1.88, 2, t.bronze, j);
          band(a - 0.1, b + 0.1, y - 0.13, y, 0.11, t.cornice, -0.25);
        }
        left = b;
      }
      brick(left, w, 4.09, 11.24);
      return;
    }
    const n = i === 4 ? 5 : 3, pitch = (w - 1.34) / n;
    const wall = (a, b, low, high, depth = 0) => {
      brickFace(bricks, point(a, depth), point(b, depth), high, stone, low, { offset: a, rise: low });
    };
    // A single stone beam runs through the brick corner. The upper
    // openings are narrower than the shop transoms directly below.
    band(-0.18, w + 0.18, 3.68, 3.94, 0.2, t.cornice, -0.44);
    band(-0.26, w + 0.26, 3.94, 4.09, 0.27, stone, -0.44);
    const pier = (a, b) => {
      band(a, b, 0, 0.91, 0.036, t.cornice, -0.22);
      wall(a, b, 0.91, 3.68);
      for (let j = 1; j <= 5; j++) {
        const y = 0.91 + j * 0.46;
        panel(a, b, y, y + 0.027, t.hotelGlass[1], 0.025);
      }
    };
    let foot = 0, shoulder = 0;
    for (let j = 0; j < n; j++) {
      const x = 0.67 + (j + 0.5) * pitch, entry = i === 4 && j === 2;
      const half = entry ? plumeHalf : 1.19;
      const l = x - half, r = x + half;
      pier(foot, l);
      foot = r;
      const opening = entry ? door : [point(l), point(l, -0.36), point(r, -0.36), point(r)];
      base.push(...opening);
      const shop = face(mass, opening[1], opening[2]);
      lights(glass, shop, 0, shop.length, entry ? 0.04 : 0.19, 2.49, 2, t.tires, j);
      lights(glass, shop, 0, shop.length, 2.49, 3.65, 3, t.tires, j + 1);
      shop.band(0, shop.length, 2.42, 2.57, 0.12, t.bronze);
      if (entry) {
        doors(shop, shop.length / 2, 0.91, t.bronze, 2.41);
        band(l - 0.46, r + 0.46, 4.09, 4.51, 0.18, t.precast, -0.31);
        band(l - 0.54, r + 0.54, 4.51, 4.62, 0.26, stone, -0.31);
      } else shop.band(0, shop.length, 0, 0.19, 0.14, t.slate);

      const a = x - 1.1, b = x + 1.1;
      wall(shoulder, a, 4.09, 11.24);
      shoulder = b;
      upper.push(point(a), point(a, -0.31), point(b, -0.31), point(b));
      const bay = face(mass, point(a, -0.31), point(b, -0.31));
      for (const [low, high] of [[4.09, 4.87], [7.04, 8.11], [10.28, 11.24]]) {
        band(a, b, low, high, -0.055, t.precast, -0.33);
        wall(a, b, low, high, -0.055);
      }
      band(a + 0.19, b - 0.19, 7.29, 7.87, 0.015, t.precast, -0.08);
      wall(a + 0.28, b - 0.28, 7.38, 7.78, 0.015);
      for (const y of [4.87, 8.11]) {
        for (const u of [0, 1.28]) {
          lights(glass, bay, u, u + 0.92, y, y + 2.17, 1, t.bronze, j);
          bay.band(u, u + 0.92, y + 1.02, y + 1.1, 0.107, t.slate);
        }
        band(x - 0.18, x + 0.18, y, y + 2.17, -0.067, t.precast, -0.32);
        wall(x - 0.18, x + 0.18, y, y + 2.17, -0.067);
        band(a - 0.08, b + 0.08, y - 0.12, y, 0.13, t.cornice, -0.32);
      }
      mass.loft(rect(x - 0.13, x + 0.13, 0.14, -0.12), rect(x - 0.23, x + 0.23, 0.31, -0.12),
        10.42, 11.24, t.precast, { soffit: true });
    }
    pier(foot, w);
    wall(shoulder, w, 4.09, 11.24);
    for (const x of [0.52, w - 0.52]) {
      band(x - 0.56, x + 0.56, 11.77, 12.96, 0.08, t.precast, -0.59);
      band(x - 0.63, x + 0.63, 12.96, 13.13, 0.16, stone, -0.67);
    }
  });
  mass.block(base, { top: 3.68, tone: t.precast, edges: false });
  mass.block(ring, { base: 3.68, top: 4.09, tone: t.precast, edges: false, soffit: true });
  mass.block(upper, { base: 4.09, top: 11.24, tone: t.precast, edges: false });
  cornerTerrace(mass, bricks, decks, ring);
}

// The low hall turns towards the library, under a continuous pale fascia.
// The block aerial shows the clipped corner and dark roof below the green
// terrace next door. https://ctycms.com/va-norfolk/docs/120-atlantic-st-flyer.pdf
function hallOutline(ring, cut) {
  const [back, south, corner, east] = ring;
  return [back, south, edgeFrame(corner, south).point(cut), edgeFrame(corner, east).point(cut), east];
}

// Use the same angled sill for the doors and the paving across the corner.
export function hallEntry(ring) {
  const [, , a, b] = hallOutline(ring, 2.56);
  const { length, point } = edgeFrame(a, b);
  return [a, point(0.49, -0.94), point(length - 0.49, -0.94), b];
}

function hallRoof(mass, bricks, decks, ring) {
  const edge = hallOutline(ring, 1.52);
  const [x, z] = ring[0].map((v, i) => (v + ring[2][i]) / 2);
  const rim = k => edge.map(([u, v]) => [x + k * (u - x), z + k * (v - z)]);
  const fascia = rim(1.027), inner = rim(0.977);
  mass.block(edge, { base: 3.46, top: 3.64, tone: t.bronze, edges: false, soffit: true });
  mass.loft(edge, fascia, 3.64, 3.83, t.cornice);
  mass.block(fascia, { base: 3.83, top: 4.6, tone: t.precast, edges: false });
  mass.block(fascia, { base: 4.6, top: 5.14, tone: t.precast, holes: [inner.slice().reverse()], edges: false });
  around(mass, fascia, ({ point, length }, i) => {
    if (!i) return;
    brickFace(bricks, point(0), point(length), 5.14, t.masonry[3], 3.83, { rise: 3.83 });
  });
  mass.block(rim(1.038), { base: 5.14, top: 5.28, tone: t.lintel,
    holes: [rim(0.969).reverse()], edges: false, soffit: true });
  roofSheets(decks, inner, 4.63, 3, 0.32);

  // Two low plant housings against the taller party wall.
  const { rect, band } = face(mass, ring[0], ring[1]);
  for (const l of [3.7, 6.32]) {
    const r = l + 2.21;
    band(l - 0.13, r + 0.13, 4.6, 4.86, -1.49, t.recess, -4.85);
    band(l, r, 4.86, 5.54, -1.62, t.roofs[1], -4.72);
    band(l - 0.05, r + 0.05, 5.54, 5.64, -1.57, t.cornice, -4.77);
    for (let j = 0; j < 2; j++) {
      const lip = -1.79 - j * 1.51;
      const grille = rect(l + 0.15, r - 0.15, lip, lip - 1.25);
      mass.block(grille, { base: 5.64, top: 5.67, tone: t.slate, roof: t.recess, edges: false });
    }
  }
}

// Plume steps down from the red brick Atlantic building to the low
// postal hall, then back up to the pale paired windows at Bank.
export function plumeRow(mass, glass, bricks, decks, { id, ring }) {
  if (id === 833942974) return atlanticBuilding(mass, glass, bricks, decks, ring);
  if (id === 407401973) return plumeCorner(mass, glass, bricks, decks, ring);
  const wall = [], tone = t.masonry[3];
  around(mass, hallOutline(ring, 2.56), ({ length: w, point, band }, i) => {
    wall.push(point(0));
    if (!i) return;
    if (i === 2) {
      const [a, b, c, d] = hallEntry(ring);
      wall.push(b, c);
      for (const [start, end] of [[a, b], [c, d]]) {
        const cheek = face(mass, start, end);
        lights(glass, cheek, 0, cheek.length, 0.29, 3.46, 1, t.bronze);
        cheek.band(0, cheek.length, 0, 0.29, 0.09, t.cornice);
      }
      const entry = face(mass, b, c), mid = entry.length / 2;
      lights(glass, entry, 0, entry.length, 0.03, 2.52, 2, t.bronze);
      doors(entry, mid, mid - 0.06, t.bronze, 2.52);
      lights(glass, entry, 0, entry.length, 2.61, 3.46, 2, t.bronze);
      return;
    }
    // The broad street windows sit back behind the masonry returns.
    // Only the high lights continue down the narrow service alley.
    const alley = i === 4, bays = alley ? 3 : i === 1 ? 3 : 4;
    const pier = alley ? 1.54 : 0.62, pitch = (w - pier) / bays;
    const sill = alley ? 2.18 : 0.49, depth = alley ? -0.24 : -0.48;
    const brick = (l, r) => brickFace(bricks, point(l), point(r), 3.46, tone, 0.22, { offset: l, rise: 0.22 });
    for (let j = 0; j <= bays; j++) {
      const start = j * pitch, l = start + pier, r = start + pitch;
      brick(start, l);
      band(start, l, 0, 0.22, 0.056, t.cornice);
      if (j === bays) break;
      const a = point(l, depth), b = point(r, depth);
      wall.push(point(l), a, b, point(r));
      brickFace(bricks, point(l), a, 3.46, tone, 0.22, { offset: l, rise: 0.22 });
      brickFace(bricks, b, point(r), 3.46, tone, 0.22, { offset: r + depth, rise: 0.22 });
      band(l, r, 0, sill - 0.12, -0.064, alley ? tone : t.slate, depth);
      if (alley) brickFace(bricks, point(l, -0.064), point(r, -0.064), sill - 0.12, tone);
      band(l, r, sill - 0.12, sill, 0.04, t.cornice, depth);
      const bay = face(mass, a, b);
      if (!alley) {
        lights(glass, bay, 0, bay.length, sill, 2.52, 3, t.bronze, j);
        bay.band(0, bay.length, 2.52, 2.61, 0.14, t.bronze);
      }
      lights(glass, bay, 0, bay.length, alley ? sill : 2.61, 3.46, 3, t.bronze, j);
    }
  });
  mass.block(wall, { top: 3.46, tone, edges: false });
  hallRoof(mass, bricks, decks, ring);
}
