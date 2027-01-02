import * as THREE from 'three';
import { castStone, concrete, concreteDeep, coping, travertine, hallDrape, hallScreenStone, granite, bowlLining, landingStone, stairStone } from '../materials.js';
import { hallStairs } from '../interiors/hallFrontage.js';
import { Parts, casting, roofSheets } from './parts.js';
import { STREET } from './Podium.js';
import { stairSlab } from './PlazaSteps.js';
import { hallRailings, RAIL_SILL } from '../props/ChryslerRailings.js';
import { BENCH_DEPTH } from '../props/ChryslerBenches.js';
import { Facade } from './Facade.js';
import { colonnade, pierOffset, pierLines, PIER_H, ROOF } from './HallColonnade.js';
import { ticketWindow } from './HallCounter.js';
import { hallBalcony } from './HallBalcony.js';
import { hallRoof, STAGE_TOP } from './HallRoof.js';

const STEPS = 7, RISE = 0.15, TREAD = 0.54;
const FLOOR = STEPS * RISE;
const GALLERY = FLOOR + 4.9;

// Seen through the pool windows, the pendants flare gradually from
// the suspension and then close to a point below the widest hoop.
function chandelier({ frames, light, mullions }, x, z) {
  const top = PIER_H - 1.73;
  frames.add(new THREE.CylinderGeometry(0.27, 0.18, 0.16, 16), x, PIER_H - 0.08, z);
  frames.box(0.06, PIER_H - top, 0.06, x, top, z);
  const radii = [0.23, 0.31, 0.41, 0.55, 0.73, 0.91, 0.72, 0.43, 0.17];
  const drop = 0.555;
  const prisms = [drop, drop + 0.075].map(h => {
    const profile = [[0, -h], [0.081, -h + 0.12], [0.063, -0.065], [0.022, 0]];
    const prism = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 5).toNonIndexed();
    prism.computeVertexNormals();
    return prism;
  });
  for (const [tier, r] of radii.entries()) {
    const y = top - tier * drop;
    const count = Math.round(2 * Math.PI * r / 0.225);
    // The central light links the tiers. Alternate lit and silvered
    // facets around it so the individual drops show even from the plaza.
    const next = radii[tier + 1] ?? 0.02;
    light.add(new THREE.CylinderGeometry(r * 0.54, next * 0.54, drop, count), x, y - drop / 2, z);
    mullions.add(new THREE.CylinderGeometry(r + 0.035, r + 0.01, 0.035, count), x, y, z);
    for (let i = 0; i < count; i++) {
      const angle = (i + 0.5 * (tier % 2)) * 2 * Math.PI / count;
      const crystal = prisms[i % 2].clone();
      (i % 3 ? light : mullions).add(crystal, x + r * Math.sin(angle), y, z + r * Math.cos(angle), angle);
    }
  }
}

// Behind the two inner doorways the red folds follow the rake of
// the stair. Cut each curtain to the low, closed portion of its flight
// so the passage beneath the upper treads stays completely open.
function stairScreens(group, { flights, floor, rise, run }) {
  const cloth = new Parts();
  for (const { foot, solid } of flights) {
    const span = solid.maxZ - solid.minZ - 0.08;
    const folds = Math.round(span / 0.23);
    const sheet = new THREE.PlaneGeometry(1, 1, folds * 6, 1);
    const { position, uv } = sheet.attributes;
    const shade = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i), z = solid.minZ + 0.04 + u * span;
      const top = FLOOR + Math.abs(z - foot) * rise / run - 0.418;
      const wave = 2 * Math.PI * folds * u;
      const x = solid.minX + 0.09 + 0.043 * Math.cos(wave) + 0.009 * Math.cos(2 * wave);
      position.setXYZ(i, x, uv.getY(i) ? top : floor + 0.012, z);
      // Folds facing away from the glass catch less light beneath the stringer.
      const light = (0.76 - 0.24 * Math.cos(wave)) * (1 - 0.24 * uv.getY(i));
      shade.setXYZ(i, light, light, light);
    }
    sheet.setAttribute('color', shade);
    sheet.computeVertexNormals();
    cloth.add(sheet);
  }
  group.add(cloth.mesh(hallDrape(), 'Pool entrance stair drapes', { keepIndex: true }));
}

/** A warm auditorium core, a wraparound gallery and twin flights in
 * the deep west lobby. All dimensions start at the inside of the glass. */
function foyer(group, facade, shade, x, z, w, d, bay, lights) {
  const wood = new Parts();
  const { frames, light } = facade;
  const west = x - w / 2;
  const balcony = GALLERY;
  const coreX = x + 3;
  wood.box(w - 16, PIER_H - FLOOR, d - 10, coreX, FLOOR, z);
  shade.box(w - 7, 0.46, d - 2.8, x + 2.1, balcony - 0.46, z);
  for (const dir of [-1, 1]) {
    light.box(w - 7, 0.13, 0.14, x + 2.1, balcony - 0.39, z + dir * (d / 2 - 1.4));
    // The flights climb outwards to landings at opposite ends of the gallery.
    const steps = 36, run = (2 * bay - 4.5) / steps, rise = (balcony - FLOOR) / steps;
    for (let i = 0; i < steps; i++) {
      const pz = z + dir * (3 + (i + 0.5) * run);
      const y = FLOOR + rise * (i + 1);
      shade.box(3.15, 0.48, run, west + 4, y - 0.48, pz);
      if (i % 3 === 0) frames.box(0.085, 1.02, 0.085, west + 2.5, y, pz);
    }
    // Continuous stringers carry both flights up to the gallery.
    // The landing joins the stair to the slab behind the curved wall.
    const slope = Math.atan2(rise, run), length = steps * Math.hypot(rise, run);
    const centre = z + dir * (3 + steps * run / 2);
    for (const [t, stringer] of [[2.41, facade.mullions], [5.59, frames]]) {
      stringer.add(new THREE.BoxGeometry(0.16, 0.45, length).rotateX(-dir * slope),
        west + t, (balcony + FLOOR) / 2 - 0.19, centre);
    }
    frames.add(new THREE.BoxGeometry(0.12, 0.13, length).rotateX(-dir * slope),
      west + 2.5, (balcony + FLOOR) / 2 + 1.1, centre);
    shade.box(5.78, 0.46, 4.3, west + 2.89, balcony - 0.46, z + dir * (3 + steps * run + 2.15));
  }
  // A continuous dress-circle fascia closes the gap between the
  // landings. The auditorium wall remains visible above the guard.
  const lip = west + 5.6;
  wood.box(0.3, 0.77, d - 2.8, lip, balcony - 0.53, z);
  light.box(0.12, 0.1, d - 2.8, lip - 0.12, balcony - 0.46, z);
  frames.box(0.11, 0.095, d - 2.8, lip, balcony + 1.02, z);
  for (let i = -12; i <= 12; i++) frames.box(0.067, 0.87, 0.068, lip, balcony + 0.2, z + (d - 2.8) * i / 24);
  // The front wall of the auditorium bows towards the lobby. Break
  // the walnut into chords so the highlights turn behind the glass.
  const radius = d / 2 - 5;
  const wall = i => {
    const t = i / 12 - 1;
    return [west + 10.9 - 2.75 * (1 - t * t), z + radius * t];
  };
  for (let i = 0; i < 24; i++) {
    const [a, b] = wall(i), [u, v] = wall(i + 1);
    const turn = Math.atan2(b - v, u - a);
    const chord = new THREE.BoxGeometry(Math.hypot(u - a, v - b) + 0.02, PIER_H - FLOOR, 0.22);
    // The auditorium map spans the full wall, including all 24 chords.
    const uv = chord.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setX(j, (i + uv.getX(j)) / 24);
    wood.add(chord, (u + a) / 2, (PIER_H + FLOOR) / 2, (b + v) / 2, turn);
    frames.box(0.22, PIER_H - GALLERY, 0.12, a - 0.14, GALLERY, b);
  }

  // Two tapered chandeliers in the tall central lobby. The smaller
  // side pendants follow the spacing of the long glass elevations.
  for (const side of [-1, 1]) {
    chandelier(facade, west + 3.9, z + side * bay);
    for (let i = 0; i < lights.count; i++) {
      const x0 = lights.start + (i + 0.5) * lights.pitch, z0 = z + side * (d / 2 - 2.4);
      frames.box(0.068, 3.65, 0.068, x0, PIER_H - 3.65, z0);
      frames.add(new THREE.CylinderGeometry(0.58, 0.58, 0.13, 12), x0, PIER_H - 3.65, z0);
      for (let j = 0; j < 10; j++) {
        const a = j * Math.PI / 5, h = j % 2 ? 1.37 : 1.95;
        light.box(0.12, h, 0.12, x0 + Math.cos(a) * 0.46, PIER_H - 3.65 - h, z0 + Math.sin(a) * 0.46, a);
      }
    }
  }
  group.add(wood.mesh(bowlLining(), 'Auditorium lining', { keepIndex: true }));
}

// The four secondary exits have solid pale leaves, set back in the
// stone. Keep the whole assembly behind the face of the arcade wall.
function pairedExit({ frames, mullions, bands, light }, box, place, top) {
  // A continuous dark rebate behind the leaves. The narrow stop on
  // each jamb returns across the head, just under the stone lintel.
  box(frames, 0, -0.81, 2.24, 0.15, FLOOR, top + 0.1);
  box(frames, 0, -0.654, 2.18, 0.19, top, top + 0.09);
  box(mullions, 0, -0.555, 2.14, 0.022, top + 0.044, top + 0.068);
  // A shallow, grooved saddle falls back to the flagstone floor.
  const saddle = new THREE.BoxGeometry(2.04, 0.022, 0.29);
  const edge = saddle.attributes.position;
  for (let i = 0; i < edge.count; i++) {
    if (edge.getZ(i) > 0 && edge.getY(i) > 0) edge.setZ(i, 0.107);
  }
  saddle.computeVertexNormals();
  place(mullions, saddle, 0, FLOOR + 0.011, -0.61);
  for (const v of [-0.604, -0.562, -0.52]) {
    box(bands, 0, v, 2.01, 0.014, FLOOR + 0.022, FLOOR + 0.026);
  }
  const grip = new THREE.CatmullRomCurve3([
    [0, -0.336, 0], [0, -0.336, 0.064], [0, -0.297, 0.104],
    [0, 0, 0.112], [0, 0.297, 0.104], [0, 0.336, 0.064], [0, 0.336, 0],
  ].map(p => new THREE.Vector3(...p)));
  for (const side of [-1, 1]) {
    const u = side * 0.503;
    box(frames, side * 1.047, -0.65, 0.066, 0.2, FLOOR, top);
    box(mullions, side * 1.049, -0.546, 0.026, 0.018, FLOOR, top);
    box(mullions, u, -0.71, 0.984, 0.09, FLOOR + 0.036, top - 0.016);
    // Fold the kick plate back under a fine bright edge. Match the
    // lower rail on the neighbouring glazed entrance.
    box(bands, u, -0.659, 0.951, 0.018, FLOOR + 0.056, FLOOR + 0.304);
    box(mullions, u, -0.649, 0.953, 0.018, FLOOR + 0.297, FLOOR + 0.313);
    const pull = side * 0.144, mid = FLOOR + 1.18;
    place(frames, new THREE.TubeGeometry(grip, 18, 0.021, 8), pull, mid, -0.659);
    for (const h of [mid - 0.336, mid + 0.336]) {
      place(frames, new THREE.CylinderGeometry(0.058, 0.058, 0.018, 16)
        .rotateX(Math.PI / 2), pull, h, -0.657);
      place(mullions, new THREE.CylinderGeometry(0.038, 0.044, 0.012, 16)
        .rotateX(Math.PI / 2), pull, h, -0.643);
    }
    // Set one small downlight over each leaf, flush with the soffit.
    place(frames, new THREE.CylinderGeometry(0.104, 0.098, 0.022, 16), u, top + 0.085, -0.248);
    place(light, new THREE.CylinderGeometry(0.073, 0.073, 0.008, 16), u, top + 0.072, -0.248);
  }
}

