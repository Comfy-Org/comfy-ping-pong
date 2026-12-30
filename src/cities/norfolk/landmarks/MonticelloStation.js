import { BoxGeometry, CircleGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, InstancedMesh, LatheGeometry, Matrix4, PlaneGeometry, Shape, ShapeGeometry, TorusGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FRONTAGE, flagColors, parkingConcrete, stationPaving, walkMetal } from '../materials.js';
import { casting } from '../props/Casting.js';
import { rampMarker } from '../props/MonticelloMarker.js';
import { casting as profile } from './parts.js';
import { STREET } from './Podium.js';
import { bar, roundel } from './NorthTrim.js';
import { face } from './StreetFront.js';

const { cornice, lintel, patina, precast, recess, roofs, silver, slate } = FRONTAGE;

// A flush field of coloured stone midway up each ramp. Carry the
// wave motif from the windbreaks through broken courses of tile.
// Leave the joint bed visible between the triangular cuts.
function rampInlay(pieces, pitch) {
  const { studioPaint, lancet, neonHouse, rotundaGreen } = FRONTAGE;
  const bands = [
    [lancet, patina, neonHouse], [flagColors[3], studioPaint[4], precast],
    [lintel, silver, flagColors[2]], [studioPaint[0], neonHouse, lancet],
    [rotundaGreen, patina, flagColors[0]], [flagColors[2], lintel, flagColors[3]],
  ];
  const cols = 9;
  function point(i, j) {
    const t = j / bands.length;
    const wave = Math.sin(t * Math.PI) * Math.sin(0.93 * i + t * 2.5);
    return new Vector2(2.284 * (i / cols - .5), -.018 - t * (pitch - .036) - .19 * wave);
  }
  function tile(a, b, c, tone) {
    const mid = a.clone().add(b).add(c).multiplyScalar(1 / 3);
    const cut = new Shape([a, b, c].map(p => p.clone().lerp(mid, .045)));
    pieces.push([new ShapeGeometry(cut).rotateX(-Math.PI / 2).translate(0, .006, 0), tone]);
  }
  bands.forEach((tones, j) => {
    for (let i = 0; i < cols; i++) {
      const a = point(i, j), b = point(i + 1, j), c = point(i + 1, j + 1), d = point(i, j + 1);
      const [p, q, r, s] = (i + j) % 2 ? [a, b, c, d] : [b, c, d, a];
      tile(p, q, r, tones[(i + j) % 3]);
      tile(p, r, s, tones[(i + j + 1) % 3]);
    }
  });
}

