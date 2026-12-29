import * as THREE from 'three';
import { casting } from './parts.js';

// The window heads meet the soffit. The roof edge also sets the deck elevations.
export const PIER_H = 17;
// A fascia about one third of a long bay, over a separate lintel.
const LINTEL = 0.5;
export const ROOF = PIER_H + LINTEL + 2.46;

// The two tapers meet a straight-sided bearing through the entire
// depth of the gallery. Keep the base narrow at the arcade floor.
function shaft(floor, level, gallery, shoulder, head) {
  const rows = [];
  const add = (y, section, tint, reveal = 0) => rows.push({ y, section, tint, reveal });
  // Recess the bed between lifts, with a narrow arris on either side.
  // The same joint wraps the two edges of the gallery beam.
  const joint = (y, section, tone) => {
    add(y - 0.034, section, tone);
    add(y - 0.011, section, 0.43, 0.014);
    add(y + 0.011, section, 0.28, 0.014);
    add(y + 0.034, section, tone);
  };
  // A dark bedding joint separates the eased foot from the flags.
  // Start the flare just above it, still inside the arcade footprint.
  const foot = [0.57, 0.77, 0.125], bed = floor + 0.074;
  add(floor, foot, 0.18, 0.025);
  add(floor + 0.026, foot, 0.22, 0.025);
  add(floor + 0.029, foot, 0.32, 0.009);
  add(floor + 0.047, foot, 0.59);
  add(bed, foot, 0.66);
  // Sample the shadow without changing the slope at the beam.
  const fraction = 0.46 / (level - bed);
  const taper = shoulder.map((v, i) => THREE.MathUtils.lerp(v, foot[i], fraction));
  add(level - 0.46, taper, 0.72);
  joint(level, shoulder, 0.63);
  add(level + 0.18, shoulder, 0.72);
  joint(gallery, shoulder, 0.75);
  // The long facets carry through the first lift. Let their edges
  // roll into the round neck on either side of the last pour joint.
  const lift = t => gallery + t * (PIER_H - gallery);
  const section = t => shoulder.map((v, j) => THREE.MathUtils.lerp(v, head[j], t));
  joint(lift(0.265), section(0.265), 0.73);
  add(lift(0.51), section(0.51), 0.74);
  joint(lift(0.64), section(0.64), 0.7);
  add(lift(0.78), section(0.78), 0.68);
  add(lift(0.9), section(0.9), 0.64);
  // The neck ends in a narrow shadow ring just under the roof bed.
  add(PIER_H - 0.21, head, 0.48);
  add(PIER_H - 0.145, head, 0.4);
  add(PIER_H - 0.125, head, 0.26, 0.016);
  add(PIER_H - 0.102, head, 0.19, 0.016);
  const socket = [0.846, 0.846, 0.16];
  add(PIER_H - 0.097, socket, 0.22);
  add(PIER_H, socket, 0.31);

  const sides = 32;
  const g = new THREE.PlaneGeometry(1, 1, sides, rows.length - 1);
  const { position, uv } = g.attributes;
  const colors = [];
  // One quarter from the middle of the front face to the right.
  // Duplicate it by reflection so the two axes can taper independently.
  for (const { y, section: [w, d, radius], tint, reveal } of rows.reverse()) {
    const a = w / 2 - reveal, b = d / 2 - reveal;
    // Broad formwork faces on either side of the centre joint.
    // Pin both ends of each bevel so the normals turn at its edges.
    const r = radius;
    const quarter = [[0, b], [0.019, b], [a - r - 0.014, b],
      [a - r, b - 0.002], [a - r / 2, b - r / 2], [a - 0.002, b - r],
      [a, b - r - 0.014], [a, 0.019], [a, 0]];
    // Hold the seam between the two forms at a constant width
    // even as the chamfer rolls into the round neck.
    const round = THREE.MathUtils.smoothstep(y, lift(0.51), lift(0.9));
    const seam = 1 - THREE.MathUtils.smoothstep(y, PIER_H - 0.21, PIER_H - 0.125);
    quarter[0][1] -= 0.012 * seam;
    quarter[8][0] -= 0.012 * seam;
    for (let i = 1; i < 8; i++) {
      const t = THREE.MathUtils.lerp(0.05, Math.PI / 2 - 0.05, (i - 1) / 6);
      const p = quarter[i];
      p[0] += (a * Math.sin(t) - p[0]) * round;
      p[1] += (b * Math.cos(t) - p[1]) * round;
    }
    // Centre the board grain on each face to keep it vertical
    // even as the girth changes between the waist and the bearing.
    const run = [0];
    for (let i = 1; i < quarter.length; i++) {
      const [x, z] = quarter[i], [u, v] = quarter[i - 1];
      run.push(run[i - 1] + Math.hypot(x - u, z - v));
    }
    for (let i = 0; i <= sides; i++) {
      const index = 8 - Math.abs(i % 16 - 8);
      const [px, pz] = quarter[index];
      const x = i > 16 ? -px : px, z = i > 8 && i < 24 ? -pz : pz;
      const u = (i % 16 > 8 ? 2 * run[8] - run[index] : run[index]) + Math.floor(i / 16) * 2 * run[8];
      const k = colors.length / 3;
      position.setXYZ(k, x, y, z);
      // Two wraps around the shaft keep the board marks finer
      // than on the deep beams. Cool the two halves of each pour
      // slightly against the warmer, horizontally cast fascia.
      uv.setXY(k, u / (2 * run[8]), y / 6);
      const tone = tint * (index === 0 || index === 8 ? 1 - 0.54 * seam : 1);
      colors.push(tone * 0.905, tone * 0.98, tone * 1.135);
    }
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  // The UV seam runs down the centre of the outward face.
  const normal = g.attributes.normal, seam = new THREE.Vector3();
  for (let i = 0; i < normal.count; i += sides + 1) {
    seam.fromBufferAttribute(normal, i).setX(0).normalize();
    for (const j of [i, i + sides]) normal.setXYZ(j, 0, seam.y, seam.z);
  }
  return g;
}

// Both the long colonnades and the retaining wall below them
// shorten the last bay at either end to make room for the returns.
const CORNER_SET = 1.94;
export function pierOffset(i, bays, pitch) {
  return (i - bays / 2) * pitch + (i === 0 ? CORNER_SET : i === bays ? -CORNER_SET : 0);
}

// Cut the end of a casting on the corner diagonal at every height.
// The face of the course can step in and out across that diagonal.
function mitre(shape, side, offset = 0) {
  if (!side) return;
  const p = shape.attributes.position;
  for (let k = 0; k < p.count; k++) {
    if (side * p.getX(k) > 0) p.setX(k, p.getX(k) + side * (offset + p.getZ(k)));
  }
  shape.computeVertexNormals();
}

// The slender mast on the pool / Charlotte corner stands off the
// mitre. Carry the paired clips down both faces to the base flashing.
function cornerMast({ frames, mullions }, x, z) {
  const pole = (batch, section) => batch.add(new THREE.LatheGeometry(
    section.map(([r, y]) => new THREE.Vector2(r, ROOF + y)), 10), x - 0.28, 0, z + 0.28);
  pole(frames, [[0, -2.23], [0.058, -2.23], [0.058, -2.12], [0.029, -2.1],
    [0.029, 0.92], [0.047, 0.94], [0.047, 1.89], [0.083, 1.91],
    [0.083, 2.14], [0.067, 2.18], [0, 2.18]]);
  pole(mullions, [[0.042, 1.74], [0.124, 1.8], [0.124, 1.88], [0.082, 1.96]]);
  for (const h of [-2.22, -1.36, -0.54, -0.04]) {
    const base = h === -2.22, width = base ? 0.43 : 0.135, height = base ? 0.19 : 0.052;
    const batch = base ? mullions : frames;
    batch.box(width, height, 0.055, x + width / 2 - 0.18, ROOF + h, z + 0.178);
    batch.box(0.055, height, width, x - 0.178, ROOF + h, z + 0.18 - width / 2);
    batch.box(0.084, height, 0.21, x - 0.222, ROOF + h, z + 0.222, -Math.PI / 4);
  }
}

// The pool elevation shows compact, nearly square flood heads. Build
// one tilted casting in pivot space and repeat it over the roof fins.
function roofFlood({ frames, mullions, light }, trim) {
  const pieces = [], tilt = 0.94;
  const plate = (batch, w, h, d, x, y, z, rake = 0) => {
    const g = new THREE.BoxGeometry(w, h, d).rotateX(rake).translate(x, y, z);
    pieces.push([batch, g.rotateX(tilt)]);
  };
  // Fold the back of the housing down to a shallower cooling plate.
  const shell = casting([
    [-0.095, 0.46, 0.51, 0, 0], [-0.045, 0.618, 0.678, 0, 0],
    [0.028, 0.618, 0.678, 0, 0], [0.037, 0.60, 0.66, 0, 0],
  ], 0.022).rotateX(Math.PI / 2 + tilt);
  pieces.push([trim, shell]);
  for (let j = -3; j <= 3; j++) plate(frames, 0.016, 0.45, 0.034, j * 0.062, 0, -0.11);
  plate(frames, 0.56, 0.614, 0.016, 0, 0, 0.043);
  for (const side of [-1, 1]) {
    plate(frames, 0.029, 0.62, 0.061, side * 0.279, 0, 0.066);
    plate(frames, 0.53, 0.038, 0.061, 0, side * 0.291, 0.066);
  }
  // Five bright strips sit inside folded silver reflectors. Keep the
  // dark louvres ahead of the lenses so the light cuts off edge-on.
  for (let j = -2; j <= 2; j++) {
    const y = j * 0.108;
    plate(light, 0.46, 0.028, 0.009, 0, y, 0.055);
    for (const side of [-1, 1]) {
      plate(mullions, 0.494, 0.035, 0.006, 0, y + side * 0.031, 0.062, side * 0.57);
    }
    if (j < 2) plate(frames, 0.53, 0.014, 0.057, 0, y + 0.054, 0.078);
  }
  // The yoke stands level on the cap. Its two cheeks narrow at the
  // pivot and leave daylight between the back plate and the shoe.
  const foot = 0.085, pivot = 0.55, shoe = foot + 0.036 - pivot;
  pieces.push([frames, new THREE.BoxGeometry(0.42, 0.036, 0.26).translate(0, shoe - 0.018, 0)]);
  for (const side of [-1, 1]) {
    pieces.push([trim, casting([
      [shoe, 0.044, 0.156, side * 0.17, 0],
      [shoe + 0.14, 0.044, 0.108, side * 0.328, 0],
      [0.041, 0.044, 0.096, side * 0.328, 0],
    ], 0.009)]);
    pieces.push([mullions, new THREE.CylinderGeometry(0.041, 0.041, 0.077, 8)
      .rotateZ(Math.PI / 2).translate(side * 0.336, 0, 0)]);
  }
  return ([x, z], turn) => {
    for (const [batch, g] of pieces) batch.add(g.clone(), x, ROOF + pivot, z, turn);
  };
}

// On each elevation +Z points out of the building. Stop the two rows
// short of the corner so both bearings show against the stone return.
export function colonnade({ concrete, shade, trim, stone }, shadows, { x, z, w, d, floor, gallery, inset, rail }, facade) {
  const level = gallery - 1.26;
  const shoulder = [1.27, 1.42, 0.205], head = [0.76, 0.76, 0.16];
  const column = shaft(floor, level, gallery, shoulder, head);
  const { frames, mullions: aluminium, light } = facade;
  // The dark baffles sit inside bored openings, with only the
  // rolled edge below the concrete. Match the holes to the bezel.
  const bore = 0.125, segments = 12;
  const spin = section => new THREE.LatheGeometry(
    section.map(([r, h]) => new THREE.Vector2(r, h)), segments);
  const bezel = spin([[0.086, 0.03], [0.108, 0.001], [bore, -0.009], [0.151, 0.002]]);
  const reflector = spin([[0.047, 0.051], [0.064, 0.046], [0.089, 0.026]]);
  const lens = new THREE.CircleGeometry(0.049, segments).rotateX(Math.PI / 2);
  const flood = roofFlood(facade, trim);
  const railInset = rail - (x - w / 2);
  // The blades stand in front of the balcony edge. Keep their
  // spacing on the door axes, independent of the projecting faces.
  const westInset = railInset - 0.09, flankInset = inset - 0.63;
  // On the pool front the eight shafts divide the full distance
  // between corner bearings evenly. The other rows follow the dock,
  // terrace stairs and Little Hall below their central bays.
  const plazaPitch = (d - 2 * (inset + CORNER_SET)) / 7;
  const sidePitch = (w - 2 * inset) / 9;
  function elevation(turn, length, depth, bays) {
    const c = Math.cos(turn), s = Math.sin(turn);
    const at = (u, v) => [x + u * c + (depth / 2 + v) * s, z - u * s + (depth / 2 + v) * c];
    const box = (batch, u, v, y, width, h, thick) => {
      const [px, pz] = at(u, v);
      batch.box(width, h, thick, px, y, pz, turn);
    };

    const west = turn === -Math.PI / 2;
    // Bring the plaza row forward to meet the gaps in the balcony guard.
    const line = west ? westInset : flankInset;
    const pitch = west ? plazaPitch : (length - 2 * inset) / bays;
    const bearing = i => west ? (i - bays / 2) * pitch : pierOffset(i, bays, pitch);

    // Bay-sized soffit panels above a continuous shadow line. Return the
    // precast fascia around each corner over a narrower lower course.
    const half = length / 2;
    function soffitBay(i) {
      // Mitre both rows on the same diagonal. Move the last inner
      // joint behind the corner shaft so the inside cut has a full end.
      const soffit = PIER_H - 0.06;
      for (const [a, b] of [[0.46, 1.98], [2.02, 4.96]]) {
        const outer = a < 1;
        const joint = (index, depth) => {
          if (index < 0) return depth - half;
          if (index > bays) return half - depth;
          return THREE.MathUtils.clamp(bearing(index), b + 0.52 - half, half - b - 0.52);
        };
        const left = d => joint(i - 1, d), right = d => joint(i, d);
        // Pull the inner lights forward at the projecting stone wings.
        // Measure their spacing across the trapezoid at that depth.
        const wing = i <= 1 || i >= bays;
        const row = outer ? 1.22 : wing ? (west ? 2.33 : 2.56) : 3.28;
        const span = right(row) - left(row);
        // On the long uninterrupted bays the paired rows have three
        // fittings apiece. The middle pair aligns with the fascia joint.
        const count = Math.max(1, Math.round(span / 2.36));
        const shape = new THREE.Shape([
          new THREE.Vector2(left(a) + 0.02, -a), new THREE.Vector2(right(a) - 0.02, -a),
          new THREE.Vector2(right(b) - 0.02, -b), new THREE.Vector2(left(b) + 0.02, -b),
        ]);
        for (let j = 0; j < count; j++) {
          const t = left(row) + (j + 0.5) * span / count;
          const hole = new THREE.Path();
          hole.absarc(t, -row, bore, 0, Math.PI * 2, false);
          shape.holes.push(hole);
          const [sx, sz] = at(t, -row);
          frames.add(bezel.clone(), sx, soffit, sz);
          aluminium.add(reflector.clone(), sx, soffit, sz);
          light.add(lens.clone(), sx, soffit + 0.05, sz);
        }
        // The continuous roof bed closes the joints above the panels.
        // Only the underside needs drawing. Turn the formwork grain
        // along the fascia and shade the back edge against the wall.
        const slab = new THREE.ShapeGeometry(shape, segments / 2).rotateX(Math.PI / 2);
        const { position, uv } = slab.attributes;
        const colors = [];
        for (let k = 0; k < position.count; k++) {
          const u = position.getX(k), v = position.getZ(k);
          uv.setXY(k, v / 4, u / 8);
          const tone = outer ? 0.69 : 0.56 - 0.26 * THREE.MathUtils.smoothstep(-v, a, b);
          colors.push(tone, tone, tone * 1.05);
        }
        slab.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        const [sx, sz] = at(0, 0);
        concrete.add(slab, sx, soffit, sz, turn);
      }
    }

    // Fold the metal cap over the top of the concrete. End caps run
    // full width and the long ones butt against their inside edges.
    const capLength = bays === 7 ? length + 0.44 : length - 1.2;
    box(trim, 0, -0.19, ROOF - 0.115, capLength, 0.115, 0.82);
    box(frames, 0, 0.19, ROOF - 0.133, bays === 7 ? length + 0.46 : length + 0.3, 0.026, 0.08);
    box(trim, 0, -0.5, ROOF - 0.37, length - 1, 0.255, 0.22);
    // Keep the backing beams behind BOTH mitred lintels at the corners.
    box(trim, 0, -0.28, PIER_H + 0.22, length - 0.52, 0.48, 0.37);
    box(trim, 0, -0.32, PIER_H + 0.68, length - 0.52, ROOF - PIER_H - 0.81, 0.29);
    for (let i = 0; i <= bays + 1; i++) {
      const lo = i ? bearing(i - 1) : -half;
      const hi = i > bays ? half : bearing(i);
      const mid = (lo + hi) / 2, width = hi - lo;
      // Each rib masks a panel joint. A second, finer joint divides
      // the long panels halfway between the projecting ribs.
      const corner = i === 0 ? -1 : i > bays ? 1 : 0;
      const count = !corner && width > 5 ? 2 : 1;
      const panel = width / count - 0.026;
      for (let j = 0; j < count; j++) {
        const centre = lo + (j + 0.5) * width / count;
        const pour = (shape, offset) => {
          mitre(shape, corner, offset);
          const [px, pz] = at(centre, offset);
          concrete.add(shape, px, 0, pz, turn);
        };
        const face = casting([
          [PIER_H + LINTEL + 0.04, panel - 0.08, 0.43, 0, -0.055],
          [PIER_H + LINTEL + 0.12, panel, 0.54, 0, 0],
          [ROOF - 0.19, panel, 0.54, 0, 0],
          [ROOF - 0.115, panel, 0.51, 0, 0],
        ], 0.018, [0.38, 0.76, 0.81, 0.62]);
        // Horizontal board marks run across the faces of the pours.
        const uv = face.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getY(k) * 2, uv.getX(k) / 2);
        pour(face, -0.105);
        pour(casting([
          [PIER_H - 0.065, panel - 0.064, 0.44, 0, 0],
          [PIER_H + 0.025, panel, 0.51, 0, 0.035],
          [PIER_H + LINTEL, panel, 0.51, 0, 0.035],
        ], 0.015, [0.37, 0.75, 0.67]), -0.335);
      }
      // Raised seams return down the lip of the metal cap.
      const sheets = Math.round(width / 1.12);
      for (let j = 1; j < sheets; j++) {
        const t = lo + j * width / sheets;
        box(trim, t, -0.19, ROOF, 0.032, 0.036, 0.84);
        box(trim, t, 0.231, ROOF - 0.106, 0.032, 0.14, 0.022);
      }
      box(trim, mid, -0.018, PIER_H + LINTEL, width - 0.04, 0.04, 0.12);
      soffitBay(i);
    }
    for (let i = 0; i <= bays; i++) {
      const u = bearing(i), [px, pz] = at(u, -line);
      shadows.pad(px, floor, pz, 0.56, 0.74, turn, 1.18);
      shadows.pad(px, floor, pz, 0.58, 0.65, turn, 0.32, 0.66);
      concrete.add(column.clone(), px, 0, pz, turn);
      // The deep fins end just below the fascia, leaving a dark
      // underside over the lintel. Return the metal roof edge over
      // each projecting head and tuck the floodlight shoe behind it.
      const [bx, bz] = at(u, 0.37);
      const sill = PIER_H + LINTEL;
      const rib = casting([
        [sill - 0.056, 0.644, 0.71, 0, -0.026],
        [sill - 0.032, 0.704, 0.784, 0, -0.012],
        [sill + 0.024, 0.704, 0.784, 0, -0.012],
        [sill + 0.042, 0.67, 0.75, 0, -0.018],
        [sill + 0.179, 0.67, 0.75, 0, -0.018],
        [ROOF - 0.21, 0.67, 0.75, 0, -0.018],
        [ROOF - 0.058, 0.67, 0.75, 0, -0.018],
        [ROOF - 0.026, 0.65, 0.72, 0, -0.028],
      ], 0.026, [0.24, 0.43, 0.61, 0.52, 0.85, 0.8, 0.56, 0.41]);
      // Centre four vertical boards on the projecting face. Turn the
      // grain down each return and darken it where it meets the fascia.
      const { position, normal, uv, color } = rib.attributes;
      for (let k = 0; k < uv.count; k++) {
        const depth = position.getZ(k);
        const across = Math.abs(normal.getX(k)) > 0.7 ? depth : position.getX(k);
        uv.setXY(k, 0.5 + across / (4 * 0.67), (position.getY(k) - sill) / 6);
        const shade = 0.54 + 0.46 * THREE.MathUtils.smoothstep(depth, -0.21, 0.21);
        const tone = color.getX(k) * shade;
        color.setXYZ(k, tone, tone, tone);
      }
      concrete.add(rib, bx, 0, bz, turn);
      trim.add(casting([
        [ROOF - 0.026, 0.65, 0.72, 0, -0.028],
        [ROOF + 0.018, 0.65, 0.72, 0, -0.028],
        [ROOF + 0.027, 0.73, 0.8, 0, 0],
        [ROOF + 0.068, 0.73, 0.8, 0, 0],
        [ROOF + 0.085, 0.696, 0.771, 0, -0.008],
      ], 0.012), bx, 0, bz, turn);
      flood(at(u, 0.46), turn);
    }

    // Keep the outer arris of every shaft visible through the beam.
    // The long deck slabs butt into the two short returns.
    const front = -inset + 0.31;
    const pool = -railInset + 0.04;
    const face = west ? pool : front;
    const back = -5.53;
    const start = -half - (bays === 7 ? front : back);
    const stop = -start;
    // The deck bears on the flared shoulders. Pull the underside in
    // from the edge so daylight picks out the chamfer along each bay.
    box(shade, 0, (face + back) / 2, level + 0.22, stop - start, gallery - level - 0.22, face - back);
    box(trim, 0, (face + back - 0.26) / 2, level + 0.014, stop - start, 0.22, face - back - 0.26);
    // Recess the soffit between the beams. Stop at the door
    // heads on the glazed sides and run back to the fly loft on
    // the east where the masonry sits deeper than the curtain wall.
    const inner = turn === Math.PI / 2 ? -5.92 : -4.96;
    const lip = face - 0.35;
    // Board ends follow the cross beams. Ease the exposed lower edges
    // and darken the recesses against the wall and behind the fascia.
    function soffit(u, v, width, depth) {
      const slab = casting([
        [level - 0.024, width - 0.056, depth - 0.048, 0, 0],
        [level - 0.006, width - 0.024, depth - 0.016, 0, 0],
        [level + 0.07, width - 0.024, depth - 0.016, 0, 0],
      ], 0.009, [0.48, 0.3, 0.19]);
      const { position, uv, color } = slab.attributes;
      for (let i = 0; i < position.count; i++) {
        const a = u + position.getX(i), b = v + position.getZ(i);
        uv.setXY(i, a / 4, b / 8);
        const t = color.getX(i) * (b < inner + 0.1 ? 0.66 : 1);
        color.setXYZ(i, t, t, t * 1.06);
      }
      const [sx, sz] = at(u, v);
      concrete.add(slab, sx, 0, sz, turn);
    }
    for (let i = 0; i <= bays; i++) {
      const u = bearing(i);
      box(stone, u, (lip + inner) / 2, level - 0.15, 0.58, 0.3, lip - inner);
      if (i === bays) break;
      const clear = bearing(i + 1) - u - 0.58;
      const n = Math.ceil(clear / 2.4), step = clear / n;
      for (let k = 0; k < n; k++) {
        const centre = u + 0.29 + (k + 0.5) * step;
        soffit(centre, (lip + inner) / 2, step, lip - inner);
      }
    }
    // Close the four outside corners beneath the wraparound gallery.
    // The end runs own the full turn, from the flank fascia to the
    // first cross beam. Carry the soffit back to the stone return.
    if (bays === 7) {
      const outer = half + front - 0.35, beam = bearing(bays) + 0.29;
      const span = outer - beam, depth = lip - back;
      for (const side of [-1, 1]) {
        const u = side * (beam + span / 2);
        box(stone, u, back + 0.16, level - 0.15, span, 0.3, 0.32);
        for (const t of [0.25, 0.75]) {
          soffit(u, lip - t * (depth - 0.32), span, (depth - 0.32) / 2);
        }
      }
    }
    // The gallery turns on the intersection of the two fascia planes.
    // The plaza side projects farther than the stage side.
    const left = bays === 7 ? start : -half - (turn === 0 ? pool : front);
    const right = bays === 7 ? stop : half + (turn === 0 ? front : pool);
    const centre = (left + right) / 2, run = right - left;
    const [cx, cz] = at(centre, face);
    // Fold the outer edge down over a recessed bed. Mitre both ends of
    // the full-length flashing so the overhang continues around the turn.
    const wrap = (batch, profile) => {
      const strip = casting(profile, 0.003);
      mitre(strip, -1);
      mitre(strip, 1);
      batch.add(strip, cx, 0, cz, turn);
    };
    wrap(trim, [
      [gallery - 0.1, run, 0.044, 0, 0.151],
      [gallery - 0.054, run, 0.048, 0, 0.157],
      [gallery - 0.038, run, 0.3, 0, 0.031],
      [gallery + 0.012, run, 0.3, 0, 0.031],
    ]);
    wrap(frames, [
      [gallery - 0.15, run, 0.16, 0, 0.03],
      [gallery - 0.04, run, 0.16, 0, 0.03],
    ]);
    for (let j = 0; j <= bays + 1; j++) {
      const lo = j ? bearing(j - 1) : left, hi = j > bays ? right : bearing(j);
      const corner = j === 0 ? -1 : j > bays ? 1 : 0;
      // A narrow transverse joint divides the long casts. Leave the
      // shorter returns whole from the last bearing to the corner.
      const count = !corner && hi - lo > 5 ? 2 : 1;
      const step = (hi - lo) / count;
      const width = step - (corner ? 0 : 0.022);
      for (let i = 0; i < count; i++) {
        const [px, pz] = at(lo + (i + 0.5) * step, face);
        const fascia = casting([
          [level, width, 0.48, 0, -0.19],
          [level + 0.069, width, 0.57, 0, -0.16],
          [level + 0.17, width, 0.57, 0, -0.16],
          [gallery - 0.23, width, 0.57, 0, -0.16],
          [gallery - 0.145, width, 0.57, 0, -0.16],
          [gallery - 0.116, width, 0.52, 0, -0.17],
        ], corner ? 0.004 : 0.012, [0.28, 0.64, 0.76, 0.83, 0.64, 0.34]);
        mitre(fascia, corner);
        // Match the roof's horizontal board marks. Cool the concrete
        // under the projecting edge against the warmer pier faces.
        const { uv, color } = fascia.attributes;
        for (let k = 0; k < uv.count; k++) {
          uv.setXY(k, uv.getY(k) * 2, uv.getX(k) / 2);
          const t = color.getX(k);
          color.setXYZ(k, t * 0.91, t, t * 1.14);
        }
        concrete.add(fascia, px, 0, pz, turn);
      }
    }
  }
  cornerMast(facade, x - w / 2, z + d / 2);
  elevation(0, w, d, 9);
  elevation(Math.PI, w, d, 9);
  elevation(-Math.PI / 2, d, w, 7);
  elevation(Math.PI / 2, d, w, 7);
  trim.box(w - 0.48, 0.26, d - 0.48, x, PIER_H + 0.045, z);
  shade.box(w - 0.84, ROOF - PIER_H - 0.57, d - 0.84, x, PIER_H + 0.1, z);

  // The glazing uses these same bearings for the near reflections.
  return { x, z, level: gallery, top: PIER_H, shoulder, head,
    plazaPitch, west: [w / 2, westInset, plazaPitch], side: [d / 2, flankInset, sidePitch] };
}