// The tall travertine leaves run straight across the two stage bays.
// Break the setting-out at the pier so the shorter return ends on a
// full panel, even where the corner column is set in from the end.
function screenLeaves(span, split) {
  const breaks = split ? [0, split, span] : [0, span];
  const leaves = [];
  for (let i = 1; i < breaks.length; i++) {
    const start = breaks[i - 1], run = breaks[i] - start;
    const count = Math.round(run / 1.92), width = run / count;
    for (let j = 0; j < count; j++) {
      leaves.push({ centre: start + (j + 0.5) * width - span / 2, width });
    }
  }
  return leaves;
}

// Cut two recessed beds through the tall travertine faces and their
// returns. Six intervals per course leave room for a short shadow
// below each lip without stretching the book-matched grain.
function screenBed(p, i, height) {
  const y = p.getY(i), sign = Math.sign(y);
  const row = Math.round(Math.abs(y) * 18 / height);
  if (row < 2 || row > 4) return 1;
  const offset = row - 3;
  p.setY(i, sign * (height / 6 + offset * 0.043));
  if (p.getZ(i) < 0) return 1;
  if (!offset) {
    p.setZ(i, p.getZ(i) - 0.014);
    return 0.76;
  }
  return sign * offset < 0 ? 0.89 : 1;
}

// Vein-cut stone turns the corners behind the two outermost piers.
// Carry the vertical joints straight past the gallery. The back of the
// recessed panel bed meets the solid return at the edge of the glass.
function stoneScreen({ panels, trim, cuts }, x, z, turn, width, entrance, face, { corner = 0, overhang = 0, split = 0 } = {}) {
  const c = Math.cos(turn), s = Math.sin(turn);
  // Draw the ground floor back beneath the gallery. The upper
  // leaves sit on a continuous stone sill over a deep shadow joint.
  const sill = GALLERY + 0.14;
  const box = (parts, u, v, w, depth, bottom, top) =>
    parts.box(w, top - bottom, depth, x + u * c + v * s, bottom, z - u * s + v * c, turn);
  // A deep lintel spans the lower wall, closing the joint between
  // the recessed ground storey and the projecting gallery sill.
  const head = GALLERY - 1.26;
  box(trim, 0, -0.32, width - 0.04, 0.72, head, GALLERY);
  if (entrance) {
    const opening = 2.48, cheek = (width - opening) / 2, top = FLOOR + 2.68;
    const place = (parts, shape, u, y, v) =>
      parts.add(shape, x + u * c + v * s, y, z - u * s + v * c, turn);
    for (const sign of [-1, 1]) {
      const u = sign * (width - cheek) / 2;
      box(trim, u, -0.41, cheek - 0.04, 0.88, FLOOR, FLOOR + 0.17);
      // Two full-height stone leaves on each cheek. Fold the arrises
      // into the joint, keeping one continuous grain across both.
      const base = FLOOR + 0.17;
      const joint = [-cheek / 2, -0.03, -0.016, -0.006, 0.006, 0.016, 0.03, cheek / 2];
      const slab = new THREE.BoxGeometry(cheek, head - base, 1, joint.length - 1);
      const p = slab.attributes.position, tones = [];
      for (let i = 0; i < p.count; i++) {
        const offset = joint[Math.round((p.getX(i) / cheek + 0.5) * (joint.length - 1))];
        p.setX(i, offset);
        const groove = p.getZ(i) > 0 && Math.abs(offset) < 0.02;
        const deep = Math.abs(offset) < 0.01;
        if (groove) p.setZ(i, deep ? 0.472 : 0.493);
        const tone = groove ? (deep ? 0.38 : 0.82) : 1;
        tones.push(tone, tone, tone);
      }
      slab.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
      slab.computeVertexNormals();
      place(panels, slab, u, (head + base) / 2, -0.4);
      const jamb = new THREE.BoxGeometry(0.21, head - FLOOR, 0.92);
      const pos = jamb.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        if (pos.getZ(i) > 0) pos.setX(i, pos.getX(i) + sign * 0.18);
      }
      jamb.computeVertexNormals();
      place(panels, jamb, sign * 1.135, (head + FLOOR) / 2, -0.38);
    }
    box(panels, 0, -0.36, opening, 0.84, top + 0.09, head);
    pairedExit(entrance, box, place, top);
  } else {
    box(trim, 0, -0.22, width - 0.04, 0.48, FLOOR, head);
    box(trim, 0, -0.19, width - 0.04, 0.5, FLOOR, FLOOR + 0.19);
  }
  // Extend the corner to the mitre without moving the glass jamb.
  const span = width + overhang;
  const centre = corner * overhang / 2;
  // Hold the dark backing behind the deepest cut. Cap the exposed
  // ledge with a sloping sill from the gallery up to the first bed.
  const leaves = screenLeaves(span, split);
  const back = face - 0.36;
  // Stop the bed inside the corner. Its end would otherwise show
  // through the stepped courses on the perpendicular elevation.
  const cutback = corner ? 0.46 : 0;
  box(trim, centre - corner * cutback / 2, back - 0.16, span - cutback - 0.04, 0.32, GALLERY, PIER_H);
  panels.pier(x + centre * c, z - centre * s, turn, [
    [GALLERY, span - 0.04, face - back, 0, (back + face) / 2],
    [sill, span - 0.04, 0.24, 0, back + 0.12],
  ]);
  box(panels, centre, face / 2, span - 0.025, face + 0.07, GALLERY - 0.19, GALLERY + 0.02);
  // At the stage the upper wall bridges two different ground-floor
  // setbacks. Close both ends of each cantilever back to the lintel.
  for (const end of corner ? [-corner] : [-1, 1]) {
    const jamb = end * (width / 2 - 0.1);
    box(panels, jamb, back - 0.13, 0.2, 0.46, GALLERY, PIER_H);
  }
  const levels = [[sill, PIER_H, face, span, centre]];
  if (!entrance) levels.push([FLOOR + 0.19, head, 0.1, width, 0]);
  for (const [base, top, out, run, offset] of levels) {
    const upper = base === sill;
    const columns = upper ? leaves.length : Math.ceil(run / 1.88);
    const rise = top - base;
    const h = rise - (upper ? 0.032 : 0), depth = 0.32;
    const y = (base + top) / 2;
    for (let i = 0; i < columns; i++) {
      const leaf = upper ? leaves[i] : null;
      const pitch = leaf ? leaf.width : run / columns;
      const u = offset + (leaf ? leaf.centre : (i + 0.5) * pitch - run / 2);
      const mitre = upper && ((corner < 0 && i === 0) || (corner > 0 && i === columns - 1));
      // The corner slabs carry the vein through all three courses.
      // Retain intermediate vertices for light falloff at both ends.
      const slab = new THREE.BoxGeometry(pitch - (upper ? 0.009 : 0.018), h, depth, 4, upper ? 18 : 4, 1);
      const { position: p, uv, normal } = slab.attributes;
      const colors = [];
      for (let j = 0; j < p.count; j++) {
        // Fold the four arrises back into the mortar bed.
        const a = p.getX(j), b = p.getY(j);
        const edge = Math.abs(a) > pitch * 0.4 || Math.abs(b) > h * 0.49;
        if (edge && p.getZ(j) > 0) p.setZ(j, p.getZ(j) - 0.018);
        if (a && Math.abs(a) < pitch * 0.4) p.setX(j, Math.sign(a) * (pitch / 2 - 0.052));
        const bed = upper ? screenBed(p, j, h) : 1;
        if (Math.abs(b) > h * (upper ? 0.42 : 0.2) && Math.abs(b) < h * 0.49) {
          p.setY(j, Math.sign(b) * (h / 2 - 0.046));
        }
        // Project the veins after folding the edges. Otherwise a
        // quarter of the texture is compressed into each bevel.
        if (upper && normal.getZ(j) > 0) {
          uv.setXY(j, 0.5 + p.getX(j) / pitch, 0.5 + p.getY(j) / rise);
        }
        // Return the two upper leaves on the same mitre. The
        // recessed lower storey stays behind the continuous sill.
        if (mitre && corner * a > 0) {
          p.setX(j, p.getX(j) - corner * (depth / 2 - p.getZ(j)));
        }
        const light = upper ? 1.14 * bed : 0.71;
        const tone = (edge ? 0.8 : 1) * light;
        colors.push(tone, tone, tone);
      }
      slab.computeVertexNormals();
      slab.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      if (upper) cuts.set(slab, { leaf: i, row: 0, courses: 3 });
      const v = out - depth / 2;
      panels.add(slab, x + u * c + v * s, y, z - u * s + v * c, turn);
    }
  }
}

// Both wings return from the projecting stone face to the front
// of the recessed window jamb. Carry the same three stone courses
// round the reveal, shading the inner edge under the gallery roof.
function galleryReveal({ panels, cuts }, start, end) {
  const turn = Math.atan2(start[1] - end[1], end[0] - start[0]);
  const width = Math.hypot(end[0] - start[0], end[1] - start[1]);
  const base = GALLERY + 0.14, height = PIER_H - base;
  // Leave the cut edge just behind the face to avoid coplanar ends.
  // Thicken the return at the glass stop and ease the outer arris.
  // Opposite jambs expose opposite sides of the same section.
  const run = width - 0.04;
  const profile = [
    [0, 0.15], [0.12, 0.15], [0.28, 0.1],
    [THREE.MathUtils.lerp(0.28, run - 0.05, 0.5), 0.1], [run - 0.05, 0.1], [run, 0.078],
  ];
  const slab = new THREE.BoxGeometry(1, height, 1, profile.length - 1, 18, 1);
  const { position, uv } = slab.attributes;
  const colors = [];
  for (let i = 0; i < position.count; i++) {
    const [distance, half] = profile[Math.round((position.getX(i) + 0.5) * (profile.length - 1))];
    const side = Math.sign(position.getZ(i));
    position.setX(i, distance - run / 2);
    position.setZ(i, half);
    const bed = screenBed(position, i, height);
    position.setZ(i, side * position.getZ(i));
    uv.setXY(i, distance / run, 0.5 + position.getY(i) / height);
    const tone = bed * (0.32 + 0.68 * THREE.MathUtils.smoothstep(distance, 0, run));
    colors.push(tone, tone, tone);
  }
  slab.computeVertexNormals();
  slab.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  panels.add(slab, (start[0] + end[0]) / 2, base + height / 2, (start[1] + end[1]) / 2, turn);
  cuts.set(slab, { leaf: 0, row: 0, courses: 3 });
}

