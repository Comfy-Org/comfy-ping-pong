import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { FRONTAGE, lampBrass, lampIron, walkMetal, walnut } from '../materials.js';
import { casting as bevelled } from '../landmarks/parts.js';
import { STREET } from '../landmarks/Podium.js';
import { shore } from '../WaterfrontLayout.js';
import { casting } from './Casting.js';
import { granbyLampRows } from './LampSites.js';

const BAY = 1.96, FOOT = 0.092, GRIP = 1.035;
const MARINE_BAY = 1.68, BASE_SCALE = 0.76;
const SHOE_WIDTH = 0.236, SHOE_DEPTH = 0.14, KNEE_X = 0.3;
const bowedPattern = { feet: [0], infill: bowedInfill };
const wavePattern = { feet: [0], infill: quayInfill };
const fanPattern = { feet: [-KNEE_X, KNEE_X], infill: fanInfill };
const marinePattern = { feet: [] };
const chainPattern = { feet: [] };

const lathe = (outline, sides = 10) => new THREE.LatheGeometry(
  outline.map(([r, y]) => new THREE.Vector2(r, y)), sides);

// A ball finial marks each end of a run. Keep the intermediate posts
// low so the grip reads as one continuous line between the openings.
function post({ iron, brass, edge }, end) {
  const neck = end ? 0.052 : 0.039;
  const cap = end ? [] : [[0, 1.122]];
  const parts = [
    // Flats face down the walk. Set the octagon by its apothem so
    // neither side of the mounting plate projects past the verge.
    [new THREE.CylinderGeometry((FOOT - 0.005) / Math.cos(Math.PI / 8), FOOT / Math.cos(Math.PI / 8),
      0.023, 8, 1, false, Math.PI / 8).translate(0, 0.0115, 0), edge],
    [lathe([[0.086, 0.023], [0.086, 0.032], [0.082, 0.042], [0.063, 0.042],
      [0.061, 0.116], [0.068, 0.137], [0.068, 0.159], [0.055, 0.193],
      [neck, 0.224], [neck - 0.004, 0.828], [0.054, 0.866], [0.054, 0.927],
      [0.064, 0.952], [0.064, 0.978], [0.059, 0.99], [0.059, 1.068],
      [0.074, 1.079], [0.074, 1.101], [0.051, 1.118], ...cap]), iron],
    [lathe([[0.061, 0.081], [0.068, 0.092], [0.068, 0.105], [0.061, 0.115]]), edge],
    [lathe([[0.068, 0.137], [0.07, 0.142], [0.07, 0.154], [0.068, 0.159]]), brass],
    [lathe([[0.064, 0.952], [0.067, 0.956], [0.067, 0.974], [0.064, 0.978]]), brass],
  ];
  // Taper the ribs with the shaft and tuck both ends into its shoulders.
  // Only the terminal castings carry the heavier fluting.
  if (end) {
    for (let i = 0; i < 8; i++) {
      const rib = new THREE.CylinderGeometry(0.006, 0.008, 0.631, 5, 1, true);
      parts.push([rib.rotateX(-0.0066).translate(0, 0.526, 0.05).rotateY(i * Math.PI / 4), edge]);
    }
    parts.push([lathe([[0.053, 0.208], [0.061, 0.216], [0.061, 0.236], [0.051, 0.25]]), iron],
      [lathe([[0.048, 0.801], [0.057, 0.813], [0.057, 0.833], [0.052, 0.849]]), iron]);
  }
  // Four hex heads on the flange, inside the existing shoe radius.
  for (let j = 0; j < 4; j++) {
    const angle = (j + 0.5) * Math.PI / 2;
    const washer = new THREE.CylinderGeometry(0.011, 0.013, 0.005, 8);
    const bolt = new THREE.CylinderGeometry(0.009, 0.01, 0.013, 6);
    parts.push([washer.translate(0, 0.044, 0.073).rotateY(angle), edge],
      [bolt.translate(0, 0.053, 0.073).rotateY(angle), brass]);
  }
  if (end) {
    parts.push(
      [lathe([[0.051, 1.118], [0.038, 1.137], [0.052, 1.159]]), brass],
      [lathe([[0.052, 1.159], [0.071, 1.181], [0.081, 1.21]]), iron],
      [lathe([[0.081, 1.21], [0.087, 1.215], [0.087, 1.229], [0.081, 1.234]]), brass],
      [lathe([[0.081, 1.234], [0.071, 1.263], [0.052, 1.285], [0.028, 1.299], [0, 1.304]]), iron],
    );
  }
  return mergeVertices(casting(parts));
}

// The two scrolls grow out of the bottom corners. Return each one
// around a small brass button, leaving the central eye open to the street.
function scroll(parts, side, { iron, brass, edge }) {
  const point = (x, y) => new THREE.Vector3(side * x, y, 0);
  const path = new THREE.CurvePath();
  // Keep the tangents continuous as the bend tightens towards the pin.
  const toe = point(0.942, 0.211), inner = point(0.382, 0.54);
  const crest = point(0.55, 0.69), outer = point(0.715, 0.534);
  const heel = point(0.6, 0.42), tip = point(0.527, 0.518);
  path.add(new THREE.CubicBezierCurve3(toe, point(0.741, 0.25), point(0.382, 0.365), inner));
  path.add(new THREE.CubicBezierCurve3(inner, point(0.382, 0.637), point(0.447, 0.69), crest));
  path.add(new THREE.CubicBezierCurve3(crest, point(0.65, 0.69), point(0.715, 0.621), outer));
  path.add(new THREE.CubicBezierCurve3(outer, point(0.715, 0.464), point(0.661, 0.42), heel));
  path.add(new THREE.CubicBezierCurve3(heel, point(0.543, 0.42), point(0.512, 0.471), tip));
  // The scroll is pinned from both sides. The raised boss casts a
  // narrow dark rim inside the brass ferrule.
  const boss = profile => lathe(profile, 8).rotateX(Math.PI / 2).translate(tip.x, tip.y, 0);
  parts.push([new THREE.TubeGeometry(path, 34, 0.017, 6), iron],
    [boss([[0.022, -0.025], [0.037, -0.021], [0.041, -0.011],
      [0.041, 0.011], [0.037, 0.021], [0.022, 0.025]]), brass],
    [boss([[0, -0.036], [0.023, -0.029], [0.023, 0.029], [0, 0.036]]), edge]);
  return crest;
}

