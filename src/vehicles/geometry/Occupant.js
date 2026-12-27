import * as THREE from 'three';
import { bar, block, pad, tint } from './Parts.js';

// ------------------------------------------------------------------ who is at the wheel

/**
 * A vehicle that is being driven has somebody driving it: a plain seated figure, hands on the
 * wheel, seen through the glass. It is nobody: it has no face and no features, only a head, a
 * coat and a pair of hands, in one of a few changes of colour so that a street of traffic isn't
 * one person many times over. (A parked car is empty, and so is one that drives itself.)
 *
 * `top` is strongly coloured or dark on purpose: the trim's material takes a pale grey for metal
 * (Finishes.js), and a coat isn't.
 */
export const FIGURES = [
  { top: '#35506b', hair: '#2a1f1a', skin: '#c79a7b', size: 1 },
  { top: '#7a4636', hair: '#15120f', skin: '#8d5d3f', size: 1.03 },
  { top: '#4d6b52', hair: '#6f6a66', skin: '#dcb193', size: 0.96 },
  { top: '#33363d', hair: '#4a3324', skin: '#a8744f', size: 1.01 },
];
const TROUSERS = '#23262c';

/** How far forward of its seat's back a figure's shoulders and hips are, and how long each half of an arm is. */
const SHOULDERS = 0.12, HIPS = 0.17, ARM = 0.2;
/** The hands hold the rim this far above its middle, as an angle round it. */
const GRIP = 0.44;

/**
 * How a figure sits, from where its seat and its wheel are:
 *
 *   x, seat      the middle of the seat, and where its back is (z)
 *   belt, rise   the window sills' height, and how far above them the shoulders are: a little in a
 *                car, a good deal in a van, whose driver sits up over a screen that starts low
 *   hips         the height it sits at, or null where the seat is behind solid bodywork below the sills
 *   wheel, rake  the middle of the steering wheel's rim ([x, y, z]), its radius 0.15, and its lean
 *   ceiling(z)   the height of the roof over a station
 *
 * A low roof makes a smaller figure rather than one with its head through the lining.
 */
function posture(look, { x, seat, belt, rise = 0.14, hips, wheel, rake, ceiling }) {
  const room = ceiling(seat + 0.1) - 0.07 - belt; // from the sills to just under the lining
  const s = Math.max(0.7, Math.min(1.06 * look.size, room / (rise + 0.245))); // its own size, or what there is room for
  const shoulder = belt + rise * s, head = shoulder + 0.135 * s;
  const seated = hips ?? belt - 0.24;
  const hands = [-1, 1].map((side) => [
    wheel[0] + side * 0.15 * Math.cos(GRIP), wheel[1] + 0.15 * Math.sin(GRIP) * Math.cos(rake), wheel[2] + 0.15 * Math.sin(GRIP) * Math.sin(rake),
  ]);
  return { x, s, shoulder, head, seated, hands, back: seat + SHOULDERS, lap: seat + HIPS, legs: hips != null };
}

/** The figure close to: about 190 triangles. `look` is one of FIGURES. */
export function driver(look, plan) {
  const { x, s, shoulder, head, seated, hands, back, lap, legs } = posture(look, plan);
  const parts = [];
  // The body, from the hips up to the shoulders, leaning back as the seat does.
  const height = Math.hypot(shoulder - seated, lap - back), lean = Math.atan2(lap - back, shoulder - seated);
  parts.push(tint(pad(0.33 * s, height, 0.19 * s, { taper: 1.2, round: 0.2 }).rotateX(-lean).translate(x, seated, lap), look.top));
  // The head: a plain rounded shape, the hair as the colour of its crown and its back.
  const skull = new THREE.SphereGeometry(1, 7, 5);
  const at = skull.attributes.position, skin = new THREE.Color(look.skin), hair = new THREE.Color(look.hair);
  const colours = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) {
    const c = at.getY(i) > 0.7 || (at.getY(i) > -0.5 && at.getZ(i) < 0.15) ? hair : skin;
    colours.set([c.r, c.g, c.b], i * 3);
  }
  skull.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  skull.deleteAttribute('uv');
  parts.push(skull.scale(0.08 * s, 0.105 * s, 0.093 * s).translate(x, head, back - 0.01));
  const neck = new THREE.CylinderGeometry(0.04 * s, 0.046 * s, head - shoulder, 6, 1, true).translate(x, (head + shoulder) / 2 - 0.03 * s, back - 0.015);
  neck.deleteAttribute('uv');
  parts.push(tint(neck, look.skin));
  // Each arm: from the shoulder down to a bent elbow and up to a hand on the rim.
  for (const [i, side] of [-1, 1].entries()) {
    const from = [x + side * 0.185 * s, shoulder - 0.025 * s, back], hand = hands[i];
    const reach = Math.hypot(hand[0] - from[0], hand[1] - from[1], hand[2] - from[2]);
    const drop = Math.sqrt(Math.max(0.003, (ARM * s) ** 2 - (reach / 2) ** 2));
    const elbow = [(from[0] + hand[0]) / 2 + side * 0.035, (from[1] + hand[1]) / 2 - drop, (from[2] + hand[2]) / 2];
    parts.push(bar(from, elbow, 0.08 * s, 0.08 * s, look.top), bar(elbow, hand, 0.065 * s, 0.065 * s, look.top));
    parts.push(block(0.052 * s, 0.07 * s, 0.055 * s, ...hand, look.skin, plan.rake));
  }
  // Its lap, where the floor is low enough for one to be seen.
  if (legs) for (const side of [-1, 1]) {
    parts.push(bar([x + side * 0.085, seated + 0.06, lap + 0.02], [x + side * 0.105, seated + 0.1, lap + 0.34], 0.13 * s, 0.11 * s, TROUSERS));
  }
  return parts;
}

/** The same figure across the street: a coat and a head, two boxes. */
export function driverFar(look, plan) {
  const { x, s, shoulder, head, back } = posture(look, plan);
  const face = new THREE.Color(look.skin).lerp(new THREE.Color(look.hair), 0.45);
  const low = plan.belt - 0.2;
  return [
    block(0.4 * s, shoulder - low, 0.2 * s, x, (shoulder + low) / 2, back + 0.02, look.top),
    block(0.15 * s, 0.2 * s, 0.17 * s, x, head, back - 0.01, face),
  ];
}