// Use a uniform cut of stone across tall wings, the stage wall and
// shallow lintels. Shade the courses tucked beneath both overhangs.
function cladding({ panels, cuts, group }) {
  // Keep the original panel order through the shade calculation. The
  // position in this list seeds the tint on all the other elevations.
  const screens = new Parts();
  for (const [i, g] of panels.list.entries()) {
    const { position, normal, uv, color } = g.attributes;
    const tint = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
    const cut = cuts.get(g);
    const offset = (i * 0.376) % 1;
    for (let k = 0; k < position.count; k++) {
      const x = position.getX(k), y = position.getY(k), z = position.getZ(k);
      if (cut) {
        // Box UVs run edge to edge even at the folded jambs. Pair the
        // two halves of a vein and carry it across all three courses.
        const { leaf, row, courses } = cut;
        const u = leaf % 2 ? 1 - uv.getX(k) : uv.getX(k);
        uv.setXY(k, (Math.floor(leaf / 2) % 4 + u) / 4, (row + courses * uv.getY(k)) / 3);
      } else {
        const u = Math.abs(normal.getX(k)) > 0.5 ? z : x;
        const v = Math.abs(normal.getY(k)) > 0.5 ? z : y;
        uv.setXY(k, u / 3.3 + offset, v / 3.8);
      }
      // Above the soffit the shade falls away from the foot of the drum.
      const eave = y > PIER_H
        ? 0.66 - 0.42 * THREE.MathUtils.smoothstep(y, ROOF - 0.3, ROOF + 2)
        : 1 - THREE.MathUtils.smoothstep(PIER_H - y, 0, 2.6);
      const beam = 1 - THREE.MathUtils.smoothstep(Math.abs(y - GALLERY + 0.52), 0, 1.9);
      const exposure = color?.getX(k) ?? 1;
      const tone = exposure * (0.89 + 0.11 * offset) * (1 - 0.59 * eave - 0.4 * beam);
      if (cut) {
        // Cool reflected light at the sill gives way to warmer bounced
        // light beneath the soffit. Keep the folded reveals in shade.
        const height = THREE.MathUtils.smoothstep(y, GALLERY, PIER_H);
        const light = tone * (1.08 - 0.18 * Math.abs(normal.getY(k)));
        tint.setXYZ(k, light * (0.94 + 0.12 * height), light, light * (1.06 - 0.17 * height));
      } else tint.setXYZ(k, tone, tone, tone);
    }
    g.setAttribute('color', tint);
    if (cut) screens.list.push(g);
  }
  panels.list = panels.list.filter(g => !cuts.has(g));
  group.add(screens.mesh(hallScreenStone(), 'Upper hall cladding'));
}

// The pool and Charlotte counters have three narrow, individually
// shelved windows. Measure depth out from the door line on each front.
function ticketOffice({ panels, trim, cuts }, facade, x, z, turn, width) {
  const { frames, light, mullions } = facade;
  const c = Math.cos(turn), s = Math.sin(turn);
  const place = (parts, shape, u, y, v) =>
    parts.add(shape, x + u * c + v * s, FLOOR + y, z - u * s + v * c, turn);
  const box = (parts, u, v, w, depth, y, height) =>
    parts.box(w, height, depth, x + u * c + v * s, FLOOR + y, z - u * s + v * c, turn);
  const pitch = width * 0.237, slot = 0.64, sill = 1.06, head = 2.94;
  const depth = 1.84, pane = depth - 0.19;
  box(trim, 0, 0.47, width - 0.18, 1, 0, GALLERY - FLOOR);

  // Four leaves of vein-cut stone turn back at the ends. Cut the
  // lights out of the middle course, keeping the grain registered
  // across the mortar beds and the clipped corners of the opening.
  const edges = [-width / 2, -pitch, 0, pitch, width / 2];
  const crown = GALLERY - FLOOR;
  box(trim, 0, depth / 2 - 0.03, width - 0.08, depth - 0.06, 0, 0.168);
  box(trim, 0, depth / 2 - 0.03, width - 0.08, depth - 0.06, crown - 0.19, 0.19);
  box(trim, 0, depth / 2, width - 0.05, depth - 0.082, sill - 0.024, 0.024);
  box(trim, 0, depth / 2, width - 0.05, depth - 0.082, head - 0.024, 0.048);
  for (let leaf = 0; leaf < 4; leaf++) {
    const a = edges[leaf], b = edges[leaf + 1];
    const l = a + (leaf ? slot / 2 : 0), r = b - (leaf < 3 ? slot / 2 : 0);
    const stone = (left, right, bottom, top, row) => {
      const slab = new THREE.BoxGeometry(right - left, top - bottom, depth, 1, 1, row === 1 ? 2 : 1);
      const { position, uv, normal } = slab.attributes;
      for (let i = 0; i < position.count; i++) {
        const sign = Math.sign(position.getX(i));
        const end = sign < 0 ? left : right;
        // Splay the outermost part of each window reveal towards the
        // street. The bronze liner stays square behind the stone.
        const bevel = row === 1 && Math.abs(end) < width / 2 ? 0.056 : 0;
        const cut = position.getZ(i) > 0 ? sign * bevel : 0;
        if (position.getZ(i) === 0) position.setZ(i, depth / 2 - 0.115);
        position.setX(i, position.getX(i) - cut);
        if (normal.getZ(i) > 0) uv.setX(i, (end - cut - a) / (b - a));
      }
      slab.computeVertexNormals();
      cuts.set(slab, { leaf, row, courses: 1 });
      place(panels, slab, (left + right) / 2, (top + bottom) / 2, depth / 2);
    };
    stone(a + 0.009, b - 0.009, 0.167, sill - 0.009, 0);
    stone(l, r, sill + 0.009, head - 0.009, 1);
    stone(a + 0.009, b - 0.009, head + 0.009, crown - 0.183, 2);
    if (leaf) {
      for (const [y, h] of [[0.16, sill - 0.16], [head, crown - head - 0.18]]) {
        box(trim, a, depth - 0.056, 0.035, 0.042, y, h);
      }
    }
  }

  for (const u of [-pitch, 0, pitch]) {
    // A folded metal liner shadows the back of the light. Keep the
    // glass just behind the beads and the lamp recessed in the head.
    box(frames, u, 1.04, slot, 0.15, sill, head - sill);
    for (const side of [-1, 1]) {
      box(frames, u + side * (slot / 2 - 0.024), 1.38, 0.048, 0.69, sill, head - sill);
      box(mullions, u + side * (slot / 2 - 0.052), pane + 0.026, 0.016, 0.034, sill, head - sill);
    }
    box(frames, u, pane, slot, 0.21, head - 0.115, 0.115);
    box(light, u, pane + 0.062, slot - 0.17, 0.062, head - 0.124, 0.01);

    // Separate dark sills with a silver transaction tray tucked
    // beneath each pane. The outer lip stays inside the old counter.
    box(trim, u, depth, slot + 0.14, 0.58, sill - 0.102, 0.102);
    ticketWindow(facade, x + u * c + pane * s, FLOOR + sill + 0.034, z - u * s + pane * c, turn, {
      pane: slot - 0.076, head: head - sill - 0.034, counter: slot + 0.17,
      back: -0.097, front: 0.501, trayWidth: 0.438, port: 0.466,
    });
  }
}

// Carry the two stone shoulders round from Charlotte and the service
// court. One recessed screen spans the three central bays. The splays
// and the soffit return to the same line as the solid outer wings.
function stageWall({ panels, trim, cuts }, frames, wall, z, depth, bay, stageProjection) {
  const head = PIER_H - 0.34, back = wall - 2.48, nose = wall + 0.36;
  const half = depth / 2 + stageProjection, opening = 1.5 * bay;
  const centre = wall - 2.04, sill = GALLERY + 0.14;
  trim.box(0.54, PIER_H - FLOOR, depth, back - 0.24, FLOOR, z);
  trim.box(nose - back, PIER_H - head, 2 * half, (nose + back) / 2, head, z);

  // Give the two shoulders their own mass. The inside returns face
  // the three intake bays. The outside ones turn back into the narrow
  // stone leaves behind the corner columns. Both ends still meet the
  // long elevations on the original arris.
  // Continue the two intake dividers up the recessed centre, with
  // splayed sides that die into the common beam above the three bays.
  const shoulder = 2.5 * bay, cheek = 1.68, divider = bay / 2;
  const profile = [
    [divider - 0.94, centre], [divider - 0.5, centre + 0.96],
    [divider + 0.5, centre + 0.96], [divider + 0.94, centre],
    [opening - cheek, centre], [opening, nose], [opening + cheek, nose + 0.62],
    [shoulder - cheek, nose + 0.62], [shoulder, nose - 0.18],
    [half - cheek, nose - 0.98], [half, nose],
  ];
  const extents = [...profile.map(([u]) => -u).reverse(), ...profile.map(([u]) => u)];
  const faceAt = u => {
    const t = Math.min(half, Math.abs(u));
    const i = profile.findIndex(([end]) => end >= t);
    if (i === 0) return centre;
    const [a, start] = profile[i - 1], [b, end] = profile[i];
    return THREE.MathUtils.lerp(start, end, (t - a) / (b - a));
  };
  // Carry three courses of vein-cut stone around every fold. At the
  // head the outside leaves rake back and the recessed ones fan out
  // to meet the same straight beam. Cut the beds into the stone so
  // they remain visible in silhouette through the colonnade.
  const rows = [[GALLERY - 0.32, 0, 0], [GALLERY - 0.17, 0, 0],
    [sill, 1, 0], [sill + 0.05, 1, 0]];
  for (const f of [1 / 3, 2 / 3]) {
    const y = THREE.MathUtils.lerp(sill, head - 1.5, f);
    rows.push([y - 0.045, 1, 0], [y, 1, 0.033], [y + 0.045, 1, 0]);
  }
  rows.push([head - 1.54, 1, 0], [head - 1.5, 1, 0],
    [head - 0.52, 0.16, 0], [head - 0.26, 0, 0], [head, 0, 0]);
  let leaf = 0;
  for (let i = 1; i < extents.length; i++) {
    const start = extents[i - 1], end = extents[i];
    const n = Math.max(1, Math.round((end - start) / 1.68)), pitch = (end - start) / n;
    for (let j = 0; j < n; j++) {
      const axis = start + pitch * (j + 0.5);
      const length = Math.hypot(pitch, faceAt(axis + pitch / 2) - faceAt(axis - pitch / 2));
      const slab = new THREE.BoxGeometry(1, 1, 1, 1, rows.length - 1, 3);
      const { position: p, uv, normal } = slab.attributes, colors = [];
      for (let k = 0; k < p.count; k++) {
        const [y, fold, bed] = rows[Math.round((p.getY(k) + 0.5) * (rows.length - 1))];
        const edge = Math.abs(p.getZ(k)) > 0.4;
        const v = Math.sign(p.getZ(k)) * (pitch / 2 - (edge ? 0.008 : 0.056) * pitch / length);
        const depth = nose - faceAt(axis + v), recess = depth * fold;
        const x = p.getX(k) < 0 ? back : nose - recess - bed - (edge ? 0.019 : 0);
        p.setXYZ(k, x, y, v);
        if (normal.getX(k) > 0) {
          // Keep the beds level. Continue the grain by the actual
          // distance travelled round the sill and up the folded head.
          const rise = head - 1.5 - sill;
          const run = y < sill ? -Math.hypot(sill - y, depth - recess)
            : y > sill + rise ? rise + Math.hypot(y - sill - rise, depth - recess) : y - sill;
          uv.setXY(k, 0.5 - v / pitch, run / rise);
        }
        const shade = 1 - 0.2 * recess - 0.32 * THREE.MathUtils.smoothstep(y, head - 1.55, head);
        const tone = (bed ? 0.42 : edge ? 0.73 : 1.09) * shade;
        colors.push(tone, tone, tone);
      }
      slab.computeVertexNormals();
      slab.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      cuts.set(slab, { leaf: leaf++, row: 0, courses: 3 });
      panels.add(slab, 0, 0, z + axis);
    }
  }

  // Line the lower wings with full-height stone. Each return carries
  // its own recessed granite foot around to the intake sill.
  const h = GALLERY - FLOOR - 0.32;
  for (const side of [-1, 1]) {
    const width = depth / 2 + 0.1 - opening, u = z + side * (opening + width / 2);
    trim.box(nose - back - 0.14, 0.26, width, (nose + back) / 2 - 0.07, FLOOR, u);
    trim.box(0.32, h - 0.26, width, back + 0.15, FLOOR + 0.26, u);
    const count = Math.ceil(width / 1.84), pitch = width / count;
    for (let i = 0; i < count; i++) {
      const t = opening + (i + 0.5) * pitch;
      const slab = new THREE.BoxGeometry(1, 1, pitch - 0.018, 1, 3, 1);
      const p = slab.attributes.position, shades = [];
      for (let k = 0; k < p.count; k++) {
        const v = p.getY(k) + 0.5, at = t + side * p.getZ(k);
        const recess = Math.min(at - opening, opening + width - at, 1.12);
        const front = nose - recess * (v > 0.8 ? 0.24 : 0.83);
        p.setXYZ(k, p.getX(k) < 0 ? back : front, 0.26 + v * (h - 0.26), p.getZ(k));
        const tone = (1 - 0.37 * recess) * (v > 0.8 ? 0.46 : 0.94);
        shades.push(tone, tone, tone);
      }
      slab.computeVertexNormals();
      slab.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
      panels.add(slab, 0, FLOOR, z + side * t);
    }
  }
  // Set three separate banks back into the wall. Flared jambs pick
  // up the gallery beam behind each pier. Turn the blades down to
  // catch light at the lip while keeping the openings dark behind.
  const throat = bay - 0.96, height = h - 0.68;
  for (const u of [-opening, -bay / 2, bay / 2, opening]) {
    panels.add(casting([
      [FLOOR, 0.96, 2.74, 0, -1.15], [FLOOR + 0.45, 0.96, 2.74, 0, -1.15],
      [GALLERY - 1.24, 0.96, 2.48, 0, -1.28], [GALLERY - 0.32, 1.46, 2.83, 0, -1.105],
    ], 0.09, [0.57, 0.91, 0.84, 0.48]), wall, 0, z + u, Math.PI / 2);
  }
  for (const t of [z - bay, z, z + bay]) {
    trim.pier(wall, t, Math.PI / 2, [
      [FLOOR, throat, 2.64, 0, -1.16], [FLOOR + 0.28, throat, 2.64, 0, -1.16],
      [FLOOR + 0.48, throat, 0.92, 0, -2.02],
    ]);
    frames.box(0.15, height, throat, centre - 0.24, FLOOR + 0.48, t);
    trim.box(2.44, 0.2, throat, wall - 1.26, FLOOR + h - 0.2, t);
    for (let k = -1; k <= 1; k++) {
      frames.box(0.44, height, 0.12, centre + 0.04, FLOOR + 0.48, t + k * throat / 4);
    }
    for (let k = 0; k < 12; k++) {
      const y = FLOOR + 0.48 + (k + 0.5) * height / 12;
      const blade = new THREE.BoxGeometry(0.39, 0.062, throat).rotateZ(-0.54);
      frames.add(blade, centre + 0.07, y, t);
      trim.box(0.046, 0.069, throat, centre + 0.23, y - 0.127, t);
    }
  }
}

