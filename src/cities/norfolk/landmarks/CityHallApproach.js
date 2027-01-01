import { monticelloArcade } from './MonticelloArcade.js';
import { virginiaCorner } from './GranbyVirginia.js';
import { savoyBlock } from './GranbySavoy.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { bar, doors, fanlight } from './NorthTrim.js';

const { masonry, precast, lintel, cornice, roofs, slate, recess, silver, bronze, officeGlass } = FRONTAGE;

// Granby at City Hall. Use the developer's elevations for the three
// glazed bays, tall granite base and the two diamond grilles. Recess
// the entrance and all five risers inside the mapped building line.
const porticoDepth = 2.45;
function portico(mass, glass, front, pitch) {
  const l = 3 * pitch, r = 6 * pitch, mid = (l + r) / 2;
  const back = porticoDepth;
  const f = face(mass, front.point(l, -back), front.point(r, -back));
  for (let j = 0; j < 3; j++) {
    const a = j * pitch, x = a + pitch / 2;
    lights(glass, f, a + 0.48, a + pitch - 0.48, 0.8, 8.26, 4, silver, j);
    for (const y of [3.52, 4.77, 6.38]) f.band(a, a + pitch, y, y + 0.074, 0.125, silver);
    if (j === 1) {
      const raised = draw => (l, r, y, h, ...args) => draw(l, r, y + 0.8, h + 0.8, ...args);
      doors({ band: raised(f.band), panel: raised(f.panel) }, x, 1.58, silver, 2.48);
    } else for (const sign of [-1, 1]) {
      bar(mass, f, x, 7.73, x + sign * 1.2, 6.42, 0.096, 0.16, lintel);
      bar(mass, f, x, 5.11, x + sign * 1.2, 6.42, 0.096, 0.16, lintel);
    }
  }
  const { band } = front;
  for (const [a, b] of [[l, mid - 2.8], [mid + 2.8, r]]) {
    band(a, b, 0, 1.12, 0.16, FRONTAGE.tires, -back);
    band(a, b, 1.12, 1.24, 0.21, slate, -back);
  }
  for (let i = 0; i < 5; i++) {
    band(mid - 2.8, mid + 2.8, 0, 0.16 * (i + 1), -i * 0.32, slate, i < 4 ? -(i + 1) * 0.32 : -back);
  }
  for (let i = 0; i <= 3; i++) {
    const x = l + i * pitch;
    band(x - 0.64, x + 0.64, 0, 1.52, 0.22, FRONTAGE.tires, -back);
    band(x - 0.55, x + 0.55, 1.52, 4.01, 0.17, precast, -back);
    band(x - 0.55, x + 0.55, 4.01, 8.3, 0.49, lintel, -back);
  }
  band(l - 0.56, r + 0.56, 3.61, 4.01, 2.48, slate, -back);
  band(l - 0.56, r + 0.56, 4.01, 4.1, 2.54, silver, -back);
  band(l - 0.57, r + 0.57, 8.26, 9.51, 0.68, precast, -back);
  band(l - 0.72, r + 0.72, 9.51, 9.82, 0.84, lintel);
}

