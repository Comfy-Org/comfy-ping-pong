import * as THREE from 'three';
import { FRONTAGE } from '../materials.js';
import { face, brickFace, shopWindows } from './StreetFront.js';

const { slate, silver, recess, sky, windows, officeGlass, precast, cornice, lintel, roofs } = FRONTAGE;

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

// Carry the interior texture through the bend at a constant scale.
// The clerestory reflects daylight over the deeper panes below.
function concourse({ mass, glass }, run) {
  let distance = 0;
  for (let i = 1; i < run.length; i++) {
    const a = run[i - 1], b = run[i];
    const { length: w, band, panel, point } = face(mass, a, b);
    const sheet = new THREE.PlaneGeometry(w, 3.05);
    const uv = sheet.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setX(j, (distance + uv.getX(j) * w) / 8.4);
    const [x, z] = point(w / 2, 0.045);
    glass.add(sheet, x, 1.985, z, Math.atan2(b[1] - a[1], a[0] - b[0]));
    distance += w;
    band(0, w, 0, 0.46, 0.22, cornice);
    band(0, w, 3.51, 3.78, 0.2, slate);
    panel(0, w, 3.78, 6.18, officeGlass[0], 0.055, sky);
    const panes = Math.ceil(w / 1.52);
    for (let j = 0; j < panes; j++) {
      const t = j * w / panes;
      band(t - 0.048, t + 0.048, 0.42, 6.18, 0.24, silver);
    }
    band(0, w, 2.66, 2.76, 0.16, silver);
  }
}

// A bank of doors deep inside each entrance, sheltered by a thin
// cantilever. The beam above the recess carries the high window wall.
function entrance(mass, wall, left, right) {
  const { point, band, panel } = wall;
  const doors = face(mass, point(left, -1.42), point(right, -1.42));
  const w = doors.length / 2;
  for (const x of [w / 2, 1.5 * w]) shopWindows(doors, x, w, true);
  band(left, right, 3.86, 6.18, -0.36, recess, -1.46);
  panel(left, right, 4.02, 6.18, officeGlass[0], -0.29, sky);
  for (let i = 0; i <= 6; i++) {
    const t = left + (right - left) * i / 6;
    band(t - 0.05, t + 0.05, 3.92, 6.18, -0.13, silver, -0.38);
  }
  band(left - 0.48, right + 0.48, 3.38, 3.56, 2.23, slate, -1.46);
  band(left - 0.52, right + 0.52, 3.56, 3.79, 2.28, silver, -1.46);
}

// Tall, deeply spaced masonry bays along the lower baggage wing.
// The slot windows sit back at the inner face of the precast webs.
function wing({ mass, brick }, a, b) {
  const { length: w, band, panel, point } = face(mass, a, b);
  const count = 7, pitch = w / count;
  for (let i = 0; i < count; i++) {
    const l = i * pitch, r = l + pitch;
    band(l, r - 1.22, 0.32, 5.59, 0.32, precast);
    brickFace(brick, point(l, 0.32), point(r - 1.22, 0.32), 5.59, precast, 0.32, { scale: 1.12 });
    band(l, l + 0.27, 0.32, 5.59, 0.49, lintel);
    panel(r - 1.22, r, 0.32, 5.59, recess, 0.03);
    panel(r - 1.12, r - 0.1, 0.62, 4.28, windows[i % 3], 0.075, sky);
    panel(r - 1.12, r - 0.1, 4.38, 5.45, officeGlass[0], 0.075, sky);
  }
  band(0, w, 0, 0.32, 0.4, cornice);
  band(0, w, 5.59, 6.41, 0.56, slate);
  band(0, w, 6.41, 6.54, 0.62, silver, -0.32);
}

// Covered stands on the through drive. Tapered cantilevers spring
// from the wall, leaving the entire apron and drive open below them.
function boarding(mass, a, b) {
  const f = face(mass, a, b);
  const { length: w, band, rect, panel } = f;
  const pitch = w / 7;
  for (let i = 0; i < 7; i++) {
    const x = pitch * (i + 0.5);
    if (i < 2 || i === 6) {
      // Lower baggage shutters at the two ends of the passenger gates.
      band(x - 1.82, x + 1.82, 0, 3.15, 0.1, slate);
      panel(x - 1.68, x + 1.68, 0.05, 2.96, windows[2], 0.13, silver);
      panel(x - 1.68, x + 1.68, 1.7, 2.24, recess, 0.16);
    } else {
      shopWindows(f, x, 3.85, true);
      band(x - 2.14, x + 2.14, 3.86, 4.14, 0.36, slate);
    }
    const t = pitch * i + 0.15;
    band(t - 0.12, t + 0.12, 0, 4.86, 0.22, recess);
    mass.loft(rect(t - 0.12, t + 0.12, 0.46, 0), rect(t - 0.12, t + 0.12, 6.34, 0),
      4.15, 4.93, slate, { soffit: true });
  }
  band(0, w, 4.91, 5.09, 6.48, silver);
  band(0, w, 5.09, 5.32, 6.54, slate);
  band(0, w, 5.32, 5.4, 6.58, silver, 6.14);
}

