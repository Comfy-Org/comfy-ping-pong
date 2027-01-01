import { Color, Float32BufferAttribute, Path, Shape, ShapeGeometry, Vector2 } from 'three';
import { plan } from '../plan.js';
import { FRONTAGE } from '../materials.js';
import { arch, deckLevel, rampCuts } from './MacArthur.js';
import { around, brickFace, canopy, face, lights } from './StreetFront.js';
import { doors } from './NorthTrim.js';

const { masonry, roofs, precast, lintel, cornice, bronze, slate, silver, recess, tires, patina } = FRONTAGE;

// Cast each level right out to the stepped fascia, cutting the actual
// ramp void out of the wearing surface. Keep the pour lines parallel
// to the traffic lanes as the two halves change bearing.
export function deckSurface(formwork, outline, holes, aisle, y) {
  const loop = points => points.map(([x, z]) => new Vector2(x, -z));
  const shape = new Shape(loop(outline));
  shape.holes = holes.map(hole => new Path(loop(hole)));
  const slab = new ShapeGeometry(shape).rotateX(-Math.PI / 2);
  const { position, uv } = slab.attributes;
  const [x, z] = aisle.point(0), [u, v] = aisle.point(1);
  const tone = new Color(silver).lerp(new Color(lintel), 0.22);
  const colors = new Float32BufferAttribute(new Float32Array(position.count * 3), 3);
  for (let i = 0; i < position.count; i++) {
    colors.setXYZ(i, tone.r, tone.g, tone.b);
    const a = position.getX(i) - x, b = position.getZ(i) - z;
    uv.setXY(i, (a * (u - x) + b * (v - z)) / 32, (a * (v - z) - b * (u - x)) / 16);
  }
  slab.setAttribute('color', colors);
  formwork.add(slab, 0, y + 0.016, 0);
}

// Keep the cross aisles open at both ends of each ramp.
function stalls(f, top, start, count, depths) {
  for (const d of depths) {
    for (let i = 0; i <= count; i++) {
      const t = start + 2.72 * i;
      f.band(t, t + 0.12, top, top + 0.052, -d, lintel, -d - 4.94);
    }
  }
}

// The two brick towers on City Hall share a deeply set square light.
// A pale outer row of panes borders the darker centre. The mullions
// sit inside the stone opening, clear of the face of the brickwork.
function towerLight(glass, { band, point, panel }, x, half, sill, head) {
  const l = x - half, r = x + half, pitch = 2 * half / 9;
  band(l - 0.42, l, sill, head, 0.54, lintel, -0.54);
  band(r, r + 0.42, sill, head, 0.54, lintel, -0.54);
  band(l - 0.42, r + 0.42, sill - 0.22, sill, 0.61, cornice, -0.54);
  band(l - 0.42, r + 0.42, head, head + 0.32, 0.56, lintel, -0.54);
  panel(l, r, sill, head, slate, -0.31);
  for (let i = 0; i < 9; i++) {
    const a = l + i * pitch;
    for (let j = 0; j < 9; j++) {
      const y = sill + j * pitch;
      const edge = !i || !j || i === 8 || j === 8;
      glass.panel(point(a + 0.027), point(a + pitch - 0.027), y + 0.027, y + pitch - 0.027,
        edge ? FRONTAGE.sky : FRONTAGE.windows[1], -0.28, edge ? silver : FRONTAGE.sky);
    }
  }
  for (const t of [l + pitch, r - pitch]) band(t - 0.045, t + 0.045, sill, head, -0.14, patina, -0.31);
}