// The seven enclosed deck levels have shallower openings than the
// twelve floors above. Keep the vertical lights continuous across the
// upper spandrels, interrupted only by the two projecting string courses.
const shaftInset = 0.76;
function towerFace(glass, formwork, f, levels, bays, centre, attic = false) {
  const { length: w, point, panel, band } = f;
  const pitch = w / bays, left = (bays - centre) / 2;
  const bottom = levels[0], top = levels.at(-1);
  // The stone wings frame a single deep cut in the shaft. The glass
  // and spandrels use its back plane, the full-height fins bridge it.
  const depth = centre && !attic ? shaftInset : 0;
  const stone = (l, r) => brickFace(formwork, point(l), point(r), top, FRONTAGE.exchangeStone,
    bottom, { scale: 1.8, offset: l, rise: bottom });
  if (depth) {
    stone(0, left * pitch);
    stone(w - left * pitch, w);
  } else stone(0, w);
  for (let j = 0; j < bays; j++) {
    const a = j * pitch, b = a + pitch;
    const tall = j >= left && j < left + centre;
    const edge = !attic && (j === 0 || j === bays - 1);
    const gap = tall ? 0.57 : Math.min(1.03, pitch * 0.2);
    const inset = tall ? depth : 0;
    if (tall) panel(a, b, bottom, top - 0.4, slate, 0.035 - inset, officeGlass[0]);
    for (let k = 0; k < levels.length - 1; k++) {
      const deck = !attic && k < 7;
      const strip = tall && (attic || k >= 7);
      const sill = levels[k] + (strip ? 0.04 : deck ? 0.61 : 0.73);
      const head = levels[k + 1] - (strip ? 0.04 : deck ? 0.63 : 0.75);
      const l = a + gap, r = b - gap;
      // Split the reflective surface at the mullion. The paired lights
      // remain distinct when the narrow trim drops out at skyline range.
      const mid = (a + b) / 2;
      panel(l - 0.08, r + 0.08, sill - 0.06, head + 0.06, silver, 0.05 - inset);
      for (const [u, v] of [[l, mid - 0.055], [mid + 0.055, r]]) {
        glass.panel(point(u), point(v), sill, head, deck ? slate : officeGlass[j % 4],
          0.083 - inset, deck ? FRONTAGE.windows[0] : officeGlass[(j + 1) % 4]);
      }
      if (tall || attic || edge) panel(l, r, head - 0.66, head - 0.58, silver, 0.11 - inset);
      if (!strip) {
        band(l - 0.12, r + 0.12, sill - 0.16, sill, 0.18 - inset, lintel, -inset);
        panel(a, b, levels[k] + 0.15, levels[k] + 0.19, cornice, 0.04 - inset);
      }
    }
  }
  for (let j = 0; j <= bays; j++) {
    const x = j * pitch;
    const pier = centre > 0 && j >= left && j <= left + centre;
    const half = pier ? 0.54 : j === 1 || j === bays - 1 ? 0.6 : 0.32;
    band(Math.max(0, x - half), Math.min(w, x + half), bottom, top - 0.32,
      pier ? 0.4 : 0.09, lintel, pier ? -depth : 0);
  }
  if (!attic) for (const k of [7, 14]) {
    band(0, w, levels[k] - 0.21, levels[k] + 0.17, 0.62, lintel);
  }
  band(0, w, top - 0.54, top - 0.31, 0.41, cornice);
  band(-0.12, w + 0.12, top - 0.31, top + 0.13, 0.61, lintel, -0.24);
}

