import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cbox, tint } from './Parts.js';

// A flat rear face proud of a rounded cap. The lens shares the cabin
// reflection, with a silver backing behind it and a dark rubber gasket.
export function wingMirrors(k, body, trim, glass, { plus, minus }) {
  const tall = k.bus || k.van;
  const w = tall ? .213 : .233, h = k.bus ? .39 : k.van ? .30 : .135;
  const y = k.bus ? k.H - .81 : k.belt + (k.van ? .29 : .12);
  const z = k.L / 2 - (k.bus ? .14 : k.cowl + .22);
  for (const side of [-1, 1]) {
    const x = side * (k.W / 2 + (tall ? .21 : .115));
    const mount = (g, offset = 0) => g.translate(0, 0, offset).rotateY(side * .19).translate(x, y, z);
    const cap = mount(new RoundedBoxGeometry(w, h, .145, 2, .051));
    if (tall) trim.push(tint(cap, '#24282b'));
    else body.push(cap);
    const arm = tall ? .35 : .24;
    const top = k.bus ? k.H - .45 : y - h * .26;
    trim.push(cbox(arm, .045, .06, x - side * arm / 2, top, z, '#141516'));
    if (k.bus) trim.push(cbox(.04, .24, .045, x, top - .12, z, '#141516'));
    trim.push(tint(mount(new RoundedBoxGeometry(w * .94, h * .93, .024, 1, .011), -.072), '#141516'));
    const pane = () => new THREE.PlaneGeometry(w * .82, h * .76).rotateY(Math.PI);
    trim.push(tint(mount(pane(), -.085), '#889aa3'));
    glass.push(mount(pane(), -.088));
    if (!k.bus) (side > 0 ? plus : minus).push(tint(mount(new THREE.BoxGeometry(.132, .014, .009), .073), '#c77a1c'));
  }
}
