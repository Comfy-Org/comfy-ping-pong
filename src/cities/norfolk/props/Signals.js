import * as THREE from 'three';
import { triangleRanges } from '../../shared/StaticRange.js';
import { Parts } from '../landmarks/parts.js';
import { STREET } from '../landmarks/Podium.js';
import { casting } from './Casting.js';
import { granite, stopLens, amberLens, goLens, fixedSignals, WALK_LENS, walkMetal, FRONTAGE } from '../materials.js';

// Major junctions around Scope. Mast positions estimated from the curb
// returns in the map. Azimuth faces oncoming traffic, measured from +Z.
// [x, z, degrees, lane count, through movement, optional pedestrian target, signal circuit]
const brambletonMasts = [
  // Brambleton at Monticello and at St. Paul's
  [-122, -118.5, 106, 3, true], [-86, -94, -76, 3, true],
  [-93, -132, 0, 2, false], [-115, -87, 180, 2, false],
  [54, -162, 104, 3, true, null, 'brambleton'], [105, -145, -76, 3, true, null, 'brambleton'],
  [92, -177, 21, 2, false, null, 'saintPauls'], [69, -125, 195, 3, false, null, 'saintPauls'],
];
const masts = [
  ...brambletonMasts,
  // South end of the plaza and the crossings on Charlotte
  [-91, 51, 9, 2, true], [-110, 66, 191, 2, true],
  [-82, 94, 17, 2, true], [-100, 121, 182, 1, true],
  [-110, 101, 90, 1, false], [-68, 123, -90, 2, false],
  [-178, 103, 90, 1, false], [-164, 115, -90, 1, false],
  [-164, 101, 0, 1, true], [-176, 117, 180, 1, true],
  // At Wood and Charlotte the last entry aims the pedestrian head at
  // the far landing. Only the walks parallel to through traffic are lit white.
  [172, 82, 121, 2, false, [205.6, 68.1, false]], [216, 82, -58, 2, false, [205.6, 68.1, true]],
  [203, 68, 36, 3, true, [174, 86.2, false]], [182, 112, 210, 2, true, [174.2, 91.5, true]],
];

export const nearSignal = (x, z) => masts.some(([px, pz]) => Math.hypot(px - x, pz - z) < 4.5);