// The aerial shows four open ridge slots and re-entrant valleys, with
// flat corner decks outside the gables. Work back from each screen to
// the adjoining pitch. The two cuts meet even on the longer elevations.
// https://s3.us-east-2.amazonaws.com/media.myelisting.com/listings/8/214471/150granbystreetlease-0a3-aSp.pdf
function towerRoof(mass, decks, ring, base, top) {
  const faces = ring.map((p, i) => face(mass, p, ring[(i + 1) % 4]));
  const eave = base + 2.04, ridge = top - 0.44;
  const section = f => {
    const mid = f.length / 2;
    return { mid, span: mid - 5.15, flat: 3.86 };
  };
  roofSheets(decks, ring, base + 0.025, 0);
  faces.forEach((f, i) => {
    const { point, rect, band, panel, length: w } = f;
    const { mid, span, flat } = section(f);
    const next = section(faces[(i + 1) % 4]);
    const valley = next.mid - next.span, end = next.mid - next.flat;
    const screen = r => rect(mid - r, mid + r, 0.08, -1.06);
    mass.loft(screen(span), screen(span), base, eave, lintel);
    mass.loft(screen(span), screen(flat), eave, top, lintel, { cap: true });
    band(mid - flat, mid + flat, top - 0.19, top, 0.21, precast, -1.1);
    // Horizontal joints and panel divisions continue up the clipped rake.
    for (const y of [eave, eave + 2.15]) {
      const r = span - (span - flat) * (y - eave) / (top - eave);
      panel(mid - r, mid + r, y - 0.042, y, cornice, 0.1);
    }
    for (let j = -Math.floor(span / 3); j <= Math.floor(span / 3); j++) {
      const x = mid + j * 3;
      const h = top - (top - eave) * Math.max(0, Math.abs(j * 3) - flat) / (span - flat);
      panel(x - 0.022, x + 0.022, base, h - 0.2, cornice, 0.105);
    }
    for (const sign of [-1, 1]) {
      const foot = mid + sign * span, head = mid + sign * flat;
      bar(mass, f, foot, eave, head, top - 0.12, 0.21, 0.21, precast);
      const [l, r] = sign < 0 ? [0, foot] : [foot, w];
      band(l, r, base, base + 0.37, 0.05, lintel, -0.37);
      band(l + 0.26, r - 0.26, base + 0.03, base + 0.09, -0.47, recess, -1.38);
      // Sheet the two sides independently, leaving the middle open.
      // The first edge of each sheet runs along its low eave.
      const low = point(foot, -valley), high = point(head, -end);
      const toe = point(foot, -1), peak = point(head, -1);
      const plane = sign < 0 ? [low, toe, peak, high] : [toe, low, high, peak];
      roofSheets(decks, plane, eave, 0, 0.96, (ridge - eave) / (span - flat));
      const strip = (x, d) => rect(x - 0.065, x + 0.065, -1, -d);
      mass.loft(strip(foot, valley), strip(head, end), eave - 0.09, ridge - 0.09, slate);
      band(foot - 0.07, foot + 0.07, base, eave, -1, roofs[1], -valley);
      band(head - 0.11, head + 0.11, ridge - 0.16, ridge + 0.07, -1, silver, -end);
      for (let d = 1.5; d < end - 0.32; d += 0.62) {
        const k = Math.max(0, (d - valley) / (end - valley));
        const seam = x => rect(x - 0.023, x + 0.023, -d + 0.035, -d - 0.035);
        mass.loft(seam(foot + k * (head - foot)), seam(head),
          eave + k * (ridge - eave) + 0.025, ridge + 0.025, roofs[0], { cap: true });
      }
      band(head - 0.09, head + 0.09, base, ridge, -end / 2, slate, -end / 2 - 0.18);
    }
    // Low ventilation banks are visible through the breaks in the ridge.
    if (i % 2) {
      const width = flat - 0.82;
      for (const d of [2.1, 7.42]) {
        band(mid - width, mid + width, base, base + 3.65, -d, roofs[1], -d - 4.82);
        band(mid - width - 0.1, mid + width + 0.1, base + 3.65, base + 3.84, -d + 0.1, cornice, -d - 4.92);
        for (let k = 0; k < 6; k++) {
          const y = base + 0.56 + k * 0.46;
          band(mid - width + 0.27, mid + width - 0.27, y, y + 0.26, 0.07 - d, recess, -d);
        }
      }
      return;
    }
    const n = Math.floor((end - 1.6) / 3);
    for (let j = 0; j < n; j++) {
      const d = 1.65 + j * 3;
      band(mid - 3.18, mid + 3.18, base, base + 2.72, -d, roofs[1], -d - 2.76);
      for (const x of [mid - 1.53, mid + 1.53]) {
        const rim = r => Array.from({ length: 12 }, (_, k) => {
          const a = k * Math.PI / 6;
          return point(x + r * Math.cos(a), -d - 1.38 - r * Math.sin(a));
        });
        mass.block(rim(1.14), { base: base + 2.72, top: base + 3.06, tone: silver, roof: recess, edges: false });
        mass.block(rim(1.14), { base: base + 3.06, top: base + 3.28, tone: silver,
          holes: [rim(0.95).reverse()], edges: false });
      }
    }
  });
  const { mid, flat } = section(faces[0]), depth = faces[1].length / 2;
  const core = faces[0].rect(mid - flat, mid + flat, flat - depth, -depth - flat);
  mass.block(core, { base, top: ridge + 0.1, tone: roofs[1], edges: false });
  roofSheets(decks, core, ridge + 0.13, 0, 1.36);
}

