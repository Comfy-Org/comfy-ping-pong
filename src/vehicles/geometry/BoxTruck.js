import * as THREE from 'three';
import { axles } from '../Kinds.js';
import { vehicleShadowGeometry } from '../VehicleShadow.js';
import { bar, block, cbox, clipZ, crossQuad, densify, extrudeProfile, flip, lerp2, merge, sidePanel, sink, tint } from './Parts.js';
import { archLiners, sill } from './Arches.js';
import { deform } from './Shell.js';
import { AMBER, REVERSE, STOP, TAIL, lampGeometry } from './Lamps.js';
import { wingMirrors } from './Mirrors.js';
import { wheelFar, wheelGeo } from './Wheels.js';
import { hull } from './Hull.js';
import { FIGURES } from './Occupant.js';

// ------------------------------------------------------------------ the box truck

/**
 * How far the cab's glass stands off the panel behind it, by level of detail; and, behind the
 * glass, the dark of the cab and what shows against it. (The cab is a solid shape: its inside is
 * drawn on it under the panes, 3 mm apart close to (the game's depth buffer tells 1 mm apart at
 * the 26 m where the near level ends) and further apart further off.)
 */
const PROUD = [0.009, 0.02, 0.05], DARK = [0.003, 0.008], SEATED = 0.006;
const CAB = '#131517', CLOTH = '#2c2f31';

/**
 * The door that closes the back of the box, and rolls up under its roof: how far into the rear
 * frame it is set, the header it goes up behind, and the panels it is hinged in. Between two
 * panels is a groove (`gap` high, `deep` at its root), with the bolts of four hinges either side
 * of it (`hinges`: how far from the middle, as a share of half the door; `bolt`: how far from the
 * groove). It is tucked a little way into the frame all round, so that no light shows past it.
 * (`far` is its sheet's colour far away: what the far level is drawn in has no metal in it, and
 * shows the same colour lighter than the trim does.)
 */
export const DOOR = {
  set: 0.03, head: 0.08, panels: 6, gap: 0.009, deep: 0.005, tuck: 0.01, hinges: [-0.94, -0.33, 0.33, 0.94], bolt: 0.03,
  sheet: '#e4e5e3', far: '#c1c2c0', shade: '#6e7274', lip: '#b3b6b6', bolts: '#9a9d9e', rubber: '#14161a', strap: '#a8892b',
};

/**
 * A low-cab-forward delivery truck: a flat-nosed cab over the steering axle, and a plain box on the
 * frame behind it with a roll-up door (DOOR). The box's sides are blank: no name, no number, no
 * lettering, and nor has its door.
 * Levels of detail as geometry/Car.js: 0 near, 1 middle, 2 far.
 */