// A stone gable on the public face, a folded metal roof behind it.
// Pull the far end of the ridge inwards on the long Court pavilion.
function towerRoof(mass, { rect, band }, x, half, depth, top, hip) {
  const eave = half + 0.46, y = top + 0.24, rise = eave * 0.51;
  band(x - half - 0.26, x + half + 0.26, top - 0.68, top, 0.75, precast, -depth - 0.26);
  band(x - eave, x + eave, top, y, 0.98, lintel, -depth - 0.46);
  const section = t => rect(x - t, x + t, 0.44, -depth - 0.46 + hip * (1 - t / eave));
  mass.loft(section(eave), section(0.06), y, y + rise, patina, { cap: true });
  // Carry the seams up to the ridge, shortening the last runs over
  // the hip. Each one ends on the diagonal fold of the roof.
  const run = depth + 0.9, count = Math.ceil(run / 1.35);
  for (let i = 1; i < count; i++) {
    const d = i * run / count, t = hip ? Math.min(1, (run - d) / hip) : 1;
    for (const sign of [-1, 1]) {
      const seam = r => rect(x + sign * r - 0.054, x + sign * r + 0.054, 0.49 - d, 0.39 - d);
      mass.loft(seam(eave), seam(eave + (0.06 - eave) * t), y + 0.024, y + rise * t + 0.024, slate, { cap: true });
    }
  }
  band(x - 0.12, x + 0.12, y + rise, y + rise + 0.13, 0.51, silver, -depth - 0.46 + hip);
  const stone = d => rect(x - d, x + d, 0.57, 0.38);
  mass.loft(stone(eave), stone(0.06), y, y + rise, precast, { cap: true });
  for (const side of [-1, 1]) {
    for (const [inset, width, out, tone] of [[0, 0.19, 1, lintel], [0.53, 0.085, 0.72, cornice]]) {
      const rake = t => rect(x + side * t - width, x + side * t + width, out, 0.48);
      mass.loft(rake(eave - inset), rake(0), y, y + rise * (1 - inset / eave), tone, { cap: true });
    }
  }
}

// Set the piers forward of the screen. Leave a full-depth opening
// through the outer wall for the glazing and its recessed lower panel.
function pavilion(mass, bricks, glass, f, x, half, depth, base, top, court = false) {
  const { point, band } = f;
  const span = court ? 3.22 : 3.04;
  const head = top - 2.24, sill = head - 2 * span;
  const left = x - half, right = x + half;
  const shell = [point(left, 0.39), point(x - span, 0.39), point(x - span, -0.57),
    point(x + span, -0.57), point(x + span, 0.39), point(right, 0.39),
    point(right, -depth), point(left, -depth)];
  mass.block(shell, { base, top: top - 0.68, tone: masonry[0], edges: false, soffit: true });
  around(mass, shell, (wall, i) => {
    if (i === 1 || i === 2 || i === 3) return;
    brickFace(bricks, wall.point(0), wall.point(wall.length), top - 0.68, masonry[0], base,
      { rise: base });
  });
  towerLight(glass, f, x, span, sill, head);
  band(x - span - 0.42, x + span + 0.42, head + 0.32, top - 0.68, 0.52, precast, -0.57);
  band(x - span - 0.42, x + span + 0.42, base, sill - 0.22, 0.34, lintel, -0.57);
  for (const u of [x - span - 0.42, x + span]) band(u, u + 0.42, base, sill, 0.54, precast);
  band(left, right, top - 1.15, top - 0.96, 0.66, cornice);
  band(x - span - 0.58, x + span + 0.58, top - 1.46, top - 1.18, 0.75, lintel);
  band(x - span - 0.67, x + span + 0.67, top - 1.18, top - 0.96, 0.88, precast);
  towerRoof(mass, f, x, half, depth, top, court ? 5.38 : 0);
}

// At Bank the approach is oblique to the arch. Continue its final
// tangent into the opening, easing the lanes parallel to the deck.
// The public walk and the splayed apron end at the survey line.
function bankPassage(mass, f, depth) {
  const { band, point } = f, axis = f.length / 2;
  const { pts } = plan.roads.find(r => r.id === 834863889);
  const [x, z] = pts.at(-1), [u, v] = pts.at(-2);
  const tangent = point(axis + 1), origin = point(axis);
  const dx = tangent[0] - origin[0], dz = tangent[1] - origin[1];
  const skew = ((u - x) * dx + (v - z) * dz) / ((u - x) * dz - (v - z) * dx);
  const half = 3.8;
  const centre = t => axis - skew * t * (1 - t / (2 * depth));
  const width = t => half - 0.64 * Math.sin(t * Math.PI / (2 * depth));
  const at = (t, side, offset = 0) => point(centre(t) + side * (width(t) + offset), -t);
  const n = 8;
  const edge = side => Array.from({ length: n + 1 }, (_, j) => at(j * depth / n, side));
  const road = [...edge(1), ...edge(-1).reverse()];
  mass.block(road, { top: 0.026, tone: slate, roof: roofs[1], edges: false });
  for (const side of [-1, 1]) {
    const front = axis + side * half;
    const outer = side < 0 ? 0 : f.length;
    const wall = [point(outer), point(outer, -depth), ...edge(side).reverse()];
    if (side < 0) wall.reverse();
    mass.block(wall, { top: 4.55, tone: slate, edges: false });
    band(Math.min(front, outer), Math.max(front, outer), 0, 4.55, 0.14, lintel, -0.34);
    // Chamfer the edge and drop it to the drive at the walk.
    for (let i = 0; i < n; i++) {
      const a = i * depth / n, b = (i + 1) * depth / n;
      const curb = (start, bevel) => {
        const strip = [at(start, side, -0.29 + bevel), at(b, side, -0.29 + bevel),
          at(b, side, 0.025), at(start, side, 0.025)];
        return side < 0 ? strip : strip.reverse();
      };
      mass.loft(curb(a, 0), curb(i === 0 ? 0.64 : a, 0.046), 0.026, 0.19, precast, { cap: true });
    }
  }
}