// One casting per pedestrian mast, facing local +Z. The fluted
// socket and push button both stay inside the 28 cm post footprint.
function pedestrianHead() {
  const { slate, silver, tires, shop } = FRONTAGE;
  const pieces = [];
  function box(w, h, d, x, y, z, tint) {
    pieces.push([new THREE.BoxGeometry(w, h, d).translate(x, y, z), tint]);
  }
  const collar = (section, tint) => pieces.push([
    new THREE.LatheGeometry(section.map(([r, y]) => new THREE.Vector2(r, y)), 24), tint,
  ]);
  collar([[0.269, 0], [0.269, 0.056], [0.238, 0.088], [0.226, 0.131],
    [0.202, 0.568], [0.227, 0.603], [0.227, 0.651], [0.185, 0.708], [0.16, 0.708]], slate);
  collar([[0.239, 0.084], [0.24, 0.097], [0.227, 0.117]], silver);
  collar([[0.23, 0.617], [0.23, 0.633]], silver);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    pieces.push([new THREE.BoxGeometry(0.029, 0.436, 0.021)
      .rotateX(-0.055).translate(0, 0.35, 0.217).rotateY(a), FRONTAGE.windows[2]]);
  }
  // Stainless bands fix the call box to the shaft. The two tapered
  // rings leave a dark reveal around the brushed face of the button.
  for (const y of [0.937, 1.145]) collar([[0.19, y], [0.19, y + 0.033], [0.17, y + 0.035]], silver);
  box(0.201, 0.305, 0.086, 0, 1.05, 0.172, slate);
  box(0.187, 0.29, 0.019, 0, 1.05, 0.221, shop);
  const disc = (x, y, z, r, face, depth, tint) => pieces.push([
    new THREE.CylinderGeometry(face, r, depth, 20).rotateX(Math.PI / 2).translate(x, y, z), tint,
  ]);
  disc(0, 1.05, 0.235, 0.084, 0.075, 0.018, tires);
  disc(0, 1.05, 0.247, 0.075, 0.069, 0.012, silver);
  disc(0, 1.05, 0.254, 0.065, 0.064, 0.007, tires);
  disc(0, 1.05, 0.262, 0.054, 0.048, 0.015, silver);
  for (const side of [-1, 1]) {
    for (const y of [0.932, 1.168]) disc(side * 0.066, y, 0.232, 0.01, 0.008, 0.006, slate);
  }
  for (const y of [2.48, 2.94]) {
    pieces.push([new THREE.CylinderGeometry(0.19, 0.19, 0.06, 12).translate(0, y, 0), silver]);
    box(0.09, 0.07, 0.28, 0, y, 0.22, slate);
  }
  box(0.56, 0.59, 0.19, 0, 2.71, 0.405, slate);
  box(0.525, 0.555, 0.024, 0, 2.71, 0.51, silver);
  box(0.49, 0.52, 0.022, 0, 2.71, 0.53, tires);
  box(0.54, 0.025, 0.19, 0, 2.98, 0.595, slate);
  for (const s of [-1, 1]) box(0.022, 0.53, 0.13, s * 0.253, 2.705, 0.575, slate);
  // Rolled visor edge and paired hinges, clear of the lit symbol.
  box(0.56, 0.033, 0.025, 0, 2.979, 0.692, silver);
  for (const y of [2.53, 2.89]) {
    box(0.043, 0.087, 0.057, -0.274, y, 0.495, silver);
    disc(0.233, y, 0.546, 0.012, 0.009, 0.011, silver);
  }
  return casting(pieces, { keepIndex: true });
}

// Pictograms in centimetres, centred in the opening under the visor.
function symbol(walk) {
  const outline = walk ? [
    [-14, 0], [-6, 9], [1, 10], [8, 4], [15, 3], [15, -1], [6, 0], [2, 3],
    [1, -3], [7, -9], [11, -19], [5, -19], [1, -11], [-4, -7], [-12, -19],
    [-18, -19], [-9, -3], [-7, 3], [-12, -3],
  ] : [
    [-9, -18], [-9, -13], [-14, -6], [-14, 12], [-10, 12], [-10, 2],
    [-9, 2], [-9, 17], [-5, 17], [-5, 2], [-4, 2], [-4, 19], [0, 19],
    [0, 2], [1, 2], [1, 16], [5, 16], [5, -1], [11, 5], [14, 2], [6, -11], [4, -13], [4, -18],
  ];
  return new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x / 100, y / 100))));
}

