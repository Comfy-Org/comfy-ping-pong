import * as THREE from 'three';
import { BUS_TRIM, axles } from '../Kinds.js';
import { vehicleShadowGeometry } from '../VehicleShadow.js';
import { bar, block, crossQuad, densify, extrudeProfile, holed, merge, sidePanel, sink, tint } from './Parts.js';
import { archLiners, sill } from './Arches.js';
import { deform } from './Shell.js';
import { AMBER, REVERSE, STOP, TAIL, lampGeometry } from './Lamps.js';
import { wingMirrors } from './Mirrors.js';
import { wheelFar, wheelGeo } from './Wheels.js';
import { openSide, vestibule } from './Boarding.js';
import { hull } from './Hull.js';

// ------------------------------------------------------------------ the bus

/**
 * How far the glass stands off the panel behind it, and a frame off the glass, by level of detail.
 * (As the lamps: close to they're millimetres apart, and further off they have to be more for the
 * depth buffer to keep them in order.)
 */
const PROUD = [0.004, 0.02, 0.05], FRAME = [0.012, 0.016, 0.03];
/**
 * The side display and the rear one are each a lit panel set into a dark surround, and close to the panel's
 * face is 7 mm out past the surround's. From the middle distance that is less than the depth buffer can
 * tell apart at the far end of the range, and the two would flicker: there the panel is this much thicker,
 * outwards. (From far off there is no surround. The display on the nose is 15 mm off its own wherever it has one.)
 *
 * And 16 mm is two of that buffer's steps at 75 m, which is still not enough to keep a dark face behind a lit one at
 * every distance. So from the middle distance a surround is a frame round its panel (`holed`): its face is cut away
 * behind the panel, whose sides go through it along the frame's inner edge. What is behind the panel's face then is the
 * paint or the glass, 36 mm back or more (on the nose, where the paint leans back, as far as NOSE_LIFT's `display`
 * says). The nose's surround also stops at the foot of its panel there. Close to it comes down 5 cm further, under the
 * paint, which is 1 to 12 mm over it: from 54 m on that foot came through the paint, a dark band under the display. So
 * the nose's frame is open below, a top and two legs, and each leg has a foot of its own.
 */
const DISPLAY_LIFT = [0, 0.009, 0];
/**
 * The nose is in layers: the band across the paint, the lamp panels over the band, the bumper across the panels' feet,
 * and the headlamps over panel and bumper. Close to, the faces of the four are 10, 5 and 10 mm apart. From the middle
 * distance the depth buffer's steps are up to 8 mm: bumper and panel would flicker through each other, and the others
 * have little to spare. There each face is 12 mm out past the one behind it, which is this much further out than it is
 * close to. (The band's face stays where it is, and its back goes `back` deeper into the nose: 12 mm behind the panels'
 * backs and not 4.)
 *
 * From far off the steps are centimetres (8 mm at 80 m, 12 mm at 100 m, 27 mm at 150 m), and the layers were as they are
 * close to, 5 and 10 mm apart: from 150 m the band had the panels and the headlamps in it, and the paint came through the
 * band. There a face is 50 mm out past what is behind it, as the glass is off its panels (PROUD), and no layer passes
 * behind another but the headlamps (NOSE_FAR). Band, panels and bumper are each as far out past the next as they are close
 * to, and all three 41 mm further out: the band is 50 mm off the paint at its top (the paint leans out as it rises) and more
 * below. The headlamps are 50 mm past the bumper, and the turn signals 54 mm or more off the paint.
 *
 * `display` is the one over the screen, which is on paint that leans back: close to, the paint is 14 mm behind the foot of
 * the lit panel's face and 66 mm behind its top, and the legs of the surround run down into the paint, which is 1 mm over
 * their faces at the panel's foot. From the middle distance the paint came through the foot of the panel in places from
 * 70 m and through the feet of the legs from 58 m, and from far off, where there is no surround, through a third of the
 * panel at 200 m. So from far off the panel is this much thicker, outwards: the paint is 51 mm behind it, as it is behind
 * the rest of the nose. (Thicker, and not moved: the panel's underside has to reach back to the paint.)
 *
 * From the middle distance the display was 30 mm thicker, frame and panel alike, which is what the far end of that range
 * needs. But the range begins at 26 m, where a pixel is 22 mm: as a bus came or went past there its display jumped
 * out or in by more than a pixel, and the shadow under it with it. Now the two are drawn thicker by the distance
 * (`standsOff` in VehicleLOD.js): by DISPLAY_STEPS of the depth buffer wherever they are, and by the 1.3 mm that the
 * paint is over the feet of the frame's legs as they are made (DISPLAY_SUNK), the panel as much as the frame. That
 * is 5 mm at 26 m, a quarter of a pixel, and 40 mm at 80 m, where the display is as it is from far off. Each of the
 * two is a draw of its own for that.
 */
const NOSE_LIFT = {
  band: [0, 0, 0.041], panel: [0, 0.002, 0.041], bumper: [0, 0.009, 0.041], lamp: [0, 0.011, 0.081], signal: [0, 0, 0.02], back: [0, 0.008, 0],
  display: [0, 0, 0.037],
};
const DISPLAY_STEPS = 5, DISPLAY_SUNK = 0.0013;
/**
 * From far off the band is cut back to what is seen of it. Close to it is one length that passes behind the lamp panels, runs
 * down behind the bumper with the panels' feet and on under the turn signals. From far off it is cut round the panels: it
 * runs across the nose above them, from one signal to the other (`in` from the body's sides), and comes down between them;
 * and it and the panels stand on the bumper's top. Nothing of the nose is then close behind another part, from ahead, from
 * the side or from above: a part 50 mm behind another still comes through it at 150 m, from straight ahead. (It is one
 * solid, not a box above and a box below: where two meet there is a face inside the band, and the sun's shadow of that
 * face falls on the band under it.)
 */
