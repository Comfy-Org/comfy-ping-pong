import { Color } from 'three';
import { FRONTAGE } from '../materials.js';
import { face, brickFace, lights } from './StreetFront.js';
import { edgeFrame } from './Frontage.js';
import { tube } from './NauticusSteel.js';
import { roofSheets } from './parts.js';

const { slate, silver, recess, officeGlass, cornice, lintel, roofs, tires } = FRONTAGE;
const diffuser = new Color(lintel).multiplyScalar(2.8);

// A single sweep tangent to both street fronts. The mapped points at
// the corner lie on an 8.56 m radius centred behind the Brambleton wall.
// Use concentric arcs for the recessed glass, fascia and coping.
function corner(east, south, d) {
  const radius = 8.56, centre = south(0, -radius);
  const angle = ([x, z]) => Math.atan2(z - centre[1], x - centre[0]);
  const start = angle(east(21.04)), sweep = angle(south(0)) - start;
  return Array.from({ length: 13 }, (_, i) => {
    const a = start + i * sweep / 12;
    return [centre[0] + (radius + d) * Math.cos(a), centre[1] + (radius + d) * Math.sin(a)];
  });
}

// Brambleton door jambs and the back edge of the paved approach.
export const terminalEntry = { left: 13, right: 22, depth: 1.42 };

// Use the same bay breaks for the glass, the stone below it and the
// soffit overhead. Offsetting the whole arc keeps the sill mitres closed.
const concourseRun = (q, p, d = -1.28) => [q(12, d), ...corner(q, p, d), p(terminalEntry.left, d)];
const bayCount = length => Math.ceil(length / 1.52);

function bayPanel(front, back, i, j, count) {
  const ends = line => {
    const { point, length } = edgeFrame(line[i - 1], line[i]);
    const step = length / count;
    return [point(j * step + 0.009), point((j + 1) * step - 0.009)];
  };
  return [...ends(front), ...ends(back).reverse()];
}

// Keep the lower glass behind the pedestrian line. The upper wall
// bridges the door recesses and has its own, larger turning radius.
function concourse(mass, q, p, run, panes) {
  const course = (d, base, top, tone) => {
    const front = concourseRun(q, p, d);
    mass.block([...front, ...concourseRun(q, p, -1.31).reverse()], { base, top, tone, edges: false });
    return front;
  };
  const toe = course(-1.105, 0, 0.425, slate);
  const stone = concourseRun(q, p, -1.06);
  course(-1.01, 0.425, 0.478, silver);
  for (let i = 1; i < run.length; i++) {
    const f = face(mass, run[i - 1], run[i]);
    const { length: w, band } = f;
    const count = bayCount(w);
    band(0, w, 3.51, 3.78, 0.2, slate);
    lights(panes, f, 0, w, 0.46, 3.51, count, slate, i + 1);
    for (let j = 0; j < count; j++) {
      mass.block(bayPanel(stone, toe, i, j, count),
        { base: 0.084, top: 0.425, tone: cornice, edges: false });
      const t = j * w / count;
      band(t - 0.048, t + 0.048, 0.42, 3.63, 0.24, silver);
    }
    band(0, w, 2.66, 2.76, 0.16, silver);
  }
}

function doorLanding(mass, { rect, band, panel }, x, w) {
  const l = x - w, r = x + w;
  band(l, r, 0.002, 0.014, 1.214, silver, 0.084);
  band(l + 0.036, r - 0.036, 0.014, 0.018, 1.18, tires, 0.245);
  for (let i = 0; i < 14; i++) {
    const d = 0.29 + i * 0.066;
    band(l + 0.045, r - 0.045, 0.018, 0.022, d, slate, d - 0.029);
  }
  mass.loft(rect(l, r, 0.245, 0), rect(l, r, 0.185, 0), 0.014, 0.052, silver, { cap: true });
  band(l, r, 2.49, 2.62, 0.17, slate, 0.065);
  for (const side of [-1, 1]) {
    const a = side < 0 ? l + 0.052 : x + 0.014, b = side < 0 ? x - 0.014 : r - 0.052;
    const stile = x + side * 0.054, pull = x + side * 0.142;
    band(a, b, 0.052, 0.26, 0.145, recess, 0.055);
    panel(a + 0.023, b - 0.023, 0.08, 0.234, silver, 0.156);
    band(stile - 0.04, stile + 0.04, 0.26, 2.49, 0.158, silver, 0.064);
    band(a, b, 0.93, 1.03, 0.162, silver, 0.06);
    band(a, b, 2.402, 2.49, 0.145, silver, 0.064);
    for (const y of [0.87, 1.43]) band(pull - 0.031, pull + 0.031, y, y + 0.044, 0.242, slate, 0.06);
    band(pull - 0.022, pull + 0.022, 0.84, 1.502, 0.263, silver, 0.222);
  }
}

