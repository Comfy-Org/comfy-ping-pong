import * as THREE from 'three';
import { FRONTAGE as t, castStone, transitAluminium } from '../materials.js';
import { strips } from '../plan.js';
import { around, face } from './StreetFront.js';
import { STREET } from './Podium.js';
import { Parts } from './parts.js';
import { platformBase, platformFittings } from './TransitPlatform.js';

export const isTransitCenter = id => id === 624555760 || id === 624555761;

// The architect's public project views show the silver panel grid wrapping
// over each lip and continuing across the underside. Keep the material in
// metres on the returns and the panel count integral on the curved faces.
// https://www.tmarchitects.com/projects/hrt-downtown-transit-station/
function skin(shell, bays, rows, warp, section = 'panel') {
  const steel = section === 'steel', folded = section === 'vault';
  const steps = n => steel ? 1 : folded ? n : n * 2;
  const g = new THREE.BoxGeometry(1, 1, 1, steps(bays), 1, steps(rows));
  const { position, normal, uv } = g.attributes;
  const colours = [];
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) + .5, v = position.getZ(i) + .5, h = position.getY(i) + .5;
    position.setXYZ(i, ...warp(u, v, h));
    const vertical = Math.abs(normal.getY(i)) < .5;
    uv.setXY(i, Math.abs(normal.getX(i)) > .5 ? v * rows : u * bays, vertical ? h : v * rows);
    const light = vertical ? 1.04 : normal.getY(i) < 0 ? 1.26 : .94;
    if (steel) colours.push(.085, .103, .13);
    else if (folded) colours.push(light * .84, light * .96, light * 1.06);
    else colours.push(light, light, light);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  // The platform soffit is folded on the diagonal of each sheet.
  // Give adjacent facets separate normals, keeping their vertices shared
  // in space so the seams stay closed as the arch changes curvature.
  const sheet = folded ? g.toNonIndexed() : g;
  sheet.computeVertexNormals();
  shell.add(sheet);
  if (folded) foldSeams(shell, sheet);
}

// A narrow bright return along each diagonal on the underside. Trace
// the actual triangulation so even the curled tips keep their joints.
function foldSeams(shell, sheet) {
  const { position, normal, uv } = sheet.attributes;
  const points = [], colours = [], tex = [];
  const corner = (a, b, width) => {
    const x = THREE.MathUtils.lerp(position.getX(a), position.getX(b), width);
    const y = THREE.MathUtils.lerp(position.getY(a), position.getY(b), width);
    const z = THREE.MathUtils.lerp(position.getZ(a), position.getZ(b), width);
    points.push(x, y - .006, z);
    colours.push(1.58, 1.69, 1.78);
    tex.push(.5, .5);
  };
  for (let i = 0; i < position.count; i += 3) {
    if (normal.getY(i) > -.7) continue;
    for (let j = 0; j < 3; j++) {
      const a = i + j, b = i + (j + 1) % 3, c = i + (j + 2) % 3;
      if (uv.getX(a) === uv.getX(b) || uv.getY(a) === uv.getY(b)) continue;
      corner(a, c, 0); corner(b, c, 0); corner(a, c, .009);
      corner(a, c, .009); corner(b, c, 0); corner(b, c, .009);
    }
  }
  const seams = new THREE.BufferGeometry();
  seams.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  seams.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  seams.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
  seams.computeVertexNormals();
  shell.add(seams);
}

