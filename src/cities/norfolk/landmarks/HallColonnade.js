import * as THREE from 'three';
import { casting } from './parts.js';

// The window heads meet the soffit. The roof edge also sets the deck elevations.
export const PIER_H = 17;
// The outer soffit is also the bearing beam. Its inner edge runs
// just behind the heads, one step below the recessed ceiling.
const BEAM_Y = PIER_H - 0.24, BEAM_DEPTH = 2.81;
const FASCIA_Y = PIER_H + 0.47;
export const ROOF = PIER_H + 2.76;

// The two tapers meet a straight-sided bearing through the entire
// depth of the gallery. Keep the base narrow at the arcade floor.
const FOOT = [0.67, 0.77, 0.18];
function shaft(floor, level, gallery, shoulder, head) {
  const rows = [];
  const add = (y, section, tint, reveal = 0) => rows.push({ y, section, tint, reveal });
  // Carry the blade out from a short narrow foot. The bearing is
  // widest at the balcony and tapers continuously above the guard.
  add(floor, FOOT, 0.14, 0.023);
  add(floor + 0.036, FOOT, 0.21, 0.023);
  add(floor + 0.052, FOOT, 0.45);
  add(floor + 0.12, FOOT, 0.54);
  // The widest part of the pier runs through the depth of the
  // beam. The pours above it narrow towards a round bearing.
  const sectionAt = (a, b, t) => a.map((v, i) => THREE.MathUtils.lerp(v, b[i], t));
  const joint = (y, section, light) => {
    add(y - 0.023, section, light);
    add(y, section, light * 0.71, 0.007);
    add(y + 0.023, section, light);
  };
  const lower = y => sectionAt(FOOT, shoulder, (y - floor - 0.12) / (level - floor - 0.12));
  add(floor + 0.78, lower(floor + 0.78), 0.72);
  add(level - 0.55, lower(level - 0.55), 0.55);
  joint(level, shoulder, 0.51);
  add(level + 0.25, shoulder, 0.62);
  const collar = BEAM_Y - 0.048;
  const upper = t => sectionAt(shoulder, head, t);
  for (const t of [0, 0.29, 0.61]) {
    joint(gallery + t * (collar - gallery), upper(t), 0.69 - 0.09 * t);
  }
  // Preserve the four planes almost to the top. The short final
  // pour rolls into a round seat where it meets the downstand.
  for (const t of [0.74, 0.91, 0.97, 0.99]) {
    add(gallery + t * (collar - gallery), upper(t), 0.6 - 1.16 * (t - 0.74));
  }
  add(collar, head, 0.26);
  add(BEAM_Y + 0.012, head, 0.12, 0.012);

  const sides = 32;
  const g = new THREE.PlaneGeometry(1, 1, sides, rows.length - 1);
  const { position, uv } = g.attributes;
  const colors = [];
  // One quarter from the middle of the front face to the right.
  // Duplicate it by reflection so the two axes can taper independently.
  for (const { y, section: [w, d, radius], tint, reveal } of rows.reverse()) {
    const a = w / 2 - reveal, b = d / 2 - reveal;
    // Four broad diagonal faces flare out at gallery level. Clip the
    // tips of the rhombus and ease just the edges of each narrow land.
    // Keep the grain continuous across the ridge facing the plaza.
    const x = a - radius, z = b - radius;
    const quarter = [[0, b], [x - 0.024, b], [x, b - 0.006],
      [x + 0.024, b - 0.024], [a - radius / 2, b - radius / 2],
      [a - 0.024, z + 0.024], [a - 0.006, z], [a, z - 0.024], [a, 0]];
    // Confine the transition to the socket to the last lift.
    const round = THREE.MathUtils.smoothstep(y, gallery + 0.91 * (collar - gallery), collar);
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
      // The outer arris catches skylight down the whole shaft. Keep
      // the two returns in the shade of the balcony and roof beam.
      const exposure = (z / b + 1) / 2;
      const face = index >= 3 && index <= 5 ? 0.91 : 1;
      const tone = tint * THREE.MathUtils.lerp(face, 1, round) * (0.83 + 0.42 * exposure);
      colors.push(tone, tone * 1.015, tone * (1.14 - .1 * exposure));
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
// Open up the end bays under the solid stone wings. Leave the five
// glazed bays on the lobby plan and the east row on its street plinth.
const END_SPREAD = 0.58;
export function pierOffset(i, bays, pitch) {
  const shift = bays === 9 ? CORNER_SET - END_SPREAD : CORNER_SET;
  return (i - bays / 2) * pitch + (i === 0 ? shift : i === bays ? -shift : 0);
}

// The centre courses of the paving follow these same two lines.
export function pierLines({ rail, x, w, inset }) {
  return { westInset: rail - (x - w / 2) - 0.09, flankInset: inset - 0.63 };
}

// On each elevation +Z points out of the building. Stop the two rows
// short of the corner so both bearings show against the stone return.
export function colonnade({ concrete, shade, trim, stone }, shadows, { x, z, w, d, floor, gallery, inset, rail }, facade) {
  const level = gallery - 1.26;
  // Narrow blades seen from the pool, deeper in the direction of
  // the beams. The rail sockets and reflected piers share this taper.
  const shoulder = [1.21, 1.46, 0.39], head = [0.67, 0.71, 0.17];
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
  const tilt = 0.97;
  dish.rotateX(tilt);
  const railInset = rail - (x - w / 2);
  // The blades stand in front of the balcony edge. Keep their
  // spacing on the door axes, independent of the projecting faces.
  const { westInset, flankInset } = pierLines({ rail, x, w, inset });
  // The pool photograph shows seven equal openings including
  // the two stone bays. Set the outer fins on that grid too.
  // https://www.visitnorfolk.com/wp-content/uploads/2022/09/Chrysler-Hall-1200x900.jpeg
  const plazaPitch = (d - 2 * (inset + CORNER_SET)) / 7;
  const sidePitch = (w - 2 * inset) / 9;
  // Fade the shade of the projecting gallery over the landing.
  // Keep it on the podium, clear of the lower treads on both flights.
  const apron = offset => {
    const left = -w / 2 + westInset - offset, right = w / 2 - flankInset + offset;
    const end = d / 2 - flankInset + offset;
    return [[left, -end], [right, -end], [right, end], [left, end]];
  };
  shadows.patch(x, floor, z, 0, [[apron(-3.4), 0], [apron(-1.6), 0.35],
    [apron(-0.28), 0.18], [apron(0.91), 0]], 0.004);

  // Follow the clipped foot all the way to the paving, without
  // leaving square shadow corners outside the narrow bearing.
  const footprint = pad => {
    const a = FOOT[0] / 2 + pad, b = FOOT[1] / 2 + pad, r = FOOT[2] + pad * 0.58;
    return [[r - a, -b], [a - r, -b], [a, r - b], [a, b - r],
      [a - r, b], [r - a, b], [-a, b - r], [-a, r - b]];
  };
  const contact = [[footprint(-0.024), 0.86], [footprint(0.054), 0.56],
    [footprint(0.31), 0.19], [footprint(0.93), 0]];

  function elevation(turn, length, depth, bays) {
    const c = Math.cos(turn), s = Math.sin(turn);
    const at = (u, v) => [x + u * c + (depth / 2 + v) * s, z - u * s + (depth / 2 + v) * c];
    const box = (batch, u, v, y, width, h, thick) => {
      const [px, pz] = at(u, v);
      batch.box(width, h, thick, px, y, pz, turn);
    };

    // Form boards run across the bay. The light from the open side
    // falls away toward the recessed glass, especially below the deck.
    function soffit(u, v, y, width, depth, outer, inner) {
      const [px, pz] = at(u, v);
      // Fold only the visible lower face back into the continuous
      // bed. A narrow return shades each joint without a second lid.
      const slab = new THREE.PlaneGeometry(width, depth, 3, 4).rotateX(Math.PI / 2);
      const { position, uv } = slab.attributes;
      const colors = [];
      for (let k = 0; k < position.count; k++) {
        const a = position.getX(k), b = position.getZ(k);
        const end = Math.abs(a) > width * 0.4, edge = Math.abs(b) > depth * 0.4;
        const dx = end ? a : Math.sign(a) * (width / 2 - 0.034);
        const dz = edge || Math.abs(b) < 0.01 ? b : Math.sign(b) * (depth / 2 - 0.042);
        const t = dz / depth + 0.5;
        const tone = THREE.MathUtils.lerp(inner, outer, t * t) * (end || edge ? 0.47 : 1);
        position.setXYZ(k, dx, end || edge ? 0.026 : 0, dz);
        uv.setXY(k, (dx + u) / 4, (dz + v) / 8);
        colors.push(tone * 0.94, tone, tone * 1.18);
      }
      slab.computeVertexNormals();
      slab.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      concrete.add(slab, px, y, pz, turn);
    }

    // The floods sit in short yokes on the projecting roof fins. Tilt
    // the whole head about the two trunnions, leaving the feet level.
    function flood(u) {
      const pivot = ROOF + 0.39;
      const [px, pz] = at(u, 0.51);
      box(frames, u, 0.46, ROOF + 0.085, 0.67, 0.055, 0.36);
      for (const sign of [-1, 1]) {
        box(trim, u + sign * 0.311, 0.51, ROOF + 0.14, 0.038, 0.31, 0.105);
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

    const half = length / 2;
    // Run the ceiling past the clerestory and into the recessed stage
    // wall. The end elevations own both corners of the inner soffit.
    const lobbyDepth = 5.86, stageDepth = 6.54;
    const inside = turn === Math.PI / 2 ? stageDepth : lobbyDepth;
    const leftReturn = turn === 0 ? lobbyDepth : stageDepth;
    const rightReturn = turn === 0 ? stageDepth : lobbyDepth;
    // The folded cap in HallRoof closes the space between this
    // backing and the outside face, including the mitred corners.
    box(trim, 0, -0.36, ROOF - 0.41, length - 0.72, 0.31, 0.24);
    // Set the bearing beam behind the projecting fascia. The recess
    // continues around the corner below the projecting vertical fins.
    box(trim, 0, -0.32, BEAM_Y + 0.06, length - 0.94, ROOF - BEAM_Y - 0.165, 0.29);
    for (let i = 0; i <= bays + 1; i++) {
      const lo = i ? bearing(i - 1) : -half;
      const hi = i > bays ? half : bearing(i);
      const mid = (lo + hi) / 2, width = hi - lo;
      // Both courses turn on the same diagonal. Keep the back edge
      // short enough that the two soffits meet without overlapping.
      const mitre = (g, gap) => {
        if (i !== 0 && i <= bays) return;
        const sign = i === 0 ? -1 : 1;
        const p = g.attributes.position;
        for (let k = 0; k < p.count; k++) {
          if (sign * p.getX(k) > 0) p.setX(k, p.getX(k) + sign * (p.getZ(k) + gap / 2));
        }
        g.computeVertexNormals();
      };
      // The fascia splits at midspan. The short corner returns
      // turn the full depth of the projecting upper course.
      const faceGap = 0.018, beamGap = 0.024;
      const leaves = width > 6 ? 2 : 1;
      const leaf = width / leaves;
      for (let j = 0; j < leaves; j++) {
        const [px, pz] = at(lo + leaf * (j + 0.5), 0);
        // The tall upper panels stand proud of a paler continuous
        // belt. Turn their sloping drip back over the recessed joint
        // so the beam below stays legible against the open sky.
        const section = (y, front) => [y, leaf - faceGap, front + 0.375, 0, (front - 0.375) / 2];
        const face = casting([
          section(FASCIA_Y - 0.045, 0.08),
          section(FASCIA_Y + 0.018, 0.08),
          section(FASCIA_Y + 0.064, 0.29),
          section(FASCIA_Y + 0.12, 0.345),
          section(FASCIA_Y + 0.48, 0.345),
          section(ROOF - 0.38, 0.345),
          section(ROOF - 0.16, 0.345),
          section(ROOF - 0.055, 0.28),
        ], 0.012, [0.24, 0.17, 0.32, 0.62, 0.84, 0.77, 0.68, 0.32]);
        mitre(face, faceGap);
        // Carry the vertical boards across the full height. Project
        // the grain along the return again after cutting the mitre.
        const { position, uv, color } = face.attributes;
        for (let k = 0; k < uv.count; k++) {
          const along = lo + leaf * (j + 0.5) + position.getX(k);
          const y = position.getY(k);
          uv.setXY(k, along / 3.2, y / 8);
          const shade = 1 - THREE.MathUtils.smoothstep(Math.min(along - lo, hi - along), 0, 1.1);
          const tone = color.getX(k) * (1 - .18 * shade + .035 * Math.sin(1.7 * along + y));
          color.setXYZ(k, tone, tone * .985, tone * .96);
        }
        concrete.add(face, px, 0, pz, turn);
      }
      // One continuous cast beam per bay. Its underside carries the
      // outer row of lights and lands directly on the round heads.
      const course = (y, front) => [y, width - beamGap, BEAM_DEPTH + front, 0, (front - BEAM_DEPTH) / 2];
      const lintel = casting([
        course(BEAM_Y, 0.12), course(BEAM_Y + 0.074, 0.255),
        course(FASCIA_Y - 0.13, 0.255), course(FASCIA_Y - 0.09, 0.223),
        course(FASCIA_Y - 0.046, 0.08),
      ], 0.014, [0.48, 0.91, 0.94, 0.67, 0.25]);
      mitre(lintel, beamGap);
      const { position, normal, uv, color } = lintel.attributes;
      for (let k = 0; k < position.count; k++) {
        const across = Math.abs(normal.getY(k)) > 0.7 ? position.getZ(k) : position.getY(k);
        uv.setXY(k, across / 2.45, (mid + position.getX(k)) / 8);
        if (normal.getY(k) < -0.7) {
          const t = THREE.MathUtils.clamp(-position.getZ(k) / BEAM_DEPTH, 0, 1);
          const tone = 0.86 - 0.49 * t;
          color.setXYZ(k, tone, tone, tone * 1.09);
        }
      }
      const [lx, lz] = at(mid, 0);
      concrete.add(lintel, lx, 0, lz, turn);
      // The short elevations own the corner squares of the inner
      // ceiling. Align the outer lights with the bearing axes and
      // keep the inner lights centred on the wider recessed panels.
      for (const outer of [true, false]) {
        const margin = depth => outer ? 1.24 : flank ? depth : BEAM_DEPTH;
        const start = Math.max(lo, margin(leftReturn) - half);
        const stop = Math.min(hi, half - margin(rightReturn));
        const span = stop - start;
        if (span < 0.06) continue;
        const n = Math.max(1, Math.round(span / (outer ? 2.35 : 3.4)));
        const step = span / n, y = outer ? BEAM_Y : PIER_H - 0.024;
        const recess = inside - BEAM_DEPTH, v = outer ? -line : -BEAM_DEPTH - recess / 2;
        for (let j = 0; j < n; j++) {
          const centre = start + step * (j + 0.5);
          if (!outer) soffit(centre, v, y, step - 0.044, recess - 0.042, 0.41, 0.23);
          if (step > 1.6) {
            const [sx, sz] = at(centre, v);
            frames.add(bezel.clone(), sx, y, sz);
            aluminium.add(reflector.clone(), sx, y, sz);
            (outer ? light : aluminium).add(lens.clone(), sx, y, sz);
          }
        }
      }
    }
    for (let i = 0; i <= bays; i++) {
      const u = bearing(i), [px, pz] = at(u, -line);
      shadows.patch(px, floor, pz, turn, contact, 0.006);
      concrete.add(column.clone(), px, 0, pz, turn);
      // The fins pick up the folds of the piers above the lintel.
      // Draw the foot in under the fascia, then flare back to the
      // straight edge of the metal saddle at the floodlight.
      const [bx, bz] = at(u, 0.45);
      concrete.add(casting([
        [FASCIA_Y - 0.046, 0.58, 0.61, 0, -0.15],
        [FASCIA_Y + 0.031, 0.67, 0.8, 0, -0.055],
        [FASCIA_Y + 0.18, 0.68, 0.84, 0, -0.035],
        [ROOF - 0.14, 0.74, 0.91, 0, 0],
        [ROOF + 0.04, 0.74, 0.91, 0, 0, 0, 0.032],
      ], 0.132, [0.21, 0.44, 0.6, 0.73, 0.48]), bx, 0, bz, turn);
      box(trim, u, 0.42, ROOF + 0.04, 0.79, 0.045, 1.06);
      // Group the flank floods over the ends of the glazed run
      // and over the stage, leaving the intervening fins bare.
      if (!flank || [1, 6, 8].includes(turn === 0 ? i : bays - i)) flood(u);
    }

    // Keep the outer arris of every shaft visible through the beam.
    // The ends on the long sides butt into the two short returns.
    // Set the long balcony face into the middle of the bearings.
    // Both short elevations wrap out to the same projecting corners.
    const front = -flankInset + 0.06;
    const pool = -railInset + 0.12;
    const endFace = -inset + 0.31;
    const face = flank ? front : west ? pool : endFace;
    const back = -5.53;
    const start = -half - (bays === 7 ? front : back);
    const stop = -start;
    // The deck bears on the flared shoulders. Pull the underside in
    // from the edge to keep a dark bed below the flat gallery face.
    const ceiling = level - 0.018;
    box(shade, 0, (face + back) / 2, level + 0.18, stop - start, gallery - level - 0.18, face - back);
    // Set the granite bed above the panels so only the joints reveal it.
    box(trim, 0, (face + back - 0.26) / 2, ceiling + 0.084, stop - start, 0.14, face - back - 0.26);
    // Recess the soffit between the beams. Stop at the door
    // heads on the glazed sides and at the back of the slab above
    // the deeper masonry on the east.
    const inner = turn === Math.PI / 2 ? back : -5.18;
    const lip = face - 0.39, beamWidth = 0.82;
    for (let i = 0; i <= bays; i++) {
      const u = bearing(i);
      // Each short elevation owns the whole corner, including the
      // crossing beam. Trim the flank panels to its rear edge.
      if (!flank || (i > 0 && i < bays)) {
        box(stone, u, (lip + inner) / 2, ceiling - 0.23, beamWidth, 0.29, lip - inner);
      }
      if (i === bays) break;
      const left = flank && !i ? start : u + beamWidth / 2;
      const right = flank && i === bays - 1 ? stop : bearing(i + 1) - beamWidth / 2;
      const clear = right - left;
      const n = Math.ceil(clear / 2.4), step = clear / n;
      for (let k = 0; k < n; k++) {
        const centre = left + (k + 0.5) * step;
        soffit(centre, (lip + inner) / 2, ceiling, step - 0.032, lip - inner, 0.67, 0.23);
        // Pair the lights on the end panels of each public bay,
        // keeping the central door axis and cross beams clear.
        if ((west || turn === 0) && (k === 0 || k === n - 1)) {
          const [px, pz] = at(centre, lip - 0.85);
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
      const outer = half + front - 0.39, beam = bearing(bays) + beamWidth / 2;
      const span = outer - beam, depth = lip - back;
      for (const side of [-1, 1]) {
        const u = side * (beam + span / 2);
        box(stone, u, back + 0.16, level - 0.15, span, 0.3, 0.32);
        for (const t of [0.25, 0.75]) {
          soffit(u, lip - t * (depth - 0.32), ceiling, span - 0.038, (depth - 0.32) / 2 - 0.038,
            t === 0.25 ? 0.5 : 0.32, t === 0.25 ? 0.32 : 0.16);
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
        [level - 0.092, width - 0.047, 0.5, 0, -0.18],
        [level - 0.043, width - 0.034, 0.57, 0, -0.16],
        [level + 0.12, width - 0.034, 0.57, 0, -0.16],
        [gallery - 0.14, width - 0.034, 0.57, 0, -0.16],
        [gallery - 0.075, width - 0.042, 0.41, 0, -0.11],
      ], 0.016, [0.2, 0.48, 0.63, 0.74, 0.35]);
      // Match the horizontal pours along the roof beam.
      const uv = fascia.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getY(k) * 3.5, uv.getX(k) / 2);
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
  return { x, z, level: gallery, top: BEAM_Y, shoulder, head,
    plazaPitch, west: [w / 2, westInset, plazaPitch], side: [d / 2, flankInset, sidePitch] };
}