// A bank of doors deep inside each entrance, sheltered by a thin
// cantilever. The beam above the recess carries the high window wall.
function entrance(mass, wall, left, right, panes) {
  const { point, band } = wall;
  const doors = face(mass, point(left, -terminalEntry.depth), point(right, -terminalEntry.depth));
  const w = doors.length / 8;
  lights(panes, doors, 0, doors.length, 0.04, 3.49, 8, slate);
  doors.band(0, doors.length, 2.62, 2.78, 0.14, silver);
  for (let i = 0; i < 8; i++) {
    const x = i * w;
    if (i === 2 || i === 6) {
      doorLanding(mass, doors, x, w);
      continue;
    }
    if (i) doors.band(x - 0.05, x + 0.05, 0, 2.62, 0.12, silver);
    if (i === 1 || i === 5) continue;
    doors.band(x, x + w, 0, 0.24, 0.132, slate);
    doors.band(x, x + w, 0.24, 0.281, 0.164, silver);
    doors.band(x + 0.009, x + w - 0.009, 0, 0.014, 1.214, roofs[0], 0.13);
  }
  for (const centre of [left + 2 * w, right - 2 * w]) {
    band(centre - 0.86, centre + 0.86, 3.291, 3.4, 0.74, slate, 0.41);
    band(centre - 0.793, centre + 0.793, 3.27, 3.291, 0.676, diffuser, 0.474);
  }
  for (const t of [left, right - 0.24]) {
    band(t, t + 0.24, 0, 3.48, -0.6, silver, -1.45);
  }
}

// Cut the light into the lining and turn the bevel towards the lens.
// The same fitting runs around the bow and under the west canopies.
function soffitLight(mass, { rect }, x, d, y) {
  const slot = (w, h) => rect(x - w, x + w, d + h, d - h);
  const opening = slot(0.35, 0.11).reverse();
  mass.loft(opening, slot(0.31, 0.075).reverse(), y, y + 0.032, slate);
  mass.block(slot(0.312, 0.077), { base: y + 0.032, top: y + 0.04, tone: diffuser, soffit: true, edges: false });
  return opening;
}

// The marquee turns back against the wings on two smaller radii.
// Hold their centres fixed as the brushed edge steps in to the lining.
function marquee(mass, q, p, decks) {
  const side = 4.18, front = 20.94, offset = 0.37;
  const turn = (at, centre, sign, d) => Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI * i / 16, r = d - offset;
    return at(centre + sign * r * Math.cos(a), offset + r * Math.sin(a));
  });
  const lip = d => [q(side - (d - offset), -1.55), ...turn(q, side, -1, d),
    ...corner(q, p, d), ...turn(p, front, 1, d).reverse(), p(front + (d - offset), -1.55)];
  const hood = d => [...lip(d), ...corner(q, p, -1.55).reverse()];
  for (const [base, top, depth, tone] of [[3.4, 3.53, 1.93, recess],
    [3.53, 3.81, 2.02, slate], [3.81, 3.91, 2.06, silver]]) {
    mass.block(hood(depth), { base, top, tone, soffit: true, edges: false });
  }
  roofSheets(decks, hood(1.98), 3.93, 0);
  mass.block([...lip(1.93), ...lip(1.79).reverse()],
    { base: 3.32, top: 3.4, tone: silver, soffit: true, edges: false });

  // Flat end panels follow the rounded returns. The door pairs retain
  // their long surface fixtures, with smaller inset lights along the bow.
  const lining = 1.75;
  for (const [at, centre, sign] of [[q, side, -1], [p, front, 1]]) {
    const end = [at(centre + sign * (lining - offset), -1.49), ...turn(at, centre, sign, lining),
      at(centre + sign * 0.009, -1.49)];
    mass.block(sign < 0 ? end : end.reverse(), { base: 3.36, top: 3.4, tone: lintel, soffit: true, edges: false });
  }
  const row = d => [q(side, d), ...concourseRun(q, p, d), p(front, d)];
  const outer = row(lining), inner = row(-1.49), glass = concourseRun(q, p);
  let bay = 0;
  for (let i = 1; i < outer.length; i++) {
    const entry = i === 1 || i === outer.length - 1;
    const count = entry ? 7 : bayCount(edgeFrame(glass[i - 2], glass[i - 1]).length);
    for (let j = 0; j < count; j++) {
      const panel = bayPanel(outer, inner, i, j, count);
      const holes = [];
      if (!entry && bay++ % 3 === 1) {
        const bay = face(mass, panel[0], panel[1]);
        holes.push(soffitLight(mass, bay, bay.length / 2, -1.16, 3.36));
      }
      mass.block(panel, { base: 3.36, top: 3.4, tone: lintel, holes, soffit: true, edges: false });
    }
  }
}