// A low limestone arch across the drive with two narrow returns.
// Step the flanking brick shoulders back before the square light.
function bankGate(mass, bricks, glass, f, deck, formwork) {
  const { point, length: w, band, rect } = f;
  const x = 7.6, half = 5.66;
  passage(mass, face(mass, point(x - 4.5), point(x + 4.5)), 10, true);
  const plan = [point(0), point(x - half), point(x - half, -1), point(x + half, -1),
    point(x + half), point(w), point(w - 3.48, -10), point(0, -10)];
  mass.block(plan, { base: 4.55, top: deck + 0.65, tone: cornice, roof: roofs[0], edges: false });
  for (const [l, r] of [[0, x - 4.5], [x + 4.5, w]]) {
    const depth = l ? 3.48 : 0;
    mass.block([point(l), point(r), point(r - depth, -10), point(l, -10)],
      { top: 4.55, tone: precast, edges: false });
    const door = l ? l + 1.69 : r - 1.69;
    lights(glass, f, door - 0.98, door + 0.98, 0.03, 3.12, 2, bronze);
    band(door - 1.08, door + 1.08, 3.12, 3.56, 0.32, bronze);
    brickFace(formwork, point(l), point(r), deck + 0.65, precast, 5.55, { scale: 2.4 });
  }
  band(0, w, 4.55, 5.37, 0.45, lintel, -1);
  band(0, w, 5.37, 5.55, 0.56, cornice, -1);
  for (const [l, r] of [[0, x - half], [x + half, w]]) {
    band(l, r, deck + 0.65, deck + 1.04, 0.56, lintel, -0.45);
  }
  for (const side of [-1, 1]) {
    const jamb = x + side * half;
    const shoulder = d => rect(Math.min(jamb, jamb + side * d), Math.max(jamb, jamb + side * d), 0.39, -1.52);
    const width = 1.46;
    mass.block(shoulder(width), { base: 5.55, top: 8.27, tone: masonry[0], edges: false });
    const a = side < 0 ? jamb - width : jamb;
    brickFace(bricks, point(a, 0.39), point(a + width, 0.39), 8.27, masonry[0], 5.55, { rise: 5.55 });
    mass.loft(shoulder(width), shoulder(0.32), 8.27, 9.12, masonry[0], { cap: true });
    mass.loft(shoulder(0.32), shoulder(0.02), 9.12, 9.68, masonry[0], { cap: true });
  }
  pavilion(mass, bricks, glass, f, x, half, 8.65, 5.55, deck + 2.36);
}

// The recessed doors face the through walk. Keep the jambs on the
// surveyed wall and the projecting stonework above the clear passage.
function courtTower(mass, bricks, glass, f, deck, high) {
  const { length: w, point, band } = f;
  const x = w / 2, depth = 17.2, half = 3.37;
  const pocket = face(mass, point(x - half, -0.86), point(x + half, -0.86));
  band(0, w, 0, 4.56, -0.86, recess, -depth);
  for (const a of [0, x + half]) {
    band(a, a + x - half, 0, 4.56, 0, masonry[0], -0.86);
    brickFace(bricks, point(a), point(a + x - half), 4.56, masonry[0]);
  }
  lights(glass, pocket, 0, 2 * half, 0.02, 4.56, 4, bronze);
  doors(pocket, half, half / 2, bronze, 2.76);
  band(x - half, x + half, 0, 0.025, 0, precast, -0.86);
  band(0, w, 4.56, 5.12, 0.72, precast, -depth);
  pavilion(mass, bricks, glass, f, x, x, depth, 5.12, high, true);
  const rear = face(mass, point(w, -depth), point(0, -depth));
  lights(glass, rear, x - 1.47, x + 1.47, deck, deck + 2.82, 2, bronze);
}