// An open diamond in the narrow light between each scroll and post.
// Both halves neck down into ferrules on the same upright.
function diamondStile(parts, x, sill, head, { iron, edge, brass }) {
  const mid = (sill + head) / 2, rise = 0.13, spread = 0.064;
  const length = Math.hypot(rise, spread), angle = Math.atan2(spread, rise);
  for (const sign of [-1, 1]) {
    const h = mid + sign * rise;
    for (const side of [-1, 1]) {
      const strap = new THREE.BoxGeometry(0.018, length + 0.008, 0.026);
      parts.push([strap.rotateZ(sign * side * angle)
        .translate(x + side * spread / 2, mid + sign * rise / 2, 0), iron]);
    }
    const rail = sign > 0 ? head : sill;
    parts.push([new THREE.BoxGeometry(0.023, Math.abs(rail - h), 0.03).translate(x, (rail + h) / 2, 0), edge],
      [lathe([[0.015, -0.02], [0.03, -0.014], [0.03, 0.014], [0.015, 0.02]], 6)
        .translate(x, h, 0), brass]);
  }
}

function bowedInfill(parts, x, metal, sill, head) {
  const { iron, edge, brass } = metal;
  const mid = (head + sill) / 2, rise = (head - sill) / 2;
  const crest = scroll(parts, x, metal);
  diamondStile(parts, x * 0.824, sill, head, metal);
  for (const y of [-1, 1]) {
    const point = (u, v) => new THREE.Vector3(x * u, mid + y * v, 0);
    // Spring two short, flared braces from the eye to each rail.
    // The central opening stays clear on both sides of the casting.
    const fork = new THREE.CubicBezierCurve3(point(0.037, 0.134),
      point(0.065, 0.247), point(0.13, 0.304), point(0.295, rise - 0.01));
    parts.push([new THREE.TubeGeometry(fork, 7, 0.016, 6), edge]);
    const bow = new THREE.QuadraticBezierCurve3(
      point(BAY / 2 - 0.022, rise - 0.019), point(0.49, 0.277), point(0.085, 0.102));
    parts.push([new THREE.TubeGeometry(bow, 6, 0.021, 6), iron]);
    if (y < 0) continue;
    // Sweep the upper return from the scroll into the last shoe.
    // Pin the crown directly below the handrail saddle.
    const tie = new THREE.QuadraticBezierCurve3(crest, point(0.72, 0.162), bow.getPoint(0.09));
    const boss = lathe([[0, -0.035], [0.029, -0.029], [0.033, -0.019],
      [0.033, 0.019], [0.029, 0.029], [0, 0.035]], 8);
    parts.push([new THREE.TubeGeometry(tie, 7, 0.016, 5), iron],
      [boss.rotateX(Math.PI / 2).translate(crest.x, crest.y, 0), brass]);
  }
}

// Swell alternate pickets into lozenges. The square iron tapers
// meet the brass band on the same four vertices at each end.
function picket(parts, x, sill, top, collar, { edge, iron, brass }) {
  if (!collar) {
    const stem = new THREE.BoxGeometry(0.024, top - sill, 0.03);
    parts.push([stem.translate(x, (sill + top) / 2, 0), edge]);
    return;
  }
  const waist = sill + 0.145;
  const bar = (a, b, r, s, tint) => {
    const g = new THREE.CylinderGeometry(s, r, b - a, 4, 1, true, Math.PI / 4);
    parts.push([g.translate(x, (a + b) / 2, 0), tint]);
  };
  bar(sill, waist - 0.098, 0.018, 0.018, edge);
  bar(waist - 0.098, waist - 0.012, 0.018, 0.052, iron);
  bar(waist - 0.012, waist + 0.012, 0.052, 0.052, brass);
  bar(waist + 0.012, waist + 0.098, 0.052, 0.018, iron);
  bar(waist + 0.098, top, 0.018, 0.018, edge);
}

// A much lighter infill on the river. Two swept bars meet the rolled
// eye at its shoulders. Cut the pickets to the curve so that the open
// space under the grip frames the water between the main stanchions.
function quayInfill(parts, side, metal, sill, head) {
  const { iron, edge, brass } = metal;
  const point = (x, y) => new THREE.Vector3(side * x, y, 0);
  const mid = (head + sill) / 2;
  const hanger = new THREE.QuadraticBezierCurve3(point(0.082, mid + 0.114),
    point(0.115, head - 0.09), point(0.21, head));
  parts.push([new THREE.TubeGeometry(hanger, 6, 0.016, 6), iron]);
  const swell = new THREE.CubicBezierCurve3(point(0.1, mid + 0.099), point(0.36, 0.39),
    point(0.64, 0.47), point(BAY / 2 - 0.06, head - 0.016));
  parts.push([new THREE.TubeGeometry(swell, 15, 0.021, 6), iron]);
  // Split the load below each saddle. Both leaves spring from a
  // through-pin on the same upright as the saddle above the rail.
  const foot = swell.getPoint(4 / 7);
  for (const s of [-1, 1]) {
    const leaf = new THREE.QuadraticBezierCurve3(foot,
      point(0.55 + s * 0.018, head - 0.116), point(0.55 + s * 0.177, head));
    parts.push([new THREE.TubeGeometry(leaf, 5, 0.014, 4), iron]);
  }
  // A bent knee carries the eye to the sill. Terminate the first
  // picket on the knee, leaving the space above the foot open.
  const root = point(0.083, mid - 0.113), toe = point(0.29, sill + 0.012);
  // Centre the control horizontally so x interpolates linearly and
  // the first picket lands on the knee on either side of the eye.
  const knee = new THREE.QuadraticBezierCurve3(root, new THREE.Vector3((root.x + toe.x) / 2, 0.239, 0), toe);
  parts.push([new THREE.TubeGeometry(knee, 8, 0.017, 6), iron]);
  for (let j = 1; j < 7; j++) {
    const { x, y } = swell.getPoint(j / 7);
    const low = j === 1 ? knee.getPoint((x - root.x) / (toe.x - root.x)).y : sill;
    picket(parts, x, low, j === 6 ? head : y, j % 2 === 0, metal);
    if (j === 4 || j === 6) {
      // A dark through-pin projects just beyond the brass at each fork.
      const pin = (r, depth) => new THREE.CylinderGeometry(r, r, depth, 8)
        .rotateX(Math.PI / 2).translate(x, y, 0);
      parts.push([pin(0.036, 0.052), brass]);
      if (j === 4) parts.push([pin(0.021, 0.066), edge]);
    }
  }
}

