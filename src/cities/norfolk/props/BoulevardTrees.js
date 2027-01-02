import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FRONTAGE, avenueLeafTips, flagColors, lampBrass, leafTints, walkMetal } from '../materials.js';
import { Parts, casting as castBlock } from '../landmarks/parts.js';
import { casting, indexedCasting } from './Casting.js';
import { tinted, tuft } from './MonticelloPlanters.js';
import { treeRow } from './TreeRow.js';
import { indexStaticTriangles } from '../../shared/StaticTriangles.js';

// A fluted leader opens into a vase above the walk. Stagger the
// laterals up the stem so the sky shows through between the forks.
function boulevardTree(limb, cluster, underBranch, shoot) {
  limb(14, [[0, 0, 0, 0.164], [0, 0.11, 0, 0.154], [-0.009, 0.32, 0.014, 0.14], [0.014, 0.56, 0, 0.142],
    [-0.012, 1.26, 0.021, 0.139], [-0.022, 1.54, 0.025, 0.153], [0.008, 1.77, 0.012, 0.135],
    [0.026, 2.16, 0, 0.128], [0.009, 2.38, -0.016, 0.142], [0.031, 2.65, -0.016, 0.123],
    [0, 2.92, 0, 0.124], [0, 3.18, 0, 0.146],
    [0, 4.12, 0, 0.112], [-0.21, 5.24, 0.15, 0.068], [0.32, 6.86, 0.04, 0.028]]);
  // Follow the flutes into staggered root shoulders. The toes die
  // into the dark bed inside even the small crossing collars.
  for (let i = 0; i < 5; i++) {
    const height = 0.44 + 0.15 * Math.cos(i * 2.4);
    limb(5, [[0.135, -0.026, 0, 0.031], [0.13, 0.085, 0, 0.038],
      [0.123, 0.21, 0.009, 0.042], [0.092, height, 0.024, 0.032]], i * Math.PI * 0.4);
  }
  // Raised lips of old pruning cuts taper back into the leader. The
  // instance rotation puts them on different sides along the walk.
  for (const [x, y, side] of [[-0.022, 1.54, -1], [0.009, 2.38, 1]]) {
    for (const sign of [-1, 1]) {
      const point = (r, h, w, size) => [x + side * r, y + h, sign * w - 0.022 * side, size];
      limb(6, [point(0.07, -0.32, 0, 0.032), point(0.136, -0.12, 0.028, 0.044),
        point(0.134, 0.024, 0.052, 0.026), point(0.143, 0.138, 0.032, 0.026),
        point(0.045, 0.23, 0, 0.019)]);
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, y = 3.18 + i * 0.21;
    const elbow = [0.71 + 0.16 * Math.sin(a), y + 0.81, -0.14];
    const r = 2.13 + 0.29 * Math.sin(3 * a);
    const reach = r + 0.91 + 0.17 * Math.sin(a), h = y + 1.59 - 0.22 * Math.cos(a);
    const joint = [r - 0.38, h - 0.27, 0.32];
    limb(6, [[0, y, 0, 0.118], [0.18, y + 0.21, 0.04, 0.097],
      [0.37, y + 0.53, -0.05, 0.082], [...elbow, 0.075],
      [...joint, 0.055], [r, h + 0.54, 0.18, 0.021]], a);
    // A lateral bends out under the crown, splitting into a low spray
    // and an ascending tip. Let the light through between the two.
    const fork = [r + 0.22, h + 0.04, 0.37];
    const tip = [reach + 0.26, h - 0.15, 0.97];
    limb(4, [[...joint, 0.048], [...fork, 0.035], [reach, h, 0.61, 0.019], [...tip, 0.009]], a);
    limb(3, [[...fork, 0.029], [reach, h + 0.29, 0, 0.019], [reach + 0.38, h + 0.52, -0.16, 0.011]], a);
    limb(4, [[...elbow, 0.058], [1.18, y + 1.47, -0.91, 0.034], [1.84, y + 1.94, -1.53, 0.013]], a);
    limb(4, [[1.18, y + 1.47, -0.91, 0.028], [1.42, y + 2.26, -0.76, 0.012]], a);
    // Open fans on alternate boughs break up the underside of the
    // crown. Use the same bend for the twig tips, leaves and shade.
    if (i % 2 === 0) {
      const bend = [1.48, y + 1.29, -0.49];
      const low = [2.05, y + 1.36, -0.94];
      const outer = [2.66, y + 1.53 + 0.15 * Math.sin(a), -0.62];
      limb(4, [[...elbow, 0.049], [...bend, 0.033], [...low, 0.012]], a);
      limb(3, [[...bend, 0.027], [2.19, y + 1.63, -0.41, 0.019], [...outer, 0.009]], a);
      cluster(...low, 0.43, 0.29, a, true);
      cluster(...outer, 0.38, 0.28, a, true);
      shoot(limb, a, low, [1.73, low[1] - 0.23, -1.57]);
      shoot(limb, a, outer, [3.11, outer[1] - 0.19, -1.08]);
      underBranch(a, low[0], low[2], outer[0], outer[2]);
      underBranch(a, r, 0.18, tip[0], tip[2]);
    } else {
      // On the intervening boughs let a slender fork sweep under the
      // leaves. Keep its tips above the low point of the existing crown.
      const crook = [1.33, y + 1.12, 0.59];
      const spray = [1.76, y + 1.27, 1.15];
      limb(4, [[...elbow, 0.045], [...crook, 0.031], [...spray, 0.014]], a);
      shoot(limb, a, crook, [1.39, y + 1.04, 1.29]);
      shoot(limb, a, spray, [2.29, y + 1.21, 1.46]);
      shoot(limb, a, spray, [1.63, y + 1.43, 1.79]);
      cluster(...spray, 0.31, 0.22, a, true);
      underBranch(a, spray[0], spray[2], tip[0], tip[2]);
    }
    // Let individual leaves hang below the outer clusters. The paired
    // tips open in opposite directions around a common branchlet.
    const twig = [reach - 0.32, h - 0.24, 0.11];
    const tail = [reach + 0.19, h - 0.39, -0.32];
    limb(4, [[...fork, 0.024], [...twig, 0.018], [...tail, 0.008]], a);
    shoot(limb, a, twig, [reach - 0.52, h - 0.39, -0.63]);
    shoot(limb, a, tail, [reach + 0.59, h - 0.28 + 0.13 * Math.sin(a), -0.89]);
    shoot(limb, a, tip, [reach + 0.52, h - 0.32, 1.49]);
    cluster(...tail, 0.23, 0.15, a, true);
    cluster(r, h + 0.83, 0.18, 1.27, 1.28, a);
    cluster(1.42, y + 2.39, -0.76, 1.19, 1.16, a);
    cluster(1.84, y + 2.02, -1.53, 0.89, 0.73, a, true);
    cluster(reach - 0.14, h + 0.2, 0.53, 0.79, 0.62, a, true);
    cluster(...tip, 0.38, 0.27, a, true);
    cluster(reach + 0.38, h + 0.54, -0.16, 0.62, 0.53, a, true);
  }
  for (let i = 0; i < 3; i++) cluster(0.72, 6.54 + i * 0.21, 0, 1.57, 1.49, 2.09 * i);
}

const { slate, tires, bronze, windows, cornice, precast, patina } = FRONTAGE;

// The wide grates have a planting pocket between each pair of
// principal ribs. Stagger the leaf fans and put the pale blooms
// in opposite bays. The outer run of drainage slots stays open.
const bedY = 0.013, bayAngle = Math.PI / 4;
// Alternate long and short fans around the guard. The same reach
// locates the edge of their shade on the outer bank of slots.
const fanReach = i => (i % 2 ? 0.206 : 0.294) + 0.018 * Math.sin(i * 2.4);
const fanRoot = 0.405;

// Long folded blades rise behind the low tufts, then arch sideways
// over the spines. Vary the length and lean across each fan.
function leafFan(plants, angle, seed) {
  for (let j = -3; j <= 3; j++) {
    const broad = Math.abs(j) <= 1;
    const lean = j * 0.48 + 0.12 * Math.sin(seed);
    const reach = broad ? fanReach(seed) - 0.032 * Math.abs(j) : 0.19 + 0.028 * Math.cos(seed + j);
    const rise = (broad ? 0.16 + 0.052 * Math.abs(j) : 0.43 - 0.062 * Math.abs(j))
      + 0.029 * Math.sin(seed + 2 * j);
    const tint = new THREE.Color(leafTints[(seed + j + 3) % leafTints.length]);
    const blade = new THREE.PlaneGeometry(2, 1, 2, 4);
    const p = blade.attributes.position, colors = [];
    for (let k = 0; k < p.count; k++) {
      const t = p.getY(k) + 0.5, side = p.getX(k);
      // The broad leaves fold over the cast lip, with rolled edges
      // and a pale centre rib. Narrow upright blades frame the flowers.
      const fold = Math.sin(t * Math.PI);
      const w = (broad ? 0.044 : 0.018) * (0.04 + fold) * side;
      // Stagger the folds and twist each blade as it falls back
      // towards the grate. Keep the longest tips inside the rim.
      const d = reach * t * (broad ? 0.68 + 0.32 * t : 0.32 + 0.68 * t);
      const twist = lean + (broad ? 0.14 : 0.43) * t * Math.sin(seed + j);
      const ridge = broad ? 0.022 : 0.011;
      const h = rise * t * (3.35 - 3 * t) + fold * (side ? 0.24 * w : ridge);
      p.setXYZ(k, d * Math.sin(twist) + w * Math.cos(twist), h, d * Math.cos(twist) - w * Math.sin(twist));
      const light = (side ? 1 : 1.42) * (0.23 + 1.08 * Math.sin(2.4 * t));
      colors.push(tint.r * light, tint.g * light, tint.b * light);
    }
    blade.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    blade.computeVertexNormals();
    plants.add(blade.toNonIndexed().translate(0, 0, fanRoot), 0, 0, 0, angle);
  }
}

function underplanting() {
  const plants = new Parts();
  for (let i = 0; i < 8; i++) {
    const angle = (i + 0.5) * bayAngle;
    const r = 0.474 + 0.009 * Math.sin(i * 2.4);
    const size = 0.142 + 0.018 * Math.cos(i * 2.21);
    leafFan(plants, angle, i);
    const bloom = i % 2 ? null : flagColors[i % 4 ? 3 : 4];
    tuft(plants, r * Math.sin(angle), 0, r * Math.cos(angle), size, i * 2.7, bloom);
  }
  return mergeGeometries(plants.list).scale(1, 1.22, 1).translate(0, bedY, 0);
}

// Each octant starts with a broad spine. Flare the paired ribs into
// the hoops, leaving a narrower throat at either end of the slot.
// The open lawn pits sit above the slightly crowned mulch.
function ribs(parts, inner, outer, count, lift = 0) {
  const pitch = Math.PI * 2 / count;
  const inset = Math.min(0.018, (outer - inner) * 0.3);
  const radii = [inner, inner + inset, outer - inset, outer];
  const section = (width, crest) => {
    const rib = new THREE.PlaneGeometry(2, 1, 3, 3);
    const p = rib.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const row = Math.floor(j / 4), u = p.getX(j);
      const end = row === 0 || row === 3;
      const half = end ? 0.48 : width;
      const edge = Math.abs(u) > 0.5;
      const angle = Math.sign(u) * pitch * (half - (edge ? 0 : 0.075));
      const y = edge ? 0.007 : crest + 0.004 * u;
      p.setXYZ(j, radii[row] * Math.sin(angle), y + lift, radii[row] * Math.cos(angle));
    }
    const faces = rib.toNonIndexed();
    faces.computeVertexNormals();
    return faces;
  };
  const spine = section(0.415, 0.028), wide = section(0.335, 0.023), slim = section(0.29, 0.023);
  const perBay = count / 8;
  for (let i = 0; i < count; i++) {
    const k = i % perBay;
    const rib = k === 0 ? spine : k % 2 ? slim : wide;
    const tint = k === 0 ? FRONTAGE.silver : k % 2 ? windows[1] : windows[3];
    parts.push([rib.clone().rotateY(i * pitch), tint]);
  }
  if (count === 24) return;
  // A concentric tie divides the long slots. Its narrow crest falls
  // below the eight spines, so each fan stays legible from the walk.
  const mid = (inner + outer) / 2;
  const tie = [[-0.016, 0.013], [-0.01, 0.025], [0.007, 0.028], [0.014, 0.014]];
  parts.push([new THREE.LatheGeometry(tie.map(([d, y]) => new THREE.Vector2(mid - d, y + lift)), count), patina]);
}