// One open pavilion at the street. The offset legs spring from a low
// stone plinth. Transverse ribs follow the two slopes of the folded roof.
function streetShelter(ctx) {
  const { axis, mass, shell } = ctx;
  const { point, length, rect, band } = axis;
  const mid = length / 2, center = -1.7, half = mid + 1;
  const roof = (s, v) => 3.86 + .055 * Math.abs(s - mid) + .123 * Math.abs(v);
  // The last two panels on each end fold back in plan to the projecting
  // spine. Cut the ends of the rafters to the same polygon as the eave.
  const widths = [6.5, 6.5, 6.18, 4.6, .34];
  const reach = u => {
    const t = Math.abs(u - .5) * 8, i = Math.min(3, Math.floor(t));
    return THREE.MathUtils.lerp(widths[i], widths[i + 1], t - i);
  };
  const station = u => mid + (2 * u - 1) * half;
  skin(shell, 16, 8, (u, v, h) => {
    const s = station(u), d = (1 - 2 * v) * reach(u);
    const [x, z] = point(s, center + d);
    return [x, roof(s, d) + .235 * h, z];
  });
  platformBase(ctx, mid, center, 8.8, 1.62, true);
  for (const side of [-1, 1]) {
    const leg = mid + side * 3.8, knee = mid + side * half / 4;
    const joint = (s, r, depth) => rect(s - r, s + r, center + depth, center - depth);
    mass.loft(joint(leg, .28, .188), joint(knee, .216, .188), .71, 3.64, t.slate);
    band(leg - .342, leg + .342, .748, .795, center + .242, t.windows[2], center - .242);
    // The knee widens into the central box girder just below a rafter.
    mass.loft(joint(knee + side * .27, .213, .158), joint(knee, .69, .158), 3.02, 3.72, t.slate);
    for (const flange of [false, true]) {
      skin(shell, 1, 1, (u, v, h) => {
        const s = mid + (side === 1 ? u : u - 1) * half;
        const [x, z] = point(s, center + (.5 - v) * (flange ? .49 : .41));
        const top = roof(s, 0) + .04, base = top - .54 + .019 * Math.abs(s - mid);
        return [x, flange ? base - .04 + h * .046 : base + h * (top - base), z];
      }, 'steel');
    }
    // White folded fascia and its narrow return below the panel edge.
    skin(shell, 16, 1, (u, v, h) => {
      const s = station(u), d = side * (reach(u) - .052) + (.5 - v) * .136;
      const [x, z] = point(s, center + d);
      return [x, roof(s, d) - .042 + .29 * h, z];
    });
  }
  for (let j = 1; j < 8; j++) {
    for (const side of [-1, 1]) {
      skin(shell, 1, 1, (u, v, h) => {
        const t = j / 8 + .19 * (u - .5) / (2 * half);
        const s = station(t), d = (side === 1 ? 1 - v : -v) * (reach(t) - .06);
        const [x, z] = point(s, center + d);
        return [x, roof(s, d) + .025 - (1 - h) * (.358 - .018 * Math.abs(d)), z];
      }, 'steel');
    }
  }
}

// Wrap the fascia around the two ends. The lower edge draws in under
// the lip while the upper edge holds the existing canopy outline.
const cornerCut = r => 4.45 * r ** 2.5;

