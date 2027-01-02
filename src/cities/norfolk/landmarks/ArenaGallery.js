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
// The upper plates follow one circle. Only the lower glazing
// returns to the recessed door jambs at the ends of each bay.
// https://homepages.bluffton.edu/~sullivanm/virginia/norfolk/scope/scope.html
const GLASS = 0.16;
const TOE = 0.145;
const LOWER = [0.64, 0.48, 0.36, 0.36, 0.36, 0.48, 0.64];
const PANES = LOWER.length - 1;
const projection = station => station === 0 ? 0.34 : 0.265;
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

  const head = 3.14, sill = GALLERY - 0.24, lintel = height - 0.4;
  // The cross rail sits just above halfway up the tall lights.
  // The lower plates carry the banners, the upper row reflects the eave.
  const transom = sill + 0.55 * (lintel - sill);

  // The transom sits on one plane of bronze glass. Keep its normal
  // continuous so the reflected forks run unbroken up to the beam.
  function pane(a, left, right, lower) {
    // Sample the edge shadows at the actual aluminium channels.
    // The sky reflection runs across the full plate, with a narrow
    // dark return to either side and a deeper band under the eave.
    const levels = lower ? [TOE, TOE + 0.21, 1.26, head - 0.54, head - 0.16, head]
      : [sill, sill + 0.34, 6.1, transom - 0.25, transom, transom + 0.25,
        lintel - 1.64, lintel - 0.44, lintel];
    const sheet = new THREE.PlaneGeometry(1, 1, 3, levels.length - 1);
    const { position, normal } = sheet.attributes;
    const colors = [];
    const [x, , z] = at(a, left, 0), [u, , v] = at(a + arc, right, 0);
    const width = Math.hypot(u - x, v - z), margin = 0.21 / width;
    // Vary the bronze coating by plate. Keep the reflection normal on
    // the actual chord so the reflected fork stays registered with its foot.
    const station = Math.round(a / arc);
    const coating = 1 + 0.085 * Math.cos(station * 2.37) + 0.055 * Math.sin(station * 0.87);
    const exposure = coating * (1 - Math.abs(right - left) / width);
    let k = 0;
    for (let row = levels.length - 1; row >= 0; row--) {
      const y = levels[row];
      // Keep a cooler reflected sky above the bronze apron reflection.
      // The tall plates take the same tint on both sides of the transom.
      const sky = THREE.MathUtils.smoothstep(y, transom - 0.25, lintel - 0.44);
      const bronze = THREE.MathUtils.smoothstep(y, TOE, sill + 0.34);
      const shade = 1 - 0.75 * THREE.MathUtils.smoothstep(y, lintel - 1.64, lintel);
      const rail = lower ? Math.min(y - TOE, head - y) : Math.min(y - sill, Math.abs(y - transom));
      const light = exposure * shade * (0.52 + 0.48 * THREE.MathUtils.smoothstep(rail, 0, 0.27));
      for (const t of [0, margin, 1 - margin, 1]) {
        const value = light * (t === 0 || t === 1 ? 0.48 : 1) *
          (lower ? 0.69 - 0.46 * THREE.MathUtils.smoothstep(y, head - 0.54, head) : 1);
        colors.push(value * (3.4 + 4.2 * bronze - 4.4 * sky), value * (2.86 + 0.81 * bronze + 0.91 * sky),
          value * (2.48 - 0.62 * bronze + 2.12 * sky));
        normal.setXYZ(k, (v - z) / width, 0, (x - u) / width);
        position.setXYZ(k++, THREE.MathUtils.lerp(u, x, t), y, THREE.MathUtils.lerp(v, z, t));
      }
    }
    sheet.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    panes.add(sheet);
  }

  // The granite toe and the glazing head follow the same chords.
  function lowerBay(start, endsAtDoor) {
    const posts = LOWER.map((inset, j) => ({ angle: start + j * arc, inset }));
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
    strip(reveals, 0.94, [[0, 0.09], [0.04, 0.15], [0.116, 0.15], [TOE, 0.06]]);
    strip(frames, 0.74, [[0.11, 0.16], [0.14, 0.16], [TOE + 0.045, 0.046]]);
    strip(fins, 0.9, [[head - 0.105, 0.06], [head, 0.14]]);
    // The next bay supplies the shared post except at a recessed
    // entrance, where both sides need the full gallery jamb.
    for (let i = 0; i < PANES + Number(endsAtDoor); i++) {
      const { angle, inset } = posts[i], station = i % PANES;
      if (i < PANES) pane(angle, inset, posts[i + 1].inset, true);
      // Keep the bronze face nearly plumb through the floor band.
      // Deepen the web behind it at the splayed returns to the doors.
      const [x, , z] = at(angle, 1.06, 0), yaw = Math.PI / 2 - angle;
      const depth = 1.06 - 0.035;
      const shoulder = 1.06 - GLASS + projection(station);
      const width = station === 0 ? 0.19 : 0.14;
      fins.pier(x, z, yaw, [[0, width, depth, 0, depth / 2],
        [head - 0.15, width, depth, 0, depth / 2], [head, width, shoulder, 0, shoulder / 2]]);
      frames.pier(x, z, yaw, [[0.04, width * 0.8, 0.04, 0, depth],
        [head - 0.15, width * 0.8, 0.04, 0, depth], [head, width, 0.058, 0, shoulder]]);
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
  // Start every folded metal section on the jamb ray. Positive
  // distances project from the upper glass towards the plaza.
  const profile = (parts, section) => {
    const outline = section.map(([out, y]) => new THREE.Vector2(radius - GLASS + out, y));
    parts.add(new THREE.LatheGeometry(outline, bays * PANES, Math.PI / 2 + step / 2), cx, 0, cz);
  };
  // Seat the upper lights directly under the exposed concrete beam.
  // A narrow recessed shoe replaces the projecting metal box at the head.
  profile(fins, [[-1.86, lintel], [0.16, lintel], [0.23, lintel + 0.056],
    [0.23, height - 0.19], [-1.86, height - 0.19]]);
  profile(frames, [[0.11, lintel - 0.041], [0.19, lintel - 0.041],
    [0.19, lintel + 0.022], [0.11, lintel + 0.022]]);
  profile(fins, [[-0.12, transom - 0.068], [0.156, transom - 0.068],
    [0.156, transom + 0.052], [-0.12, transom + 0.085]]);
  profile(frames, [[0.156, transom - 0.052], [0.195, transom - 0.036],
    [0.195, transom + 0.044], [0.156, transom + 0.05]]);

  // The slab edge sits in shadow behind a folded band. Its lower
  // edge clears the timber trays at all five banks of doors.
  profile(fins, [[-1.52, head + 0.04], [0.05, head + 0.04],
    [0.05, sill - 0.11], [-0.04, sill + 0.03], [-0.04, GALLERY], [-1.52, GALLERY]]);
  const underside = [[-0.82, head - 0.015], [0.17, head - 0.015],
    [0.17, head + 0.049], [0.04, head + 0.066]]
    .map(([out, y]) => new THREE.Vector2(radius - GLASS + out, y));
  profile(fins, [[0.04, sill - 0.11], [0.24, sill - 0.09],
    [0.24, sill - 0.04], [-0.02, sill + 0.045]]);
  profile(metal, [[0.24, sill - 0.075], [0.255, sill - 0.072],
    [0.255, sill - 0.047], [0.24, sill - 0.04]]);
  // Handrail, floor trim and indirect lighting behind the glazing.
  course(metal, 1.18, GALLERY + 1.07, 0.08, true);
  course(frames, 1.18, GALLERY + 0.18, 0.08, true);
  course(light, 1.63, GALLERY - 0.54, 0.075, true);
  course(light, 9.14, spring - 0.1, 0.09, true);

  // One folded spandrel spans each pair of mullions. Run its edges
  // along the glazing chord. At the doors the canopy takes its place.
  function spandrel(angle) {
    const foot = head + 0.015;
    const half = arc / 2, r = radius - GLASS;
    const width = 2 * r * Math.sin(half) - 0.094;
    const [x, , z] = at(angle, radius - r * Math.cos(half), 0);
    const yaw = Math.PI / 2 - angle;
    const lip = sill - 0.06;
    const fold = (y, front) => [y, width, front - 0.036, 0, (front + 0.036) / 2];
    // The folded bronze face sits forward of the recessed strip of
    // dark metal below the sill, with the drip tucked under its nose.
    frames.pier(x, z, yaw, [fold(foot, 0.169), fold(foot + 0.057, 0.235),
      fold(lip - 0.062, 0.235), fold(lip, 0.189)]);
  }

  // The dark spandrel sits between the two storeys. Carry each web
  // across it, with the outside cap held just proud of the bronze plate.
  function galleryFin(angle, station) {
    const [x, , z] = at(angle, GLASS, 0), yaw = Math.PI / 2 - angle;
    const jamb = station === 0;
    const width = jamb ? 0.196 : 0.145;
    const front = projection(station);
    const section = (y, w, out) => [y, w, out + 0.18, 0, (out - 0.18) / 2];
    fins.pier(x, z, yaw, [
      section(head, width, front), section(sill, width, front),
      section(lintel - 0.48, width, front), section(lintel - 0.12, width + 0.024, front + 0.024),
      section(lintel, width, 0.177),
    ]);
    const cap = (y, w, out) => [y, w, 0.058, 0, out];
    // The bright cap runs up the blade, then folds back under the
    // concrete ring. Leave the deep side faces in dark metal.
    metal.pier(x, z, yaw, [
      cap(head, width, front), cap(sill, width * 0.6, front),
      cap(lintel - 0.48, width * 0.6, front),
      cap(lintel - 0.12, width * 0.69, front + 0.024),
      cap(lintel, width * 0.69, 0.177),
    ]);
    // Satin sleeves mark the floor line between the broad bronze panels.
    box(metal, angle, GLASS - front - 0.049, head + 0.067, width + 0.021, sill - head - 0.19, 0.068);
  }

  // Two low horizontal rails return into the posts behind the lower
  // lights. Break them across the full width of each vestibule.
  const rail = new THREE.CylinderGeometry(radius - 0.89, radius - 0.89,
    0.058, PANES, 1, true, -step / 2, step);
  const floor = [[4.61, -0.52], [1.66, -0.52], [1.66, 0], [4.61, 0]]
    .map(([depth, dy]) => new THREE.Vector2(radius - depth, GALLERY + dy));
  // Keep the five playable portals and eight stairwells aligned with
  // arenaConcoursePlan. The pool entrance shares the east stair.
  const isEntrance = i => i === poolBay || i % 6 === 4;
  for (let i = 0; i < bays; i++) {
    const axis = i * step, turn = Math.PI / 2 - axis;
    const entry = isEntrance(i);
    const start = axis - step / 2;
    // A flush stone sill follows the glazing all the way between entry
    // fans. Align the radial joints with the actual mullion positions.
    if (!entry) {
      const posts = lowerBay(start, isEntrance((i + 1) % bays));
      frames.add(new THREE.LatheGeometry(underside, PANES, turn - step / 2, step), cx, 0, cz);
      for (const y of [0.86, 1.32]) metal.add(rail.clone(), cx, y, cz, turn);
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
      pane(angle, GLASS, GLASS, false);
      galleryFin(angle, j);
      if (!entry) spandrel(angle + arc / 2);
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
    addEntrance({ group, facade, fins, decks, metal, canopy, doors, apron, joints, streetWalk },
      cx, cz, radius, turn, step, height, i === poolBay);
  }

  arenaBanners(group, { fins, metal }, cx, cz, radius, poolBay * step, step, PANES, GALLERY, transom);
  const glass = doors.mesh(entranceGlass(), 'Arena vestibule glass');
  glass.castShadow = false;
  group.add(glass, decks.mesh(concreteDeep(), 'Concourse frames and stairs'), lining.mesh(bowlLining(), 'Bowl lining'),
    fins.mesh(galleryMetal(), 'Gallery fins and spandrels'),
    canopy.mesh(entryTimber(), 'Canopy soffits'),
    metal.mesh(satinMetal(), 'Gallery rails and door fittings'));
  // The gallery sets out the apron before the planting beds are built.
  // Wait for the rim and lantern to complete the shared granite draw.
  function finish(trim) {
    reveals.list.push(...trim.list);
    return galleryReflection(facade.build(group, false, { ...bearing, cx, cz }), glass);
  }
  return { finish, apron, joints };
}

// Keep the street's reflection callback independent of the temporary parts.
function galleryReflection(gallery, glass) {
  return envMap => {
    gallery(envMap);
    glass.material = entranceGlass(envMap);
  };
}