// A pair of aggregate flags, a border under the columns and two
// replaceable warning plates. Repeat one casting along the island.
function boardingPanel(half, pitch, ramp, inlay) {
  const pieces = [], paving = [];
  const strip = (l, r, a, b, y, tone) => {
    const plane = new PlaneGeometry(r - l, b - a).rotateX(-Math.PI / 2);
    pieces.push([plane.translate((l + r) / 2, y, (a + b) / 2), tone]);
  };
  // Ease the four edges of each flag down into the joint bed. Keep
  // both the centre field and its soldier course on the ramp shear.
  const paver = (x, w, a, b, bevel, light, brick = null) => {
    const slab = new PlaneGeometry(1, 1, 3, 3);
    const { position: p, uv } = slab.attributes;
    for (let i = 0; i < 16; i++) {
      const col = i % 4, row = Math.floor(i / 4);
      const dx = col === 1 || col === 2 ? bevel : 0;
      const dz = row === 1 || row === 2 ? bevel : 0;
      p.setXYZ(i, x + (col < 2 ? -1 : 1) * (w / 2 - dx), dx && dz ? 0.006 : 0.0025,
        row < 2 ? a + dz : b - dz);
      // The walk atlas has twenty clay units along each margin and a
      // single broomed field in the middle. Keep the finish continuous
      // to the inner edge of the bevel, then turn it down into the cut.
      const across = (p.getX(i) - x) / w + .5, along = (p.getZ(i) - a) / (b - a);
      if (brick !== null) uv.setXY(i, (brick + .055 + .89 * along) / 20, (.15 + .7 * across) / 8);
      else uv.setXY(i, along, .125 + .75 * across);
    }
    const stone = slab.toNonIndexed();
    stone.computeVertexNormals();
    paving.push([stone, new Color(light, light, light)]);
  };
  const tactile = FRONTAGE.studioPaint[3], rubber = flagColors[3];
  const boss = new CylinderGeometry(0.016, 0.026, 0.007, 6, 1, true);
  const cap = new CircleGeometry(0.016, 6, Math.PI / 2).rotateX(-Math.PI / 2);
  cap.setIndex([1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 6]);
  // Square-ended plates with clipped corners sit in a continuous
  // rebate. Leave the black bedding visible between replacements.
  const plate = profile([
    [.0024, .366, pitch / 2 - .006, 0, 0],
    [.004, .366, pitch / 2 - .006, 0, 0],
    [.006, .354, pitch / 2 - .018, 0, 0],
  ], .023);
  const fixing = new CylinderGeometry(.009, .012, .003, 8, 1);
  strip(-half, half, 0, pitch, 0.002, recess);
  if (inlay) rampInlay(pieces, pitch);
  for (const sign of [-1, 1]) {
    const course = (u, w, a, b, tone) => strip(sign * u - w / 2, sign * u + w / 2, a, b, 0.006, tone);
    if (!inlay) paver(sign * 0.58, 1.148, 0.005, pitch - 0.005, 0.012, sign > 0 ? .98 : .94);
    // The ramp brickwork stops at the crest. On the level walk the
    // concrete runs out under the column shoes to the warning strip.
    if (ramp) {
      for (let i = 0; i < 6; i++) {
        paver(sign * 1.344, 0.358, i * pitch / 6 + 0.004, (i + 1) * pitch / 6 - 0.004,
          0.007, .93, i + (sign > 0 ? 10 : 0));
      }
    } else {
      paver(sign * 1.344, .358, .005, pitch - .005, .01, .89);
    }
    // The yellow lip and warning tiles stop where the guard takes
    // over. Continue the folded edge in stone down to the street.
    const lip = ramp ? precast : FRONTAGE.studioPaint[2];
    course(1.558, 0.063, 0.008, pitch - 0.008, lintel);
    course(half - 0.037, 0.074, 0, pitch, lip);
    // Fold the lip over a recessed drip joint. Each bevel uses the
    // same shear as the deck so it follows the ramp without steps.
    const riser = (profile, gap, tone) => {
      // Turn both ends of a cut stone back to the dark bedding.
      // The continuous yellow strip has no end joints.
      const columns = gap ? 4 : 2;
      const plane = new PlaneGeometry(1, 1, columns - 1, profile.length - 1);
      const p = plane.attributes.position;
      profile.forEach(([out, y], i) => {
        for (let j = 0; j < columns; j++) {
          const end = j === 0 || j === columns - 1;
          const d = gap && end ? 0.002 + (out - 0.002) * 0.16 : out;
          const offset = gap / 2 + (end ? 0 : 0.009);
          const fromStart = (j < columns / 2) === (sign < 0);
          p.setXYZ(columns * i + j, sign * (half + d), y, fromStart ? offset : pitch - offset);
        }
      });
      const folded = plane.toNonIndexed();
      folded.computeVertexNormals();
      pieces.push([folded, tone]);
    };
    // A projecting red tile return shades the pale concrete below.
    // Keep a shallow reveal at its head and splay the foot into the bed.
    riser([[0.002, 0.002], [0.002, -0.30]], 0, recess);
    riser([[.004, -.086], [.012, -.093], [.012, -.265], [.02, -.28]], .009, precast);
    riser([[.02, -.28], [.02, -.30]], .009, roofs[2]);
    riser([[0, 0.006], [0.016, -0.006]], 0, lip);
    riser([[0.016, -0.006], [0.022, -0.012], [0.022, -0.069],
      [0.015, -0.077], [0.002, -0.077]], 0.012, ramp ? precast : rubber);
    const center = half - 0.26, edge = sign * center;
    if (ramp) {
      paver(edge, 0.366, 0.006, pitch - 0.006, 0.009, .69);
      continue;
    }
    for (let j = 0; j < 2; j++) {
      const a = j * pitch / 2, b = a + pitch / 2;
      pieces.push([plate.clone().translate(edge, 0, (a + b) / 2), tactile]);
      for (const dx of [-0.157, 0.157]) {
        for (const z of [a + 0.029, b - 0.029]) {
          pieces.push([fixing.clone().translate(edge + dx, 0.008, z), silver]);
        }
      }
      for (let k = 0; k < 7; k++) {
        const z = a + (k + 0.5) * (b - a) / 7;
        for (const dx of [-0.135, -0.045, 0.045, 0.135]) {
          pieces.push([boss.clone().translate(edge + dx, 0.0095, z), rubber],
            [cap.clone().translate(edge + dx, 0.013, z), tactile]);
        }
      }
    }
  }
  return { stone: casting(paving), edge: casting(pieces) };
}

// Work downhill from the level boarding deck. The cheek stones carry
// a level fence, while the inner grip follows the slope of the flags.
const bedRise = 0.033;
function rampCheek(run, pitch, inset, grade) {
  const pieces = [];
  const start = inset - 0.075, end = run - start;
  // The bottom of each block meets the sloping margin. Set the
  // joint backing inside the bevel and stop short of both end posts.
  function block(a, b, width, top, tone) {
    const mid = (a + b) / 2, span = b - a;
    pieces.push([profile([
      [-bedRise - grade * mid, width, span, 0, mid, -grade],
      [top - 0.012, width, span, 0, mid],
      [top, width - 0.021, span - 0.021, 0, mid],
    ], 0.014), tone]);
  }
  block(start + 0.02, end - 0.02, 0.148, -0.009, roofs[1]);
  const cuts = [start, pitch, run - pitch, end];
  for (let i = 1; i < cuts.length; i++) {
    block(cuts[i - 1] + 0.003, cuts[i] - 0.003, 0.172, 0.006, i === 2 ? precast : cornice);
  }
  return casting(pieces);
}

