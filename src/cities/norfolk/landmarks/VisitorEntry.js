import { Color, Path } from 'three';
import { FRONTAGE as t } from '../materials.js';
import { circle } from './MemorialDome.js';
import { bar } from './NorthTrim.js';
import { face, lights } from './StreetFront.js';

// Dimensions in the frame of the visitor centre's City Hall frontage.
// The stairs rise into the footprint, behind the existing through walk.
export const visitorHalf = 3.21, visitorToe = 0.22, visitorPost = 2.408;
const recess = 3.06, rise = 0.16, run = 0.32, floor = 6 * rise, door = 1.1;
const landing = visitorToe - 5 * run;

// One transom spans both leaves. The narrow sidelights line up
// with the door jambs, the outer panes with the posts above.
function screen(glass, f) {
  const { band, panel } = f;
  const x = visitorHalf, head = floor + 2.56, jamb = door + 0.36;
  const cuts = [0, x - visitorPost, x - jamb, x - door, x + door, x + jamb, x + visitorPost, 2 * x];
  for (let i = 1; i < cuts.length; i++) {
    const l = cuts[i - 1], r = cuts[i];
    lights(glass, f, l, r, floor + 0.04, head, l < x && r > x ? 2 : 1, t.silver);
    lights(glass, f, l, r, head + 0.1, 4.84, 1, t.silver, 2);
  }
  band(0, 2 * x, floor, floor + 0.082, 0.153, t.silver);
  band(0, 2 * x, head, head + 0.1, 0.164, t.paint[0]);
  band(x - door - 0.14, x + door + 0.14, head + 0.04, head + 0.23, 0.28, t.lintel);
  for (const s of [-1, 1]) {
    const leaf = x + s * door / 2;
    for (const d of [door, jamb]) {
      const u = x + s * d;
      band(u - 0.057, u + 0.057, floor, 4.89, 0.205, t.paint[0]);
    }
    const post = x + s * visitorPost;
    band(post - 0.094, post + 0.094, floor, 4.89, 0.241, t.lintel);
    band(leaf - 0.49, leaf + 0.49, floor + 0.062, floor + 0.32, 0.145, t.silver);
    band(leaf - 0.49, leaf + 0.49, floor + 0.94, floor + 1.02, 0.132, t.silver);
    const pull = x + s * 0.14;
    for (const h of [floor + 0.96, floor + 1.46]) {
      band(pull - 0.032, pull + 0.032, h, h + 0.044, 0.211, t.silver, 0.065);
    }
    band(pull - 0.024, pull + 0.024, floor + 0.91, floor + 1.54, 0.232, t.shop, 0.189);
  }
  panel(x - 0.06, x + 0.06, floor, head, t.paint[0], 0.154);
}

// Follow the bent pipe from the first tread to the landing. Sample
// only the bends, keeping the straight rake a single span. Both ends
// turn down into sockets, entirely behind the first nosing.
function handrail(mass, f, u) {
  const at = d => f.point(u, visitorToe - d);
  const top = visitorToe - landing, high = floor + 0.91;
  const foot = 0.21, heel = top + run, low = high - (floor - rise);
  const path = new Path();
  path.moveTo(foot, rise);
  path.lineTo(foot, 0.39);
  path.quadraticCurveTo(foot, 0.48, 0.12, 0.48);
  path.quadraticCurveTo(0.035, 0.48, 0.035, 0.57);
  path.lineTo(0.035, 0.9);
  path.quadraticCurveTo(0.035, low - 0.055, 0.145, low);
  path.lineTo(top + 0.145, high);
  path.quadraticCurveTo(heel, high + (run - 0.145) * rise / run, heel, high - 0.13);
  path.lineTo(heel, floor);

  // Sweep round sections normal to the grip in the existing wall batch.
  const points = path.getPoints(4), paint = new Color(t.paint[0]);
  const [x, z] = at(0), [a, b] = at(1), dx = a - x, dz = b - z;
  const section = circle([0, 0], 1, 8);
  let last;
  for (const [i, p] of points.entries()) {
    const dir = (points[i + 1] ?? p).clone().sub(points[i - 1] ?? p).normalize();
    const [cx, cz] = at(p.x);
    const ring = section.map(([side, up]) => {
      const nx = side * dz - up * dir.y * dx, nz = -side * dx - up * dir.y * dz;
      const ny = up * dir.x, r = 0.027;
      return [cx + r * nx, p.y + r * ny, cz + r * nz, nx, ny, nz, paint];
    });
    if (last) for (let j = 0; j < ring.length; j++) {
      const k = (j + 1) % ring.length;
      for (const v of [last[j], last[k], ring[k], last[j], ring[k], ring[j]]) mass._corner(...v);
    }
    last = ring;
  }

  const mid = 3 * run + 0.145;
  for (const [d, base] of [[foot, rise], [mid, 4 * rise], [heel, floor]]) {
    mass.block(circle(at(d), 0.066, 8), { base, top: base + 0.036, tone: t.silver, edges: false });
  }
  mass.block(circle(at(mid), 0.022, 8), { base: 4 * rise, top: low + 3 * rise, tone: t.paint[0], edges: false });
}