// Follow the rising underside of the bow. Each soffit panel spans two
// chords of the fascia, with the dark backing showing at the joints.
function eastSoffit({ shade, trim }, { frames, mullions, light }, edge, z, width, stations, back, front) {
  const pitch = width / stations;
  const run = u => front(u) - 0.42 - back;
  const level = t => STREET + 2.7 + 0.22 * t;
  for (let i = 1; i < stations; i += 2) {
    const offset = i - stations / 2, mid = offset * pitch;
    for (let j = 0; j < 3; j++) {
      const g = new THREE.BoxGeometry(1, 1, 1, 1, 1, 2);
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const u = mid + p.getZ(k) * (2 * pitch - 0.024);
        const t = (j + 0.5 + p.getX(k) * (1 - 0.072 / run(u))) / 3;
        p.setXYZ(k, back + t * run(u), level(t) + p.getY(k) * 0.03 - 0.01, u);
      }
      g.computeVertexNormals();
      shade.add(g, edge, 0, z);
    }
    // Return the fascia joints to the shadow line above the light strip.
    if (i > 1) {
      const u = mid - pitch;
      trim.box(0.022, 0.17, 0.02, edge + front(u) - 0.053, STREET + 3.22, z + u);
    }
    // Set the bezels into alternating panels. The inner row is confined
    // to the deeper part of the canopy above the paired entrance doors.
    if (i === 1 || i === stations - 1 || Math.abs(offset) % 4 !== 1) continue;
    for (const t of Math.abs(mid) < 4 ? [0.5, 5 / 6] : [0.5]) {
      const x = edge + back + t * run(mid), y = level(t);
      const disc = (batch, r, h, d) =>
        batch.add(new THREE.CylinderGeometry(r, r, h, 16), x, y - d, z + mid);
      disc(frames, 0.164, 0.047, 0.031);
      disc(mullions, 0.137, 0.013, 0.057);
      disc(light, 0.105, 0.008, 0.065);
    }
  }
}

// The lower street wall carries the gallery piers down to the walk.
// Set the stone back between the flared supports. Keep the outer edge
// of the coping level with the paving under the guards.
function eastPlinth({ trim, panels, caps }, edge, z, limit, bay) {
  const axes = [1.5 * bay, 2.5 * bay, pierOffset(7, 7, bay), limit];
  const base = STREET + 0.29, head = FLOOR - 0.32;
  for (const dir of [-1, 1]) {
    // Stop the granite bed inside the return so only the end stone
    // meets the north loading court and the south terrace.
    const stop = limit - 0.41, side = stop - axes[0];
    const t = z + dir * (stop - side / 2);
    trim.box(0.23, FLOOR - STREET - 0.16, side, edge - 0.9, STREET, t);
    // Recess the bed behind the sloping granite curb. The outer
    // stones carry the full projection of the folded wall above.
    trim.box(0.38, base - STREET, side, edge - 0.82, STREET, t);
    trim.box(0.88, 0.16, side, edge - 0.56, head, t);
    panels.box(1, FLOOR - STREET - 0.16, 0.61, edge - 0.54, STREET, z + dir * (limit - 0.305));
    for (let i = 1; i < axes.length; i++) {
      const start = axes[i - 1], span = axes[i] - start;
      const n = Math.round(span / 1.95), pitch = span / n;
      panels.add(casting([
        [STREET, 0.76, 0.86, 0, -0.48],
        [base, 0.78, 0.92, 0, -0.45],
        [head - 0.59, 1.09, 0.98, 0, -0.42],
        [head, 1.58, 1, 0, -0.41],
        [FLOOR - 0.16, 1.58, 0.88, 0, -0.47],
      ], 0.115, [0.5, 0.85, 1, 0.76, 0.53]), edge, 0, z + dir * start, Math.PI / 2);
      // Turn the outer slabs in towards a shaded centre. Match both
      // ends of each joint as the courses lean back under the deck.
      for (let j = 0; j < n; j++) {
        const u = z + dir * (start + pitch * (j + 0.5));
        // Match the toe and drip to the sloping returns. A continuous
        // straight curb here left a deep flat ledge in each recess.
        const fold = v => {
          const along = j + 0.5 + dir * v / pitch;
          return THREE.MathUtils.smoothstep(Math.min(along, n - along), 0, 1);
        };
        const curb = new THREE.BoxGeometry(1, 1, pitch - 0.018, 1, 3, 4);
        const q = curb.attributes.position;
        for (let k = 0; k < q.count; k++) {
          const t = fold(q.getZ(k)), row = Math.round((q.getY(k) + 0.5) * 3);
          const front = [-0.015, -0.015, -0.058, -0.106 - 0.36 * t][row];
          q.setX(k, q.getX(k) < 0 ? -0.94 : front);
          q.setY(k, [-0.024, 0.12, 0.17, 0.31][row]);
        }
        curb.computeVertexNormals();
        trim.add(curb, edge, STREET, u);
        const g = new THREE.BoxGeometry(1, head - base, pitch - 0.022, 1, 4, 4);
        const p = g.attributes.position, colors = [];
        for (let k = 0; k < p.count; k++) {
          const t = fold(p.getZ(k)), v = 0.5 + p.getY(k) / (head - base);
          const rake = THREE.MathUtils.smoothstep(v, 0.5, 1);
          const recess = 0.14 + 0.45 * t + 0.12 * v - 0.39 * t * rake;
          p.setX(k, p.getX(k) < 0 ? -0.84 : -recess);
          const tone = (1 - 0.38 * t) * (1 - 0.55 * rake);
          colors.push(tone, tone, tone);
        }
        g.computeVertexNormals();
        g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        panels.add(g, edge, (head + base) / 2, u);
        caps.add(casting([
          [FLOOR - 0.16, pitch - 0.018, 1.04, 0, -0.48],
          [FLOOR - 0.11, pitch - 0.018, 1.1, 0, -0.45],
          [FLOOR, pitch - 0.024, 1.1, 0, -0.45],
        ], 0.012), edge, 0, u, Math.PI / 2);
      }
    }
  }
}

// Follow the two short sides of the lawns at the east entrance.
// The straight run stays on the brick joint of the forecourt fan.
// Curl the gutter around each outer corner, with the raised granite
// entirely inside the lawn. Drop to grade before the through walks.
function courtEdges({ caps, trim, concrete }) {
  const inner = 126, width = 0.26, radius = 0.82;
  for (const [start, end] of [[48.15, 34], [75.85, 91.4]]) {
    const side = Math.sign(end - start);
    const straight = Math.abs(end - start) - radius;
    const bend = straight + radius * Math.PI / 2, length = bend + 2.84;
    const at = (s, u) => {
      const turn = THREE.MathUtils.clamp((s - straight) / radius, 0, Math.PI / 2);
      // Fan the channel over the square paving corner. Narrow both
      // sides to meet the existing flush 0.24 m border at the walk.
      const pan = 0.38 + 0.2 * Math.sin(2 * turn) ** 2;
      const span = THREE.MathUtils.lerp(u < 0 ? pan : width, 0.12,
        THREE.MathUtils.smoothstep(s, bend, length));
      const r = radius - u * span / (u < 0 ? 0.38 : width);
      const x = inner + radius - r * Math.cos(turn) + Math.max(0, s - bend);
      const z = start + side * (Math.min(s, straight) + r * Math.sin(turn));
      return [x, z];
    };
    // End each run at a tangent point. Share the radial cuts between
    // the two layers of curb stone and the dished concrete channel.
    const cuts = [0];
    for (const [stop, count] of [[straight, Math.round(straight / 1.55)], [bend, 4], [length, 2]]) {
      const from = cuts.at(-1);
      for (let i = 1; i <= count; i++) cuts.push(THREE.MathUtils.lerp(from, stop, i / count));
    }
    for (let i = 1; i < cuts.length; i++) {
      const mid = (cuts[i] + cuts[i - 1]) / 2, pitch = cuts[i] - cuts[i - 1] - .014;
      const blend = s => THREE.MathUtils.smoothstep(Math.min(s, length - s), 0, 1.18);
      const pan = new THREE.PlaneGeometry(0.38, pitch, 4, 4).rotateX(-Math.PI / 2);
      const { position, uv } = pan.attributes, colors = [];
      for (let k = 0; k < position.count; k++) {
        const u = position.getX(k), s = mid + side * position.getZ(k);
        const t = u / 0.19, roll = blend(s);
        const [x, z] = at(s, u - 0.19);
        position.setXYZ(k, x, 0.005 + roll * (0.014 + 0.008 * t) * t * t, z);
        uv.setXY(k, u / 4, s / 8);
        const tone = (0.71 + 0.2 * t * t) * (1 - 0.48 * roll * Math.max(0, t));
        colors.push(tone, tone, tone);
      }
      pan.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      pan.computeVertexNormals();
      concrete.add(pan, 0, STREET, 0);
      const stone = (batch, bottom, top, bevel) => {
        const g = new THREE.BoxGeometry(width, 1, pitch, 1, 1, 4);
        const p = g.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const s = mid + side * p.getZ(k), upper = p.getY(k) > 0;
          const u = p.getX(k) * (upper ? 1 - 2 * bevel / width : 1);
          const [x, z] = at(s, width / 2 + u);
          const y = upper ? top : bottom;
          p.setXYZ(k, x, y < 0 ? y : 0.006 + y * blend(s), z);
        }
        g.computeVertexNormals();
        batch.add(g, 0, STREET, 0);
      };
      stone(trim, -0.025, 0.036, 0);
      stone(caps, 0.036, 0.102, 0.026);
    }
  }
}