function vaults({ axis, mass, glass, shell, spans, center, height }) {
  const { point, band } = axis;
  for (let i = 1; i < spans.length; i++) {
    const start = spans[i - 1], b = spans[i], last = i === spans.length - 1;
    const bays = Math.round((b - start) / 1.6);
    // End the slot three full sheets short of the eastern lip.
    const slotEnd = last ? b - 3 * (b - start - .012) / bays : b;
    for (const side of [-1, 1]) {
      skin(shell, bays, 7, (u, v, h) => {
        const r = side > 0 ? 1 - v : v;
        const cut = cornerCut(r) + .24 * (1 - h);
        const left = start + (i === 1 ? cut : .012);
        const right = b - (last ? cut : .012);
        const s = left + (right - left) * u;
        // Stagger the eaves with the sawtooth berths. Ease that offset
        // out at the noses so the two halves have the same curvature.
        const stagger = .82 * ((i === 1 ? 0 : 1 - u) - (last ? 0 : u));
        const d = center(s) + side * (1.54 + (9.54 + .21 * h) * r) + stagger * r;
        const [x, z] = point(s, d);
        return [x, height(s, d) + (.54 + .1 * r) * h, z];
      }, 'vault');

      // The inner face of the open slot is an arched silver girder.
      // Hang the web deeper at the bearings and fold a lip over it.
      if (i > 3) {
        const web = (u, v, h, cap) => {
          const s = start + (slotEnd - start) * u;
          const d = center(s) + side * (cap ? 1.5 : 1.54) + (.5 - v) * (cap ? .26 : .18);
          const [x, z] = point(s, d);
          const y = height(s, center(s)), crown = y + .53;
          const foot = y - .29 + .22 * 4 * u * (1 - u);
          return [x, cap ? crown + .064 * h : foot + h * (crown - foot), z];
        };
        skin(shell, bays, 1, (u, v, h) => web(u, v, h, false));
        skin(shell, bays, 1, (u, v, h) => web(u, v, h, true));
      }
    }
    // Bridge the slot above the hall and around the last boarding bay.
    // Leave the middle of the platform open to the sky between ties.
    if (i <= 3 || last) {
      skin(shell, last ? 3 : bays, 2, (u, v, h) => {
        const hi = b - (last ? .24 * (1 - h) : 0);
        const lo = last ? hi - 3 * (hi - start - .012) / bays : start + (i === 1 ? .24 * (1 - h) : 0);
        const s = lo + u * (hi - lo), d = center(s) + 1.54 - v * 3.08;
        const [x, z] = point(s, d);
        return [x, height(s, d) + .54 * h, z];
      }, 'vault');
    }
    if (i <= 3) {
      // Set the clerestory back behind the broad silver leading edge.
      const a = start + (i === 1 ? 3.75 : 0);
      skin(shell, 11, 2, (u, v, h) => {
        const s = a + u * (b - a), d = center(s) + 1.64 - v * 3.28;
        const [x, z] = point(s, d);
        return [x, height(s, d) + 1.07 + .105 * h, z];
      });
      if (i === 1 || i === 3) {
        const s = i === 1 ? a : b;
        const c = center(s), y = height(s, c);
        const ends = [point(s, c + 1.54), point(s, c - 1.54)];
        const cap = face(mass, ...(i === 1 ? ends.reverse() : ends));
        cap.band(0, cap.length, y + .5, y + 1.1, .03, t.silver, -.06);
        for (let j = 0; j < 3; j++) {
          glass.panel(cap.point(j + .07), cap.point(j + 1), y + .56, y + 1.04, t.lancet, .06, t.sky);
        }
      }
      for (const side of [-1, 1]) {
        const at = u => {
          const s = a + u * (b - a);
          return point(s, center(s) + side * 1.54);
        };
        const f = side > 0 ? face(mass, at(0), at(1)) : face(mass, at(1), at(0));
        for (let j = 0; j < 10; j++) {
          const x = f.length * j / 10, next = f.length * (j + 1) / 10;
          const s = a + (b - a) * (side > 0 ? j : 9 - j) / 10;
          const y = height(s + (b - a) / 20, center(s));
          f.band(x, next, y + .42, y + 1.15, .03, t.silver, -.08);
          glass.panel(f.point(x + .055), f.point(next - .055), y + .56, y + 1.06, t.lancet, .052, t.sky);
        }
      }
    }
    if (i > 3 && !last) {
      const s = (start + b) / 2, d = center(s), y = height(s, d);
      band(s - .095, s + .095, y + .22, y + .48, d + 1.51, t.silver, d - 1.51);
    }
    if (!last) {
      const c = center(b);
      band(b - .12, b + .12, 4.35, 4.59, c + 1.6, t.windows[2], c - 1.6);
      band(b - .17, b + .17, 4.31, 4.35, c + 1.58, t.silver, c - 1.58);
      for (const side of [-1, 1]) {
        // House the cross-member inside the joint between vaults.
        // Only the shallow tapered flange shows below the soffit.
        skin(shell, 1, 1, (u, v, h) => {
          const r = side > 0 ? 1 - v : v;
          const d = c + side * (1.54 + 8.98 * r);
          const [x, z] = point(b + (u - .5) * .28, d);
          return [x, height(b, d) + .12 - (1 - h) * (.31 - .13 * r), z];
        }, 'steel');
        const post = c + side * 4.81, y = height(b, post);
        band(b - .22, b + .22, y - .27, y - .21, post + .23, t.windows[2], post - .23);
        band(b - .2, b + .2, y - .21, y - .115, post + .21, t.silver, post - .21);
      }
    }
  }
}

