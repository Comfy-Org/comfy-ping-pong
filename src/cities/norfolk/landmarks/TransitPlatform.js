import { CatmullRomCurve3, CylinderGeometry, Float32BufferAttribute, PlaneGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import { makeCar } from '../../../vehicles/Cars.js';
import { FRONTAGE as t, planterFinish } from '../materials.js';
import { strips } from '../plan.js';
import { STREET } from './Podium.js';
import { casting, Parts } from './parts.js';
import { tinted, tuft } from '../props/MonticelloPlanters.js';
import { face } from './StreetFront.js';

// Clear dimensions of the planting trough between the two coping runs.
const wellHalf = .48, endCap = .32, soil = .624;

// The island dividers and the street pavilion share a low precast base.
// The street pieces rise to a narrow spine under the two raking legs.
// At the berths the flanks lean back under a much broader coping.
export function platformBase({ axis, block, shadow, stone }, s, d, length, width, pavilion = false) {
  const { point, rect } = axis;
  const half = length / 2, r = width / 2;
  block(rect(s - half, s + half, d + r, d - r), .068, t.recess);
  shadow(s, d, length, width);
  const [x, z] = point(s, d), [u, v] = point(s + 1, d);
  const turn = Math.atan2(z - v, u - x);
  const shoulder = pavilion ? .365 : .636;
  const neck = width - (pavilion ? .034 : .218);
  const crown = pavilion ? .58 : neck - .066;
  const top = pavilion ? .76 : .72;
  const sections = (w, inset) => [
    [.048, w, width - .028 - inset, 0, 0],
    [.092, w, width - inset, 0, 0],
    [shoulder, w, neck - inset, 0, 0],
    [shoulder + .038, w, neck - .042 - inset, 0, 0],
    [top - .016, w, crown + .02 - inset, 0, 0],
    [top, w, crown - inset, 0, 0],
  ];
  // Split each island casting about the planter. Keep its sloping
  // outer face and form a vertical inner return with a bevel at the lip.
  const pour = (along, span, side, index, core = false) => {
    const profile = sections(span, core ? .06 : 0);
    if (side) {
      for (const row of profile) {
        const outside = row[2] / 2, inside = wellHalf + (core ? .023 : 0) + (row[0] === top ? .014 : 0);
        row[2] = outside - inside;
        row[4] = side * (outside + inside) / 2;
      }
    }
    const tones = core ? Array(6).fill(.25) : [.31, .62, .88, .97, .9, .95];
    const slab = casting(profile, core ? .014 : .012, tones);
    const { color, normal, position, uv } = slab.attributes;
    for (let j = 0; j < color.count; j++) {
      const value = color.getX(j) * (index % 3 === 0 ? .96 : 1);
      color.setXYZ(j, value * .79, value, value * 1.28);
      // Turn the form boards around the ends and over the top.
      const a = Math.abs(normal.getX(j)) > .7 ? position.getZ(j) : along + position.getX(j);
      const b = normal.getY(j) > .7 ? position.getZ(j) : position.getY(j);
      uv.setXY(j, a / 4, b / 8);
    }
    const [px, pz] = point(along, d);
    stone.add(slab, px, core ? -.025 : 0, pz, turn);
  };
  const reach = pavilion ? half : half - endCap;
  const count = Math.round(2 * reach / 1.1), step = 2 * reach / count;
  for (const side of pavilion ? [0] : [-1, 1]) {
    // Set the core just behind the open joints on each side.
    pour(s, length - .08, side, 1, true);
    for (let i = 0; i < count; i++) pour(s - reach + (i + .5) * step, step - .014, side, i);
    if (side) pour(s + side * (reach + endCap / 2), endCap - .014, 0, 1);
  }
}

// The rain chains hang from the cross ties in the roof slot. Keep
// the chain and strainer over the soil, well away from the aisle.
function rainChain({ axis, mass }, plants, { s, d, base }) {
  const [x, z] = axis.point(s, d);
  const rim = r => Array.from({ length: 16 }, (_, i) =>
    axis.point(s + r * Math.cos(i * Math.PI / 8), d - r * Math.sin(i * Math.PI / 8)));
  mass.loft(rim(.169), rim(.148), soil - .018, soil + .025, t.silver, { cap: true });
  mass.loft(rim(.13), rim(.13), soil + .025, soil + .031, t.slate, { cap: true });
  for (let i = -2; i <= 2; i++) {
    const u = s + i * .043, r = Math.sqrt(.13 ** 2 - (u - s) ** 2);
    axis.band(u - .008, u + .008, soil + .031, soil + .042, d + r, t.silver, d - r);
  }
  mass.loft(rim(.046), rim(.091), base - .11, base + .01, t.silver, { soffit: true });
  // Interlock the ovals in alternating planes. A round section keeps
  // the links visible edge-on from either boarding lane.
  const span = base - .11 - soil - .04, links = Math.ceil(span / .074);
  const link = tinted(new TorusGeometry(.021, .004, 4, 8).scale(1, 2.12, 1), t.silver);
  for (let i = 0; i < links; i++) {
    plants.add(link.clone(), x, soil + .04 + span * (i + .5) / links, z, i * Math.PI / 2);
  }
}

function plantingBed(ctx, plants, s, d, length, ties) {
  const { axis } = ctx;
  const reach = length / 2 - endCap;
  const tie = ties.find(p => Math.abs(p.s - s) < reach);
  const [x, z] = axis.point(s, d), [u, v] = axis.point(s + 1, d);
  const bed = tinted(new PlaneGeometry(2 * reach + .024, 2 * wellHalf + .024, 72, 6)
    .rotateX(-Math.PI / 2), t.bronze);
  const { position, color } = bed.attributes;
  for (let i = 0; i < position.count; i++) {
    const grain = Math.sin(i * 37 + s);
    const shade = Math.abs(position.getZ(i)) > .4 ? .39 : 1 + .32 * grain;
    position.setY(i, .008 * grain);
    color.setXYZ(i, color.getX(i) * shade, color.getY(i) * shade, color.getZ(i) * shade);
  }
  bed.computeVertexNormals();
  plants.add(bed, x, soil, z, Math.atan2(z - v, u - x));
  if (tie) rainChain(ctx, plants, tie);

  // Stagger low clumps under the skylight, leaving the drains open.
  const count = Math.round(2 * reach / .28);
  for (let i = 0; i < count; i++) {
    const seed = i * 2.39 + s;
    const a = s - reach + .38 + (2 * reach - .76) * i / (count - 1) + .058 * Math.sin(seed * 3);
    const b = d + (i % 2 ? .164 : -.164) + .049 * Math.sin(seed);
    if (tie && Math.hypot(a - tie.s, b - tie.d) < .32) continue;
    const [px, pz] = axis.point(a, b);
    tuft(plants, px, soil - .011, pz, .237 + .062 * Math.cos(seed), seed);
  }
}

// Bend the arm back under the front slat, then splay the end supports
// into the slab. Local negative Z faces the bus. Both ends of each tube
// terminate inside the metalwork, within the original bench envelope.
function benchFrame() {
  const tube = (path, steps, radius) => {
    const line = new CatmullRomCurve3(path.map(([d, y]) => new Vector3(0, y, -d)));
    const g = new TubeGeometry(line, steps, radius, 7);
    // Sample the satin centre of a sheet, away from the panel seams.
    const { uv } = g.attributes;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, .5, .5);
    g.setAttribute('color', new Float32BufferAttribute(new Float32Array(uv.count * 3).fill(1.14), 3));
    return g;
  };
  const arm = tube([[-.098, .7], [.19, .715], [.36, .71], [.441, .669],
    [.443, .603], [.348, .503], [.281, .422]], 12, .026);
  const leg = tube([[-.058, .026], [.046, .162], [.21, .326], [.36, .397]], 5, .032);
  return { arm, leg };
}