// Saint Pauls faces the travertine screen and the lower-level Little
// Hall entrance. Keep the bronze doors and ticket windows behind the
// established edge of the podium. Only the overhead hood projects.
function eastFront(structure, facade, edge, wall, z, depth, bay, stageProjection) {
  const { panels, shade, trim, caps, decks } = structure;
  stageWall(structure, facade.frames, wall, z, depth, bay, stageProjection);
  courtEdges(structure);
  const width = 3 * bay;
  eastPlinth(structure, edge, z, depth / 2 + (edge - wall), bay);
  const { frames, doors, light, mullions } = facade;
  const band = (parts, u, w, base, h, x, d) => parts.box(d, h, w, edge + x, STREET + base, z + u);
  band(shade, 0, width, 0, 2.7, -0.97, 0.32);
  // Grade the four granite thresholds from the bronze sill to the
  // forecourt paving joint. The fixed sidelights retain a level bed.
  const leaf = 1.38, mouth = 2 * leaf, sill = 0.08;
  // Keep the edges at the stone jambs. Fit the three inner joints
  // to the slightly narrower file spacing on the boulevard walk.
  const toe = 125 - edge, heel = -0.59, flag = 5.4 / 4;
  const jamb = (bay - 0.78 - 4.14) / 2, inside = bay - 2.07 - jamb;
  const run = inside - mouth, fixed = width / 2 - inside;
  for (const side of [-1, 1]) {
    // Follow the splayed glass back to the doors. A square-ended
    // plinth here left raised stone across the inner paving joint.
    band(trim, side * (inside + fixed / 2), fixed, 0, sill, -0.35, 0.85);
    const bed = new THREE.BoxGeometry(1, sill, run);
    const p = bed.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = 0.5 + side * p.getZ(i) / run;
      const front = THREE.MathUtils.lerp(heel, toe, t);
      p.setX(i, p.getX(i) > 0 ? front : -0.81);
    }
    bed.computeVertexNormals();
    trim.add(bed, edge, STREET + sill / 2, z + side * (mouth + run / 2));
  }
  band(trim, 0, 2 * mouth, 0, sill, -0.7, 0.22);
  for (let i = -2; i < 2; i++) {
    const g = new THREE.BoxGeometry(1, 1, 1, 6, 1, 1);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const t = p.getX(k) + 0.5;
      const width = THREE.MathUtils.lerp(leaf, flag, t);
      const joint = i + 0.5 + p.getZ(k);
      const u = joint * (Math.abs(joint) === 2 ? leaf : width) - p.getZ(k) * 0.012;
      const rise = THREE.MathUtils.lerp(sill, 0.008, THREE.MathUtils.smoothstep(t, 0, 1));
      p.setXYZ(k, THREE.MathUtils.lerp(heel, toe, t), p.getY(k) < 0 ? -0.025 : rise, u);
    }
    g.computeVertexNormals();
    trim.add(g, edge, STREET, z);
  }
  for (const dir of [-1, 1]) {
    // Return the flared plinth into the bowed canopy. The inside
    // arris stays clear of the ticket window jamb.
    panels.add(casting([
      [STREET, 0.68, 0.94, 0, -0.46],
      [STREET + 2.28, 0.68, 0.99, 0, -0.435],
      [STREET + 2.71, 0.68, 1.48, 0, -0.19],
    ], 0.068, [0.72, 0.97, 0.55]), edge, 0, z + dir * (width / 2 - 0.34), Math.PI / 2);
    // Fold the fixed lights back to the four door leaves. The
    // splayed returns close the recess under the canopy at each end.
    const length = Math.hypot(run, 0.62), turn = Math.PI / 2 + dir * Math.atan2(0.62, run);
    const at = z + dir * (inside + mouth) / 2;
    doors.add(new THREE.PlaneGeometry(length, 2.14), edge - 0.31, STREET + 1.36, at, turn);
    frames.box(length, 0.21, 0.13, edge - 0.31, STREET + 0.08, at, turn);
    frames.box(length, 0.27, 0.13, edge - 0.31, STREET + 2.43, at, turn);
    // Continue the brushed caps around the two folded side lights.
    for (const y of [0.29, 2.39]) {
      mullions.box(length, 0.04, 0.041, edge - 0.31 + 0.052 * Math.sin(turn),
        STREET + y, at + 0.052 * Math.cos(turn), turn);
    }
    band(frames, dir * inside, 0.12, 0.08, 2.62, -0.04, 0.19);
    band(frames, dir * mouth, 0.115, 0.08, 2.62, -0.62, 0.17);
    for (const side of [-1, 1]) {
      band(panels, dir * bay + side * (2.07 + jamb / 2), jamb, 0, 2.7, -0.41, 0.83);
    }
    band(panels, dir * bay, 4.14, 0, 0.97, -0.41, 0.83);
    band(panels, dir * bay, 4.14, 2.41, 0.29, -0.41, 0.83);
    for (const offset of [-1.38, 0, 1.38]) {
      const u = dir * bay + offset;
      // Set back the liner below the glass to clear the handoff slot.
      band(frames, u, 1.38, 1.22, 1.19, -0.36, 0.1);
      band(frames, u, 1.38, 0.97, 0.25, -0.52, 0.1);
      band(frames, u, 1.38, 1.197, 0.023, -0.39, 0.18);
      // Deep bronze liners, a recessed task light and a separate
      // transaction tray on each third of the continuous stone sill.
      for (const sign of [-1, 1]) {
        band(frames, u + sign * 0.566, 0.06, 1.07, 1.34, -0.205, 0.23);
        band(mullions, u + sign * 0.53, 0.018, 1.07, 1.28, -0.213, 0.14);
      }
      band(frames, u, 1.1, 2.33, 0.08, -0.199, 0.236);
      band(light, u, 0.79, 2.318, 0.012, -0.168, 0.041);
      ticketWindow(facade, edge - 0.28, STREET + 1.104, z + u, Math.PI / 2, {
        pane: 1.09, head: 1.26, counter: 1.17, back: -0.01, front: 0.468, trayWidth: 0.51, port: 0.506,
      });
    }
    band(caps, dir * bay, 4.56, 0.93, 0.14, -0.11, 0.6);
    band(trim, dir * bay, 4.14, 0.045, 0.115, 0.018, 0.034);
    for (const side of [-1, 1]) band(trim, dir * bay + side * 0.69, 0.018, 0.16, 0.77, 0.008, 0.018);
  }
  for (let j = -2; j < 2; j++) {
    const u = (j + 0.5) * leaf, side = j % 2 ? -1 : 1;
    band(frames, u, leaf, sill, 2.62, -0.7, 0.12);
    doors.add(new THREE.PlaneGeometry(1.27, 2.14), edge - 0.62, STREET + 1.36, z + u, Math.PI / 2);
    facade.bowedPull(edge - 0.62, STREET + 0.08, z + u + side * (0.69 - 0.139), Math.PI / 2, side);
    band(trim, u, 1.31, 0.104, 0.186, -0.612, 0.073);
    for (const y of [0.29, 2.39]) band(mullions, u, 1.32, y, 0.04, -0.593, 0.082);
    band(frames, u - side * 0.615, 0.052, 0.33, 2.06, -0.598, 0.071);
    band(frames, u - side * 0.36, 0.45, 2.45, 0.099, -0.57, 0.166);
  }
  // Turn the arch of the high roof into a shallow bow over the lower
  // entrance. The cantilever is deepest on the centre door axis. Its
  // underside rises from the wall to a thin, continuous stone fascia.
  const half = width / 2, reach = 5.34, sweep = 2.78, rim = 0.21;
  const stations = 36, back = -0.86;
  // Keep a broad, nearly level crown over the doors. Pull the
  // last two panels of each wing back to the end bearing.
  const projection = u => {
    const t = Math.abs(u) / half;
    return reach - sweep * t * t - 1.14 * t ** 12;
  };
  const arc = Array.from({ length: stations + 1 }, (_, i) => {
    const u = (2 * i / stations - 1) * (half - rim);
    return [edge + projection(u) - rim, z + u];
  });
  roofSheets(decks, [[edge + back, z - half + rim], ...arc, [edge + back, z + half - rim]],
    STREET + 3.414, stations + 2, 1.36);
  // Sweep every section through the same stations so the lip, chase
  // and sloping soffit meet on both end returns.
  function course(batch, base, top, inset, depth, lift = 0, rake = 0) {
    const g = new THREE.BoxGeometry(1, 1, width, 1, rake ? 2 : 1, stations);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getZ(i), front = projection(u) - inset;
      const leading = p.getX(i) > 0;
      const out = leading ? front - (p.getY(i) < 0 ? rake : 0) : depth ? front - depth : back;
      const y = THREE.MathUtils.lerp(base + (leading ? lift : 0), top, p.getY(i) + 0.5);
      p.setXYZ(i, out, y, u);
    }
    g.computeVertexNormals();
    batch.add(g, edge, STREET, z);
  }
  course(trim, 2.7, 3.05, 0.42, 0, 0.22);
  course(frames, 2.92, 3.05, 0.24, 0.19);
  course(light, 2.907, 2.925, 0.33, 0.082);
  // Fold the stone down to a narrow throat above the light chase.
  course(panels, 3.05, 3.39, 0.055, 0, 0, 0.17);
  course(caps, 3.39, 3.48, 0, rim);
  eastSoffit(structure, facade, edge, z, width, stations, back, projection);
  for (const dir of [-1, 1]) {
    // Mitre the side return to the inner edge of the bowed cap.
    const g = new THREE.BoxGeometry(1, 0.09, rim);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = dir * (half - rim / 2) + p.getZ(i);
      p.setX(i, p.getX(i) > 0 ? projection(u) - rim : back);
    }
    g.computeVertexNormals();
    caps.add(g, edge, STREET + 3.435, z + dir * (half - rim / 2));
  }
}

// The shutter faces out towards the service court (-Z). Fold the
// individual slats back into the runners, with a dark seal at the sill.
function dockShutter({ trim }, { frames, mullions }, x, z, width, sill, head) {
  const half = width / 2;
  frames.box(width + 0.36, head - sill, 0.18, x, sill, z + 0.15);
  const rise = (head - sill - 0.22) / 16;
  for (let i = 0; i < 16; i++) {
    const y = sill + 0.11 + i * rise;
    trim.pier(x, z, 0, [
      [y, width, 0.07, 0, 0.045],
      [y + 0.023, width, 0.1, 0, 0.03],
      [y + rise - 0.009, width, 0.078, 0, 0.041],
    ]);
  }
  frames.box(width, 0.05, 0.16, x, sill, z);
  mullions.box(width, 0.064, 0.12, x, sill + 0.05, z);
  trim.box(width + 0.34, 0.13, 0.31, x, head - 0.13, z - 0.02);
  mullions.box(width + 0.34, 0.032, 0.038, x, head - 0.13, z - 0.18);
  for (const side of [-1, 1]) {
    const guide = x + side * (half + 0.032);
    frames.box(0.178, head - sill - 0.13, 0.2, guide, sill, z - 0.047);
    mullions.box(0.046, head - sill - 0.13, 0.042, guide - side * 0.056, sill, z - 0.15);
    // Rubber stops sit on a steel plate at the foot of each guide.
    mullions.box(0.28, 0.84, 0.047, guide, sill + 0.14, z - 0.174);
    for (let i = 0; i < 4; i++) {
      frames.box(0.22, 0.18, 0.15, guide, sill + 0.184 + i * 0.193, z - 0.27);
    }
  }
}

