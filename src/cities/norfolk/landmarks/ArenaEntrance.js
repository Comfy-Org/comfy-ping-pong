import * as THREE from 'three';
import { fixedSignals, flagColors } from '../materials.js';
import { Parts } from './parts.js';

// Two scraper panels per door pair. The pool trays sit on the raised
// vestibule floor, the side trays fit the existing recesses in the fan.
function scraper({ facade, fins, metal }, at, angle, half, back, floor) {
  const rail = (u, d, w, depth) =>
    metal.box(w, 0.006, depth, ...at(u, floor + 0.006, back + d), angle);
  facade.frames.box(2 * half, 0.006, 1.24, ...at(0, floor, back + 0.62), angle);
  const tread = new THREE.PlaneGeometry(2 * half - 0.08, 0.052).rotateX(-Math.PI / 2);
  for (let i = 0; i < 14; i++) {
    fins.add(tread.clone(), ...at(0, floor + 0.009, back + 0.087 + i * 0.082), angle);
  }
  for (const u of [-half + 0.019, 0, half - 0.019]) rail(u, 0.62, 0.038, 1.16);
  for (const d of [0.02, 1.22]) rail(0, d, 2 * half, 0.04);
}

// Flush curved slot in the last course. Each pair of door bays drains
// to a slotted cover centred on the intervening radial joint.
function fanDrain(joints, flag, d, length, pairs) {
  for (let i = 1; i < pairs; i += 2) {
    const mid = i / pairs;
    const at = (u, v) => flag(mid + u / length, d + v);
    const cover = [[-0.29, -0.12], [0.29, -0.12], [0.29, 0.12], [-0.29, 0.12]];
    joints.ribbon([...cover, cover[0]].map(([u, v]) => at(u, v)), 0.027, false);
    for (let j = -5; j <= 5; j++) {
      const u = j * 0.049;
      joints.ribbon([at(u, -0.081), at(u, 0.081)], 0.026, false);
    }
    for (const side of [-1, 1]) {
      const run = Array.from({ length: 5 }, (_, j) =>
        at(side * (0.29 + j * (length / pairs - 0.29) / 4), 0));
      joints.ribbon(run, 0.042, false);
    }
  }
}

// Splay two flush stone margins from the central pair of doors to the
// joints in the perimeter curb. Keep brick through the middle and ease
// the outside ends apart where the walk turns along the street.
function streetApproach({ apron, joints, streetWalk }, point, turn, span, radius, reach, spread) {
  for (const side of [-1, 1]) {
    const at = (t, offset) => {
      const d = THREE.MathUtils.lerp(reach, streetWalk - radius, t);
      const angle = THREE.MathUtils.lerp(spread / 6, span / 3, THREE.MathUtils.smoothstep(t, 0, 1));
      return point(turn + side * (angle + offset / (radius + d)), d);
    };
    const count = 8;
    const course = d => Array.from({ length: count + 1 }, (_, i) => at(i / count, d));
    apron.shape([...course(-0.23), ...course(0.23).reverse()]);
    joints.ribbon(course(0), 0.027, false);
    for (let i = 0; i < count; i++) {
      joints.ribbon([at(i / count, -0.23), at(i / count, 0.23)], 0.019, false);
    }
  }
}