export function buildBoxTruck(k, level = 0) {
  const { L, W, H } = k;
  const [zf, zr] = axles(k);
  const F = L / 2, B = -L / 2;
  const near = level === 0, far = level === 2;
  const proud = PROUD[level];
  const cw = k.cabW, ch = k.cabH, back = F - k.cabL, x = cw / 2;
  const steel = '#b9bcbd', dark = '#17181a', seam = '#0e0f10', rail = '#c3c6c7';

  // The cab is rounded and bent like a bus's nose; the box behind it is left square.
  const cabSpec = { ...k, W: cw, H: ch, bus: true };
  const cab = { body: [], glass: [], trim: far ? sink() : [], fine: near ? [] : sink() };
  const box = { body: [], trim: far ? sink() : [], fine: near ? [] : sink() };
  const bulk = [];
  const lights = [], stops = [], plus = [], minus = [];
  // Whoever is driving, for each look they may have (geometry/Occupant.js): as flat as the seats,
  // and kept apart from the trim so that a parked truck can be drawn empty.
  const figures = far ? null : FIGURES.map(() => []);
  const face = (look) => new THREE.Color(look.skin).lerp(new THREE.Color(look.hair), 0.45);
  // (Hair as dark as the cab behind it would leave half a head: it is lifted clear of that.)
  const hair = (look) => new THREE.Color(look.hair).lerp(new THREE.Color('#77695c'), 0.4);

  cab.body.push(extrudeProfile(densify([
    [back, k.clr + 0.2], [back + 0.1, k.clr], ...sill(k, [zf]), [F - 0.14, k.clr], [F, k.clr + 0.13],
    [F + 0.02, 1.06], [F - 0.03, k.belt], [F - 0.27, ch - 0.13], [F - 0.42, ch], [back + 0.06, ch], [back, ch - 0.07],
  ], far ? 1.5 : 0.3), cw, far ? 0 : 0.08));

  // Cab glass: a door window each side, in a frame, and one broad screen.
  const sill0 = k.belt + 0.02, head = ch - 0.2;
  // A panel on the cab's side is flat between its corners, and the side is not: over its last
  // 0.45 m it draws in (geometry/Shell.js, as a bus's nose). A pane that ran in one piece from
  // behind that to its front corner cut across inside the side, and through what is drawn under
  // it. So a panel is in two pieces, parted where the side starts to turn: behind there each is
  // flat on the side, the glass over the seats and whoever is driving, and its frame over it.
  const turn = F - 0.45;
  const onSide = (outline, at, s) => [-1, 1].map((keep) => clipZ(outline, turn, keep)).filter((piece) => piece.length > 2).map((piece) => sidePanel(piece, at, s));
  for (const s of [-1, 1]) {
    const pane = [[back + 0.3, sill0], [F - 0.2, sill0], [F - 0.36, head], [back + 0.3, head]];
    cab.glass.push(...onSide(pane, s * (x + proud), s));
    cab.trim.push(...onSide(pane, s * (x + DARK[level]), s).map((geo) => tint(geo, CAB)));
    // Through the door glass: the seat's back and head restraint, and the wheel edge on.
    const inside = (outline, color) => cab.fine.push(tint(sidePanel(outline, s * (x + SEATED), s), color));
    inside([[F - 1.2, sill0], [F - 0.98, sill0], [F - 1.04, sill0 + 0.4], [F - 1.18, sill0 + 0.4]], CLOTH);
    inside([[F - 1.18, sill0 + 0.42], [F - 1.04, sill0 + 0.42], [F - 1.06, sill0 + 0.58], [F - 1.16, sill0 + 0.58]], CLOTH);
    // (The wheel is a thin thing under the glass, and as dark as it is through the screen it
    // does not show there: it is the grey of the grille's slats.)
    if (s < 0) inside([[F - 0.72, sill0], [F - 0.66, sill0], [F - 0.5, sill0 + 0.24], [F - 0.56, sill0 + 0.24]], '#3a3d40');
    // And the driver in profile, between the seat and the wheel: from either side, in the layer
    // the seats are in (no outline here lies over another). From the kerb's side it is somebody
    // across the cab, in its shade: half as strong, so it isn't a second person at this door.
    if (figures) for (const [i, look] of FIGURES.entries()) {
      const at = s * (x + (near ? SEATED : DARK[1] + 0.005));
      const across = (color) => (s > 0 ? new THREE.Color(color).lerp(new THREE.Color(CAB), 0.5) : color);
      const seen = (outline, color) => figures[i].push(tint(sidePanel(outline.map(([dz, dy]) => [F + dz, sill0 + dy]), at, s), across(color)));
      const round = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => [-0.9 + 0.095 * Math.cos(Math.PI * (n + 0.5) / 4), 0.5 + 0.105 * Math.sin(Math.PI * (n + 0.5) / 4)]);
      seen([[-0.97, 0], [-0.78, 0], [-0.8, 0.26], [-0.86, 0.35], [-0.97, 0.35]], look.top);
      if (!near) { seen(round.filter((_, n) => n !== 2 && n !== 6), face(look)); continue; }
      seen([[-0.93, 0.35], [-0.87, 0.35], [-0.87, 0.4], [-0.93, 0.4]], look.skin);
      seen([round[4], round[5], round[6], round[7], round[0], round[1]], look.skin); // the face is forward and down
      seen([round[1], round[2], round[3], round[4]], hair(look));
      seen([[-0.9, 0.22], [-0.66, 0.1], [-0.66, 0.17], [-0.9, 0.3]], look.top);
      seen([[-0.66, 0.1], [-0.655, 0.1], [-0.61, 0.17], [-0.66, 0.17]], look.skin);
    }
    const post = (a, b, lo, hi, color = seam) => onSide([[a, lo], [b, lo], [b, hi], [a, hi]], s * (x + proud + 0.01), s).map((geo) => tint(geo, color));
    cab.trim.push(...post(back + 0.25, back + 0.3, sill0 - 0.04, head + 0.04), ...post(back + 0.25, F - 0.16, sill0 - 0.04, sill0), ...post(back + 0.25, F - 0.33, head, head + 0.04));
    cab.trim.push(tint(sidePanel([[F - 0.2, sill0], [F - 0.15, sill0], [F - 0.31, head + 0.04], [F - 0.36, head]], s * (x + proud + 0.01), s), seam));
    // The door's shut lines, its handle and the step below it.
    for (const zz of [back + 0.16, F - 0.12]) cab.fine.push(cbox(0.008, sill0 - k.clr - 0.3, 0.012, s * (x + 0.004), (sill0 + k.clr + 0.3) / 2 - 0.02, zz, seam));
    cab.fine.push(cbox(0.03, 0.03, 0.16, s * (x + 0.012), k.belt - 0.14, back + 0.3, dark));
    cab.trim.push(cbox(0.12, 0.05, 0.5, s * (x - 0.03), k.clr + 0.02, back + 0.32, '#2a2c2e'));
  }
  const foot = [F - 0.035, k.belt + 0.03], brow = [F - 0.26, ch - 0.17];
  const lift = [0.013, 0.03, 0.06][level];
  cab.glass.push(crossQuad(foot, brow, cw, 0.1, lift));
  cab.trim.push(tint(crossQuad(foot, brow, cw, 0.1, DARK[level] + 0.001), CAB));
  // Through the screen: two seats against the dark of the cab, and the wheel before the driver's.
  const up = (t) => lerp2(foot, brow, t);
  for (const xx of [-0.5, 0.5]) {
    cab.fine.push(tint(crossQuad(up(0.02), up(0.5), 0.46, 0, 0.007).translate(xx, 0, 0), CLOTH), tint(crossQuad(up(0.52), up(0.68), 0.24, 0, 0.007).translate(xx, 0, 0), CLOTH));
  }
  cab.fine.push(tint(crossQuad(up(0.02), up(0.2), 0.36, 0, 0.01).translate(-0.5, 0, 0), '#1f2224'));
  const run = Math.hypot(brow[0] - foot[0], brow[1] - foot[1]);
  const out = [0, (foot[0] - brow[0]) / run, (brow[1] - foot[1]) / run]; // the way the screen faces
  const on = (xx, t, proud) => { const [zz, yy] = up(t); return [xx, yy + out[1] * proud, zz + out[2] * proud]; };
  // The driver from the front, over the wheel and before the seat: shoulders, a neck, a head.
  if (figures) for (const [i, look] of FIGURES.entries()) {
    const seen = (outline, color) => {
      const fan = new THREE.BufferGeometry();
      fan.setAttribute('position', new THREE.Float32BufferAttribute(outline.flatMap(([dx, t]) => on(-0.5 + dx, t, near ? 0.01 : DARK[1] + 0.007)), 3));
      fan.setIndex(outline.slice(2).flatMap((_, n) => [0, n + 1, n + 2]));
      fan.computeVertexNormals();
      if (fan.attributes.normal.getZ(0) < 0) flip(fan);
      figures[i].push(tint(fan, color));
    };
    seen([[-0.23, 0.2], [0.23, 0.2], [0.21, 0.38], [0.15, 0.44], [-0.15, 0.44], [-0.21, 0.38]], look.top);
    if (!near) { seen([[-0.04, 0.44], [0.04, 0.44], [0.08, 0.53], [0.08, 0.66], [0.045, 0.735], [-0.045, 0.735], [-0.08, 0.66], [-0.08, 0.53]], face(look)); continue; }
    seen([[-0.045, 0.44], [0.045, 0.44], [0.04, 0.47], [-0.04, 0.47]], look.skin);
    seen([[-0.04, 0.47], [0.04, 0.47], [0.08, 0.53], [0.08, 0.66], [-0.08, 0.66], [-0.08, 0.53]], look.skin);
    seen([[-0.08, 0.66], [0.08, 0.66], [0.045, 0.735], [-0.045, 0.735]], hair(look));
  }
  // Wipers: a blade along the foot of the screen, on the arm that sweeps it.
  for (const xx of [-0.44, 0.44]) {
    cab.fine.push(bar(on(xx - 0.34, 0.07, lift + 0.012), on(xx + 0.34, 0.15, lift + 0.012), 0.024, 0.018, dark, out));
    cab.fine.push(bar(on(xx - 0.3, -0.05, lift + 0.01), on(xx + 0.03, 0.11, lift + 0.028), 0.018, 0.012, '#26292b', out));
  }
  wingMirrors({ ...cabSpec, van: true, bus: false, cowl: 0.2 }, far ? sink() : cab.body, cab.trim, far ? sink() : cab.glass, { plus: sink(), minus: sink() }, level);

  // The cab's face: a dark panel between the lamps, a steel bumper, lamps in pairs.
  (far ? bulk : cab.trim).push(cbox(cw * 0.56, 0.26, 0.03, 0, 1.0, F + 0.012, '#24272a'));
  for (let j = 0; j < 4; j++) cab.fine.push(cbox(cw * 0.52, 0.016, 0.02, 0, 0.91 + j * 0.06, F + 0.03, '#3a3d40'));
  (far ? bulk : cab.trim).push(cbox(cw + 0.04, 0.2, 0.12, 0, k.clr + 0.12, F - 0.01, steel));
  cab.trim.push(cbox(0.31, 0.155, 0.015, 0, k.clr + 0.12, F + 0.056, '#ecebe4')); // a blank plate
  for (const s of [-1, 1]) {
    const hx = s * (x - 0.23);
    (far ? bulk : cab.trim).push(cbox(0.36, 0.17, 0.03, hx, 0.78, F + 0.012, '#101316'));
    lights.push(cbox(0.14, 0.11, 0.03, hx - s * 0.085, 0.78, F + 0.028, '#fffaf0'), cbox(0.14, 0.11, 0.03, hx + s * 0.07, 0.78, F + 0.028, '#e3ebef'));
    // The turn signal is let into the outer end of the housing, and is not as tall: were it the
    // housing's height, the tops of the two would be one plane where it goes in, and the feet.
    (s > 0 ? plus : minus).push(cbox(0.1, 0.15, 0.03, s * (x - 0.02), 0.78, F + 0.02, AMBER));
    (s > 0 ? plus : minus).push(cbox(0.02, 0.06, 0.1, s * (x + 0.006 + proud), k.belt - 0.2, F - 0.3, AMBER));
  }
  if (near) for (const xx of [-0.62, -0.31, 0, 0.31, 0.62]) lights.push(cbox(0.07, 0.035, 0.05, xx, ch + 0.012, F - 0.5, '#ffb347')); // cab roof markers
  cab.trim.push(...archLiners(cabSpec, [zf], cw - 0.1));
  (far ? bulk : cab.trim).push(cbox(cw - 2 * k.tw - 0.2, 0.3, k.cabL - 0.2, 0, k.clr + 0.02, (F + back) / 2, '#0d0d0e'));

  // The frame, and what hangs from it: two rails, the tank, the propshaft's cover, the rear axle.
  // (The rails end inside the dark mass under the floor, five centimetres short of its rear face:
  // ending in that face, they and it were two colours in one plane.)
  const boxF = back - 0.1;
  for (const xx of [-0.42, 0.42]) box.trim.push(cbox(0.09, 0.2, boxF - B - 0.35, xx, k.floor - 0.22, (boxF + B) / 2 + 0.175, '#1c1e20'));
  const tank = new THREE.CylinderGeometry(0.26, 0.26, 0.9, 14).rotateX(Math.PI / 2).translate(-(W / 2 - 0.42), k.floor - 0.42, boxF - 1.0);
  box.trim.push(tint(tank, '#8f9496'), cbox(0.5, 0.36, 0.5, W / 2 - 0.5, k.floor - 0.4, boxF - 0.8, '#26282a'));
  box.trim.push(tint(new THREE.CylinderGeometry(0.1, 0.1, W - 0.7, 10).rotateZ(Math.PI / 2).translate(0, k.r, zr), '#1c1e20'));
  (far ? bulk : box.trim).push(cbox(W - 0.9, 0.5, boxF - B - 0.6, 0, k.floor - 0.3, (boxF + B) / 2, '#0d0d0e'));
  for (const s of [-1, 1]) {
    // Mud flaps behind the driven wheels, and a guard over them under the floor. A flap reaches
    // into the dark mass under the floor, and is two centimetres taller than that at each end,
    // so that neither its top nor its foot is in one plane with the mass's.
    box.trim.push(cbox(0.56, 0.54, 0.02, s * (W / 2 - 0.3), k.floor - 0.3, zr - k.r - 0.12, '#121314'));
    box.fine.push(cbox(0.58, 0.03, 2 * k.r + 0.3, s * (W / 2 - 0.3), k.floor - 0.035, zr, '#1c1e20'));
  }

  // The box: painted sheet between aluminium rails and corner posts. It has no back of its own:
  // its door closes it. (A box's faces are made +x, −x, +y, −y, +z, −z, and the last is left out.)
  const len = boxF - B, mid = (boxF + B) / 2, top = H, floor = k.floor;
  const walls = new THREE.BoxGeometry(W - 0.03, top - floor - 0.03, len - 0.03).translate(0, (top + floor) / 2, mid);
  walls.setIndex([...walls.index.array].slice(0, 30));
  box.body.push(walls);
  const edge = far ? bulk : box.trim;
  for (const s of [-1, 1]) {
    edge.push(cbox(0.03, 0.09, len, s * (W / 2 - 0.006), floor + 0.045, mid, rail), cbox(0.03, 0.07, len, s * (W / 2 - 0.006), top - 0.035, mid, rail));
    for (const zz of [boxF - 0.03, B + 0.03]) edge.push(cbox(0.06, top - floor, 0.06, s * (W / 2 - 0.03), (top + floor) / 2, zz, rail));
    // Riveted seams down the side every 1.2 m.
    for (let zz = boxF - 1.2; zz > B + 0.6; zz -= 1.2) box.fine.push(cbox(0.006, top - floor - 0.18, 0.02, s * (W / 2 - 0.012), (top + floor) / 2, zz, '#d9dbdb'));
    // Markers along the bottom rail: amber ahead of the axle, red at the tail.
    lights.push(cbox(0.02, 0.04, 0.09, s * (W / 2 + 0.012), floor + 0.045, boxF - 0.3, '#ff9b2e'), cbox(0.02, 0.04, 0.09, s * (W / 2 + 0.012), floor + 0.045, B + 0.2, '#a8101a'));
  }
  for (const zz of [boxF - 0.03, B + 0.03]) edge.push(cbox(W, 0.07, 0.06, 0, top - 0.035, zz, rail), cbox(W, 0.09, 0.06, 0, floor + 0.045, zz, rail));
  // Roll-up door: set into the rear frame, between its posts, from the sill up to a header that
  // it goes up behind. From further off it is one sheet (and from far away there is no header).
  const zd = B + DOOR.set, sillY = floor + 0.09, headY = top - 0.07 - (far ? 0 : DOOR.head), wide = W - 0.12;
  const across = (y0, y1, z0 = zd, z1 = zd, color = DOOR.sheet) => tint(crossQuad([z0, y0], [z1, y1], wide + 2 * DOOR.tuck, 0, 0), color);
  if (!far) box.trim.push(block(wide + 2 * DOOR.tuck, DOOR.head + DOOR.tuck, 0.04, 0, top - 0.07 + (DOOR.tuck - DOOR.head) / 2, B + 0.03, rail));
  if (!near) (far ? bulk : box.trim).push(across(headY + DOOR.tuck, sillY - DOOR.tuck, zd, zd, far ? DOOR.far : DOOR.sheet));
  if (near) {
    // Close to, its panels: each a flat sheet, and between two of them the groove they fold at,
    // dark under the upper one's edge. Either side of a groove are the bolts of the hinges behind it.
    const each = (headY - sillY) / DOOR.panels, half = DOOR.gap / 2;
    for (let n = 0; n < DOOR.panels; n++) {
      const y1 = headY - n * each, y0 = y1 - each;
      box.fine.push(across(n ? y1 - half : y1 + DOOR.tuck, n < DOOR.panels - 1 ? y0 + half : y0 - DOOR.tuck));
      if (!n) continue;
      box.fine.push(across(y1 + half, y1, zd, zd + DOOR.deep, DOOR.shade), across(y1, y1 - half, zd + DOOR.deep, zd, DOOR.lip));
      for (const share of DOOR.hinges) for (const s of [-1, 1]) {
        box.fine.push(tint(crossQuad([zd, y1 + s * DOOR.bolt + 0.007], [zd, y1 + s * DOOR.bolt - 0.007], 0.014, 0, 0.003).translate(share * wide / 2, 0, 0), DOOR.bolts));
      }
    }
    // A rubber seal down each post, where the door runs; along its foot a rail, and the seal that sits on the sill.
    for (const s of [-1, 1]) box.fine.push(block(0.02, headY - sillY, 0.014, s * (wide / 2 - 0.01), (headY + sillY) / 2, zd - 0.007, DOOR.rubber));
    box.fine.push(block(wide - 0.04, 0.015, 0.016, 0, sillY + 0.0075, zd - 0.008, DOOR.rubber), block(wide - 0.04, 0.035, 0.012, 0, sillY + 0.0325, zd - 0.006, steel));
    // The latch at its foot, and a strap to pull it down by: off the rail, over the sill, and hanging.
    // (The latch's lever goes a centimetre on through the door, so that its back is not in the
    // plane the door's rail ends in.)
    box.fine.push(cbox(0.28, 0.04, 0.05, 0, floor + 0.16, B + 0.01, '#3a3d3f'), cbox(0.04, 0.2, 0.04, 0.12, floor + 0.22, B + 0.02, '#3a3d3f'));
    const hang = [-0.3, sillY - 0.01, B - 0.008];
    box.fine.push(bar([hang[0], sillY + 0.04, zd - 0.014], hang, 0.035, 0.004, DOOR.strap, [0, 0, -1]), bar(hang, [hang[0], floor - 0.2, hang[2]], 0.035, 0.004, DOOR.strap, [0, 0, -1]));
  }
  if (near) for (const xx of [-0.3, 0, 0.3]) lights.push(cbox(0.07, 0.035, 0.03, xx, top - 0.035, B - 0.005, '#c9141f'));
  // The step bumper below it, on two hangers, with the lamps and a blank plate.
  box.trim.push(cbox(W - 0.1, 0.12, 0.1, 0, floor - 0.46, B + 0.06, '#2a2c2e'));
  for (const s of [-1, 1]) {
    box.trim.push(cbox(0.07, 0.42, 0.07, s * 0.5, floor - 0.25, B + 0.08, '#2a2c2e'));
    const tx = s * (W / 2 - 0.22);
    (far ? bulk : box.trim).push(cbox(0.34, 0.14, 0.03, tx, floor - 0.13, B + 0.02, '#101214'));
    stops.push(cbox(0.1, 0.1, 0.03, tx + s * 0.1, floor - 0.13, B + 0.002, STOP));
    (s > 0 ? plus : minus).push(cbox(0.1, 0.1, 0.03, tx, floor - 0.13, B + 0.002, AMBER));
    lights.push(cbox(0.08, 0.1, 0.03, tx - s * 0.1, floor - 0.13, B + 0.002, REVERSE));
    if (near) lights.push(cbox(0.1, 0.022, 0.032, tx + s * 0.1, floor - 0.185, B + 0.002, TAIL));
  }
  box.trim.push(cbox(0.31, 0.155, 0.015, 0, floor - 0.28, B + 0.01, '#ecebe4'));

  const wheelAt = [-1, 1].flatMap((s) => [[s * (x - k.tw / 2 - 0.02), zf, false], [s * (W / 2 - k.tw / 2 - 0.05), zr, true]]);
  if (far) return hull(k, { body: [...cab.body, ...box.body], glass: cab.glass, bulk, lights: [...lights, ...plus, ...minus], stops }, wheelAt, false);

  const join = (bent, square) => merge([deform(merge(bent), cabSpec), ...square]);
  const parts = {
    body: join(cab.body, box.body),
    glass: deform(merge(cab.glass), cabSpec),
    trim: join([...cab.trim, ...(near ? cab.fine : [])], [...box.trim, ...(near ? box.fine : [])]),
  };
  parts.figures = figures.map((figure) => deform(merge(figure), cabSpec));
  const lit = lampGeometry({ fixed: lights, stops, plus, minus }, { ...k, bus: true });
  if (!near) {
    const still = wheelAt.map(([xx, zz, dual]) => wheelFar(k.r, k.tw, 'truck', { dual }).rotateY(xx < 0 ? Math.PI : 0).translate(xx, k.r, zz));
    parts.trim = merge([parts.trim, ...still]);
    return { ...parts, ...lit };
  }
  return {
    ...parts,
    ...lit,
    shadow: vehicleShadowGeometry(k),
    wheel: wheelGeo(k.r, k.tw, 'truck'),
    wheelDual: wheelGeo(k.r, k.tw, 'truck', { dual: true }),
    wheelAt,
  };
}