// The display-side screen follows the rake, then turns level at the
// landing. Set the glass behind it so the rails read in silhouette.
function displayReturn(mass, glass, f, l) {
  const side = face(mass, f.point(l + 0.11, visitorToe), f.point(l + 0.11, -recess));
  const end = side.length - 0.14, slope = visitorToe - landing;
  lights(glass, side, 0.15, end, floor, 4.76, 3, t.silver, 2);
  side.band(0.15, end, floor - 0.11, floor, 0.124, t.lintel);
  side.band(0.15, end, 3.52, 3.62, 0.121, t.paint[0]);
  for (const i of [0, 2, 5, 7, 9]) {
    const x = i * run + 0.067, y = Math.min(floor, (i + 1) * rise);
    side.band(x - 0.031, x + 0.031, y, y + 1.024, 0.227, t.paint[0], 0.171);
  }
  for (let i = 0; i < 7; i++) {
    const h = 0.16 + i * 0.14;
    bar(mass, side, 0.067, rise + h, slope + 0.067, floor + h, 0.046, 0.222, t.paint[0]);
    side.band(slope + 0.056, end, floor + h - 0.023, floor + h + 0.023, 0.222, t.paint[0], 0.176);
  }
}

export function visitorShell(mass, glass, ring, top, tone) {
  const f = face(mass, ring[13], ring[0]);
  const { point, band, rect } = f, x = f.length / 2;
  const l = x - visitorHalf, r = x + visitorHalf;
  const opening = rect(l, r, 0, -recess);
  mass.block([...ring, opening[0], opening[3], opening[2], opening[1]], { top, tone, roof: t.roofs[1] });
  mass.block(opening, { base: 4.89, top, tone: t.paint[0], roof: t.roofs[1], soffit: true, edges: false });
  screen(glass, face(mass, point(l, -recess), point(r, -recess)));

  // Recessed ceiling, panelled returns and inset pairs of lights.
  band(l, r, 4.818, 4.89, 0.24, t.cornice, -recess);
  for (const u of [l, r - 0.11]) {
    band(u, u + 0.11, 0, 4.82, 0.16, t.paint[0], -recess);
    for (const d of [-0.93, -2.23]) {
      const mid = u < x ? l + 1.11 : r - 1.11;
      band(mid - 0.101, mid + 0.101, 4.782, 4.82, d + 0.104, t.silver, d - 0.104);
      band(mid - 0.073, mid + 0.073, 4.773, 4.784, d + 0.076, t.shop, d - 0.076);
    }
  }
  for (let i = 0; i < 6; i++) {
    const d = visitorToe - i * run, h = (i + 1) * rise;
    const back = i === 5 ? -recess : d - run;
    band(l + 0.11, r - 0.11, 0, h, d, t.cornice, back);
    band(l + 0.11, r - 0.11, h - 0.036, h, d + 0.021, t.lintel, d);
  }
  for (const side of [-1, 1]) {
    handrail(mass, f, x + side * door);
    handrail(mass, f, x + side * 2.65);
  }

  displayReturn(mass, glass, f, l);
  const cut = d => rect(r - 0.367, r - 0.11, d, landing - 0.16);
  band(r - 0.367, r - 0.11, 0, 0.68, visitorToe + 0.08, t.precast, landing - 0.16);
  mass.loft(cut(visitorToe + 0.08), cut(landing), 0.68, 1.59, t.lintel, { cap: true });
  band(r - 0.367, r - 0.11, floor, 1.59, landing - 0.16, t.lintel, -recess);
}
