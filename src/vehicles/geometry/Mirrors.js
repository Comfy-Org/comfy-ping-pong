import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cbox, tint } from './Parts.js';

/**
 * Where a mirror's silver backing and its lens stand, behind the middle of its cap. (The gasket they are set in
 * has its face at 84 mm: close to, the silver is a millimetre off that and the lens three more.)
 *
 * From the middle distance those millimetres are less than the depth buffer can tell apart: its steps are up to
 * 9 mm there, and a face is only sure of being drawn before another that is a few of them behind it. (With the
 * silver 12 mm off the gasket and the lens 12 mm off the silver, as they were, the gasket showed through the
 * silver and the silver through the lens at single distances from 60 m.) So from there nothing lies close
 * behind the silver. It is let into the gasket's face, which is a frame round it; and the cap, whose back is
 * 12 mm behind that face, has no back behind the silver (`backless`). The lens has to lie over the silver, so
 * it stands off it: 24 mm, where it was. From far off a mirror is not drawn.
 */
const SILVER = -.085, LENS = [-.088, -.108];

/** A geometry's faces, less those `drop` says yes to, given a face's three corners. */
function without(geo, drop) {
  const { position, normal } = geo.attributes, kept = [];
  const at = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < position.count; i += 3) {
    for (let j = 0; j < 3; j++) at[j].fromBufferAttribute(position, i + j);
    if (!drop(at)) kept.push(i, i + 1, i + 2);
  }
  const out = new THREE.BufferGeometry();
  for (const [name, from] of [['position', position], ['normal', normal]]) {
    out.setAttribute(name, new THREE.Float32BufferAttribute(kept.flatMap((i) => [from.getX(i), from.getY(i), from.getZ(i)]), 3));
  }
  return out;
}

/**
 * A rounded box (RoundedBoxGeometry, its edges turned in two steps a face) without the middle of its back. The
 * flat of the back and the first step of the edge round it are gone. The second step, which runs in from the
 * box's rim, runs in only as far as leaves `clear` open (half a width and half a height) and back only as far
 * as z = `foot`: a wall under the rim, which closes the box against whatever is set into its back that deep.
 * (Forward of the rim the box is as it was. Behind it the wall is steeper than the steps it stands for, by a few
 * millimetres.)
 */
function backless(geo, radius, clear, foot) {
  const { position, normal } = geo.attributes, places = [], looks = [];
  for (let i = 0; i < position.count; i += 3) {
    const corners = [0, 1, 2].map((j) => {
      const at = new THREE.Vector3().fromBufferAttribute(position, i + j), look = new THREE.Vector3().fromBufferAttribute(normal, i + j);
      // How many steps round the edge a corner of the back is, each way: its look, of which there are 0.4 backwards, is 0.2 sideways a step.
      const steps = look.z < 0 ? [look.x, look.y].map((v) => Math.round(-2 * v / look.z)) : [9, 9];
      return { at, look, steps, step: Math.max(Math.abs(steps[0]), Math.abs(steps[1])) };
    });
    const back = corners.every((corner) => corner.step <= 2);
    if (back && corners.every((corner) => corner.step <= 1)) continue;
    for (const { at, look, steps, step } of corners) {
      if (back && step === 1) {
        // (Each way it is a step round, a corner of the wall moves out to the clear width, and no further than the rim.)
        const rim = new THREE.Vector3(steps[0], steps[1], -1).normalize();
        const out = (was, to, least) => Math.sign(was) * Math.min(Math.abs(was + to * radius), Math.max(Math.abs(was), least));
        if (steps[0]) at.x = out(at.x, rim.x - look.x, clear[0]);
        if (steps[1]) at.y = out(at.y, rim.y - look.y, clear[1]);
        at.z = foot;
      }
      places.push(at.x, at.y, at.z);
      looks.push(look.x, look.y, look.z);
    }
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(places, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(looks, 3));
}

/** Flat faces, each through four [x, y, z] corners: it is seen from the side they run anticlockwise on. */
function quads(list) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(([a, b, c, d]) => [...a, ...b, ...c, ...a, ...c, ...d]), 3));
  geo.computeVertexNormals();
  return geo;
}

// A flat rear face proud of a rounded cap. The lens shares the cabin
// reflection, with a silver backing behind it and a dark rubber gasket.
export function wingMirrors(k, body, trim, glass, { plus, minus }, level = 0) {
  const off = level ? 1 : 0;
  const tall = k.bus || k.van;
  const w = tall ? .213 : .233, h = k.bus ? .39 : k.van ? .30 : .135;
  const y = k.bus ? k.H - .81 : k.belt + (k.van ? .29 : .12);
  const z = k.L / 2 - (k.bus ? .14 : k.cowl + .22);
  for (const side of [-1, 1]) {
    const x = side * (k.W / 2 + (tall ? .21 : .115));
    const mount = (g, offset = 0) => g.translate(0, 0, offset).rotateY(side * .19).translate(x, y, z);
    const round = new RoundedBoxGeometry(w, h, .145, 2, .051);
    // (The wall's foot is 4 mm outside the silver's sides, where the rim leaves it the room: the bend of a bus's nose moves it that far
    // against the silver. And it is 2 mm inside the gasket's back.)
    const cap = mount(off ? backless(round, .051, [w * .41 + .004, h * .38 + .004], -.062) : round);
    if (tall) trim.push(tint(cap, '#24282b'));
    else body.push(cap);
    const arm = tall ? .35 : .24;
    const top = k.bus ? k.H - .45 : y - h * .26;
    trim.push(cbox(arm, .045, .06, x - side * arm / 2, top, z, '#141516'));
    if (k.bus) trim.push(cbox(.04, .24, .045, x, top - .12, z, '#141516'));
    const gasket = new RoundedBoxGeometry(w * .94, h * .93, .024, 1, .011);
    const pane = () => new THREE.PlaneGeometry(w * .82, h * .76).rotateY(Math.PI);
    if (off) {
      // The gasket without the flat of its face, the frame from there in to the silver, and the silver in the same plane.
      const flat = [], a = w * .82 / 2, b = h * .76 / 2;
      const rest = without(gasket, (at) => {
        const face = at.every((p) => p.z < 1e-6 - .012);
        if (face) flat.push(...at.map((p) => p.clone()));
        return face;
      });
      const { min, max } = new THREE.Box3().setFromPoints(flat);
      const edge = [[min.x, min.y], [min.x, max.y], [max.x, max.y], [max.x, min.y]], silver = [[-a, -b], [-a, b], [a, b], [a, -b]];
      const frame = quads(silver.map((p, i) => [edge[i], edge[(i + 1) % 4], silver[(i + 1) % 4], p].map((q) => [...q, min.z])));
      trim.push(tint(mount(rest, -.072), '#141516'), tint(mount(frame, -.072), '#141516'));
      trim.push(tint(mount(pane().translate(0, 0, min.z), -.072), '#889aa3'));
    } else {
      trim.push(tint(mount(gasket, -.072), '#141516'));
      trim.push(tint(mount(pane(), SILVER), '#889aa3'));
    }
    glass.push(mount(pane(), LENS[off]));
    if (!k.bus) (side > 0 ? plus : minus).push(tint(mount(new THREE.BoxGeometry(.132, .014, .009), .073), '#c77a1c'));
  }
}