// A pair of curled iron leaves frames an open lozenge. Their toes
// meet the hoop and the tips join under the brass pin at the top
// of the arch. Use the short, shallow section on crossing guards.
function guardLeaves(parts, turn, low) {
  const foot = low ? 0.069 : 0.292, pin = low ? 0.428 : 0.775;
  const radius = low ? 0.211 : 0.253;
  const spread = low ? 0.029 : 0.045;
  for (const side of [-1, 1]) {
    const leaf = new THREE.CylinderGeometry(1, 1, 1, 3, 4, true);
    const p = leaf.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const t = p.getY(j) + 0.5;
      const bow = Math.sin(Math.PI * t);
      const x = side * spread * (0.12 + bow * (1.18 - 0.65 * t));
      const width = spread * (0.12 + 0.19 * bow);
      // Sweep a triangular ridge on the same radius as the hoop.
      const angle = (x + p.getX(j) * width) / radius;
      const r = radius + (low ? 0.002 : 0.017) * bow + p.getZ(j) * (low ? 0.005 : 0.009);
      p.setXYZ(j, r * Math.sin(angle), foot + (pin - foot) * t, r * Math.cos(angle));
    }
    const faces = leaf.toNonIndexed();
    faces.computeVertexNormals();
    parts.push([faces.rotateY(turn), patina]);
  }
}

