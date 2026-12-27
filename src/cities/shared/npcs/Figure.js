import { seeded } from './random.js';

/**
 * What one of the crowd looks like, and how they stand at each moment of a stride.
 *
 * Nobody in particular. Each is a handful of plain blocks (trunk, hips, two-part arms and legs,
 * feet, hands) and a faceted ball for a head with another for hair, in flat colours: no face, no
 * lettering, nothing printed on anything. Who they are is a number (`seed`), which picks a height, a
 * build, and a colour for each of skin, hair, top, trousers and shoes from short lists, and sometimes
 * a hat, a backpack or a bag.
 *
 * A figure is drawn as instances of two shapes (Figures.js makes them): a block a metre each way,
 * a little wider at the top, and a ball a metre across. pose() writes where each one goes: sixteen
 * numbers and a colour apiece, straight into the arrays the instanced meshes are drawn from. How
 * much of a figure is written depends on how near it is:
 *
 *   0  near   every part, knees and elbows bending, feet on the ground
 *   1  mid    straight legs and arms that swing
 *   2  far    a trunk, a pair of legs and a head
 *
 * Nothing here needs three.js, or a browser.
 */

/** The most blocks and balls one figure is made of, near and far. (Figures.js sizes its arrays by these.) */
export const PARTS = { blocks: 17, balls: 3, farBlocks: 2, farBalls: 1 };

const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** '#rrggbb' → the colour as the renderer works in it (linear), three numbers. */
const tone = (hex) => [1, 3, 5].map((i) => linear(parseInt(hex.slice(i, i + 2), 16) / 255));
const tones = (list) => list.map(tone);

const SKIN = tones(['#f0d2bc', '#e3b896', '#cf9d76', '#b07d57', '#8a5c3d', '#63402a']);
const HAIR = tones(['#1c1715', '#2f231c', '#4b3627', '#6c4b30', '#9a7c52', '#b8b3ab', '#7b3120', '#dedad2']);
const TOPS = tones(['#d8d3c6', '#2f3b52', '#7a2f2f', '#3f5c4c', '#c6a02f', '#8fa6bd', '#45474b', '#b3543d', '#6a5078', '#e7e3d9', '#232326', '#4f7c8a', '#b78a98', '#8a8e6b', '#31506e', '#a9a39a']);
const LEGS = tones(['#2b3140', '#49556e', '#3a3b3d', '#6d6253', '#b6a788', '#21252c', '#59463a', '#7c868f']);
const SHOES = tones(['#1d1d1f', '#3c2b21', '#e4e1da', '#5b5f66']);
const EXTRA = tones(['#2b2e34', '#5b6a4b', '#89593c', '#9f3e2f', '#c7c1b3', '#31506e']);

/** Who someone is, from their number: sizes and colours, the same every time. */
export function looks(seed) {
  const r = seeded(seed);
  const pick = (list) => list[Math.floor(r() * list.length)];
  const height = 0.9 + r() * 0.18; // 1.55 m … 1.86 m
  return {
    k: height,
    build: 0.86 + r() * 0.32,
    skin: pick(SKIN),
    hair: pick(HAIR),
    top: pick(TOPS),
    legs: pick(LEGS),
    shoes: pick(SHOES),
    extra: pick(EXTRA),
    sleeves: r() < 0.55, // long, or bare forearms
    shorts: r() < 0.22, // bare shins
    hat: r() < 0.16,
    long: r() < 0.3, // hair down the back of the neck
    bag: r() < 0.26 ? 1 : r() < 0.2 ? 2 : 0, // a backpack, a bag at the hip, or neither
    swing: 0.85 + r() * 0.3, // how much they swing their arms
  };
}

/** Where pose() is writing: the arrays, and how many of each it has written. */
export function target(blocks, blockTint, balls, ballTint) {
  return { blocks, blockTint, balls, ballTint, nBlocks: 0, nBalls: 0 };
}

// The figure being written: where it stands and which way it faces.
let X = 0;
let Y = 0;
let Z = 0;
let SIN = 0;
let COS = 1;
let YAW = 0;

/**
 * One instance: a part whose middle is at (x, y, z) in the figure's own frame (z ahead of it, y up,
 * and so +x to its left, as three.js has it), turned `yaw` about the upright, then `pitch` about
 * its own side-to-side axis (positive tips its top forward) and `roll` about its fore-and-aft one,
 * and `sx` by `sy` by `sz` in size.
 */