// The two straight elevations meet the same circular nose. Carry the
// fascia and the brick bond continuously past the changes in wall depth.
function waitingHall({ mass, brick }, q, p, panes, decks) {
  const sweep = (d, overhang = 0) => [q(2 - overhang, d), ...corner(q, p, d), p(23.4 + overhang, d)];
  const hall = d => [p(23.4 + d, -21 - d), ...sweep(d, d)];
  const inner = sweep(-1.6);
  const strip = (base, top, depth, tone) => {
    const profile = sweep(depth);
    mass.block([...profile, ...inner.slice().reverse()], { base, top, tone, soffit: true, edges: false });
    return profile;
  };

  marquee(mass, q, p, decks);

  // The pale face brick is continuous around the corner. Leave the
  // ribbon in shade between the projecting sill and deep upper brow.
  const lower = strip(3.86, 4.86, 0.16, lintel);
  strip(4.86, 5.02, 0.32, silver);
  const glass = strip(5.02, 6.18, -0.35, recess);
  strip(6.18, 6.31, 0.23, slate);
  const upper = sweep(0.16);
  let offset = 0;
  for (let i = 1; i < lower.length; i++) {
    for (const [line, low, high] of [[lower, 3.91, 4.86], [upper, 6.31, 7.54]]) {
      brickFace(brick, line[i - 1], line[i], high, lintel, low, { offset, rise: low });
    }
    offset += edgeFrame(lower[i - 1], lower[i]).length;
    const f = face(mass, glass[i - 1], glass[i]);
    const count = Math.ceil(f.length / 1.65);
    lights(panes, f, 0, f.length, 5.02, 6.18, count, slate, i);
    for (let j = 0; j < count; j++) {
      const t = j * f.length / count;
      f.band(t - 0.045, t + 0.045, 5.02, 6.18, 0.27, silver, -0.04);
    }
  }

  // Close the returns above both lower wings. Follow the curved
  // parapet with a narrow metal coping and a recessed membrane deck.
  const shell = hall(0.16);
  mass.block([p(23.4, -21), ...inner], { base: 5.64, top: 7.33, tone: recess, edges: false });
  for (const i of [0, shell.length - 1]) {
    const a = shell[i], b = shell[(i + 1) % shell.length];
    const f = face(mass, a, b);
    f.band(0, f.length, 5.64, 6.31, 0, lintel, -0.42);
    brickFace(brick, a, b, 7.54, lintel, 5.65, { rise: 5.65 });
  }
  const deck = hall(-0.24);
  mass.block(hall(0.12), { base: 7.28, top: 7.39, tone: slate, edges: false });
  roofSheets(decks, deck, 7.41, 0);
  const holes = [deck.slice().reverse()];
  mass.block(shell, { holes, base: 6.31, top: 7.54, tone: lintel, edges: false });
  mass.block(hall(0.26), { holes, base: 7.54, top: 7.63, tone: slate, edges: false });
  mass.block(hall(0.34), { holes, base: 7.63, top: 7.72, tone: silver, edges: false, soffit: true });
}

// A low baggage hall with recessed banks of glass between the
// masonry end walls. The deeper setbacks stay behind the through walk.
function wing({ mass, brick }, start, end, panes) {
  const { length: w, band, point } = face(mass, start, end);
  const shoulder = 3.6, pitch = (w - shoulder) / 3;
  const stone = (x, y, bottom, top) => {
    band(x, y, bottom, top, 0.95, lintel, -0.12);
    brickFace(brick, point(x, 0.95), point(y, 0.95), top, lintel, bottom,
      { scale: 1.12, offset: x, rise: bottom });
  };
  // The high brick shoulder marks the end of the marquee. Carry the
  // sill and brow through the narrow piers and around the west bow.
  stone(0, shoulder, 0.35, 5.63);
  stone(shoulder, w, 0.35, 1.48);
  stone(shoulder, w, 4.48, 5.63);
  band(shoulder, w, 1.48, 1.62, 1.09, silver);
  band(shoulder, w, 4.18, 4.4, 1.46, slate);
  band(shoulder, w, 4.4, 4.48, 1.49, silver);
  for (let i = 0; i < 3; i++) {
    const l = shoulder + i * pitch, r = l + pitch;
    const left = i ? l + 0.64 : l;
    if (i) stone(l, left, 1.62, 4.18);
    const a = point(left + 0.32, 0.24), b = point(i === 2 ? w : r - 0.32, 0.24);
    const returns = [[point(left, 0.95), a]];
    if (i < 2) returns.push([b, point(r, 0.95)]);
    for (const [from, to] of returns) {
      const jamb = face(mass, from, to);
      jamb.band(0, jamb.length, 1.62, 4.18, 0, lintel, -0.18);
      brickFace(brick, from, to, 4.18, lintel, 1.62, { scale: 1.12, rise: 1.62 });
    }
    const glass = face(mass, a, b);
    lights(panes, glass, 0, glass.length, 1.62, 4.18, bayCount(glass.length), slate, i);
    glass.band(0, glass.length, 3.36, 3.48, 0.17, silver);
  }
  band(0, w, 0, 0.35, 1.02, cornice);
  band(0, w, 5.63, 5.82, 1.13, recess);
  band(0, w, 5.82, 6.39, 1.3, officeGlass[0], -0.18);
  band(0, w, 6.39, 6.53, 1.4, silver, -0.32);
}

const gateSill = 0.32, gateFloor = 0.032;
const gateReveal = { back: -0.68, front: 0.16, splay: 0.24 };

// Dark enamel service doors flank the glazed boarding gates. The wall
// face is 16 cm forward of the shell, leaving the leaves in shadow.
function gateDoors(mass, f, panes, x, half, top, service) {
  const { band, point, panel, rect } = f;
  const left = x - half, right = x + half;
  band(left, right, 0, top, 0.045, FRONTAGE.tires);
  const landing = service ? 0.014 : gateFloor;
  if (!service) band(left, right, 0, landing, gateSill, recess);
  mass.loft(rect(left, right, gateSill, 0), rect(left, right, 0.18, 0), landing, 0.055, silver, { cap: true });
  band(left, right, top - 0.085, top, 0.2, slate);
  for (const t of [left, right - 0.075]) band(t, t + 0.075, 0.05, top - 0.085, 0.17, slate);
  const glass = (l, r, low, high) => {
    // Fold the stops over the edge of the glass. The reflected pane
    // sits inside the metal lip, clear of the enamel behind it.
    for (const u of [l, r - 0.032]) band(u, u + 0.032, low, high, 0.124, slate, 0.061);
    for (const y of [low, high - 0.032]) band(l + 0.032, r - 0.032, y, y + 0.032, 0.124, slate, 0.061);
    panes.panel(point(l + 0.032), point(r - 0.032), low + 0.032, high - 0.032,
      FRONTAGE.glass, 0.103, FRONTAGE.windows[1]);
  };
  if (!service) {
    glass(left + 0.075, right - 0.075, 2.28, top - 0.085);
    band(left + 0.075, right - 0.075, 2.21, 2.28, 0.15, slate);
  }
  for (const side of service ? [1] : [-1, 1]) {
    const l = side < 0 || service ? left + 0.086 : x + 0.012;
    const r = side > 0 ? right - 0.086 : x - 0.012;
    panel(l, r, 0.055, 2.2, FRONTAGE.lancet, 0.068);
    glass(l + 0.105, r - 0.105, service ? 1.19 : 0.36, 2.09);
    band(l + 0.025, r - 0.025, 0.075, 0.25, 0.094, silver, 0.065);
    const stile = side > 0 ? l : r - 0.094;
    band(stile, stile + 0.094, 0.26, 2.2, 0.137, slate, 0.064);
    if (!service) band(l + 0.105, r - 0.105, 0.91, 1.02, 0.13, slate, 0.065);
    const pull = stile + 0.047, grip = point(pull, 0.205);
    for (const y of [0.94, 1.3]) {
      tube(mass, point(pull, 0.137), y, point(pull, 0.153), y, 0.037, silver);
      tube(mass, point(pull, 0.153), y, grip, y, 0.018, silver);
    }
    tube(mass, grip, 0.916, grip, 1.324, 0.021, silver);
  }
}