// The four hold-downs bridge the iron hoop and the pale stone keys.
// Shorten the toes at crossings to leave the narrow slots open.
function holdDowns(parts, rim, scale, brass, lift = 0) {
  const plate = castBlock([
    [0.012, 0.13, 0.162, 0, -0.012],
    [0.032, 0.13, 0.162, 0, -0.012],
    [0.038, 0.108, 0.14, 0, -0.012],
  ], 0.032);
  // Recess the pin just below the shoulder of the octagonal boss.
  const boss = new THREE.LatheGeometry([
    [0.043, 0.038], [0.035, 0.046], [0.026, 0.046], [0.024, 0.038],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 8).translate(0, 0, -0.012);
  const pin = new THREE.CylinderGeometry(0.018, 0.022, 0.006, 6).translate(0, 0.041, -0.012);
  for (const [g, tint] of [[plate, slate], [boss, patina], [pin, brass]]) {
    g.scale(scale, 1, scale).translate(0, lift, rim);
    for (let i = 0; i < 4; i++) parts.push([g.clone().rotateY(i * Math.PI / 2), tint]);
  }
}

// Cut each end down to the joint bed, keeping the outer bevel
// continuous around the well and the broad upper face flat.
function copingStone(radius, rim, step) {
  const arc = step - 0.012 / radius, bevel = 0.009 / radius;
  const profile = [[radius, 0.002], [radius - 0.019, 0.021],
    [rim + 0.007, 0.021], [rim - 0.006, 0.008]];
  const angles = [0, bevel, arc / 3, 2 * arc / 3, arc - bevel, arc];
  const stone = new THREE.PlaneGeometry(1, 1, profile.length - 1, angles.length - 1);
  const p = stone.attributes.position;
  for (const [i, angle] of angles.entries()) {
    const a = angle - arc / 2;
    const end = i === 0 || i === angles.length - 1;
    for (const [j, [r, y]] of profile.entries()) {
      p.setXYZ(i * profile.length + j, r * Math.sin(a), end ? Math.min(y, 0.009) : y, r * Math.cos(a));
    }
  }
  const faces = stone.toNonIndexed();
  faces.computeVertexNormals();
  return faces;
}

// The outer stone course sits flush against the paving. Stop the
// raised ironwork at the edge of the trunk collider.
function treeWell(radius, rim, scale) {
  const brass = lampBrass().color, parts = [];
  const large = radius > 0.6, guarded = radius > 0.34;
  const joints = large ? 16 : 8;
  const n = large ? 32 : 24;
  const ring = (a, b, y, tint, start = 0, arc = Math.PI * 2, sides = n) => parts.push([
    new THREE.RingGeometry(a, b, sides, 1, start, arc).rotateX(-Math.PI / 2).translate(0, y, 0), tint,
  ]);
  const profile = (points, tint, sides = 16) => parts.push([
    new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), sides), tint,
  ]);
  parts.push([new THREE.CircleGeometry(radius - 0.005, n).rotateX(-Math.PI / 2).translate(0, 0.007, 0), tires]);
  // Four pale keys line up with the street and the principal ribs.
  // Drop the outer bevel to the paving, leaving the dark bed exposed
  // only in the narrow joints between the stones.
  const step = Math.PI * 2 / joints;
  const stone = copingStone(radius, rim, step);
  for (let i = 0; i < joints; i++) {
    const tone = i % (joints / 4) === 0 ? FRONTAGE.lintel : i % 2 ? cornice : precast;
    parts.push([stone.clone().rotateY(i * step), tone]);
  }
  const lip = guarded ? 0.047 : 0.019;
  ring(rim - lip, rim, 0.022, slate);
  ring(rim - lip * 0.68, rim - lip * 0.4, 0.024, brass);
  holdDowns(parts, rim, scale, brass);
  if (guarded) {
    if (large) {
      // A recessed soil bed replaces the inner slots. Return the
      // cast lip down to the soil and leave the eight spines intact.
      ring(0.32, 0.54, bedY, bronze);
      profile([[0.551, 0.027], [0.524, 0.022], [0.524, bedY]], slate);
      ribs(parts, 0.573, rim - 0.044, 64);
      ring(0.533, 0.578, 0.027, windows[0]);
      ring(0.548, 0.561, 0.029, brass);
    } else ribs(parts, 0.319, rim - 0.044, 32);
    // Split the casting into eight fans. Taper the raised spines
    // into the sockets at one end and the machined rim at the other.
    for (let i = 0; i < 8; i++) {
      const spine = new THREE.PlaneGeometry(1, 1, 2, 1);
      const p = spine.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const u = p.getX(j), t = 0.5 - p.getY(j);
        p.setXYZ(j, u * (0.061 - 0.029 * t), u ? 0.018 : 0.037,
          0.315 + (rim - lip - 0.315) * t);
      }
      spine.computeVertexNormals();
      parts.push([spine.rotateY(i * Math.PI / 4), windows[3]]);
    }
    // Eight splayed standards with narrow shoulders, a rolled hand
    // rail and two lighter bands. The widest lip fits the trunk box.
    profile([[0.326, 0.012], [0.326, 0.055]], slate);
    profile([[0.327, 0.036], [0.327, 0.052]], brass);
    profile([[0.326, 0.055], [0.299, 0.105], [0.239, 0.105]], windows[1]);
    profile([[0.239, 0.105], [0.239, 0.01]], slate);
    // A rolled bead follows the slope of the sill under the shoes.
    profile([[0.298, 0.091], [0.313, 0.1]], slate);
    profile([[0.313, 0.1], [0.314, 0.107], [0.311, 0.113]], brass);
    profile([[0.311, 0.113], [0.298, 0.118], [0.292, 0.105]], slate);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      // A tapered shoe seats each upright in the sill, with the outer
      // face and fixing both inside the existing guard clearance.
      parts.push([new THREE.CylinderGeometry(0.047, 0.066, 0.064, 8, 1, true)
        .translate(0, 0.133, 0.258).rotateY(a), windows[3]]);
      parts.push([new THREE.CylinderGeometry(0.046, 0.052, 0.018, 8)
        .translate(0, 0.166, 0.258).rotateY(a), brass]);
      parts.push([new THREE.CylinderGeometry(0.016, 0.021, 0.018, 6).rotateX(Math.PI / 2)
        .translate(0, 0.129, 0.314).rotateY(a), bronze]);
      const g = new THREE.BoxGeometry(1, 1, 0.038, 1, 3, 1);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const k = Math.round(3 * (p.getY(j) + 0.5));
        const width = [0.084, 0.036, 0.036, 0.09][k];
        p.setX(j, p.getX(j) * width);
        p.setY(j, [0.092, 0.29, 0.79, 0.98][k]);
        p.setZ(j, p.getZ(j) + [0.272, 0.246, 0.246, 0.284][k]);
      }
      g.computeVertexNormals();
      parts.push([g.rotateY(a), slate]);
      // Leave a dark border around the enamel on each upright.
      parts.push([new THREE.PlaneGeometry(0.021, 0.45)
        .translate(0, 0.534, 0.268).rotateY(a), windows[3]]);
      // Fold a pair of stays into a pointed arch between successive
      // uprights. The upper joint is pinned through the shoulder band.
      const bay = a + Math.PI / 8;
      for (const side of [-1, 1]) {
        const stay = new THREE.CylinderGeometry(0.017, 0.02, 1, 3, 2, true);
        const pos = stay.attributes.position;
        for (let j = 0; j < pos.count; j++) {
          const k = Math.round(2 * (pos.getY(j) + 0.5));
          pos.setXYZ(j, pos.getX(j) + side * [0.068, 0.063, 0.008][k],
            [0.30, 0.58, 0.77][k], pos.getZ(j) + 0.246);
        }
        stay.computeVertexNormals();
        parts.push([stay.rotateY(bay), windows[2]]);
      }
      guardLeaves(parts, bay, false);
      parts.push([new THREE.OctahedronGeometry(0.031).scale(1, 1.42, 0.6)
        .translate(0, 0.783, 0.279).rotateY(bay), brass]);
      // Seat each cap on the flat of the rail, between the two rolls.
      parts.push([new THREE.CylinderGeometry(0.018, 0.022, 0.014, 8)
        .translate(0, 1.053, 0.274).rotateY(a), brass]);
      parts.push([new THREE.CircleGeometry(0.014, 6).translate(0, 0.785, 0.282).rotateY(a), brass]);
    }
    for (const y of [0.26, 0.76]) {
      profile([[0.23, y], [0.28, y], [0.28, y + 0.035], [0.265, y + 0.048],
        [0.23, y + 0.048], [0.23, y]], slate);
      profile([[0.28, y + 0.006], [0.284, y + 0.01], [0.28, y + 0.019]], brass);
    }
    // Close the underside of the rolled rail over the flared posts.
    profile([[0.239, 0.945], [0.29, 0.945], [0.319, 0.979], [0.319, 1.026]], slate);
    profile([[0.32, 0.993], [0.32, 1.013]], brass);
    profile([[0.319, 1.026], [0.307, 1.043], [0.297, 1.048], [0.251, 1.048]], windows[3]);
    profile([[0.251, 1.048], [0.239, 1.037], [0.232, 1.017], [0.232, 0.97], [0.239, 0.945]], slate);
    profile([[0.232, 1.016], [0.229, 1.01], [0.232, 0.998]], brass);
  } else {
    // At crossings keep the ironwork below knee height and inside
    // the trunk clearance. The flared foot meets the grate ribs.
    ribs(parts, 0.222, rim - lip, 24);
    profile([[0.228, 0.009], [0.228, 0.027], [0.219, 0.041], [0.219, 0.068],
      [0.214, 0.076], [0.202, 0.076], [0.202, 0.008]], bronze, 32);
    profile([[0.2195, 0.047], [0.2195, 0.058]], brass, 32);
    // Split each foot into two curved stays. Wrap them around the
    // trunk so the chords never cut across the fluted bark.
    const stations = [
      // height, angular offset from foot, half-width in radians
      [0.07, 0.068, 0.068], [0.13, 0.064, 0.045], [0.29, 0.12, 0.04],
      [0.39, 0.24, 0.044], [0.44, 0.33, 0.062],
    ];
    for (let i = 0; i < 8; i++) {
      const turn = i * bayAngle;
      // Seat the paired stays in flared sockets over the main ribs.
      // Keep the full profile within the existing lip at crossings.
      parts.push([new THREE.CylinderGeometry(0.019, 0.032, 0.063, 8)
        .scale(1, 1, 0.31).translate(0, 0.096, 0.21).rotateY(turn), slate]);
      parts.push([new THREE.CylinderGeometry(0.023, 0.026, 0.012, 8)
        .scale(1, 1, 0.38).translate(0, 0.121, 0.21).rotateY(turn), brass]);
      for (const side of [-1, 1]) {
        const stay = new THREE.BoxGeometry(2, 1, 0.012, 1, stations.length - 1, 1);
        const pos = stay.attributes.position;
        for (let j = 0; j < pos.count; j++) {
          const [y, angle, width] = stations[Math.round((pos.getY(j) + 0.5) * (stations.length - 1))];
          const a = turn + side * angle + pos.getX(j) * width;
          const r = 0.21 + pos.getZ(j);
          pos.setXYZ(j, r * Math.sin(a), y, r * Math.cos(a));
        }
        stay.computeVertexNormals();
        parts.push([stay, patina]);
      }
      const bay = turn + bayAngle / 2;
      guardLeaves(parts, bay, true);
      parts.push([new THREE.OctahedronGeometry(0.018).scale(1, 1.55, 0.5)
        .translate(0, 0.428, 0.211).rotateY(bay), brass]);
    }
    profile([[0.202, 0.432], [0.218, 0.432], [0.219, 0.462], [0.214, 0.474],
      [0.205, 0.474], [0.202, 0.467], [0.202, 0.432]], slate, 32);
    profile([[0.2195, 0.445], [0.2195, 0.456]], brass, 32);
  }
  return casting(parts);
}

