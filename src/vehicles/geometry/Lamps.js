import * as THREE from 'three';
import { lampStyle } from '../Kinds.js';
import { facePanel, inset, merge, rim, tint } from './Parts.js';
import { deform } from './Shell.js';

/**
 * Lamps. Each cluster is a housing set into a painted lip on the nose or the tail, with its
 * reflectors, lenses and light guides inside. The parts that give light are one unlit mesh.
 *
 * A builder sorts what it makes into `fixed` (lit whenever the car is), `stops` (the brake lamps),
 * and `plus` / `minus` (the flashers on the +x and −x sides). They share one set of positions;
 * only the colours differ between states, so a queue of cars can brake and flash one by one.
 */

export const LIT = { stop: new THREE.Color('#ff4636'), turn: new THREE.Color('#ffd35e') };
/** A flasher that isn't lit, a brake lamp that isn't, and the red that burns with the headlamps. */
export const AMBER = '#c77a1c', STOP = '#7c1820', TAIL = '#c9141f', REVERSE = '#d9dcdc', BEAM = '#e3ebef', GUIDE = '#eef5ff';

// A bus may also have separately switched step lights. Keep those
// vertex ranges in the same lens draw as the signals and brake lamps.
const stepLight = new THREE.Color('#fff0c4');
export function lampGeometry({ fixed, stops = [], plus = [], minus = [], entries = [] }, k) {
  const sets = [fixed, plus, minus, stops, ...entries].map((list) => (list.length ? merge(list) : null));
  const lights = deform(merge(sets.filter(Boolean)), k);
  const range = [];
  let from = 0;
  for (const set of sets) {
    const count = set ? set.attributes.position.count : 0;
    range.push([from, from + count]);
    from += count;
  }
  const states = new Map([['0:0:0', lights]]);
  /** The lamps as they are with the brakes on or off, and a flasher lit on one side (±1) or neither (0). */
  function lampState(braking, turn = 0, openDoors = 0) {
    const key = `${braking ? 1 : 0}:${Math.sign(turn)}:${openDoors}`;
    let state = states.get(key);
    if (!state) {
      const colors = lights.attributes.color.clone();
      const paint = ([a, b], c) => { for (let i = a; i < b; i++) colors.setXYZ(i, c.r, c.g, c.b); };
      if (turn > 0) paint(range[1], LIT.turn);
      if (turn < 0) paint(range[2], LIT.turn);
      if (braking) paint(range[3], LIT.stop);
      for (let i = 4; i < range.length; i++) {
        if (openDoors & (1 << (i - 4))) paint(range[i], stepLight);
      }
      state = new THREE.BufferGeometry();
      state.setAttribute('position', lights.attributes.position);
      state.setAttribute('normal', lights.attributes.normal);
      state.setAttribute('color', colors);
      state.boundingSphere = lights.boundingSphere;
      states.set(key, state);
    }
    return state;
  }
  return { lights, brakingLights: lampState(true), lampState };
}

// ------------------------------------------------------------------ clusters

const ngon = (cu, cy, r, n = 14) => Array.from({ length: n }, (_, i) => [cu + r * Math.cos(i * 2 * Math.PI / n), cy + r * Math.sin(i * 2 * Math.PI / n)]);

/**
 * Headlamp shapes. Points are [u, dy]: u metres in from the car's side, dy up from the cluster's
 * middle. `eyes` are the round projectors, [u, dy, radius]; `guide` the daytime light guide, as one or
 * more strips; `flash` the turn signal.
 */