// The four passenger landings run from the splayed brick reveals
// to the original lip of the covered walk. Centre the paving joints
// on the doors and set the ribbed mat into the first row of flags.
function gateLanding(mass, { point, rect, length: halfPitch }, inset, door, half) {
  const { front, back, splay } = gateReveal;
  const edge = inset + 0.04, joint = 1.28;
  const flag = (l, r, near, far) => {
    const slab = gap => rect(l + gap, r - gap, far - gap, near + gap);
    mass.loft(slab(0.003), slab(0.01), 0, gateFloor, roofs[3], { cap: true });
  };
  for (const side of [-1, 1]) {
    const a = side * door, b = side * half, c = side * (half - splay);
    const wing = [point(a, front), point(b, front), point(c, back), point(a, back)];
    mass.block(side > 0 ? wing : wing.reverse(), { top: gateFloor, tone: cornice, roof: roofs[2], edges: false });
  }
  for (const [a, b] of [[-halfPitch, -half], [-half, -door], [door, half], [half, halfPitch]]) {
    flag(a, b, front, joint);
  }
  const cuts = [-halfPitch, -half, 0, half, halfPitch];
  const mid = (joint + edge) / 2;
  for (const [near, far] of [[joint, mid], [mid, edge]]) {
    for (let i = 1; i < cuts.length; i++) flag(cuts[i - 1], cuts[i], near, far);
  }
  const start = back + gateSill;
  const mat = (gap, near, far, y, tone) => mass.block(rect(-door + gap, door - gap, far, near),
    { top: y, tone, roof: tone, edges: false });
  mat(0, start, joint, 0.029, silver);
  mat(0.042, start + 0.042, joint - 0.042, 0.031, tires);
  for (let i = 0; i < 20; i++) {
    const d = start + 0.06 + i * (joint - start - 0.12) / 20;
    mat(0.052, d, d + 0.034, 0.034, slate);
  }
}

// Set the boarding gates back into the wall, keeping all columns on
// the canopy grid. The splayed returns carry the face brick to the
// dark jambs. The bay at the end of the drive has a high service light.
function gateBay({ mass, brick }, f, panes, i, pitch, inset) {
  const { point, band } = f;
  const l = i * pitch, r = l + pitch, x = (l + r) / 2;
  const { back, front, splay } = gateReveal;
  const masonry = (a, b, bottom, top) => {
    band(a, b, bottom, top, front, lintel, back);
    brickFace(brick, point(a, front), point(b, front), top, lintel, bottom,
      { offset: a, rise: bottom });
    if (!bottom) band(a, b, 0, 0.28, 0.18, cornice, front);
  };
  const service = i < 3;
  const half = service ? [0.94, 1.94, 1.59][i] : 2.06;
  const left = x - half, right = x + half;
  const head = service ? 2.56 : 3.06;
  masonry(l, left, 0, 4.98);
  masonry(right, r, 0, 4.98);
  masonry(left, right, head, 4.98);
  const a = point(left + splay, back), b = point(right - splay, back);
  for (const [u, v] of [[point(left, front), a], [b, point(right, front)]]) {
    const jamb = face(mass, u, v);
    jamb.band(0, jamb.length, 0, head, 0, cornice, -0.12);
    brickFace(brick, u, v, head, lintel, 0.28, { rise: 0.28 });
  }
  if (service) mass.block([point(left, front), point(right, front), b, a],
    { top: 0.014, tone: cornice, roof: roofs[2], edges: false });
  const bay = face(mass, a, b), w = bay.length, mid = w / 2;
  const rail = service ? 2.2 : 2.62;
  bay.band(0, w, rail, rail + 0.1, 0.19, silver);
  lights(panes, bay, 0, w, rail + 0.1, head, service ? 4 : 6, slate, i);
  const sideLight = (u, v) => {
    bay.band(u, v, 0, 0.55, 0.12, officeGlass[0]);
    lights(panes, bay, u, v, 0.55, rail, 2, slate, i);
    const centre = (u + v) / 2;
    bay.band(centre - 0.034, centre + 0.034, 0.59, rail, 0.124, slate);
    bay.band(u, v, 0.5, 0.55, 0.2, silver);
    mass.loft(bay.rect(u, v, 0.2, 0), bay.rect(u, v, 0.091, 0), 0.55, 0.59, silver, { cap: true });
    bay.band(u, v, 1.34, 1.4, 0.136, silver);
  };
  if (i === 0) {
    gateDoors(mass, bay, panes, mid, mid, rail, true);
  } else if (i === 1) {
    for (const sign of [-1, 1]) gateDoors(mass, bay, panes, mid + sign * (mid - 0.55), 0.55, rail, true);
    sideLight(1.1, w - 1.1);
  } else {
    const door = service ? 0.58 : 1.03;
    if (!service) gateLanding(mass, face(mass, point(x), point(r)), inset, door, half);
    gateDoors(mass, bay, panes, mid, door, rail, service);
    sideLight(0, mid - door);
    sideLight(mid + door, w);
  }
  band(left - 0.08, right + 0.08, head - 0.035, head + 0.08, 0.23, slate, back);
  return [point(left), a, b, point(right)];
}

