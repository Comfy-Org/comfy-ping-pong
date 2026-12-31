import * as THREE from 'three';
import { concreteDeep, galleryMetal, satinMetal, bowlLining, entryTimber, entranceGlass } from '../materials.js';
import { Flat } from '../geometry.js';
import { arenaBanners } from './ArenaBanners.js';
import { addEntrance } from './ArenaEntrance.js';
import { Facade } from './Facade.js';
import { Parts } from './parts.js';

// The entrance level stays within the mapped drum. Only the
// canopy lips and the upper frames project above the public walk.
const GALLERY = 3.96;
// Six vertical plates per bay, on the same rays as the paired doors.
// Return toward the fork on both sides of the two centre lights.
// The inner floor, rails and stair openings keep their own subdivision.
const INSETS = [0.64, 0.29, 0.16, 0.12, 0.16, 0.29, 0.64];
const PANES = INSETS.length - 1;
const DIVISIONS = 8;

export function buildGallery(group, cx, cz, radius, height, bays, bearing, poolBay, walkRadius) {
  const facade = new Facade();
  const { frames, bands: reveals, light, glass: panes } = facade;
  const decks = new Parts(), lining = new Parts(), metal = new Parts(), canopy = new Parts();
  const fins = new Parts(), doors = new Parts(), apron = new Flat(), joints = new Flat();
  const step = Math.PI * 2 / bays;
  const arc = step / PANES;
  const at = (angle, depth, y) => [cx + Math.cos(angle) * (radius - depth), y, cz + Math.sin(angle) * (radius - depth)];
  const box = (parts, angle, depth, y, w, h, d) =>
    parts.box(w, h, d, ...at(angle, depth, y), Math.PI / 2 - angle);
  const course = (parts, depth, y, h, open = false) => {
    const r = radius - depth;
    const geo = new THREE.CylinderGeometry(r, r, h, bays * DIVISIONS, 1, open);
    parts.add(geo, cx, y + h / 2, cz);
  };

  const head = 3.14, sill = GALLERY - 0.29, lintel = height - 0.4;
  const transom = sill + 0.55 * (lintel - sill);

  // The transom sits on one plane of bronze glass. Keep its normal
  // continuous so the reflected forks run unbroken up to the beam.
  function pane(a, left, right, lower) {
    const rows = lower ? 3 : 8;
    const sheet = new THREE.PlaneGeometry(1, 1, 1, rows);
    const p = sheet.attributes.position;
    const colors = [];
    // The folded bronze plates alternate between the bright open
    // plaza and the shaded back of the nearest concrete web.
    const rake = (right - left) / (radius * arc);
    const exposure = 1 - 0.21 * Math.abs(rake) / 0.16;
    for (let row = 0; row <= rows; row++) {
      const h = 1 - row / rows;
      const y = lower ? THREE.MathUtils.lerp(0.32, head, h) : THREE.MathUtils.lerp(sill, lintel, h);
      // The bronze reads warm at pavement level. Above the dark
      // apron it catches sky, then falls into the collector shadow.
      const sky = lower ? 0 : THREE.MathUtils.smoothstep(h, 0.08, 0.63);
      const rim = lower ? 1 : 1 - 0.59 * THREE.MathUtils.smoothstep(h, 0.76, 1);
      const rail = lower ? 1 : 0.74 + 0.26 * Math.min(1, Math.abs(y - transom));
      const light = rim * rail * (lower ? 0.62 : 1.16) * (0.65 + 0.48 * Math.sin(Math.PI * h));
      for (const depth of [right, left]) {
        const value = light * exposure * (1.25 - 0.72 * depth);
        colors.push(value * (3.55 - 1.16 * sky), value * (2.24 + 0.87 * sky), value * (1.39 + 1.86 * sky));
      }
      p.setXYZ(row * 2, ...at(a + arc, right, y));
      p.setXYZ(row * 2 + 1, ...at(a, left, y));
    }
    sheet.computeVertexNormals();
    sheet.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    panes.add(sheet);
  }

  // The granite toe and the display head follow the same chords.
  function lowerBay(start) {
    const posts = INSETS.map((inset, j) => ({ angle: start + j * arc, inset: Math.max(0.34, inset) }));
    const strip = (batch, rear, section) => {
      const cols = posts.length - 1, rows = section.length - 1;
      const g = new THREE.BoxGeometry(1, 1, 1, cols, rows, 1);
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const post = posts[Math.round((0.5 - p.getX(k)) * cols)];
        const [y, out] = section[Math.round((p.getY(k) + 0.5) * rows)];
        const depth = p.getZ(k) > 0 ? post.inset - out : rear;
        p.setXYZ(k, ...at(post.angle, depth, y));
      }
      g.computeVertexNormals();
      batch.add(g);
    };
    strip(reveals, 0.94, [[0, 0.12], [0.08, 0.12], [0.11, 0.23], [0.27, 0.23], [0.33, 0.06]]);
    strip(frames, 0.9, [[head - 0.18, 0.04], [head - 0.1, 0.16], [head, 0.16]]);
    for (let i = 0; i < posts.length - 1; i++) {
      const { angle, inset } = posts[i], next = posts[i + 1];
      pane(angle, inset, next.inset, true);
      // Carry the backs of the uprights to the two existing rails.
      const depth = 1.06 - inset + 0.25;
      box(fins, angle, 1.06 - depth / 2, 0, 0.15, head, depth);
      box(frames, angle, inset - 0.25, 0.08, 0.078, head - 0.08, 0.04);
    }
    return posts;
  }

  // The seating bowl flares out over the upper concourse. Keep the
  // grain vertical and one repeat of the walnut lining per fork.
  const spring = GALLERY + 3.42;
  course(lining, 9.5, 0, spring, true);
  // The sloping wall rolls out over the concourse. Carry its vertical
  // boards through the curve without restarting the grain at each bend.
  const bowl = [[9.5, spring], [9.34, spring + 0.55], [8.8, spring + 1.1],
    [4.16, height - 1.13], [3.48, height - 0.54], [3.2, height]];
  const rake = new THREE.LatheGeometry(bowl.map(([d, y]) => new THREE.Vector2(radius - d, y)), bays * DIVISIONS);
  const { uv, position } = rake.attributes;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (position.getY(i) - spring) / (height - spring));
  lining.add(rake, cx, 0, cz);
  // An annular edge beam spans the stairwells. The concrete floor
  // returns to the glazing only between the stair flights.
  course(decks, 4.58, GALLERY - 0.52, 0.52);
  // Follow the six plate chords around each bay, returning to
  // circular edges against the floor and the concrete ring beam.
  const profile = (parts, section) => {
    const count = bays * PANES;
    const outline = section.map(([depth, y]) => new THREE.Vector2(radius - depth, y));
    const g = new THREE.LatheGeometry(outline, count);
    const p = g.attributes.position;
    for (let j = 0; j <= count; j++) {
      const post = count - j;
      const angle = post * arc - step / 2;
      for (let k = 0; k < section.length; k++) {
        const [inset, y, follow = 1] = section[k];
        p.setXYZ(j * section.length + k, ...at(angle, inset + INSETS[post % PANES] * follow, y));
      }
    }
    g.computeVertexNormals();
    parts.add(g);
  };
  // A dark recessed head under the concrete ring and a single
  // narrow horizontal glazing bar between the upright frames.
  profile(fins, [[2.02, height - 0.28, 0], [-0.23, height - 0.28],
    [-0.35, height - 0.23], [-0.48, height - 0.15, 0],
    [-0.48, height, 0], [2.02, height, 0]]);
  profile(reveals, [[0.19, height - 0.43], [-0.12, height - 0.43],
    [-0.22, height - 0.28], [0.19, height - 0.28]]);
  profile(fins, [[0.12, transom - 0.059], [-0.12, transom - 0.059],
    [-0.12, transom + 0.047], [0.12, transom + 0.078]]);
  profile(frames, [[-0.12, transom - 0.033], [-0.148, transom - 0.022],
    [-0.148, transom + 0.022], [-0.12, transom + 0.036]]);

  // Return the deep fascia to the slab behind the glass, with a thin
  // top flashing and a shadow break along the lower edge.
  profile(fins, [[1.68, head - 0.09, 0], [-0.12, head - 0.09],
    [-0.18, head], [-0.18, sill], [0.04, sill + 0.03], [0.04, GALLERY], [1.68, GALLERY, 0]]);
  profile(fins, [[-0.17, head + 0.018], [-0.22, head + 0.054],
    [-0.22, sill - 0.053], [-0.17, sill - 0.032]]);
  profile(frames, [[-0.18, head], [-0.235, head + 0.014],
    [-0.235, head + 0.056], [-0.21, head + 0.072]]);
  profile(metal, [[-0.18, sill - 0.05], [-0.234, sill - 0.046],
    [-0.234, sill - 0.018], [0.04, sill + 0.038]]);
  // Handrail, floor trim and indirect lighting behind the glazing.
  course(metal, 1.18, GALLERY + 1.07, 0.08, true);
  course(frames, 1.18, GALLERY + 0.18, 0.08, true);
  course(light, 1.63, GALLERY - 0.54, 0.075, true);
  course(light, 9.14, spring - 0.1, 0.09, true);

  // The dark spandrel sits between the two storeys. Carry each web
  // across it, with the outside cap held just proud of the folded plate.
  function galleryFin(angle, depth, station) {
    const [x, , z] = at(angle, depth, 0), yaw = Math.PI / 2 - angle;
    const jamb = station === 0;
    const width = jamb ? 0.18 : 0.124;
    const front = jamb ? 0.41 : 0.26;
    const section = (y, w, out) => [y, w, out + 0.18, 0, (out - 0.18) / 2];
    fins.pier(x, z, yaw, [
      section(head, width, front),
      section(lintel - 0.94, width, front), section(lintel, width + 0.086, front + 0.17),
    ]);
    const cap = (y, w, out) => [y, w, 0.058, 0, out];
    frames.pier(x, z, yaw, [
      cap(head, width * 0.63, front), cap(lintel - 0.94, width * 0.63, front),
      cap(lintel, width * 0.63 + 0.05, front + 0.17),
    ]);
  }

  // Two low horizontal rails return into the posts behind the lower
  // lights. Break them across the full width of each vestibule.
  const rail = new THREE.CylinderGeometry(radius - 0.89, radius - 0.89,
    0.073, DIVISIONS, 1, true, -step / 2, step);
  const floor = [[4.61, -0.52], [1.66, -0.52], [1.66, 0], [4.61, 0]]
    .map(([depth, dy]) => new THREE.Vector2(radius - depth, GALLERY + dy));
  // Keep the five playable portals and eight stairwells aligned with
  // arenaConcoursePlan. The pool entrance shares the east stair.
  for (let i = 0; i < bays; i++) {
    const axis = i * step, turn = Math.PI / 2 - axis;
    const entry = i === poolBay || i % 6 === 4;
    const start = axis - step / 2;
    // A flush stone sill follows the glazing all the way between entry
    // fans. Align the radial joints with the actual mullion positions.
    if (!entry) {
      const posts = lowerBay(start);
      for (const y of [0.86, 1.32]) frames.add(rail.clone(), cx, y, cz, turn);
      const edge = (angle, depth) => {
        const [x, , z] = at(angle, depth, 0);
        return [x, z];
      };
      const run = d => Array.from({ length: PANES + 1 }, (_, j) => edge(start + j * arc, -d));
      const back = posts.map(({ angle, inset }) => edge(angle, inset));
      apron.shape([...back, ...run(0.63).reverse()]);
      joints.ribbon(run(0.57), 0.04, false);
      for (let j = 0; j < posts.length - 1; j++) {
        joints.ribbon([back[j], edge(posts[j].angle, -0.63)], 0.022, false);
      }
    }
    for (let j = 0; j < PANES; j++) {
      const angle = start + j * arc;
      pane(angle, INSETS[j], INSETS[j + 1], false);
      galleryFin(angle, INSETS[j], j);
    }
    for (let j = 0; j < DIVISIONS; j++) {
      box(frames, start + j * step / DIVISIONS, 1.18, GALLERY, 0.075, 1.07, 0.075);
    }

    // Deep concrete frames, the wood-lined bowl and ceiling coffers are
    // seen in parallax behind the thinner metalwork of the curtain wall.
    const [px, , pz] = at(start, 4.65, 0);
    decks.pier(px, pz, Math.PI / 2 - start, [
      [0, 0.76, 1], [GALLERY, 0.76, 1], [height - 2.4, 0.87, 1.4, 0, 1.2],
      [height, 1.48, 2.93, 0, 1.52],
    ]);
    for (const side of [-1, 1]) {
      const a = axis + side * step / 4;
      // Keep the bowl end fixed and stop the wider rib heads 1.27 m
      // inside the drum, clear of the return glass beside each fin.
      const [x, , z] = at(a, 5.06, 0);
      decks.pier(x, z, Math.PI / 2 - a, [
        [height - 1.42, 0.43, 3.21, 0, -0.85],
        [height - 0.82, 0.43, 5.98, 0, 0.8],
        [height, 0.74, 5.98, 0, 0.8],
      ]);
      box(light, a, 3.27, height - 1.17, 0.12, 0.065, 3.3);
      box(reveals, a, 9.18, GALLERY, 3.16, 3.14, 0.45);
      box(metal, a, 8.9, GALLERY + 3.14, 3.3, 0.14, 0.6);
      // The inner vestibule sits behind the doors. Dark bronze portals
      // break up the lining and a continuous light washes the lintels.
      box(reveals, a, 9.12, 0.12, 3.52, 2.94, 0.52);
      box(frames, a, 8.81, 0.12, 0.14, 2.94, 0.16);
      box(light, a, 8.84, 3.06, 3.57, 0.085, 0.21);
      if (entry) {
        box(light, a, 4.2, GALLERY - 0.61, 3.6, 0.1, 0.44);
        box(light, a, 8.8, GALLERY + 3.07, 3.07, 0.069, 0.18);
      }
    }

    // Flights up to the gallery on both sides of each bank of doors.
    if (i % 6 === 3 || i % 6 === 5) {
      const dir = i % 6 === 3 ? -1 : 1;
      const count = 23, riser = GALLERY / count, run = 0.35;
      const [x, , z] = at(axis, 3.2, 0);
      for (let t = 0; t < count; t++) {
        const u = dir * (t - (count - 1) / 2) * run;
        const y = (t + 1) * riser;
        const sx = x + u * Math.cos(turn), sz = z - u * Math.sin(turn);
        decks.box(run, 0.32, 2.45, sx, y - 0.32, sz, turn);
        if (t % 2 === 0) frames.box(0.07, 1.05, 0.07, sx + 1.2 * Math.sin(turn), y, sz + 1.2 * Math.cos(turn), turn);
      }
      const slope = Math.atan2(dir * riser, run);
      const rail = new THREE.BoxGeometry(count * Math.hypot(run, riser), 0.105, 0.1).rotateZ(slope);
      metal.add(rail, ...at(axis, 2, GALLERY / 2 + 1.12), turn);
      const gap = Math.atan((count * run / 2) / (radius - 4.58));
      for (const from of [turn - step / 2, turn + gap]) {
        decks.add(new THREE.LatheGeometry(floor, 3, from, step / 2 - gap), cx, 0, cz);
      }
    } else {
      decks.add(new THREE.LatheGeometry(floor, DIVISIONS, turn - step / 2, step), cx, 0, cz);
    }

    if (!entry) continue;
    // The two street portals face Monticello and Brambleton respectively.
    const streetWalk = i === 10 || i === 16 ? walkRadius : null;
    addEntrance({ facade, fins, decks, metal, canopy, doors, apron, joints, streetWalk },
      cx, cz, radius, turn, step, height, i === poolBay);
  }

  arenaBanners(group, { fins, metal }, cx, cz, radius, poolBay * step, step, PANES, GALLERY, transom);
  const glass = doors.mesh(entranceGlass(), 'Arena vestibule glass');
  glass.castShadow = false;
  group.add(glass, decks.mesh(concreteDeep(), 'Concourse frames and stairs'), lining.mesh(bowlLining(), 'Bowl lining'),
    fins.mesh(galleryMetal(), 'Gallery fins and spandrels'),
    canopy.mesh(entryTimber(), 'Canopy soffits'),
    metal.mesh(satinMetal(), 'Gallery rails and door fittings'));
  const gallery = facade.build(group, false, { ...bearing, cx, cz });
  const reflect = (envMap) => {
    gallery(envMap);
    glass.material = entranceGlass(envMap);
  };
  return { reflect, apron, joints };
}