// Beside the ball posts a shallow fanlight replaces the wave. The
// radiating bars land on the same sampled arch as the rolled rim.
// Keep the central eye open and line the two knees up with their feet.
function fanInfill(parts, side, metal, sill, head) {
  const { iron, edge, brass } = metal;
  const mid = (head + sill) / 2;
  const point = (x, y) => new THREE.Vector3(side * x, y, 0);
  const arch = new THREE.QuadraticBezierCurve3(point(0.72, mid),
    point(0.72, head - 0.06), point(0, head - 0.06));
  const knee = new THREE.QuadraticBezierCurve3(point(0.092, mid - 0.104),
    point(0.142, sill + 0.057), point(KNEE_X, sill + 0.012));
  parts.push([new THREE.TubeGeometry(arch, 12, 0.022, 6), iron],
    [new THREE.TubeGeometry(knee, 7, 0.019, 6), iron]);
  // Scale the inner rim about the eye so it meets every ray at
  // the same fraction of its length and springs from the crossbar.
  const inner = new THREE.TubeGeometry(arch, 12, 0.021, 4);
  inner.translate(0, -mid, 0).scale(0.66, 0.66, 0.66).translate(0, mid, 0);
  parts.push([inner, brass]);
  for (const t of [0.25, 0.5, 0.75]) {
    const end = arch.getPoint(t);
    const ray = end.clone().sub(point(0, mid));
    const length = ray.length() - 0.14;
    const bar = new THREE.BoxGeometry(length, 0.024, 0.029);
    bar.translate(-length / 2, 0, 0).rotateZ(Math.atan2(ray.y, ray.x)).translate(end.x, end.y, 0);
    parts.push([bar, edge]);
  }
  const arm = BAY / 2 - 0.14;
  parts.push([new THREE.BoxGeometry(arm, 0.035, 0.042).translate(side * (0.14 + arm / 2), mid, 0), iron]);
  for (const x of [KNEE_X, 0.44, 0.58, 0.72, 0.84]) {
    picket(parts, side * x, sill, x >= 0.72 ? head : mid, x === 0.44 || x === 0.72, metal);
  }
  // Through-bolts at the spring points have a raised head on each face.
  parts.push([lathe([[0, -0.041], [0.027, -0.035], [0.043, -0.028],
    [0.043, 0.028], [0.027, 0.035], [0, 0.041]], 8).rotateX(Math.PI / 2)
    .translate(side * 0.72, mid, 0), brass]);
}

// Use the same clipped corners for the iron plate and the shadow.
// The long flats leave a landing for an anchor either side of the stem.
function shoeOutline(scale, pad) {
  const a = (SHOE_WIDTH / 2 + pad) * scale, b = SHOE_DEPTH / 2 + pad;
  const cut = 0.029 + pad * 0.55, k = cut * scale;
  return [[-a + k, -b], [a - k, -b], [a, -b + cut], [a, b - cut],
    [a - k, b], [-a + k, b], [-a, b - cut], [-a, -b + cut]];
}

function shoePlate(scale = 1) {
  const ring = (pad, y) => shoeOutline(scale, pad).map(([u, v]) => [u, y, v]);
  const bottom = ring(0, 0), lip = ring(0, 0.017), top = ring(-0.009, 0.033);
  const vertices = [];
  for (let i = 0; i < top.length; i++) {
    const j = (i + 1) % top.length;
    for (const [a, b] of [[bottom, lip], [lip, top]]) {
      vertices.push(...a[i], ...b[i], ...a[j], ...b[i], ...b[j], ...a[j]);
    }
    if (i && j) vertices.push(...top[0], ...top[j], ...top[i]);
  }
  const plate = new THREE.BufferGeometry();
  plate.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  plate.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(vertices.length / 3 * 2), 2));
  plate.computeVertexNormals();
  return plate;
}

function sillFoot(parts, { iron, edge, brass }, sill, x) {
  for (const side of [-1, 1]) {
    const anchor = lathe([[0.017, 0.033], [0.017, 0.045], [0.013, 0.049], [0, 0.049]], 6);
    parts.push([anchor.translate(x + side * 0.085, 0, 0), brass]);
  }
  parts.push([shoePlate().translate(x, 0, 0), edge],
    [lathe([[0.057, 0.032], [0.057, 0.042], [0.042, 0.065], [0.042, 0.112]], 8)
      .translate(x, 0, 0), iron],
    [lathe([[0.042, 0.074], [0.047, 0.078], [0.047, 0.093], [0.042, 0.097]], 8).translate(x, 0, 0), brass],
    // Flare the saddle out of the stem and fold its upper lip back
    // onto the sill. The flats line up with the corners of the plate.
    [bevelled([[0.109, 0.101, 0.09, x, 0], [0.141, 0.212, 0.119, x, 0],
      [sill, 0.212, 0.119, x, 0], [sill + 0.017, 0.168, 0.07, x, 0]], 0.019), iron],
  );
}

