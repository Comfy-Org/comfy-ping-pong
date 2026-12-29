import * as THREE from 'three';
import { castStone, concrete, concreteDeep, coping, travertine, hallScreenStone, granite, bowlLining, landingStone, stairStone } from '../materials.js';
import { Parts, roofSheets } from './parts.js';
import { STREET } from './Podium.js';
import { stairSlab } from './PlazaSteps.js';
import { hallRailings, RAIL_SILL } from '../props/ChryslerRailings.js';
import { BENCH_DEPTH } from '../props/ChryslerBenches.js';
import { Facade } from './Facade.js';
import { colonnade, pierOffset, PIER_H, ROOF } from './HallColonnade.js';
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
    for (const t of [2.41, 5.59]) {
      frames.add(new THREE.BoxGeometry(0.16, 0.45, length).rotateX(-dir * slope),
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
  group.add(wood.mesh(bowlLining(), 'Auditorium lining'));
}

// Vein-cut stone turns the corners behind the two outermost piers.
// Carry the vertical joints straight past the gallery. The back of the
// recessed panel bed meets the solid return at the edge of the glass.
function stoneScreen({ panels, trim, cuts }, x, z, turn, width, entrance, advance = 0, extension = 0) {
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
    // The pair of pale doors at either end of the pool front sits
    // inside the masonry. Splay both jambs back to the metal frame.
    const opening = 2.48, leaf = 1.03, top = FLOOR + 2.68;
    const cheek = (width - opening) / 2;
    for (const sign of [-1, 1]) {
      const u = sign * (width - cheek) / 2;
      box(trim, u, -0.41, cheek - 0.04, 0.88, FLOOR, FLOOR + 0.17);
      box(panels, u, -0.4, cheek, 1, FLOOR + 0.17, head);
      const jamb = new THREE.BoxGeometry(0.21, head - FLOOR, 0.92);
      const pos = jamb.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        if (pos.getZ(i) > 0) pos.setX(i, pos.getX(i) + sign * 0.18);
      }
      jamb.computeVertexNormals();
      const centre = sign * (leaf + 0.105);
      panels.add(jamb, x + centre * c - 0.38 * s, (head + FLOOR) / 2,
        z - centre * s - 0.38 * c, turn);
      box(entrance.mullions, sign * leaf / 2, -0.71, leaf - 0.034, 0.09, FLOOR + 0.04, top);
      box(entrance.frames, sign * 0.12, -0.63, 0.042, 0.08, FLOOR + 0.84, FLOOR + 1.45);
    }
    box(entrance.frames, 0, -0.81, opening, 0.15, FLOOR, head);
    box(panels, 0, -0.36, opening, 0.84, top + 0.09, head);
  } else {
    box(trim, 0, -0.22, width - 0.04, 0.48, FLOOR, head);
    box(trim, 0, -0.19, width - 0.04, 0.5, FLOOR, FLOOR + 0.19);
  }
  // The upper corner is cantilevered on the gallery. A signed
  // extension wraps the outer edge while the glass jamb stays put.
  const span = width + Math.abs(extension);
  const centre = extension / 2;
  box(trim, centre, advance / 2, span - 0.42, 0.48 + advance, GALLERY, PIER_H);
  box(panels, centre, 0.24 + advance / 2, span - 0.025, 0.55 + advance, GALLERY - 0.19, GALLERY + 0.02);
  // At the stage the upper wall bridges two different ground-floor
  // setbacks. Close both ends of each cantilever back to the lintel.
  for (const end of extension ? [-Math.sign(extension)] : advance ? [-1, 1] : []) {
    const jamb = end * (width / 2 - 0.1);
    box(panels, jamb, advance / 2 + 0.16, 0.2, advance + 0.32, GALLERY, PIER_H);
  }
  const levels = [[sill, PIER_H, 0.48 + advance, span, centre]];
  if (!entrance) levels.push([FLOOR + 0.19, head, 0.1, width, 0]);
  for (const [base, top, out, run, offset] of levels) {
    const upper = base === sill, rows = upper ? 3 : 1;
    const columns = Math.ceil(run / 1.88), pitch = run / columns;
    const rise = (top - base) / rows;
    // Set the stone in separate courses over the continuous backing.
    // The narrow beds step back at the head under the cantilever.
    for (let row = 0; row < rows; row++) {
      const h = rise - (upper ? 0.032 : 0);
      const depth = upper ? 0.32 - 0.035 * row : 0.32;
      const y = base + rise * (row + 0.5);
      for (let i = 0; i < columns; i++) {
        const u = offset + (i + 0.5) * pitch - run / 2;
        const slab = new THREE.BoxGeometry(pitch - 0.018, h, depth, 4, 4, 1);
        const { position: p, uv, normal } = slab.attributes;
        const colors = [];
        for (let j = 0; j < p.count; j++) {
          // Fold the four arrises back into the mortar bed.
          const a = p.getX(j), b = p.getY(j);
          const edge = Math.abs(a) > pitch * 0.4 || Math.abs(b) > h * 0.4;
          if (edge && p.getZ(j) > 0) p.setZ(j, p.getZ(j) - 0.018);
          if (a && Math.abs(a) < pitch * 0.4) p.setX(j, Math.sign(a) * (pitch / 2 - 0.052));
          if (b && Math.abs(b) < h * 0.4) p.setY(j, Math.sign(b) * (h / 2 - 0.046));
          // Project the veins after folding the edges. Otherwise a
          // quarter of the texture is compressed into each bevel.
          if (upper && normal.getZ(j) > 0) {
            uv.setXY(j, 0.5 + p.getX(j) / pitch, 0.5 + p.getY(j) / rise);
          }
          const tone = (edge ? 0.8 : 1) * (upper ? 0.86 : 0.66);
          colors.push(tone, tone, tone);
        }
        slab.computeVertexNormals();
        slab.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        if (upper) cuts.set(slab, { leaf: i, row, courses: 1 });
        const v = out - 0.32 + depth / 2;
        panels.add(slab, x + u * c + v * s, y, z - u * s + v * c, turn);
      }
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
  const slab = new THREE.BoxGeometry(width - 0.04, height, 0.18, 6, 10, 1);
  const { position } = slab.attributes;
  const colors = [];
  for (let i = 0; i < position.count; i++) {
    const t = position.getX(i) / width + 0.5;
    const tone = 0.36 + 0.48 * THREE.MathUtils.smoothstep(t, 0, 1);
    colors.push(tone, tone, tone);
  }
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

// Full-depth travertine returns around three punched ticket openings.
// Local +Z faces out to the plaza or Charlotte Street.
function ticketOffice({ panels, trim, caps }, { doors, frames, light }, x, z, turn, width) {
  const c = Math.cos(turn), s = Math.sin(turn);
  const box = (parts, u, v, w, depth, y, height) =>
    parts.box(w, height, depth, x + u * c + v * s, FLOOR + y, z - u * s + v * c, turn);
  const pitch = width * 0.211, slot = 0.68, sill = 0.96, head = 2.91;
  const depth = 1.84;
  box(trim, 0, 0.47, width - 0.18, 1, 0, GALLERY - FLOOR);
  box(panels, 0, depth / 2, width, depth, 0, sill);
  box(panels, 0, depth / 2, width, depth, head, GALLERY - FLOOR - head);
  for (const side of [-1, 1]) {
    const wing = width / 2 - pitch - slot / 2;
    box(panels, side * (width - wing) / 2, depth / 2, wing, depth, sill, head - sill);
    box(panels, side * pitch / 2, depth / 2, pitch - slot, depth, sill, head - sill);
  }
  // One continuous counter under the three deep slots. Keep the
  // dark back wall well behind the glass so the reveals catch light.
  box(caps, 0, 1.69, pitch * 2 + slot + 0.34, 1.06, sill - 0.105, 0.12);
  for (const u of [-pitch, 0, pitch]) {
    box(frames, u, 1.04, slot, 0.15, sill, head - sill);
    for (const side of [-1, 1]) {
      box(frames, u + side * (slot / 2 - 0.03), 1.37, 0.06, 0.18, sill, head - sill);
    }
    box(frames, u, 1.36, slot, 0.16, sill + 0.36, 0.078);
    doors.add(new THREE.PlaneGeometry(slot - 0.1, head - sill - 0.12),
      x + u * c + 1.42 * s, FLOOR + (sill + head) / 2, z - u * s + 1.42 * c, turn);
    box(light, u, 1.59, slot - 0.14, 0.055, head - 0.06, 0.055);
  }
}

// The stage stays blind behind the east colonnade. Draw the centre
// three bays back under the loft, leaving the stone shoulders forward.
// The dark bed closes every joint, including the slots beside each fin.
function stageWall({ panels, trim, cuts }, frames, wall, z, depth, bay) {
  const head = PIER_H - 0.34, back = wall - 2.48, nose = wall + 0.43;
  trim.box(0.54, PIER_H - FLOOR, depth, back - 0.24, FLOOR, z);
  trim.box(nose - back, PIER_H - head, depth, (nose + back) / 2, head, z);
  for (const side of [-1, 1]) {
    panels.box(0.32, PIER_H - FLOOR, 0.43, wall + 0.34, FLOOR, z + side * (depth / 2 + 0.14));
  }

  for (let i = -3; i <= 3; i++) {
    const lo = Math.max(-depth / 2, (i - 0.5) * bay);
    const hi = Math.min(depth / 2, (i + 0.5) * bay);
    const t = z + (lo + hi) / 2, width = hi - lo;
    const centre = Math.abs(i) < 2;
    const face = wall - (centre ? 1.78 : 0.16);
    const splay = centre ? 1.05 : 0.58;
    const clear = width - 2 * splay;
    // Each pair of jambs folds back to the recessed masonry. Carry
    // the darker return into the joint at the edge of the first slab.
    for (const dir of [-1, 1]) {
      const reveal = new THREE.BoxGeometry(nose - back, head - FLOOR, splay, 1, 10, 1);
      const p = reveal.attributes.position;
      for (let j = 0; j < p.count; j++) {
        if (p.getX(j) > 0 && dir * p.getZ(j) < 0) p.setX(j, p.getX(j) - (nose - face - 0.32));
      }
      reveal.computeVertexNormals();
      panels.add(reveal, (back + nose) / 2, (head + FLOOR) / 2, t + dir * (width - splay) / 2);
    }
    // A sloping head and sill frame the full-height panels. The
    // lower return closes the gap behind the projecting gallery.
    const ledge = (y, front) => [y, front - back, clear, (front - back) / 2];
    panels.pier(back, t, 0, [ledge(head - 0.92, face), ledge(head, nose)]);
    panels.pier(back, t, 0, [ledge(GALLERY - 0.38, nose), ledge(GALLERY + 0.22, face)]);
    const gap = centre ? 0.28 : 0.12;
    const pitch = (clear - 2 * gap) / 3;
    const rise = (head - 0.92 - GALLERY - 0.22) / 3;
    for (let j = -1; j <= 1; j++) {
      const u = t + j * pitch;
      const slab = (base, h, front, row) => {
        const thickness = front - back;
        const g = new THREE.BoxGeometry(thickness, h, pitch - 0.038, 1, 5, 3);
        // Shade the stone where it turns into the deep reveals. This
        // elevation faces away from the sun for most of the walk.
        const p = g.attributes.position, colors = [];
        for (let k = 0; k < p.count; k++) {
          const edge = clear / 2 - Math.abs(j * pitch + p.getZ(k));
          const tone = (centre ? 0.72 : 1) * (0.43 + 0.57 * THREE.MathUtils.smoothstep(edge, gap, splay + 0.74));
          colors.push(tone, tone, tone);
        }
        g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        if (row !== undefined) cuts.set(g, { leaf: 3 * (i + 3) + j + 1, row, courses: 1 });
        panels.add(g, back + thickness / 2, base + h / 2, u);
      };
      for (let k = 0; k < 3; k++) slab(GALLERY + 0.22 + rise * k, rise - 0.04, face - (j ? 0 : 0.16), k);
      if (!centre) slab(FLOOR + 0.19, GALLERY - FLOOR - 0.6, face - 0.32);
    }
    if (centre) {
      // A continuous bronze screen in the shadow under the gallery.
      // Split the louvres on the same module as the three stones above.
      const h = GALLERY - FLOOR - 0.4;
      for (let k = 0; k <= 3; k++) {
        frames.box(0.25, h, 0.11, face, FLOOR, t + (k - 1.5) * pitch);
      }
      for (let k = 0; k < 15; k++) {
        frames.box(0.22, 0.11, pitch * 3, face - 0.15, FLOOR + k * h / 15, t);
      }
    }
  }
}

// Saint Pauls faces the travertine screen and the lower-level Little
// Hall entrance. Keep the bronze doors and ticket windows behind the
// established edge of the podium. Only the overhead hood projects.
function eastFront(structure, facade, edge, wall, z, depth, bay) {
  const { panels, shade, trim, caps, decks } = structure;
  stageWall(structure, facade.frames, wall, z, depth, bay);
  const width = 3 * bay, height = FLOOR - STREET;
  const limit = depth / 2 + (edge - wall);
  const axes = [width / 2, 2.5 * bay, pierOffset(7, 7, bay), limit];
  // Carry the piers through the plinth on either side of the canopy.
  // The outer stones taper back into the shadow below the coping.
  for (const dir of [-1, 1]) {
    const side = limit - width / 2, t = z + dir * (limit - side / 2);
    trim.box(0.44, height - 0.16, side - 0.3, edge - 0.79, STREET, t - dir * 0.15);
    panels.box(1, height - 0.16, 0.61, edge - 0.54, STREET, z + dir * (limit - 0.33));
    caps.box(1.1, 0.16, side, edge - 0.45, FLOOR - 0.16, t);
    for (let i = 1; i < axes.length; i++) {
      const start = axes[i - 1], span = axes[i] - start;
      const n = Math.round(span / 1.95), pitch = span / n;
      panels.pier(edge, z + dir * start, Math.PI / 2, [
        [STREET, 0.66, 0.76, 0, -0.38],
        [FLOOR - 0.32, 1.28, 0.79, 0, -0.395],
        [FLOOR - 0.16, 1.28, 0.72, 0, -0.43],
      ]);
      for (let j = 0; j < n; j++) {
        const u = z + dir * (start + pitch * (j + 0.5));
        panels.box(0.34, height - 0.61, pitch - 0.04, edge - 0.46, STREET + 0.26, u);
      }
    }
  }
  const { frames, doors, light } = facade;
  const band = (parts, u, w, base, h, x, d) => parts.box(d, h, w, edge + x, STREET + base, z + u);
  band(shade, 0, width, 0, 2.7, -0.97, 0.32);
  band(trim, 0, width, 0, 0.08, -0.35, 0.85);
  for (const dir of [-1, 1]) {
    band(panels, dir * (width / 2 - 0.34), 0.68, 0, 2.72, -0.43, 1);
    // Fold the fixed lights back to the four door leaves. The
    // splayed returns close the recess under the canopy at each end.
    const jamb = (bay - 0.78 - 4.14) / 2;
    const inside = bay - 2.07 - jamb, run = inside - 2.76;
    const length = Math.hypot(run, 0.62), turn = Math.PI / 2 + dir * Math.atan2(0.62, run);
    const at = z + dir * (inside + 2.76) / 2;
    doors.add(new THREE.PlaneGeometry(length, 2.14), edge - 0.31, STREET + 1.36, at, turn);
    frames.box(length, 0.21, 0.13, edge - 0.31, STREET + 0.08, at, turn);
    frames.box(length, 0.27, 0.13, edge - 0.31, STREET + 2.43, at, turn);
    band(frames, dir * inside, 0.12, 0.08, 2.62, -0.04, 0.19);
    for (const side of [-1, 1]) {
      band(panels, dir * bay + side * (2.07 + jamb / 2), jamb, 0, 2.7, -0.41, 0.83);
    }
    band(panels, dir * bay, 4.14, 0, 0.97, -0.41, 0.83);
    band(panels, dir * bay, 4.14, 2.41, 0.29, -0.41, 0.83);
    for (const offset of [-1.38, 0, 1.38]) {
      const u = dir * bay + offset;
      band(frames, u, 1.38, 0.97, 1.44, -0.36, 0.1);
      doors.add(new THREE.PlaneGeometry(1.09, 1.31), edge - 0.28, STREET + 1.71, z + u, Math.PI / 2);
    }
    band(caps, dir * bay, 4.56, 0.93, 0.14, -0.11, 0.6);
  }
  for (let j = -2; j < 2; j++) {
    const u = (j + 0.5) * 1.38;
    band(frames, u, 1.38, 0.08, 2.62, -0.7, 0.12);
    doors.add(new THREE.PlaneGeometry(1.27, 2.14), edge - 0.62, STREET + 1.36, z + u, Math.PI / 2);
    band(light, u + (j % 2 ? -0.53 : 0.53), 0.036, 0.91, 0.72, -0.54, 0.11);
  }
  // Turn the arch of the high roof into a shallow bow over the lower
  // entrance. The cantilever is deepest on the centre door axis. Its
  // underside rises from the wall to a thin, continuous stone fascia.
  const half = width / 2, reach = 4.92, sweep = 2.74, rim = 0.21;
  const stations = 36, back = -0.86;
  const projection = u => reach - sweep * (u / half) ** 2;
  const arc = Array.from({ length: stations + 1 }, (_, i) => {
    const u = (2 * i / stations - 1) * (half - rim);
    return [edge + projection(u) - rim, z + u];
  });
  roofSheets(decks, [[edge + back, z - half + rim], ...arc, [edge + back, z + half - rim]],
    STREET + 3.414, stations + 2, 1.36);
  // Sweep every section through the same stations so the lip, chase
  // and sloping soffit meet on both end returns.
  function course(batch, base, top, inset, depth, lift = 0) {
    const g = new THREE.BoxGeometry(1, 1, width, 1, 1, stations);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getZ(i), front = projection(u) - inset;
      const leading = p.getX(i) > 0;
      const out = leading ? front : depth ? front - depth : back;
      const y = p.getY(i) > 0 ? top : base + (leading ? lift : 0);
      p.setXYZ(i, out, y, u);
    }
    g.computeVertexNormals();
    batch.add(g, edge, STREET, z);
  }
  course(trim, 2.7, 3.05, 0.42, 0, 0.22);
  course(frames, 2.92, 3.05, 0.24, 0.19);
  course(light, 2.907, 2.925, 0.33, 0.082);
  course(panels, 3.05, 3.39, 0.055, 0);
  course(caps, 3.39, 3.48, 0, rim);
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

// Continue the gallery grid down through the retaining wall. The
// battered supports and the cap stay inside the old face of the dock.
function northDock({ shade, caps, panels, trim }, frames, x0, x1, z0, pitch) {
  const height = FLOOR - STREET;
  const pier = i => (x0 + x1) / 2 + pierOffset(i, 9, pitch);
  const centre = (pier(5) + pier(6)) / 2;
  const span = x1 - 1 - x0, mid = x0 + span / 2;
  const depth = 4.6;
  caps.box(span, 0.19, depth, mid, FLOOR - 0.19, z0 + depth / 2);
  trim.box(span, 0.11, 1.91, mid, FLOOR - 0.3, z0 + 1.045);
  for (const [end, start, sign] of [[x0, 5, -1], [x1 - 1, 6, 1]]) {
    const jamb = pier(start);
    // Recess the long stone spandrel between the gallery supports.
    // Its top joint runs through behind the projecting slab edge.
    const range = Math.abs(end - jamb), centreX = (end + jamb) / 2;
    trim.box(range, height - 0.19, depth - 0.86, centreX, STREET, z0 + (depth + 0.86) / 2);
    shade.box(range, 0.22, 0.77, centreX, STREET, z0 + 0.52);
    for (let i = start; i >= 0 && i <= 9; i += sign) {
      const x = pier(i);
      const next = i === 0 || i === 9 ? end : pier(i + sign);
      const width = Math.abs(next - x);
      panels.pier(x, z0, 0, [
        [STREET, 1.32, 1, 0, 0.5],
        [FLOOR - 0.72, 0.76, 0.86, 0, 0.56],
        [FLOOR - 0.3, 1.52, 0.94, 0, 0.52],
      ]);
      // Cut the plinth into full-height recesses between the bearings.
      // The end panels turn forward to meet the battered piers. Keep
      // the middle panel deep in shade under the projecting slab.
      const clear = width - 1.24;
      const middle = clear * 0.48;
      const wing = (clear - middle) / 2;
      const axis = (x + next) / 2;
      const bottom = STREET + 0.22, top = FLOOR - 0.33;
      const panel = (u, span, left, right) => {
        const g = new THREE.BoxGeometry(span - 0.035, top - bottom, 1, 1, 4, 1);
        const { position } = g.attributes;
        const tint = [];
        for (let k = 0; k < position.count; k++) {
          const face = position.getX(k) < 0 ? left : right;
          position.setZ(k, position.getZ(k) < 0 ? face : 0.93);
          const y = position.getY(k) / (top - bottom);
          const light = (1 - 0.53 * face) * (1 - 1.52 * y * y);
          tint.push(light, light, light);
        }
        g.computeVertexNormals();
        g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
        panels.add(g, u, (bottom + top) / 2, z0);
      };
      const offset = (middle + wing) / 2;
      panel(axis - offset, wing, 0.16, 0.71);
      panel(axis, middle, 0.71, 0.71);
      panel(axis + offset, wing, 0.71, 0.16);
    }
    panels.box(0.66, height - 0.3, 0.94, end - sign * 0.33, STREET, z0 + 0.51);
  }
  // Splay the two reveals back to a shutter in the shadow of the deck.
  const rear = z0 + depth;
  frames.box(pitch, height - 0.19, 0.22, centre, STREET, rear - 0.11);
  trim.box(pitch, 0.12, depth - 0.24, centre, STREET, z0 + depth / 2);
  for (const side of [-1, 1]) {
    shade.pier(centre + side * pitch / 2, z0 + depth / 2, 0, [
      [STREET, 1.21, depth - 0.55, -side * 0.35],
      [FLOOR - 0.3, 0.68, depth - 0.55, -side * 0.35],
    ]);
  }
  for (let i = 0; i < 10; i++) {
    trim.box(pitch - 2.14, 0.201, 0.12, centre, STREET + 0.12 + 0.22 * i, rear - 0.25);
  }
  return depth;
}

/** A continuous arcade on the mapped rectangle. Its west front faces the pool. */
export function buildChryslerHall(footprint, shadows, benches) {
  const xs = footprint.map((p) => p[0]);
  const zs = footprint.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const w = x1 - x0, d = z1 - z0;
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
  const group = new THREE.Group();
  group.name = 'Chrysler Hall';
  const stone = new Parts(), trim = new Parts(), shade = new Parts();
  const facade = new Facade(), caps = new Parts();

  // Recess the centre of the street wall for the lower lobby.
  const inset = 2.6, setback = 5.3;
  const entryWidth = (d - 2 * inset) * 3 / 7;
  const panels = new Parts();
  const structure = { group, shade, trim, caps, stone, panels, cuts: new Map(), concrete: new Parts(), decks: new Parts() };
  const pitch = (w - 2 * inset) / 9;
  const dockDepth = northDock(structure, facade.frames, x0, x1, z0, pitch);
  // Set the flag course into the existing podium. Its top stays
  // exactly level with both flights and the recessed vestibules.
  shade.box(w - 1, FLOOR - STREET - 0.12, d - dockDepth, x - 0.5, STREET, z + dockDepth / 2);
  const paving = new THREE.BoxGeometry(w - 1, 0.12, d - 2);
  const { position, normal, uv } = paving.attributes;
  for (let i = 0; i < position.count; i++) {
    const across = (position.getX(i) + 0.5) / (pitch / 3);
    const along = (position.getZ(i) + 1) / (d / 24);
    uv.setXY(i, normal.getX(i) ? along : across, normal.getY(i) ? along : position.getY(i));
  }
  const arcade = new THREE.Mesh(paving, landingStone());
  arcade.position.set(x - 0.5, FLOOR - 0.06, z + 1);
  arcade.name = 'Chrysler Hall arcade paving';
  arcade.receiveShadow = true;
  group.add(arcade);
  shadows.pad(x, STREET, z, w, d, 0, 4);
  shadows.pad(x, 0, z, w, d, 0, 5);
  shadows.pad(x, FLOOR, z, w - 2 * setback, d - 2 * setback, 0, 6.2, 0.72);
  shadows.pad(x1, STREET, z, 0.48, entryWidth, 0, 2.15, 0.52);
  shadows.pad(x1 + 1.18, STREET, z, 2.8, entryWidth - 2.6, 0, 1.94, 0.46);
  // Stepped podium with returns on both ends of the flight. The same
  // treads drive the character's foot placement, including at the corners.
  const treads = [], approach = new Parts();
  for (let i = 0; i < STEPS; i++) {
    const run = (STEPS - i) * TREAD, span = 17 + run;
    shadows.pad(x0 - run, i * RISE, z, 0.04, span * 2, 0, 0.45);
    const top = (i + 1) * RISE;
    const back = i === STEPS - 1 ? 0 : run - TREAD - 0.024;
    approach.add(stairSlab(back, run, top, top, RISE, 2 * span, true), x0, 0, z, -Math.PI / 2);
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
    approach.add(stairSlab(back, run, top, top, RISE, 2 * span, true), x, 0, z1);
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
    const mid = x + side * (w - plinthWidth) / 2;
    trim.box(plinthWidth, 0.17, 0.14, mid, 0, z1);
    panels.box(plinthWidth, FLOOR - 0.29, 0.08, mid, 0.17, z1);
    caps.box(plinthWidth, 0.12, 0.19, mid, FLOOR - 0.12, z1);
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

  const rail = x0 + 1.7;
  const plan = { x, z, w, d, floor: FLOOR, gallery: GALLERY, inset, rail };
  const bearings = colonnade(structure, shadows, plan, facade);
  // The long walls have nine bays. The foyer occupies the five
  // immediately after the west corner. The stage closes the last three.
  const lights = { start: x - 3.5 * pitch, pitch, count: 5 };
  const sideSpan = pitch * lights.count;
  const centre = lights.start + sideSpan / 2, end = lights.start + sideSpan;
  bearings.sideGlass = [centre - x, sideSpan / 2];
  // Travertine at the corners and across the back frames the three glass
  // elevations. The central west bay has a ticket booth under the balcony.
  const west = x0 + setback, height = PIER_H - FLOOR;
  const span = 5 * bearings.plazaPitch;
  // Measure both stone returns from the lower wall line.
  const projection = 0.62, shoulder = setback - projection;
  const endWidth = (d - 2 * shoulder - span) / 2;
  const stageInset = 4.14;
  // Leave daylight between the paired corner columns. The wings
  // tuck under the cornice, with a deeper reveal at the pool glass.
  const poolFace = 4.02, sideFace = 3.58;
  const poolAdvance = shoulder - 0.48 - poolFace;
  const sideAdvance = shoulder - 0.48 - sideFace;
  const poolGlass = setback - 0.26, sideGlass = setback - 0.62;
  eastFront(structure, facade, x1, x1 - stageInset, z, d - 2 * stageInset, entryWidth / 3);
  group.add(structure.concrete.mesh(castStone(), 'Chrysler Hall piers and beams'));
  facade.run(west, FLOOR, z, -Math.PI / 2, span, height, 5, GALLERY - FLOOR, i => i === 2 ? 'counter' : 'entry', setback - poolGlass);
  ticketOffice(structure, facade, west, z, -Math.PI / 2, span / 5);
  const wing = x0 + shoulder;
  // Keep the stone just behind the inside faces of the two pier
  // rows. Each return takes up the projection of its neighbour.
  for (const side of [-1, 1]) {
    // Butt the end screen into the side screen at the outside
    // arris. Extend only the upper storey past the ground wall.
    const wrap = endWidth + 0.48;
    stoneScreen(structure, wing, z + side * (span + wrap) / 2, -Math.PI / 2, wrap, facade,
      poolAdvance, side * sideAdvance);
    panels.box(projection, height, 0.34, (west + wing) / 2, FLOOR, z + side * (span / 2 + 0.17));
    const pz = z + side * (d / 2 - setback);
    const outer = z + side * (d / 2 - shoulder);
    const turn = side < 0 ? Math.PI : 0;
    const corner = wing - 0.48;
    stoneScreen(structure, (corner + lights.start) / 2, outer, turn, lights.start - corner, null,
      sideAdvance, -side * poolAdvance);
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
    stoneScreen(structure, (end + step) / 2, outer, turn, pitch, facade, sideAdvance);
    // The public side lobby ends at this pier. Back the recess
    // with a stone lining on the existing one-metre sill boundary.
    panels.box(pitch, GALLERY - FLOOR, 0.74, (end + step) / 2, FLOOR, pz - side * 0.63);
    stoneScreen(structure, (step + back) / 2, stage, turn, back - step, null,
      stageInset - sideFace - 0.48);
    panels.box(0.32, height, Math.abs(stage - pz), step + 0.14, FLOOR, (stage + pz) / 2);

    // Keep the doors on the stair axis even though the glass shifts west.
    facade.run(centre, FLOOR, pz, turn, sideSpan, height, lights.count, GALLERY - FLOOR, i => {
      const column = side > 0 ? i : lights.count - 1 - i;
      if (side > 0 && column === 3) return 'counter';
      return Math.abs(column - 3) === 1 ? 'entry' : 'window';
    }, setback - sideGlass);
    if (side > 0) ticketOffice(structure, facade, x, pz, turn, pitch);
  }
  cladding(structure);
  // The roof screens supply their own sweep coordinates. Add them
  // after projecting the vertical cuts on the walls below.
  hallRoof(structure, plan, shadows);
  group.add(panels.mesh(travertine(), 'Travertine screens and ticket windows'));
  foyer(group, facade, shade, x, z, w - 2 * setback, d - 2 * setback, bearings.plazaPitch, lights);
  const colliders = [];
  const returnOffset = 21.7, wallOffset = returnOffset - BENCH_DEPTH / 2;
  for (const side of [-1, 1]) {
    const pz = z + side * returnOffset;
    colliders.push({ minX: x0 - 3.8, maxX: x0, minZ: pz - 0.78, maxZ: pz + 0.78, name: 'wall' });
    // Recess a seat into the outside of each return. Keep the face
    // against the steps and the walking limit exactly where they were.
    const wallZ = z + side * wallOffset;
    shadows.pad(x0 - 1.85, 0, wallZ, 3.7, 1.4 - BENCH_DEPTH, 0, 0.56, 0.52);
    shade.box(3.7, RAIL_SILL - 0.12, 1.4 - BENCH_DEPTH, x0 - 1.85, 0, wallZ);
    caps.box(3.9, 0.12, 1.55 - BENCH_DEPTH, x0 - 1.85, RAIL_SILL - 0.12, wallZ);
    benches.push([x0 - 1.9, pz + side * 0.78, side]);
  }

  group.add(hallRailings(facade, shadows, {
    x0, x1, z0, z1, inset, floor: FLOOR, gallery: GALLERY, rail, span, west: wing,
  }, {
    offset: wallOffset, first: treads[0].edge, last: treads.at(-1).edge, slope: RISE / TREAD,
  }));

  const reflect = facade.build(group, true, bearings);
  group.add(stone.mesh(concrete(), 'Fascia and gallery beams'),
    shade.mesh(concreteDeep(), 'Podium and stage house'), trim.mesh(granite(), 'Recessed courses'), caps.mesh(coping(), 'Roof coping'));
  const galleryView = new THREE.Vector3(wing, GALLERY + 2.3, z);
  return { group, galleryView, box: { minX: x0, maxX: x1, minZ: z0, maxZ: z1 }, top: STAGE_TOP, groundAt, reflect, colliders };
}