export function buildSignals(shadows) {
  const group = new THREE.Group(), colliders = [];
  const lights = new THREE.Group(), lensStep = 0.43;
  const steel = new Parts(), fixed = new Parts();
  const lenses = { r: stopLens(), y: amberLens(), g: goLens() };
  // Keep the fixed lights in mast order so range trimming can skip whole
  // junctions. Only the changing circuits need separate materials.
  const tints = [];
  const { sizes: lightSizes, finish: finishLight } = triangleRanges(fixed.list);
  function addLight(tint, ...args) {
    fixed.add(...args);
    tints.push(tint);
  }
  // Mast bases and dark sockets vary by junction. Measure the pole, arm
  // and each lane's head separately before merging the steel in order.
  const { sizes: spanSizes, finish: finishRange } = triangleRanges(steel.list);
  const circuits = new Map();
  const heads = new THREE.InstancedMesh(pedestrianHead(), walkMetal(), masts.filter(m => m[5]).length);
  heads.name = 'Saint Pauls pedestrian signals';
  heads.castShadow = heads.receiveShadow = true;
  // Seat the flared feet against the jointed pavement at the eight corners.
  for (const [x, z] of brambletonMasts) shadows.disc(x, STREET, z, 0.34, 0.38, 0.71, 16);
  let index = 0;
  for (const [x, z, degrees, lanes, through, target, circuit] of masts) {
    if (circuit && !circuits.has(circuit)) circuits.set(circuit, new Parts());
    if (target) {
      const [tx, tz, lit] = target;
      const angle = Math.atan2(tx - x, tz - z);
      heads.setMatrixAt(index++, new THREE.Matrix4().makeRotationY(angle).setPosition(x, 0, z));
      const px = x + 0.548 * Math.sin(angle), pz = z + 0.548 * Math.cos(angle);
      addLight(lit ? WALK_LENS : lenses.r.color, symbol(lit), px, 2.71, pz, angle);
      if (lit) addLight(WALK_LENS, new THREE.CircleGeometry(0.044, 12), px, 2.866, pz, angle);
      finishLight();
      shadows.disc(x, STREET, z, 0.265, 0.069, 0.79, 24, 0.003);
      shadows.disc(x, STREET, z, 0.245, 0.33, 0.36, 20, 0.002);
    }
    const yaw = degrees * Math.PI / 180;
    const at = (t, y, offset = 0) => [
      x - t * Math.cos(yaw) + offset * Math.sin(yaw), y, z + t * Math.sin(yaw) + offset * Math.cos(yaw),
    ];
    const span = lanes * 3.45 + 1.25;
    steel.add(new THREE.CylinderGeometry(0.11, 0.19, 7.4, 8), x, 3.7, z);
    if (!target) steel.add(new THREE.CylinderGeometry(0.23, 0.35, 0.68, 8), x, 0.34, z);
    finishRange();
    steel.add(new THREE.CylinderGeometry(0.07, 0.14, span, 8).rotateZ(Math.PI / 2), ...at(span / 2, 6.75), yaw);
    finishRange();
    colliders.push({ name: 'post', minX: x - 0.28, maxX: x + 0.28, minZ: z - 0.28, maxZ: z + 0.28 });
    for (let i = 0; i < lanes; i++) {
      const t = 3.45 * (i + 1);
      steel.box(0.57, 1.42, 0.32, ...at(t, 5.39), yaw);
      for (const slot of [-1, 0, 1]) {
        const y = 6.08 + slot * lensStep;
        steel.box(0.42, 0.07, 0.32, ...at(t, y + 0.18, 0.28), yaw);
        if (circuit && slot === 0) {
          circuits.get(circuit).add(new THREE.CircleGeometry(0.152, 12), ...at(t, y, 0.18), yaw);
        }
        const disc = new THREE.CircleGeometry(0.152, 10);
        if (!circuit && slot === (through ? -1 : 1)) {
          addLight((through ? lenses.g : lenses.r).color, disc, ...at(t, y, 0.17), yaw);
          finishLight();
        } else steel.add(disc, ...at(t, y, 0.17), yaw);
      }
      finishRange();
    }
  }
  const spans = steel.mesh(granite(), 'Traffic signal spans');
  const geometry = casting(fixed.list.map((part, i) => [part, tints[i]]), { keepIndex: true });
  const symbols = new THREE.Mesh(geometry, fixedSignals());
  symbols.name = 'Fixed traffic and pedestrian signals';
  symbols.castShadow = symbols.receiveShadow = true;
  group.add(heads, spans, symbols);
  // All heads on a circuit change together. Move just the lit discs over
  // the fixed dark sockets, one draw per direction for all three phases.
  const headsByRoad = Array.from(circuits, ([road, parts]) => {
    const mesh = parts.mesh(lenses.r, road + ' signals');
    lights.add(mesh);
    return { road, mesh };
  });
  function show(phase) {
    for (const { road, mesh } of headsByRoad) {
      const light = phase[road];
      mesh.material = lenses[light];
      mesh.position.y = light === 'r' ? lensStep : light === 'g' ? -lensStep : 0;
    }
  }
  // Keep each walk symbol and its head together, and each lens separate.
  const rangeSize = mesh => mesh === spans ? spanSizes : lightSizes;
  return { group, colliders, show, spans, rangeSize, lights, lensStep };
}