function put(array, tints, n, x, y, z, yaw, pitch, roll, sx, sy, sz, c) {
  const cy = Math.cos(YAW + yaw);
  const sy_ = Math.sin(YAW + yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const o = n * 16;
  // R = Ry · Rx · Rz, a column at a time, each scaled.
  array[o] = (cy * cr + sy_ * sp * sr) * sx;
  array[o + 1] = cp * sr * sx;
  array[o + 2] = (-sy_ * cr + cy * sp * sr) * sx;
  array[o + 3] = 0;
  array[o + 4] = (-cy * sr + sy_ * sp * cr) * sy;
  array[o + 5] = cp * cr * sy;
  array[o + 6] = (sy_ * sr + cy * sp * cr) * sy;
  array[o + 7] = 0;
  array[o + 8] = sy_ * cp * sz;
  array[o + 9] = -sp * sz;
  array[o + 10] = cy * cp * sz;
  array[o + 11] = 0;
  array[o + 12] = X + x * COS + z * SIN;
  array[o + 13] = Y + y;
  array[o + 14] = Z - x * SIN + z * COS;
  array[o + 15] = 1;
  tints[n * 3] = c[0];
  tints[n * 3 + 1] = c[1];
  tints[n * 3 + 2] = c[2];
}

const block = (t, x, y, z, yaw, pitch, roll, sx, sy, sz, c) => put(t.blocks, t.blockTint, t.nBlocks++, x, y, z, yaw, pitch, roll, sx, sy, sz, c);
const ball = (t, x, y, z, yaw, sx, sy, sz, c) => put(t.balls, t.ballTint, t.nBalls++, x, y, z, yaw, 0, 0, sx, sy, sz, c);

/**
 * A limb's part hanging from (x, y, z), `length` long, swung `angle` forward of straight down
 * (radians): written as a block, and where its far end is left in JOINT for the next part.
 */
const JOINT = { y: 0, z: 0 };
function hang(t, x, y, z, angle, roll, length, wide, deep, c, yaw = 0) {
  const s = Math.sin(angle);
  const co = Math.cos(angle);
  block(t, x, y - (co * length) / 2, z + (s * length) / 2, yaw, -angle, roll, wide, length, deep, c);
  JOINT.y = y - co * length;
  JOINT.z = z + s * length;
}

/** A leg's angles at one moment of the stride: the thigh forward of straight down, and the shin. */
const LEG = { thigh: 0, shin: 0 };
function leg(phase, gait, reach) {
  LEG.thigh = gait * (0.05 + reach * Math.sin(phase));
  // The knee bends as the foot comes through, and gives a little as it lands.
  const lift = Math.max(0, Math.cos(phase + 0.5));
  LEG.shin = LEG.thigh - gait * (0.1 + 1.0 * lift * Math.sqrt(lift));
}

/**
 * Writes one figure into `t`.
 *
 * @param a the person (Crowd.js): where they are (x, y, z), which way they're going (`heading`) and
 *   how far round from that they've turned to get by someone or to stand (`turn`), how fast their
 *   feet are going (`step`; `speed` if that's all there is), where they are in their stride
 *   (`phase`), which way they're looking (`look`)
 * @param who their looks (looks())
 * @param tier how much of them to write (above)
 * @param time seconds, for the little movements of someone standing
 */
export function pose(t, a, who, tier, time = 0) {
  X = a.x;
  Y = a.y;
  Z = a.z;
  const turned = a.turn || 0; // shoulder first through a gap, or stood facing the path
  const going = a.step ?? a.speed; // (over the ground: a step sideways is steps too, and none are taken against a wall)
  YAW = a.heading + turned;
  SIN = Math.sin(YAW);
  COS = Math.cos(YAW);
  const k = who.k;
  const wide = who.build;
  // 0 standing … 1 walking. (Sideways, it's a shuffle: the legs hardly swing.)
  const gait = Math.min(1, going / 0.7) * (1 - 0.65 * Math.min(1, Math.abs(turned)));
  const reach = 0.3 + 0.13 * Math.min(2.6, going); // how far a leg swings
  const hip = 0.92 * k;
  const p = a.phase;

  if (tier >= 2) {
    const bob = 0.012 * k * gait * Math.cos(p * 2);
    block(t, 0, 0.45 * k + bob, 0, 0, 0, 0, 0.27 * wide * k, 0.9 * k, 0.17 * k, who.shorts ? who.skin : who.legs);
    block(t, 0, 1.16 * k + bob, 0, 0, 0.03, 0, 0.42 * wide * k, 0.54 * k, 0.22 * k, who.top);
    ball(t, 0, 1.6 * k + bob, 0.01 * k, 0, 0.21 * k, 0.235 * k, 0.215 * k, who.hat ? who.extra : who.hair);
    return;
  }

  const sway = 0.012 * (1 - gait) * Math.sin(time * 1.3 + a.id); // standing, a shift of weight
  const twist = 0.07 * gait * Math.sin(p);
  const lean = 0.03 + 0.022 * going;
  const hx = 0.088 * k * (0.9 + 0.1 * wide);
  const shoulder = 0.18 * wide * k + 0.045 * k;
  const arm = 0.36 * gait * who.swing * Math.min(1.3, 0.6 + 0.3 * going);
  const sleeve = who.sleeves ? who.top : who.skin;
  let drop = 0;

  if (tier === 1) {
    // Straight legs from hip to ground: the body dips as they spread.
    const l = gait * reach * 0.85 * Math.sin(p);
    drop = hip * (1 - Math.cos(l));
    const y = hip - drop;
    hang(t, hx, y, 0, l, 0, hip, 0.13 * k, 0.15 * k, who.legs);
    hang(t, -hx, y, 0, -l, 0, hip, 0.13 * k, 0.15 * k, who.legs);
    hang(t, shoulder, y + 0.54 * k, lean * 0.4 * k, -arm * Math.sin(p) + 0.04, 0.05, 0.6 * k, 0.085 * k, 0.09 * k, sleeve);
    hang(t, -shoulder, y + 0.54 * k, lean * 0.4 * k, arm * Math.sin(p) + 0.04, -0.05, 0.6 * k, 0.085 * k, 0.09 * k, sleeve);
  } else {
    // Each leg in turn, to find how low the feet come: whichever is lower is the one on the ground.
    const thigh = 0.44 * k;
    const shin = 0.42 * k;
    const sole = 0.06 * k;
    let low = Infinity;
    for (let side = 0; side < 2; side++) {
      leg(p + side * Math.PI, gait, reach);
      const ankle = hip - thigh * Math.cos(LEG.thigh) - shin * Math.cos(LEG.shin);
      const foot = LEG.shin * 0.6;
      // (The heel and the toe, as the foot tips.)
      const under = ankle - sole * Math.cos(foot) + Math.min(-0.07 * k * Math.sin(foot), 0.17 * k * Math.sin(foot));
      if (under < low) low = under;
    }
    drop = low;
    const y = hip - drop;
    for (let side = 0; side < 2; side++) {
      const x = side ? -hx : hx;
      leg(p + side * Math.PI, gait, reach);
      hang(t, x, y, 0, LEG.thigh, 0, thigh, 0.135 * k, 0.15 * k, who.legs);
      hang(t, x, JOINT.y, JOINT.z, LEG.shin, 0, shin, 0.105 * k, 0.115 * k, who.shorts ? who.skin : who.legs);
      const foot = LEG.shin * 0.6;
      // The foot, from its ankle: mostly ahead of it, and a sole's depth below.
      const fy = JOINT.y - sole * 0.5 * Math.cos(foot) + 0.05 * k * Math.sin(foot);
      const fz = JOINT.z + 0.05 * k * Math.cos(foot) + sole * 0.5 * Math.sin(foot);
      block(t, x, fy, fz, 0, -foot, 0, 0.1 * k, sole, 0.24 * k, who.shoes);
      // The arm on this side swings against the leg.
      const upper = -arm * Math.sin(p + side * Math.PI) + 0.03;
      const bend = 0.2 + 0.35 * gait * Math.max(0, Math.sin(p + side * Math.PI + Math.PI));
      const out = side ? -0.06 : 0.06;
      const ax = side ? -shoulder : shoulder;
      hang(t, ax, y + 0.54 * k, lean * 0.4 * k, upper, out, 0.29 * k, 0.088 * k, 0.095 * k, who.top, twist);
      hang(t, ax, JOINT.y, JOINT.z, upper + bend, out, 0.25 * k, 0.074 * k, 0.08 * k, sleeve, twist);
      hang(t, ax, JOINT.y, JOINT.z, upper + bend, out, 0.085 * k, 0.07 * k, 0.045 * k, who.skin, twist);
    }
  }

  const y = hip - drop;
  // Hips (the block the other way up: wider below), and the trunk leaning into the walk.
  block(t, sway, y + 0.045 * k, 0, 0, Math.PI, 0, 0.3 * wide * k, 0.2 * k, 0.19 * k, who.legs);
  block(t, sway, y + 0.345 * k, lean * 0.24 * k, twist, lean, 0, 0.37 * wide * k, 0.49 * k, 0.21 * k * (0.88 + 0.12 * wide), who.top);
  if (who.bag === 1) block(t, sway, y + 0.36 * k, -0.165 * k, twist, lean, 0, 0.27 * k, 0.34 * k, 0.12 * k, who.extra);
  else if (who.bag === 2) block(t, 0.2 * wide * k + 0.03, y + 0.02 * k, 0.01, 0, 0, 0, 0.09 * k, 0.21 * k, 0.27 * k, who.extra);

  // The head, turned the way they're looking, with hair over the top and back of it.
  const hy = y + 0.705 * k;
  const hz = lean * 0.5 * k + 0.01 * k;
  const turn = a.look ?? 0;
  const s = Math.sin(turn);
  const c = Math.cos(turn);
  ball(t, sway, hy, hz, turn, 0.2 * k, 0.235 * k, 0.215 * k, who.skin);
  ball(t, sway - 0.024 * k * s, hy + 0.03 * k, hz - 0.024 * k * c, turn, 0.214 * k, 0.228 * k, 0.224 * k, who.hair);
  if (who.long) block(t, sway - 0.085 * k * s, hy - 0.1 * k, hz - 0.085 * k * c, turn, 0, 0, 0.19 * k, 0.2 * k, 0.07 * k, who.hair);
  if (who.hat) {
    ball(t, sway - 0.01 * k * s, hy + 0.075 * k, hz - 0.01 * k * c, turn, 0.228 * k, 0.15 * k, 0.236 * k, who.extra);
    if (tier === 0) block(t, sway + 0.12 * k * s, hy + 0.05 * k, hz + 0.12 * k * c, turn, 0, 0, 0.17 * k, 0.018 * k, 0.12 * k, who.extra);
  }
}