// A hollow iron eye with a rolled brass lining, identical on both faces.
// The four bows meet the outside of its rim without crossing the opening.
function panel(metal, pattern) {
  const { iron, brass, edge } = metal;
  const half = BAY / 2, sill = 0.175, head = 0.881;
  const mid = (head + sill) / 2;
  const eye = profile => lathe(profile, 20).rotateX(Math.PI / 2).translate(0, mid, 0);
  // The brass crown and iron underside share the two edges of the grip.
  const arc = (first, count) => new THREE.CylinderGeometry(0.038, 0.038, BAY - 0.08, count, 1, true,
    first * Math.PI / 6, count * Math.PI / 6).rotateZ(Math.PI / 2).translate(0, GRIP, 0);
  const parts = [
    [arc(2, 2), brass],
    [arc(1, 1), edge], [arc(4, 1), edge],
    [arc(5, 8), iron],
    [new THREE.BoxGeometry(BAY, 0.049, 0.049).translate(0, sill, 0), iron],
    [new THREE.BoxGeometry(BAY, 0.036, 0.045).translate(0, head, 0), iron],
    [eye([[0.131, -0.028], [0.148, -0.026], [0.148, 0.026], [0.131, 0.028]]), iron],
    [eye([[0.131, 0.028], [0.122, 0.036], [0.103, 0.036], [0.098, 0.026],
      [0.098, -0.026], [0.103, -0.036], [0.122, -0.036], [0.131, -0.028]]), brass],
  ];
  for (const x of pattern.feet) sillFoot(parts, metal, sill, x);
  if (pattern === fanPattern) {
    const low = mid + 0.14;
    parts.push([new THREE.BoxGeometry(0.032, head - low, 0.036)
      .translate(0, (head + low) / 2, 0), iron]);
  } else {
    // A single turned stem carries the rolled eye down to the shoe.
    // Stop inside the iron rim, short of the brass lining.
    parts.push([lathe([[0.022, sill + 0.022], [0.054, sill + 0.029], [0.054, sill + 0.043],
      [0.027, sill + 0.077], [0.024, mid - 0.184],
      [0.045, mid - 0.164], [0.045, mid - 0.151], [0.024, mid - 0.139]], 8), iron],
      [lathe([[0.025, sill + 0.091], [0.035, sill + 0.098],
        [0.035, sill + 0.117], [0.025, sill + 0.124]], 8), brass]);
  }
  for (const x of [-1, 1]) {
    // Pair the grip supports with the scroll crests below. The
    // turned shoulder meets the underside of the round rail.
    const support = profile => lathe(profile, 8).translate(x * 0.55, 0, 0);
    parts.push([support([[0.04, head], [0.04, 0.91], [0.019, 0.932],
      [0.019, 0.977], [0.035, 0.994], [0.035, GRIP]]), edge],
      [support([[0.019, 0.94], [0.025, 0.945], [0.025, 0.964], [0.019, 0.969]]), brass]);
    // Cast shoes tie the two rail ends and bowed braces into each post.
    for (const [h, direction] of [[sill, 1], [head, -1]]) {
      const shoe = new THREE.BoxGeometry(0.128, 0.074, 0.066);
      const band = new THREE.BoxGeometry(0.016, 0.08, 0.07);
      parts.push([shoe.translate(x * (half - 0.077), h + direction * 0.011, 0), iron],
        [band.translate(x * (half - 0.127), h + direction * 0.011, 0), brass]);
    }
    // Turn the sockets towards the centre and roll the lip onto the grip.
    const socket = profile => lathe(profile, 12).rotateZ(x * Math.PI / 2).translate(x * half, GRIP, 0);
    parts.push(
      [socket([[0.049, 0.021], [0.049, 0.105]]), iron],
      [socket([[0.049, 0.105], [0.05, 0.12], [0.036, 0.127]]), brass],
    );
    pattern.infill(parts, x, metal, sill, head);
  }
  // Raised lips catch the light on the head and the weathered edge
  // of the sill. Keep the bright strip under the handrail very thin.
  parts.push([new THREE.BoxGeometry(BAY - 0.25, 0.011, 0.06).translate(0, sill + 0.025, 0), edge],
    [new THREE.BoxGeometry(BAY - 0.25, 0.009, 0.054).translate(0, head + 0.018, 0), edge]);
  // A short turned saddle above the eye carries the centre of the grip.
  parts.push([lathe([[0.042, head + 0.016], [0.042, 0.91], [0.021, 0.931],
    [0.021, 0.98], [0.039, 0.996], [0.039, GRIP]]), iron],
    [lathe([[0.021, 0.943], [0.028, 0.948], [0.028, 0.96], [0.021, 0.965]]), brass]);
  return mergeVertices(casting(parts));
}

// Each pair of cheeks carries nine rods. The heavier ties at the
// sill, waist and head line up with the collars on the centre stay.
const marineRods = Array.from({ length: 9 }, (_, i) => ({
  y: 0.114 + i * 0.1, radius: i ? 0.008 : 0.013, tie: i % 4 === 0,
}));