const NOSE_FAR = { in: 0.16 };
/**
 * The rear plate stands on the face of the rear bumper: close to and from the middle distance its face is 13.5 mm out
 * past the bumper's. From far off the depth buffer's steps are centimetres (12 mm at 100 m, 48 mm at 200 m), and a light
 * plate that near a dark bumper would flicker into it: there the plate is this much thicker, outwards, so that its face is
 * 50 mm out, as the glass is off its panels (PROUD).
 *
 * From the middle distance on, the bumper's face is also cut away under the plate (`holed`), whose sides go through it
 * along the hole's edge: nothing is behind the plate's face then but the paint, 10 cm back. (13.5 mm is two of the depth
 * buffer's steps at 75 m, and 50 mm is one at 200 m: from just below it at 67 m the bumper came through the lower quarter
 * of the plate, and from 150 m through a tenth of it.)
 */
const PLATE_LIFT = [0, 0, 0.0365];
/**
 * The tail is in layers as well: the engine grille on the paint, a lamp housing at each end of it, three round lamps on each
 * housing, and high up a stop lamp at each side and the display between them. Close to, the grille's face is 2 mm out past
 * the housings', whose inner 5 cm it covers; the lamps are 15 mm out past the housings; and the high stop lamps and the
 * display are 35 and 27 mm off the paint. The far hull had them so, where the depth buffer's steps are centimetres
 * (NOSE_LIFT): from 80 m the housings came through the grille's ends and the stop lamps were in pieces, and from 150 m the
 * high stop lamps and the display were going into the paint.
 *
 * From far off each face is this much further out. The grille's and the housings' are one face, 53 mm off the paint at the
 * grille's top (the paint leans out as it rises) and more below; the lamps are 50 mm out past that face, as the glass is
 * off its panels (PROUD); and the high stop lamps and the display are 51 mm off the paint where they are nearest it, the
 * lamps at their tops and the display where the tail meets the corner of the roof. And a housing is cut back to what is
 * seen of it, so that it is beside the grille and not behind it: above the grille's foot it begins at the grille's end,
 * and under the foot it runs in as far as it does close to. (It is one solid, as the band on the nose is: NOSE_FAR.)
 *
 * From the middle distance every face is where it is close to, and a housing is cut the same way. The grille's face was
 * 2 mm out past the housings' there too, where the depth buffer's steps are up to 8 mm: from 45 m a housing came through
 * each end of the grille. Standing the grille further off them did not cure it. It was tried 12, 16 and 20 mm out past them,
 * with the lamps out past it again, and each time a housing still came through in bands at some distance between 74 and
 * 80 m, where 20 mm is two and a half of the buffer's steps. With nothing behind the grille but the paint, 45 mm back or
 * more, there is nothing to come through.
 */
const TAIL_LIFT = { grille: [0, 0, 0.008], housing: [0, 0, 0.01], lamp: [0, 0, 0.045], high: [0, 0, 0.016], display: [0, 0, 0.024] };

/**
 * A bus's doors, on its kerb side: each from its rear edge to its front, along the bus. A door's frame stands
 * DOOR_FRAME past it at each end, and the window band stops for the frame.
 */
export function busDoors(k) {
  const [, zr] = axles(k), front = k.L / 2 - 0.25;
  return [[front - 1.2, front], [zr + k.r + 0.35, zr + k.r + 1.55]];
}
export const DOOR_FRAME = 0.05;

/** What is left of the length from `from` to `to` when the `gaps` are taken out of it, as lengths, each cut again wherever one of `at` falls inside it. (Nothing under two centimetres is kept.) */
function lengths(from, to, gaps = [], at = []) {
  const stops = [from, to, ...at.filter((z) => z > from && z < to)];
  for (const [lo, hi] of gaps) stops.push(...[lo, hi].filter((z) => z > from && z < to));
  stops.sort((a, b) => a - b);
  const kept = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, b] = [stops[i], stops[i + 1]], mid = (a + b) / 2;
    if (b - a > 0.02 && !gaps.some(([lo, hi]) => mid > lo && mid < hi)) kept.push([a, b]);
  }
  return kept;
}

/** A flat four-cornered patch that faces the way `out` points: in one colour, or the paint's with none. */
function patch(corners, out, color) {
  const [a, b, c, d] = corners.map((p) => new THREE.Vector3(...p));
  const facing = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)).dot(new THREE.Vector3(...out)) > 0;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute((facing ? [a, b, c, a, c, d] : [a, c, b, a, d, c]).flatMap((p) => p.toArray()), 3));
  geo.computeVertexNormals();
  return color ? tint(geo, color) : geo;
}

/**
 * What a bus carries on its roof: the housing of the hybrid's batteries and, ahead of it, the air
 * conditioning. Each is `w` wide, `h` high and `d` long on the roof about `z`; its sides lean in
 * by `lean` and its nose and tail are raked by `rake`, so it is a fairing and not a crate. There
 * is a grille in its top: from `grille[0]` to `grille[1]` ahead of the rear end of the top, and
 * `grille[2]` to each side of the middle. That much of a unit is there at every distance.
 *
 * From the middle distance and nearer, the air conditioning's grille is over two fans (`fans`:
 * how far each is from the middle, and how big round) and louvres let its air in low on each
 * side, the grille the batteries' cooling air leaves by is slatted, and a cable trunk runs from
 * one unit to the other. Close to, the fans are in shrouds under guards, the louvres have their
 * slats, the batteries are seen to be under two covers held down by catches, and each unit
 * stands over a gap.
 */