// Roll the ends of the grip into the lower tube. Shear the assembled
// loop so the two half bends meet their straight runs tangentially.
function rampGrip(run, inset, grade, towardPost) {
  const pieces = [], radius = 0.101, tube = 0.019;
  const mid = 0.798 - bedRise, length = run - 2 * (inset + radius);
  const slope = new Matrix4().makeShear(0, 0, 0, 0, 0, -grade);
  const pipe = g => {
    g.applyMatrix4(slope);
    pieces.push([g, FRONTAGE.paint[6]]);
  };
  for (const side of [-1, 1]) {
    pipe(new CylinderGeometry(tube, tube, length, 10, 1, true)
      .rotateX(Math.PI / 2).translate(0, mid + side * radius, run / 2));
    pipe(new TorusGeometry(radius, tube, 10, 10, Math.PI)
      .rotateX(side * Math.PI / 2).rotateZ(Math.PI / 2).translate(0, mid, (run + side * length) / 2));
  }
  // Short saddles return to the four square posts. Keep all the
  // metalwork inside the width of the existing base plates.
  for (let i = 0; i <= 3; i++) {
    const z = inset + (run - 2 * inset) * i / 3;
    const h = mid - grade * z - (i === 0 || i === 3 ? 0 : radius);
    pieces.push([new CylinderGeometry(0.018, 0.018, 0.035, 8)
      .rotateZ(Math.PI / 2).translate(0.016 * towardPost, h, z), FRONTAGE.tires]);
  }
  return casting(pieces);
}

// Shear the diagonals between horizontal cuts so both ends meet
// the rails flush. The two grips face one another across the aisle.
function rampGuard(run, inset, grade, edge) {
  const pieces = [];
  const { tires, paint } = FRONTAGE;
  const bar = (w, h, length, y, z, tone, x = 0) =>
    pieces.push([new BoxGeometry(w, h, length).translate(x, y, z), tone]);
  const length = run - 2 * inset, bay = length / 3;
  bar(0.078, 0.068, length + 0.078, 0.974, run / 2, tires);
  bar(0.086, 0.013, length + 0.086, 1.014, run / 2, paint[6]);
  for (let i = 0; i <= 3; i++) {
    const z = inset + i * bay;
    bar(0.148, 0.018, 0.122, 0.015, z, tires);
    bar(0.102, 0.045, 0.102, 0.046, z, paint[6]);
    bar(0.076, 0.874, 0.076, 0.504, z, tires);
    for (const x of [-0.06, 0.06]) {
      for (const d of [-0.046, 0.046]) {
        pieces.push([new CylinderGeometry(0.011, 0.013, 0.012, 6).translate(x, 0.03, z + d), slate]);
      }
    }
    if (i === 3) break;
    bar(0.052, 0.061, bay - 0.076, 0.174, z + bay / 2, tires);
    for (const side of [-1, 1]) {
      const strap = new BoxGeometry(0.024, 0.738, 0.082);
      const p = strap.attributes.position;
      for (let j = 0; j < p.count; j++) {
        p.setZ(j, p.getZ(j) + side * Math.sign(p.getY(j)) * (bay / 2 - 0.082));
      }
      strap.computeVertexNormals();
      pieces.push([strap.translate(side * 0.012, 0.572, z + bay / 2), tires]);
    }
  }
  const fence = casting(pieces);
  const pair = [rampMarker(inset, bay).translate(edge, 0, 0)];
  for (const side of [-1, 1]) {
    pair.push(fence.clone().translate(side * edge, 0, 0));
    const loop = rampGrip(run, inset, grade, side);
    pair.push(loop.translate(side * (edge - 0.064), 0, 0));
  }
  return mergeGeometries(pair);
}