function marinePost({ iron, edge }, steel) {
  const parts = [
    [shoePlate(BASE_SCALE), iron],
    // Seat the fork on a low plinth between the four anchors.
    [bevelled([[0.032, 0.094, 0.109, 0, 0], [0.049, 0.094, 0.109, 0, 0],
      [0.064, 0.082, 0.092, 0, 0]], 0.006), edge],
    [new THREE.CylinderGeometry(0.065, 0.065, 0.08, 16).rotateZ(Math.PI / 2)
      .translate(0, GRIP, 0), iron],
  ];
  // The spacers belong to the post. Even at a bend both incoming
  // rods end inside the cheeks, leaving a straight pin in the slot.
  for (const { y, radius, tie } of marineRods) {
    const r = tie ? 0.018 : radius;
    const pin = new THREE.CylinderGeometry(r, r, 0.048, 8, 1, true);
    parts.push([pin.rotateZ(Math.PI / 2).translate(0, y, 0), steel]);
  }
  for (const x of [-1, 1]) {
    const blade = bevelled([
      [0.058, 0.034, 0.092, x * 0.021, 0], [0.108, 0.024, 0.086, x * 0.026, 0],
      [0.215, 0.017, 0.068, x * 0.028, 0], [0.87, 0.017, 0.068, x * 0.028, 0],
      [0.947, 0.022, 0.085, x * 0.027, 0], [GRIP, 0.022, 0.114, x * 0.027, 0],
    ], 0.004);
    // A flush plug closes the exposed end at the landing.
    const plug = lathe([[.053, .039], [.053, .044], [.048, .048], [.041, .048], [0, .045]], 16);
    parts.push([blade, iron], [plug.rotateZ(-x * Math.PI / 2).translate(0, GRIP, 0), edge]);
    for (const z of [-1, 1]) {
      const washer = new THREE.CylinderGeometry(0.014, 0.015, 0.004, 10);
      const nut = new THREE.CylinderGeometry(0.009, 0.01, 0.012, 6);
      parts.push([washer.translate(x * 0.062, 0.035, z * 0.037), edge],
        [nut.translate(x * 0.062, 0.043, z * 0.037), steel]);
    }
  }
  return mergeVertices(casting(parts));
}

function marineRails({ iron, brass, edge }, steel) {
  const half = BAY / 2;
  const span = (radius, height, sides) => new THREE.CylinderGeometry(radius, radius,
    BAY - 0.028, sides, 1, true).rotateZ(Math.PI / 2).translate(0, height, 0);
  // A warm worn crown on the round timber grip. The dark sockets cover
  // the ends, including where the next bay turns away from the post.
  const wood = walnut().color;
  const grip = new THREE.CylinderGeometry(0.046, 0.046, BAY - 0.028, 24, 4, true)
    .rotateZ(Math.PI / 2).translate(0, GRIP, 0);
  const parts = [[grip, wood]];
  for (const side of [-1, 1]) {
    const socket = lathe([[0.055, 0.014], [0.055, 0.059], [0.052, 0.064], [0.045, 0.066]], 16);
    parts.push([socket.rotateZ(side * Math.PI / 2).translate(side * half, GRIP, 0), iron]);
    const band = lathe([[.055, .048], [.058, .052], [.058, .062], [.046, .071]], 16);
    parts.push([band.rotateZ(side * Math.PI / 2).translate(side * half, GRIP, 0), steel]);
  }
  // Hang a slim stay from the underside of each timber grip. It
  // terminates at the lowest rod, leaving the paving open below it.
  const low = marineRods[0].y;
  parts.push([bevelled([[low, 0.029, 0.036, 0, 0], [low + 0.069, 0.018, 0.029, 0, 0],
    [0.929, 0.018, 0.029, 0, 0], [0.99, 0.043, 0.047, 0, 0],
    [GRIP, 0.043, 0.047, 0, 0]], 0.004), iron]);
  for (const { y, radius, tie } of marineRods) {
    parts.push([span(radius, y, 8), steel]);
    if (tie) {
      // Bore both ends just inside the flats of the octagonal rod.
      // Turning the profile to the axis would collapse the end triangles.
      const bore = radius * Math.cos(Math.PI / 8);
      const collar = lathe([[bore, -0.025], [0.021, -0.025], [0.026, -0.019],
        [0.026, 0.019], [0.021, 0.025], [bore, 0.025]], 10);
      parts.push([collar.rotateZ(Math.PI / 2).translate(0, y, 0), edge]);
    }
    // Swaged sleeves alternate with the longer tension fittings at
    // each tie. The hex shoulders catch a narrow highlight at the post.
    for (const side of [-1, 1]) {
      const ferrule = tie
        ? lathe([[.022, .025], [.022, .067], [.017, .074], [.017, .124], [radius, .136]], 6)
        : lathe([[.015, .025], [.015, .06], [radius, .076]], 6);
      parts.push([ferrule.rotateZ(side * Math.PI / 2).translate(side * half, y, 0), tie ? edge : steel]);
    }
  }
  const rails = casting(parts, { keepIndex: true });
  const { position, uv, color } = rails.attributes;
  const tint = new THREE.Color();
  // The indexed casting starts with the grip. Follow its length with
  // subtle streaks in the timber, meeting at the cylinder seam.
  for (let i = 0; i < grip.attributes.position.count; i++) {
    const angle = uv.getX(i) * Math.PI * 2, along = uv.getY(i);
    const grain = Math.sin(9 * angle + 2 * along) * Math.cos(3 * angle - along);
    tint.copy(wood).lerp(brass, 0.16 + (position.getY(i) - GRIP) * 2 + 0.055 * grain);
    color.setXYZ(i, tint.r, tint.g, tint.b);
  }
  return mergeVertices(rails);
}

// The market quay has a draped chain on slim dark stanchions. The
// outboard timber piles repeat at half that frequency, clear of the gates.
const EYE = .914, PILE_R = .148, PILE_FOOT = PILE_R + .018, PILE_OFFSET = .345;
function chainPost({ iron, edge }, steel) {
  const parts = [
    [shoePlate(BASE_SCALE), iron],
    // The flared boot leaves a flat seat for the two anchor washers.
    [lathe([[.052, .033], [.052, .049], [.045, .055], [.04, .09],
      [.04, .127], [.03, .15], [.03, 1.018]], 12), iron],
    [lathe([[.04, .103], [.046, .108], [.046, .124], [.04, .127]], 12), edge],
    // A raised collar carries the eyes. The two lips frame the chain
    // even where the next span leaves at an angle to the post.
    [lathe([[.03, -.065], [.041, -.054], [.041, .054], [.03, .065]], 12)
      .translate(0, EYE, 0), iron],
    [lathe([[.03, 1], [.048, 1.011], [.048, 1.029], [.042, 1.038],
      [.027, 1.047], [0, 1.05]], 12), iron],
    [lathe([[.03, .993], [.035, .996], [.035, 1.003], [.03, 1.005]], 12), steel],
  ];
  for (const sign of [-1, 1]) {
    const washer = new THREE.CylinderGeometry(.014, .014, .005, 10);
    const nut = lathe([[.011, .038], [.011, .05], [.009, .053], [0, .053]], 6);
    const lip = lathe([[.041, -.008], [.045, -.005], [.045, .005], [.041, .008]], 12);
    parts.push([washer.translate(sign * .067, .0355, 0), edge],
      [nut.translate(sign * .067, 0, 0), steel],
      [lip.translate(0, EYE + sign * .045, 0), edge]);
  }
  return mergeVertices(casting(parts, { keepIndex: true }));
}

