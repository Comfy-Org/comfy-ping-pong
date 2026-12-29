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

function vaults({ axis, shell, spans, center, height }) {
  const { point, band } = axis;
  const ties = [];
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
    if (i > 3 && !last) {
      const s = (start + b) / 2, d = center(s), y = height(s, d);
      ties.push({ s, d, base: y + .22 });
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
  return ties;
}

// The clerestory follows the waiting hall around the bow. Its level
// cap sits above the vaults, which mask the lower edge of each pane.
// Keep the framing behind the silver spandrels below the canopy.
function clerestory(mass, glass, shell, ring) {
  const base = 5.03, head = 7.08;
  mass.block(ring, { base, top: head - .072, tone: t.recess, edges: false });
  // Span corresponding corners of the two flanks, from the rounded
  // nose to the clipped ends. Fold a low crown into the silver cover.
  const half = (ring.length - 1) / 2;
  for (let i = 0; i < half; i++) {
    const a = ring[i], b = ring[i + 1], c = ring.at(-i - 1), d = ring.at(-i);
    const bays = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.56));
    skin(shell, bays, 6, (u, v, h) => {
      const along = k => (a[k] + u * (b[k] - a[k])) * (1 - v) + (d[k] + u * (c[k] - d[k])) * v;
      const crown = Math.min(1, (i + u) / 3) * (1 - Math.abs(2 * v - 1));
      return [along(0), head - .086 + h * (.104 + .147 * crown), along(1)];
    });
  }
  around(mass, ring, (f, i) => {
    const { band, length, point } = f;
    const n = Math.max(1, Math.round(length / 1.56));
    for (let j = 0; j < n; j++) {
      const l = j * length / n, r = (j + 1) * length / n;
      glass.panel(point(l + .029), point(r - .029), base, head - .14,
        (i + j) % 3 ? t.lancet : t.windows[2], .034, t.windows[0]);
      band(l - .027, l + .027, base, head - .11, .065, t.silver);
    }
    band(-.036, length + .036, head - .168, head - .105, .081, t.slate);
    band(-.068, length + .068, head - .115, head + .042, .139, t.silver, -.12);
  });
}

// Paired leaves set back between the silver jambs. The threshold and
// sliding track stop at the returns, clear of the platform seating.
function hallEntry(glass, { band, point }, left, pitch) {
  const mid = left + pitch, right = mid + pitch;
  band(left, right, .005, .029, .39, t.silver);
  for (const d of [.163, .249, .335]) band(left, right, .029, .033, d, t.slate, d - .018);
  band(left, right, 2.52, 2.79, .278, t.slate);
  band(left, right, 2.62, 2.78, .29, t.silver, .26);
  band(mid - .137, mid + .137, 2.55, 2.615, .316, t.tires, .26);
  for (const side of [-1, 1]) {
    const x = mid + side * pitch / 2;
    const l = x - pitch / 2 + .014, r = x + pitch / 2 - .014;
    const jamb = mid + side * (pitch - .069);
    band(jamb - .054, jamb + .054, .03, 2.56, .197, t.silver);
    band(l, r, .03, 2.53, .072, t.slate);
    glass.panel(point(l + .078), point(r - .078), .178, 2.455, t.lancet, .089, t.sky);
    for (const u of [l + .04, r - .04]) band(u - .027, u + .027, .147, 2.52, .109, t.silver, .06);
    band(l, r, .042, .178, .12, t.silver);
    band(l, r, 1.115, 1.19, .128, t.silver, .06);
    band(l, r, 2.451, 2.516, .118, t.silver);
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
  clerestory(mass, glass, shell, ring);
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
    // Keep a full panel between each opening and the neighbouring
    // column line. The pairs on opposite platforms share an axis.
    const doors = n > 8 ? [3, n - 5] : i === 5 ? [1] : [];
    for (const start of doors) hallEntry(glass, f, start * pitch, pitch);
    for (let j = 0; j < n; j++) {
      const left = j * pitch, right = left + pitch;
      const entry = doors.includes(j) || doors.includes(j - 1);
      const post = j % 4 === 0 && !doors.includes(j - 1);
      const tint = t.officeGlass[(j + i) % 4];
      const pane = (lo, hi, base, top) => glass.panel(point(left + .04), point(right - .04), lo, hi, base, .12, top);
      // Reflected bands of sky and paving turn the corner with the
      // curtain wall. Carry the transom across both leaves of a pair.
      pane(entry ? 2.79 : 2.65, head - .03, t.lancet, t.sky);
      if (!entry) {
        pane(.14, 1.12, t.windows[2], tint);
        pane(1.19, 2.56, t.patina, t.sky);
        band(left, right, 0, .14, .16, t.slate);
        band(left, right, .132, .161, .181, t.silver);
        band(left, right, 1.12, 1.19, .183, t.silver);
        band(left, right, 2.56, 2.65, .174, t.silver);
      }
      const sill = doors.includes(j - 1) ? 2.79 : 0;
      band(left - .05, left + .05, sill, post ? ceiling(j / n) + .03 : head, .165, post ? t.lancet : t.slate);
      if (post) {
        const top = ceiling(j / n);
        band(left - .091, left + .091, top - .095, top + .05, .238, t.windows[2], -.04);
        band(left - .098, left + .098, top - .12, top - .095, .245, t.silver, -.04);
        band(left - .025, left + .025, .16, head, .18, t.silver);
        band(left + .05, left + .115, .16, head, .145, t.studioPaint[0]);
      }
    }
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
    const ties = vaults(stationPlan);
    waitingRoom(stationPlan);
    platformFittings(stationPlan, ring, ties);
  }
  group.add(shell.mesh(transitAluminium(), 'Silver canopy panels'));
  group.add(stone.mesh(castStone(), 'Transit platform precast bases'));
  return group;
}