// Soft lobes at each socket fade across the grating. Keep the
// darkest contour inside the cast foot so the outer slots stay legible.
function contour(r, flare) {
  return Array.from({ length: 32 }, (_, i) => {
    const a = i * Math.PI / 16, d = r + flare * Math.max(0, Math.cos(8 * a));
    return [d * Math.cos(a), d * Math.sin(a)];
  });
}
const crossingShade = [
  [contour(0.214, 0), 0.72], [contour(0.229, 0.006), 0.55],
  [contour(0.244, 0.026), 0.24], [contour(0.267, 0.033), 0],
];
const guardShade = [
  [contour(0.309, 0), 0.69], [contour(0.327, 0.008), 0.53],
  [contour(0.348, 0.047), 0.28], [contour(0.425, 0.064), 0],
];

// Follow each fan out over the slots. Start between the spines,
// winding back towards the previous bay to face the paving upward.
function fanContour(reach, fade = 0) {
  return Array.from({ length: 32 }, (_, i) => {
    const bay = 8 - i / 4;
    const angle = (bay + 0.5) * bayAngle;
    const lobe = Math.cos(Math.PI * bay) ** 2;
    const length = THREE.MathUtils.lerp(0.1, fanReach(Math.round(bay) % 8), lobe);
    const r = fanRoot + reach * length + fade;
    return [r * Math.sin(angle), r * Math.cos(angle)];
  });
}
const bedShade = [
  [fanContour(0, -0.096), 0.69], [fanContour(0), 0.39],
  [fanContour(0.53), 0.48], [fanContour(0.91), 0.26], [fanContour(1, 0.065), 0],
];