// End the last panel precisely at each change of grade. Follow the
// same track skew on the flags, the cheek blocks and the guard shoes.
export function boardingSurface(at, first, last, run, rise, half, colliders, start, end) {
  const stops = [first, first + run, last - run, last];
  const heights = [0, rise, rise, 0];
  // Centre alternate flags on the five pairs of columns. Distribute
  // the remaining cuts evenly from each end of the roof to its ramp.
  const pitch = run / 3, step = (end - start) / 8;
  const cuts = [first + run];
  function course(to, count = Math.max(1, Math.round((to - cuts.at(-1)) / pitch))) {
    const from = cuts.at(-1);
    for (let j = 1; j <= count; j++) cuts.push(from + (to - from) * j / count);
  }
  course(start - step / 2);
  course(end + step / 2, 9);
  course(last - run);
  const counts = [3, cuts.length - 1, 3];
  // Keep warning domes, rail nosings and fasteners off the paving
  // atlas. Both batches use the same instance transforms at each joint.
  const panels = (ramp, count, inlay = false) => {
    const { stone, edge } = boardingPanel(half, pitch, ramp, inlay);
    const flags = new InstancedMesh(stone, stationPaving(), count);
    const trim = new InstancedMesh(edge, parkingConcrete(), count);
    flags.name = ramp ? 'Monticello ramp paving and stone margins' : 'Monticello boarding flags';
    trim.name = ramp ? 'Monticello ramp nosings' : 'Monticello tactile edges';
    if (inlay) trim.name = 'Monticello ramp mosaic and nosings';
    // Both ramp nosings share every matching corner at far. The tactile
    // deck edges still benefit from the wider distant search.
    if (ramp) trim.userData.lodLimit = 'far';
    flags.receiveShadow = trim.receiveShadow = true;
    const tint = new Color();
    for (let i = 0; i < count; i++) flags.setColorAt(i, tint.setScalar(.97 + .03 * Math.sin(i * 2.4)));
    return [flags, trim];
  };
  const deck = panels(false, counts[1]);
  const ramps = panels(true, counts[0] + counts[2] - 2);
  const inlays = panels(true, 2, true);
  const inset = 0.27, lights = [], joints = [];
  const grade = rise / run, offset = half - 0.26;
  const guards = new InstancedMesh(rampGuard(run, inset, grade, offset), walkMetal(), 2);
  const cheeks = new InstancedMesh(rampCheek(run, pitch, inset, grade), parkingConcrete(), 4);
  const matrix = new Matrix4(), group = new Group();
  let rampIndex = 0, inlayIndex = 0, guardIndex = 0;
  counts.forEach((count, i) => {
    const dz = (stops[i + 1] - stops[i]) / count, dy = (heights[i + 1] - heights[i]) / count;
    const shear = (at(0, stops[i + 1])[0] - at(0, stops[i])[0]) / (count * dz);
    if (dy) {
      const a = stops[i], b = stops[i + 1];
      const crest = dy > 0 ? b : a, downhill = dy > 0 ? -1 : 1;
      const mount = x => matrix.set(downhill, 0, downhill * shear, at(x, crest)[0],
        0, 1, 0, STREET + rise + bedRise,
        0, 0, downhill, crest,
        0, 0, 0, 1);
      guards.setMatrixAt(guardIndex, mount(0));
      for (const side of [-1, 1]) {
        const edge = side * offset;
        cheeks.setMatrixAt(2 * guardIndex + (side > 0 ? 1 : 0), mount(edge));
        // Stagger the standards at the uphill ends. Stay on the
        // existing post axes and leave the ramp clear between them.
        if (side * dy < 0) {
          const z = dy > 0 ? b - inset : a + inset;
          lights.push([...at(edge, z), rise + bedRise]);
        }
        const lo = a + inset - 0.075, hi = b - inset + 0.075;
        colliders.push({ name: 'railing', minX: at(edge, lo)[0] - 0.086, maxX: at(edge, hi)[0] + 0.086,
          minZ: lo, maxZ: hi });
      }
      guardIndex++;
    }
    for (let j = 0; j < count; j++) {
      const z = dy ? stops[i] + j * dz : cuts[j], [x] = at(0, z);
      joints.push(z);
      const scale = (dy ? dz : cuts[j + 1] - z) / pitch;
      matrix.set(1, 0, shear * scale, x,
        0, 1, dy / pitch, STREET + heights[i] + j * dy,
        0, 0, scale, z,
        0, 0, 0, 1);
      const inlay = dy && j === 1;
      const batch = !dy ? deck : inlay ? inlays : ramps;
      const index = !dy ? j : inlay ? inlayIndex++ : rampIndex++;
      for (const mesh of batch) mesh.setMatrixAt(index, matrix);
    }
  });
  guards.name = 'Monticello cross-braced ramp guards';
  cheeks.name = 'Monticello ramp cheek stones';
  cheeks.userData.lodLimit = 'far';
  guards.castShadow = cheeks.castShadow = true;
  guards.receiveShadow = cheeks.receiveShadow = true;
  joints.push(last);
  return { boarding: group.add(...deck, ...ramps, ...inlays, cheeks, guards), lights, joints };
}

