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
// A quarter bay spans two lights. The primary mullions line up with
// the fork heads, the intermediate caps are much slimmer. The six
// door pairs below have their own pitch inside the same opening.
// Splay the two outer lights under each fork. Keep the central four
// close to the drum so the reflected supports break at the primary fins.
const SETBACKS = [0.84, 0.55, 0.16, 0.14, 0.12, 0.14, 0.16, 0.55];
const PANES = SETBACKS.length;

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

  const head = 3.14, sill = GALLERY - 0.29, lintel = height - 0.4;
  const transom = sill + 0.61 * (lintel - sill);
  const rakeDepth = 0.27;
  // Both sheets terminate inside the same bronze rail. Rake the
  // clerestory back under the collector, keeping the mitres closed
  // at the changes of direction on either side of each bearing.
  function pane(a, left, right, bottom, top, tint, inset = 0) {
    const lower = top === head;
    const rows = lower ? 3 : 4;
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
      const sky = lower ? 0 : THREE.MathUtils.smoothstep(h, 0, 0.54);
      const rgb = [value * (1.82 - 0.69 * h), value * (1 + 0.43 * sky),
        value * (0.62 + 0.3 * h + 0.56 * sky)];
      colors.push(...rgb, ...rgb);
      p.setXYZ(row * 2, ...at(a + arc, right + inset * t, y));
      p.setXYZ(row * 2 + 1, ...at(a, left + inset * t, y));
    }
    sheet.computeVertexNormals();
    sheet.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    panes.add(sheet);
    if (lower) {
      const [x, , z] = at(a, left, 0), [u, , v] = at(a + arc, right, 0);
      reveals.box(Math.hypot(x - u, z - v) + 0.02, bottom, 0.31,
        (x + u) / 2, 0, (z + v) / 2, Math.atan2(v - z, x - u));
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
  // The glass between forks is a broad centre with two cheeks pulled
  // back under the bearings. Set the sill, transom and head to the same
  // eight chords, including the mitre shared by neighbouring bays.
  const recess = j => SETBACKS[j % PANES];
  const profile = (parts, section, folded = false) => {
    const outline = section.map(([depth, y]) => new THREE.Vector2(radius - depth, y));
    const g = new THREE.LatheGeometry(outline, bays * PANES);
    if (folded) {
      // Lathe starts on +Z, halfway between the two pool-side forks.
      const p = g.attributes.position;
      for (let j = 0; j <= bays * PANES; j++) {
        const depth = recess(j + PANES / 2);
        for (let k = 0; k < section.length; k++) {
          const i = j * section.length + k;
          // The inside edge of the sill joins a circular floor.
          const [inset, , follow = 1] = section[k];
          const scale = 1 - depth * follow / (radius - inset);
          p.setXYZ(i, p.getX(i) * scale, p.getY(i), p.getZ(i) * scale);
        }
      }
      g.computeVertexNormals();
    }
    parts.add(g, cx, 0, cz);
  };
  // A deep soffit meets the circular concrete collector. The recessed
  // shadow line below it follows the folds of the glass instead.
  profile(fins, [[1.12, height - 0.28], [-0.17, height - 0.28],
    [-0.48, height - 0.15], [-0.48, height], [1.12, height]]);
  profile(reveals, [[0.32, height - 0.43], [-0.12, height - 0.43],
    [-0.22, height - 0.28], [0.32, height - 0.28]], true);
  profile(fins, [[0.19, transom - 0.064], [-0.09, transom - 0.064],
    [-0.09, transom + 0.064], [0.19, transom + 0.064]], true);
  profile(metal, [[-0.08, transom - 0.03], [-0.135, transom - 0.022],
    [-0.135, transom + 0.022], [-0.08, transom + 0.03]], true);

  // Keep the deck at the stair landing height. Outside it, drop the
  // glass past the slab edge onto the narrow fascia over the doors.
  profile(fins, [[1.68, head], [-0.12, head], [-0.12, head + 0.08],
    [0.04, head + 0.14], [0.04, sill - 0.08], [-0.13, sill - 0.04],
    [-0.13, sill], [1.68, sill], [1.68, GALLERY]]);
  profile(reveals, [[0.05, head + 0.1], [-0.05, head + 0.13],
    [-0.05, sill - 0.07], [0.05, sill - 0.05]]);
  profile(fins, [[0.04, sill], [0.04, GALLERY], [1.68, GALLERY - 0.014, 0]], true);
  // Handrail, floor trim and indirect lighting behind the glazing.
  course(metal, 1.18, GALLERY + 1.07, 0.08, true);
  course(frames, 1.18, GALLERY + 0.18, 0.08, true);
  course(light, 1.63, GALLERY - 0.54, 0.075, true);
  course(light, 9.14, spring - 0.1, 0.09, true);

  // The fins project well beyond the panes. A flat bronze nose and
  // two splayed cheeks run past the transom to the gallery fascia.
  const bladeHead = height - 0.17;
  const section = [[-0.088, -0.29], [0.088, -0.29], [0.088, 0.31],
    [0.056, 0.47], [-0.056, 0.47], [-0.088, 0.31]];
  const outline = new THREE.Shape(section.map(([x, z]) => new THREE.Vector2(x, -z)));
  const fin = new THREE.ExtrudeGeometry(outline, { depth: bladeHead - head, bevelEnabled: false })
    .rotateX(-Math.PI / 2).translate(0, head, 0);

  const intermediate = fin.clone().scale(0.62, 1, 0.74);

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
      const left = recess(j), right = recess(j + 1);
      const tint = 1.12 - 0.32 * (left + right);
      const exposure = 1.42 - 0.46 * (left + right);
      pane(a, left, right, sill, transom, exposure);
      pane(a, left, right, transom, lintel, exposure, rakeDepth);
      const [x, , z] = at(a, left, 0);
      const primary = j % 2 === 0;
      fins.add((primary ? fin : intermediate).clone(), x, 0, z, Math.PI / 2 - a);
      box(metal, a, left - (primary ? 0.47 : 0.348), head,
        primary ? 0.112 : 0.069, bladeHead - head, 0.032);
      box(frames, a, 1.18, GALLERY, 0.075, 1.07, 0.075);
      if (!entry) {
        pane(a, jamb(j), jamb(j + 1), 0.2, head, tint * 0.68);
        const depth = 0.56;
        box(fins, a, jamb(j), 0, 0.13, head, depth);
        box(metal, a, jamb(j) - depth / 2, 0.04, 0.068, head - 0.04, 0.046);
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
