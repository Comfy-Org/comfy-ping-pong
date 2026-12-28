import * as THREE from 'three';
import { merge, tint } from './Parts.js';
import { deform } from './Shell.js';

/** Glass, far away: a dark pane with a little of the sky in it. */
const FAR_GLASS = '#46535c';
/**
 * A wheel's face, far away: a disc this share of the tyre's radius, standing this far out from the tyre's side. It stood 4 mm
 * out, and from where this hull is drawn the depth buffer's steps are 8 mm at 80 m, 12 mm at 100 m and 48 mm at 200 m: the
 * dark tyre came through the light face in streaks. 50 mm is what a far pane of glass stands off its panel. (The tyre's side
 * stays flat behind it. Dished in under the face instead, it lets the arch be seen where it runs through the tyre's rim.)
 */
const FACE = 0.62, FACE_OUT = 0.05;

/**
 * A vehicle for far away: one mesh of about fifteen hundred triangles, wheels and all. Every vertex carries
 * its own colour. The painted metal comes first and is left white (`userData.painted` vertices of
 * it), so Cars.js can fill in each car's paint; `glow` is 1 on the lamps, which give their own
 * light; `userData.stops` is the range of vertices that brighten under braking.
 */
export function hull(k, { body, glass, bulk, lights, stops }, wheelAt, bend = true) {
  const painted = merge(body.map((g) => tint(g, '#ffffff')));
  const dull = merge([...glass.map((g) => tint(g, FAR_GLASS)), ...bulk]);
  const lamps = lights.length ? merge(lights) : null;
  const brake = stops.length ? merge(stops) : null;
  const shell = merge([painted, dull, lamps, brake].filter(Boolean));
  if (bend) deform(shell, k);
  const wheels = wheelAt.map(([x, z, dual]) => {
    const side = Math.sign(x), w = dual ? k.tw * 2 + 0.035 : k.tw;
    const tyre = new THREE.CylinderGeometry(k.r, k.r, w, 10).rotateZ(Math.PI / 2).translate(dual ? -side * (w - k.tw) / 2 : 0, 0, 0);
    const face = new THREE.CircleGeometry(k.r * FACE, 10).rotateY(side * Math.PI / 2).translate(side * (k.tw / 2 + FACE_OUT), 0, 0);
    return merge([tint(tyre, '#151515'), tint(face, '#7d8185')]).translate(x, k.r, z);
  });
  const out = merge([shell, ...wheels]);
  const count = (g) => (g ? g.attributes.position.count : 0);
  const from = count(painted) + count(dull);
  const glow = new Float32Array(out.attributes.position.count);
  glow.fill(1, from, from + count(lamps) + count(brake));
  out.setAttribute('glow', new THREE.BufferAttribute(glow, 1));
  out.deleteAttribute('uv');
  out.userData.painted = count(painted);
  out.userData.stops = [from + count(lamps), from + count(lamps) + count(brake)];
  out.computeBoundingSphere();
  return { hull: out };
}