// The sidewalk, trench and shutter fix the grade. Use one set of
// longitudinal cuts for the concrete fan and the granite wheel curbs.
function dockApron({ concrete, trim }, { frames, mullions }, centre, edge, width, depth, sill) {
  const throat = 1.06, drain = throat + 0.103, grate = STREET + 0.012;
  const split = depth - 1.69;
  const rows = [
    [0, throat, STREET, grate, 8],
    [drain + 0.103, split - 0.01, grate, sill, 8],
    [split + 0.01, depth, sill, sill, 1],
  ];
  const ramp = t => THREE.MathUtils.smoothstep(t, drain + 0.103, split - 0.01);
  const nose = t => THREE.MathUtils.smoothstep(t, 0, throat);
  const clear = t => width / 2 + 0.28 * (1 - nose(t)) - 0.12 * ramp(t);
  // Match the street apron at the walk and flatten the grade at both
  // ends of the climb, keeping the trench and the sill level.
  const joints = (axis, pitch) => [
    -width / 2, ...[-1.5, -0.5, 0.5, 1.5].map(i => axis + i * pitch), width / 2,
  ];
  const mouth = joints(96.15 - centre, 12.48 / 7); // SaintPauls drive landing
  const rear = joints(0, (width - 0.5) / 3);
  const jointAt = (j, z) => j === 0 || j === 5 ? Math.sign(mouth[j]) * clear(z)
    : THREE.MathUtils.lerp(mouth[j], rear[j], ramp(z));
  for (const [a, b, low, high, segments] of rows) {
    const fall = a === 0 ? 0.014 : low === high ? 0 : 0.033;
    const slab = (batch, left, right, bed = false) => {
      const margin = left === 0 || right === 5;
      const g = new THREE.BoxGeometry(1, 1, 1, margin ? 2 : 4, 1, segments);
      const { position: p, uv } = g.attributes, colors = [];
      for (let i = 0; i < p.count; i++) {
        const t = p.getZ(i) + 0.5, z = THREE.MathUtils.lerp(a, b, t);
        const across = p.getX(i) + 0.5;
        const x = THREE.MathUtils.lerp(jointAt(left, z), jointAt(right, z), across)
          - (bed ? 0 : p.getX(i) * 0.019);
        // Crown the three driving slabs and dish the two narrow
        // gutters. Both profiles flatten at the grating and shutter.
        const crown = 1 - (x / clear(z)) ** 2;
        const dish = margin ? 4 * across * (1 - across) : 0;
        const y = THREE.MathUtils.lerp(low, high, a === 0 ? t : ramp(z))
          + fall * (crown - 0.38 * dish) * Math.sin(Math.PI * t);
        const bottom = bed ? STREET - 0.04 : y - 0.024;
        p.setXYZ(i, x, p.getY(i) < 0 ? bottom : y - (bed ? 0.02 : 0), z);
        uv.setXY(i, x / 4, z / 8);
        const tone = (0.83 - 0.39 * z / depth) * (0.68 + 0.32 * crown - 0.16 * dish);
        if (!bed) colors.push(tone, tone, tone);
      }
      if (!bed) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      g.computeVertexNormals();
      batch.add(g, centre, 0, edge);
    };
    for (let i = 0; i < 5; i++) {
      slab(trim, i, i + 1, true);
      slab(concrete, i, i + 1);
    }
  }
  trim.box(width, 0.026, 0.02, centre, sill - 0.046, edge + split);
  frames.box(width, 0.011, 0.19, centre, grate - 0.02, edge + drain);
  for (const d of [-0.093, 0.093]) mullions.box(width, 0.017, 0.018, centre, grate - 0.017, edge + drain + d);
  for (let j = 0; j < 80; j++) {
    const x = centre + ((j + 0.5) / 80 - 0.5) * width;
    trim.box(0.036, 0.01, 0.168, x, grate - 0.01, edge + drain);
  }

  // Roll each nose down to the sidewalk. Keep the kerb level beside
  // the grate and pitch its top back into the splayed stone reveal.
  const cuts = rows.flatMap(([a, b, , , n]) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n));
  const section = [[0, -0.12], [0, 0.03], [0.018, 0.12], [0.046, 0.164], [0.076, 0.176]];
  for (const side of [-1, 1]) {
    const shoe = new THREE.BoxGeometry(1, 1, 1, 1, section.length - 1, cuts.length - 1);
    const p = shoe.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = cuts[Math.round((p.getZ(i) + 0.5) * (cuts.length - 1))];
      const row = Math.round((p.getY(i) + 0.5) * (section.length - 1));
      const [offset, lift] = section[row];
      const inner = side * p.getX(i) < 0;
      const x = inner ? clear(z) + offset : width / 2 + 1.2;
      const grade = (grate - STREET) * Math.min(1, z / throat) + (sill - grate) * ramp(z);
      const h = row ? grade + nose(z) * (lift + (inner ? 0 : 0.024)) : lift;
      p.setXYZ(i, side * x, h, z);
    }
    shoe.computeVertexNormals();
    trim.add(shoe, centre, STREET, edge);
  }
}

// Continue the gallery grid down through the retaining wall. The
// battered supports and the cap stay inside the old face of the dock.
function northDock(structure, facade, x0, x1, z0, pitch) {
  const { shade, caps, panels, trim, concrete } = structure;
  const { frames, mullions, light } = facade;
  const height = FLOOR - STREET;
  const pier = i => (x0 + x1) / 2 + pierOffset(i, 9, pitch);
  const centre = (pier(5) + pier(6)) / 2;
  const span = x1 - 1 - x0, mid = x0 + span / 2;
  const depth = 4.6;
  // End the capstones at the arcade paving. Only the supporting slab
  // continues below it, so the two finishes never share a top face.
  trim.box(span, 0.07, depth - 0.05, mid, FLOOR - 0.19, z0 + (depth + 0.05) / 2);
  // The two-metre strip behind the guard is also the roof of the dock.
  // Return the drip under the outer stones, leaving the traffic opening clear.
  function paving(a, b) {
    const n = Math.round(Math.abs(b - a) / (pitch / 5));
    const width = Math.abs(b - a) / n;
    for (let j = 0; j < n; j++) {
      const x = Math.min(a, b) + width * (j + 0.5);
      caps.pier(x, z0, 0, [
        [FLOOR - 0.19, width - 0.018, 2.014, 0, 0.993],
        [FLOOR - 0.14, width - 0.018, 2.105, 0, 0.9475],
        [FLOOR - 0.025, width - 0.018, 2.105, 0, 0.9475],
        [FLOOR, width - 0.038, 2.075, 0, 0.9625],
      ]);
    }
  }
  paving(pier(5), pier(6));
  trim.box(span, 0.11, 1.91, mid, FLOOR - 0.3, z0 + 1.045);
  // The wall and its curb follow the same cuts as the concrete
  // supports, including the narrow waist under the gallery.
  const bearing = [
    [STREET, 1.32, 1, 0, 0.5],
    [STREET + 0.22, 1.24, 0.99, 0, 0.505],
    [FLOOR - 0.92, 0.74, 0.86, 0, 0.56],
    [FLOOR - 0.72, 0.78, 0.86, 0, 0.56],
    [FLOOR - 0.36, 1.49, 0.94, 0, 0.52],
    [FLOOR - 0.3, 1.52, 0.94, 0, 0.52],
  ];
  const profile = [[-0.025, -0.18], [0.072, -0.18], [0.11, -0.154], [0.19, -0.064], [0.22, -0.035]];
  const exposure = [0, 0.64, 1, 0.92, 0.56, 0.36];
  const shoulder = 0.25, recess = 0.76;
  const returnDepth = t => THREE.MathUtils.lerp(recess, shoulder, THREE.MathUtils.smoothstep(t, 0, 1));
  for (const [end, start, sign] of [[x0, 5, -1], [x1 - 1, 6, 1]]) {
    const jamb = pier(start);
    // Recess the long stone spandrel between the gallery supports.
    // Its top joint runs through behind the projecting slab edge.
    const range = Math.abs(end - jamb), centreX = (end + jamb) / 2;
    trim.box(range, height - 0.19, depth - 0.86, centreX, STREET, z0 + (depth + 0.86) / 2);
    for (let i = start; i >= 0 && i <= 9; i += sign) {
      const x = pier(i);
      const next = i === 0 || i === 9 ? end : pier(i + sign);
      const width = Math.abs(next - x);
      paving(x, next);
      concrete.add(casting(bearing, 0.094, [0.43, 0.82, 1, 0.94, 0.68, 0.48]), x, 0, z0);
      const axis = (x + next) / 2;
      const half = (width - bearing[1][1]) / 2;
      // Turn the stone and its curb back into the shadow of the
      // arcade. Use the same sweep at the sill and the gutter so the
      // foot of the wall stays seated around the two returns.
      const inner = half * 0.39;
      const foot = u => returnDepth((Math.abs(u) - inner) / (half - inner));
      const joints = [-width / 2, -half, -inner, 0, inner, half, width / 2];
      for (let j = 1; j < joints.length; j++) {
        const l = joints[j - 1] + 0.008, r = joints[j] - 0.008;
        const cuts = j === 2 || j === 5 ? 4 : 1;
        const curb = new THREE.BoxGeometry(1, 1, 1, cuts, profile.length - 1, 1);
        const p = curb.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const u = THREE.MathUtils.lerp(l, r, p.getX(k) + 0.5);
          const [y, offset] = profile[Math.round((p.getY(k) + 0.5) * (profile.length - 1))];
          p.setXYZ(k, u, y, p.getZ(k) < 0 ? foot(u) + offset : 0.99);
        }
        curb.computeVertexNormals();
        trim.add(curb, axis, STREET, z0);
        if (j === 1 || j === joints.length - 1) continue;

        // Dish the strip between the straight walk and the curved
        // plinth. Pinch out the fall as the curb reaches each pier.
        const pan = new THREE.PlaneGeometry(1, 1, cuts, 4).rotateX(-Math.PI / 2);
        const { position, uv } = pan.attributes, colors = [];
        for (let k = 0; k < position.count; k++) {
          const u = THREE.MathUtils.lerp(l, r, position.getX(k) + 0.5);
          const t = position.getZ(k) + 0.5, depth = foot(u) - 0.18;
          const y = 0.005 + depth * t * (0.09 * t - 0.044);
          const light = (0.76 - 0.46 * t * t) * (0.55 + 0.78 * depth);
          position.setXYZ(k, u, y, depth * t);
          uv.setXY(k, u / 4, depth * t / 4);
          colors.push(light, light, light);
        }
        pan.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        pan.computeVertexNormals();
        concrete.add(pan, axis, STREET, z0);
      }

      // The two side leaves widen at the waist of the concrete
      // supports. Keep the centre upright and flare the head back
      // out over the curb under the projecting deck.
      for (const side of [-1, 0, 1]) {
        const panel = new THREE.BoxGeometry(1, 1, 1, side ? 4 : 1, bearing.length - 2, 1);
        const p = panel.attributes.position, tint = [];
        for (let k = 0; k < p.count; k++) {
          const row = 1 + Math.round((p.getY(k) + 0.5) * (bearing.length - 2));
          const [y, pierWidth] = bearing[row];
          const t = side ? 0.5 + side * p.getX(k) : 0;
          const outer = (width - pierWidth) / 2 + 0.064;
          const u = side ? side * THREE.MathUtils.lerp(inner + 0.015, outer, t)
            : 2 * p.getX(k) * (inner - 0.015);
          const flare = THREE.MathUtils.smoothstep(y, FLOOR - 0.92, FLOOR - 0.3);
          const face = returnDepth(t) - flare * (0.32 - 0.21 * t);
          const light = (0.68 + 0.32 * t) * exposure[row];
          p.setXYZ(k, u, y, p.getZ(k) < 0 ? face : 0.93);
          tint.push(light, light, light);
        }
        panel.computeVertexNormals();
        panel.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
        panels.add(panel, axis, 0, z0);
      }
    }
    panels.box(0.66, height - 0.3, 0.94, end - sign * 0.33, STREET, z0 + 0.51);
  }
  // Splay the two reveals back to a shutter in the shadow of the deck.
  const rear = z0 + depth, sill = STREET + 0.12, head = FLOOR - 0.19;
  const half = pitch / 2 - 0.35;
  dockShutter(structure, facade, centre, rear - 0.31, pitch - 2.14, sill, head);
  dockApron(structure, facade, centre, z0, 2 * half - 1.13, depth - 0.24, sill);
  for (const side of [-1, 1]) {
    // Carry the batter through the three reveal panels. The recessed
    // bed shows between the pours and below the narrow metal head.
    const x = centre + side * half;
    const run = (depth - 0.55) / 3;
    // Keep the dark backing behind the full taper of the jamb.
    trim.box(0.48, height - 0.3, depth - 0.93, x + side * 0.42, STREET, z0 + depth / 2 + 0.16);
    // Recess the lining above the wheel curb. Splay the first pour
    // into the street pier and the final one into the shutter guide.
    for (let i = 0; i < 3; i++) {
      const panel = casting([
        [STREET + 0.11, 0.96, run - 0.026, 0, 0],
        [FLOOR - 0.72, 0.79, run - 0.026, 0, 0],
        [FLOOR - 0.3, 0.94, run - 0.026, 0, 0],
      ], 0.045, [0.43, 0.74, 0.38]);
      const p = panel.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const t = i + 0.5 + p.getZ(k) / run;
        const shift = 0.14 + 0.19 * Math.max(0, 1 - t) - 0.19 * Math.max(0, t - 2);
        p.setX(k, p.getX(k) + side * shift);
      }
      panel.computeVertexNormals();
      concrete.add(panel, x, 0, z0 + depth / 2 + (i - 1) * run);
    }
  }
  // Fit the two linear fixtures into separate ceiling trays between
  // the deck edge and the shutter housing.
  const bay = (pitch - 1.42) / 5;
  for (let i = -2; i <= 2; i++) {
    const x = centre + i * bay;
    for (const [front, back, y] of [[0.12, 2, FLOOR - 0.3], [2.02, depth - 0.48, head]]) {
      shade.box(bay - 0.022, 0.026, back - front, x, y - 0.024, z0 + (front + back) / 2);
    }
    if (Math.abs(i) !== 1) continue;
    const z = z0 + 1.04;
    frames.box(0.94, 0.042, 0.19, x, FLOOR - 0.366, z);
    mullions.box(0.87, 0.014, 0.132, x, FLOOR - 0.38, z);
    light.box(0.8, 0.009, 0.085, x, FLOOR - 0.389, z);
  }
  return depth;
}