function marketChain({ iron, edge }) {
  const parts = [];
  // The eyes belong to the span, so they face the next post on both
  // sides of a bend. The first eye also fits the last handrail post.
  // Allow for the shortest stretched bay so the loop clears its collar.
  const end = BAY / 2 - .095;
  for (const side of [-1, 1]) {
    const eye = new THREE.TorusGeometry(.023, .008, 6, 12);
    const lug = lathe([[.018, .02], [.018, .055], [.012, .061], [.012, .074]], 8);
    parts.push([eye.translate(side * end, EYE, 0), edge],
      [lug.rotateZ(side * Math.PI / 2).translate(side * BAY / 2, EYE, 0), iron]);
  }
  // Space the links by arc length so the end links climb the posts
  // without pulling apart. Opposite rolls interlock the flattened ovals.
  const arc = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-end, EYE, 0),
    new THREE.Vector3(0, EYE - .44, 0), new THREE.Vector3(end, EYE, 0));
  const count = 33, wire = .006, radius = .016;
  const half = arc.getLength() / (2 * count) + wire;
  // Centre a facet on each straight side. No vertices lie on the
  // split plane, so both ends get the same number of segments.
  const link = new THREE.TorusGeometry(radius, wire, 4, 10);
  const p = link.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setX(i, x + Math.sign(x) * (half - radius));
  }
  for (let i = 0; i < count; i++) {
    const u = (i + .5) / count, pos = arc.getPointAt(u), dir = arc.getTangentAt(u);
    const ring = link.clone().rotateX((i % 2 ? 1 : -1) * Math.PI / 4);
    parts.push([ring.rotateZ(Math.atan2(dir.y, dir.x)).translate(pos.x, pos.y, 0), iron]);
  }
  return mergeVertices(casting(parts, { keepIndex: true }));
}

function cappedPile({ iron, edge }, steel) {
  const r = PILE_R;
  const shaft = lathe([[r, 0], [r, .06], [r, .23], [r - .004, .97], [r - .006, 1.14]], 40);
  const hood = lathe([[r - .01, 1.052], [r + .008, 1.052], [r + .008, 1.143],
    [r, 1.157], [.016, 1.282], [0, 1.286]], 20);
  const timber = new THREE.Color(FRONTAGE.cornice).lerp(new THREE.Color(FRONTAGE.patina), .28);
  // Crimp the bottom of the hood over the timber. A narrower ring
  // above the stone protects the end grain at the foot of the pile.
  const parts = [[shaft, timber], [hood, iron],
    [lathe([[r + .008, 1.052], [r + .013, 1.057], [r + .013, 1.068], [r + .008, 1.073]], 20), edge],
    [lathe([[PILE_FOOT, 0], [PILE_FOOT, .019], [r + .006, .032],
      [r + .006, .079], [r - .001, .086]], 20), iron],
    [lathe([[r + .006, .056], [r + .01, .061], [r + .01, .073], [r + .006, .078]], 20), edge],
  ];
  for (let i = 0; i < 6; i++) {
    const stud = lathe([[.011, r + .004], [.011, r + .012], [0, r + .016]], 6);
    parts.push([stud.rotateX(Math.PI / 2).translate(0, 1.104, 0).rotateY(i * Math.PI / 3), steel]);
  }
  const pile = casting(parts, { keepIndex: true });
  // Sun-bleached grain follows the pile rather than the run. Darken
  // the timber beneath the cap and where it meets the stone.
  const { color, uv, position } = pile.attributes;
  for (let i = 0; i < shaft.attributes.position.count; i++) {
    const a = uv.getX(i) * Math.PI * 2, y = position.getY(i);
    const grain = .84 + .13 * Math.sin(13 * a + .6 * y) + .1 * Math.cos(7 * a + Math.sin(3 * a))
      + .07 * Math.cos(18 * a - y);
    const shade = y > 1 ? .56 : .38 + .62 * THREE.MathUtils.smoothstep(y, 0, .23);
    color.setXYZ(i, timber.r * grain * shade, timber.g * grain * shade, timber.b * grain * shade);
  }
  return mergeVertices(pile);
}

// The sill sits above the brick. Give it a soft, shallow shadow that
// narrows into the darker contact patches under the bolted feet.
function sillShade(shadows, x, z, turn, pattern, pitch = BAY) {
  const end = pitch / 2 - FOOT * 0.86;
  const contour = w => {
    const neck = 0.47 * w, shoulder = end - 0.21;
    return [[-end, -neck], [-shoulder, -w], [shoulder, -w], [end, -neck],
      [end, neck], [shoulder, w], [-shoulder, w], [-end, neck]];
  };
  if (pattern === marinePattern) {
    // The stay ends above the stone. Widen the soft shadow at its
    // lower collar without stamping a third foot on the walk.
    const under = (w, centre) => {
      const [a, b, c, d, e, f, g, h] = contour(w);
      return [a, b, [-.17, -w], [0, -centre], [.17, -w], c, d,
        e, f, [.17, w], [0, centre], [-.17, w], g, h];
    };
    // The inner contour is fan-filled, so keep it convex and let
    // only the outer two rings widen under the suspended stay.
    shadows.patch(x, STREET, z, turn, [[under(.019, .019), .27],
      [under(.058, .087), .14], [under(.143, .196), 0]], 0.002);
    return;
  }
  shadows.patch(x, STREET, z, turn, [[contour(0.032), 0.34], [contour(0.1), 0.18],
    [contour(0.235), 0]], 0.002);
  // Stamp each contact at the same local offset and stretch as its
  // casting, including the paired shoes around the quay corners.
  const scale = pitch / BAY;
  const plate = pad => shoeOutline(scale, pad);
  for (const offset of pattern.feet) {
    const d = offset * scale;
    shadows.patch(x + d * Math.cos(turn), STREET, z - d * Math.sin(turn), turn,
      [[plate(0), 0.79], [plate(0.014), 0.46], [plate(0.052), 0.17], [plate(0.12), 0]], 0.003);
  }
}

