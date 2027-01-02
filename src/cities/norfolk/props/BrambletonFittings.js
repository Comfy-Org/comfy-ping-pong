import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { indexStaticTriangles } from '../../shared/StaticTriangles.js';
import { indexedCasting, sidewalkFittings } from './Casting.js';
import { Parts } from '../landmarks/parts.js';
import { tuft } from './MonticelloPlanters.js';
import { avenueKerb, walkMetal, lampBrass, avenueLeafTips, FRONTAGE } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import {
  fullRadius, narrowRadius, flushRadius, compactFoot, ironRadius, openRim, borderRadius, headerPitch, pockets,
} from './BrambletonWalk.js';

const { slate, windows, tires } = FRONTAGE;

// Unit length, with the two long edges eased and a narrow joint between
// adjacent castings. Nothing projects onto the 2.4 m walking strip.
function kerb(ramp = false) {
  const section = [[-0.106, 0], [0.106, 0], [0.106, 0.054], [0.085, 0.075], [-0.085, 0.075], [-0.106, 0.054]];
  const profile = new THREE.Shape(section.map(([z, y]) => new THREE.Vector2(z, y)));
  const unit = new THREE.ExtrudeGeometry(profile, { depth: 1, steps: ramp ? 2 : 1, bevelEnabled: false })
    .translate(0, 0, -0.5).rotateY(-Math.PI / 2);
  if (ramp) {
    // The left half of the end stone slopes down to the landing.
    // Rotate the same unit half a turn at the other end of the run.
    const p = unit.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getX(i) < -0.49) p.setY(i, 0);
    }
    unit.computeVertexNormals();
  }
  return unit;
}

function vergePlanting() {
  const plants = new Parts();
  for (const { x, z, size, seed, flower } of pockets) tuft(plants, x, 0, z, size, seed, flower);
  return mergeGeometries(plants.list).scale(1, 1.34, 1).translate(0, 0.003, 0);
}

// Cut a constant-width mortar joint on both sides of a sector. The
// flanks rise to the dressed face, even on the short pocket headers.
function sector(profile, sweep, segments = 1) {
  const columns = segments + 3;
  const stone = new THREE.PlaneGeometry(1, 1, columns - 1, profile.length - 1);
  const p = stone.attributes.position;
  for (const [i, [r, y]] of profile.entries()) {
    const half = sweep / 2 - 0.011 / r;
    for (let j = 0; j < columns; j++) {
      const edge = j === 0 || j === columns - 1;
      const angle = edge ? (j === 0 ? -1 : 1) * (half + 0.008 / r) : half * (2 * (j - 1) / segments - 1);
      p.setXYZ(i * columns + j, r * Math.sin(angle), edge ? Math.min(y, 0.005) : y, r * Math.cos(angle));
    }
  }
  stone.computeVertexNormals();
  return stone;
}

function wellBorder() {
  const parts = [[new THREE.RingGeometry(fullRadius - 0.009, borderRadius - 0.012, 48)
    .rotateX(-Math.PI / 2).translate(0, 0.003, 0), FRONTAGE.bronze]];
  const profile = [[fullRadius + 0.003, 0.004], [fullRadius + 0.018, 0.014],
    [borderRadius - 0.021, 0.014], [borderRadius, 0]];
  const edging = [[0.938, 0.003], [0.946, 0.014], ...profile.slice(2)];
  const key = sector(profile, headerPitch), short = sector(edging, headerPitch);
  for (let i = 0; i < 48; i++) {
    const header = i % 6 >= 2 && i % 6 <= 4 ? short : key;
    const tone = i % 6 === 0 ? FRONTAGE.precast : FRONTAGE.masonry[[0, 1, 0, 2, 1][i % 5]];
    parts.push([header.clone().rotateY(i * headerPitch), tone]);
  }
  return indexedCasting(parts);
}

// The full-size grille has eight cast panels. A pair of curved ribs
// opens out from each shoe, with the two bevels sunk into the slot bed.
// The straight spine carries the guard load out to the binding hoop.
function grateRib(side, leaf = false) {
  // Radius, angular offset and half width. Between shoes, two
  // lighter ribs spring from the collar and meet again at the hoop.
  const rows = leaf
    ? [[0.297, 0.024, 0.012], [0.345, 0.106, 0.013], [0.39, 0.123, 0.011],
      [0.438, 0.077, 0.012], [0.49, 0.014, 0.011]]
    : [[0.297, 0.06, 0.024], [0.35, 0.116, 0.018],
      [0.405, 0.145, 0.015], [0.455, 0.215, 0.016], [0.49, 0.325, 0.022]];
  const rib = new THREE.PlaneGeometry(1, 1, 3, rows.length - 1);
  const p = rib.attributes.position;
  for (const [i, [r, offset, half]] of rows.entries()) {
    const a = side * offset, s = Math.sin(a), c = Math.cos(a);
    const w = side ? half : 0.028;
    for (const [j, u] of [-w, 0.006 - w, w - 0.006, w].entries()) {
      const y = j === 0 || j === 3 ? 0.009 : side ? 0.023 : 0.026;
      p.setXYZ(i * 4 + j, s * r + c * u, y, c * r - s * u);
    }
  }
  const faces = rib.toNonIndexed();
  faces.computeVertexNormals();
  // Each rib repeats around the grate with the same hard edges.
  faces.clearGroups();
  return indexStaticTriangles(faces, { wide: true });
}

