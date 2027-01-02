import { CatmullRomCurve3, CylinderGeometry, Float32BufferAttribute, PlaneGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import { makeCar } from '../../../vehicles/Cars.js';
import { FRONTAGE as t, flagColors, planterFinish } from '../materials.js';
import { strips } from '../plan.js';
import { STREET } from './Podium.js';
import { casting, Parts } from './parts.js';
import { tinted, tuft } from '../props/MonticelloPlanters.js';
import { face } from './StreetFront.js';
import { tube } from './NauticusSteel.js';

// Clear dimensions of the planting trough between the two coping runs.
const wellHalf = .48, endCap = .32, soil = .624;

// Set the roof bearings and paving out from the same pairs of mapped
// sawteeth. The garden bases sit between the two rows of standards.
const gardens = [82, 101], gardenLength = 12.4;
export const postOffset = 4.81;
export function platformBays(axis, ring) {
  const [x0, z0] = axis.point(0), [x1, z1] = axis.point(1);
  const station = ([x, z]) => (x - x0) * (x1 - x0) + (z - z0) * (z1 - z0);
  const spans = [-1.9, ...[[3, 29], [5, 27], [7, 25], [10, 23], [12, 21], [14, 19]]
    .map(([i, j]) => (station(ring[i]) + station(ring[j])) / 2), axis.length + 1.9];
  return { spans, hallEnd: spans[3] - 1, center: s => -1.93 + .021 * s };
}

// Keep the clay atlas and bevel cuts consistent between the two
// platforms, using the local centre line of each structure.
function paving(slabs, point) {
  const vertex = (s, d, u, v, tone, y = 0) => {
    const [x, z] = point(s, d);
    return [x, y, z, u, v, tone];
  };
  const clay = (a, b, l, r, across, tone) => {
    const repeat = Math.round((across ? r - l : b - a) / .21) / 20;
    slabs.quad(...[[0, 1], [1, 1], [1, 0], [0, 0]].map(([u, v]) =>
      vertex(a + (b - a) * u, l + (r - l) * v, repeat * (across ? v : u),
        .014 + .097 * (across ? u : v), tone)));
  };
  const flag = (a, b, l, r) => {
    const panel = (gap, tone, y) => [[0, 1], [1, 1], [1, 0], [0, 0]].map(([u, v]) =>
      vertex(u ? b - gap : a + gap, v ? r - gap : l + gap, u, .125 + .75 * v, tone, y));
    slabs.bevel(panel(0, .36, -.006), panel(.012, .98, 0));
  };
  return { clay, flag };
}

export const shelterOffset = -1.7;

// Follow the eight seat castings and return the brick row around
// both ends. The shorter file faces the bend in the boulevard walk.
export function shelterApron(slabs, axis) {
  const { clay, flag } = paving(slabs, (s, d) => axis.point(axis.length / 2 + s, shelterOffset + d));
  for (const side of [-1, 1]) {
    const end = side < 0 ? -4.61 : 4.4, edge = side < 0 ? -1.02 : .81;
    clay(-4.4, 4.4, edge, edge + .21, false, .74);
    clay(end, end + .21, -1.02, 1.02, true, .74);
    const left = side < 0 ? -5.54 : 4.61;
    for (const [l, r] of [[-1.93, -.52], [-.52, 1.02], [1.02, 2.48]]) flag(left, left + .93, l, r);
  }
  for (let i = -4; i < 4; i++) {
    const a = i === -4 ? -4.61 : i * 1.1, b = i === 3 ? 4.61 : (i + 1) * 1.1;
    flag(a, b, -1.93, -1.02);
    flag(a, b, 1.02, 2.48);
  }
}

// Flush clay fields under the two groups of seats. Frame each with
// darker headers and cut the concrete flags to the length of the bed.
// Leave the full aisle between groups open for changing buses.
export function platformPaving(slabs, axis, ring) {
  const { center, spans, hallEnd } = platformBays(axis, ring);
  const { clay, flag } = paving(slabs, (s, d) => axis.point(s, center(s) + d));
  // Centre the middle files on the two door leaves. Finish the outer
  // course before the diagonal transfer between the two loop crossings.
  const sill = hallEnd + .16, end = sill + 4.68;
  for (let i = 0; i < 3; i++) {
    const x = sill + 1.56 * i;
    for (let j = -2; j < 2; j++) flag(x, x + 1.56, j * 1.56, (j + 1) * 1.56);
  }
  clay(sill, end, -3.33, -3.12, false, 1.08);
  clay(sill, end, 3.12, 3.33, false, 1.08);
  clay(end, end + .21, -3.33, 3.33, true, 1.08);

  for (const s of gardens) {
    const a = s - gardenLength / 2 - .31, b = s + gardenLength / 2 + .31;
    const half = 2.1, rim = half + .21;
    for (let i = 0; i < 20; i++) {
      const d = i * .21 - half;
      clay(a, b, d, d + .21, false, i % 2 ? .73 : .78);
    }
    clay(a - .21, a, -rim, rim, true, .53);
    clay(b, b + .21, -rim, rim, true, .53);
    const pitch = (b - a + .42) / 8;
    for (const side of [-1, 1]) {
      const d = side * (half + .105);
      clay(a, b, d - .105, d + .105, false, .53);
      for (let j = 0; j < 8; j++) {
        const x = a - .21 + pitch * j;
        flag(x, x + pitch, side * (rim + .61) - .61, side * (rim + .61) + .61);
      }
    }
  }
  for (const s of spans.slice(3, -1)) {
    for (const side of [-1, 1]) {
      const d = side * postOffset;
      for (let i = -3; i < 3; i++) clay(s - .63, s + .63, d + i * .21, d + (i + 1) * .21, false, .68);
    }
  }
}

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
  // Set a dark basket into the mulch. The grate bars terminate
  // inside the rolled rim, with a small keeper over the centre bar.
  const rim = r => round(x, z, r, 16);
  // Set the strainer in a shallow gravel pocket. Two staggered
  // rings of stones leave the grate and the coping clear.
  mass.loft(rim(.324), rim(.293), soil - .016, soil + .01, t.recess, { cap: true });
  for (const [count, radius] of [[17, .224], [23, .293]]) {
    for (let j = 0; j < count; j++) {
      const a = j * Math.PI * 2 / count + radius;
      const r = radius + .009 * Math.cos(j * 2.3);
      const u = x + r * Math.cos(a), v = z + r * Math.sin(a);
      const size = .036 + .007 * Math.sin(j * 4.1);
      const finish = [t.roofs[1], t.windows[3], t.precast, t.slate][j % 4];
      mass.loft(round(u, v, size, 6), round(u, v, size * .58, 6),
        soil - .003, soil + size * .87, finish, { cap: true });
    }
  }
  mass.loft(rim(.198), rim(.172), soil - .018, soil + .024, t.windows[3], { cap: true });
  mass.loft(rim(.162), rim(.162), soil + .024, soil + .032, t.slate, { cap: true });
  const lip = tinted(new TorusGeometry(.159, .012, 6, 16).rotateX(Math.PI / 2), t.silver);
  plants.add(lip, x, soil + .037, z);
  for (let i = -3; i <= 3; i++) {
    const u = s + i * .041, r = Math.sqrt(.158 ** 2 - (u - s) ** 2);
    axis.band(u - .008, u + .008, soil + .032, soil + .044, d + r, t.silver, d - r);
  }
  mass.loft(rim(.046), rim(.038), soil + .044, soil + .079, t.windows[3], { cap: true });

  // The collector fits under the narrow flange of the high cross tie.
  mass.loft(rim(.046), rim(.091), base - .11, base - .026, t.silver, { soffit: true });
  mass.loft(rim(.094), rim(.094), base - .026, base, t.windows[3], { soffit: true });
  const bottom = soil + .079, span = base - .11 - bottom;
  const links = Math.round(span / .097), pitch = span / links;
  // Lengthen the straight sides without stretching the wire. The
  // alternating end loops overlap one wire diameter at each joint.
  const link = tinted(new TorusGeometry(.026, .0065, 4, 8).rotateZ(Math.PI / 8), t.silver);
  const pos = link.attributes.position;
  for (let j = 0; j < pos.count; j++) {
    const y = pos.getY(j);
    pos.setY(j, y + Math.sign(y) * (pitch / 2 + .0058 - .026 * Math.cos(Math.PI / 8)));
  }
  const [u, v] = axis.point(s + 1, d), turn = Math.atan2(z - v, u - x);
  for (let i = 0; i < links; i++) {
    plants.add(link.clone(), x, bottom + pitch * (i + .5), z, turn + i * Math.PI / 2);
  }

  // Open cups catch the fall from the links. Seat each throat on
  // a link joint and roll the silver lip back over the flared wall.
  const cup = tinted(new CylinderGeometry(.091, .033, .112, 12, 1, true), t.windows[3]);
  const roll = tinted(new TorusGeometry(.091, .007, 4, 12).rotateX(Math.PI / 2), t.silver);
  for (let i = 1; i < 6; i++) {
    const y = bottom + Math.round(links * i / 6) * pitch;
    mass.loft(rim(.032), rim(.039), y - .017, y + .009, t.silver, { cap: true, soffit: true });
    plants.add(cup.clone(), x, y + .056, z);
    plants.add(roll.clone(), x, y + .112, z);
  }
}