// Turn the casing back into the opening. Bake the three courses into
// the same vertex-colour batch as the shelter on both approaches.
function gableVent(mass, f, y) {
  const [x, z] = f.point(0), [u, v] = f.point(0, 1);
  const course = (tone, profile) => {
    const rim = new LatheGeometry(profile.map(([r, d]) => new Vector2(r, d)), 40);
    rim.rotateX(Math.PI / 2).rotateY(Math.atan2(u - x, v - z)).translate(x, y, z);
    const { position: p, normal: n } = rim.attributes, color = new Color(tone);
    for (const i of rim.index.array) {
      mass._corner(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), color);
    }
  };
  course(cornice, [[0.317, 0], [0.317, 0.045], [0.304, 0.064], [0.284, 0.064]]);
  course(lintel, [[0.284, 0.064], [0.29, 0.102], [0.282, 0.128], [0.263, 0.138],
    [0.237, 0.138], [0.219, 0.125], [0.214, 0.105]]);
  course(slate, [[0.214, 0.105], [0.214, 0.017]]);
  roundel(mass, f, 0, y, 0.238, 0.02, recess, 28);

  // Cut both edges of each sloping blade to the chord at its height.
  // A short folded lip catches the light inside the dark inner reveal.
  const chord = h => Math.sqrt(0.221 ** 2 - h ** 2);
  for (let i = -2; i <= 2; i++) {
    const low = i * 0.079 - 0.023, high = low + 0.046;
    const a = chord(low), b = chord(high);
    mass.loft(f.rect(-a, a, 0.098, 0.078), f.rect(-b, b, 0.045, 0.025),
      y + low, y + high, patina, { cap: true, soffit: true });
    f.band(-a, a, y + low - 0.01, y + low + 0.004, 0.099, patina, 0.079);
  }
}

const roofHeight = x => 4.9 - x * 0.55;

// The sheet between two seams has a shallow raised field with a
// narrow folded edge. Keep the cooler sky tint on the high faces
// and the darker green finish in the two channels under the folds.
function roofPans(at, a, b, rise, count) {
  const pitch = (b - a) / count;
  const ribs = [[0, 0, slate], [0.034, 0.002, patina], [0.052, 0.012, FRONTAGE.sky],
    [pitch - 0.052, 0.012, FRONTAGE.sky], [pitch - 0.034, 0.002, patina], [pitch, 0, slate]];
  const slope = [[0.178, 0.83], [0.39, 0.35], [1.63, 0.46], [1.908, 0.75]];
  const green = new Color(patina);
  const pan = new PlaneGeometry(1, 1, slope.length - 1, ribs.length - 1);
  const colors = [];
  for (const [i, [z, lift, tint]] of ribs.entries()) {
    for (const [j, [x, shade]] of slope.entries()) {
      pan.attributes.position.setXYZ(i * slope.length + j, x, roofHeight(x) + 0.004 + lift, z - pitch / 2);
      const color = new Color(tint).lerp(green, shade);
      colors.push(color.r, color.g, color.b);
    }
  }
  pan.setAttribute('color', new Float32BufferAttribute(colors, 3));
  pan.computeVertexNormals();
  const sheets = new InstancedMesh(pan, walkMetal(), count * 2);
  sheets.name = 'Monticello folded roof pans';
  sheets.receiveShadow = true;
  const shear = (at(0, b)[0] - at(0, a)[0]) / (b - a);
  const matrix = new Matrix4();
  for (let i = 0; i < count; i++) {
    const [x, z] = at(0, a + (i + 0.5) * pitch);
    for (const side of [-1, 1]) {
      // Rotate the opposite pitch half a turn to keep its normals up.
      matrix.set(side, 0, side * shear, x, 0, 1, 0, STREET + rise, 0, 0, side, z, 0, 0, 0, 1);
      sheets.setMatrixAt(i * 2 + (side > 0 ? 1 : 0), matrix);
    }
  }
  return sheets;
}

// Carry the station's skew through the pitched sheets, standing
// seams and ridge folds. The drip edge turns down inside the gutter.
export function stationRoof(mass, at, start, end, rise) {
  const a = start - 0.59, b = end + 0.59, count = 32;
  const strip = (l, r, from, to) => [at(l, from), at(r, from), at(r, to), at(l, to)];
  const closed = { cap: true, soffit: true };
  const height = x => rise + roofHeight(x);
  for (const side of [-1, 1]) {
    const fold = (from, to, outer, inner, width, lift, tone) => {
      const section = x => strip(side * x - width / 2, side * x + width / 2, from, to);
      mass.loft(section(outer), section(inner), height(outer) + lift, height(inner) + lift, tone, closed);
    };
    fold(a, b, 1.914, 0.044, 0.078, -0.021, patina);
    const drip = strip(side * 1.94 - 0.013, side * 1.94 + 0.013, a, b);
    mass.loft(drip, drip, rise + 3.789, rise + 3.829, patina, closed);
    // Fold each seam over a narrow web. Stop it under the ridge
    // flashing and finish the two rake edges over the gable trim.
    for (let i = 0; i <= count; i++) {
      const z = a + i * (b - a) / count;
      const rake = i === 0 || i === count;
      fold(z - 0.013, z + 0.013, 1.913, 0.158, 0.082, 0, slate);
      fold(z - 0.022, z + 0.022, 1.912, 0.159, 0.032, 0.029, rake ? silver : patina);
    }
  }
  // Cap the ridge with a lap over every eighth pan. Keep the two
  // end folds behind the white rake mouldings on the pediments.
  const ridge = (from, to, offset) => {
    const band = x => strip(-x - offset, x + offset, from, to);
    const y = rise + offset;
    // Only the two skirts drop to the sheet. Leave the underside
    // high enough for the white point of the gable between them.
    for (const side of [-1, 1]) {
      const x = side * (0.189 + offset);
      const skirt = strip(x - 0.024, x + 0.024, from, to);
      mass.loft(skirt, skirt, y + 4.77, y + 4.853, patina, { soffit: true });
    }
    mass.loft(band(0.213), band(0.042), y + 4.853, y + 4.958, patina, closed);
  };
  ridge(a - 0.046, b + 0.046, 0);
  for (let i = 0; i <= 4; i++) {
    const z = a - 0.02 + i * (b - a + 0.04) / 4;
    ridge(z - 0.024, z + 0.024, 0.012);
  }
  return roofPans(at, a, b, rise, count);
}