// On the narrow grates the braces rise from the sides of the shoe,
// meeting the lower hoop midway between staves. Keep the clear space
// behind each arch open to the trunk.
function shoeBrace(side) {
  // Height, radius, sweep from the bolt, half width and ridge depth.
  const rows = [
    [0.04, 0.303, 0.052, 0.019, 0.012],
    [0.067, 0.302, 0.082, 0.022, 0.016],
    [0.112, 0.289, 0.132, 0.013, 0.012],
    [0.166, 0.275, 0.196, 0.011, 0.01],
    [0.194, 0.272, 0.275, 0.014, 0.011],
    [0.219, 0.27, Math.PI / 8, 0.029, 0.014],
  ];
  const brace = new THREE.CylinderGeometry(1, 1, 1, 4, rows.length - 1, true);
  const p = brace.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [y, r, sweep, w, d] = rows[Math.round((p.getY(i) + 0.5) * (rows.length - 1))];
    const angle = side * sweep + p.getX(i) * w / r;
    const radius = r + p.getZ(i) * d;
    p.setXYZ(i, radius * Math.sin(angle), y, radius * Math.cos(angle));
  }
  const faces = brace.toNonIndexed();
  faces.computeVertexNormals();
  return faces;
}

function guard(radius, upright = true) {
  const parts = [];
  const collar = (profile, color, segments = 16) => {
    parts.push([new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments), color]);
  };
  const brass = lampBrass().color;
  const compact = radius < fullRadius;
  const rim = upright ? (compact ? radius : ironRadius) : openRim;
  const lip = rim - (compact ? 0.024 : 0.054);
  const facets = radius === narrowRadius ? 24 : 32;
  const ring = (a, b, h, color) => {
    parts.push([new THREE.RingGeometry(a, b, facets).rotateX(-Math.PI / 2).translate(0, h, 0), color]);
  };
  // Seat a recessed fastener on every main rib. On the open
  // grilles these stay level with the outer hoop.
  const fastener = (angle, r, h) => {
    for (const [size, y, color] of [[0.021, h, tires], [0.013, h + 0.001, brass]]) {
      parts.push([new THREE.CircleGeometry(size, 6).rotateX(-Math.PI / 2)
        .translate(0, y, r).rotateY(angle), color]);
    }
  };
  // The eight main ribs align with the feet of the cage. Chamfer
  // their edges down to the dark slot bed so the gaps read at eye level.
  // Sloped mulch against the root flare with a narrow, dark recess
  // under the iron. The open grilles stay below the tops of the locks.
  collar([[0.246, 0.005], [0.212, 0.009], [0.184, 0.019], [0.065, 0.024]], FRONTAGE.bronze, facets);
  ring(0.224, rim, 0.009, tires);
  collar([[rim, 0], [rim, 0.009], [rim - 0.012, 0.023], [lip, 0.023]], slate, facets);
  // A rubbed arris on the outside binding picks up the sky under
  // the crown. Keep it clear of the brass studs and the saw cuts.
  ring(rim - 0.021, rim - 0.012, 0.024, FRONTAGE.silver);
  const spokes = (inner, outer, count) => {
    const pitch = 2 * Math.PI / count;
    for (let i = 0; i < count; i++) {
      const main = i % (count / 8) === 0;
      const g = new THREE.PlaneGeometry(1, 1, 3).rotateX(-Math.PI / 2);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const r = p.getZ(j) > 0 ? outer : inner;
        const edge = Math.abs(p.getX(j)) > 0.4;
        const half = pitch * r * (main ? 0.37 : 0.27);
        const width = edge ? half : half - 0.005;
        p.setXYZ(j, Math.sign(p.getX(j)) * width, edge ? 0.009 : main ? 0.026 : 0.022, r);
      }
      g.computeVertexNormals();
      parts.push([g.rotateY(i * pitch), main ? FRONTAGE.silver : windows[3]]);
    }
  };
  // Seat both castings in eight radial stone cuts. A recessed
  // backing closes the saw joints and the reveal beside the iron.
  if (rim < radius) {
    ring(rim - 0.01, radius - 0.006, 0.006, FRONTAGE.recess);
    // Each key spans a pair of neighbouring shoes. Leave one
    // continuous line of shade between the cast rim and the stone.
    const key = sector([[rim + 0.006, 0.006], [rim + 0.017, 0.021],
      [radius - 0.017, 0.021], [radius, 0]], Math.PI / 4, facets / 8);
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      parts.push([key.clone().rotateY(angle + Math.PI / 8), i % 2 ? FRONTAGE.cornice : FRONTAGE.precast]);
      if (upright) fastener(angle, rim - 0.031, 0.025);
    }
  }
  if (!upright) {
    // Keep the outer stone within the original grille footprint.
    // Bind the shorter spokes with a bevelled hoop and recess the
    // eight locks halfway between the joints in the surround.
    spokes(0.249, lip, 32);
    collar([[0.268, 0.01], [0.263, 0.026], [0.235, 0.026], [0.224, 0.007]], slate, facets);
    ring(0.237, 0.248, 0.027, brass);
    collar([[0.347, 0.01], [0.341, 0.028], [0.296, 0.028], [0.29, 0.01]], windows[1], facets);
    ring(0.365, 0.374, 0.024, windows[1]);
    for (let i = 0; i < 8; i++) fastener((i + 0.5) * Math.PI / 4, 0.318, 0.029);
    return indexedCasting(parts);
  }
  if (compact) {
    spokes(0.3, lip, 24);
    const braces = [shoeBrace(-1), shoeBrace(1)];
    for (let i = 0; i < 8; i++) {
      for (const brace of braces) parts.push([brace.clone().rotateY(i * Math.PI / 4), windows[2]]);
    }
  } else {
    const ribs = [-1, 0, 1].map(side => grateRib(side));
    const leaves = [-1, 1].map(side => grateRib(side, true));
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      for (const [j, rib] of ribs.entries()) {
        parts.push([rib.clone().rotateY(angle), j === 1 ? FRONTAGE.silver : windows[3]]);
      }
      for (const leaf of leaves) parts.push([leaf.clone().rotateY(angle + Math.PI / 8), windows[1]]);
      fastener(angle, 0.5, 0.031);
    }
    collar([[0.518, 0.009], [0.512, 0.03], [0.488, 0.03], [0.482, 0.009]], slate, facets);
    spokes(0.513, lip, 48);
    ring(rim - 0.034, rim - 0.024, 0.024, windows[1]);
  }
  collar([[0.304, 0.01], [0.29, 0.073], [0.237, 0.073], [0.225, 0.008]], slate);
  // Roll the top lip of the shoe ring. Catch the light on its
  // exposed shoulders between the eight square staves.
  collar([[0.278, 0.072], [0.273, 0.082], [0.257, 0.082], [0.251, 0.072]], brass, facets);
  // Eight cast uprights turn in below a row of arched openings.
  // Each shoe, bowed stave and moulding fits the 32 cm trunk radius.
  const arch = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.106, 0.69, 0.253), new THREE.Vector3(0, 1.02, 0.266),
    new THREE.Vector3(0.106, 0.69, 0.253)), 4, 0.016, 3);
  // Turn the bottom of each opening up from the shoe, leaving a
  // long open slot between the upper and lower arches.
  const bow = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.101, 0.435, 0.247), new THREE.Vector3(0, 0.09, 0.258),
    new THREE.Vector3(0.101, 0.435, 0.247)), 4, 0.013, 3);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    // A square section swept between the two collars. Both ends
    // are buried in the casting, so only the sides are needed.
    const stave = new THREE.CylinderGeometry(0.026, 0.026, 1, 4, 3, true).rotateY(Math.PI / 4);
    const p = stave.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const k = Math.round((p.getY(j) + 0.5) * 3);
      p.setY(j, [0.07, 0.23, 0.69, 1.02][k]);
      p.setZ(j, p.getZ(j) + [0.279, 0.256, 0.274, 0.294][k]);
    }
    stave.computeVertexNormals();
    if (compact) {
      // A short gusset transfers the load into the wide spoke.
      // Tuck the octagonal pad and its bolt inside the outer lip.
      const pad = new THREE.CylinderGeometry(0.042, 0.051, 0.027, 8)
        .scale(0.81, 1, 1).translate(0, 0.0345, compactFoot);
      parts.push([pad.rotateY(angle), windows[1]]);
      const rib = new THREE.CylinderGeometry(0.022, 0.042, 0.116, 4, 1, true)
        .rotateY(Math.PI / 4);
      const pos = rib.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const t = pos.getY(k) / 0.116 + 0.5;
        pos.setZ(k, pos.getZ(k) + 0.297 - 0.03 * t);
      }
      rib.computeVertexNormals();
      parts.push([rib.translate(0, 0.105, 0).rotateY(angle), slate]);
      fastener(angle, 0.338, 0.049);
    } else {
      const pad = new THREE.CylinderGeometry(0.058, 0.068, 0.03, 6)
        .scale(0.81, 1, 1.12).translate(0, 0.039, 0.312);
      parts.push([pad.rotateY(angle), windows[2]]);
      fastener(angle, 0.348, 0.055);
    }
    parts.push([new THREE.CylinderGeometry(0.028, 0.055, 0.16, 4, 1, true)
      .rotateY(Math.PI / 4).translate(0, 0.132, 0.271).rotateY(angle), windows[1]]);
    parts.push([stave.rotateY(angle), slate]);
    // Tapered sockets fasten the upper hoop to each stave. Leave
    // the clear opening above the arch and bury the rivet shanks.
    parts.push([new THREE.CylinderGeometry(0.046, 0.026, 0.085, 4, 1, true)
      .rotateY(Math.PI / 4).translate(0, 0.933, 0.284).rotateY(angle), windows[1]]);
    parts.push([new THREE.CylinderGeometry(0.016, 0.023, 0.019, 6)
      .rotateX(Math.PI / 2).translate(0, 0.938, 0.309).rotateY(angle), brass]);
    parts.push([bow.clone().rotateY(angle + Math.PI / 8), windows[2]]);
    parts.push([arch.clone().rotateY(angle + Math.PI / 8), windows[2]]);
    parts.push([new THREE.OctahedronGeometry(0.041).scale(1, 1.88, 0.74)
      .translate(0, 0.688, 0.285).rotateY(angle), brass]);
  }
  for (const [y, r] of [[0.205, 0.284], [0.845, 0.308]]) {
    collar([[r - 0.048, y], [r + 0.009, y], [r + 0.009, y + 0.016],
      [r, y + 0.024]], windows[1], 12);
    collar([[r, y + 0.024], [r, y + 0.052], [r - 0.048, y + 0.052],
      [r - 0.048, y]], slate, 12);
  }
  collar([[0.301, 0.897], [0.307, 0.919], [0.28, 0.919]], brass);
  collar([[0.266, 0.965], [0.308, 0.965], [0.319, 1.023]], slate);
  collar([[0.319, 1.023], [0.309, 1.054], [0.27, 1.054]], brass);
  collar([[0.27, 1.054], [0.266, 0.965]], slate);
  return indexedCasting(parts);
}