// Infill only the western waiting room. Its rounded end sits well inside
// the boarding edge, leaving a continuous route around the glazed wall.
function waitingRoom({ axis, mass, shell, glass, center, height, spans, block, shadows }) {
  const end = spans[3] - 1;
  const wall = [[2.2, 0], [2.7, 2.23], [4.25, 3.91], [6.5, 4.52],
    [end - 1.4, 4.52], [end, 3.12], [end, -3.12], [end - 1.4, -4.52],
    [6.5, -4.52], [4.25, -3.91], [2.7, -2.23]];
  const ring = wall.map(([s, d]) => axis.point(s, center(s) + d));
  const head = 3.74;
  block(ring, head, t.recess);
  around(mass, ring, (f, i) => {
    const { length, point, band } = f;
    const [a, l] = wall[i], [b, r] = wall[(i + 1) % wall.length];
    const ceiling = u => {
      const s = a + u * (b - a);
      return height(s, center(s) + l + u * (r - l));
    };
    const [x, z] = point(length / 2), [u, v] = point(0);
    shadows.pad(x, STREET, z, length, .24, Math.atan2(v - z, x - u), 1.18, .6);
    const n = Math.max(1, Math.round(length / 1.56)), pitch = length / n;
    skin(shell, n, 1, (s, d, h) => {
      const [px, pz] = point(s * length, .08 - .22 * d);
      return [px, head + h * (ceiling(s) - head + .13), pz];
    });
    // A continuous recessed head follows the bowed glass. Turn a
    // narrow silver hem over the black gasket at the foot of the panels.
    band(0, length, head, head + .054, .154, t.silver);
    if (n === 1) band(length / 2 - .012, length / 2 + .012, head + .054, ceiling(.5), .094, t.silver);
    // The silver head trim tracks the soffit over the bowed approach.
    // Recess a small downlight beneath the lip of each end panel.
    if (i < 3 || i >= 8) {
      skin(shell, 2, 1, (u, v, h) => {
        const [px, pz] = point(u * length, .29 - .24 * v);
        return [px, ceiling(u) - .084 + .13 * h, pz];
      });
      const ringAt = r => Array.from({ length: 12 }, (_, j) => {
        const a = j * Math.PI / 6;
        return point(length / 2 + r * Math.cos(a), .302 - r * Math.sin(a));
      });
      const y = ceiling(.5);
      mass.loft(ringAt(.116), ringAt(.146), y - .163, y - .048, t.silver, { cap: true, soffit: true });
      mass.loft(ringAt(.079), ringAt(.104), y - .183, y - .162, t.slate, { soffit: true });
      mass.loft(ringAt(.066), ringAt(.066), y - .192, y - .18, t.lintel, { soffit: true });
    }
    const doors = n > 8 ? [4, n - 6] : i === 5 ? [1] : [];
    for (let j = 0; j < n; j++) {
      const left = j * pitch, right = left + pitch;
      const leaf = doors.find(k => j === k || j === k + 1);
      const entry = leaf !== undefined;
      const tint = t.officeGlass[(j + i) % 4];
      const pane = (lo, hi, base, top) => glass.panel(point(left + .04), point(right - .04), lo, hi, base, entry ? .044 : .12, top);
      pane(.14, 1.13, t.lancet, tint);
      pane(1.17, 2.56, tint, t.sky);
      pane(2.65, head - .03, t.lancet, t.sky);
      const post = j % 4 === 0;
      band(left - .05, left + .05, 0, post ? ceiling(j / n) + .03 : head, .165, post ? t.lancet : t.slate);
      if (post) {
        const top = ceiling(j / n);
        band(left - .091, left + .091, top - .095, top + .05, .238, t.windows[2], -.04);
        band(left - .098, left + .098, top - .12, top - .095, .245, t.silver, -.04);
        band(left - .025, left + .025, .16, head, .18, t.silver);
        band(left + .05, left + .115, .16, head, .145, t.studioPaint[0]);
      }
      if (entry) {
        const handle = j === leaf ? right - .14 : left + .14;
        band(handle - .027, handle + .027, .86, 1.49, .19, t.silver, .13);
        for (const y of [.86, 1.46]) band(handle - .03, handle + .03, y, y + .03, .18, t.silver);
        band(left, right, 0, .14, .115, t.silver);
        band(left, right, 2.56, 2.77, .29, t.lancet);
      } else {
        band(left, right, 0, .14, .16, t.slate);
        band(left, right, 1.13, 1.17, .17, t.silver);
      }
    }
    band(0, length, 2.56, 2.65, .165, t.silver);
    band(0, length, head - .05, head, .2, t.slate);
  });
}