// Silver slatted seating. Each row has its own direction so the backs
// rake towards the central spine on both sides of the island.
function seat({ mass, colliders, shadows, shell }, frame, a, b) {
  const { point, band, rect, length } = face(mass, a, b);
  const turn = Math.atan2(a[1] - b[1], b[0] - a[0]);
  for (let i = 0; i < 6; i++) {
    const d = i * .089;
    band(0, length, .412, .457, d + .074, t.silver, d);
    band(0, length, .53 + d, .60 + d, -.24 * d, t.silver, -.24 * d - .044);
  }
  for (const u of [.14, length / 2, length - .14]) {
    const plate = d => rect(u - .034, u + .034, d + .04, d - .04);
    const [x, z] = point(u);
    shell.add(frame.arm.clone(), x, 0, z, turn);
    if (u !== length / 2) {
      shell.add(frame.leg.clone(), x, 0, z, turn);
      band(u - .085, u + .085, 0, .052, .06, t.slate, -.137);
    }
    band(u - .04, u + .04, .36, .42, .475, t.slate, -.02);
    mass.loft(plate(-.04), plate(-.18), .38, 1.06, t.slate, { cap: true });
  }
  colliders.push(...strips(rect(0, length, .52, -.17), { step: .3, name: 'bench' }));
  const [x, z] = point(length / 2, .2);
  shadows.pad(x, STREET, z, length, .48, turn, .38, .67);
}