// Slim enamel blades hang under the gable rails. Return the metal
// case around both ends. A train pictogram replaces the lettering.
function directionBlade(mass, f, h) {
  const y = h + 3.266;
  for (const x of [-0.81, 0.81]) f.band(x - 0.044, x + 0.044, y + 0.12, h + 3.46, 0.063, slate, -0.023);
  const shell = (r, front, back, tone) => {
    const section = angle => {
      const half = 1.026 + r * Math.cos(angle);
      return f.rect(-half, half, front, back);
    };
    for (let i = -5; i < 5; i++) {
      const a = i * Math.PI / 10, b = (i + 1) * Math.PI / 10;
      mass.loft(section(a), section(b), y + r * Math.sin(a), y + r * Math.sin(b), tone,
        { soffit: i === -5, cap: i === 4 });
    }
  };
  shell(0.139, 0.067, -0.026, silver);
  const enamel = FRONTAGE.studioPaint[5];
  shell(0.127, 0.078, 0.067, enamel);
  f.panel(-0.069, 0.069, y - 0.05, y + 0.083, lintel, 0.083);
  f.panel(-0.054, 0.054, y + 0.004, y + 0.061, enamel, 0.087);
  f.panel(-0.007, 0.007, y, y + 0.065, lintel, 0.091);
  for (const s of [-1, 1]) {
    const x = s * 1.072;
    const lamp = s * 0.044;
    f.panel(lamp - 0.011, lamp + 0.011, y - 0.036, y - 0.014, enamel, 0.087);
    bar(mass, f, s * 0.068, y - 0.088, s * 0.036, y - 0.047, 0.015, 0.084, lintel);
    f.panel(Math.min(s * 0.16, s * 0.73), Math.max(s * 0.16, s * 0.73),
      y - 0.007, y + 0.007, FRONTAGE.wilsonBlue, 0.083);
    bar(mass, f, s * 0.826, y, x, y, 0.03, 0.084, lintel);
    for (const d of [-1, 1]) bar(mass, f, x, y, x - s * 0.074, y + d * 0.072, 0.029, 0.086, lintel);
  }
}

// The projecting bands follow the standing seams to the folded eaves.
function pediment(mass, f, h) {
  directionBlade(mass, f, h);
  const { band } = f;
  band(-1.91, 1.91, h + 3.716, h + 3.785, 0.21, silver, 0.14);
  band(-1.77, 1.77, h + 3.81, h + 3.889, 0.153, lintel);
  // Close the cut-off tip of the gable behind the two rakes.
  mass.loft(f.rect(-0.18, 0.18, 0.023, 0), f.rect(-0.036, 0.036, 0.023, 0),
    h + 4.728, h + 4.827, lintel, { cap: true });
  for (const side of [-1, 1]) {
    bar(mass, f, side * 1.85, h + 3.85, 0, h + 4.87, 0.107, 0.171, lintel);
    bar(mass, f, side * 1.52, h + 3.89, 0, h + 4.73, 0.045, 0.058, cornice);
    for (let j = 0; j < 6; j++) {
      const x = side * (0.44 + j * 0.169);
      band(x - 0.011, x + 0.011, h + 3.89, h + 4.7 - Math.abs(x) * 0.55, 0.017, cornice);
    }
  }
  gableVent(mass, f, h + 4.224);
}

