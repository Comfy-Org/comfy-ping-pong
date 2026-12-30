import * as THREE from 'three';
import { casting } from './parts.js';

// The window heads meet the soffit. The roof edge also sets the deck elevations.
export const PIER_H = 17;
// The thin lintel runs behind the projecting upper course.
const LINTEL = 0.46;
export const ROOF = PIER_H + 2.57;

// The two tapers meet a straight-sided bearing through the entire
// depth of the gallery. Keep the base narrow at the arcade floor.
const FOOT = [0.72, 0.8, 0.17];
function shaft(floor, level, gallery, shoulder, head) {
  const rows = [];
  const add = (y, section, tint, reveal = 0) => rows.push({ y, section, tint, reveal });
  // Carry the blade out from a short narrow foot. The bearing is
  // widest at the balcony and tapers continuously above the guard.
  add(floor, FOOT, 0.28, 0.018);
  add(floor + 0.09, FOOT, 0.52);
  // The flat arris at the balcony runs through the depth of the
  // beam. The pours above it narrow towards a round bearing.
  const sectionAt = (a, b, t) => a.map((v, i) => THREE.MathUtils.lerp(v, b[i], t));
  const joint = (y, section, light) => {
    add(y - 0.023, section, light);
    add(y, section, light * 0.47, 0.012);
    add(y + 0.023, section, light);
  };
  add(level - 0.55, sectionAt(shoulder, FOOT, 0.55 / (level - floor - 0.09)), 0.62);
  joint(level, shoulder, 0.51);
  add(level + 0.25, shoulder, 0.61);
  const collar = PIER_H - 0.22;
  for (let i = 0; i < 3; i++) {
    const t = i / 3;
    joint(gallery + t * (collar - gallery), sectionAt(shoulder, head, t), 0.75 - 0.12 * t);
  }
  add(collar, head, 0.39);
  // The round neck ends in a recessed seat below the soffit.
  add(collar + 0.045, head, 0.33, 0.015);
  add(collar + 0.058, head, 0.17, 0.068);
  add(PIER_H, head, 0.16, 0.068);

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
    // The corner planes grow up the shaft before the last lift
    // rolls into the socket. Keep the central form joint below it.
    const round = THREE.MathUtils.smoothstep(y, gallery + (collar - gallery) / 3, collar);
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
      const face = index === 0 || index === 8 ? 0.56 : index === 4 ? 0.89 : 1;
      const tone = tint * THREE.MathUtils.lerp(face, 1, round);
      colors.push(tone, tone * 0.98, tone * 1.025);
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

// On each elevation +Z points out of the building. Stop the two rows
// short of the corner so both bearings show against the stone return.
export function colonnade({ concrete, shade, trim, stone }, shadows, { x, z, w, d, floor, gallery, inset, rail }, facade) {
  const level = gallery - 1.26;
  const shoulder = [1.54, 1.62, 0.34], head = [0.94, 0.94, 0.19];
  const column = shaft(floor, level, gallery, shoulder, head);
  const { frames, mullions: aluminium, light } = facade;
  // A shallow spun housing under the gallery. Run the section
  // from the recessed lens over the rolled rim up to the ceiling.
  const spun = profile => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 16);
  const drum = spun([[0.16, -0.146], [0.19, -0.146], [0.2, -0.128],
    [0.2, -0.051], [0.168, -0.031], [0.168, 0]]);
  const baffle = spun([[0.117, -0.106], [0.157, -0.146], [0.16, -0.146]]);
  const diffuser = new THREE.CircleGeometry(0.117, 16).rotateX(Math.PI / 2);
  // Turn the bezel back into a recessed reflector under each slab.
  const bezel = new THREE.LatheGeometry([
    new THREE.Vector2(0.113, -0.029), new THREE.Vector2(0.159, -0.029), new THREE.Vector2(0.175, 0.001),
  ], 16);
  const reflector = new THREE.LatheGeometry([
    new THREE.Vector2(0.084, -0.007), new THREE.Vector2(0.113, -0.029),
  ], 16);
  const lens = new THREE.CircleGeometry(0.084, 16).rotateX(Math.PI / 2).translate(0, -0.007, 0);
  // Press a rectangular well into the silver face of the rooftop
  // fittings. The four sloping sides catch light at different angles.
  const dish = new THREE.PlaneGeometry(1, 1, 3, 3).toNonIndexed();
  const p = dish.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i);
    const lip = Math.max(Math.abs(u), Math.abs(v)) > 0.4;
    p.setXYZ(i, Math.sign(u) * (Math.abs(u) > 0.4 ? 0.253 : 0.159),
      Math.sign(v) * (Math.abs(v) > 0.4 ? 0.243 : 0.078), lip ? 0.12 : 0.035);
  }
  dish.computeVertexNormals();
  const tilt = 0.65;
  dish.rotateX(tilt);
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
      const pivot = ROOF + 0.59;
      const [px, pz] = at(u, 0.51);
      box(frames, u, 0.46, ROOF + 0.085, 0.67, 0.055, 0.36);
      for (const sign of [-1, 1]) {
        box(trim, u + sign * 0.311, 0.51, ROOF + 0.14, 0.038, 0.51, 0.105);
        const [ax, az] = at(u + sign * 0.31, 0.51);
        aluminium.add(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8).rotateZ(Math.PI / 2), ax, pivot, az, turn);
      }
      const head = (batch, width, h, depth, offset, dx = 0, dy = 0) => {
        const plate = new THREE.BoxGeometry(width, h, depth).translate(dx, dy, offset).rotateX(tilt);
        batch.add(plate, px, pivot, pz, turn);
      };
      head(trim, 0.48, 0.44, 0.14, -0.115);
      head(frames, 0.58, 0.56, 0.108, -0.027);
      for (const sign of [-1, 1]) {
        head(frames, 0.04, 0.56, 0.1, 0.077, sign * 0.27);
        head(frames, 0.50, 0.04, 0.1, 0.077, 0, sign * 0.26);
      }
      aluminium.add(dish.clone(), px, pivot, pz, turn);
      head(trim, 0.28, 0.105, 0.03, 0.047);
      head(light, 0.22, 0.045, 0.04, 0.078);
    }

    const west = turn === -Math.PI / 2;
    const flank = bays === 9;
    // Bring the plaza row forward to meet the gaps in the balcony guard.
    const line = west ? westInset : flankInset;
    const pitch = west ? plazaPitch : (length - 2 * inset) / bays;
    const bearing = i => west ? (i - bays / 2) * pitch : pierOffset(i, bays, pitch);

    // Bay-sized soffit panels above a continuous shadow line. Return the
    // precast fascia around each corner over a narrower lower course.
    const half = length / 2;
    const capLength = bays === 7 ? length + 0.76 : length - 1.32;
    // Fold the dark coping over the face. Its underside is visible
    // above the pale sloping top of each precast section.
    box(frames, 0, -0.14, ROOF - 0.115, capLength, 0.16, 1.04);
    // Return the cap over the back of the parapet, and recess the
    // underside between the lintel and the two rows of soffit slabs.
    box(trim, 0, -0.5, ROOF - 0.37, capLength, 0.23, 0.22);
    // Set the bearing beam behind the projecting fascia. The recess
    // continues around the corner below the projecting vertical fins.
    box(trim, 0, -0.28, PIER_H + 0.22, length - 0.94, LINTEL, 0.37);
    box(trim, 0, -0.32, PIER_H + 0.22 + LINTEL, length - 0.94, ROOF - PIER_H - LINTEL - 0.325, 0.29);
    for (let i = 0; i <= bays + 1; i++) {
      const lo = i ? bearing(i - 1) : -half;
      const hi = i > bays ? half : bearing(i);
      const mid = (lo + hi) / 2, width = hi - lo;
      const panel = width - 0.046;
      // The fascia splits at midspan above each continuous lintel.
      // Keep the shorter corner returns in one piece.
      const leaves = width > 6 ? 2 : 1;
      const leaf = width / leaves;
      for (let j = 0; j < leaves; j++) {
        const [px, pz] = at(lo + leaf * (j + 0.5), 0);
        const bottom = PIER_H + LINTEL;
        // Spring the eave out over the lintel, then turn the upper
        // face back under the metal coping. Keep the rear edge plumb.
        const section = (y, front) => [y, leaf - 0.028, front + 0.375, 0, (front - 0.375) / 2];
        const face = casting([
          section(bottom + 0.04, -0.12),
          section(bottom + 0.29, 0.19),
          section(bottom + 0.36, 0.275),
          section(ROOF - 0.54, 0.275),
          section(ROOF - 0.19, 0.14),
          section(ROOF - 0.105, 0.12),
        ], 0.023, [0.19, 0.32, 0.64, 0.79, 0.61, 0.42]);
        // Mitre the returns through the entire rake. Each end panel
        // meets its neighbour at the same depth on both elevations.
        if (i === 0 || i > bays) {
          const side = i === 0 ? -1 : 1;
          const p = face.attributes.position;
          for (let k = 0; k < p.count; k++) {
            if (side * p.getX(k) > 0) p.setX(k, p.getX(k) + side * p.getZ(k));
          }
          face.computeVertexNormals();
        }
        // Horizontal board courses return across the bevelled ends.
        const uv = face.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getY(k) * 3.2, uv.getX(k) / 2 + j * 0.5);
        concrete.add(face, px, 0, pz, turn);
      }
      // The lower beam is set back from the fascia. End its
      // returns at the outer and inner faces of the adjoining lintel.
      const endBay = i === 0 || i > bays;
      const lintelEnd = flank ? -0.555 : -0.022;
      const setback = endBay ? -lintelEnd : 0;
      const lintelWidth = panel - setback;
      const axis = mid + (i === 0 ? 1 : -1) * setback / 2;
      const lintel = casting([
        [PIER_H - 0.065, lintelWidth - 0.064, 0.44, 0, 0],
        [PIER_H + 0.025, lintelWidth, 0.51, 0, 0.035],
        [PIER_H + LINTEL, lintelWidth, 0.51, 0, 0.035],
      ], 0.022, [0.28, 0.61, 0.52]);
      const [lx, lz] = at(axis, -0.335);
      concrete.add(lintel, lx, 0, lz, turn);
      box(trim, axis, -0.018, PIER_H + LINTEL, lintelWidth, 0.04, 0.12);
      // Carry the short faces through the corners, stopping the long
      // panels where they meet. Dark gaps expose the support above.
      // The short ends own the corner squares. Return the long soffits
      // to the same depth over the recessed side windows.
      const end = flank ? 4.96 : 0.46;
      const start = Math.max(lo, end - half), stop = Math.min(hi, half - end);
      if (stop - start > 0.06) {
        const u = (start + stop) / 2;
        // The two runs of precast soffit meet above the bearings.
        // A darker backing shows in the deep transverse panel joints.
        const span = stop - start;
        const depth = 4.96;
        box(trim, u, -(depth + 0.46) / 2, PIER_H + 0.038, span, 0.06, depth - 0.46);
        for (const [a, b] of [[0.46, line - 0.043], [line + 0.043, depth]]) {
          // On the pool elevation three shallow bays of light line
          // the outer edge. The deeper panels behind keep a wider pitch.
          const outer = a < 1;
          const n = Math.max(1, Math.round(span / (outer ? 2.35 : 3.4)));
          const step = span / n;
          for (let j = 0; j < n; j++) {
            const centre = start + step * (j + 0.5);
            const v = -(a + b) / 2, [sx, sz] = at(centre, v);
            const slab = new THREE.BoxGeometry(step - 0.044, 0.096, b - a);
            const { position, uv } = slab.attributes;
            const colors = [];
            for (let k = 0; k < position.count; k++) {
              uv.setXY(k, (position.getX(k) + centre) / 4, (position.getZ(k) + v) / 8);
              const tone = outer ? 0.5 : 0.31;
              colors.push(tone, tone, tone);
            }
            slab.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
            concrete.add(slab, sx, PIER_H + 0.024, sz, turn);
            // The inner row sits in shade behind the column heads.
            if (step > 1.6 && (outer || !flank)) {
              const y = PIER_H - 0.024;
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
      shadows.pad(px, floor, pz, FOOT[0], FOOT[1], turn, 1.18);
      shadows.pad(px, floor, pz, FOOT[0], FOOT[1], turn, 0.32, 0.66);
      concrete.add(column.clone(), px, 0, pz, turn);
      // The concrete bearing spans the gap between the outer beam
      // and the wall. Haunch its underside down to the round neck,
      // leaving the spaces between bearings recessed into the soffit.
      const [hx, hz] = at(u, 0);
      const rib = (y, width, outer, inner) => [y, width, inner - outer, 0, -(inner + outer) / 2];
      concrete.add(casting([
        rib(PIER_H - 0.22, 0.86, line - 0.49, line + 0.49),
        rib(PIER_H - 0.17, 0.94, line - 0.54, line + 0.54),
        rib(PIER_H - 0.08, 0.94, 0.51, 4.86),
        rib(PIER_H + 0.04, 1.02, 0.46, 4.96),
      ], 0.045, [0.32, 0.59, 0.43, 0.28]), hx, 0, hz, turn);
      // A folded face continues the pier axis up past the parapet.
      // Its two projecting cheeks frame a recessed central web.
      const base = PIER_H + LINTEL;
      const [bx, bz] = at(u, 0.31);
      concrete.add(casting([
        [base + 0.02, 0.68, 0.49, 0, -0.055],
        [base + 0.13, 0.78, 0.62, 0, 0],
        [ROOF + 0.04, 0.78, 0.62, 0, 0],
      ], 0.05, [0.24, 0.52, 0.64]), bx, 0, bz, turn);
      for (const side of [-1, 1]) {
        const [ax, az] = at(u + side * 0.293, 0.64);
        concrete.add(casting([
          [base + 0.12, 0.16, 0.1, 0, -0.05],
          [base + 0.21, 0.18, 0.28, 0, 0],
          [ROOF + 0.04, 0.18, 0.28, 0, 0],
        ], 0.024, [0.32, 0.69, 0.8]), ax, 0, az, turn);
      }
      box(trim, u, 0.39, ROOF + 0.04, 0.81, 0.045, 0.82);
      // Group the flank floods over the ends of the glazed run
      // and over the stage, leaving the intervening fins bare.
      if (!flank || [1, 6, 8].includes(turn === 0 ? i : bays - i)) flood(u);
    }

    // Keep the outer arris of every shaft visible through the beam.
    // The ends on the long sides butt into the two short returns.
    // Set the long balcony face into the middle of the bearings.
    // Both short elevations wrap out to the same projecting corners.
    const front = -flankInset + 0.22;
    const pool = -railInset + 0.04;
    const endFace = -inset + 0.31;
    const face = flank ? front : west ? pool : endFace;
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
    for (let i = 0; i <= bays; i++) {
      const u = bearing(i);
      box(stone, u, (lip + inner) / 2, level - 0.15, 0.58, 0.3, lip - inner);
      if (i === bays) break;
      const clear = bearing(i + 1) - u - 0.58;
      const n = Math.ceil(clear / 2.4), step = clear / n;
      for (let k = 0; k < n; k++) {
        const centre = u + 0.29 + (k + 0.5) * step;
        box(shade, centre, (lip + inner) / 2, level - 0.018, step - 0.038, 0.11, lip - inner);
        // Pair the lights on the end panels of each public bay,
        // keeping the central door axis and cross beams clear.
        if ((west || turn === 0) && (k === 0 || k === n - 1)) {
          const [px, pz] = at(centre, lip - 0.85);
          const ceiling = level - 0.018;
          frames.add(drum.clone(), px, ceiling, pz);
          aluminium.add(baffle.clone(), px, ceiling, pz);
          light.add(diffuser.clone(), px, ceiling - 0.106, pz);
        }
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
          box(shade, u, lip - t * (depth - 0.32), level - 0.018,
            span - 0.038, 0.11, (depth - 0.32) / 2 - 0.038);
        }
      }
    }
    // Return the facing over the ends of the short slabs at the corners.
    const left = bays === 7 ? start - 0.12 : -half + (turn === 0 ? -pool : -endFace);
    const right = bays === 7 ? stop + 0.12 : half - (turn === 0 ? -endFace : -pool);
    box(trim, (left + right) / 2, face + 0.054, gallery - 0.085, right - left, 0.087, 0.19);
    for (let j = 0; j <= bays + 1; j++) {
      const lo = j ? bearing(j - 1) : left, hi = j > bays ? right : bearing(j);
      const width = hi - lo;
      const [px, pz] = at((lo + hi) / 2, face);
      const fascia = casting([
        [level, width - 0.07, 0.36, 0, -0.23],
        [level + 0.16, width - 0.034, 0.57, 0, -0.16],
        [gallery - 0.14, width - 0.034, 0.57, 0, -0.16],
        [gallery - 0.075, width - 0.042, 0.41, 0, -0.11],
      ], 0.016, [0.36, 0.77, 0.87, 0.46]);
      // Match the horizontal pours along the roof beam.
      const uv = fascia.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getY(k) * 2, uv.getX(k) / 2);
      // The continuous balcony reads as pale aggregate between
      // the warmer piers. Cool the shadow beneath its projecting lip.
      const tint = fascia.attributes.color;
      for (let k = 0; k < tint.count; k++) {
        const t = tint.getX(k);
        tint.setXYZ(k, t * 0.94, t * 1.02, t * 1.14);
      }
      concrete.add(fascia, px, 0, pz, turn);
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