// The boarding line steps back beyond the baggage rooms. Wrap the
// exposed return in the same pale brick and continue the paving under
// the cantilever. The mapped walk stays on the outer side of the step.
function gateRecess(mass, brick, f, split, inset) {
  const { length: w, point, band } = f;
  for (const [a, b] of [[point(split), point(split, -inset)], [point(w, -inset), point(w)]]) {
    const side = face(mass, a, b);
    side.band(0, side.length, 0, 4.98, 0, lintel, -0.19);
    side.band(0, side.length, 0, 0.28, 0.04, cornice);
    brickFace(brick, a, b, 4.98, lintel, 0.28, { rise: 0.28 });
  }
  band(split, w, 4.96, 5.64, 0, lintel, -inset);
}

// The canopy has a thin blue perimeter beam with white flashing over it.
// Taper the steel webs towards the drive and return the lower flange
// along the slope. All the uprights sit against the brickwork.
function boarding({ mass, brick }, a, b, panes, decks) {
  const f = face(mass, a, b);
  const { length: w, band, rect, point } = f;
  const pitch = w / 7, split = pitch * 3, inset = 3.64;
  const inner = face(mass, point(0, -inset), point(w, -inset));
  gateRecess(mass, brick, f, split, inset);
  const openings = [];
  for (let i = 0; i < 7; i++) {
    const l = i * pitch, x = l + pitch / 2;
    if (i === 3) openings.push(point(split), inner.point(split));
    const bay = i < 3 ? f : inner;
    openings.push(...gateBay({ mass, brick }, bay, panes, i, pitch, inset));
    const t = l + 0.15;
    // The first support is buried in the white end pier. Seat the
    // exposed steel columns on the existing shoes, behind the walk.
    if (i) {
      bay.band(t - 0.13, t + 0.13, 0, 0.29, 0.39, recess, 0.18);
      bay.band(t - 0.13, t + 0.13, 0.29, 0.34, 0.39, silver, 0.18);
      bay.band(t - 0.037, t + 0.037, 0.34, 4.14, 0.317, slate, 0.18);
      for (const d of [0.19, 0.34]) {
        bay.band(t - 0.087, t + 0.087, 0.34, 4.14, d, officeGlass[0], d - 0.032);
      }
      bay.band(t - 0.12, t + 0.12, 4.14, 4.2, 0.36, slate, 0.16);
      bay.band(t - 0.087, t + 0.087, 4.2, 4.83, 0.34, slate, 0.16);
    }
    // Continue the tapered beam's web and flanges across the four
    // deeper bays. Pair the stiffeners at the wall and the splice.
    if (i >= 3) {
      const seat = -inset + 0.34;
      band(t - 0.045, t + 0.045, 4.2, 4.83, 0.19, slate, seat);
      band(t - 0.12, t + 0.12, 4.14, 4.2, 0.19, officeGlass[0], seat + 0.02);
      band(t - 0.12, t + 0.12, 4.83, 4.96, 0.16, slate, seat - 0.18);
      for (const d of [seat + 0.08, 0.13]) {
        band(t - 0.108, t + 0.108, 4.2, 4.83, d, officeGlass[0], d - 0.038);
      }
    }
    mass.loft(rect(t - 0.045, t + 0.045, 0.34, 0.19), rect(t - 0.045, t + 0.045, 8.74, 0.19),
      4.19, 4.83, slate);
    const flange = d => rect(t - 0.12, t + 0.12, d, d - 0.63);
    mass.loft(flange(0.82), flange(8.76), 4.2, 4.81, officeGlass[0], { cap: true, soffit: true });
    band(t - 0.12, t + 0.12, 4.83, 4.98, 8.74, slate, 0.16);

    // Rows of strip lights over the doors and the bus side of
    // the platform. Leave a dark reveal around each diffuser.
    for (const d of i < 3 ? [1.54, 7.56] : [-1.76, 1.54, 7.56]) {
      band(x - 1.34, x + 1.34, 4.84, 4.96, d + 0.18, slate, d - 0.18);
      band(x - 1.27, x + 1.27, 4.805, 4.84, d + 0.125, diffuser, d - 0.125);
    }
  }
  openings.push(inner.point(w));
  // The boarding roof is a shallow tray, set below the masonry crown.
  // Turn the dark blue beam and folded white edge around both ends.
  band(0, w, 4.96, 5.14, 8.7, lintel);
  for (let d = 0.92; d < 8.74; d += 0.78) {
    band(0.29, w - 0.04, 4.936, 4.96, d + 0.032, silver, d);
  }
  roofSheets(decks, rect(0, w, 8.76, 0), 5.16, 0);
  const edge = (l, r, front, back) => {
    band(l, r, 4.85, 5.11, front, officeGlass[0], back);
    band(l, r, 5.11, 5.44, front - 0.04, lintel, back);
    band(l - 0.035, r + 0.035, 5.44, 5.51, front + 0.045, silver, back - 0.04);
  };
  edge(-0.11, w + 0.24, 8.92, 8.65);
  edge(-0.11, 0.16, 8.65, 0);
  edge(w - 0.08, w + 0.24, 8.65, 0);

  // The high white brick end turns out over the first bay. Keep the
  // masonry foot on its existing pier and the diagonal walk open below.
  const pier = 0.62, depth = 1.19;
  band(0, pier, 0, 4.34, depth, lintel);
  band(-0.18, pier, 4.34, 6.39, 9.04, lintel, -0.36);
  brickFace(brick, point(0, depth), point(pier, depth), 4.34, lintel, 0, { scale: 1.12 });
  brickFace(brick, point(-0.18, 9.04), point(pier, 9.04), 6.39, lintel, 4.34, { scale: 1.12, rise: 4.34 });
  brickFace(brick, point(-0.18, -0.36), point(-0.18, 9.04), 6.39, lintel, 4.34,
    { scale: 1.12, rise: 4.34 });
  band(-0.22, pier + 0.04, 4.29, 4.34, 9.08, cornice, depth);
  band(-0.25, pier + 0.07, 6.39, 6.53, 9.11, silver, -0.42);
  band(0, w, 4.98, 6.04, 0, lintel, -0.68);
  brickFace(brick, a, b, 6.04, lintel, 4.98, { rise: 4.98 });
  band(0, w, 6.04, 6.18, 0.14, slate, -0.38);
  band(0, w, 6.18, 6.31, 0.17, silver, -0.34);
  // Low folded-metal roof behind the fascia. The thin edge stays
  // level across the step, with the fall hidden on the building side.
  const cap = rect(split - 0.27, w - 0.49, -0.33, -5.36);
  mass.loft(cap, rect(split - 0.27, w - 0.49, -0.33, -0.36), 5.66, 6.23, cornice, { soffit: true });
  roofSheets(decks, cap, 6.25, 0, 1.08, -0.57 / 5.03);
  return openings;
}