// The outer edge of the casting throws a tight shadow onto the
// bevel. Keep the middle open so the slots retain their highlights.
function rimShade(rim, scale) {
  // Fan out over the stone only at the four clips. Space the extra
  // samples by distance so the toes cast the same tight edge at
  // every well size.
  const shoulder = 0.064 * scale / rim;
  const quarter = [[0, 0.068], [shoulder, 0.045], [1.65 * shoulder, 0],
    [Math.PI / 8, 0], [Math.PI / 4, 0], [3 * Math.PI / 8, 0],
    [Math.PI / 2 - 1.65 * shoulder, 0], [Math.PI / 2 - shoulder, 0.045]];
  const seam = offset => Array.from({ length: 4 }, (_, i) => quarter.map(([angle, toe]) => {
    const a = i * Math.PI / 2 + angle;
    const r = rim + offset + toe * scale;
    return [r * Math.cos(a), r * Math.sin(a)];
  })).flat();
  return [[seam(-0.016), 0], [seam(0), 0.46], [seam(0.026), 0.16], [seam(0.06), 0]];
}

const guardFalloff = [[0.24, 0.31], [0.33, 0.18], [0.47, 0]].map(([r, alpha]) => [
  contour(r, 0).map(([x, z]) => [x, 0.72 * z]), alpha,
]);

// Clipped square header course around the large round wells. Project
// each joint onto the circle so the keys line up with the iron ribs.
function apronEdge(angle) {
  const x = Math.cos(angle), z = Math.sin(angle);
  const a = Math.abs(x), b = Math.abs(z);
  const r = Math.min(1.1 / Math.max(a, b), 1.8 / (a + b));
  return [x * r, z * r];
}

const corner = Math.atan2(0.7, 1.1);
const outline = Array.from({ length: 8 }, (_, i) =>
  apronEdge(Math.floor(i / 2) * Math.PI / 2 + (i % 2 ? corner : -corner)));
const edge = scale => outline.map(([u, v]) => [u * scale, v * scale]);
const apronShade = [[edge(0.98), 0.27], [outline, 0.23], [edge(1.055), 0]];

function brickApron() {
  // One shallow bed shows through the joints beneath all the headers.
  const bed = new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z))));
  const parts = [[bed.rotateX(-Math.PI / 2).translate(0, 0.004, 0), slate]];
  // Split each quadrant at the actual chamfer corners, then fill the
  // long and short sides with tapered headers and a pale centre key.
  for (let i = 0; i < 8; i++) {
    const half = i % 2 ? Math.PI / 4 - corner : corner;
    const count = i % 2 ? 5 : 11;
    const start = i * Math.PI / 4 - half, step = 2 * half / count;
    for (let j = 0; j < count; j++) {
      const key = j === (count - 1) / 2;
      const tone = key ? (i % 2 ? precast : FRONTAGE.lintel) : FRONTAGE.brick[(j + i) % 3];
      const a = start + step * j, gap = 0.005;
      const g = new THREE.PlaneGeometry(1, 1, 1, 2);
      const p = g.attributes.position;
      for (const [side, angle] of [[0, a + step - gap], [1, a + gap]]) {
        const [x, z] = apronEdge(angle);
        const r = Math.hypot(x, z);
        p.setXYZ(side, x * 0.938 / r, 0.013, z * 0.938 / r);
        p.setXYZ(side + 2, x * (1 - 0.021 / r), 0.013, z * (1 - 0.021 / r));
        p.setXYZ(side + 4, x, 0.004, z);
      }
      g.computeVertexNormals();
      parts.push([g, tone]);
    }
  }
  return casting(parts);
}