export function roofUnits(k) {
  return {
    battery: { w: k.W * 0.7, h: 0.32, d: 3.4, z: -1.2, lean: 0.06, rake: [0.3, 0.12], grille: [0.1, 0.6, 0.7] },
    cooler: { w: k.W * 0.62, h: 0.26, d: 1.8, z: k.L / 2 - 3.0, lean: 0.05, rake: [0.26, 0.1], grille: [0.1, 0.86, 0.66], fans: [0.33, 0.295] },
  };
}

/**
 * What is on the roof units, by colour: the dark of a grille, the fans' metal, a slat, a catch,
 * and the gap a unit stands over (its covers' joints are as dark). `trunk` is how wide and how
 * high the cable trunk between the two is.
 */
export const ROOF = { grille: '#17181a', fan: '#3a3c3f', slat: '#4a4d51', catch: '#c9ccce', gap: '#0e0f10', trunk: [0.16, 0.05] };

/**
 * A roof unit, built (`y`: how high the roof is). `faces` are its six, in the paint. (Nothing
 * sees the one under it, but it is what the unit's shadow is cast by: a shadow is drawn from the
 * faces that are turned away from the light.) `top`, `side` and `end` lay a patch on one of the
 * others, `lift` off it. On a side or an end a patch is from `t0` to `t1` of the way up (0 at the
 * foot, 1 at the head) and no wider than the face is there. `head` is how high the top is,
 * `span` where the top ends ([rear, front]), `half` half its width and `foot` where the unit
 * ends on the roof.
 */
function roofUnit({ w, h, d, z, lean, rake: [nose, tail] }, y) {
  const x0 = w / 2, zf = z + d / 2, zr = z - d / 2, y1 = y + h;
  const half = (t) => x0 - lean * t, front = (t) => zf - nose * t, rear = (t) => zr + tail * t;
  const corner = (sx, sz, t) => [sx * half(t), y + h * t, sz > 0 ? front(t) : rear(t)];
  const top = (z0, z1, across, lift, color) => patch([[-across, y1 + lift, z0], [across, y1 + lift, z0], [across, y1 + lift, z1], [-across, y1 + lift, z1]], [0, 1, 0], color);
  const side = (s, z0, z1, t0, t1, lift, color) => {
    const slope = Math.hypot(h, lean);
    const at = (zz, t) => [s * (half(t) + lift * h / slope), y + h * t + lift * lean / slope, Math.min(front(t), Math.max(rear(t), zz))];
    return patch([at(z0, t0), at(z1, t0), at(z1, t1), at(z0, t1)], [s, 0, 0], color);
  };
  const end = (f, across, t0, t1, lift, color) => {
    const run = f > 0 ? nose : tail, slope = Math.hypot(h, run);
    const at = (sx, t) => [sx * Math.min(across, half(t)), y + h * t + lift * run / slope, (f > 0 ? front(t) : rear(t)) + f * lift * h / slope];
    return patch([at(-1, t0), at(1, t0), at(1, t1), at(-1, t1)], [0, 0, f], color);
  };
  const faces = [
    patch([corner(-1, 1, 1), corner(1, 1, 1), corner(1, -1, 1), corner(-1, -1, 1)], [0, 1, 0]),
    ...[-1, 1].map((s) => patch([corner(s, -1, 0), corner(s, 1, 0), corner(s, 1, 1), corner(s, -1, 1)], [s, 0, 0])),
    ...[-1, 1].map((f) => patch([corner(-1, f, 0), corner(1, f, 0), corner(1, f, 1), corner(-1, f, 1)], [0, 0, f])),
    patch([corner(-1, 1, 0), corner(1, 1, 0), corner(1, -1, 0), corner(-1, -1, 0)], [0, -1, 0]),
  ];
  return { faces, top, side, end, head: y1, span: [rear(1), front(1)], half: half(1), foot: [zr, zf] };
}

/**
 * A 40-foot low-floor city bus, at a level of detail (as geometry/Car.js: 0 near, 1 middle, 2 far).
 *
 * Its boxes are `block`s, of six faces each. A car's box is cut into short lengths where it runs
 * across the car, to bend with the sweep of a bumper. A bus's ends are square (Shell.js gives it
 * no sweep): a box across it stays straight when the body is bent, and cutting one up bought
 * nothing but triangles.
 */