// A waiting bus at each of two non-crossing berths. The shared bus
// faces +Z with glazed doors on +X, towards the inside of the kerb.
function berth({ group, colliders, mass }, ring, i) {
  const { point, length } = face(mass, ring[i], ring[i + 1]);
  const [x, z] = point(length / 2, 3.36);
  const [a, b] = point(0, 3.36);
  const { obj, len, width } = makeCar(i, { kind: 'bus', color: t.paint[0] });
  obj.rotation.y = Math.atan2(a - x, b - z);
  obj.position.set(x, 0, z);
  group.add(obj);
  const at = (s, d) => point(length / 2 + s * len / 2, 3.36 + d * width / 2);
  colliders.push(...strips([at(-1, 1), at(1, 1), at(1, -1), at(-1, -1)], { step: .4 }));
}

function round(x, z, radius) {
  return Array.from({ length: 10 }, (_, j) => {
    const a = j * Math.PI / 5;
    return [x + radius * Math.cos(a), z + radius * Math.sin(a)];
  });
}

// Rolled metal between the shoe and bearing. Sample the satin part of
// the aluminium sheet, with a narrow glint down each side of the shaft.
function standardShaft(radius, height, tone) {
  const shaft = tinted(new CylinderGeometry(radius, radius, height, 16, 1, true), tone);
  const { normal, color, uv } = shaft.attributes;
  for (let i = 0; i < uv.count; i++) {
    const gain = 1.05 + 2.6 * normal.getX(i) ** 16;
    color.setXYZ(i, color.getX(i) * gain, color.getY(i) * gain, color.getZ(i) * gain);
    uv.setXY(i, .5, .5);
  }
  return shaft;
}

// The island standards and the smaller posts around the waiting hall
// carry the same folded reflector. Face it away from the glazing.
function canopyUplight(mass, { point, rect, band }, s, d, side, radius = .138) {
  const [x, z] = point(s, d);
  const sleeve = round(x, z, radius + .033);
  mass.loft(round(x, z, radius + .003), sleeve, 2.81, 2.93, t.windows[2]);
  mass.loft(sleeve, sleeve, 2.93, 3.23, t.silver, { cap: true });
  const plate = (v, w, depth) => rect(s - w, s + w, d + side * v + depth, d + side * v - depth);
  const throat = plate(.32, .105, .097), rim = plate(.42, .242, .309);
  mass.loft(throat, rim, 2.94, 3.13, t.silver, { soffit: true });
  mass.loft(rim, rim, 3.13, 3.156, t.slate);
  mass.loft(rim, plate(.42, .23, .3), 3.156, 3.2, t.lintel, { cap: true });
  band(s - .068, s + .068, 2.985, 3.18, d + side * .165 + .075, t.windows[2], d + side * .165 - .075);
}