// The white column jackets have a bevel above the plinth and a
// matching flare under the capital. Keep the pipe side unobstructed.
function jacket(mass, at, box, x, z, rise) {
  const square = r => [at(x - r, z - r), at(x + r, z - r), at(x + r, z + r), at(x - r, z + r)];
  const bevel = (a, b, y, top) => mass.loft(square(a), square(b), rise + y, rise + top, lintel);
  // Bed the plinth on the concrete margin. The exposed stone strips
  // flank the post above the joint, clear of the warning domes.
  const bed = (w, d, mid = z) => [at(x - w, mid - d), at(x + w, mid - d),
    at(x + w, mid + d), at(x - w, mid + d)];
  mass.loft(bed(0.234, 0.275), bed(0.23, 0.271), rise + 0.005, rise + 0.011, slate, { cap: true });
  for (const side of [-1, 1]) {
    const mid = z + side * 0.138;
    mass.loft(bed(0.23, 0.133, mid), bed(0.223, 0.126, mid),
      rise + 0.011, rise + 0.019, precast, { cap: true });
  }
  // Recess the grey foot below the painted skirt, then slope the
  // shoulder back to the square column above it.
  mass.loft(square(0.206), square(0.206), rise + 0.011, rise + 0.044, cornice);
  mass.loft(square(0.22), square(0.22), rise + 0.044, rise + 0.16, lintel, { soffit: true });
  bevel(0.22, 0.192, 0.16, 0.194);
  bevel(0.192, 0.186, 0.194, 0.207);
  box(x, z, 0.386, 0.386, 0.285, 0.047, lintel);
  box(x, z, 0.346, 0.346, 0.332, 0.105, FRONTAGE.paint[5]);
  bevel(0.173, 0.144, 0.437, 0.482);
  for (const dx of [-0.129, 0.129]) {
    for (const dz of [-0.129, 0.129]) box(x + dx, z + dz, 0.054, 0.054, 0.451, 2.218, FRONTAGE.paint[0]);
  }
  bevel(0.144, 0.169, 2.64, 2.679);
  box(x, z, 0.338, 0.338, 2.679, 0.089, FRONTAGE.paint[5]);
  box(x, z, 0.366, 0.366, 2.768, 0.044, lintel);
  bevel(0.144, 0.18, 3.01, 3.09);
  // Turn the neck moulding out to the square beam seat.
  mass.loft(square(0.182), square(0.208), rise + 3.116, rise + 3.158, lintel, { soffit: true });
  mass.loft(square(0.208), square(0.208), rise + 3.158, rise + 3.18, cornice);
}

// A folded gutter follows the skew of the island. Carry the lower
// fold into the two hopper heads and terminate the lip at each gable.
function drainage(mass, at, box, start, end, rise, sign) {
  const length = end - start + 1.32, mid = (start + end) / 2;
  const section = (x, z, w, d) => {
    const a = sign * x - w / 2, b = a + w;
    return [at(a, z - d / 2), at(b, z - d / 2), at(b, z + d / 2), at(a, z + d / 2)];
  };
  // The white fascia runs across all four bays below the green
  // standing seams. Carry the bevels around the ends to the gable
  // trim and leave the two hopper heads proud of the lower band.
  const course = (a, b, lower, upper, y, h, tone) => {
    const cut = (outer, extra) => section((1.5 + outer) / 2, (a + b) / 2,
      outer - 1.5, b - a + 2 * extra);
    mass.loft(cut(lower, 0), cut(upper, upper - lower), rise + y, rise + h, tone,
      { cap: true, soffit: true });
  };
  course(start - 0.36, end + 0.36, 1.581, 1.63, 3.32, 3.369, lintel);
  course(start - 0.409, end + 0.409, 1.63, 1.63, 3.369, 3.398, cornice);
  const pitch = (end - start) / 4;
  for (let j = 0; j < 4; j++) {
    const a = j ? start + j * pitch + 0.007 : start - 0.409;
    const b = j < 3 ? start + (j + 1) * pitch - 0.007 : end + 0.409;
    course(a, b, 1.635, 1.635, 3.398, 3.511, lintel);
  }
  course(start - 0.43, end + 0.43, 1.657, 1.77, 3.511, 3.573, lintel);
  course(start - 0.548, end + 0.548, 1.814, 1.847, 3.564, 3.636, lintel);

  mass.loft(section(1.85, mid, 0.144, length), section(1.87, mid, 0.222, length),
    rise + 3.635, rise + 3.765, lintel, { cap: true, soffit: true });
  // The long lip needs the shear at both ends, just like the trough.
  const lip = section(1.971, mid, 0.044, length);
  mass.loft(lip, lip, rise + 3.749, rise + 3.801, silver, { cap: true, soffit: true });
  for (let i = 0; i <= 8; i++) {
    const z = start + i * (end - start) / 8;
    box(sign * 1.875, z, 0.2, 0.048, 3.614, 0.025, silver);
    mass.loft(section(1.924, z, 0.028, 0.048), section(1.984, z, 0.028, 0.048),
      rise + 3.632, rise + 3.768, silver);
  }
  for (const z of [start, end]) {
    const cap = z + (z === start ? -0.66 : 0.66);
    mass.loft(section(1.85, cap, 0.151, 0.025), section(1.876, cap, 0.239, 0.025),
      rise + 3.632, rise + 3.805, lintel, { cap: true, soffit: true });
    mass.loft(section(1.851, z, 0.114, 0.122), section(1.855, z, 0.21, 0.248),
      rise + 3.48, rise + 3.647, patina, { soffit: true });
    box(sign * 1.855, z, 0.215, 0.253, 3.584, 0.036, silver);

    // Offset the pipe under the capital, then turn the shoe into the
    // column base. The collars stay inside the existing post clearance.
    const ring = (x, r) => Array.from({ length: 10 }, (_, i) => {
      const a = i * Math.PI / 5;
      return at(sign * x + r * Math.cos(a), z + r * Math.sin(a));
    });
    let lower = ring(1.49, 0.035), y = 0.295;
    for (const [h, x] of [[0.387, 1.535], [0.431, 1.541], [2.895, 1.541],
      [2.963, 1.562], [3.292, 1.83], [3.36, 1.851], [3.49, 1.851]]) {
      const upper = ring(x, 0.035);
      mass.loft(lower, upper, rise + y, rise + h, patina);
      lower = upper;
      y = h;
    }
    for (const [x, y] of [[1.541, 0.465], [1.541, 1.67], [1.541, 2.58], [1.851, 3.41]]) {
      const collar = ring(x, 0.041);
      mass.loft(collar, collar, rise + y, rise + y + 0.044, silver, { cap: true, soffit: true });
      if (x === 1.541) box(sign * 1.512, z, 0.038, 0.122, y + 0.004, 0.036, slate);
    }
  }
}