// Match the tight contact to the eight flats of the footplate.
// Let the wider shadow merge into the sill without a hard ring.
function footShade(shadows, x, z, turn, end) {
  const octagon = r => {
    const c = r * Math.tan(Math.PI / 8);
    return [[-c, -r], [c, -r], [r, -c], [r, c], [c, r], [-c, r], [-r, c], [-r, -c]];
  };
  shadows.patch(x, STREET, z, turn, [[octagon(FOOT), 0.84],
    [octagon(FOOT + 0.017), 0.53], [octagon(FOOT + 0.066), 0]], 0.003);
  shadows.disc(x, STREET, z, FOOT, end ? 0.25 : 0.19, 0.44, 16, 0.002);
}

// Keep the feet on the landward half of the existing quay stones.
// Meet the two inset lines at one shared post even on the sharp
// returns around the inlet. The bank runs west to east here.
function quayCorner(i) {
  const normal = j => {
    const [x, z] = shore[j], [u, v] = shore[j + 1];
    const len = Math.hypot(u - x, v - z);
    return [(v - z) / len, (x - u) / len];
  };
  const [a, b] = normal(i - 1), [c, d] = normal(i);
  const inset = 0.73 / (1 + a * c + b * d);
  return [shore[i][0] + inset * (a + c), shore[i][1] + inset * (b + d)];
}

function quayRails(shadows, colliders) {
  const posts = [], ends = [], panels = [], fans = [];
  const uprights = [], rods = [], pins = [], chains = [], piles = [];
  const base = pad => shoeOutline(BASE_SCALE, pad);
  // Keep a sharp contact at the chamfer, then spread the penumbra
  // along the rail. The open chain posts have a narrower shadow.
  const contact = spread => [[base(0), 0.92], [base(0.009), 0.68], [base(0.034), 0.35],
    [base(0.086), 0.17], [base(0.19).map(([u, v]) => [u * spread, v]), 0]];
  const chainShade = contact(1), postShade = contact(1.55);
  // Follow the steel boot with a tight dark rim, fading out before
  // the narrowest stretch of stone east of the ferry.
  const ring = pad => Array.from({ length: 20 }, (_, i) => {
    const a = i * Math.PI / 10, r = PILE_FOOT + pad;
    return [r * Math.sin(a), -r * Math.cos(a)];
  });
  const pileShade = [[ring(0), .92], [ring(.013), .62], [ring(.046), .22], [ring(.108), 0]];
  // Distribute complete bays between turns. Heavier finials mark
  // the ends and corners. Divide long runs into groups of about
  // six panels so no short final group crowds the next corner.
  function run(points, style = wavePattern, sharedStart = false) {
    const chain = style === chainPattern;
    const marine = style === marinePattern || chain;
    const firstBay = chains.length;
    for (let j = 1; j < points.length; j++) {
      const [x, z] = points[j - 1], [u, v] = points[j];
      const dx = u - x, dz = v - z, turn = Math.atan2(-dz, dx);
      const length = Math.hypot(dx, dz);
      const bays = Math.max(1, Math.round(length / (marine ? MARINE_BAY : BAY))), pitch = length / bays;
      const groups = Math.max(1, Math.round(bays / 6));
      const at = t => [x + dx * t, z + dz * t];
      const finials = marine ? new Set() : new Set(Array.from({ length: groups + 1 },
        (_, k) => Math.round(k * bays / groups)));
      if (chain) {
        // Carry the alternate-bay spacing through corners. Only the
        // break at the ferry resets the rhythm. +Z faces the water.
        for (let k = (chains.length - firstBay) % 2; k < bays; k += 2) {
          const [a, b] = at((k + .5) / bays);
          const px = a + PILE_OFFSET * Math.sin(turn), pz = b + PILE_OFFSET * Math.cos(turn);
          const angle = turn + k * 1.2;
          piles.push([px, pz, angle]);
          shadows.patch(px, STREET, pz, angle, pileShade, .003);
        }
      }
      for (let i = j === 1 && !sharedStart ? 0 : 1; i <= bays; i++) {
        const [px, pz] = at(i / bays);
        const end = finials.has(i);
        if (marine) {
          // Bisect each bend so both sockets seat equally far into the head.
          let angle = turn;
          if (i === bays && j + 1 < points.length) {
            const [a, b] = points[j + 1];
            const next = Math.atan2(v - b, a - u);
            angle = Math.atan2(Math.sin(turn) + Math.sin(next), Math.cos(turn) + Math.cos(next));
          }
          (chain ? pins : uprights).push([px, pz, angle]);
          shadows.patch(px, STREET, pz, angle, chain ? chainShade : postShade, 0.003);
        } else {
          (end ? ends : posts).push([px, pz, turn]);
          footShade(shadows, px, pz, turn, end);
        }
        if (!i) continue;
        const [cx, cz] = at((i - 0.5) / bays);
        if (chain) {
          // Only the foot plates and piles contact the paving here.
          chains.push([cx, cz, turn, pitch / BAY]);
          continue;
        }
        // Bookend each group with a fan, including the panels either
        // side of a shared corner. Never duplicate a short return.
        const fan = end || finials.has(i - 1);
        const row = marine ? rods : fan ? fans : panels;
        const pattern = marine ? marinePattern : fan ? fanPattern : wavePattern;
        row.push([cx, cz, turn, pitch / BAY]);
        sillShade(shadows, cx, cz, turn, pattern, pitch);
      }
      // Short boxes around the diagonal returns leave the adjacent
      // paving usable. Subdivide by drift across the dominant axis.
      const steps = Math.max(1, Math.ceil(Math.min(Math.abs(dx), Math.abs(dz)) / 0.29));
      for (let i = 0; i < steps; i++) {
        const [a, b] = at(i / steps), [c, d] = at((i + 1) / steps);
        colliders.push({ name: 'railing', minX: Math.min(a, c) - FOOT, maxX: Math.max(a, c) + FOOT,
          minZ: Math.min(b, d) - FOOT, maxZ: Math.max(b, d) + FOOT });
      }
    }
  }

  // Turn around the garden inlet and break at the gangway. Keep
  // both branches of the ferry landing clear of the last two runs.
  const along = (i, distance) => {
    const [x, z] = quayCorner(i), [u, v] = quayCorner(i + 1);
    const f = distance / Math.hypot(u - x, v - z);
    return [x + f * (u - x), z + f * (v - z)];
  };
  run([62, 63, 64, 65, 66].map(quayCorner));
  run([along(66, 8), quayCorner(67), quayCorner(68), quayCorner(69)], marinePattern);
  // Start the first chain on the last timber rail support.
  run([quayCorner(69), quayCorner(70), along(70, 51)], chainPattern, true);
  run([along(70, 70), quayCorner(71), quayCorner(72), along(72, 23)], chainPattern);
  return { posts, ends, panels, fans, uprights, rods, pins, chains, piles };
}