const screenBack = -1.56;

// The City Hall display windows sit behind pale ashlar piers on
// dark plinths. The projecting green awnings have open undersides.
// https://hberry86.wordpress.com/case-studies/macarthur-center/macarthur-center-parking/
function displayBay(mass, glass, f, l, r, seed) {
  const { point, rect, band } = f;
  const back = -0.72, width = r - l;
  const pane = face(mass, point(l, back), point(r, back));
  band(l, r, 0, 0.67, -0.19, lintel, screenBack);
  band(l, r, 0.67, 0.77, -0.13, patina, screenBack);
  band(l, r, 0.77, 4.46, back, tires, screenBack);
  lights(glass, pane, 0, width, 0.77, 3.28, 5, patina, seed);
  lights(glass, pane, 0, width, 3.28, 4.22, 5, slate, seed + 1);
  band(l, r, 3.22, 3.34, back + 0.16, patina, back);
  for (let j = 0; j <= 5; j++) {
    const x = l + width * j / 5;
    band(x - 0.041, x + 0.041, 0.77, 4.26, back + 0.14, patina, back);
  }
  // Only the sloping skin spans the trusses. Bring the valance down
  // in front of them, clear of the continuous brick walk.
  const edge = 2.08;
  const fold = d => rect(l - 0.1, r + 0.1, d, d - 0.088);
  mass.loft(fold(edge), fold(0.05), 3.34, 4.44, patina, { cap: true, soffit: true });
  band(l - 0.1, r + 0.1, 3.09, 3.35, edge, patina, edge - 0.09);
  band(l - 0.1, r + 0.1, 3.09, 3.14, edge - 0.08, slate, edge - 0.19);
  for (const x of [l + 0.08, (l + r) / 2, r - 0.08]) {
    const bar = d => rect(x - 0.042, x + 0.042, d, d - 0.09);
    band(x - 0.042, x + 0.042, 3.24, 3.32, edge - 0.09, slate, back - 0.01);
    mass.loft(bar(edge - 0.11), bar(-0.06), 3.32, 4.42, slate, { soffit: true });
    mass.loft(bar(-0.03), bar(1.26), 3.32, 3.73, slate);
  }
}