// The city photo of the station shows a straight leader and tiers of
// slender laterals above clear trunks. Keep the mature vase-shaped
// crowns on the paved walks and the lighter habit along the grass.
function vergeTree(limb, cluster, underBranch, shoot) {
  limb(12, [[0, 0, 0, 0.194], [0, 0.16, 0, 0.147], [0.012, 0.52, 0, 0.114],
    [-0.018, 1.48, 0.027, 0.108], [0.014, 2.41, 0, 0.099], [0, 3.42, 0, 0.093],
    [0, 4.63, 0, 0.076], [0.046, 5.86, 0, 0.056], [0, 7.06, 0.028, 0.04], [0.13, 8.26, 0, 0.009]]);
  // Splay the buttresses into the soil. Even the longest toe ends
  // inside the smaller of the two openings at the station.
  for (let i = 0; i < 6; i++) {
    const reach = 0.384 + 0.077 * Math.cos(i * 2.4);
    limb(7, [[reach, -0.019, 0.049, 0.022], [reach * 0.79, 0.023, 0.019, 0.035],
      [0.213, 0.063, 0.017, 0.059], [0.115, 0.181, 0, 0.066],
      [0.074, 0.32 + 0.16 * Math.sin(i * 2.4) + reach * 0.25, -0.014, 0.035]], i * Math.PI / 3);
  }
  for (let i = 0; i < 13; i++) {
    const turn = i * 2.4, y = 3.38 + 0.278 * i;
    const reach = 2.43 - 0.105 * i + 0.26 * Math.sin(turn);
    const elbow = [reach * 0.39, y + 0.48, 0.09];
    const fork = [reach * 0.78, y + 0.69, -0.13];
    const tip = [reach, y + 0.94, 0.11];
    limb(6, [[0, y, 0, 0.064 - i * 0.0026], [0.19, y + 0.18, 0, 0.048],
      [...elbow, 0.036], [...fork, 0.022], [...tip, 0.009]], turn);
    const side = i % 2 ? 1 : -1;
    const spur = [reach * 0.72, y + 1.04, side * 0.75];
    limb(4, [[...elbow, 0.032], [reach * 0.56, y + 0.76, side * 0.41, 0.021], [...spur, 0.009]], turn);
    cluster(...spur, 0.81, 0.74, turn);
    cluster(...tip, 0.74, 0.58, turn, true);
    cluster(reach * 0.43, y + 1.29, 0, 1.06, 0.91, turn);
    // Fork back across the leader's open side on the middle tiers.
    // Keep the outline broken above the long, clear lower branches.
    if (i >= 4 && i <= 10) {
      const bend = [reach * 0.91, y + 0.9, -side * 0.62];
      const spray = [reach + 0.18, y + 1.12, -side * 1.02];
      limb(4, [[...fork, 0.022], [...bend, 0.016], [...spray, 0.008]], turn);
      cluster(...spray, 0.42, 0.32, turn, true);
      shoot(limb, turn, bend, [reach + 0.48, y + 0.88, -side * 0.82]);
      shoot(limb, turn, spray, [reach + 0.35, y + 1.41, -side * 1.35]);
    }
    // Open the lowest forks under the canopy. Only the fine sprays
    // reach out over the pavement, with matching patches of shade.
    if (i < 6) {
      const fan = [reach + 0.17, y + 0.64, -0.52];
      limb(4, [[...fork, 0.021], [...fan, 0.008]], turn);
      shoot(limb, turn, fan, [reach + 0.59, y + 0.54, -0.87]);
      shoot(limb, turn, fan, [reach + 0.76, y + 0.77, -0.34]);
      shoot(limb, turn, tip, [reach + 0.52, y + 0.81, 0.66]);
      shoot(limb, turn, spur, [spur[0] + 0.37, y + 0.86, side * 1.39]);
      underBranch(turn, spur[0], spur[2], fan[0], fan[2]);
    }
  }
  cluster(0.04, 8.12, 0, 0.87, 0.99, 0);
}

// A shallow rolled edge and a low mound of bark mulch. Bake the
// fine grain and the shade under the root flare into the same mesh.
// The outer ring meets the station headers just above their joint bed.
function openWell(length = 1, width = 1) {
  const soil = new THREE.RingGeometry(0.055, 1, 64, 13).rotateX(-Math.PI / 2);
  const p = soil.attributes.position, colors = [];
  const mulch = new THREE.Color(FRONTAGE.hotelGlass[0]);
  // Keep the whole surface below the canopy shade at 28 mm.
  const height = r => 0.006 + 0.011 * (1 - r) ** 2 + 0.007 * Math.max(0, 1 - Math.abs(r - 0.9) * 10);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
    const grain = Math.sin(83 * x + 24 * z) * Math.cos(71 * z - 19 * x);
    const light = 0.85 - 0.58 * (1 - r) ** 2 + 0.36 * grain;
    colors.push(mulch.r * light, mulch.g * light, mulch.b * light);
    p.setY(i, height(r) + 0.002 * grain);
  }
  soil.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  soil.computeVertexNormals();

  // Shallow four-sided flakes break up the soil without adding a
  // second draw. Turn the whole bed independently of the branches.
  const parts = [soil.scale(length, 1, width)], tones = [bronze, FRONTAGE.hotelGlass[0], FRONTAGE.masonry[2]];
  const chip = new THREE.ConeGeometry(1, 1, 4, 1, true);
  // Space the flakes by bed area and keep their grain at the same
  // scale on the short axis of the narrow court openings.
  const count = Math.round(196 * length * width);
  const spread = width < 1 ? 0.59 : 0.76;
  for (let i = 0; i < count; i++) {
    const a = 2.4 * i, r = Math.sqrt(0.067 + spread * i / count);
    const piece = chip.clone().scale(0.014, 0.013, 0.041 + 0.018 * Math.sin(i * 1.76));
    piece.rotateY(3.7 * i + Math.cos(a)).translate(length * r * Math.cos(a), height(r) + 0.002, width * r * Math.sin(a));
    parts.push(tinted(piece, tones[i % 3]));
  }
  return mergeGeometries(parts);
}

// Group low fans at either end of the court wells.
// Their shaded feet and the folded blades share the same centres.
const courtLength = 1.14, courtRadius = 0.342; // half axes along and across the verge
const courtFans = [
  [-0.89, 0.036, 0.129], [-0.68, -0.072, 0.154], [-0.56, 0.115, 0.104],
  [0.61, -0.099, 0.12], [0.73, 0.054, 0.163], [0.93, -0.038, 0.098],
];