function granbyRails(shadows, colliders) {
  const posts = [], ends = [], panels = [];
  const run = ([x, z], [u, v], offset, bays) => {
    const turn = Math.atan2(z - v, u - x);
    const at = t => [x + t * Math.cos(turn), z - t * Math.sin(turn)];
    const length = bays * BAY;
    for (let i = 0; i <= bays; i++) {
      const t = offset + i * BAY;
      const [px, pz] = at(t);
      const end = i === 0 || i === bays;
      (end ? ends : posts).push([px, pz, turn]);
      // Seat the flange on the paving, with a wider penumbra at each end.
      footShade(shadows, px, pz, turn, end);
      if (i < bays) {
        const [cx, cz] = at(t + BAY / 2);
        panels.push([cx, cz, turn]);
        sillShade(shadows, cx, cz, turn, bowedPattern);
      }
    }
    // The verges are nearly north-south. One box covers a whole run,
    // including both shoes, without closing the gaps between runs.
    const [ax, az] = at(offset), [bx, bz] = at(offset + length);
    colliders.push({ name: 'railing', minX: Math.min(ax, bx) - FOOT, maxX: Math.max(ax, bx) + FOOT,
      minZ: Math.min(az, bz) - FOOT, maxZ: Math.max(az, bz) + FOOT });
  };

  const span = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const { west, east } = granbyLampRows;
  for (let i = 1; i < west.length; i++) {
    const a = west[i - 1], b = west[i];
    if (a[1] === 311) continue; // Open the whole interval at the service drive.
    run(a, b, (span(a, b) - 4 * BAY) / 2, 4);
  }
  // On the east side the tree wells fall halfway between lanterns.
  // Split the panels around each well, with access beside each lamp.
  for (let i = 1; i < east.length; i++) {
    const a = east[i - 1], b = east[i];
    run(a, b, 1.4, 2);
    run(a, b, span(a, b) - 1.4 - 2 * BAY, 2);
  }

  return { posts, ends, panels };
}

// Share the turned posts with Granby. The three quay sections need the
// same survey for contact shadows and collisions, but each casts only
// its own fittings when the corresponding chunk installs.
export function railingSections(shadows, colliders) {
  const iron = lampIron().color, brass = lampBrass().color;
  const metal = { iron, brass, edge: iron.clone().lerp(brass, 0.13) };
  const steel = iron.clone().lerp(new THREE.Color(FRONTAGE.silver), 0.56);
  const matrix = new THREE.Matrix4(), scale = new THREE.Vector3();
  let quay, finial, shaft;
  return section => {
    const group = new THREE.Group();
    group.name = `Waterside railings: ${section}`;
    function add(geometry, points, name, compact = true) {
      const mesh = new THREE.InstancedMesh(geometry, walkMetal(), points.length);
      mesh.name = name;
      mesh.castShadow = mesh.receiveShadow = true;
      if (!compact) mesh.userData.lodLimit = false;
      points.forEach(([x, z, turn, stretch = 1], i) => {
        matrix.makeRotationY(turn).scale(scale.set(stretch, 1, 1)).setPosition(x, STREET, z);
        mesh.setMatrixAt(i, matrix);
      });
      group.add(mesh);
    }
    const granby = section === 'granby';
    const sites = granby ? granbyRails(shadows, colliders) : (quay ??= quayRails(shadows, colliders));
    if (section === 'marine') {
      add(marinePost(metal, steel), sites.uprights, 'Marine posts');
      add(marineRails(metal, steel), sites.rods, 'Marine rails and timber grips', false);
    } else if (section === 'landing') {
      add(chainPost(metal, steel), sites.pins, 'Landing stanchions');
      add(marketChain(metal), sites.chains, 'Landing chains', false);
      add(cappedPile(metal, steel), sites.piles, 'Capped timber piles');
    } else {
      add(finial ??= post(metal, true), sites.ends, granby ? 'Waterside railing finials' : 'Marina finials');
      add(shaft ??= post(metal, false), sites.posts, granby ? 'Turned railing posts' : 'Quay stanchions');
      add(panel(metal, granby ? bowedPattern : wavePattern), sites.panels,
        granby ? 'Bowed braces and round handrails' : 'Waterside wave railings');
      if (!granby) add(panel(metal, fanPattern), sites.fans, 'Waterside fanlight railings');
    }
    return { group };
  };
}
