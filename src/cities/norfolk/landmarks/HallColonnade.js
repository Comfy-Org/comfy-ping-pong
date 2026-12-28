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
  // Carry the blade out from a short narrow foot. The bearing is
  // widest at the balcony and tapers continuously above the guard.
  const foot = [0.57, 0.77, 0.125];
  add(floor, foot, 0.2, 0.029);
  add(floor + 0.035, foot, 0.27, 0.029);
  add(floor + 0.061, foot, 0.56);
  add(floor + 0.18, foot, 0.64);
  // Sample the shadow without changing the slope at the beam.
  const fraction = 0.46 / (level - floor - 0.18);
  const taper = shoulder.map((v, i) => THREE.MathUtils.lerp(v, foot[i], fraction));
  add(level - 0.46, taper, 0.72);
  joint(level, shoulder, 0.63);
  add(level + 0.18, shoulder, 0.72);
  joint(gallery, shoulder, 0.75);
  // Above the shoulder a short lower lift gives way to two taller
  // pours. The head rounds out just below the soffit.
  for (const t of [0.28, 0.64]) {
    const y = gallery + t * (PIER_H - gallery);
    const section = shoulder.map((v, j) => THREE.MathUtils.lerp(v, head[j], t));
    joint(y, section, 0.76 - 0.09 * t);
  }
  // Only the last lift turns into a circular neck. Seat it in a
  // shallow socket partly buried in the soffit.
  add(PIER_H - 0.48, head, 0.55);
  add(PIER_H - 0.16, head, 0.36);
  add(PIER_H - 0.13, [0.89, 0.89, 0.16], 0.56);
  add(PIER_H, [0.89, 0.89, 0.16], 0.43);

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
    const quarter = [[0, b - 0.006], [0.016, b], [a - r - 0.014, b],
      [a - r, b - 0.002], [a - r / 2, b - r / 2], [a - 0.002, b - r],
      [a, b - r - 0.014], [a, 0.016], [a - 0.006, 0]];
    const round = THREE.MathUtils.smoothstep(y, gallery + (PIER_H - gallery) / 2, PIER_H - 0.48);
    for (let i = 0; i < quarter.length; i++) {
      const t = i * Math.PI / 16;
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
      uv.setXY(k, u / (4 * run[8]), y / 8);
      const tone = tint * (index === 0 || index === 8 ? 0.72 : 1);
      colors.push(tone, tone * 1.025, tone * 1.065);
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

// On each elevation +Z points out of the building. Stop the two rows
// short of the corner so both bearings show against the stone return.
export function colonnade({ concrete, shade, trim, stone }, shadows, { x, z, w, d, floor, gallery, inset, rail }, facade) {
  const level = gallery - 1.26;
  const shoulder = [1.42, 1.56, 0.25], head = [0.76, 0.76, 0.16];
  const column = shaft(floor, level, gallery, shoulder, head);
  const { frames, mullions: aluminium, light } = facade;
  // Turn the bezel back into a recessed reflector under each slab.
  const bezel = new THREE.LatheGeometry([
    new THREE.Vector2(0.113, -0.029), new THREE.Vector2(0.159, -0.029), new THREE.Vector2(0.175, 0.001),
  ], 16);
  const reflector = new THREE.LatheGeometry([
    new THREE.Vector2(0.084, -0.007), new THREE.Vector2(0.113, -0.029),
  ], 16);
  const lens = new THREE.CircleGeometry(0.084, 16).rotateX(Math.PI / 2).translate(0, -0.007, 0);
  // The long axis of each shallow flood pitches out over the coping.
  const tilt = 0.98;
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

    // The floods sit in short yokes on the projecting roof fins. Tilt
    // the whole head about the two trunnions, leaving the feet level.
    function flood(u) {
      const pivot = ROOF + 0.465;
      const [px, pz] = at(u, 0.51);
      box(frames, u, 0.46, ROOF + 0.085, 0.67, 0.055, 0.36);
      for (const sign of [-1, 1]) {
        box(trim, u + sign * 0.293, 0.51, ROOF + 0.14, 0.038, 0.38, 0.105);
        const [ax, az] = at(u + sign * 0.29, 0.51);
        aluminium.add(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8).rotateZ(Math.PI / 2), ax, pivot, az, turn);
      }
      const head = (batch, width, h, depth, offset, dx = 0, dy = 0) => {
        const plate = new THREE.BoxGeometry(width, h, depth).translate(dx, dy, offset).rotateX(tilt);
        batch.add(plate, px, pivot, pz, turn);
      };
      // The silver reflector shows through narrow horizontal slots.
      // Recess the strips behind the blades so they disappear edge-on.
      head(trim, 0.41, 0.71, 0.086, -0.083);
      head(frames, 0.53, 0.96, 0.074, -0.006);
      head(aluminium, 0.45, 0.88, 0.012, 0.037);
      for (const sign of [-1, 1]) {
        head(frames, 0.04, 0.96, 0.075, 0.068, sign * 0.245);
        head(frames, 0.45, 0.04, 0.075, 0.068, 0, sign * 0.46);
      }
      for (let j = 0; j < 8; j++) {
        const y = (j - 3.5) * 0.11;
        head(light, 0.392, 0.027, 0.009, 0.048, 0, y);
        if (j) head(frames, 0.45, 0.022, 0.059, 0.073, 0, y - 0.055);
      }
    }

    const west = turn === -Math.PI / 2;
    // Bring the plaza row forward to meet the gaps in the balcony guard.
    const line = west ? westInset : flankInset;
    const pitch = west ? plazaPitch : (length - 2 * inset) / bays;
    const bearing = i => west ? (i - bays / 2) * pitch : pierOffset(i, bays, pitch);

    // Bay-sized soffit panels above a continuous shadow line. Return the
    // precast fascia around each corner over a narrower lower course.
    const half = length / 2;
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
      // Carry the short faces through the corners, stopping the long
      // panels where they meet. Dark gaps expose the support above.
      const end = bays === 7 ? 0.46 : 4.96;
      const start = Math.max(lo, end - half), stop = Math.min(hi, half - end);
      if (stop - start > 0.06) {
        const u = (start + stop) / 2;
        // The two runs of precast soffit meet above the bearings.
        // A darker backing shows in the deep transverse panel joints.
        const span = stop - start;
        box(trim, u, -2.71, PIER_H + 0.014, span, 0.06, 4.5);
        for (const [a, b] of [[0.46, line - 0.043], [line + 0.043, 4.96]]) {
          // On the pool elevation three shallow bays of light line
          // the outer edge. The deeper panels behind keep a wider pitch.
          const outer = a < 1;
          const n = Math.max(1, Math.round(span / (west && outer ? 2.35 : 3.4)));
          const step = span / n;
          for (let j = 0; j < n; j++) {
            const centre = start + step * (j + 0.5);
            const v = -(a + b) / 2, [sx, sz] = at(centre, v);
            const slab = new THREE.BoxGeometry(step - 0.044, 0.096, b - a);
            const { position, uv } = slab.attributes;
            const colors = [];
            for (let k = 0; k < position.count; k++) {
              uv.setXY(k, (position.getX(k) + centre) / 4, (position.getZ(k) + v) / 8);
              const tone = outer ? 0.6 : 0.39;
              colors.push(tone, tone, tone);
            }
            slab.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
            concrete.add(slab, sx, PIER_H - 0.012, sz, turn);
            // The inner row sits in shade behind the column heads.
            if (step > 1.6) {
              const y = PIER_H - 0.06;
              frames.add(bezel.clone(), sx, y, sz);
              aluminium.add(reflector.clone(), sx, y, sz);
              (outer ? light : aluminium).add(lens.clone(), sx, y, sz);
            }
          }
        }
      }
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
        [ROOF - 0.058, 0.67, 0.75, 0, -0.018],
        [ROOF - 0.026, 0.65, 0.72, 0, -0.028],
      ], 0.026, [0.24, 0.43, 0.61, 0.85, 0.8, 0.41]);
      // Set out the formwork vertically from the centre of the fin.
      const uv = rib.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 2 + 0.5, uv.getY(k));
      concrete.add(rib, bx, 0, bz, turn);
      trim.add(casting([
        [ROOF - 0.026, 0.65, 0.72, 0, -0.028],
        [ROOF + 0.018, 0.65, 0.72, 0, -0.028],
        [ROOF + 0.027, 0.73, 0.8, 0, 0],
        [ROOF + 0.068, 0.73, 0.8, 0, 0],
        [ROOF + 0.085, 0.696, 0.771, 0, -0.008],
      ], 0.012), bx, 0, bz, turn);
      flood(u);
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