// Split the side grates about the root flare, leaving both tips
// open for planting. All four panels share the well's instance.
function courtGrate() {
  const parts = [];
  const outside = x => (courtRadius - 0.032) * Math.sqrt(1 - (x / (courtLength - 0.032)) ** 2);
  const inside = x => 0.266 - 0.3 * x * x;
  for (const side of [-1, 1]) {
    const panel = (g, tone) => {
      parts.push([g, tone], [g.clone().rotateY(Math.PI), tone]);
    };
    // Bend the rails and the dark recess together at each rib.
    const rail = (inner, outer, base, top, tone) => {
      const g = new THREE.BoxGeometry(0.32, top - base, 1, 8).translate(0.454, 0, 0);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        p.setXYZ(i, x, p.getY(i) + (base + top) / 2,
          side * (side * p.getZ(i) > 0 ? outer(x) : inner(x)));
      }
      g.computeVertexNormals();
      panel(g, tone);
    };
    rail(inside, outside, 0.009, 0.021, tires);
    rail(inside, x => inside(x) + 0.016, 0.015, 0.036, windows[2]);
    rail(x => outside(x) - 0.012, outside, 0.019, 0.033, slate);
    for (let j = -4; j <= 4; j++) {
      const x = 0.454 + j * 0.035, d = outside(x) - inside(x);
      const pin = Math.abs(j) === 4;
      const rib = new THREE.BoxGeometry(pin ? 0.04 : 0.019, 0.013, d - 0.018);
      const z = side * (inside(x) + d / 2);
      panel(rib.translate(x, 0.027, z), pin ? slate : windows[2]);
      if (pin) panel(new THREE.CylinderGeometry(0.009, 0.012, 0.005, 6)
        .translate(x, 0.035, z), patina);
    }
  }
  return indexedCasting(parts);
}