// Local +Z faces the plaza. The fascia and apron follow the drum, but
// each pair of doors is flat and set on its own chord of the circle.
export function addEntrance(parts, cx, cz, radius, turn, span, ceiling, pool) {
  const { facade, fins, decks, metal, canopy, doors, apron, joints } = parts;
  const { frames, bands, light } = facade;
  const pairs = 6;
  const inset = pool ? 1.34 : 0.34;
  const opening = pool ? span - 2 * 0.88 / radius : span;
  const pitch = opening / pairs;
  const edge = turn - opening / 2;
  const point = (a, d) => [cx + (radius + d) * Math.sin(a), cz + (radius + d) * Math.cos(a)];

  // Let the entrance roof sweep out from the gallery and die back
  // into the circular spandrel over both jambs. The door chords and
  // thresholds below it stay on their own concentric radii.
  const projection = a => {
    const t = 2 * (a - turn) / span;
    // Hold a broad brow over the centre doors. Sweep the outer bays
    // back into the two deep jamb fins at the gallery spandrel.
    return (pool ? 1.32 : 0.89) * (1 - THREE.MathUtils.smoothstep(Math.abs(t), 0.36, 1));
  };
  const nose = offset => a => projection(a) + offset;
  // The outer edge rises with the cantilever. Pitch the whole section,
  // including the timber lining, from a level seat above the door heads.
  const rise = d => Math.max(0, d) * 0.052;
  function sweep(batch, back, front, y, h, angle = turn, width = span) {
    const curved = typeof front === 'function';
    const sections = curved ? Math.max(1, Math.round(18 * width / span)) : Math.ceil(width * radius);
    // Split the lining at the spring line so the lights under the
    // recessed part still sit flush, even in the deep central trays.
    const split = curved && back < 0;
    const g = new THREE.BoxGeometry(1, h, 1, sections, 1, split ? 2 : 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = angle + p.getX(i) * width;
      const offset = p.getZ(i) > 0 ? front : p.getZ(i) < 0 ? back : 0;
      const d = typeof offset === 'function' ? offset(a) : offset;
      const [x, z] = point(a, d);
      p.setXYZ(i, x, y + h / 2 + p.getY(i) + (curved ? rise(d) : 0), z);
    }
    g.computeVertexNormals();
    batch.add(g);
    return g;
  }

  // Line the canopy in separate timber trays. The joints break over
  // the jambs and the end trays follow the two angled pool returns.
  sweep(fins, -inset - 0.6, nose(0.21), 3.19, 0.38);
  // The pool entrance has four luminous blue panels between solid
  // returns. Keep the colour behind the folded rails, without lettering.
  const panels = new Parts();
  const bay = span / pairs;
  for (let i = 0; i < pairs; i++) {
    const a = turn - span / 2 + (i + 0.5) * bay;
    const width = bay - 0.078 / radius;
    if (pool && i > 0 && i < pairs - 1) {
      const panel = sweep(panels, nose(0.214), nose(0.25), 3.195, 0.361, a, width);
      const { position, uv } = panel.attributes;
      const tint = new THREE.Color(flagColors[1]);
      const colors = [];
      for (let j = 0; j < position.count; j++) {
        const strength = 0.48 + 0.47 * uv.getY(j);
        colors.push(tint.r * strength, tint.g * strength, tint.b * strength);
      }
      panel.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    } else {
      sweep(frames, nose(0.18), nose(0.26), 3.185, 0.38, a, width);
    }
    if (i) sweep(metal, nose(0.18), nose(0.289), 3.188, 0.38, a - bay / 2, 0.066 / radius);
  }
  if (!panels.empty) {
    const strip = panels.mesh(fixedSignals(), 'Pool entrance light band', { keepIndex: true });
    strip.castShadow = false;
    parts.group.add(strip);
  }
  sweep(metal, nose(0.16), nose(0.29), 3.554, 0.042);
  sweep(fins, -0.09, nose(0.16), 3.564, 0.052);
  sweep(canopy, -inset - 3.94, -inset - 0.3, 3.12, 0.08);
  sweep(fins, -inset - 0.31, nose(0.23), 3.153, 0.049);
  sweep(frames, nose(0.169), nose(0.232), 3.105, 0.093);
  sweep(metal, nose(0.222), nose(0.247), 3.114, 0.027);
  // Return timber between the ribs. Each bronze web runs from the
  // door head to the underside of the projecting drip.
  const rib = a => sweep(frames, -inset - 0.3, nose(0.19), 3.057, 0.105, a, 0.068 / radius);
  const tray = (a, width) => sweep(canopy, -inset - 0.3, nose(0.17), 3.12, 0.04, a, width - 0.068 / radius);
  for (let i = 0; i <= pairs; i++) rib(edge + i * pitch);
  for (let i = 0; i < pairs; i++) {
    const a = edge + (i + 0.5) * pitch;
    tray(a, pitch);
    // Recess the light strip in the outer edge between the ribs.
    sweep(fins, nose(-0.052), nose(0.138), 3.084, 0.044, a, pitch - 0.069 / radius);
    sweep(light, nose(-0.008), nose(0.081), 3.079, 0.012, a, pitch - 0.16 / radius);
  }
  sweep(light, -2.34, -2.1, 3.095, 0.03);

  // A pair of compact angled lights on the centre fascia post.
  const mountDepth = projection(turn) + 0.27;
  const [fx, fz] = point(turn, mountDepth);
  fins.box(0.194, 0.32, 0.16, fx, 3.56 + rise(mountDepth), fz, turn);
  for (const sign of [-1, 1]) {
    const yaw = turn + sign * 0.56;
    const mount = (batch, w, h, d, out) => batch.add(
      new THREE.BoxGeometry(w, h, d).rotateX(0.52),
      fx + out * Math.sin(yaw), 3.71 + rise(mountDepth) - out * 0.57, fz + out * Math.cos(yaw), yaw);
    mount(frames, 0.162, 0.146, 0.222, 0.177);
    mount(metal, 0.183, 0.164, 0.045, 0.267);
    mount(light, 0.135, 0.104, 0.014, 0.29);
  }

  // The lobby floor returns to the inner door line, with darker metal
  // thresholds inside the mapped drum.
  sweep(decks, -4.03 - inset, -0.28 - inset, 0.016, 0.018);
  sweep(frames, -3.91 - inset, -3.38 - inset, 0.034, 0.01);

  // A row of pendant drums behind the upper glass marks the entrance
  // from across the plaza. Hang each one between two vertical mullions.
  for (let i = 0; i < 8; i++) {
    const a = turn + (i - 3.5) * span / 8;
    const [x, z] = point(a, -2.61);
    const y = 7.52 + 0.32 * Math.abs(i - 3.5);
    frames.add(new THREE.CylinderGeometry(0.028, 0.028, ceiling - y, 6, 1, true), x, (ceiling + y) / 2, z);
    metal.add(new THREE.CylinderGeometry(0.35, 0.49, 0.17, 14), x, y + 0.22, z);
    light.add(new THREE.CylinderGeometry(0.43, 0.4, 0.32, 14), x, y, z);
    frames.add(new THREE.CylinderGeometry(0.42, 0.42, 0.045, 14, 1, true), x, y - 0.14, z);
  }

  const level = pool ? 0.032 : 0.018;
  if (pool) {
    // Fold the end lights into the deeper plaza vestibule. The
    // outer edges meet the adjacent stair windows at the shared post.
    for (const side of [-1, 1]) {
      const outer = turn + side * span / 2, inner = turn + side * opening / 2;
      const [x, z] = point(outer, -0.64);
      const [u, v] = point(inner, -inset - 0.3);
      rib(outer);
      tray((outer + inner) / 2, (span - opening) / 2);
      const w = Math.hypot(x - u, z - v);
      const yaw = Math.atan2(side * (v - z), side * (x - u));
      const mid = (x + u) / 2, depth = (z + v) / 2;
      // Fold the head panels and sloped bronze sill around the corner
      // on the actual glazing chord, back to the first gallery post.
      const strip = (batch, y, out, h, d) => batch.box(w, h, d,
        mid + Math.sin(yaw) * out, y, depth + Math.cos(yaw) * out, yaw);
      doors.add(new THREE.PlaneGeometry(w, 2.28), mid, 1.34, depth, yaw);
      fins.box(0.19, 3.19, 0.32, x, 0, z, outer);
      strip(fins, 2.48, 0.031, 0.64, 0.18);
      strip(bands, 2.643, 0.128, 0.436, 0.05);
      for (const y of [2.614, 3.074]) strip(metal, y, 0.15, 0.022, 0.044);
      strip(fins, 0, 0.017, 0.22, 0.23);
      const sill = new THREE.BoxGeometry(w, 0.032, 0.181).rotateX(0.17);
      metal.add(sill, mid + Math.sin(yaw) * 0.063, 0.229, depth + Math.cos(yaw) * 0.063, yaw);
      strip(metal, 0.158, 0.14, 0.049, 0.024);

      // The rectangular trays stop at the door bank. Cut the stone
      // between the last tray and the splayed sill to the same rays.
      const corners = [[u, v], [x, z], point(outer, 0), point(inner, 0)];
      const plan = new THREE.Shape(corners.map(([px, pz]) => new THREE.Vector2(px, -pz)));
      decks.add(new THREE.ExtrudeGeometry(plan, { depth: level, bevelEnabled: false }).rotateX(-Math.PI / 2));
    }
  }
  // Bed each threshold on its own radial stone and turn the front
  // edge down to the apron. Keep the six scraper trays at grade.
  const lip = pool ? 0 : 0.08;
  sweep(bands, -inset - 0.28, lip, 0, level - 0.005, turn, opening);
  for (let i = 0; i < pairs; i++) {
    sweep(decks, -inset - 0.28, lip, level - 0.006, 0.006,
      edge + (i + 0.5) * pitch, pitch - 0.021 / radius);
  }
  // Ease the exposed edge down to the paving before the side grilles.
  // Continue the slope past the two mitres at the pool entrance.
  const toe = pool ? 0.24 : 0.182;
  const bevel = new THREE.LatheGeometry([
    new THREE.Vector2(radius + lip - 0.012, level - 0.001),
    new THREE.Vector2(radius + 0.15, 0.016),
    new THREE.Vector2(radius + toe, 0.001),
  ], pairs * 4, turn - span / 2, span);
  decks.add(bevel, cx, 0, cz);
  // The field of plaza brick continues under the forks. Keep solid
  // stone at the thresholds and drain, joined by two flush courses
  // on the same rays as the pool landing and the street margins.
  const reach = pool ? 8.6 : 5.5;
  const angleAt = d => {
    const spread = pool ? (span - opening) * Math.min(1, d / 1.65) : 0;
    return opening + spread + 0.008 * Math.max(0, d - 0.63);
  };
  const flag = (u, d) => point(turn + (u - 0.5) * angleAt(d), d);
  const arc = d => Array.from({ length: pairs * 4 + 1 }, (_, i) => flag(i / (pairs * 4), d));
  const courses = pool ? [1.65, 3.32, 4.99, 6.66] : [1.65, 3.08, 4.51];
  const landing = courses[0], channel = reach - 0.52;
  const ray = u => [flag(u, 0), flag(u, 0.63), flag(u, landing)];
  apron.shape([...arc(0), flag(1, 0.63), ...arc(landing).reverse(), flag(0, 0.63)]);
  apron.shape([...arc(channel), ...arc(reach).reverse()]);
  for (const u of [1 / 3, 2 / 3]) {
    const half = pool ? 0.16 : 0.23;
    const at = (d, x) => flag(u + x / ((radius + d) * angleAt(d)), d);
    const rows = [...courses, channel];
    const strip = x => rows.map(d => at(d, x));
    apron.shape([...strip(-half), ...strip(half).reverse()]);
    joints.ribbon(strip(0), 0.022, false);
    for (const d of courses.slice(1)) joints.ribbon([at(d, -half), at(d, half)], 0.02, false);
  }
  if (parts.streetWalk) streetApproach(parts, point, turn, span, radius, reach, angleAt(reach));
  joints.ribbon(arc(toe + 0.012), 0.018, false);
  if (pool) {
    // Fill the two tapered returns below the angled sidelights. Carry
    // the gallery sill joint to the first radial cut on either side.
    for (const side of [-1, 1]) {
      const u = (side + 1) / 2;
      const sill = d => point(turn + side * span / 2, d);
      apron.shape([sill(0), sill(0.63), flag(u, courses[0]), flag(u, 0.63), flag(u, 0)]);
      joints.ribbon([sill(0.57), flag(u, 0.57)], 0.04, false);
    }
  }
  for (const d of [landing, channel, reach]) joints.ribbon(arc(d), 0.026, false);
  const drain = reach - 0.26;
  fanDrain(joints, flag, drain, (radius + drain) * angleAt(drain), pairs);
  for (let i = 0; i <= pairs; i++) {
    joints.ribbon(ray(i / pairs), 0.029, false);
    const cut = [flag(i / pairs, channel), flag(i / pairs, reach)];
    if (i % 2) {
      // Stop either side of the grille, leaving its slots open.
      joints.ribbon([cut[0], flag(i / pairs, drain - 0.12)], 0.034, false);
      joints.ribbon([flag(i / pairs, drain + 0.12), cut.at(-1)], 0.034, false);
    } else joints.ribbon(cut, 0.034, false);
    const a = edge + i * pitch;
    const [x, z] = point(a, -inset - 0.18);
    // The centre and two end posts carry the gallery grid. The
    // lighter intermediate stiles divide the broad glazed openings.
    const pier = i % (pairs / 2) === 0;
    const depth = pier ? 0.93 : 0.45;
    fins.box(pier ? 0.16 : 0.096, 3.13, depth, x, 0, z, a);
    const [sx, sz] = point(a, depth / 2 - inset - 0.18);
    frames.box(pier ? 0.12 : 0.08, 3.13, 0.05, sx, 0, sz, a);
    // Folded covers pick out the uprights across the head panels.
    // Wrap the foot of each post where it meets the stone sill.
    const cover = pier ? 0.135 : 0.09;
    const [tx, tz] = point(a, depth / 2 - inset - 0.146);
    metal.box(cover, 0.22, 0.038, tx, 0.038, tz, a);
    fins.box(cover + 0.042, 0.42, 0.074, tx, 2.63, tz, a);
    metal.box(cover, 0.023, 0.084, tx, 2.65, tz, a);
  }

  for (let j = 0; j < pairs; j++) {
    const a = edge + (j + 0.5) * pitch;
    const c = Math.cos(a), s = Math.sin(a);
    const at = (u, y, d) => [cx + (radius - inset + d) * s + u * c, y, cz + (radius - inset + d) * c - u * s];
    const box = (batch, u, y, d, w, h, depth) => batch.box(w, h, depth, ...at(u, y, d), a);

    // Fit both leaves and the transom to the clear chord at this
    // radius. The inner row has a shorter chord than the outer row.
    const chord = d => 2 * (radius - inset + d) * Math.tan(pitch / 2);
    const w = chord(-0.3), leaf = w / 2, inner = chord(-3.76);
    doors.add(new THREE.PlaneGeometry(w, 3.1), ...at(0, 1.57, -0.3), a);
    box(fins, 0, 2.48, -0.21, w, 0.12, 0.29);
    box(frames, 0, 2.49, -0.06, w, 0.06, 0.045);
    // Each door pair has a separate folded panel under the slab.
    // The dark rebate runs behind both lips and dies into the posts.
    box(fins, 0, 2.6, -0.203, w, 0.52, 0.175);
    box(bands, 0, 2.643, -0.115, w - 0.114, 0.436, 0.068);
    for (const y of [2.614, 3.074]) box(metal, 0, y, -0.086, w - 0.114, 0.022, 0.064);
    box(metal, 0, 0.015, -0.19, w, 0.047, 0.31);
    box(fins, 0, 0.05, -0.257, 0.107, 2.44, 0.15);
    scraper(parts, at, a, leaf - 0.12, pool ? -0.05 : inset + 0.2, pool ? level : 0);
    if (pool) {
      // One annular downlight per door chord in the deep timber soffit.
      const lamp = at(0, 3.103, 0.59);
      fins.add(new THREE.CylinderGeometry(0.15, 0.14, 0.04, 16), ...lamp);
      metal.add(new THREE.CylinderGeometry(0.13, 0.12, 0.013, 16), ...at(0, 3.079, 0.59));
      light.add(new THREE.CylinderGeometry(0.099, 0.099, 0.006, 16), ...at(0, 3.071, 0.59));
    }
    for (const side of [-1, 1]) {
      const centre = side * leaf / 2;
      // Recess the top rail under the transom and return the hinge
      // stile to the kick plate. The closer lies behind the glass.
      const hinge = side * (leaf - 0.094);
      box(fins, centre, 2.365, -0.26, leaf - 0.1, 0.115, 0.16);
      box(fins, hinge, 0.31, -0.26, 0.066, 2.055, 0.16);
      box(metal, hinge - side * 0.16, 2.345, -0.38, 0.31, 0.094, 0.09);
      box(metal, hinge - side * 0.32, 2.453, -0.405, 0.39, 0.026, 0.04);
      box(fins, hinge - side * 0.49, 2.468, -0.38, 0.06, 0.07, 0.09);
      box(metal, hinge - side * 0.18, 2.432, -0.405, 0.036, 0.025, 0.036);
      box(fins, centre, 0.06, -0.26, leaf - 0.1, 0.25, 0.16);
      box(metal, centre, 0.08, -0.172, leaf - 0.13, 0.17, 0.022);
      box(metal, centre, 0.99, -0.359, leaf - 0.1, 0.072, 0.09);
      const u = side * 0.155;
      metal.add(new THREE.CylinderGeometry(0.026, 0.026, 0.88, 12), ...at(u, 1.24, -0.116), a);
      for (const y of [0.88, 1.6]) {
        box(fins, u, y - 0.059, -0.287, 0.085, 0.118, 0.054);
        box(metal, u, y - 0.021, -0.19, 0.044, 0.042, 0.16);
      }
      // Return the panic rail to the inner door on two short arms.
      // The inner lights follow their own chord behind the threshold.
      const half = inner / 2, mid = side * half / 2;
      box(fins, mid, 0.044, -3.76, half - 0.1, 0.204, 0.132);
      box(fins, mid, 2.61, -3.76, half - 0.1, 0.13, 0.132);
      box(metal, mid, 1.02, -3.62, half - 0.09, 0.09, 0.12);
      for (const end of [-1, 1]) {
        box(fins, mid + end * (half / 2 - 0.108), 1, -3.704, 0.081, 0.13, 0.133);
      }
    }
    // The outer vestibule glass defines the mapped portal line.
    // Keep the second row with the recessed lobby glazing.
    facade.doors.add(new THREE.PlaneGeometry(inner, 2.4), ...at(0, 1.43, -3.76), a);
    if (!j) box(frames, -inner / 2, 0.02, -3.76, 0.14, 2.72, 0.22);
    box(frames, inner / 2, 0.02, -3.76, 0.14, 2.72, 0.22);
    box(frames, 0, 0.02, -3.76, 0.096, 2.72, 0.15);
    box(bands, 0, 2.74, -3.76, inner, 0.38, 0.24);
    box(light, 0, 2.79, -3.63, inner - 0.19, 0.1, 0.04);
  }
}