// The two end pairs sit forward of the long central screen. Give
// the parapet real thickness and carry the setback around the ends
// of the cornice so the return is visible from the two towers.
function cityGallery(mass, glass, formwork, f, top) {
  const { length: w, point, band, rect, panel } = f;
  const count = Math.round(w / 8.65), pier = 0.94, pitch = (w - pier) / count;
  const back = screenBack;
  band(0, w, 4.38, 5.08, 0.42, lintel, back);
  band(0, w, 5.08, 5.25, 0.49, cornice, back);
  band(0, w, 5.25, 5.56, 0.59, lintel, back);

  for (let j = 0; j <= count; j++) {
    const a = j * pitch, b = a + pier;
    const end = j <= 2 || j >= count - 2;
    const projection = end ? 0.64 : 0.41, head = top + (end ? 0.91 : 0.49);
    // Return the joints into each display recess. The heads widen
    // above the awnings, leaving the foot on the surveyed wall.
    band(a, b, 0, 0.84, 0.19, bronze, back);
    band(a + 0.025, b - 0.025, 0.84, 4.4, 0.075, cornice, back);
    for (let k = 0; k < 5; k++) {
      const y = 0.84 + 0.71 * k;
      band(a, b, y, y + 0.684, 0.15, lintel, -0.79);
    }
    band(a, b, 5.56, head - 0.83, projection, lintel, back);
    band(a - 0.08, b + 0.08, 7.04, 7.42, projection + 0.09, precast, back);
    mass.loft(rect(a, b, projection, back), rect(a - 0.17, b + 0.17, projection + 0.21, back),
      head - 1.24, head - 0.83, precast);
    if (j === count) break;

    const l = b, r = a + pitch, mid = (l + r) / 2;
    displayBay(mass, glass, f, l, r, j);
    const wing = j < 2 || j >= count - 2;
    const d = wing ? -0.24 : -0.83;
    const cap = top + (wing ? 0.91 : 0.49);
    const rise = (cap - 0.83 - 7.42) / 6;

    // The slots are open down to the recessed wall. Keep the rail
    // behind the piers and let the sill project past the lower edge.
    band(l, r, 5.56, 5.79, 0.31, lintel, back);
    for (let k = 0; k < 20; k++) {
      const x = l + (k + 0.5) * (r - l) / 20;
      band(x - 0.081, x + 0.081, 5.79, 7.04, 0.13, precast, -0.2);
    }
    band(l, r, 7.04, 7.42, 0.44, lintel, back);
    band(l, r, 7.42, cap - 0.83, d - 0.09, cornice, back);
    // A pale, divided field with two files of green inset squares.
    // Recess the joints and return the stone around the centre rib.
    for (const x of [l, mid - 0.18, r - 0.36]) {
      band(x, x + 0.36, 7.42, cap - 0.83, d + 0.19, lintel, d - 0.12);
    }
    for (let k = 0; k < 6; k++) {
      const y = 7.42 + k * rise;
      band(l, r, y + 0.022, y + rise - 0.022, d, lintel, d - 0.11);
      brickFace(formwork, point(l, d), point(r, d), y + rise - 0.022, FRONTAGE.exchangeStone,
        y + 0.022, { scale: 2.4, rise: y + 0.022, offset: l });
      for (const x of [l + 1.78, r - 1.78]) {
        const cy = y + rise / 2;
        panel(x - 0.235, x + 0.235, cy - 0.235, cy + 0.235, cornice, d + 0.048, lintel);
        panel(x - 0.155, x + 0.155, cy - 0.155, cy + 0.155, patina, d + 0.063, slate);
      }
    }
  }
  for (const [l, r, wing] of [[0, 2 * pitch + pier, true], [2 * pitch + pier, w - 2 * pitch - pier, false],
    [w - 2 * pitch - pier, w, true]]) {
    const h = top + (wing ? 0.91 : 0.49), out = wing ? 0.95 : 0.68;
    band(l, r, h - 0.83, h - 0.43, out - 0.13, lintel, back);
    mass.loft(rect(l, r, out - 0.13, back), rect(l, r, out + 0.18, back), h - 0.43, h - 0.13, precast);
    band(l, r, h - 0.13, h + 0.14, out + 0.22, lintel, back - 0.12);
    band(l, r, h + 0.14, h + 0.22, out + 0.24, silver, back - 0.16);
  }
}

// Shorter screen on the return beside the Talbot drive.
function gallery(mass, glass, formwork, f, top) {
  const { length: w, point, band, panel } = f;
  const bays = Math.round(w / 8.65), span = (w - 0.94) / bays;
  band(0, w, 0, top + 0.82, 0, precast, -0.46);
  band(0, w, 4.44, 5.14, 0.46, lintel);
  band(0, w, 5.14, 5.43, 0.56, cornice);
  for (let j = 0; j <= bays; j++) {
    const a = j * span;
    band(a, a + 0.94, 0, 4.44, 0.17, lintel);
    band(a, a + 0.94, 0, 0.95, 0.2, bronze);
    band(a, a + 0.94, 5.42, top + 0.56, 0.61, lintel);
    band(a - 0.17, a + 1.11, top - 0.86, top - 0.37, 0.84, precast);
    if (j === bays) break;
    const l = a + 0.94, r = a + span;
    lights(glass, f, l, r, 0.66, 3.99, 5, bronze, j);
    band(l, r, 0, 0.68, 0.13, precast);
    band(l, r, 0.65, 0.78, 0.18, patina);
    canopy(mass, f, l - 0.23, r + 0.23, 3.37, 4.41, 1.85, patina);
    band(l, r, 5.4, 5.63, 0.38, lintel);
    brickFace(formwork, point(l), point(r), top, precast, 5.42, { scale: 2.4 });
    for (let k = 0; k < 10; k++) {
      const x = l + k * (r - l) / 10;
      panel(x + 0.09, x + (r - l) / 10 - 0.09, 5.81, 6.54, recess, 0.06, cornice);
    }
    for (let k = 0; k < 2; k++) {
      const x = l + k * (r - l) / 2;
      band(x + 0.22, x + (r - l) / 2 - 0.22, 6.89, top - 0.95, 0.18, cornice);
      panel(x + 0.33, x + (r - l) / 2 - 0.33, 7.03, top - 1.12, precast, 0.19, lintel);
    }
  }
  band(0, w, top - 0.37, top + 0.55, 0.75, precast, -0.56);
  band(0, w, top + 0.55, top + 0.94, 1.06, lintel, -0.69);
}