function plantingBed(ctx, plants, s, d, length, ties) {
  const { axis } = ctx;
  const reach = length / 2 - endCap;
  // Pick the intermediate roof tie nearest the centre of this bed.
  // The low bearings straddle the transfers, outside both planters.
  const tie = ties.filter(p => Math.abs(p.s - s) < reach - .2 && Math.abs(p.d - d) < wellHalf - .2)
    .sort((a, b) => Math.abs(a.s - s) - Math.abs(b.s - s))[0];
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
    if (tie && Math.hypot(a - tie.s, b - tie.d) < .41) continue;
    const [px, pz] = axis.point(a, b);
    // Short flowering clumps alternate across the two seat fronts.
    const flower = i % 7 === 2;
    tuft(plants, px, soil - .011, pz, flower ? .212 : .237 + .062 * Math.cos(seed),
      seed, flower ? flagColors[4] : null);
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
  const arm = tube([[-.089, .743], [.19, .756], [.345, .744], [.416, .711],
    [.445, .648], [.412, .586], [.319, .519], [.304, .474], [.304, .427]], 16, .026);
  const leg = tube([[-.058, .026], [.046, .162], [.21, .326], [.36, .397]], 5, .032);
  return { arm, leg };
}

// The back slats lean with the three brackets. The seat rises at
// either edge, with a deeper rolled nose towards the boarding lane.
const seatRake = y => -.03 - .11 * (y - .38) / .67;
function seatSlats(mass, { rect, length }) {
  const span = (d, half) => rect(0, length, d + half, d - half);
  for (let i = 0; i < 6; i++) {
    const d = .037 + i * .089, front = i === 5;
    const y = .452 + .002 * (i - 2) ** 2;
    const seat = span(d, .037);
    if (front) mass.loft(span(d, .022), seat, .389, .404, t.silver, { soffit: true });
    mass.loft(seat, seat, front ? .404 : .412, y - .009, t.silver, { soffit: !front });
    mass.loft(seat, span(d, .028), y - .009, y, t.silver, { cap: true });

    const bottom = .53 + i * .089, top = bottom + .071;
    const back = (h, bevel = 0) => span(seatRake(h) + .044, .022 - bevel);
    mass.loft(back(bottom), back(top - .008), bottom, top - .008, t.silver, { soffit: true });
    mass.loft(back(top - .008), back(top, .008), top - .008, top, t.silver, { cap: true });
  }
}