function granbyTower(mass, glass, decks, formwork, { ring, top }) {
  const front = face(mass, ring[2], ring[3]), pitch = front.length / 9;
  const lobby = 9.1, shoulder = top - 15.4, attic = top - 7;
  // Both tiers of glass return behind the stone piers. Cut the base
  // itself back so the window heads cast shade down the deep jambs.
  const base = [];
  portico(mass, glass, front, pitch);
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    base.push(ring[i]);
    if (w < 3) {
      band(0, w, 0, 1.14, 0.18, FRONTAGE.tires);
      return;
    }
    const bays = i === 2 ? 9 : Math.round(w / 5);
    // The Plume walk runs closest at the east corner. Keep its granite
    // toe shallower than the projecting base on the Granby frontage.
    const toe = i === ring.length - 1 ? 0.09 : 0.18;
    const depth = 0.46;
    for (let j = 0; j < bays; j++) {
      const a = j * w / bays, b = (j + 1) * w / bays;
      if (i === 2 && j >= 3 && j <= 5) {
        if (j === 3) base.push(point(a), point(a, -porticoDepth), point(6 * pitch, -porticoDepth), point(6 * pitch));
        continue;
      }
      const l = a + 0.58, r = b - 0.58;
      const bay = face(mass, point(l, -depth), point(r, -depth));
      base.push(point(l), point(l, -depth), point(r, -depth), point(r));
      band(a, b, 0, 1.01, toe, FRONTAGE.tires, -depth);
      band(a, b, 1.01, 1.14, toe + 0.03, slate, -depth);
      lights(glass, bay, 0, r - l, 1.14, 5.02, 3, silver, j);
      lights(glass, bay, 0, r - l, 5.46, 8.31, 3, silver, j + 1);
      bay.band(0, r - l, 4.12, 4.21, 0.13, silver);
      band(l, r, 5.02, 5.46, -0.1, cornice, -depth);
      for (const [u, v] of [[a, l], [r, b]]) {
        brickFace(formwork, point(u), point(v), 8.31, FRONTAGE.exchangeStone, 1.14,
          { scale: 1.8, offset: u, rise: 1.14 });
      }
      band(a, b, 8.31, lobby, 0.24, lintel, -depth);
    }
  });
  mass.block(base, { top: lobby, tone: lintel, edges: false });

  const shaft = [...ring.slice(0, 6), ring[9], ring[10]];
  const levels = Array.from({ length: 18 }, (_, k) => k <= 7
    ? lobby + 3 * k : lobby + 21 + (shoulder - lobby - 21) * (k - 7) / 10);
  const outline = [];
  around(mass, shaft, (f, i) => {
    outline.push(shaft[i]);
    if (f.length < 3) return;
    const bays = f.length < 5 ? 1 : f.length > 50 ? 11 : 9;
    const centre = bays === 1 ? 0 : bays - 6;
    if (centre) {
      const l = 3 * f.length / bays, r = f.length - l;
      outline.push(f.point(l), f.point(l, -shaftInset), f.point(r, -shaftInset), f.point(r));
    }
    towerFace(glass, formwork, f, levels, bays, centre);
  });
  mass.block(outline, { base: lobby, top: shoulder, tone: lintel, roof: roofs[1], soffit: true, edges: false });
  roofSheets(decks, outline, shoulder + 0.02, 2);

  // Omit a bay at either end of each elevation. The projecting gallery
  // stops a floor below the gable, with a recessed row of paired lights
  // looking out over its roof and a glazed return at each end.
  const upper = front.rect(4.16, front.length - 4.16, -1.75, -44.65);
  mass.block(upper, { base: shoulder, top: attic, tone: lintel, roof: roofs[1], edges: false });
  around(mass, upper, (f, i) => {
    const centre = i % 2 ? 5 : 3, bays = centre + 4;
    const span = f.length / bays, l = span * 2, r = f.length - l;
    const out = i % 2 ? 3.58 : 1.56, ledge = shoulder + 4.42;
    const gallery = f.rect(l, r, out, -0.03);
    mass.block(gallery, { base: shoulder, top: ledge, tone: lintel, edges: false });
    const screen = face(mass, gallery[0], gallery[1]);
    towerFace(glass, formwork, screen, [shoulder, ledge], centre, centre, true);
    for (const [a, b] of [[f.point(l), gallery[0]], [gallery[1], f.point(r)]]) {
      const cheek = face(mass, a, b);
      lights(glass, cheek, 0.24, out - 0.24, shoulder + 0.46, ledge - 0.52, i % 2 ? 2 : 1, silver);
    }
    roofSheets(decks, gallery, ledge + 0.035, 0);
    for (const x of [0, r]) {
      const side = face(mass, f.point(x), f.point(x + l));
      towerFace(glass, formwork, side, [shoulder, ledge, attic], 2, 0, true);
    }
    towerFace(glass, formwork, face(mass, f.point(l), f.point(r)), [ledge, attic], centre, 0, true);
  });
  towerRoof(mass, decks, upper, attic, top);
}