// The crossing stays at grade. Recess the back wall and beams so
// the driveway runs into shadow instead of meeting a painted door.
function passage(mass, f, depth, bank = false) {
  const { band, length: w } = f;
  band(0, w, 0, 4.3, 0.02 - depth, tires, -depth - 0.08);
  if (bank) bankPassage(mass, f, depth);
  else {
    band(0, w, 0, 0.026, 0, roofs[1], -depth);
    for (const x of [0, w - 0.7]) {
      band(x, x + 0.7, 0, 4.3, 0.1, slate, -depth);
      band(x, x + 0.7, 0, 4.3, 0.14, lintel, -0.32);
    }
  }
  for (const t of [0.84, depth / 2, depth - 0.3]) {
    band(0, w, 3.79, 4.31, -t, slate, -t - 0.26);
    band(w / 2 - 1.1, w / 2 + 1.1, 3.72, 3.79, -t, lintel, -t - 0.13);
  }
  arch(mass, f, w / 2, w / 2 - 0.64, 3.42, 0.81, 0.58, -0.32, precast);
  band(0, w, 4.55, 4.64, 0.71, lintel, -0.31);
}

// The floors are continuous around the bends. Keep the voids
// between them open right through to the second line of columns.
function openBays(f, formwork, top, first, last, entry = false) {
  const base = deckLevel(first, top), parapet = deckLevel(last, top);
  const { length: w, point, band, panel } = f;
  const n = Math.max(1, Math.round(w / 8.6)), dx = w / n;
  for (let i = 0; i <= n; i++) {
    // Adjacent chords of the curved upper wall each carry half a pier.
    const margin = first === 3 ? 0 : 0.395;
    const centre = Math.max(margin, Math.min(w - margin, i * dx));
    const l = Math.max(0, centre - 0.395), r = Math.min(w, centre + 0.395);
    band(l, r, base, parapet + 1.15, 0.16, lintel, -0.87);
    band(l - 0.06, r + 0.06, parapet + 1.15, parapet + 1.39, 0.35, cornice, -0.93);
    if (i === n) break;
    const x = (i + 0.5) * dx;
    band(x - 0.44, x + 0.44, entry ? 4.64 : base, parapet - 0.36, -4.7, cornice, -5.56);
  }
  for (let i = entry ? 1 : first; i <= last; i++) {
    const y = deckLevel(i, top);
    band(0, w, y, y + 0.93, 0.082, precast, -0.43);
    brickFace(formwork, point(0, 0.083), point(w, 0.083), y + 0.92, precast, y + 0.06, { scale: 2.5 });
    band(0, w, y + 0.93, y + 1.12, 0.24, lintel, -0.48);
    if (i === last) break;
    const ceiling = deckLevel(i + 1, top);
    band(0, w, ceiling - 0.51, ceiling, 0.14, cornice, -0.37);
    panel(0, w, y + 1.34, y + 1.42, silver, 0.11);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * dx;
      band(x - 0.86, x + 0.86, ceiling - 0.55, ceiling - 0.37, -3.37, lintel, -3.53);
    }
  }
}

// The clear upper storeys stand one aisle behind the street wall.
// Span from the open face to the core, leaving the top slab to the
// roof outline so the ramp openings and painted bays stay continuous.
function upperDeck(mass, formwork, line, back, top) {
  const aisle = [...line, ...back.slice().reverse()];
  const y = deckLevel(4, top);
  mass.block(aisle, { base: y - 0.38, top: y, tone: slate, roof: roofs[1], soffit: true, edges: false });
  for (let i = 1; i < line.length; i++) {
    openBays(face(mass, line[i - 1], line[i]), formwork, top, 3, 5);
  }
}