// At the bowed end keep each shoe inside the wall clearance. The
// straight sides already have free-standing standards at the tangent.
export function hallPost(mass, frame, top) {
  const offset = .13, radius = .093;
  const [x, z] = frame.point(0, offset);
  const shaft = round(x, z, radius), shoe = round(x, z, .117);
  mass.loft(shaft, shaft, .12, top, t.windows[2]);
  mass.loft(shoe, shoe, 0, .12, t.slate, { cap: true });
  mass.loft(shaft, round(x, z, .143), top - .13, top + .04, t.silver);
  canopyUplight(mass, frame, 0, offset, 1, radius);
}

export function platformFittings(ctx, ring, ties) {
  const { axis, mass, shell, spans, height, center, shadows, colliders, postOffset } = ctx;
  const { point } = axis;
  const frame = benchFrame();
  const column = (s, d, r, y, tone) => {
    const [x, z] = point(s, d);
    if (y < 2) mass.block(round(x, z, r), { top: y, tone, edges: false });
    else shell.add(standardShaft(r, y - .105, tone), x, (y + .105) / 2, z);
    mass.block(round(x, z, r + .043), { top: .105, tone: t.slate, edges: false });
    // Flush metal shoes and a rolled shoulder on the short approach posts.
    const collar = (base, top, radius, finish) =>
      mass.block(round(x, z, radius), { base, top, tone: finish, edges: false });
    collar(.105, .135, r + .018, t.silver);
    if (y < 2) {
      collar(y - .108, y - .07, r + .006, t.slate);
      collar(y - .07, y - .018, r + .008, t.silver);
      mass.loft(round(x, z, r + .008), round(x, z, r - .018), y - .018, y + .012, t.silver, { cap: true });
    }
    shadows.disc(x, STREET, z, r, .43, .56);
    colliders.push({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r, name: 'post' });
  };
  for (const side of [-1, 1]) {
    for (const s of [6.8, ...spans.slice(1, -1), 114]) {
      const d = center(s) + side * postOffset;
      const y = height(s, d);
      column(s, d, .138, y - .085, t.windows[3]);
      canopyUplight(mass, axis, s, d, side);
      // Round sockets meet the low points of the folded soffit. Carry
      // the flared head into both slopes above the dark bearing ring.
      const [x, z] = point(s, d);
      const neck = round(x, z, .157), cap = round(x, z, .203);
      mass.loft(neck, neck, y - .125, y - .085, t.slate, { soffit: true });
      mass.loft(neck, cap, y - .085, y - .032, t.silver);
      mass.loft(cap, cap, y - .032, y + .12, t.silver);
    }
    const bench = (s, depth) => {
      const at = u => point(u, center(u) + depth * side);
      seat(ctx, frame, at(s - 1.27 * side), at(s + 1.27 * side));
    };
    for (const s of [9, 22, 33, 47]) bench(s, 4.94);
    for (const s of [79, 85, 98, 104]) bench(s, 1.21);
    for (const s of [113, 115.25]) column(s, center(s) + side * 3.17, .119, 1.06, t.windows[3]);
  }
  // Keep the two western ramps and the aisle at the bowed glass clear.
  for (const [s, d] of [[-.5, -2.8], [-.65, -1.12], [-.5, .54], [3.7, 5.86], [5.42, 6.54]]) {
    column(s, center(s) + d, .119, 1.06, t.windows[3]);
  }
  // Low divider beneath the open slot, beyond both cross-platform
  // routes. Leave a gap in the middle for transfers between berths.
  const plants = new Parts(), length = 12.4;
  for (const s of [82, 101]) {
    platformBase(ctx, s, center(s), length, 1.58);
    plantingBed(ctx, plants, s, center(s), length, ties);
  }
  ctx.group.add(plants.mesh(planterFinish(), 'Boarding island gardens'));
  berth(ctx, ring, 3);
  berth(ctx, ring, 21);
}