// West of Granby, keep the open light courts between the three Plume
// wings. The street elevations have a taller first storey than the courts.
const row = new Map([
  // upper storeys, brick, bay counts on public faces
  [613609601, [6, masonry[1], { 9: 6, 13: 6 }]],
  [613609604, [7, masonry[0], { 0: 9 }]],
]);

function historicFront(mass, glass, formwork, f, bays, base, top, floors, arches) {
  const { length: w, band, point } = f;
  const pitch = (w - 1.12) / bays, rise = (top - 0.9 - base) / floors;
  brickFace(formwork, point(0), point(w), base, precast, 0, { scale: 1.2 });
  const shops = Math.ceil(bays / 1.5), span = (w - 1.12) / shops;
  for (let j = 0; j < shops; j++) {
    const x = 0.56 + (j + 0.5) * span, r = span * 0.36;
    const door = j === Math.floor(shops / 2);
    const head = base - 0.53 - (arches ? r : 0);
    if (arches) {
      // Stop the semicircles at the spring line to leave the glazing clear.
      for (const [radius, depth, tone] of [[r + 0.13, 0.09, lintel], [r, 0.12, FRONTAGE.windows[0]]]) {
        let cut = f.rect(x - radius, x + radius, depth, 0), y = head;
        for (let k = 1; k <= 8; k++) {
          const theta = k * Math.PI / 16, half = Math.max(0.005, radius * Math.cos(theta));
          const next = f.rect(x - half, x + half, depth, 0), h = head + radius * Math.sin(theta);
          mass.loft(cut, next, y, h, tone);
          cut = next;
          y = h;
        }
      }
      fanlight(mass, f, x, head, r, bronze, 0.16);
    }
    lights(glass, f, x - r, x + r, door ? 0.04 : 0.69, head, 2, bronze, j);
    band(x - r, x + r, 2.48, 2.61, 0.132, bronze);
    if (door) doors(f, x, r, bronze);
    else band(x - r - 0.1, x + r + 0.1, 0.53, 0.69, 0.17, cornice);
  }
  band(0, w, base - 0.33, base, 0.39, lintel);
  for (let j = 0; j < bays; j++) {
    const x = 0.56 + (j + 0.5) * pitch;
    const width = Math.min(1.36, pitch * 0.56);
    for (let k = 0; k < floors; k++) {
      const y = base + k * rise + 0.55;
      sash(glass, f, x, width, y, y + rise - 1, j + 3 * k);
      band(x - width * 0.61, x + width * 0.61, y - 0.16, y, 0.21, lintel);
    }
  }
  const quoins = [0, w - 0.56];
  if (arches && bays === 9) quoins.push(0.28 + 3 * pitch, 0.28 + 6 * pitch);
  for (const x of quoins) {
    band(x, x + 0.56, base, top - 0.7, 0.18, cornice);
    for (let k = 0; k < floors * 3; k++) {
      const y = base + k * rise / 3;
      band(x, x + 0.56, y, y + rise * 0.19, 0.24, precast);
    }
  }
  if (floors > 2) band(0, w, top - rise - 1, top - rise - 0.74, 0.35, precast);
  band(0, w, top - 0.86, top - 0.57, 0.28, cornice);
  band(-0.25, w + 0.25, top - 0.57, top - 0.21, 0.68, lintel);
  band(-0.12, w + 0.12, top - 0.21, top + 0.34, 0.38, precast, -0.2);
}