// The change of deck height leaves a cross aisle beside the lift.
// Climb along the joint and turn through the gap in the coping.
function transferRamp(mass, seam, lower, top, setback) {
  const { band, rect, length } = seam;
  const start = 18, crest = 72, end = 85, width = 11.2;
  for (const [a, b] of [[setback, crest], [end, length]]) {
    band(a, b, top, top + 1.07, 0.15, precast, -0.29);
    band(a, b, top + 1.07, top + 1.24, 0.32, lintel, -0.41);
  }
  const wedge = (a, b, lift, tone) => mass.loft(rect(start, crest, b, a),
    rect(crest - 0.02, crest, b, a), lower + lift, top + lift, tone, { cap: true });
  wedge(0, width - 0.42, 0, roofs[1]);
  band(start, crest, lower, lower + 1.11, width, precast, width - 0.42);
  wedge(width - 0.42, width, 1.11, precast);
  wedge(width / 2 - 0.06, width / 2 + 0.06, 0.036, lintel);
  mass.block(rect(crest, end, width, 0), { base: lower, top, tone: cornice, roof: roofs[1] });
  band(crest, end, top, top + 1.11, width, lintel, width - 0.42);
  band(end - 0.42, end, top, top + 1.11, width, lintel);
}

// Split the two plates at the jog alongside the central lift lobby.
// Keep the original perimeter for the street and camera colliders.
export function southGarage(mass, bricks, glass, { ring, top }, formwork) {
  const wall = i => face(mass, ring[i], ring[i + 1]);
  const axis = wall(26);
  const joint = wall(0).point(ring[23][0] - ring[0][0]);
  const lower = top - 2.6;
  const drive = axis.length;
  const cut = t => axis.point(drive + t);
  const length = drive - 7.6;
  // The upper floor closes against the two gabled towers but
  // pulls back over the centre of the gallery, leaving a light well.
  const setbacks = [[0, 4.1], [12, 4.1], [18, 9.6], [length - 22, 9.6], [length - 16, 3.2], [length, 3.2]];
  const westLine = setbacks.map(([t, depth]) => axis.point(t, -depth));
  const westBack = setbacks.map(([t]) => axis.point(t, -17));
  // Cut the street end of the tower out of both the core and the
  // upper slab so neither runs through its recessed glass or doors.
  const tower = wall(24);
  const court = [ring[23], tower.point(0, -1.2), tower.point(tower.length, -1.2)];
  const gate = face(mass, cut(-7.6), ring[28]);
  const west = [joint, ...court, ...westLine, gate.point(0, -1.2), gate.point(gate.length - 0.42, -1.2),
    ...ring.slice(29), ring[0]];
  // Chamfer the slab ends to follow the mouths of both driveways.
  const corner = wall(13).point(5.17);
  const left = wall(21).point(wall(21).length - 4.7), right = wall(22).point(4.7);
  const returns = [...ring.slice(10, 13), corner, ...ring.slice(14, 22), left, right, ring[23]];
  const westCore = [joint, ...court, ...westBack, axis.point(length, -10),
    gate.point(gate.length - 3.48, -10), ...ring.slice(29), ring[0]];
  // A common set of piers describes both the outside rail and
  // shaded wall behind it. Turn progressively towards the tower.
  const sweep = (x, z, end) => Array.from({ length: 14 }, (_, i) => {
    const t = i / 13;
    return [x + (joint[0] - x) * t, z + 1.3 * t + (end - z - 1.3) * t * t];
  });
  const recessed = [[248.2, 462], ...sweep(249.1, 523.9, 539.4)];
  const back = [[241, 462], ...sweep(241, 516.4, 532.3)];
  const east = [joint, ...ring.slice(1, 7), ...recessed];
  const eastCore = [joint, ...ring.slice(1, 7), ...back];
  const plate = (outline, core, y, ramp) => {
    const cuts = rampCuts(mass, y, deckLevel(4, y), [ramp]);
    mass.block(core, { holes: cuts.core, top: y - 0.38, tone: recess, edges: false });
    mass.block(outline, { holes: cuts.slab, base: y - 0.38, top: y, tone: cornice, roof: roofs[3], soffit: true });
    deckSurface(formwork, outline, cuts.slab, ramp, y);
  };
  plate(west, westCore, lower, face(mass, axis.point(19, -40), axis.point(76, -40)));
  plate(east, eastCore, top, face(mass, [161, 489], [221, 489]));
  stalls(axis, lower, 13, 27, [12, 23.6, 28.8, 54, 65.6, 70.8]);
  stalls(axis, lower, 4, 26, [82.4, 87.6]);
  const straight = face(mass, [138, 454], [246, 454]);
  stalls(straight, top, 11, 32, [9.3, 21, 26.2, 49, 59.6]);
  // Lighting spines between the double rows leave both ramps clear.
  for (const [aisle, y, depths] of [[axis, lower, [28.72, 70.72]], [straight, top, [26.12, 54.2]]]) {
    for (const d of depths) for (const x of [16, 35, 54, 73, 92]) {
      const shaft = r => aisle.rect(x - r, x + r, r - d, -d - r);
      mass.loft(shaft(0.31), shaft(0.24), y, y + 1.17, precast, { cap: true });
      mass.loft(shaft(0.095), shaft(0.064), y + 1.17, y + 6.13, silver);
      aisle.band(x - 0.72, x + 0.72, y + 6.13, y + 6.39, 0.29 - d, lintel, -d - 0.29);
    }
  }

  // The side facing the lower deck gets a brick skin.
  const seam = face(mass, ring[23], joint);
  brickFace(bricks, recessed.at(-1), joint, top, masonry[1], lower);
  transferRamp(mass, seam, lower, top, ring[23][1] - recessed.at(-1)[1]);
  for (let i = 1; i <= 7; i++) {
    const f = face(mass, east[i - 1], east[i]);
    f.band(0, f.length, top, top + 1.09, 0.03, precast, -0.38);
  }

  // West retail screen and the recessed parking levels behind it.
  const terrace = deckLevel(3, lower);
  const arcade = face(mass, ring[26], cut(-7.6));
  const inner = screenBack + 0.02;
  arcade.band(0, length, 0, terrace - 0.36, inner, recess, -17);
  mass.block(arcade.rect(0, length, inner, -17), { base: terrace - 0.36, top: terrace,
    tone: cornice, roof: roofs[0], edges: false });
  const well = [axis.point(0, inner), axis.point(length, inner), ...westLine.slice().reverse()];
  deckSurface(formwork, well, [], axis, terrace);
  cityGallery(mass, glass, formwork, arcade, lower);
  upperDeck(mass, formwork, westLine, westBack, lower);
  bankGate(mass, bricks, glass, gate, lower, formwork);
  courtTower(mass, bricks, glass, tower, lower, top + 1.54);

  // The bottom three storeys turn out to the pedestrian entrances.
  // Only their roof is exposed between the two parapet lines.
  upperDeck(mass, formwork, recessed, back, top);
  const aisle = [...ring.slice(6, 10), ...returns, ...back.slice().reverse()];
  mass.block(aisle, { top: 0.016, tone: slate, roof: roofs[1], edges: false });
  for (let k = 1; k <= 3; k++) {
    const y = deckLevel(k, top);
    mass.block(aisle, { base: y - 0.38, top: y, tone: slate, roof: k === 3 ? roofs[0] : roofs[1],
      soffit: true, edges: false });
  }
  const bays = (f, entry) => openBays(f, formwork, top, 0, 3, entry);
  const mouth = face(mass, left, right);
  passage(mass, mouth, 11);
  bays(mouth, true);
  bays(face(mass, ring[21], left));
  bays(face(mass, right, ring[23]));
  for (const i of [14, 15, 16, 17, 19, 20]) bays(wall(i));
  // The uncovered strip outside the curved top storeys is a
  // lower parking terrace. Only stripe the wider parts, leaving
  // the taper and both driveway heads clear for circulation.
  const low = deckLevel(3, top);
  const apron = [...ring.slice(6, 10), ...returns, ...recessed.slice().reverse()];
  deckSurface(formwork, apron, [], straight, low);
  stalls(wall(14), low, 2.1, 8, [1.14]);
  stalls(wall(18), low, 1.2, 5, [1.14]);
  gallery(mass, glass, formwork, wall(18), low);
  bays(wall(10));
  const jamb = wall(11);
  jamb.band(0, jamb.length, 0, low + 1.12, 0.05, precast, -0.68);
  const entry = face(mass, ring[12], corner);
  passage(mass, entry, 9.5);
  bays(entry, true);
  bays(face(mass, corner, ring[14]));
}