// One survey frame for the service wing, the door recesses and their
// paving. The west wall is slightly skewed relative to the drive.
export function serviceFront(ring) {
  const front = edgeFrame(ring[8], ring[0]), back = edgeFrame(ring[1], ring[2]);
  const west = front.point(front.length - 0.38, -1.34);
  const gate = back.point(0, -1.18);
  const { point, length } = edgeFrame(west, gate);
  const doors = [1, 4].map(bay => ({ bay, centre: (bay + 0.5) * length / 6 }));
  return { west, gate, point, length, doors, width: 3.24, depth: 1.14 };
}

// A tangent frame at each station keeps the cornice bands and the
// drive kerbs a consistent distance from their respective curves.
export function terminalBend(start, corner, end, segments) {
  return Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments;
    const a = start.map((v, j) => v + (corner[j] - v) * t);
    const b = corner.map((v, j) => v + (end[j] - v) * t);
    const tangent = edgeFrame(a, b);
    return (d, last = d) => tangent.point(t * tangent.length, d + (last - d) * t);
  });
}

// Return the long window and the blue parapet around the baggage
// wing. The offset of each course tapers to the thinner drive wall.
function serviceBow({ mass, brick }, start, corner, end, panes) {
  const arc = terminalBend(start, corner, end, 8);
  const strip = (bottom, top, front, side, tone) => {
    const plan = [...arc.map(at => at(front, side)), ...arc.map(at => at(-0.18, -0.18)).reverse()];
    mass.block(plan, { base: bottom, top, tone, edges: false, soffit: true });
  };
  strip(0, 0.35, 1.02, 0.25, cornice);
  strip(0.35, 1.53, 0.95, 0.21, lintel);
  strip(1.48, 1.62, 1.09, 0.27, silver);
  strip(4.18, 4.4, 1.46, 0.42, slate);
  strip(4.4, 4.48, 1.49, 0.45, silver);
  strip(4.48, 5.63, 0.95, 0.21, lintel);
  strip(5.63, 5.82, 1.13, 0.32, recess);
  strip(5.82, 6.39, 1.3, 0.34, officeGlass[0]);
  strip(6.39, 6.53, 1.4, 0.4, silver);
  let offset = 0;
  for (let i = 1; i < arc.length; i++) {
    const a = arc[i - 1], b = arc[i];
    const wall = face(mass, a(0.24, 0.04), b(0.24, 0.04));
    lights(panes, wall, 0, wall.length, 1.62, 4.18, 1, slate, i);
    wall.band(0, wall.length, 3.36, 3.48, 0.17, silver);
    const l = a(0.95, 0.21), r = b(0.95, 0.21);
    for (const [base, top] of [[0.35, 1.48], [4.48, 5.63]]) {
      brickFace(brick, l, r, top, lintel, base, { scale: 1.12, offset, rise: base });
    }
    offset += edgeFrame(l, r).length;
  }
  return arc.map(at => at(0, 0));
}