function historicBlock(mass, bricks, glass, decks, formwork, { ring, id, top }) {
  const [floors, tone, fronts] = row.get(id);
  const arches = id === 613609601;
  if (arches) ring = virginiaCorner(mass, bricks, glass, decks, formwork, ring, top);
  const base = arches ? 5.6 : floors === 2 ? 4.1 : 4.8;
  mass.block(ring, { top, tone, roof: roofs[1], edges: false });
  roofSheets(decks, ring, top + 0.02, 0);
  around(mass, ring, (f, i) => {
    const { length: w, point, band } = f;
    if (arches && (i === 4 || i === 5)) return;
    brickFace(bricks, point(0), point(w), top, tone, fronts[i] ? base : 0);
    if (fronts[i]) {
      historicFront(mass, glass, formwork, f, fronts[i], base, top, floors, arches);
      return;
    }
    band(0, w, top - 0.18, top + 0.21, 0.12, cornice, -0.24);
    if (w < 5) return;
    const count = Math.floor(w / 3.4), dy = (top - base - 0.9) / floors;
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * w / count;
      for (let k = 0; k < floors; k++) {
        const y = base + k * dy;
        lights(glass, f, x - 0.53, x + 0.53, y + 0.62, y + dy - 0.51, 1, bronze, k + j);
      }
    }
  });
  // Stair heads behind the street cornices, clear of each open court.
  if (!arches) {
    const f = face(mass, ring[0], ring[1]);
    mass.block(f.rect(3, 9, -3, -7), { base: top, top: top + 2.63, tone: cornice, roof: roofs[1] });
    mass.block(f.rect(2.8, 9.2, -2.8, -7.2), { base: top + 2.63, top: top + 2.97, tone: lintel });
  }
}

// The lower commercial ranges east of the tower. Turn the brick piers
// down the side streets and step the roof back behind the corner parapets.
function plumeRange(mass, bricks, glass, decks, { ring, top }) {
  const tone = masonry[0];
  mass.block(ring, { top, tone, roof: roofs[1], edges: false });
  roofSheets(decks, ring, top + 0.02, 0);
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    if (i === 6) return;
    brickFace(bricks, point(0), point(w), top, tone);
    const n = Math.max(1, Math.round(w / 5.4)), pitch = w / n;
    const street = i === 5 || i === 8;
    for (let j = 0; j < n; j++) {
      const a = j * pitch, b = a + pitch;
      const end = j === 0 || j === n - 1;
      const cap = top + (end && street ? 1.08 : 0.32);
      const entry = street && j === Math.floor(n / 2);
      lights(glass, f, a + 0.48, b - 0.48, entry ? 0.03 : 0.64, 3.98, 4, bronze, j);
      if (entry) {
        doors(f, (a + b) / 2, 1.12, bronze);
        band(a, b, 3.05, 3.38, 1.82, slate);
      }
      for (let k = 0; k < 2; k++) {
        const rise = (top - 5.2) / 2, y = 4.88 + k * rise;
        lights(glass, f, a + 0.64, b - 0.64, y, y + rise - 0.95, 3, slate, j + k);
        band(a + 0.51, b - 0.51, y - 0.22, y, 0.19, precast);
      }
      if (end && street) band(a, b, top, cap - 0.32, 0.11, tone, -0.56);
      band(a, b, cap - 0.32, cap, 0.33, lintel, -0.61);
      band(a, a + 0.41, 0, cap - 0.28, 0.18, tone);
    }
    band(0, w, 3.98, 4.36, 0.36, precast);
  });
  const f = face(mass, ring[8], ring[9]);
  mass.block(f.rect(7, 24, -6, -16), { base: top, top: top + 2.64, tone: cornice, roof: roofs[1] });
  mass.block(f.rect(6.8, 24.2, -5.8, -16.2), { base: top + 2.64, top: top + 2.9, tone: slate });
}

