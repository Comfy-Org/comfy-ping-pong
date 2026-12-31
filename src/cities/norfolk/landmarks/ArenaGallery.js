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
// Set out each bay in eighths. Four tall lights face the plaza
// between the fork heads. A single double-width cheek on each side
// folds back to a shared jamb beneath the concrete fan.
const DIVISIONS = 8;
const UPPER_POSTS = [[0, 0.89], [2, 0.14], [3, 0.16], [4, 0.12], [5, 0.16], [6, 0.14], [8, 0.89]];
// The two broad centre lights below the deck span a pair of upper
// panes apiece. Narrower sidelights fold back to the foot of each fork.
const LOWER_POSTS = [[0, 0.78], [1, 0.71], [2, 0.49], [4, 0.42], [6, 0.49], [7, 0.71], [8, 0.78]];

export function buildGallery(group, cx, cz, radius, height, bays, bearing, poolBay, walkRadius) {
  const facade = new Facade();
  const { frames, bands: reveals, light, glass: panes } = facade;
  const decks = new Parts(), lining = new Parts(), metal = new Parts(), canopy = new Parts();
  const fins = new Parts(), doors = new Parts(), apron = new Flat(), joints = new Flat();
  const step = Math.PI * 2 / bays;
  const arc = step / DIVISIONS;
  const at = (angle, depth, y) => [cx + Math.cos(angle) * (radius - depth), y, cz + Math.sin(angle) * (radius - depth)];
  const box = (parts, angle, depth, y, w, h, d) =>
    parts.box(w, h, d, ...at(angle, depth, y), Math.PI / 2 - angle);
  const course = (parts, depth, y, h, open = false) => {
    const r = radius - depth;
    const geo = new THREE.CylinderGeometry(r, r, h, bays * DIVISIONS, 1, open);
    parts.add(geo, cx, y + h / 2, cz);
  };

  const head = 3.14, sill = GALLERY - 0.29, lintel = height - 0.4;
  const transom = sill + 0.61 * (lintel - sill);
  const stepBack = .21, rakeDepth = .62;
  // Both sheets terminate inside the same bronze rail. Rake the
  // clerestory back under the collector, keeping the mitres closed
  // at the changes of direction on either side of each bearing.
  function pane(a, span, left, right, bottom, top, tint) {
    const lower = top === head;
    const clerestory = bottom === transom;
    const cheek = !lower && span > arc * 1.5;
    const rows = lower ? 3 : 5;
    const sheet = new THREE.PlaneGeometry(1, 1, 1, rows);
    const p = sheet.attributes.position;
    const colors = [];
    for (let row = 0; row <= rows; row++) {
      const t = 1 - row / rows;
      const y = bottom + t * (top - bottom);
      const h = lower ? t : (y - sill) / (lintel - sill);
      // Bronze at the paving line, cooler at the head. Carry the
      // shading across the rail and darken both sides of its rebate.
      const rail = lower ? 1 : 0.68 + 0.32 * Math.min(1, Math.abs(y - transom));
      const value = tint * rail * (0.56 + 0.62 * Math.sin(Math.PI * h));
      // Match the warm lower lights at the sill. The outward-facing
      // glass picks up a broad band of sky below the shaded clerestory.
      const sky = THREE.MathUtils.smoothstep(h, 0.12, 0.58) * (lower ? 0.28 : 1);
      // The broad returns see more of the neighbouring fork. Grade
      // that shade towards the jamb, leaving the centre plates clear.
      for (const depth of [right, left]) {
        const shade = cheek ? 1 - 0.68 * depth : 1;
        // The projecting ring shades the high glass. Retain the
        // bronze reflection at grade and cool the open upper bays.
        const light = value * shade * (1 - .32 * THREE.MathUtils.smoothstep(h, .76, 1));
        colors.push(light * (3.9 - 1.46 * h - sky * 1.04),
          light * (1.74 + 1.13 * sky), light * (.88 + .32 * h + 1.96 * sky));
      }
      // The rake moves the glass without changing the fork shade at the rail.
      const inset = clerestory ? THREE.MathUtils.lerp(stepBack, rakeDepth, t) : 0;
      p.setXYZ(row * 2, ...at(a + span, right + inset, y));
      p.setXYZ(row * 2 + 1, ...at(a, left + inset, y));
    }
    sheet.computeVertexNormals();
    sheet.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    panes.add(sheet);
  }

  // Fold the stone plinth and head beam on the same rays as the
  // lower glass. The inner edges still meet the circular floor and deck.
  function lowerBay(start, afterDoor, beforeDoor) {
    const posts = LOWER_POSTS.map(([j, depth]) => {
      const jamb = (j === 0 && afterDoor) || (j === DIVISIONS && beforeDoor);
      return { angle: start + j * arc, inset: jamb ? 0.64 : depth };
    });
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
      const across = next.angle - angle;
      const exposure = 1.54 - 0.48 * (inset + next.inset);
      pane(angle, across, inset, next.inset, 0.32, head, exposure);
      // Carry the backs of the uprights to the two existing rails.
      const depth = 1.06 - inset + 0.25;
      box(fins, angle, 1.06 - depth / 2, 0, 0.15, head, depth);
      box(metal, angle, inset - 0.25, 0.08, 0.078, head - 0.08, 0.04);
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
  // Share the actual panel chords with the projecting sill, transom
  // and head. An evenly divided ring would cut through the wide returns.
  const profile = (parts, section, folded = false) => {
    const outline = section.map(([depth, y]) => new THREE.Vector2(radius - depth, y));
    const spans = UPPER_POSTS.length - 1;
    const count = bays * (folded ? spans : DIVISIONS);
    const g = new THREE.LatheGeometry(outline, count);
    if (folded) {
      const p = g.attributes.position;
      // The lathe winds in the opposite direction to the panes.
      for (let j = 0; j <= count; j++) {
        const post = count - j;
        const [station, depth] = UPPER_POSTS[post % spans];
        const angle = (Math.floor(post / spans) - 0.5) * step + station * arc;
        for (let k = 0; k < section.length; k++) {
          // Leave the inside edge on the circular floor.
          const [inset, y, follow = 1] = section[k];
          p.setXYZ(j * section.length + k, ...at(angle, inset + depth * follow, y));
        }
      }
      g.computeVertexNormals();
      parts.add(g);
    } else {
      parts.add(g, cx, 0, cz);
    }
  };
  // A deep soffit meets the circular concrete collector. The recessed
  // shadow line below it follows the folds of the glass instead.
  // Turn the head back along the folded glass before splaying it out
  // to the circular bearing. The inner return follows each deep jamb.
  profile(fins, [[2.02, height - .28, 0], [rakeDepth - .18, height - .28],
    [rakeDepth - .3, height - .23], [-.48, height - .15, 0],
    [-.48, height, 0], [2.02, height, 0]], true);
  profile(reveals, [[rakeDepth + 0.19, height - 0.43], [rakeDepth - 0.12, height - 0.43],
    [rakeDepth - 0.22, height - 0.28], [rakeDepth + 0.19, height - 0.28]], true);
  // The high ribbon sits behind the lower plate. Close the setback
  // with a sloping bronze pan and a dark downstand beneath its nose.
  profile(fins, [[stepBack + 0.12, transom - 0.11], [-0.14, transom - 0.11],
    [-0.14, transom + 0.035], [stepBack + 0.12, transom + 0.14]], true);
  profile(metal, [[-0.13, transom - 0.034], [-0.165, transom - 0.028],
    [-0.165, transom + 0.046], [stepBack, transom + 0.155]], true);

  // The bronze apron kicks out below the glass, then folds back to
  // the lower head. Keep the back of the beam circular at the slab.
  profile(fins, [[1.68, head, 0], [-0.08, head, 0.54], [-0.08, head + 0.09, 0.54],
    [0.04, head + 0.13], [0.04, GALLERY], [1.68, GALLERY, 0]], true);
  profile(frames, [[0.06, head + 0.1], [-0.37, head + 0.19],
    [-0.37, sill - 0.03], [0.08, sill - 0.03]], true);
  profile(metal, [[-0.36, head + 0.225], [-0.4, head + 0.245],
    [-0.4, sill - 0.06], [0.04, sill + 0.025]], true);
  // Handrail, floor trim and indirect lighting behind the glazing.
  course(metal, 1.18, GALLERY + 1.07, 0.08, true);
  course(frames, 1.18, GALLERY + 0.18, 0.08, true);
  course(light, 1.63, GALLERY - 0.54, 0.075, true);
  course(light, 9.14, spring - 0.1, 0.09, true);

  // The deep fins spread into the soffit at the fork heads. The narrow
  // glazing bars between them follow the rake of the clerestory glass.
  // Define the front and back together so the metal cap stays seated.
  function galleryFin(angle, depth, j) {
    const primary = j === 2 || j === 6;
    const [x, , z] = at(angle, depth, 0), yaw = Math.PI / 2 - angle;
    // Keep a full-depth dark web under the collector. The outside
    // arris stays upright at the transom as the glazing steps in.
    const web = primary ? 0.22 : j === 0 ? 0.25 : 0.105;
    const sections = [
      [sill, web, primary ? 0.4 : 0.18, 0.16],
      [transom - 0.11, web, primary ? 0.51 : 0.18, 0.16],
      [transom + 0.16, web, primary ? 0.51 : 0.18, stepBack + 0.16],
      [lintel, primary ? 0.34 : web, primary ? 0.32 : -rakeDepth + 0.18, rakeDepth + 0.16],
    ];
    const stem = [], cap = [];
    for (const [y, w, front, back] of sections) {
      stem.push([y, w, front + back, 0, (front - back) / 2]);
      const wrap = primary ? 0.13 : 0.045;
      cap.push([y, primary ? w * 0.64 : 0.062, wrap, 0, front + 0.018 - wrap / 2]);
    }
    fins.pier(x, z, yaw, stem);
    metal.pier(x, z, yaw, cap);
  }

  // Two low horizontal rails return into the posts behind the lower
  // lights. Break them across the full width of each vestibule.
  const rail = new THREE.CylinderGeometry(radius - 0.89, radius - 0.89,
    0.073, DIVISIONS, 1, true, -step / 2, step);
  const floor = [[4.61, -0.52], [1.66, -0.52], [1.66, 0], [4.61, 0]]
    .map(([depth, dy]) => new THREE.Vector2(radius - depth, GALLERY + dy));
  // Keep the five playable portals and eight stairwells aligned with
  // arenaConcoursePlan. The pool entrance shares the east stair.
  const hasDoors = i => i === poolBay || i % 6 === 4;
  for (let i = 0; i < bays; i++) {
    const axis = i * step, turn = Math.PI / 2 - axis;
    const entry = hasDoors(i);
    const start = axis - step / 2;
    // A flush stone sill follows the glazing all the way between entry
    // fans. Align the radial joints with the actual mullion positions.
    if (!entry) {
      const posts = lowerBay(start, hasDoors(i - 1), hasDoors(i + 1));
      for (const y of [0.86, 1.32]) frames.add(rail.clone(), cx, y, cz, turn);
      const edge = (angle, depth) => {
        const [x, , z] = at(angle, depth, 0);
        return [x, z];
      };
      const run = d => Array.from({ length: DIVISIONS + 1 }, (_, j) => edge(start + j * arc, -d));
      const back = posts.map(({ angle, inset }) => edge(angle, inset));
      apron.shape([...back, ...run(0.63).reverse()]);
      joints.ribbon(run(0.57), 0.04, false);
      for (let j = 0; j < posts.length - 1; j++) {
        joints.ribbon([back[j], edge(posts[j].angle, -0.63)], 0.022, false);
      }
    }
    for (let j = 0; j < UPPER_POSTS.length - 1; j++) {
      const [station, left] = UPPER_POSTS[j], [next, right] = UPPER_POSTS[j + 1];
      const angle = start + station * arc, span = (next - station) * arc;
      const exposure = 1.54 - 0.38 * (left + right);
      pane(angle, span, left, right, sill, transom, exposure);
      pane(angle, span, left, right, transom, lintel, exposure);
      galleryFin(angle, left, station);
    }
    for (let j = 0; j < DIVISIONS; j++) {
      box(frames, start + j * arc, 1.18, GALLERY, 0.075, 1.07, 0.075);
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
      // inside the drum, clear of the raked glass beside each fin.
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

  arenaBanners(group, { fins, metal }, cx, cz, radius, poolBay * step, step, DIVISIONS, GALLERY, transom);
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