// Low bronze guide lights set into the toe of the two raised walks.
// The hood and the tilted blades stop inside the coping's drip edge.
function guideLight({ frames, mullions, light }, shadows, x, z, turn) {
  const c = Math.cos(turn), s = Math.sin(turn);
  const strip = (batch, width, height, y, out, depth) =>
    batch.box(width, height, depth, x + s * out, y, z + c * out, turn);
  frames.pier(x, z, turn, [
    [0, 0.42, 0.057, 0, 0.061],
    [0.068, 0.42, 0.057, 0, 0.061],
    [0.11, 0.38, 0.042, 0, 0.054],
    [0.412, 0.38, 0.042, 0, 0.054],
  ]);
  strip(mullions, 0.33, 0.215, 0.148, 0.076, 0.004);
  strip(light, 0.296, 0.185, 0.163, 0.079, 0.006);
  for (let j = 0; j < 3; j++) {
    const y = 0.22 + 0.064 * j;
    const blade = new THREE.BoxGeometry(0.33, 0.013, 0.021).rotateX(0.44);
    frames.add(blade, x + s * 0.082, y, z + c * 0.082, turn);
  }
  frames.pier(x, z, turn, [
    [0.363, 0.395, 0.033, 0, 0.077],
    [0.4, 0.395, 0.033, 0, 0.077],
    [0.427, 0.367, 0.016, 0, 0.069],
  ]);
  shadows.pad(x + s * 0.064, 0, z + c * 0.064, 0.42, 0.054, turn, 0.17, 0.56);
}

// Return the arcade stone down to the clay on the two raised fronts.
// Keep the upper cut flush with the paving and draw the foot back behind
// the vein-cut leaves. The coping and facing share the same joints.
function arcadeEdge({ panels, trim, caps }, facade, shadows, x, z, turn, span, bays, side) {
  const pitch = span / bays, c = Math.cos(turn), s = Math.sin(turn);
  trim.box(span, FLOOR - 0.095, 0.041, x + s * 0.019, 0, z + c * 0.019, turn);
  // Cut all the vertical joints into one piece so the mineral grain
  // carries through the folds. The dark inner arris sits behind the face.
  const cuts = [[0, 0.046, 0.58]];
  for (let i = 0; i < bays; i++) {
    const a = i * pitch, b = a + pitch;
    cuts.push([a + 0.021, 0.067, 0.96], [b - 0.021, 0.067, 0.96], [b - 0.008, 0.054, 0.68]);
    if (i + 1 < bays) cuts.push([b - 0.006, 0.043, 0.32], [b + 0.006, 0.043, 0.32], [b + 0.008, 0.054, 0.68]);
    const u = (a + b - span) / 2;
    // Count from the outside corner to mirror the lights about each
    // flight. Leave the last stones clear of the steps and seat walls.
    const index = side < 0 ? i : bays - 1 - i;
    if (index % 2 && index < (turn === 0 ? 8 : 4)) {
      guideLight(facade, shadows, x + u * c, z - u * s, turn);
    }
    const w = pitch - 0.014;
    caps.add(casting([
      [FLOOR - 0.12, w, 0.072, 0, 0.036],
      [FLOOR - 0.102, w, 0.095, 0, 0.0475],
      [FLOOR - 0.014, w, 0.095, 0, 0.0475],
      [FLOOR, w - 0.018, 0.081, 0, 0.0405],
    ], 0.005), x + u * c, 0, z - u * s, turn);
  }
  const face = new THREE.BoxGeometry(1, FLOOR - 0.31, 1, cuts.length - 1);
  const p = face.attributes.position, colors = [];
  for (let i = 0; i < p.count; i++) {
    const [u, out, tone] = cuts[Math.round((p.getX(i) + 0.5) * (cuts.length - 1))];
    p.setX(i, u - span / 2);
    p.setZ(i, p.getZ(i) > 0 ? out : 0);
    colors.push(tone, tone, tone);
  }
  face.computeVertexNormals();
  face.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  panels.add(face, x, 0.17 + (FLOOR - 0.31) / 2, z, turn);
}

// The bench returns sit wholly on the existing plinth. Each rail shoe
// bears on a full stone, including the two shorter end pieces.
function seatWall({ panels, trim, caps }, x0, z, foot, head) {
  const width = 1.4 - BENCH_DEPTH;
  const pitch = (head - foot) / 3;
  trim.box(3.68, RAIL_SILL - 0.084, width - 0.1, x0 - 1.85, 0, z);
  for (let i = 0; i <= 3; i++) {
    const left = i ? foot + (i - 0.5) * pitch : x0 - 3.8;
    const right = i === 3 ? x0 - 0.095 : foot + (i + 0.5) * pitch;
    const mid = (left + right) / 2, span = right - left - 0.014;
    const toe = i === 0 ? 0.1 : 0;
    const heel = i === 3 ? 0.042 : 0;
    const length = span - toe + heel;
    panels.add(casting([
      [0.098, length - 0.028, width - 0.054, 0, 0],
      [0.132, length, width, 0, 0],
      [RAIL_SILL - 0.158, length, width, 0, 0],
      [RAIL_SILL - 0.134, length - 0.032, width - 0.032, 0, 0],
    ], 0.016), mid + (toe + heel) / 2, 0, z);
    caps.add(casting([
      [RAIL_SILL - 0.12, span, width + 0.074, 0, 0],
      [RAIL_SILL - 0.094, span, width + 0.15, 0, 0],
      [RAIL_SILL - 0.016, span, width + 0.15, 0, 0],
      [RAIL_SILL, span - 0.028, width + 0.118, 0, 0],
    ], 0.012), mid, 0, z);
  }
}

// Cut the arcade into two runs. The joints from the flights continue
// under the canopy, with a full course centred on each row of feet.
// Only the exposed paving needs the shallow V cuts between flags.
function arcadePaving(w, d, setback, poolCut, southCut, poolLine, sideLine) {
  const slabs = new Parts();
  const west = -w / 2, east = w / 2 - 1, north = 2 - d / 2, south = d / 2;
  // End the pool run on a full Charlotte joint just before the glass.
  const join = Math.round((west + setback) / southCut) * southCut, inner = south - setback;
  const course = (line, depth) => [0, line - 0.62, line + 0.62, (line + 0.62 + depth) / 2, depth];
  const marks = (start, end, size) => {
    const cuts = [start];
    for (let i = Math.ceil((start + 0.4) / size); i * size < end - 0.4; i++) cuts.push(i * size);
    return [...cuts, end];
  };
  // The landing texture holds two stones per repeat. Locate the
  // dark joint at the low point and fold the pale edges up to grade.
  function cuts(lines) {
    return lines.flatMap((v, i) => {
      const u = i / 2;
      if (!i || i === lines.length - 1) return [[v, u, 0]];
      return [[v - 0.012, u - 0.005, 0], [v, u + 0.002, 0.006], [v + 0.012, u + 0.009, 0]];
    });
  }
  function flags(xs, zs) {
    const g = new THREE.PlaneGeometry(1, 1, xs.length - 1, zs.length - 1);
    const { position, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      const [x, u, a] = xs[i % xs.length];
      const [z, v, b] = zs[Math.floor(i / xs.length)];
      position.setXYZ(i, x, -Math.max(a, b), z);
      uv.setXY(i, u, v);
    }
    g.computeVertexNormals();
    slabs.add(g);
  }
  flags(cuts(course(poolLine, join - west).map(v => west + v)), cuts(marks(north, south, poolCut)));
  flags(cuts(marks(join, east, southCut)), cuts(course(sideLine, south - inner).map(v => south - v).reverse()));
  flags([[join, join / (2 * southCut), 0], [east, east / (2 * southCut), 0]],
    [[north, north / (2 * poolCut), 0], [inner, inner / (2 * poolCut), 0]]);

  // Leave the underside and the edge of the slab intact. Remove the
  // original flat top so it cannot show through the recessed joints.
  const bed = new THREE.BoxGeometry(w - 1, 0.12, d - 2);
  bed.setIndex(Array.from(bed.index.array).filter(i => bed.attributes.normal.getY(i) < 0.5));
  slabs.add(bed, -0.5, -0.06, 1);
  return slabs.mesh(landingStone(), 'Chrysler Hall arcade paving', { keepIndex: true });
}