// Atlantic at Plume. Cut the entrance back inside the acute corner
// and turn the shop windows onto both streets. The stepped service
// wall at the rear follows the individual jogs in the lot.
function atlanticCorner(mass, bricks, glass, decks, { ring, top }) {
  const [a, corner, b] = ring;
  const east = face(mass, corner, a), south = face(mass, corner, b);
  const walls = [a, east.point(2.55), south.point(2.55), ...ring.slice(2)];
  mass.block(walls, { top, tone: masonry[0], roof: roofs[1], edges: false });
  roofSheets(decks, walls, top + 0.02, 0);
  around(mass, walls, (f, i) => {
    const { length: w, band, point } = f;
    const street = i <= 2, entry = i === 1;
    const cap = top + (entry ? 1.35 : street ? 0.64 : 0.19);
    const tone = street ? masonry[3] : masonry[0];
    brickFace(bricks, point(0), point(w), top, tone);
    band(0, w, top, cap, 0.035, tone, -0.38);
    band(-0.06, w + 0.06, cap, cap + 0.14, 0.16, lintel, -0.48);
    if (w < 2.5) return;
    if (street) {
      band(0, w, 3.68, 4.13, 0.16, precast);
      band(-0.1, w + 0.1, 4.13, 4.29, 0.35, lintel);
      band(-0.1, w + 0.1, top - 0.53, top - 0.22, 0.27, cornice);
      band(-0.22, w + 0.22, top - 0.22, top, 0.49, lintel);
    }
    const n = entry ? 1 : Math.max(1, Math.round(w / 4.4));
    const pitch = w / n;
    for (let j = 0; j < n; j++) {
      const l = j * pitch, r = l + pitch, x = (l + r) / 2;
      if (street) {
        lights(glass, f, l + 0.32, r - 0.32, entry ? 0.06 : 0.52, 3.68, entry ? 2 : 4, bronze, j);
        if (entry) {
          doors(f, x, 1.02, bronze);
          band(l, r, 3.01, 3.22, 1.21, slate);
        } else band(l, r, 0, 0.52, 0.12, cornice);
        for (const u of [l, r - 0.32]) band(u, u + 0.32, 0, 3.68, 0.16, precast);
        band(l + 0.32, r - 0.32, 2.73, 2.83, 0.13, bronze);
      }
      for (let k = 0; k < 2; k++) {
        const y = 4.79 + k * (top - 4.29) / 2;
        for (const dx of street && !entry ? [-0.79, 0.79] : [0]) {
          sash(glass, f, x + dx, 1.22, y, y + 2.24, i + j + k);
        }
        const h = street && !entry ? 1.58 : 0.84;
        band(x - h, x + h, y - 0.15, y, 0.21, lintel);
        band(x - h, x + h, y + 2.34, y + 2.51, 0.14, precast);
      }
    }
  });
  const back = face(mass, ring[7], ring[8]);
  mass.block(back.rect(3, 9, -0.8, -4.2), { base: top, top: top + 2.08, tone: masonry[0] });
  mass.block(back.rect(2.85, 9.15, -0.65, -4.35), { base: top + 2.08, top: top + 2.28, tone: slate });
}

export function cityHallApproach(mass, b, bricks, glass, decks, formwork) {
  if (b.id === 407401854) granbyTower(mass, glass, decks, formwork, b);
  else if (b.id === 407401699) atlanticCorner(mass, bricks, glass, decks, b);
  else if (b.id === 613609605 || b.id === 613609606) savoyBlock(mass, bricks, glass, decks, b);
  else if (row.has(b.id)) historicBlock(mass, bricks, glass, decks, formwork, b);
  else if (b.id === 407403026) monticelloArcade(mass, bricks, glass, decks, formwork, b);
  else if (b.id === 1417436128) plumeRange(mass, bricks, glass, decks, b);
  else return false;
  return true;
}