const FACES = {
  // Two projectors under a swept brow.
  twin: {
    outline: [[0.045, 0.066], [0.29, 0.058], [0.465, 0.036], [0.475, -0.04], [0.25, -0.066], [0.07, -0.062], [0.04, -0.012]],
    eyes: [[0.2, -0.008, 0.04], [0.325, -0.008, 0.035]],
    guide: [[[0.055, 0.058], [0.29, 0.05], [0.455, 0.03], [0.455, 0.017], [0.29, 0.035], [0.055, 0.043]]],
    flash: [[0.058, 0.03], [0.122, 0.028], [0.122, -0.05], [0.074, -0.053], [0.052, -0.012]],
  },
  // A thin blade with three small emitters.
  blade: {
    outline: [[0.04, 0.036], [0.46, 0.022], [0.475, -0.022], [0.3, -0.04], [0.07, -0.044], [0.035, -0.008]],
    eyes: [[0.17, -0.012, 0.017], [0.225, -0.012, 0.017], [0.28, -0.012, 0.017]],
    guide: [[[0.05, 0.028], [0.455, 0.015], [0.455, 0.004], [0.05, 0.015]]],
    flash: [[0.33, -0.006], [0.458, -0.004], [0.458, -0.017], [0.33, -0.03]],
  },
  // An upright block, with the guide turned down its outer edge.
  tall: {
    outline: [[0.045, 0.09], [0.4, 0.08], [0.44, 0.04], [0.44, -0.07], [0.12, -0.09], [0.045, -0.05]],
    eyes: [[0.19, 0.004, 0.045], [0.325, 0.004, 0.039]],
    guide: [
      [[0.056, 0.079], [0.39, 0.069], [0.39, 0.055], [0.056, 0.065]],
      [[0.056, 0.065], [0.072, 0.065], [0.072, -0.052], [0.056, -0.044]],
    ],
    flash: [[0.13, -0.052], [0.425, -0.052], [0.425, -0.064], [0.14, -0.08]],
  },
  // A truck's: one projector over the other.
  stack: {
    outline: [[0.045, 0.13], [0.3, 0.13], [0.32, 0.09], [0.32, -0.11], [0.07, -0.125], [0.045, -0.08]],
    eyes: [[0.175, 0.052, 0.049], [0.175, -0.052, 0.049]],
    guide: [
      [[0.06, 0.119], [0.29, 0.119], [0.29, 0.105], [0.06, 0.105]],
      [[0.275, 0.105], [0.29, 0.105], [0.305, -0.096], [0.29, -0.096]],
    ],
    flash: [[0.06, 0.1], [0.108, 0.1], [0.108, -0.1], [0.075, -0.112], [0.06, -0.08]],
  },
  // One round lamp inside a ring of light, and a small round flasher beside it.
  round: {
    outline: ngon(0.215, 0, 0.098, 16),
    eyes: [[0.215, 0, 0.05]],
    ring: [0.215, 0, 0.068, 0.085],
    flash: ngon(0.385, -0.062, 0.03, 10),
    loose: true, // the flasher sits outside the housing, in a surround of its own
  },
};

/**
 * How far each layer of a cluster stands off the panel it's on, by level of detail. Close to, the
 * layers are millimetres apart. From across the street the depth buffer can't tell them apart at
 * that, so there are fewer of them and they stand further off; no one can see that they do.
 */
export const LAYERS = [
  { housing: 0.002, bowl: 0.0045, light: 0.0075, lip: 0.016 },
  { housing: 0.012, bowl: 0, light: 0.026, lip: 0 },
  { housing: 0.02, bowl: 0, light: 0.045, lip: 0 },
];

/** How far below the cluster's middle its lowest point is, and above it its highest. */
const reach = (outline) => outline.reduce(([lo, hi], [, y]) => [Math.min(lo, y), Math.max(hi, y)], [0, 0]);

/** The highest a car's or a van's nose stays flat, and its tail: their lamp clusters hang from there. */
export const headTop = (k) => k.nose - (k.van ? 0.21 : 0.1);
export const tailTop = (k) => k.deck - 0.15;
/** (And by this much below it.) */
const HEAD_DROP = 0.012, TAIL_DROP = 0.014;
/** A van's tail lamps are not its family's: a column each side of its back doors, hung from this high. */
export const VAN_TAIL = { style: 'column', top: 1.384 };

/**
 * Where a kind's headlamps and tail lamps are, each as [lowest, highest, how far in from the car's
 * side it begins]: where headlamps() and taillamps() put the clusters of its style. (For a kind
 * with lamps of its own, at one end or both, this is where a family's would have been; a van's
 * tail lamps are its columns.)
 */
export function lampSpans(k) {
  const style = lampStyle(k);
  const face = (FACES[style.face] ?? FACES.twin).outline, tail = (TAILS[k.van ? VAN_TAIL.style : style.tail] ?? TAILS.wedge).outline;
  const [faceLow, faceHigh] = reach(face), [tailLow, tailHigh] = reach(tail);
  const hy = headTop(k) - faceHigh - HEAD_DROP, ty = (k.van ? VAN_TAIL.top : tailTop(k)) - tailHigh - TAIL_DROP;
  const near = (outline) => Math.min(...outline.map(([u]) => u));
  return { head: [hy + faceLow, hy + faceHigh, near(face)], tail: [ty + tailLow, ty + tailHigh, near(tail)] };
}

/** How far in from the car's side a headlamp shape reaches, and how far below and above its middle. */
export function headlampReach(style) {
  const { outline } = FACES[style] ?? FACES.twin;
  const [lo, hi] = reach(outline);
  return { inner: Math.max(...outline.map(([u]) => u)), lo, hi };
}