// Seat each tie against the roof deck and flare the braces into the
// column collars. The projecting shoe wraps both faces of the tie.
function roofTie(mass, f, rise) {
  const { band, rect } = f;
  const cap = (w, d) => rect(-w, w, d, -d);
  mass.loft(cap(1.205, 0.102), cap(1.217, 0.15), rise + 3.425, rise + 3.494, lintel,
    { soffit: true });
  band(-1.22, 1.22, rise + 3.494, rise + 3.536, 0.15, cornice, -0.15);
  band(-1.174, 1.174, rise + 3.218, rise + 3.258, 0.108, lintel, -0.108);
  for (const s of [-1, 1]) {
    const section = (x, w, d) => rect(s * x - w, s * x + w, d, -d);
    const foot = section(1.21, 0.09, 0.089);
    const low = section(1.097, 0.106, 0.082);
    const high = section(0.798, 0.099, 0.082);
    const shoe = section(0.72, 0.176, 0.104);
    mass.loft(foot, low, rise + 2.724, rise + 2.873, lintel, { soffit: true });
    mass.loft(low, high, rise + 2.873, rise + 3.16, lintel);
    mass.loft(high, shoe, rise + 3.16, rise + 3.22, lintel);
    band(s * 0.72 - 0.195, s * 0.72 + 0.195, rise + 3.207, rise + 3.275, 0.116, precast, -0.116);
  }
}

export function shelterTrim(mass, at, start, end, rise) {
  const across = z => face(mass, at(0, z), at(1, z));
  pediment(mass, across(start - 0.47), rise);
  pediment(mass, face(mass, at(0, end + 0.47), at(-1, end + 0.47)), rise);
  const pitch = (end - start) / 4, pendants = [];
  const box = (x, z, w, d, y, h, tone) =>
    across(z).band(x - w / 2, x + w / 2, rise + y, rise + y + h, d / 2, tone, -d / 2);

  // Shear the boards with the roof. Carry them over the two end
  // ties and finish the gable soffits with a rebated outer rail.
  const ceiling = (a, b) => {
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.214;
      const board = [at(x - 0.1015, a), at(x + 0.1015, a), at(x + 0.1015, b), at(x - 0.1015, b)];
      mass.block(board, { base: rise + 3.488, top: rise + 3.534, tone: precast, soffit: true, edges: false });
    }
  };
  for (const s of [-1, 1]) {
    const z = s < 0 ? start : end;
    if (s < 0) ceiling(z - 0.48, z - 0.15);
    else ceiling(z + 0.15, z + 0.48);
    box(0, z + s * 0.511, 3.59, 0.078, 3.459, 0.085, lintel);
    box(0, z + s * 0.486, 3.49, 0.035, 3.434, 0.029, cornice);
    for (const x of [-1.36, 1.36]) {
      box(x, z + s * 0.414, 0.31, 0.116, 3.352, 0.181, lintel);
      box(x, z + s * 0.412, 0.337, 0.073, 3.329, 0.038, precast);
    }
  }
  for (let j = 0; j < 4; j++) {
    const z = start + (j + 0.5) * pitch;
    ceiling(z - pitch / 2 + 0.15, z + pitch / 2 - 0.15);
    // Hang a pair from the fourth ceiling boards on either side of the aisle.
    for (const x of [-0.856, 0.856]) pendants.push([...at(x, z), rise]);
    box(0, z, 0.44, 2.21, 3.412, 0.082, slate);
    box(0, z, 0.375, 2.12, 3.373, 0.044, silver);
    box(0, z, 0.293, 2.04, 3.353, 0.026, lintel);
    for (const d of [-0.93, 0, 0.93]) box(0, z + d, 0.34, 0.036, 3.34, 0.04, silver);
  }
  for (let j = 0; j <= 4; j++) {
    const z = start + j * pitch;
    roofTie(mass, across(z), rise);
    for (const sign of [-1, 1]) {
      const x = sign * 1.36;
      jacket(mass, at, box, x, z, rise);
    }
  }
  for (const sign of [-1, 1]) {
    drainage(mass, at, box, start, end, rise, sign);
  }
  return pendants;
}
