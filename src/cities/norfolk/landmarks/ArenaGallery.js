import * as THREE from 'three';
import { concreteDeep, galleryMetal, aluminium, satinMetal, bowlLining, entryTimber, entranceGlass } from '../materials.js';
import { Flat } from '../geometry.js';
import { addEntrance } from './ArenaEntrance.js';
import { Facade } from './Facade.js';
import { Parts } from './parts.js';

// The entrance level stays within the mapped drum. The high
// spandrel and door hoods project above the public walk.
const GALLERY = 3.96;
const PANES = 8; // panes between successive forks

export function buildGallery(group, cx, cz, radius, height, bays, bearing) {
  const facade = new Facade(), covers = new Parts();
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
    const geo = new THREE.CylinderGeometry(r, r, h, bays * PANES, 1, open);
    parts.add(geo, cx, y + h / 2, cz);
  };

  // Each light spans two real jamb positions. This also closes the
  // oblique returns where the recessed lower ring meets a door bank.
  function pane(a, left, right, bottom, top, tint, sill = false) {
    const [x, , z] = at(a, left, 0);
    const [u, , v] = at(a + arc, right, 0);
    const w = Math.hypot(x - u, z - v);
    const yaw = Math.atan2(v - z, x - u);
    const sheet = new THREE.PlaneGeometry(w, top - bottom, 1, 4);
    const colors = [];
    for (const level of [0.76, 0.94, 1, 0.95, 0.84]) {
      const value = tint * level;
      colors.push(value, value, value, value, value, value);
    }
    sheet.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const mx = (x + u) / 2, mz = (z + v) / 2;
    panes.add(sheet, mx, (top + bottom) / 2, mz, yaw);
    if (sill) reveals.box(w + 0.02, bottom, 0.31, mx, 0, mz, yaw);
  }

  // The seating bowl flares out over the upper concourse. Keep the
  // grain vertical and one repeat of the walnut lining per fork.
  const spring = GALLERY + 3.42;
  course(lining, 9.5, 0, spring, true);
  const rake = new THREE.CylinderGeometry(radius - 3.5, radius - 9.5, height - spring, bays * PANES, 1, true);
  lining.add(rake, cx, (height + spring) / 2, cz);
  // An annular edge beam spans the stairwells. The concrete floor
  // returns to the glazing only between the stair flights.
  course(decks, 4.58, GALLERY - 0.52, 0.52);
  // The drum is glazed in pairs. Return the deep jambs to the
  // bearing above, with the metal cover centred over each door post.
  const recess = 0.35;
  const transom = GALLERY + 0.54 * (height - GALLERY);
  const profile = (parts, section) => {
    const outline = section.map(([depth, y]) => new THREE.Vector2(radius - depth, y));
    parts.add(new THREE.LatheGeometry(outline, bays * PANES), cx, 0, cz);
  };
  // Flared head beam and shadow gap under the concrete collector.
  profile(fins, [[1.04, height - 0.46], [0.34, height - 0.46],
    [-0.21, height - 0.27], [-0.45, height - 0.21],
    [-0.45, height - 0.13], [-0.22, height], [1.04, height]]);
  // Keep the high rail in the glazing pocket. The projecting
  // covers of the vertical mullions run unbroken past the joint.
  profile(fins, [[0.53, transom - 0.1], [0.15, transom - 0.1],
    [0.15, transom + 0.085], [0.53, transom + 0.085]]);
  profile(covers, [[0.16, transom - 0.07], [0.1, transom - 0.055],
    [0.1, transom + 0.063], [0.19, transom + 0.082]]);

  // A continuous dark edge beam closes the floor behind the folded
  // aluminium fascia. The lower setback leaves a deep soffit above
  // the doors, with the projecting drip clear of the hood below it.
  profile(reveals, [[1.67, GALLERY], [1.67, GALLERY - 0.61],
    [0.56, GALLERY - 0.61], [0.56, GALLERY], [1.67, GALLERY]]);
  profile(fins, [[1.67, GALLERY - 0.65], [0.48, GALLERY - 0.65],
    [-0.2, GALLERY - 0.56], [-0.2, GALLERY + 0.09], [0.54, GALLERY + 0.09]]);
  // One bent pan per light. Return the ends into the joint instead
  // of laying a flat strip over all the mullions around the drum.
  const section = [[0.13, -0.56], [0.23, -0.67], [0.33, -0.67],
    [0.345, -0.61], [0.345, 0.067], [0.285, 0.14], [0.13, 0.14]];
  const r = radius + 0.345, joint = 0.045;
  const pan = new THREE.ExtrudeGeometry(
    new THREE.Shape(section.map(([d, y]) => new THREE.Vector2(d, GALLERY + y))),
    { depth: r * arc - joint, bevelEnabled: false, steps: 2 });
  const pos = pan.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const angle = arc / 2 - (pos.getZ(i) + joint / 2) / r;
    const distance = radius + pos.getX(i);
    pos.setXYZ(i, distance * Math.sin(angle), pos.getY(i), distance * Math.cos(angle));
  }
  pan.computeVertexNormals();
  // Handrail, floor trim and indirect lighting behind the glazing.
  course(metal, 1.18, GALLERY + 1.07, 0.08, true);
  course(frames, 1.18, GALLERY + 0.18, 0.08, true);
  course(light, 1.63, GALLERY - 0.54, 0.075, true);
  course(light, 9.14, spring - 0.1, 0.09, true);

  // Deep blade mullions with a narrow folded nose. The short blades sit
  // between the paired lights and finish inside the gallery sill.
  const bladeHead = height - 0.17;
  function blade(width, reach) {
    const w = width / 2;
    const section = [[-w, -0.54], [w, -0.54], [w, reach - 0.12],
      [w * 0.47, reach], [-w * 0.47, reach], [-w, reach - 0.12]];
    const outline = new THREE.Shape(section.map(([x, z]) => new THREE.Vector2(x, -z)));
    return new THREE.ExtrudeGeometry(outline, { depth: bladeHead - GALLERY, bevelEnabled: false })
      .rotateX(-Math.PI / 2).translate(0, GALLERY, 0);
  }
  const major = blade(0.122, 0.19);
  const minor = blade(0.092, 0.082);

  // Two low horizontal rails return into the posts behind the lower
  // lights. Break them across the full width of each vestibule.
  const rail = new THREE.CylinderGeometry(radius - 0.89, radius - 0.89,
    0.073, PANES, 1, true, -step / 2, step);
  const floor = [[4.61, -0.52], [1.66, -0.52], [1.66, 0], [4.61, 0]]
    .map(([depth, dy]) => new THREE.Vector2(radius - depth, GALLERY + dy));
  for (let i = 0; i < bays; i++) {
    const axis = i * step, turn = Math.PI / 2 - axis;
    const entry = i % 6 === 4;
    const start = axis - step / 2;
    // A flush stone sill follows the glazing all the way between entry
    // fans. Align the radial joints with the actual mullion positions.
    if (!entry) {
      for (const y of [0.86, 1.32]) covers.add(rail.clone(), cx, y, cz, turn);
      const edge = (j, d) => {
        const [x, , z] = at(start + j * arc, -d, 0);
        return [x, z];
      };
      const run = d => Array.from({ length: PANES + 1 }, (_, j) => edge(j, d));
      apron.shape([...run(0), ...run(0.63).reverse()]);
      joints.ribbon(run(0.57), 0.04, false);
      for (let j = 0; j < PANES; j++) {
        joints.ribbon([edge(j, 0.14), edge(j, 0.63)], 0.022, false);
      }
    }
    // Set the lower wall behind the slab edge, bringing the last
    // light back out to each entrance. Keep the gallery continuous.
    const jamb = j => {
      const atDoor = (i % 6 === 3 && j === PANES) || (i % 6 === 5 && j === 0);
      return atDoor ? 0.64 : 0.78;
    };
    for (let j = 0; j < PANES; j++) {
      const a = start + j * arc;
      const tint = 0.94 + 0.052 * Math.cos(13 * i + 5 * j);
      const primary = j % 2 === 0;
      // Two flat lights meet at a narrow intermediate bar. Use the
      // same endpoints on either side of the joint around the curve.
      const left = primary ? recess : recess - 0.018;
      const right = primary ? recess - 0.018 : recess;
      pane(a, left, right, GALLERY, transom, tint);
      pane(a, left, right, transom, height - 0.4, tint);
      const [x, , z] = at(a, 0, 0);
      fins.add((primary ? major : minor).clone(), x, 0, z, Math.PI / 2 - a);
      covers.add(pan.clone(), cx, 0, cz, Math.PI / 2 - a - arc / 2);
      box(covers, a, primary ? -0.195 : -0.087, GALLERY + 0.1,
        primary ? 0.097 : 0.068, bladeHead - GALLERY - 0.1, 0.025);
      box(frames, a, 1.18, GALLERY, 0.075, 1.07, 0.075);
      if (!entry) {
        pane(a, jamb(j), jamb(j + 1), 0.2, GALLERY - 0.59, tint * 0.68, true);
        const depth = primary ? 0.56 : 0.32;
        box(fins, a, jamb(j), 0, primary ? 0.16 : 0.078, GALLERY - 0.6, depth);
        box(covers, a, jamb(j) - depth / 2, 0.04, primary ? 0.116 : 0.064, GALLERY - 0.66, 0.046);
      }
    }

    // Deep concrete frames, the wood-lined bowl and ceiling coffers are
    // seen in parallax behind the thinner metalwork of the curtain wall.
    const [px, , pz] = at(start, 4.65, 0);
    decks.pier(px, pz, Math.PI / 2 - start, [
      [0, 0.76, 1], [GALLERY, 0.76, 1], [height - 2.4, 0.87, 1.4, 0, 1.2],
      [height, 1.48, 3.25, 0, 1.68],
    ]);
    for (const side of [-1, 1]) {
      const a = axis + side * step / 4;
      // The ribs bear on the inside of the head beam, behind the
      // recessed glass, and deepen where they meet the bowl.
      const [x, , z] = at(a, 5.06, 0);
      decks.pier(x, z, Math.PI / 2 - a, [
        [height - 1.42, 0.43, 3.21, 0, -0.85],
        [height - 0.82, 0.43, 6.58, 0, 1.1],
        [height, 0.74, 6.58, 0, 1.1],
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
      decks.add(new THREE.LatheGeometry(floor, PANES, turn - step / 2, step), cx, 0, cz);
    }

    if (!entry) continue;
    addEntrance({ facade, fins, decks, metal, canopy, doors, apron, joints }, cx, cz, radius, turn, step, height);
  }

  const glass = doors.mesh(entranceGlass(), 'Arena vestibule glass');
  glass.castShadow = false;
  group.add(glass, decks.mesh(concreteDeep(), 'Concourse frames and stairs'), lining.mesh(bowlLining(), 'Bowl lining'),
    covers.mesh(aluminium(), 'Gallery fascia and mullion caps'),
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