/**
 * The two headlamps of a car or van, on the flat of its nose at z = F.
 * `top` is the highest the nose stays flat. Returns the height of the clusters' middle.
 */
export function headlamps(k, F, top, { body, trim, fine, fixed, plus, minus }, level = 0) {
  const face = FACES[lampStyle(k).face] ?? FACES.twin;
  const [, hi] = reach(face.outline);
  const hy = top - hi - HEAD_DROP;
  const at0 = LAYERS[level];
  for (const side of [-1, 1]) {
    const at = ([u, dy]) => [side * (k.W / 2 - u), hy + dy];
    const lip = inset(face.outline, -0.017);
    // A painted bezel stands proud of the nose, and the lamp lies at the bottom of the opening in it.
    if (at0.lip) {
      const outer = lip.map(at), inner = face.outline.map(at);
      body.push(facePanel(outer, F + at0.lip, 1, [inner]), rim(outer, F - 0.03, F + at0.lip));
      trim.push(tint(rim(inner, F + at0.housing, F + at0.lip, false), '#0e1114'));
    }
    trim.push(tint(facePanel(face.outline.map(at), F + at0.housing), '#171c21'));
    for (const [u, dy, r] of face.eyes) {
      const [x, y] = at([u, dy]);
      const place = (g, lift) => g.translate(x, y, F + lift);
      if (at0.bowl) trim.push(tint(place(new THREE.CircleGeometry(r, 18), at0.bowl), '#8e99a0')); // the reflector's bowl
      fine.push(tint(place(new THREE.RingGeometry(r * 0.86, r * 1.08, 18), at0.light + 0.0015), '#c3ccd1')); // its bright bezel
      fixed.push(tint(place(new THREE.CircleGeometry(r * (at0.bowl ? 0.66 : 0.9), level ? 8 : 14), at0.light), BEAM));
      fine.push(tint(place(new THREE.CircleGeometry(r * 0.2, 8), at0.light + 0.002), '#f6fbff'));
    }
    for (const strip of face.guide ?? []) fixed.push(tint(facePanel(strip.map(at), F + at0.light), GUIDE));
    if (face.ring) {
      const [u, dy, inner, outer] = face.ring;
      fixed.push(tint(facePanel(ngon(u, dy, outer, 18).map(at), F + at0.light, 1, [ngon(u, dy, inner, 18).map(at)]), GUIDE));
    }
    if (face.loose) trim.push(tint(facePanel(inset(face.flash, -0.012).map(at), F + at0.housing), '#171c21'));
    (side > 0 ? plus : minus).push(tint(facePanel(face.flash.map(at), F + at0.light), AMBER));
  }
  return hy;
}

/**
 * Tail lamp shapes, as the headlamps': `run` strips burn red with the headlamps, `stop` is the brake
 * lamp, `flash` the turn signal, `back` the reversing lamp.
 */