// A high band of lights over the service doors, returning the blue
// fascia along the west drive. Keep the loading wall mostly pale brick.
function westWall(mass, a, b) {
  const f = face(mass, a, b);
  const { length: w, band, panel } = f;
  band(0, w, 5.59, 6.41, 0.34, slate);
  band(0, w, 6.41, 6.54, 0.4, silver, -0.32);
  const pitch = w / 6;
  for (let i = 0; i < 6; i++) {
    const x = pitch * (i + 0.5);
    band(x - 2.1, x + 2.1, 4.12, 5.59, 0.09, recess);
    for (let j = -1; j <= 1; j++) {
      const t = x + j * 1.36;
      panel(t - 0.63, t + 0.63, 4.25, 5.51, windows[2], 0.12, sky);
    }
    band(x - 2.12, x + 2.12, 4, 4.13, 0.21, silver);
    if (i === 1 || i === 4) {
      shopWindows(f, x, 3.24, true);
      band(x - 1.86, x + 1.86, 3.12, 3.37, 1.57, slate);
    }
  }
}

export function busTerminal(shops, ring) {
  const { mass, brick } = shops;
  const front = face(mass, ring[8], ring[0]), side = face(mass, ring[4], ring[5]);
  const p = front.point, q = side.point;

  // The mapped through walk cuts closest to the bow. Set the glass
  // behind both straight wings to carry its full width around the turn.
  const inset = -1.28;
  const west = p(front.length - 0.38, -0.67), north = q(0, -0.36);
  const run = [q(12, inset), ...corner(q, p, inset), p(13, inset)];
  const service = [west, ring[1], ring[2], ring[3], north, q(3, -0.36)];
  const shell = [...service, q(3, -1.42), q(12, -1.42), ...run,
    p(13, -1.42), p(22, -1.42), p(22, -0.67)];
  mass.block(shell, { top: 6.18, tone: recess, roof: roofs[0], edges: false });
  for (let i = 1; i < service.length; i++) {
    brickFace(brick, service[i - 1], service[i], 6.18, lintel);
    const { band, length } = face(mass, service[i - 1], service[i]);
    band(0, length, 0, 0.38, 0.05, cornice);
    if (i === 1) continue;
    band(0, length, 5.73, 6.18, 0.14, slate);
    band(0, length, 6.18, 6.31, 0.17, silver, -0.34);
  }
  concourse(shops, run);
  entrance(mass, side, 3, 12);
  entrance(mass, front, 13, 22);
  wing(shops, p(22, -0.67), west);
  westWall(mass, west, ring[1]);
  boarding(mass, ring[1], ring[2]);

  // Set the ventilated roof monitor well behind the parapet.
  const { rect } = front;
  mass.block(rect(27, 47, -7, -15), { base: 6.18, top: 7.46, tone: windows[2] });
  for (const y of [6.48, 6.78, 7.08, 7.38]) {
    mass.block(rect(26.88, 47.12, -6.88, -15.12), { base: y, top: y + 0.09, tone: cornice, edges: false });
  }
  mass.block(rect(26.7, 47.3, -6.7, -15.3), { base: 7.46, top: 7.68, tone: silver, roof: roofs[2], soffit: true });

  // Lift only the waiting hall above the two flat service roofs. The
  // shadow line and the broad folded-metal fascia share the same sweep.
  const hall = d => [p(23.4 + d, -19 - d), q(2 - d, d), ...corner(q, p, d), p(23.4 + d, d)];
  for (const [base, top, offset, tone] of [[6.18, 6.42, 0.19, recess], [6.42, 6.57, 0.58, silver],
    [6.57, 7.98, 0.52, officeGlass[0]], [7.98, 8.14, 0.63, silver]]) {
    mass.block(hall(offset), { base, top, tone, roof: roofs[1], soffit: true, edges: false });
  }
  mass.block(hall(-0.12), { base: 8.14, top: 8.23, tone: slate, roof: roofs[0], edges: false });
}
