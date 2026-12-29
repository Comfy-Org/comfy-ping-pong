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
const PANES = 8; // panes between successive forks

// Sweep a pressed cover from the top down, turning both sides
// back into the dark pocket beside the fins.
// Split normals at the bends so the raking light picks out each edge.
function foldedCover(width, section, fold) {
  const sheet = new THREE.PlaneGeometry(1, 1, 3, section.length - 1);
  const p = sheet.attributes.position;
  section.forEach(([y, out], row) => {
    for (let col = 0; col < 4; col++) {
      const end = col === 0 || col === 3;
      const x = width / 2 - (end ? 0 : fold / 2);
      p.setXYZ(row * 4 + col, col < 2 ? -x : x, y, out - (end ? fold : 0));
    }
  });
  const g = sheet.toNonIndexed();
  g.computeVertexNormals();
  return g;
}

export function buildGallery(group, cx, cz, radius, height, bays, bearing, poolBay) {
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
    const geo = new THREE.CylinderGeometry(r, r, h, bays * PANES, 1, open);
    parts.add(geo, cx, y + h / 2, cz);
  };

  // Each light spans two real jamb positions. This also closes the
  // oblique returns where the recessed lower ring meets a door bank.
  function pane(a, left, right, bottom, top, tint) {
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
    return { x: mx, z: mz, w, yaw };
  }

  // Keep the sill parallel to its own sheet, including the two angled
  // lights at a vestibule. Local +X points towards the first post.
  function fixedFrame({ x, z, w, yaw }, primary) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const strip = (parts, u, y, out, width, h, d) =>
      parts.box(width, h, d, x + c * u + s * out, y, z - s * u + c * out, yaw);
    const offset = primary ? -0.021 : 0.021;
    const span = w - 0.138;
    reveals.box(w + 0.02, sill, 0.31, x, 0, z, yaw);
    // A recessed shoe, sloped pan and folded drip. Stop the bright
    // edge at each jamb and leave a pair of weeps below the gasket.
    strip(fins, offset, 0.022, 0.16, span, 0.053, 0.034);
    strip(fins, offset, sill - 0.038, 0.092, span, 0.094, 0.204);
    const pan = new THREE.BoxGeometry(span, 0.028, 0.184).rotateX(0.17);
    metal.add(pan, x + c * offset + s * 0.104, sill + 0.083, z - s * offset + c * 0.104, yaw);
    strip(metal, offset, sill + 0.021, 0.196, span, 0.052, 0.024);
    for (const side of [-1, 1]) {
      strip(frames, offset + side * (span / 2 - 0.17), sill + 0.038, 0.21, 0.105, 0.018, 0.009);
    }
    strip(fins, offset, head - 0.112, 0.039, span, 0.112, 0.138);
    strip(metal, offset, head - 0.099, 0.111, span, 0.026, 0.027);
  }

  // The soffit turns on the radial joints, independent of the glass
  // chord. Taper the timber lining into the shallower door returns.
  function soffit(a, left, right, j) {
    const tray = new THREE.BoxGeometry(1, 0.042, 1);
    const p = tray.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const first = p.getX(k) > 0;
      const angle = first ? a + 0.012 / radius : a + arc - 0.012 / radius;
      const depth = p.getZ(k) > 0 ? 0.123 : (first ? left : right) - 0.094;
      const [u, , v] = at(angle, depth, 0);
      p.setXYZ(k, u, head - 0.018 + p.getY(k), v);
    }
    tray.computeVertexNormals();
    canopy.add(tray);
    // Match the recessed bronze bezels over the doors.
    if (j === 1 || j === PANES - 2) {
      const disc = (batch, r, y, h) => batch.add(new THREE.CylinderGeometry(r, r, h, 12),
        ...at(a + arc / 2, 0.38, head - y));
      disc(fins, 0.123, 0.048, 0.028);
      disc(metal, 0.102, 0.065, 0.01);
      disc(light, 0.077, 0.071, 0.005);
    }
  }

  // The seating bowl flares out over the upper concourse. Keep the
  // grain vertical and one repeat of the walnut lining per fork.
  const spring = GALLERY + 3.42;
  course(lining, 9.5, 0, spring, true);
  // The sloping wall rolls out over the concourse. Carry its vertical
  // boards through the curve without restarting the grain at each bend.
  const bowl = [[9.5, spring], [9.34, spring + 0.55], [8.8, spring + 1.1],
    [4.16, height - 1.13], [3.48, height - 0.54], [3.2, height]];
  const rake = new THREE.LatheGeometry(bowl.map(([d, y]) => new THREE.Vector2(radius - d, y)), bays * PANES);
  const { uv, position } = rake.attributes;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (position.getY(i) - spring) / (height - spring));
  lining.add(rake, cx, 0, cz);
  // An annular edge beam spans the stairwells. The concrete floor
  // returns to the glazing only between the stair flights.
  course(decks, 4.58, GALLERY - 0.52, 0.52);
  // The drum is glazed in pairs. Return the deep jambs to the
  // bearing above, with the metal cover centred over each door post.
  const recess = 0.26;
  const transom = GALLERY + 0.54 * (height - GALLERY);
  const profile = (parts, section) => {
    const outline = section.map(([depth, y]) => new THREE.Vector2(radius - depth, y));
    parts.add(new THREE.LatheGeometry(outline, bays * PANES), cx, 0, cz);
  };
  // Flared head beam and shadow gap under the concrete collector.
  profile(fins, [[1.04, height - 0.46], [0.34, height - 0.46],
    [-0.21, height - 0.27], [-0.45, height - 0.21],
    [-0.45, height - 0.13], [-0.22, height], [1.04, height]]);
  // Seat the glass in a recessed channel under the flare. The outer
  // fold sheds water clear of the blades at the concrete roof edge.
  profile(fins, [[0.32, height - 0.39], [0.32, height - 0.52],
    [0.146, height - 0.52], [0.146, height - 0.364]]);
  profile(metal, [[0.165, height - 0.507], [0.113, height - 0.494],
    [0.113, height - 0.466], [0.16, height - 0.459]]);
  profile(frames, [[-0.39, height - 0.237], [-0.474, height - 0.255],
    [-0.49, height - 0.237], [-0.49, height - 0.183], [-0.442, height - 0.171]]);
  // Keep the high rail in the glazing pocket. The projecting
  // covers of the vertical mullions run unbroken past the joint.
  profile(fins, [[0.43, transom - 0.055], [0.16, transom - 0.055],
    [0.16, transom + 0.055], [0.43, transom + 0.055]]);

  // A folded bronze fascia wraps the slab from door to door. The dark
  // return beneath it bridges the setback of the lower curtain wall.
  const sill = 0.2, head = 3.29;
  profile(fins, [[1.68, head], [0.07, head], [0.07, head + 0.12],
    [0.21, head + 0.12], [0.21, GALLERY - 0.1], [0.08, GALLERY - 0.1],
    [0.08, GALLERY - 0.048], [0.31, GALLERY + 0.025], [1.68, GALLERY + 0.025]]);
  // Measure from the glass chord, not the radius. The sill sheds
  // water over the recessed spandrel, leaving a shadow line at its
  // head and a separate downturned drip above the timber soffit.
  const wide = 0.14, narrow = 0.09, gap = 0.016;
  const clear = 2 * (radius - recess) * Math.sin(arc / 2) - (wide + narrow) / 2 - 2 * gap;
  const sillCap = foldedCover(clear, [
    [0.052, 0.002], [0.052, 0.054], [-0.025, 0.305], [-0.087, 0.305], [-0.102, 0.19],
  ], 0.026);
  const panel = foldedCover(clear, [
    [-0.128, 0.037], [-0.15, 0.184], [-0.178, 0.216],
    [-0.493, 0.238], [-0.528, 0.194], [-0.547, 0.048],
  ], 0.042);
  const drip = foldedCover(clear, [
    [0.114, 0.152], [0.093, 0.269], [0.041, 0.269], [0.023, 0.157],
  ], 0.023);
  const highRail = foldedCover(clear, [
    [0.051, 0.067], [0.031, 0.169], [-0.036, 0.169], [-0.049, 0.071],
  ], 0.021);
  // Handrail, floor trim and indirect lighting behind the glazing.
  course(metal, 1.18, GALLERY + 1.07, 0.08, true);
  course(frames, 1.18, GALLERY + 0.18, 0.08, true);
  course(light, 1.63, GALLERY - 0.54, 0.075, true);
  course(light, 9.14, spring - 0.1, 0.09, true);

  // The bronze fins stand forward of the fascia. The lighter caps
  // carry all the way down to the folded drip above the entrances.
  const bladeHead = height - 0.17;
  function blade(width, reach, capWidth) {
    const w = width / 2;
    const section = [[-w, -0.54], [w, -0.54], [w, reach - 0.12],
      [capWidth / 2, reach], [-capWidth / 2, reach], [-w, reach - 0.12]];
    const outline = new THREE.Shape(section.map(([x, z]) => new THREE.Vector2(x, -z)));
    const fin = new THREE.ExtrudeGeometry(outline, { depth: bladeHead - GALLERY, bevelEnabled: false })
      .rotateX(-Math.PI / 2).translate(0, GALLERY, 0);
    // Fold the face back under the post, ending inside the soffit
    // shadow. The chamfer runs uninterrupted past the horizontal caps.
    const cap = foldedCover(capWidth, [
      [bladeHead, reach - 0.024], [bladeHead - 0.04, reach + 0.019],
      [head + 0.046, reach + 0.019], [head - 0.009, reach - 0.028], [head - 0.009, -0.083],
    ], 0.024);
    return { fin, cap, reach, width };
  }
  const major = blade(wide, 0.21, 0.11);
  const minor = blade(narrow, 0.09, 0.065);

  // Two low horizontal rails return into the posts behind the lower
  // lights. Break them across the full width of each vestibule.
  const rail = new THREE.CylinderGeometry(radius - 0.89, radius - 0.89,
    0.073, PANES, 1, true, -step / 2, step);
  const floor = [[4.61, -0.52], [1.66, -0.52], [1.66, 0], [4.61, 0]]
    .map(([depth, dy]) => new THREE.Vector2(radius - depth, GALLERY + dy));
  const hasDoors = i => i === poolBay || i % 6 === 4;
  for (let i = 0; i < bays; i++) {
    const axis = i * step, turn = Math.PI / 2 - axis;
    const entry = hasDoors(i);
    const start = axis - step / 2;
    // A flush stone sill follows the glazing all the way between entry
    // fans. Align the radial joints with the actual mullion positions.
    if (!entry) {
      for (const y of [0.86, 1.32]) frames.add(rail.clone(), cx, y, cz, turn);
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
      const atDoor = (hasDoors(i + 1) && j === PANES) || (hasDoors(i - 1) && j === 0);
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
      const sheet = pane(a, left, right, GALLERY, transom, tint);
      pane(a, left, right, transom, height - 0.4, tint);
      // Local +X points to the first jamb. Account for the unequal
      // widths of the alternating posts on both sides of the joint.
      const offset = (primary ? narrow - wide : wide - narrow) / 4;
      const u = sheet.x + offset * Math.cos(sheet.yaw), v = sheet.z - offset * Math.sin(sheet.yaw);
      metal.add(sillCap.clone(), u, GALLERY, v, sheet.yaw);
      metal.add(panel.clone(), u, GALLERY, v, sheet.yaw);
      metal.add(drip.clone(), u, head, v, sheet.yaw);
      metal.add(highRail.clone(), u, transom, v, sheet.yaw);
      const [x, , z] = at(a, 0, 0);
      const { fin, cap, reach, width } = primary ? major : minor;
      fins.add(fin.clone(), x, 0, z, Math.PI / 2 - a);
      box(fins, a, (0.4 - reach) / 2, head, width, GALLERY - head, 0.4 + reach);
      metal.add(cap.clone(), x, 0, z, Math.PI / 2 - a);
      if (primary) {
        // A tapered shoe spreads each deep mullion into the head beam.
        fins.pier(x, z, Math.PI / 2 - a, [
          [height - 0.65, 0.156, 0.42, 0, 0.006],
          [height - 0.55, 0.198, 0.45, 0, 0.014],
          [height - 0.205, 0.265, 0.6, 0, 0.068],
        ]);
        box(frames, a, -0.235, height - 0.555, 0.194, 0.046, 0.042);
      }
      box(frames, a, 1.18, GALLERY, 0.075, 1.07, 0.075);
      if (!entry) {
        const startDepth = jamb(j), endDepth = jamb(j + 1);
        fixedFrame(pane(a, startDepth, endDepth, sill, head, tint * 0.68), primary);
        soffit(a, startDepth, endDepth, j);
        const depth = primary ? 0.56 : 0.32, face = startDepth - depth / 2;
        box(fins, a, startDepth, 0, primary ? 0.16 : 0.078, head, depth);
        box(metal, a, face, 0.04, primary ? 0.116 : 0.064, head - 0.04, 0.046);
        // Wrap the foot and head of the post without advancing the
        // glazing line. Broad posts also anchor the two rails inside.
        const cover = primary ? 0.19 : 0.107;
        box(fins, a, face + 0.082, 0.016, cover, 0.286, 0.24);
        box(metal, a, face + 0.078, 0.302, cover + 0.012, 0.037, 0.27);
        box(fins, a, face + 0.091, head - 0.16, cover, 0.16, 0.256);
        if (primary) {
          for (const y of [0.86, 1.32]) box(metal, a, 0.94, y - 0.019, 0.128, 0.111, 0.218);
        }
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
    addEntrance({ facade, fins, decks, metal, canopy, doors, apron, joints }, cx, cz, radius, turn, step, height, i === poolBay);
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