const TAILS = {
  // A wedge that wraps the corner, lit round its edge.
  wedge: {
    outline: [[0.03, 0.062], [0.4, 0.046], [0.42, 0.0], [0.385, -0.062], [0.06, -0.062], [0.03, -0.03]],
    run: [
      [[0.04, 0.053], [0.39, 0.038], [0.39, 0.025], [0.04, 0.039]],
      [[0.068, -0.038], [0.372, -0.038], [0.372, -0.052], [0.068, -0.052]],
    ],
    stop: [[0.05, 0.026], [0.255, 0.016], [0.255, -0.026], [0.05, -0.026]],
    flash: [[0.268, 0.015], [0.33, 0.012], [0.33, -0.026], [0.268, -0.026]],
    back: [[0.342, 0.011], [0.396, 0.008], [0.386, -0.026], [0.342, -0.026]],
  },
  // A slim lamp each side, joined across the tail by a bar of light.
  bar: {
    outline: [[0.03, 0.036], [0.46, 0.03], [0.47, -0.03], [0.05, -0.036]],
    run: [[[0.04, 0.028], [0.45, 0.022], [0.45, 0.01], [0.04, 0.014]]],
    stop: [[0.05, 0.004], [0.3, 0.002], [0.3, -0.026], [0.06, -0.028]],
    flash: [[0.312, 0.002], [0.39, 0.002], [0.39, -0.025], [0.312, -0.025]],
    back: [[0.4, 0.002], [0.455, 0.002], [0.455, -0.024], [0.4, -0.024]],
    across: 0.016,
  },
  // Tall and narrow, at the corner.
  upright: {
    outline: [[0.03, 0.14], [0.16, 0.14], [0.17, -0.12], [0.05, -0.14]],
    run: [[[0.04, 0.13], [0.15, 0.13], [0.15, 0.116], [0.04, 0.116]], [[0.04, 0.116], [0.054, 0.116], [0.066, -0.12], [0.052, -0.124]]],
    stop: [[0.066, 0.104], [0.15, 0.104], [0.152, 0.01], [0.07, 0.01]],
    flash: [[0.071, -0.002], [0.153, -0.002], [0.155, -0.062], [0.074, -0.062]],
    back: [[0.075, -0.074], [0.156, -0.074], [0.158, -0.112], [0.078, -0.118]],
  },
  // A van's column of lamps beside its doors.
  column: {
    outline: [[0.035, 0.27], [0.2, 0.27], [0.2, -0.27], [0.035, -0.27]],
    run: [[[0.048, 0.258], [0.187, 0.258], [0.187, 0.244], [0.048, 0.244]], [[0.048, -0.244], [0.187, -0.244], [0.187, -0.258], [0.048, -0.258]]],
    stop: [[0.05, 0.23], [0.185, 0.23], [0.185, 0.06], [0.05, 0.06]],
    flash: [[0.05, 0.046], [0.185, 0.046], [0.185, -0.09], [0.05, -0.09]],
    back: [[0.05, -0.104], [0.185, -0.104], [0.185, -0.23], [0.05, -0.23]],
  },
  // A round lamp with the brake lamp at its centre, and a small round flasher inboard.
  round: {
    outline: ngon(0.165, 0, 0.088, 16),
    ring: [0.165, 0, 0.055, 0.078],
    stop: ngon(0.165, 0, 0.044, 12),
    flash: ngon(0.305, 0.03, 0.03, 10),
    back: ngon(0.305, -0.04, 0.024, 10),
    loose: true,
  },
};

/**
 * The two tail lamps of a car or van, on the flat of its tail at z = B.
 * `top` is the highest the tail stays flat. Returns the height of the clusters' middle and their style.
 */
export function taillamps(k, B, top, { body, trim, fixed, stops, plus, minus }, style = lampStyle(k).tail, level = 0) {
  const tail = TAILS[style] ?? TAILS.wedge;
  const [, hi] = reach(tail.outline);
  const ty = top - hi - TAIL_DROP;
  const at0 = LAYERS[level];
  const rear = (outline, lift, holes) => facePanel(outline, B - lift, -1, holes);
  for (const side of [-1, 1]) {
    const at = ([u, dy]) => [side * (k.W / 2 - u), ty + dy];
    if (at0.lip) {
      const outer = inset(tail.outline, -0.015).map(at), inner = tail.outline.map(at);
      body.push(rear(outer, at0.lip, [inner]), rim(outer, B + 0.03, B - at0.lip));
      trim.push(tint(rim(inner, B - at0.housing, B - at0.lip, false), '#2c070b'));
    }
    trim.push(tint(rear(tail.outline.map(at), at0.housing), '#4a0c12'));
    for (const strip of tail.run ?? []) fixed.push(tint(rear(strip.map(at), at0.light), TAIL));
    if (tail.ring) {
      const [u, dy, inner, outer] = tail.ring;
      fixed.push(tint(rear(ngon(u, dy, outer, 18).map(at), at0.light, [ngon(u, dy, inner, 18).map(at)]), TAIL));
    }
    stops.push(tint(rear(tail.stop.map(at), at0.light), STOP));
    if (tail.loose) for (const lamp of [tail.flash, tail.back]) trim.push(tint(rear(inset(lamp, -0.01).map(at), at0.housing), '#1b1d20'));
    (side > 0 ? plus : minus).push(tint(rear(tail.flash.map(at), at0.light), AMBER));
    fixed.push(tint(rear(tail.back.map(at), at0.light), REVERSE));
  }
  if (tail.across) {
    // The light bar runs from lamp to lamp, a little below their brows.
    const reachIn = Math.max(...tail.outline.map(([u]) => u)) - 0.01, x = k.W / 2 - reachIn;
    trim.push(tint(rear([[-x, ty + tail.across + 0.008], [x, ty + tail.across + 0.008], [x, ty - tail.across - 0.008], [-x, ty - tail.across - 0.008]], at0.housing), '#4a0c12'));
    fixed.push(tint(rear([[-x, ty + tail.across], [x, ty + tail.across], [x, ty - tail.across * 0.2], [-x, ty - tail.across * 0.2]], at0.light), TAIL));
  }
  return ty;
}