// Taper the shoe around the curved leg. Each anchor pair sits clear
// of the tube, inside the plate and the original collision footprint.
function seatFoot(mass, shadows, { rect, point }, u, turn) {
  const plate = r => rect(u - r, u + r, .06, -.137);
  mass.loft(plate(.085), plate(.085), 0, .036, t.slate);
  mass.loft(plate(.085), plate(.072), .036, .052, t.windows[3], { cap: true });
  for (const side of [-1, 1]) {
    const x = u + side * .053;
    const pin = rect(x - .012, x + .012, .022, -.002);
    mass.loft(pin, pin, .052, .065, t.silver, { cap: true });
  }
  const [x, z] = point(u, -.0385);
  shadows.pad(x, STREET, z, .17, .197, turn, .135, .74);
}

// The two rails carry the middle arm back to the end legs. Keep the
// whole assembly on the seat side of the planter and the glass wall.
function seat({ mass, colliders, shadows, shell }, frame, a, b) {
  const bench = face(mass, a, b);
  const { point, band, rect, length } = bench;
  const turn = Math.atan2(a[1] - b[1], b[0] - a[0]);
  seatSlats(mass, bench);
  for (const d of [.046, .335]) band(.14, length - .14, .352, .403, d + .024, t.slate, d - .024);
  for (const u of [.14, length / 2, length - .14]) {
    const plate = y => rect(u - .034, u + .034, seatRake(y) + .03, seatRake(y) - .03);
    const [x, z] = point(u);
    shell.add(frame.arm.clone(), x, 0, z, turn);
    if (u !== length / 2) {
      shell.add(frame.leg.clone(), x, 0, z, turn);
      seatFoot(mass, shadows, bench, u, turn);
    }
    band(u - .04, u + .04, .36, .42, .475, t.slate, -.02);
    mass.loft(plate(.38), plate(1.05), .38, 1.05, t.slate, { cap: true });
    band(u - .045, u + .045, .708, .779, .008, t.windows[2], -.081);
    band(u - .043, u + .043, .451, .469, .339, t.windows[2], .269);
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

function round(x, z, radius, sides = 10) {
  return Array.from({ length: sides }, (_, j) => {
    const a = j * Math.PI * 2 / sides;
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

// Both lines of standards and the smaller posts on the bow carry the
// same uplight. Turn the arm and the clipped corners of the reflector
// together so the broad edge always faces away from the glass.
function canopyUplight(mass, { point, rect }, s, d, side, radius = .138) {
  const [x, z] = point(s, d);
  const collar = extra => round(x, z, radius + extra, 16);
  const sleeve = collar(.033), seal = collar(.021);
  mass.loft(collar(.003), seal, 2.81, 2.895, t.windows[2]);
  mass.loft(seal, sleeve, 2.895, 2.923, t.slate);
  mass.loft(sleeve, sleeve, 2.923, 3.183, t.silver);
  mass.loft(sleeve, seal, 3.183, 3.201, t.windows[2]);
  mass.loft(seal, collar(.008), 3.201, 3.23, t.silver, { cap: true });

  // The pivot sits in the gap between the sleeve and the reflector.
  // Keep the tail of the bracket inside even the narrower hall sleeve.
  const at = (u, v) => point(s + side * u, d + side * v);
  const arm = (w, reach) => [at(-w, reach), at(w, reach), at(w, .09), at(-w, .09)];
  mass.loft(arm(.055, .28), arm(.068, .26), 2.978, 3.105, t.windows[2], { cap: true, soffit: true });
  tube(mass, at(-.084, .202), 3.038, at(.084, .202), 3.038, .037, t.silver);
  tube(mass, at(-.092, .202), 3.038, at(.092, .202), 3.038, .022, t.slate, .022, 6);

  const shade = (w, back, front, cut) => [
    at(-w + cut, front), at(w - cut, front), at(w, front - cut), at(w, back + cut),
    at(w - cut, back), at(-w + cut, back), at(-w, back + cut), at(-w, front - cut),
  ];
  const foot = shade(.113, .249, .492, .037), lip = shade(.242, .188, .729, .065);
  mass.loft(foot, lip, 2.94, 3.113, t.silver, { soffit: true });
  mass.loft(lip, lip, 3.113, 3.137, t.slate);
  const rim = shade(.232, .198, .719, .059), lens = shade(.195, .235, .682, .041);
  mass.loft(lip, rim, 3.137, 3.17, t.silver, { cap: true });
  mass.loft(lens, shade(.18, .25, .667, .033), 3.17, 3.2, t.lintel, { cap: true });

  // The cooling ribs follow the rake of the underside, from the
  // narrow throat to the folded edge above the boarding lane.
  for (const u of [-.066, -.022, .022, .066]) {
    const rib = v => rect(s + u - .006, s + u + .006, d + side * v + .018, d + side * v - .018);
    mass.loft(rib(.487), rib(.709), 2.946, 3.113, t.windows[3], { soffit: true });
  }
}

// At the bowed end keep each shoe inside the wall clearance. The
// straight sides already have free-standing standards at the tangent.
export function hallPost(mass, frame, top) {
  const offset = .13, radius = .093;
  const [x, z] = frame.point(0, offset);
  const shaft = round(x, z, radius, 16), shoe = round(x, z, .117, 16);
  mass.loft(shoe, shoe, 0, .084, t.slate);
  mass.loft(shoe, shaft, .084, .12, t.silver);
  mass.loft(shaft, shaft, .12, top - .13, t.windows[2]);
  mass.loft(shaft, round(x, z, .143, 16), top - .13, top + .04, t.silver);
  canopyUplight(mass, frame, 0, offset, 1, radius);
}

export function platformFittings(ctx, ring, ties) {
  const { axis, mass, shell, spans, height, center, shadows, colliders } = ctx;
  const { point } = axis;
  const frame = benchFrame();
  const column = (s, d, r, y, tone) => {
    const [x, z] = point(s, d);
    if (y < 2) mass.block(round(x, z, r), { top: y, tone, edges: false });
    else shell.add(standardShaft(r, y - .105, tone), x, (y + .105) / 2, z);
    const shoe = round(x, z, r + .043, 16), lip = round(x, z, r + .018, 16);
    mass.loft(shoe, shoe, 0, .079, t.slate);
    mass.loft(shoe, lip, .079, .105, t.windows[2]);
    mass.loft(lip, lip, .105, .135, t.silver, { cap: true });
    if (y > 2 && s >= spans[3]) {
      // The bearing plate and its four anchors sit inside the paver
      // square. Keep the plate below the existing raised shoe.
      const plate = r => axis.rect(s - r, s + r, d + r, d - r);
      mass.loft(plate(.26), plate(.247), .008, .04, t.slate, { cap: true });
      for (const a of [-.19, .19]) for (const b of [-.19, .19]) {
        const [u, v] = point(s + a, d + b);
        const nut = round(u, v, .027, 6);
        mass.loft(round(u, v, .041), round(u, v, .037), .04, .049, t.windows[3], { cap: true });
        mass.loft(nut, nut, .049, .066, t.silver, { cap: true });
      }
    }
    if (y < 2) {
      // Rolled shoulder on the short approach posts.
      const collar = (base, top, radius, finish) =>
        mass.block(round(x, z, radius), { base, top, tone: finish, edges: false });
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
      const neck = round(x, z, .157, 16), cap = round(x, z, .203, 16);
      mass.loft(neck, neck, y - .125, y - .085, t.slate, { soffit: true });
      const shoulder = round(x, z, .184, 16);
      mass.loft(neck, shoulder, y - .085, y - .071, t.windows[3]);
      mass.loft(shoulder, cap, y - .071, y - .032, t.silver);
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
  const plants = new Parts(), length = gardenLength;
  for (const s of gardens) {
    platformBase(ctx, s, center(s), length, 1.58);
    plantingBed(ctx, plants, s, center(s), length, ties);
  }
  ctx.group.add(plants.mesh(planterFinish(), 'Boarding island gardens'));
  berth(ctx, ring, 3);
  berth(ctx, ring, 21);
}