export function buildChryslerHall(frontage, shadows, benches) {
  const { box, x0, x1, z0, z1, cx: x, cz: z, sideBay: pitch, foyerW, foyerD, west } = frontage;
  const w = x1 - x0, d = z1 - z0;
  const group = new THREE.Group();
  group.name = 'Chrysler Hall';
  const stone = new Parts(), trim = new Parts(), shade = new Parts();
  const facade = new Facade(), caps = new Parts();

  // Recess the centre of the street wall for the lower lobby.
  const inset = 2.6, setback = 5.3;
  const entryWidth = (d - 2 * inset) * 3 / 7;
  const panels = new Parts();
  const structure = { group, shade, trim, caps, stone, panels, cuts: new Map(), concrete: new Parts(), decks: new Parts() };
  const dockDepth = northDock(structure, facade, x0, x1, z0, pitch);
  // Set the flag course into the existing podium. Its top stays
  // exactly level with both flights and the recessed vestibules.
  shade.box(w - 1, FLOOR - STREET - 0.12, d - dockDepth, x - 0.5, STREET, z + dockDepth / 2);
  // Six flags to a Charlotte bay, fourteen from the pool axis to
  // each return. Each repeat of the landing material contains two.
  const poolHalf = 17, poolCut = poolHalf / 14, southCut = pitch / 6;
  const rail = x0 + 1.7;
  const plan = { x, z, w, d, floor: FLOOR, gallery: GALLERY, inset, rail };
  const { westInset, flankInset } = pierLines(plan);
  const arcade = arcadePaving(w, d, setback, poolCut, southCut, westInset, flankInset);
  arcade.position.set(x, FLOOR, z);
  arcade.castShadow = false;
  group.add(arcade);
  shadows.pad(x, STREET, z, w, d, 0, 4);
  // Only the west and south terraces meet plaza grade. Stop the
  // fade inside the platform on the two street-level elevations.
  shadows.pad(x - 3, 0, z + 3, w - 6, d - 6, 0, 5);
  shadows.pad(x, FLOOR, z, foyerW, foyerD, 0, 6.2, 0.72);
  shadows.pad(x1, STREET, z, 0.48, entryWidth, 0, 2.15, 0.52);
  shadows.pad(x1 + 1.18, STREET, z, 2.8, entryWidth - 2.6, 0, 1.94, 0.46);
  // Stepped podium with returns on both ends of the flight. The same
  // treads drive the character's foot placement, including at the corners.
  const treads = [], approach = new Parts();
  for (let i = 0; i < STEPS; i++) {
    const run = (STEPS - i) * TREAD, span = poolHalf + run;
    shadows.pad(x0 - run, i * RISE, z, 0.04, span * 2, 0, 0.45);
    const top = (i + 1) * RISE;
    const back = i === STEPS - 1 ? 0 : run - TREAD - 0.024;
    approach.add(stairSlab(back, run, top, top, RISE, 2 * span, true, poolCut), x0, 0, z, -Math.PI / 2);
    for (const side of [-1, 1]) {
      shadows.pad(x0 - run / 2, i * RISE, z + side * span, run, 0.04, 0, 0.23);
    }
    treads.push({ edge: x0 - run, span, top });
  }
  // The opening between the south guards spans five bays. Continue
  // from the Charlotte landing up to the foyer, returning each tread
  // around both ends so the terrace stays open in both directions.
  const southSteps = [];
  for (let i = 0; i < STEPS; i++) {
    const run = (STEPS - i) * 0.33, span = 2.5 * pitch + run;
    const end = z1 + run, top = (i + 1) * RISE;
    const back = i === STEPS - 1 ? 0 : run - 0.33 - 0.024;
    approach.add(stairSlab(back, run, top, top, RISE, 2 * span, true, southCut), x, 0, z1);
    shadows.pad(x, i * RISE, end, 2 * span, 0.04, 0, 0.22, 0.42);
    for (const side of [-1, 1]) {
      const edge = x + side * span;
      shadows.pad(edge, i * RISE, z1 + run / 2, 0.04, run, 0, 0.23);
    }
    southSteps.push({ end, span, top });
  }
  group.add(approach.mesh(stairStone(), 'Pool and Charlotte foyer steps'));
  // The closed ends of the plinth sit behind the last two column bays.
  const plinthWidth = inset + 2 * pitch;
  for (const side of [-1, 1]) {
    // Carry the south course across the end of the pool-side coping.
    const overlap = side < 0 ? 0.095 : 0;
    const mid = x + side * (w - plinthWidth + overlap) / 2;
    arcadeEdge(structure, facade, shadows, mid, z1, 0, plinthWidth + overlap, 10, side);
  }
  const groundAt = (px, pz) => {
    if (pz >= z1 && pz <= southSteps[0].end) {
      for (let i = STEPS - 1; i >= 0; i--) {
        const s = southSteps[i];
        if (pz <= s.end && Math.abs(px - x) <= s.span) return s.top;
      }
    }
    if (px > x0 + 1 || px < treads[0].edge) return 0;
    const dz = Math.abs(pz - z);
    for (let i = STEPS - 1; i >= 0; i--) if (px >= treads[i].edge && dz <= treads[i].span) return treads[i].top;
    return 0;
  };

  const bearings = colonnade(structure, shadows, plan, facade);
  // The long walls have nine bays. The foyer occupies the five
  // immediately after the west corner. The stage closes the last three.
  const sills = new Parts();
  const lights = { start: x - 3.5 * pitch, pitch, count: 5 };
  const sideSpan = pitch * lights.count;
  const centre = lights.start + sideSpan / 2, end = lights.start + sideSpan;
  bearings.sideGlass = [centre - x, sideSpan / 2];
  // Travertine at the corners and across the back frames the three glass
  // elevations. The central west bay has a ticket booth under the balcony.
  const height = PIER_H - FLOOR;
  const span = 5 * bearings.plazaPitch;
  // Measure both stone returns from the lower wall line.
  const projection = 0.62, shoulder = setback - projection;
  const endWidth = (d - 2 * shoulder - span) / 2;
  const stageInset = 4.14;
  // Keep daylight between the outer pair of piers and the returns
  // of the stone wings. The mitre sits behind both rows, still well
  // in front of the recessed glass and the doors below the balcony.
  const poolFace = 3.98, sideFace = 4.02, stageFace = 3.12;
  const poolGlass = setback + 0.14, sideGlass = setback + 0.16;
  // The stage screen ends on the same line as the projecting side leaves.
  const stageProjection = stageInset - stageFace;
  eastFront(structure, facade, x1, x1 - stageInset, z, d - 2 * stageInset, entryWidth / 3, stageProjection);
  group.add(structure.concrete.mesh(castStone(), 'Chrysler Hall piers and beams'));
  facade.run(west, FLOOR, z, -Math.PI / 2, span, height, 5, GALLERY - FLOOR, i => i === 2 ? 'counter' : 'entry', setback - poolGlass);
  ticketOffice(structure, facade, west, z, -Math.PI / 2, span / 5);
  const wing = x0 + shoulder;
  hallBalcony(facade, shadows, { rail, glass: wing, z, gallery: GALLERY, bay: bearings.plazaPitch });
  // Keep the stone just behind the inside faces of the two pier
  // rows. Each return takes up the projection of its neighbour.
  for (const side of [-1, 1]) {
    // The two upper screens meet on a mitre beyond the lower corner.
    const wrap = endWidth + 0.48;
    stoneScreen(structure, wing, z + side * (span + wrap) / 2, -Math.PI / 2, wrap, facade,
      shoulder - poolFace, { corner: side, overhang: shoulder - 0.48 - sideFace });
    panels.box(projection, height, 0.34, (west + wing) / 2, FLOOR, z + side * (span / 2 + 0.17));
    const pz = z + side * (d / 2 - setback);
    const outer = z + side * (d / 2 - shoulder);
    const turn = side < 0 ? Math.PI : 0;
    const corner = wing - 0.48;
    stoneScreen(structure, (corner + lights.start) / 2, outer, turn, lights.start - corner, null,
      shoulder - sideFace, { corner: -side, overhang: shoulder - 0.48 - poolFace });
    const cheek = z + side * (span / 2 + 0.076);
    galleryReveal(structure, [x0 + poolGlass + 0.32, cheek], [x0 + poolFace, cheek]);
    for (const jamb of [lights.start - 0.076, end + 0.076]) {
      galleryReveal(structure, [jamb, z + side * (d / 2 - sideGlass - 0.32)],
        [jamb, z + side * (d / 2 - sideFace)]);
    }
    for (const jamb of [lights.start - 0.17, end + 0.17]) {
      panels.box(0.34, height, projection, jamb, FLOOR, (pz + outer) / 2);
    }

    // Turn the stone forward at the stage, leaving a full recessed
    // exit bay under the gallery. Close the step behind the pier.
    const step = end + pitch, back = x1 - stageInset + 0.36;
    const stage = z + side * (d / 2 - stageInset);
    stoneScreen(structure, (end + step) / 2, outer, turn, pitch, facade, shoulder - sideFace);
    // The public side lobby ends at this pier. Back the recess
    // with a stone lining on the existing one-metre sill boundary.
    panels.box(pitch, GALLERY - FLOOR, 0.74, (end + step) / 2, FLOOR, pz - side * 0.63);
    stoneScreen(structure, (step + back) / 2, stage, turn, back - step, null,
      stageProjection, { split: side > 0 ? pitch : back - step - pitch });
    panels.box(0.32, GALLERY - FLOOR, Math.abs(stage - pz), step + 0.14, FLOOR, (stage + pz) / 2);
    galleryReveal(structure, [step + 0.092, z + side * (d / 2 - sideFace - 0.34)],
      [step + 0.092, z + side * (d / 2 - stageFace)]);

    // Keep the doors on the stair axis even though the glass shifts west.
    facade.run(centre, FLOOR, pz, turn, sideSpan, height, lights.count, GALLERY - FLOOR, i => {
      const column = side > 0 ? i : lights.count - 1 - i;
      if (side > 0 && column === 3) return 'counter';
      return Math.abs(column - 3) === 1 ? 'entry' : 'window';
    }, setback - sideGlass, sills);
    if (side > 0) ticketOffice(structure, facade, x, pz, turn, pitch);
  }
  const colliders = [];
  const returnOffset = 21.7, wallOffset = returnOffset - BENCH_DEPTH / 2;
  for (const side of [-1, 1]) {
    const pz = z + side * returnOffset;
    colliders.push({ minX: x0 - 3.8, maxX: x0, minZ: pz - 0.78, maxZ: pz + 0.78, name: 'wall' });
    // Recess a seat into the outside of each return. Keep the face
    // against the steps and the walking limit exactly where they were.
    const wallZ = z + side * wallOffset;
    shadows.pad(x0 - 1.85, 0, wallZ, 3.7, 1.4 - BENCH_DEPTH, 0, 0.56, 0.52);
    const length = d / 2 - poolHalf;
    arcadeEdge(structure, facade, shadows, x0, z + side * (poolHalf + length / 2), -Math.PI / 2, length, 8, side);
    seatWall(structure, x0, wallZ, treads[0].edge + 0.26, treads.at(-1).edge);
    benches.push([x0 - 1.9, pz + side * 0.78, side]);
  }

  // Append the side window stones last to preserve the cut and tint
  // sequence of the existing travertine elevations.
  panels.list.push(...sills.list);
  cladding(structure);
  // The roof screens supply their own sweep coordinates. Add them
  // after projecting the vertical cuts on the walls below.
  hallRoof(structure, { ...plan, stageInset }, shadows);
  group.add(panels.mesh(travertine(), 'Travertine screens and ticket windows'));
  foyer(group, facade, shade, x, z, foyerW, foyerD, bearings.plazaPitch, lights);
  stairScreens(group, hallStairs(frontage));
  group.add(hallRailings(facade, shadows, {
    x0, x1, z0, z1, inset, floor: FLOOR, gallery: GALLERY, rail, span, west: wing, bearings,
  }, {
    offset: wallOffset, first: treads[0].edge, last: treads.at(-1).edge, slope: RISE / TREAD,
  }));

  const reflect = facade.build(group, true, bearings);
  group.add(stone.mesh(concrete(), 'Fascia and gallery beams'),
    shade.mesh(concreteDeep(), 'Podium and stage house'), trim.mesh(granite(), 'Recessed courses'), caps.mesh(coping(), 'Roof coping'));
  const galleryView = new THREE.Vector3(wing, GALLERY + 2.3, z);
  return { group, galleryView, box, top: STAGE_TOP, groundAt, reflect, colliders };
}
