import { FRONTAGE } from '../materials.js';
import { face, brickFace, lights, shopWindows } from './StreetFront.js';
import { edgeFrame } from './Frontage.js';
import { roofSheets } from './parts.js';

const { slate, silver, recess, officeGlass, cornice, lintel, roofs } = FRONTAGE;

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

// Keep the lower glass behind the pedestrian line. The upper wall
// bridges the door recesses and has its own, larger turning radius.
function concourse(mass, run, panes) {
  for (let i = 1; i < run.length; i++) {
    const f = face(mass, run[i - 1], run[i]);
    const { length: w, band } = f;
    const count = Math.ceil(w / 1.52);
    band(0, w, 0, 0.46, 0.22, cornice);
    band(0, w, 3.51, 3.78, 0.2, slate);
    lights(panes, f, 0, w, 0.46, 3.51, count, slate, i + 1);
    for (let j = 0; j < count; j++) {
      const t = j * w / count;
      band(t - 0.048, t + 0.048, 0.42, 3.63, 0.24, silver);
    }
    band(0, w, 2.66, 2.76, 0.16, silver);
  }
}

// Brambleton door jambs and the back edge of the paved approach.
export const terminalEntry = { left: 13, right: 22, depth: 1.42 };

function entrance(mass, wall, left, right, panes) {
  const { point, band } = wall;
  const doors = face(mass, point(left, -terminalEntry.depth), point(right, -terminalEntry.depth));
  const w = doors.length / 8;
  lights(panes, doors, 0, doors.length, 0.04, 3.49, 8, slate);
  doors.band(0, doors.length, 2.62, 2.78, 0.14, silver);
  for (let i = 1; i < 8; i++) {
    const x = i * w;
    doors.band(x - 0.05, x + 0.05, 0, 2.62, 0.12, silver);
    if (i === 2 || i === 6) {
      doors.band(x - w, x + w, 0, 0.21, 0.15, slate);
      doors.band(x - w, x + w, 0.93, 1.03, 0.18, silver);
    }
  }
  for (const t of [left, right - 0.24]) {
    band(t, t + 0.24, 0, 3.48, -0.6, silver, -1.45);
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

  // A deep continuous canopy, with rounded returns against each
  // wing. Keep the open soffit above both sets of doors.
  const hood = d => {
    const r = 1.56;
    const turn = (at, t, sign) => Array.from({ length: 9 }, (_, i) => {
      const a = Math.PI * i / 16;
      return at(t + sign * r * Math.cos(a), d - r + r * Math.sin(a));
    });
    return [q(2.62, -1.55), ...turn(q, 2.62 + r, -1), ...corner(q, p, d),
      ...turn(p, 22.5 - r, 1).reverse(), p(22.5, -1.55), ...corner(q, p, -1.55).reverse()];
  };
  for (const [base, top, depth, tone] of [[3.4, 3.53, 1.93, lintel],
    [3.53, 3.81, 2.02, slate], [3.81, 3.91, 2.06, silver]]) {
    mass.block(hood(depth), { base, top, tone, soffit: true, edges: false });
  }
  roofSheets(decks, hood(1.98), 3.93, 0);

  const wall = strip(3.86, 4.74, 0.16, lintel);
  strip(4.74, 4.91, 0.32, silver);
  const glass = strip(4.91, 6.54, -0.35, recess);
  let offset = 0;
  for (let i = 1; i < wall.length; i++) {
    const a = wall[i - 1], b = wall[i];
    brickFace(brick, a, b, 4.74, lintel, 3.91, { offset, rise: 3.91 });
    offset += edgeFrame(a, b).length;
    const f = face(mass, glass[i - 1], glass[i]);
    const count = Math.ceil(f.length / 1.65);
    lights(panes, f, 0, f.length, 4.91, 6.54, count, slate, i);
    for (let j = 0; j < count; j++) {
      const t = j * f.length / count;
      f.band(t - 0.05, t + 0.05, 4.91, 6.54, 0.33, silver, -0.04);
    }
  }

  // Carry the roof back to the gate wing. Fold the cap out over the
  // high lights and step the smaller lantern well behind the cornice.
  mass.block([p(23.4, -21), ...inner], { base: 5.64, top: 6.54, tone: recess, edges: false });
  mass.loft(hall(-0.32), hall(0.78), 6.54, 6.82, cornice, { soffit: true });
  mass.block(hall(0.78), { base: 6.82, top: 7.19, tone: officeGlass[0], edges: false });
  mass.block(hall(0.87), { base: 7.19, top: 7.34, tone: silver, soffit: true, edges: false });
  roofSheets(decks, hall(0.87), 7.36, 0);
  const lantern = hall(-5.82);
  mass.block(lantern, { base: 7.34, top: 8.16, tone: slate, edges: false });
  for (let i = 0; i < lantern.length; i++) {
    const f = face(mass, lantern[i], lantern[(i + 1) % lantern.length]);
    lights(panes, f, 0, f.length, 7.44, 8.12, Math.ceil(f.length / 1.57), slate, i);
  }
  mass.block(hall(-5.45), { base: 8.16, top: 8.32, tone: silver, soffit: true, edges: false });
  roofSheets(decks, hall(-5.45), 8.34, 0);
}

// A low baggage hall with recessed banks of glass between the
// masonry end walls. The deeper setbacks stay behind the through walk.
function wing({ mass, brick }, start, end, panes) {
  const { length: w, band, point } = face(mass, start, end);
  const pitch = w / 4;
  const stone = (x, y, bottom, top) => {
    band(x, y, bottom, top, 0.95, lintel, -0.12);
    brickFace(brick, point(x, 0.95), point(y, 0.95), top, lintel, bottom,
      { scale: 1.12, offset: x, rise: bottom });
  };
  for (let i = 0; i < 4; i++) {
    const l = i * pitch, r = l + pitch;
    const left = l + (i === 0 ? 1.42 : 0.52), right = r - (i === 3 ? 1.42 : 0.52);
    stone(l, left, 0.35, 5.63);
    stone(right, r, 0.35, 5.63);
    stone(left, right, 0.35, 1.53);
    stone(left, right, 4.25, 5.63);
    // Splay the brick returns into the window recess. Keep the sill
    // and projecting lintel at the full width of each opening.
    const a = point(left + 0.32, 0.24), b = point(right - 0.32, 0.24);
    for (const [from, to] of [[point(left, 0.95), a], [b, point(right, 0.95)]]) {
      const jamb = face(mass, from, to);
      jamb.band(0, jamb.length, 1.53, 4.25, 0, lintel, -0.18);
      brickFace(brick, from, to, 4.25, lintel, 1.53, { scale: 1.12, rise: 1.53 });
    }
    const glass = face(mass, a, b);
    lights(panes, glass, 0, glass.length, 1.53, 4.25, 5, slate, i);
    glass.band(0, glass.length, 3.36, 3.48, 0.17, silver);
    band(left, right, 1.49, 1.64, 1.09, cornice);
    band(left, right, 4.18, 4.39, 1.46, slate);
    band(left, right, 4.39, 4.47, 1.49, silver);
  }
  band(0, w, 0, 0.35, 1.02, cornice);
  band(0, w, 5.63, 5.82, 1.13, recess);
  band(0, w, 5.82, 6.39, 1.3, officeGlass[0], -0.18);
  band(0, w, 6.39, 6.53, 1.4, silver, -0.32);
}

// The white brick end bay projects past the gate line. Cantilever
// tapered steel ribs out over the apron, with no posts in the drive.
function boarding({ mass, brick }, a, b, panes, decks) {
  const f = face(mass, a, b);
  const { length: w, band, rect, point } = f;
  const pitch = w / 7;
  // The gate frontage sits behind the white end wall. Break the
  // long soffit into seven cantilevered bays over the boarding walk.
  const panel = (l, r, low, high) => {
    band(l, r, low, high, 0.16, lintel);
    brickFace(brick, point(l, 0.16), point(r, 0.16), high, lintel, low, { scale: 1, offset: l, rise: low });
  };
  for (let i = 0; i < 7; i++) {
    const x = pitch * (i + 0.5);
    panel(i * pitch, x - 2.22, 0.35, 4.9);
    panel(x + 2.22, (i + 1) * pitch, 0.35, 4.9);
    if (i < 2 || i === 6) {
      panel(x - 2.22, x + 2.22, 3.37, 4.9);
      band(x - 2.22, x + 2.22, 0, 3.37, 0.21, recess);
      for (let j = 0; j < 2; j++) {
        const l = x - 2.09 + 2.1 * j;
        band(l, l + 2.06, 0.05, 3.24, 0.25, cornice);
        lights(panes, face(mass, point(l, 0.25), point(l + 2.06, 0.25)), 0.08, 1.98, 1.38, 3.16, 2, slate, i);
      }
    } else {
      shopWindows(f, x, 4.15, true);
      panel(x - 2.22, x + 2.22, 4.14, 4.9);
      band(x - 2.24, x + 2.24, 3.86, 4.14, 0.36, slate);
    }
    const t = pitch * i + 0.15;
    band(t - 0.12, t + 0.12, 0, 5.08, 0.22, recess);
    // Flat soffit panels are separated by exposed tapered rafters.
    // Keep the open ends free of supports on the platform.
    band(i * pitch + 0.3, (i + 1) * pitch, 4.96, 5.08, 8.69, FRONTAGE.precast, 0.16);
    mass.loft(rect(t - 0.13, t + 0.13, 0.48, 0), rect(t - 0.13, t + 0.13, 8.74, 0),
      4.09, 4.91, slate, { soffit: true });
    band(t - 0.13, t + 0.13, 4.91, 5.08, 8.74, slate);
  }
  band(-0.11, w + 0.24, 5.08, 5.22, 8.86, lintel);
  band(-0.15, w + 0.3, 5.22, 5.49, 8.92, officeGlass[0]);
  band(-0.18, w + 0.34, 5.49, 5.61, 8.96, silver, -0.14);
  roofSheets(decks, rect(-0.1, w + 0.23, 8.8, 0), 5.63, 0);
  band(0, 0.62, 0, 6.04, 1.19, lintel);
  brickFace(brick, point(0, 1.19), point(0.62, 1.19), 6.04, lintel, 0, { scale: 1.12 });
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
      shopWindows(face(mass, bay[1], bay[2]), width / 2, width, true);
      for (const j of [0, 2]) brickFace(brick, bay[j], bay[j + 1], 3.86, lintel, 0, { scale: 1.12 });
      masonry(l, a - 0.25, 0, 4);
      masonry(b + 0.25, r, 0, 4);
      band(a - 0.25, b + 0.25, 3.86, 5.64, 0, recess, -depth);
      band(l, r, 3.86, 4, 0.28, lintel);
      mass.loft(f.rect(l, r, 2.04, -0.12), f.rect(l, r, 0.27, -0.12),
        3.23, 3.86, slate, { cap: true, soffit: true });
      band(l - 0.08, r + 0.08, 3.11, 3.23, 2.12, silver, -depth);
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

export function busTerminal(shops, ring, panes, decks) {
  const { mass, brick } = shops;
  const front = face(mass, ring[8], ring[0]), side = face(mass, ring[4], ring[5]);
  const p = front.point, q = side.point;

  // The mapped through walk cuts closest to the bow. Set the glass
  // behind both straight wings to carry its full width around the turn.
  const inset = -1.28;
  const service = serviceFront(ring);
  const { west, gate } = service;
  const north = q(0, -0.36);
  const { left, right, depth } = terminalEntry;
  const run = [q(12, inset), ...corner(q, p, inset), p(left, inset)];
  const back = face(mass, ring[1], ring[2]);
  const end = back.point(back.length, -1.18);
  const radius = 3.6, start = edgeFrame(west, p(right, -1.34)).point(radius);
  const bow = serviceBow(shops, start, west, service.point(radius), panes);
  const returns = westWall(shops, service, radius, panes);
  const rear = [gate, end, ring[3], north, q(3, -0.36)];
  const shell = [...rear, q(3, -depth), q(12, -depth), ...run,
    p(left, -depth), p(right, -depth), p(right, -1.34)];
  // The membrane spans both recessed entrances without following the jambs.
  mass.block([...bow, ...returns, ...shell], { top: 5.64, tone: recess, roof: roofs[0], edges: false });
  roofSheets(decks, [...bow, ...shell], 5.66, 1);
  for (let i = 1; i < rear.length; i++) {
    const a = rear[i - 1], b = rear[i];
    const f = face(mass, a, b);
    const { band, length } = f;
    band(0, length, 5.64, 6.18, 0, lintel, -0.38);
    brickFace(brick, a, b, 6.18, lintel);
    band(0, length, 0, 0.38, 0.05, cornice);
    band(0, length, 6.02, 6.18, 0.14, slate);
    band(0, length, 6.18, 6.31, 0.17, silver, -0.34);
    if (i === 3) {
      lights(panes, f, 2.07, length - 2.07, 2.43, 4.06, 9, slate);
      band(1.97, length - 1.97, 4.06, 4.28, 0.64, silver);
    }
  }
  concourse(mass, run, panes);
  entrance(mass, side, 3, 12, panes);
  entrance(mass, front, left, right, panes);
  wing(shops, p(right, -1.34), start, panes);
  boarding(shops, gate, end, panes, decks);

  waitingHall(shops, q, p, panes, decks);

  // Break up the flat roof over the service wing. Two louvred
  // housings stand on one low curb, with a recessed channel between
  // the folded caps. Align the exposed faces with Brambleton.
  const { rect } = front;
  mass.block(rect(26.7, 47.3, -6.7, -15.3), { base: 5.64, top: 6.02, tone: cornice, roof: roofs[1] });
  for (const [l, r, height] of [[27, 39.5, 7.74], [40, 47, 7.06]]) {
    const housing = rect(l, r, -7, -15);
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
    const vent = rect(l - 0.2, r + 0.2, -6.8, -15.2);
    mass.block(vent, { base: height, top: height + 0.16, tone: silver, roof: roofs[2], soffit: true });
    roofSheets(decks, vent, height + 0.18, 0, 1.15);
  }
}