// A fluted casting on the street-facing side of each stave. The rib
// flares out of the lower hoop and meets the existing diamond boss.
// Leave the openings between the eight staves clear.
function guardFlutes() {
  const parts = [];
  const profile = [
    // height, radius, half-width, ridge depth
    [0.249, 0.275, 0.035, 0.01], [0.285, 0.275, 0.044, 0.024],
    [0.33, 0.277, 0.024, 0.019], [0.49, 0.28, 0.014, 0.012],
    [0.59, 0.283, 0.028, 0.018], [0.626, 0.285, 0.038, 0.022],
    [0.681, 0.287, 0.012, 0.014],
  ];
  const rib = new THREE.CylinderGeometry(1, 1, 1, 4, profile.length - 1, true);
  const p = rib.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [y, r, w, d] = profile[Math.round((p.getY(i) + 0.5) * (profile.length - 1))];
    p.setXYZ(i, p.getX(i) * w, y, r + p.getZ(i) * d);
  }
  const folded = rib.toNonIndexed();
  folded.computeVertexNormals();
  const bead = new THREE.CylinderGeometry(0.036, 0.031, 0.022, 8, 1, true)
    .scale(1, 1, 0.74).translate(0, 0.31, 0.276);
  const brass = lampBrass().color;
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    parts.push([folded.clone().rotateY(angle), windows[1]]);
    parts.push([bead.clone().rotateY(angle), brass]);
  }
  return indexedCasting(parts);
}

export function brambletonFittings({ stones, ramps, wellBorders, wells, narrow, flutes, flush }) {
  const group = sidewalkFittings('Brambleton sidewalk fittings', STREET, [
    [stones, kerb(), avenueKerb(), 'Jointed kerbs'],
    [ramps, kerb(true), avenueKerb(), 'Brambleton dropped kerbs'],
    [wellBorders, wellBorder(), walkMetal(), 'Brambleton radial brick tree borders', 0],
    [wellBorders, vergePlanting(), avenueLeafTips(), 'Brambleton tree well planting', 0],
    [wells, guard(fullRadius), walkMetal(), 'Tree grates and guards'],
    [narrow, guard(narrowRadius), walkMetal(), 'Compact tree guards'],
    [flutes, guardFlutes(), walkMetal(), 'Central Brambleton guard flutes', 0],
    [flush, guard(flushRadius, false), walkMetal(), 'Brambleton open tree grates'],
  ]);
  return { group };
}