// The west doors share the main hall's hardware and ribbed walk-off
// mats. The narrower opening has one pair of leaves between sidelights.
function westEntry(mass, doors, panes) {
  const { band, length: w } = doors;
  const leaf = w / 4;
  lights(panes, doors, 0, w, 0.04, 3.07, 4, slate);
  doorLanding(mass, doors, w / 2, leaf);
  for (const x of [0, w - leaf]) {
    band(x, x + leaf, 0, 0.32, 0.14, slate);
    band(x + 0.048, x + leaf - 0.048, 0.32, 0.37, 0.19, silver);
  }
  for (const x of [0, leaf, w - leaf, w]) {
    band(Math.max(0, x - 0.048), Math.min(w, x + 0.048), 0, 2.62, 0.154, silver);
  }
  band(0, w, 2.62, 2.71, 0.18, silver);
  band(0, w, 3, 3.07, 0.15, slate);
}

function westCanopy(mass, f, l, r, depth) {
  const { rect, band } = f;
  const pitch = (r - l) / 4;
  mass.loft(rect(l, r, 2.04, -0.12), rect(l, r, 0.27, -0.12),
    3.23, 3.86, slate, { cap: true, soffit: true });
  // Fold the standing seams over the eave and tuck their high ends
  // under a continuous flashing below the clerestory.
  for (let i = 0; i <= 8; i++) {
    const x = l + i * pitch / 2;
    const seam = d => rect(x - 0.018, x + 0.018, d + 0.071, d - 0.018);
    mass.loft(seam(2.04), seam(0.27), 3.23, 3.86, roofs[1], { cap: true });
  }
  band(l - 0.032, r + 0.032, 3.84, 3.91, 0.405, silver, 0.19);
  band(l - 0.08, r + 0.08, 3.17, 3.23, 2.12, silver, -depth);
  band(l - 0.065, r + 0.065, 3.11, 3.17, 2.09, recess, -depth);
  band(l - 0.08, r + 0.08, 3.05, 3.17, 2.12, silver, 2.015);
  for (const x of [l - 0.08, r]) band(x, x + 0.08, 3.05, 3.17, 2.015, silver, 0.18);

  // Continue the lining through the brick reveal to the door head.
  // Keep both rows of lights on the same axes as the roof seams.
  for (let i = 0; i < 4; i++) {
    const a = l + i * pitch, x = a + pitch / 2;
    for (const [back, front] of [[-depth, 0.53], [0.55, 1.99]]) {
      const holes = i === 1 || i === 2 ? [soffitLight(mass, f, x, (back + front) / 2, 3.07)] : [];
      mass.block(rect(a + 0.01, a + pitch - 0.01, front, back),
        { base: 3.07, top: 3.11, tone: lintel, holes, soffit: true, edges: false });
    }
  }
}

// Keep the two banks of doors behind deep, splayed masonry returns.
// The upper ribbon bridges both recesses under one continuous fascia.
function westWall({ mass, brick }, service, start, panes) {
  const { west, gate, doors, length: w, point, width, depth } = service;
  const f = face(mass, west, gate);
  const { band } = f;
  const pitch = w / 6;
  const shell = [];
  const masonry = (l, r, base, top) => {
    band(l, r, base, top, 0.21, lintel);
    brickFace(brick, point(l, 0.21), point(r, 0.21), top, lintel, base,
      { offset: l, rise: base, scale: 1.12 });
  };
  for (let i = 0; i < 6; i++) {
    const l = Math.max(start, i * pitch), r = (i + 1) * pitch;
    const door = doors.find(d => d.bay === i);
    if (door) {
      const a = door.centre - width / 2, b = door.centre + width / 2;
      const bay = [point(a - 0.25), point(a, -depth), point(b, -depth), point(b + 0.25)];
      shell.push(...bay);
      westEntry(mass, face(mass, bay[1], bay[2]), panes);
      for (const j of [0, 2]) brickFace(brick, bay[j], bay[j + 1], 3.86, lintel, 0, { scale: 1.12 });
      masonry(l, a - 0.25, 0, 4);
      masonry(b + 0.25, r, 0, 4);
      band(a - 0.25, b + 0.25, 3.86, 5.64, 0, recess, -depth);
      band(l, r, 3.86, 4, 0.28, lintel);
      westCanopy(mass, f, l, r, depth);
    } else {
      band(l, r, 0, 0.35, 0.25, cornice);
      if (i === 2 || i === 3) {
        masonry(l, r, 0.35, 1.53);
        masonry(l, l + 0.28, 1.53, 4);
        masonry(r - 0.28, r, 1.53, 4);
        lights(panes, f, l + 0.28, r - 0.28, 1.53, 4, 3, slate, i);
        band(l, r, 1.48, 1.62, 0.28, silver);
      } else masonry(l, r, 0.35, 4);
    }
    band(l, r, 4, 4.13, 0.27, silver);
    if (i === 0) masonry(l, r, 4.13, 5.63);
    else lights(panes, f, l + 0.14, r - 0.14, 4.13, 5.63, 3, slate, i);
  }
  band(start, w, 5.59, 5.82, 0.32, recess, -0.36);
  band(start, w, 5.82, 6.39, 0.34, officeGlass[0], -0.32);
  band(start, w, 6.39, 6.53, 0.4, silver, -0.32);
  return shell;
}