export function buildBus(k, level = 0, band = BUS_TRIM, boarding = false) {
  const { L, W, H } = k;
  const [zf, zr] = axles(k);
  const F = L / 2, B = -L / 2;
  const near = level === 0, far = level === 2;
  const proud = PROUD[level], frame = proud + FRAME[level];

  const lower = [
    [B + 0.05, k.clr + 0.1],
    [B + 0.25, k.clr],
    ...sill(k, [zr, zf]),
    [F - 0.15, k.clr],
    [F, k.clr + 0.15],
    [F + 0.03, 1.1],
    [F - 0.02, H - 0.55], // the windshield, raked back a touch
    [F - 0.15, H - 0.05],
    [F - 0.4, H],
    [B + 0.3, H],
    [B + 0.05, H - 0.08],
    [B, H - 0.4],
  ];
  const profile = densify(lower, far ? 2.5 : 0.4);
  const body = [extrudeProfile(profile, W, far ? 0 : 0.12)];
  const leaves = near && boarding ? [] : null, entries = [];
  // On the roof: the batteries' housing, and ahead of it the air conditioning. (What is on them
  // is further down, with the rest of the trim.)
  const units = roofUnits(k), battery = roofUnit(units.battery, H), cooler = roofUnit(units.cooler, H);
  body.push(...battery.faces, ...cooler.faces);

  const glass = [];
  const bulk = [];
  const trim = far ? sink() : [];
  const fine = near ? [] : sink();
  const lights = [];
  const stops = [];
  const plus = [], minus = [];
  const dark = '#17181a', seam = '#0e0f10', alloy = '#2a2d30';

  // The window band, front door to the engine bay. The glass is bonded on, and the posts and
  // rails between the panes stand a little proud of it.
  const y0 = 1.3, y1 = H - 0.35;
  const front = F - 0.25;
  const rearEnd = B + 1.7;
  const x = W / 2;
  const posts = [];
  for (let zz = front - 1.35; zz > rearEnd + 0.3; zz -= 1.42) posts.push(zz);
  const edges = [front, ...posts, rearEnd];
  // Doors on the kerb side (+x): the front door ahead of the first post, a rear door mid-bus.
  const doors = busDoors(k);
  // A door has a frame of its own, and on the door side the band stops for it: its panes, its
  // posts and its rails end at one side of the frame and start again at the other. (The band
  // ran on behind the doors. A pane lay in each door's glass and through its frame, so that
  // the frame's posts were cut off half way down; and the rail under the panes crossed the
  // leaves, and on the front door lay in their glass: two colours in one plane.)
  const frames = doors.map(([lo, hi]) => [lo - DOOR_FRAME, hi + DOOR_FRAME]);
  // (A rail has a corner wherever the panes beside it have one: at the two ends of the pane at
  // the nose, where the body starts to draw in. In one length from end to end it cut that
  // corner, and by the nose it was behind the glass it stands off.)
  const corners = [edges[1] + 0.05, edges[0] - 0.05];
  for (const s of [-1, 1]) {
    const kept = (from, to, at) => lengths(from, to, s > 0 ? frames : [], at);
    const rail = (z0, z1, lo, hi) => tint(sidePanel([[z0, lo], [z1, lo], [z1, hi], [z0, hi]], s * (x + frame), s), seam);
    for (const [z0, z1] of kept(rearEnd - 0.04, front + 0.04, corners)) (far ? bulk : trim).push(rail(z0, z1, y1, y1 + 0.05), rail(z0, z1, y0 - 0.04, y0));
    for (const edge of edges) for (const [z0, z1] of kept(edge - 0.05, edge + 0.05)) (far ? bulk : trim).push(rail(z0, z1, y0, y1));
    for (let i = 0; i < edges.length - 1; i++) for (const [z0, z1] of kept(edges[i + 1] + 0.05, edges[i] - 0.05)) {
      glass.push(sidePanel([[z0, y0], [z1, y0], [z1, y1], [z0, y1]], s * (x + proud), s));
      // The top third of each window tips in to open: a bar across marks where. (What is left of a pane beside a door is too narrow to open.)
      if (z1 - z0 > 0.5) fine.push(block(0.014, 0.03, z1 - z0, s * (x + proud + 0.007), y1 - 0.36, (z0 + z1) / 2, alloy));
    }
  }
  const bottom = k.clr + .1, top = y1 + .05, head = top - .07, floor = bottom + .015;
  if (leaves) body.push(openSide(body[0], profile, .12, x, doors, floor, head));
  for (const [z0, z1] of doors) {
    // Door: a black frame, two glazed leaves that meet on a rubber seal, a plain kick panel under each.
    const mid = (z0 + z1) / 2;
    const post = (a, b, lo, hi, lift, color) => tint(sidePanel([[a, lo], [b, lo], [b, hi], [a, hi]], x + lift, 1), color);
    if (leaves) {
      entries.push(vestibule(k, trim, leaves, z0, z1, floor, head, band));
      // High repeaters remain visible from the pavement when the
      // doors are tucked inside and the bus is about to merge.
      trim.push(block(.065, .136, .32, x, head + .19, mid, alloy));
      plus.push(block(.044, .074, .246, x + .032, head + .19, mid, AMBER));
      continue;
    }
    // (The seal stops under the head of the frame. It ran up over it, in the same plane.)
    (far ? bulk : trim).push(post(z0 - DOOR_FRAME, z1 + DOOR_FRAME, head, top, frame + 0.004, seam), post(z0 - DOOR_FRAME, z0 + 0.04, bottom, top, frame + 0.004, seam),
      post(z1 - 0.04, z1 + DOOR_FRAME, bottom, top, frame + 0.004, seam), post(mid - 0.02, mid + 0.02, bottom, head, frame + 0.004, '#050506'));
    for (const [a, b] of [[z0, mid - 0.02], [mid + 0.02, z1]]) {
      glass.push(sidePanel([[a + 0.04, k.clr + 0.45], [b - 0.04, k.clr + 0.45], [b - 0.04, head], [a + 0.04, head]], x + proud, 1));
      (far ? bulk : trim).push(post(a + 0.04, b - 0.04, bottom, k.clr + 0.45, proud, band));
      fine.push(block(0.02, 0.5, 0.03, x + proud + 0.016, 1.25, a === z0 ? b - 0.12 : a + 0.12, '#c9ccce')); // the grab handle inside each leaf
    }
  }
  // What is on the roof units. Each has the dark of a grille in its top, at every distance: over
  // the condenser's fans at the back of the air conditioning, and where the batteries' cooling
  // air leaves at the back of theirs.
  const grille = (unit, [from, to]) => [unit.span[0] + from, unit.span[0] + to];
  const fans = grille(cooler, units.cooler.grille), outlet = grille(battery, units.battery.grille);
  (far ? bulk : trim).push(cooler.top(fans[0], fans[1], units.cooler.grille[2], proud, ROOF.grille), battery.top(outlet[0], outlet[1], units.battery.grille[2], proud, ROOF.grille));
  // The rest is not there from far off. What lies on a grille stands off it, and further off it
  // from the middle distance than close to, as a panel does off the body.
  if (!far) {
    const stand = proud + (near ? 0.006 : 0.012);
    // Two fans side by side. Close to, each is in a shroud that stands off the lid under a guard
    // of two bars; from the middle distance it is the ring of its shroud and its hub, lying flat.
    const [out, round] = units.cooler.fans, mid = (fans[0] + fans[1]) / 2;
    for (const s of [-1, 1]) {
      const over = (geo, up, color = ROOF.fan) => tint(geo.translate(s * out, cooler.head + up, mid), color);
      const flat = (geo) => geo.rotateX(-Math.PI / 2);
      if (!near) {
        trim.push(over(flat(new THREE.RingGeometry(round - 0.05, round, 12)), stand), over(flat(new THREE.CircleGeometry(0.07, 6)), stand));
        continue;
      }
      fine.push(over(flat(new THREE.CircleGeometry(round - 0.04, 20)), 0.01, '#0b0b0c'));
      fine.push(over(new THREE.CylinderGeometry(round - 0.01, round, 0.03, 20, 1, true), 0.015), over(flat(new THREE.RingGeometry(round - 0.045, round - 0.01, 20)), 0.03));
      fine.push(over(flat(new THREE.CircleGeometry(0.07, 10)), 0.036));
      for (const turn of [Math.PI / 4, -Math.PI / 4]) fine.push(over(new THREE.BoxGeometry(2 * round - 0.05, 0.008, 0.022).rotateY(turn), 0.03));
    }
    // Its air comes in through louvres low on each side (their slats are close to only), and
    // close to the cover ahead of the fans is seen to lift off.
    const cover = fans[1] + 0.1;
    fine.push(cooler.top(cover - 0.007, cover + 0.007, cooler.half, 0.004, ROOF.gap));
    for (const s of [-1, 1]) {
      fine.push(cooler.side(s, cover - 0.007, cover + 0.007, 0, 1, 0.004, ROOF.gap));
      trim.push(cooler.side(s, fans[0] + 0.1, cover + 0.5, 0.26, 0.8, proud, ROOF.gap));
      for (const t of [0.36, 0.5, 0.64]) fine.push(cooler.side(s, fans[0] + 0.12, cover + 0.48, t, t + 0.07, 0.009, ROOF.slat));
    }
    // The batteries are under two covers, each held down by a pair of catches a side (close to),
    // and the grille behind them is slatted.
    const covers = [outlet[1] + 0.12, (outlet[1] + 0.12 + battery.span[1]) / 2], length = covers[1] - covers[0];
    for (const zz of covers) {
      fine.push(battery.top(zz - 0.007, zz + 0.007, battery.half, 0.004, ROOF.gap));
      for (const s of [-1, 1]) {
        fine.push(battery.side(s, zz - 0.007, zz + 0.007, 0, 1, 0.004, ROOF.gap));
        for (const along of [0.2, 0.8]) fine.push(battery.side(s, zz + along * length - 0.035, zz + along * length + 0.035, 0.14, 0.32, 0.006, ROOF.catch));
      }
    }
    for (let zz = outlet[0] + 0.08; zz < outlet[1] - 0.05; zz += 0.115) trim.push(battery.top(zz - 0.02, zz + 0.02, units.battery.grille[2] - 0.04, stand, ROOF.slat));
    // Each stands on the roof over a dark gap (close to), and a trunk in the roof's own paint
    // carries the cables from one to the other.
    for (const unit of [battery, cooler]) {
      for (const s of [-1, 1]) fine.push(unit.side(s, -F, F, 0, 0.1, 0.003, ROOF.gap), unit.end(s, W, 0, 0.1, 0.003, ROOF.gap));
    }
    const [wide, high] = ROOF.trunk;
    body.push(new THREE.BoxGeometry(wide, high, cooler.foot[0] - battery.foot[1] + 0.08).translate(0, H + high / 2, (cooler.foot[0] + battery.foot[1]) / 2));
  }
  // Wipers, windshield and blank destination displays.
  glass.push(crossQuad([F + 0.03, 1.2], [F - 0.02, H - 0.6], W, 0.12, [0.012, 0.03, 0.06][level]));
  // Each wiper is a long blade parked across the foot of its pane, on a pair of arms that keep
  // it upright as it sweeps.
  for (const s of [-1, 1]) {
    const face = (xx, yy, proud) => [xx, yy, F + 0.03 - (yy - 1.2) * 0.05 / (H - 1.8) + 0.012 + proud];
    fine.push(bar(face(s * 0.12, 1.29, 0.014), face(s * 1.02, 1.37, 0.014), 0.03, 0.02, dark, [0, 0, 1]));
    for (const dx of [-0.035, 0.035]) fine.push(bar(face(s * 0.2 + dx, 1.13, 0.012), face(s * 0.57 + dx, 1.33, 0.03), 0.016, 0.012, '#26292b', [0, 0, 1]));
    fine.push(block(0.11, 0.05, 0.03, s * 0.2, 1.13, F + 0.045, '#1d1f21'));
  }
  fine.push(block(0.03, 0.9, 0.02, 0, 1.75, F + 0.03, seam)); // the screen is two panes
  // The displays show nothing: no route, no number, no place.
  // (From the middle distance a surround is a frame round its panel, and the nose's stops at its panel's foot: DISPLAY_LIFT.
  // The nose's frame and panel are parts of their own there, which stand off the paint by the distance: NOSE_LIFT. And from
  // far off the panel is thicker.)
  const framed = level === 1, brow = NOSE_LIFT.display[level], standing = [];
  const panel = block(W * 0.76, 0.2, 0.02 + brow, 0, H - 0.32, F - 0.05 + brow / 2, '#815429');
  if (framed) {
    const frame = holed(W * 0.82, 0.25, 0.03, 0, H - 0.295, F - 0.07, '#0b0b0c', '+z', { x: [-W * 0.38, W * 0.38], y: [H - 0.42, H - 0.22] });
    standing.push({ name: 'surround', of: 'trim', parts: [frame], back: F - 0.085, deep: 0.03 }, { name: 'display', of: 'lamps', parts: [panel], back: F - 0.06, deep: 0.02 });
  } else {
    trim.push(block(W * 0.82, 0.3, 0.03, 0, H - 0.32, F - 0.07, '#0b0b0c'));
    lights.push(panel);
  }
  const lift = DISPLAY_LIFT[level];
  // (From far off the faces on the tail are further out: TAIL_LIFT.)
  const tail = Object.fromEntries(Object.entries(TAIL_LIFT).map(([layer, out]) => [layer, out[level]]));
  if (framed) trim.push(holed(0.012, 0.26, 1.2, x + frame + 0.004, y1 - 0.2, front - 1.95, '#0b0b0c', '+x', { y: [y1 - 0.29, y1 - 0.11], z: [front - 2.5, front - 1.4] }));
  else trim.push(block(0.012, 0.26, 1.2, x + frame + 0.004, y1 - 0.2, front - 1.95, '#0b0b0c'));
  lights.push(block(0.01 + lift, 0.18, 1.1, x + frame + 0.012 + lift / 2, y1 - 0.2, front - 1.95, '#815429'));
  if (framed) trim.push(holed(0.5, 0.26, 0.02, 0, H - 0.4, B - 0.01, '#0b0b0c', '-z', { x: [-0.21, 0.21], y: [H - 0.49, H - 0.31] }));
  else trim.push(block(0.5, 0.26, 0.02, 0, H - 0.4, B - 0.01, '#0b0b0c'));
  lights.push(block(0.42, 0.18, 0.01 + lift + tail.display, 0, H - 0.4, B - 0.022 - (lift + tail.display) / 2, '#815429'));

  wingMirrors(k, far ? sink() : body, trim, far ? sink() : glass, { plus: sink(), minus: sink() }, level);
  // Break the belt and skirt around the wheel openings and boarding doors.
  for (const s of [-1, 1]) {
    // (They stop at a door's frame, as the band over them does. They ran on five centimetres under its posts, and showed through them.)
    const [a, b] = s > 0 ? frames[1] : [0, 0];
    const end = s > 0 ? frames[0][0] : F - .4;
    for (const [lo, hi] of [[B + .4, zr - .63], [zr + .63, a], [b, zf - .63], [zf + .63, end]]) {
      if (hi <= lo) continue;
      (far ? bulk : trim).push(block(.012, .18, hi - lo, s * (x + .008 + proud), k.clr + .12, (lo + hi) / 2, dark));
    }
    for (const [lo, hi] of [[B + .4, a], [b, end]]) {
      (far ? bulk : trim).push(block(.012, .12, hi - lo, s * (x + .008 + proud), y0 - .1, (lo + hi) / 2, band));
    }
    // Side markers: amber along the flank, red at the tail. The foremost flashes with the turn signal.
    for (const z of [B + .45, zr + .85, zf - .85, F - .35]) {
      if (leaves && s > 0 && z > F - 1) continue; // keep the doorway clear
      const lamp = block(.025, .052, .14, s * (x + .014 + proud), .69, z, z < B + 1 ? '#a8101a' : z > F - 1 ? AMBER : '#ff9b2e');
      (z > F - 1 ? (s > 0 ? plus : minus) : lights).push(lamp);
    }
    stops.push(block(.17, .085, .032 + tail.high, s * (x - .25), H - .49, B - .018 - tail.high / 2, STOP));
    // Clearance lamps at the corners of the roof.
    if (near) {
      lights.push(block(.1, .04, .03, s * (x - .32), H - .11, F - .33, '#ffb347'));
      lights.push(block(.1, .04, .03, s * (x - .32), H - .13, B + .07, '#c9141f'));
    }
  }
  if (near) for (const xx of [-.22, 0, .22]) { // and the three identification lamps between them
    lights.push(block(.07, .035, .03, xx, H - .1, F - .34, '#ffb347'));
    lights.push(block(.07, .035, .03, xx, H - .13, B + .07, '#c9141f'));
  }
  trim.push(...archLiners(k, [zf, zr], W - 0.16));
  (far ? bulk : trim).push(block(W - 2 * k.tw - 0.3, 0.2, L - 1.2, 0, k.clr / 2 + 0.06, 0, '#0d0d0e'));
  // The band across the nose passes behind the lamp panels and stops short of their outer ends:
  // its face is a centimetre back from theirs and each end a centimetre in from theirs (two
  // colours in one surface flicker), and its back is inside the nose, behind theirs. (From the
  // middle distance the layers of the nose are further apart: NOSE_LIFT.)
  const nose = Object.fromEntries(Object.entries(NOSE_LIFT).map(([layer, lift]) => [layer, lift[level]]));
  // (From far off the band is cut round the panels, and it and they stand on the bumper's top, `ledge`: NOSE_FAR. Its outline
  // is [x, y], from the top of one panel down between the two and out over the other; `a` is its end and `p` a panel's inner end.)
  const ledge = k.clr + 0.21;
  if (far) {
    const a = W / 2 - NOSE_FAR.in, p = W / 2 - 0.58, deep = 0.034 + nose.band;
    const outline = [[-a, 0.67], [-p, 0.67], [-p, ledge], [p, ledge], [p, 0.67], [a, 0.67], [a, 0.78], [-a, 0.78]].map(([x, y]) => new THREE.Vector2(x, y));
    bulk.push(tint(new THREE.ExtrudeGeometry(new THREE.Shape(outline), { depth: deep, bevelEnabled: false, steps: 1 }).translate(0, 0, F + 0.025 + nose.band - deep), band));
  } else trim.push(block(W - 0.22, 0.32, 0.034 + nose.back, 0, 0.62, F + 0.008 - nose.back / 2, band));
  (far ? bulk : trim).push(block(W * 0.9, 0.18, 0.08 + nose.bumper, 0, k.clr + 0.12, F + nose.bumper / 2, dark));
  // (From the middle distance on, the rear bumper's face is cut away under the plate that stands on it: PLATE_LIFT.)
  if (near) trim.push(block(W * 0.9, 0.18, 0.08, 0, k.clr + 0.12, B, dark));
  else (far ? bulk : trim).push(holed(W * 0.9, 0.18, 0.08, 0, k.clr + 0.12, B, dark, '-z', { x: [-0.155, 0.155], y: [k.clr + 0.0425, k.clr + 0.1975] }));
  (far ? bulk : trim).push(block(W * 0.8, 0.9, 0.02 + tail.grille, 0, 1.25, B - 0.012 - tail.grille / 2, '#4a4d51')); // engine grille
  for (let j = 0; j < 6; j++) fine.push(block(W * 0.78, 0.02, 0.02, 0, 0.88 + j * 0.15, B - 0.025, '#2b2d30'));
  // A blank plate on the face of the rear bumper: in the middle of it, and 13 mm out past it, as a box truck's is on its
  // front bumper. (Its face was 20 mm inside the bumper, and it stood 3 cm higher: only its top edge showed.) It is in the
  // far hull as well, or it would go out as the bus passed 80 m; and it is thicker there (PLATE_LIFT).
  const thicker = PLATE_LIFT[level];
  (far ? bulk : trim).push(block(0.31, 0.155, 0.015 + thicker, 0, k.clr + 0.12, B - 0.046 - thicker / 2, '#ecebe4'));

  // Folded bike rack on the nose: two trays and the arm.
  const bx = F + 0.16;
  for (const yy of [0.52, 0.72]) trim.push(block(1.5, 0.04, 0.05, 0, yy, bx, '#2b2d30'));
  for (const xx of [-0.7, 0.7]) trim.push(block(0.04, 0.5, 0.05, xx, 0.62, bx - 0.02, '#2b2d30'));
  trim.push(block(0.06, 0.55, 0.06, 0, 0.75, bx + 0.04, '#3a3c3f'));

  if (leaves) {
    // Folded wheel cradles, spring arms and the release handle.
    for (const s of [-1, 1]) {
      trim.push(block(.12, .15, .2, s * .47, .45, bx - .052, alloy),
        bar([s * .1, .54, bx + .06], [s * .61, .87, bx + .06], .033, .034, alloy),
        block(.13, .055, .06, s * .62, .87, bx + .06, '#c9ccce'));
      for (const h of [.52, .72]) {
        trim.push(block(.38, .026, .074, s * .49, h - .053, bx + .026, alloy));
        for (const xx of [.31, .67]) trim.push(block(.027, .13, .065, s * xx, h, bx + .03, alloy));
      }
    }
    trim.push(block(.25, .057, .08, 0, 1.019, bx + .04, '#ffb347'));
  }

  // Head and tail lamps: round, in pairs at the front and in a column of three at each rear corner.
  const round = (r, depth, xx, yy, zz, color, facing, sides = 16) =>
    tint(new THREE.CylinderGeometry(r, r, depth, sides).rotateX(facing * Math.PI / 2).translate(xx, yy, zz), color);
  // A round lamp on the tail keeps its shape. The bend draws the body in across by a different amount at each height
  // (deform), and by 4% more just under the belt than over it. The stop lamp is half above the belt and half below: it was
  // in two halves, the lower 35 mm nearer the middle of the bus than the upper, and the amber lamp under it leaned. Each of
  // these lamps is drawn in as a whole, by as much as the body is half way up from its sill to its belt, where its sides are
  // fullest: so the three in a housing are in one line. (Before the bend each corner is moved across by as much as the bend
  // is going to move it too far, or not far enough: `bent` is how far out the bend leaves a corner that is a metre out, at each
  // [height, place along], and it is asked for each corner and for one at that height.)
  const bent = (places) => {
    const at = new Float32Array(places.flatMap(([yy, zz]) => [1, yy, zz]));
    const probe = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3)).setAttribute('normal', new THREE.BufferAttribute(new Float32Array(at.length), 3));
    const out = deform(probe, k).attributes.position;
    return places.map((_, i) => out.getX(i));
  };
  const whole = (lamp) => {
    const p = lamp.attributes.position, places = [];
    for (let i = 0; i < p.count; i++) places.push([p.getY(i), p.getZ(i)], [(k.clr + k.belt) / 2, p.getZ(i)]);
    const out = bent(places);
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * out[i * 2 + 1] / out[i * 2]);
    return lamp;
  };
  for (const s of [-1, 1]) {
    (far ? bulk : trim).push(block(0.48, far ? 0.67 - ledge : 0.24, 0.04 + nose.panel, s * (W / 2 - 0.34), far ? (0.67 + ledge) / 2 : 0.55, F + 0.015 + nose.panel / 2, '#0f1215'));
    for (const xx of [W / 2 - 0.43, W / 2 - 0.25]) {
      fine.push(round(0.082, 0.03, s * xx, 0.55, F + 0.03, '#b9c3c9', 1));
      lights.push(round(0.066, 0.036 + nose.lamp, s * xx, 0.55, F + 0.032 + nose.lamp / 2, '#fffaf0', 1, far ? 6 : 14));
    }
    (s > 0 ? plus : minus).push(block(0.12, 0.08, 0.04 + nose.signal, s * (W / 2 - 0.1), 0.75, F + 0.03 + nose.signal / 2, AMBER));
    // The lamp housing at this end of the grille. (From the middle distance on it is cut round the grille's corner: TAIL_LIFT.
    // Its outline is [x, y], out from the middle: `a` is its inner end, `g` the grille's end, 0.8 the grille's foot, and `b` its
    // outer end. Above the foot its edge lies along the grille's end, which is one straight edge from the grille's foot to its
    // top, 1.7 up. By there the body leans in further than it does by the housing's top: begun at `g` all the way up, the
    // housing was up to 2 mm clear of the grille after the bend, and from straight behind the paint showed between them as
    // a faint line. `beside` is where the housing's top corner is made, for the bend to leave it on the grille's end.)
    const tx = s * (W / 2 - 0.19);
    if (!near) {
      const a = W / 2 - 0.31, g = W * 0.4, b = W / 2 - 0.07, deep = 0.03 + tail.housing;
      const [foot, head, here] = bent([[0.8, B], [1.7, B], [1.33, B]]);
      const beside = g * (foot + (head - foot) * (1.33 - 0.8) / (1.7 - 0.8)) / here;
      const outline = [[a, 0.67], [b, 0.67], [b, 1.33], [beside, 1.33], [g, 0.8], [a, 0.8]].map(([xx, yy]) => new THREE.Vector2(s * xx, yy));
      (far ? bulk : trim).push(tint(new THREE.ExtrudeGeometry(new THREE.Shape(outline), { depth: deep, bevelEnabled: false, steps: 1 }).translate(0, 0, B + 0.01 - deep), '#101214'));
    } else trim.push(block(0.24, 0.66, 0.03, tx, 1.0, B - 0.005, '#101214'));
    stops.push(whole(round(0.085, 0.03 + tail.lamp, tx, 1.2, B - 0.02 - tail.lamp / 2, STOP, -1, far ? 6 : 14)));
    fine.push(whole(round(0.05, 0.034, tx, 1.2, B - 0.02, TAIL, -1)));
    (s > 0 ? plus : minus).push(whole(round(0.085, 0.03 + tail.lamp, tx, 1.0, B - 0.02 - tail.lamp / 2, AMBER, -1, far ? 6 : 14)));
    lights.push(whole(round(0.085, 0.03 + tail.lamp, tx, 0.8, B - 0.02 - tail.lamp / 2, REVERSE, -1, far ? 6 : 14)));
  }

  // The steering axle has single wheels; the driven axle a pair each side.
  const wheelAt = [-1, 1].flatMap((s) => [[s * (W / 2 - k.tw / 2 - 0.08), zf, false], [s * (W / 2 - k.tw / 2 - 0.08), zr, true]]);
  if (far) return hull(k, { body, glass, bulk, lights: [...lights, ...plus, ...minus], stops }, wheelAt);

  const parts = { body: merge(body), glass: merge(glass), trim: merge([...trim, ...(near ? fine : [])]) };
  for (const key in parts) deform(parts[key], k);
  const lit = lampGeometry({ fixed: lights, stops, plus, minus, entries }, k);
  if (!near) {
    const still = wheelAt.map(([xx, zz, dual]) => wheelFar(k.r, k.tw, 'truck', { dual }).rotateY(xx < 0 ? Math.PI : 0).translate(xx, k.r, zz));
    parts.trim = merge([parts.trim, ...still]);
    // What stands off by the distance: { name, of, geometry, back, deep, steps, sunk }, `of` the mesh it would else be part of.
    return { ...parts, ...lit, standing: standing.map(({ parts: own, ...part }) => ({ ...part, geometry: deform(merge(own), k), steps: DISPLAY_STEPS, sunk: DISPLAY_SUNK })) };
  }
  return {
    ...parts,
    ...lit,
    leaves,
    shadow: vehicleShadowGeometry(k),
    wheel: wheelGeo(k.r, k.tw, 'truck'),
    wheelDual: wheelGeo(k.r, k.tw, 'truck', { dual: true }),
    wheelAt,
  };
}