function courtWell() {
  const parts = [openWell(courtLength, courtRadius), courtGrate()];
  // Fold a narrow dark edging down on both sides. Use a fixed
  // profile at the tips too, where scaling a circle stretches it.
  const section = [[0, 0.001, bronze], [0, 0.021, slate], [0.009, 0.027, windows[3]],
    [0.026, 0.027, windows[2]], [0.038, 0.017, bronze], [0.038, 0.004, tires]];
  const lip = new THREE.PlaneGeometry(1, 1, 64, section.length - 1);
  const colors = [], p = lip.attributes.position;
  for (const [row, [inset, y, tone]] of section.entries()) {
    const tint = new THREE.Color(tone);
    for (let j = 0; j <= 64; j++) {
      const a = j * Math.PI / 32;
      p.setXYZ(row * 65 + j, (courtLength - inset) * Math.cos(a), y, (courtRadius - inset) * Math.sin(a));
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  lip.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  lip.computeVertexNormals();
  parts.push(lip);

  const fans = new Parts();
  for (const [i, [x, z, size]] of courtFans.entries()) {
    tuft(fans, x, bedY, z, size, i * 2.4, i === 1 ? flagColors[4] : null);
  }
  // Preserve the shared corners of the soil and rolled edge when
  // merging the flat-shaded leaves into this one instanced draw.
  for (const g of fans.list) {
    g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
    parts.push(g);
  }
  return mergeGeometries(parts);
}

// Leave the centre open to the root flare. Two low crescents of
// planting sit just inside the drainage ring, with a gap at each
// end along the row. Use the same centres for the contact shade.
const vergeFans = [0, Math.PI].flatMap(turn =>
  [-2, -1, 0, 1, 2].map(i => {
    const a = turn + i * 0.46 + 0.055 * Math.sin(turn + i * 2.4);
    const r = (i % 2 ? 0.544 : 0.592) + 0.024 * Math.cos(turn + i * 1.7);
    return [r * Math.sin(a), r * Math.cos(a), 0.161 - Math.abs(i) * 0.023];
  }));

// Normalised to the existing mulch disc. All of the casting, keys
// and plants share one instance per pit, inside the original rim.
function vergeGrate() {
  const parts = [], fans = new Parts();
  const hoop = (profile, color) => parts.push([
    new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 64), color,
  ]);
  hoop([[0.921, 0.008], [0.921, 0.017], [0.722, 0.017], [0.722, 0.005]], tires);
  ribs(parts, 0.76, 0.888, 64, 0.011);
  hoop([[0.764, 0.017], [0.764, 0.033], [0.753, 0.04], [0.731, 0.04],
    [0.721, 0.031], [0.721, 0.007]], slate);
  hoop([[0.913, 0.016], [0.913, 0.034], [0.893, 0.04], [0.883, 0.035], [0.883, 0.017]], windows[2]);
  holdDowns(parts, 0.91, 0.78, lampBrass().color, 0.011);
  const stone = copingStone(1, 0.91, Math.PI / 16);
  for (let i = 0; i < 32; i++) {
    const tone = i % 8 === 0 ? FRONTAGE.lintel : i % 2 ? cornice : precast;
    parts.push([stone.clone().rotateY(i * Math.PI / 16), tone]);
  }
  for (const [i, [u, v, size]] of vergeFans.entries()) {
    tuft(fans, u, 0.011, v, size, i * 2.4, i === 1 || i === 8 ? flagColors[4] : null);
  }
  return mergeGeometries([casting(parts), ...fans.list]);
}

// Share exact corners even at pavement level. The turned rims can
// still drop collapsed faces and share seam vertices at distance.
const pack = geometry => indexStaticTriangles(geometry, { wide: true });

export function vergeTrees(sites, groundAt, shadows) {
  const meshes = treeRow(sites, groundAt, shadows, 'Saint Pauls verge', vergeTree);
  const matrix = new THREE.Matrix4();
  const round = [], court = [], grates = [];
  const edge = d => contour(1, 0).map(([u, v]) => [u * (courtLength + d), v * (courtRadius + d)]);
  const lipShade = [[edge(-0.11), 0], [edge(-0.014), 0.4], [edge(0.085), 0]];
  sites.forEach(({ at: [x, z], boulevard: { radius, turn, narrow, gratedEdge } }, i) => {
    const y = groundAt(x, z);
    if (narrow) {
      matrix.makeRotationY(turn).setPosition(x, y, z);
      court.push(matrix.clone());
      shadows.patch(x, y, z, turn, lipShade, 0.024);
      for (const [u, v, size] of courtFans) {
        const foot = new THREE.Vector3(u, 0, v).applyMatrix4(matrix);
        shadows.disc(foot.x, y, foot.z, size * 0.35, size * 0.86, 0.62, 12, 0.023);
      }
    } else {
      matrix.makeRotationY(turn + i * 2.4).scale(new THREE.Vector3(radius, 1, radius)).setPosition(x, y, z);
      round.push(matrix.clone());
      if (gratedEdge) {
        // Turn alternate pockets by one bay, keeping the ribs on
        // the same axes independently of the mulch and trunk.
        const angle = turn + (grates.length % 2 ? bayAngle : 0);
        matrix.makeRotationY(angle).scale(new THREE.Vector3(radius, 1, radius)).setPosition(x, y, z);
        grates.push(matrix.clone());
        shadows.patch(x, y, z, angle, rimShade(0.91 * radius, 0.78 * radius), 0.032);
        const lip = r => contour(radius * r, 0);
        shadows.patch(x, y, z, angle, [[lip(0.63), 0], [lip(0.685), 0.25],
          [lip(0.72), 0.66], [lip(0.757), 0]], 0.023);
        for (const [u, v, size] of vergeFans) {
          const foot = new THREE.Vector3(u, 0, v).applyMatrix4(matrix);
          shadows.disc(foot.x, y, foot.z, size * 0.36, size * 0.91, 0.68, 10, 0.021);
        }
      }
    }
    // Follow the six root shoulders in the actual trunk frame, including
    // the narrower cross section of each instance. Fade at the soil lip.
    meshes[0].getMatrixAt(i, matrix);
    const root = (r, flare) => Array.from({ length: 36 }, (_, j) => {
      const a = j * Math.PI / 18, d = r + flare * Math.max(0, Math.cos(6 * a));
      const u = d * Math.cos(a), v = d * Math.sin(a), m = matrix.elements;
      return [m[0] * u + m[8] * v, m[2] * u + m[10] * v];
    });
    shadows.patch(x, y, z, 0, [[root(0.13, 0.018), 0.82], [root(0.19, 0.084), 0.52],
      [root(0.29, 0.106), 0.21], [root(0.39, 0.09), 0]], 0.025);
    if (gratedEdge) {
      shadows.patch(x, y, z, 0, [[contour(radius - 0.044, 0), 0], [contour(radius - 0.008, 0), 0.52],
        [contour(radius + 0.023, 0), 0.24], [contour(radius + 0.1, 0), 0]], 0.024);
    } else if (!narrow) {
      shadows.patch(x, y, z, 0, [[contour(radius * 0.8, 0), 0], [contour(radius * 0.98, 0), 0.33],
        [contour(radius + 0.12, 0), 0]], 0.024);
    }
  });
  const batch = (geometry, matrices, name) => {
    const wells = new THREE.InstancedMesh(geometry, avenueLeafTips(), matrices.length);
    wells.name = name;
    matrices.forEach((m, i) => wells.setMatrixAt(i, m));
    meshes.push(wells);
    return wells;
  };
  if (round.length) batch(openWell(), round, 'Saint Pauls open tree wells');
  // The folded court planting still shares corners beyond the grate's far tier.
  if (court.length) batch(courtWell(), court, 'Saint Pauls court tree wells').userData.lodLimit = true;
  if (grates.length) batch(pack(vergeGrate()), grates, 'Saint Pauls verge grates').userData.lodLimit = 'far';
  return meshes;
}

export function boulevardLayers(sites) {
  // Append the courts after the established rows. Both the mulch
  // rotation and the eight-bay planting sequence depend on site order.
  const verge = [], paved = [], courts = [];
  for (const site of sites) {
    if (site.boulevard.court) courts.push(site);
    else if (site.boulevard.verge) verge.push(site);
    else paved.push(site);
  }
  verge.push(...courts);
  return [
    ['trees-saint-pauls', paved],
    ['verge-saint-pauls', verge],
    ['wells-saint-pauls', sites],
  ];
}

export function boulevardTrees(sites, groundAt, shadows) {
  return treeRow(sites, groundAt, shadows, 'Saint Pauls', boulevardTree);
}

export function boulevardWells(sites, groundAt, shadows) {
  const meshes = [];
  const batches = new Map(), aprons = [], planting = [];
  let bay = 0;
  for (const { at: [x, z], boulevard: { turn, radius, apron, verge, court } } of sites) {
    if (court) continue;
    // Count the grass sites too so the existing flower beds keep their
    // orientation on the paved walks beyond the ends of each verge.
    const rotation = radius > 0.6 ? bay++ * bayAngle : 0;
    if (verge) continue;
    const y = groundAt(x, z);
    if (!batches.has(radius)) {
      const rim = radius - (radius > 0.6 ? 0.15 : radius > 0.34 ? 0.088 : 0.068);
      const scale = radius > 0.6 ? 1 : radius > 0.34 ? 0.78 : 0.49;
      batches.set(radius, { rim, scale, seam: rimShade(rim, scale), matrices: [] });
    }
    const { seam, matrices } = batches.get(radius);
    const matrix = new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z);
    matrices.push(matrix);
    if (apron) {
      aprons.push(matrix);
      shadows.patch(x, y, z, turn, apronShade, 0.006);
    }
    // Keep the grate visible through the canopy shadow. A narrow
    // contact line follows the rim and fades onto the paving.
    shadows.patch(x, y, z, turn, seam, 0.025);
    shadows.disc(x, y, z, radius - 0.014, 0.095, 0.46, 32, apron ? 0.015 : 0.01);
    if (radius > 0.34) {
      // Match the whole-bay rotation of this planting instance.
      const planted = radius > 0.6;
      if (planted) planting.push(matrix.clone().multiply(new THREE.Matrix4().makeRotationY(rotation)));
      shadows.patch(x, y, z, turn + rotation, planted ? bedShade : guardShade, 0.038);
      // A soft elliptical footprint trails the sockets across the
      // spokes. Keep the darkest part inside the stone on small wells.
      const reach = radius > 0.6 ? 0.34 : 0.19;
      shadows.patch(x + reach, y, z + 0.04, -0.12, guardFalloff, 0.039);
    } else shadows.patch(x, y, z, turn, crossingShade, 0.031);
  }
  if (aprons.length) {
    const mesh = new THREE.InstancedMesh(pack(brickApron()), walkMetal(), aprons.length);
    aprons.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.name = 'Saint Pauls tree well borders';
    meshes.push(mesh);
  }
  for (const [radius, { rim, scale, matrices }] of batches) {
    const mesh = new THREE.InstancedMesh(pack(treeWell(radius, rim, scale)), walkMetal(), matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.name = 'Saint Pauls tree wells';
    meshes.push(mesh);
    if (radius > 0.6) {
      const plants = new THREE.InstancedMesh(pack(underplanting()), avenueLeafTips(), matrices.length);
      plants.name = 'Saint Pauls tree well planting';
      // Turn by whole bays so the roots stay between the same ribs.
      planting.forEach((matrix, i) => plants.setMatrixAt(i, matrix));
      meshes.push(plants);
    }
  }
  return meshes;
}