export function transitCenter(mass, { id, ring }, glass, shadows, colliders) {
  const kiosk = id === 624555761;
  const axis = kiosk ? face(mass, ring[1], ring[6]) : face(mass, ring[32], ring[16]);
  const shell = new Parts(), stone = new Parts(), group = new THREE.Group();
  group.name = kiosk ? 'Street shelter' : 'Transit island';
  group.position.y = STREET;
  const [x0, z0] = axis.point(0), [x1, z1] = axis.point(1);
  const station = ([x, z]) => (x - x0) * (x1 - x0) + (z - z0) * (z1 - z0);
  const block = (foot, top, tone) => {
    mass.block(foot, { top, tone, edges: false });
    colliders.push(...strips(foot, { step: .4 }));
  };
  const shadow = (s, d, w, depth) => {
    const [x, z] = axis.point(s, d);
    shadows.pad(x, STREET, z, w, depth, Math.atan2(z0 - z1, x1 - x0), .64, .59);
  };
  const ctx = { axis, mass, shell, stone, glass, block, shadow, shadows, group, colliders };
  if (kiosk) streetShelter(ctx);
  else {
    const spans = [-1.9, ...[[3, 29], [5, 27], [7, 25], [10, 23], [12, 21], [14, 19]]
      .map(([i, j]) => (station(ring[i]) + station(ring[j])) / 2), axis.length + 1.9];
    const center = s => -1.93 + .021 * s;
    const height = (s, d) => {
      const i = Math.max(1, spans.findIndex(end => end >= s - .0001));
      const u = (s - spans[i - 1]) / (spans[i] - spans[i - 1]);
      const out = Math.max(0, Math.abs(d - center(s)) - 1.54) / 9.75;
      const arch = 4.53 + out * .43 + (.76 + .52 * out) * 4 * u * (1 - u);
      // Turn the longitudinal vault into a transverse crown at either
      // end. The glazing, column heads and soffit share this section.
      const fromEnd = Math.min(s - spans[0], spans.at(-1) - s) - cornerCut(out);
      return THREE.MathUtils.lerp(5.48 - .62 * out ** 2, arch, THREE.MathUtils.smoothstep(fromEnd, 0, 8));
    };
    const stationPlan = { ...ctx, spans, center, height };
    vaults(stationPlan);
    waitingRoom(stationPlan);
    platformFittings(stationPlan, ring);
  }
  group.add(shell.mesh(transitAluminium(), 'Silver canopy panels'));
  group.add(stone.mesh(castStone(), 'Transit platform precast bases'));
  return group;
}