// Return the streamlined brick and metal courses around the short
// north wing. The curve stays inside the survey corners at each end.
// A common set of offsets keeps the ribbon window behind both brows.
function driveWing({ mass, brick }, end, corner, north, q, panes, decks) {
  const run = edgeFrame(corner, north);
  const west = terminalBend(edgeFrame(corner, end).point(1.56), corner, run.point(1.56), 6);
  const east = terminalBend(run.point(run.length - 2.48), north, q(2.48, -0.36), 8);
  const cheek = edgeFrame(end, corner);
  const cuts = [d => cheek.point(0, d), ...west, ...east];
  const line = d => cuts.map(at => at(d));
  const strip = (base, top, depth, tone) => {
    mass.block([...line(depth), ...line(-0.54).reverse()],
      { base, top, tone, edges: false, soffit: true });
  };
  strip(0, 0.4, 0.088, cornice);
  strip(0.4, 1.46, 0, lintel);
  strip(1.46, 1.64, 0.15, silver);
  strip(1.64, 4.16, -0.36, recess);
  strip(4.16, 4.36, 0.38, slate);
  strip(4.36, 4.45, 0.42, silver);
  strip(4.45, 6.08, 0, lintel);
  strip(6.08, 6.23, 0.09, recess);
  let offset = 0;
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i];
    for (const [base, top] of [[0.4, 1.46], [4.45, 6.08]]) {
      brickFace(brick, a(0), b(0), top, lintel, base, { offset, rise: base });
    }
    offset += edgeFrame(a(0), b(0)).length;
    const f = face(mass, a(-0.36), b(-0.36));
    const count = Math.ceil(f.length / 1.48);
    lights(panes, f, 0, f.length, 1.64, 4.16, count, slate, i);
    f.band(0, f.length, 3.26, 3.36, 0.15, silver);
    for (let j = 0; j < count; j++) {
      const t = f.length * j / count;
      f.band(t, t + 0.069, 1.64, 4.16, 0.19, silver);
    }
  }
  // The change of roof height falls on the joint with the hall.
  const jamb = face(mass, q(2.48, -0.36), q(3, -0.36));
  jamb.band(0, jamb.length, 0, 3.86, 0, lintel, -1.06);
  brickFace(brick, q(2.48, -0.36), q(3, -0.36), 3.86, lintel, 0.4, { offset, rise: 0.4 });
  jamb.band(0, jamb.length, 0, 0.4, 0.088, cornice);
  const roof = d => [...line(d), q(3, -1.42), cheek.point(0, -0.94)];
  mass.block(roof(-0.18), { base: 5.64, top: 6.23, tone: cornice, edges: false });
  mass.block(roof(0.23), { base: 6.23, top: 6.71, tone: officeGlass[0], soffit: true, edges: false });
  mass.block(roof(0.32), { base: 6.71, top: 6.85, tone: silver, soffit: true, edges: false });
  roofSheets(decks, roof(0.32), 6.87, west.length);
  return line(-0.54);
}

export function busTerminal(shops, ring, panes, decks) {
  const { mass, brick } = shops;
  const front = face(mass, ring[8], ring[0]), side = face(mass, ring[4], ring[5]);
  const p = front.point, q = side.point;

  // The mapped through walk cuts closest to the bow. Set the glass
  // behind both straight wings to carry its full width around the turn.
  const run = concourseRun(q, p);
  const service = serviceFront(ring);
  const { west, gate } = service;
  const north = q(0, -0.36);
  const { left, right, depth } = terminalEntry;
  const back = face(mass, ring[1], ring[2]);
  const end = back.point(back.length, -1.18);
  const radius = 3.6, start = edgeFrame(west, p(right, -1.34)).point(radius);
  const bow = serviceBow(shops, start, west, service.point(radius), panes);
  const returns = westWall(shops, service, radius, panes);
  const gates = boarding(shops, gate, end, panes, decks);
  const wingEnd = driveWing(shops, end, ring[3], north, q, panes, decks);
  const shell = [...wingEnd, q(3, -depth), q(12, -depth), ...run,
    p(left, -depth), p(right, -depth), p(right, -1.34)];
  // Span the recessed doors on both sides with a continuous deck.
  mass.block([...bow, ...returns, gate, ...gates, end, ...shell],
    { top: 5.64, tone: recess, roof: roofs[0], edges: false });
  roofSheets(decks, [...bow, gate, end, ...shell], 5.66, 1);
  concourse(mass, q, p, run, panes);
  entrance(mass, side, 3, 12, panes);
  entrance(mass, front, left, right, panes);
  wing(shops, p(right, -1.34), start, panes);

  waitingHall(shops, q, p, panes, decks);

  // Keep the louvred housings below the hall coping, set back behind
  // the blue parapet so the wing reads as one low roof from the walk.
  const { rect } = front;
  mass.block(rect(28.7, 45.3, -8.7, -14.3), { base: 5.64, top: 6.02, tone: cornice, roof: roofs[1] });
  for (const [l, r, height] of [[29, 37.5, 7.06], [38, 45, 6.83]]) {
    const housing = rect(l, r, -9, -14);
    mass.block(housing, { base: 6.02, top: height, tone: recess });
    for (let i = 0; i < 4; i++) {
      const side = face(mass, housing[i], housing[(i + 1) % 4]);
      const n = Math.ceil(side.length / 2);
      for (let j = 0; j <= n; j++) {
        const x = j * side.length / n;
        side.band(x - 0.065, x + 0.065, 6.02, height, 0.17, silver, -0.04);
      }
      for (let y = 6.16; y < height - 0.12; y += 0.235) {
        side.band(0, side.length, y, y + 0.098, 0.115, cornice);
      }
    }
    const vent = rect(l - 0.2, r + 0.2, -8.8, -14.2);
    mass.block(vent, { base: height, top: height + 0.16, tone: silver, roof: roofs[2], soffit: true });
    roofSheets(decks, vent, height + 0.18, 0, 1.15);
  }
}
