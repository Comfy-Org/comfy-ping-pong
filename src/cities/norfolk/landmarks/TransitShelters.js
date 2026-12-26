import * as THREE from 'three';
import { FRONTAGE as t, transitAluminium } from '../materials.js';
import { strips } from '../plan.js';
import { around, face } from './StreetFront.js';
import { STREET } from './Podium.js';
import { Parts } from './parts.js';
import { platformFittings } from './TransitPlatform.js';

export const isTransitCenter = id => id === 624555760 || id === 624555761;

// The architect's public project views show the silver panel grid wrapping
// over each lip and continuing across the underside. Keep the material in
// metres on the returns and the panel count integral on the curved faces.
// https://www.tmarchitects.com/projects/hrt-downtown-transit-station/
function skin(shell, bays, rows, warp, steel = false) {
  const g = new THREE.BoxGeometry(1, 1, 1, steel ? 1 : bays * 2, 1, steel ? 1 : rows * 2);
  const { position, normal, uv } = g.attributes;
  const colours = [];
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) + .5, v = position.getZ(i) + .5, h = position.getY(i) + .5;
    position.setXYZ(i, ...warp(u, v, h));
    const vertical = Math.abs(normal.getY(i)) < .5;
    uv.setXY(i, Math.abs(normal.getX(i)) > .5 ? v * rows : u * bays, vertical ? h : v * rows);
    const light = vertical ? 1.04 : normal.getY(i) < 0 ? 1.26 : .94;
    if (steel) colours.push(.085, .103, .13);
    else colours.push(light, light, light);
  }
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  shell.add(g);
}

// One open pavilion at the street. The offset legs spring from a low
// stone plinth. Transverse ribs follow the two slopes of the folded roof.
function streetShelter({ axis, mass, shell, block, shadow }) {
  const { point, length, rect, band } = axis;
  const mid = length / 2, center = -1.7;
  const roof = (s, v) => 3.86 + .055 * Math.abs(s - mid) + .123 * Math.abs(v);
  skin(shell, 12, 8, (u, v, h) => {
    const d = 6.5 - v * 13;
    const end = 1.8 * Math.pow(Math.abs(d) / 6.5, 3);
    const s = -1 + end + (length + 2 - 2 * end) * u;
    const [x, z] = point(s, center + d);
    return [x, roof(s, d) + .23 * h, z];
  });
  const foot = rect(mid - 4.4, mid + 4.4, center + .81, center - .81);
  block(foot, .56, t.cornice);
  band(mid - 4.48, mid + 4.48, .56, .64, center + .87, t.lintel, center - .87);
  shadow(mid, center, 9, 1.68);
  for (const side of [-1, 1]) {
    const leg = mid + side * 3.8;
    const joint = (s, r) => rect(s - r, s + r, center + .22, center - .22);
    mass.loft(joint(leg, .33), joint(leg - side * 1.23, .22), .62, 3.88, t.slate);
    // Taper the spine over the inclined legs.
    skin(shell, 1, 1, (u, v, h) => {
      const s = mid + (side === 1 ? u : u - 1) * (mid + .87);
      const [x, z] = point(s, center + .22 - .44 * v);
      return [x, roof(s, 0) + .04 - (1 - h) * (.51 - .026 * Math.abs(s - mid)), z];
    }, true);
  }
  for (let j = 0; j <= 8; j++) {
    const s = .94 + (length - 1.88) * j / 8;
    for (const side of [-1, 1]) {
      skin(shell, 1, 1, (u, v, h) => {
        const d = (side === 1 ? 1 - v : -v) * 6.32;
        const along = s + .18 * (u - .5);
        const [x, z] = point(along, center + d);
        return [x, roof(along, d) + .025 - (1 - h) * (.33 - .024 * Math.abs(d)), z];
      }, true);
    }
  }
}

function vaults({ axis, mass, glass, shell, spans, center, height }) {
  const { point, band } = axis;
  for (let i = 1; i < spans.length; i++) {
    const a = spans[i - 1], b = spans[i];
    for (const side of [-1, 1]) {
      skin(shell, Math.round((b - a) / 1.6), 7, (u, v, h) => {
        const r = side > 0 ? 1 - v : v;
        // Curl the two terminal corners back towards the island. The
        // opposite eaves are staggered in plan with the actual bus bays.
        const cut = 4.45 * r ** 3;
        const left = a + (i === 1 ? cut : .012);
        const right = b - (i === spans.length - 1 ? cut : .012);
        const s = left + (right - left) * u;
        const d = center(s) + side * (1.54 + 9.75 * r) + (.82 - 1.64 * u) * r;
        const [x, z] = point(s, d);
        return [x, height(s, d) + .43 * h, z];
      });
    }
    // The roof monitor gives the waiting hall a band of high glass.
    // Beyond the hall the same slot opens to the sky between the wings.
    if (i <= 3) {
      skin(shell, 11, 2, (u, v, h) => {
        const s = a + u * (b - a), d = center(s) + 1.54 - v * 3.08;
        const [x, z] = point(s, d);
        return [x, height(s, d) + .35 * h, z];
      });
      skin(shell, 11, 2, (u, v, h) => {
        const s = a + u * (b - a), d = center(s) + 1.64 - v * 3.28;
        const [x, z] = point(s, d);
        return [x, height(s, d) + .98 + .15 * h, z];
      });
      if (i === 1 || i === 3) {
        const s = i === 1 ? a : b;
        const c = center(s), y = height(s, c);
        const ends = [point(s, c + 1.54), point(s, c - 1.54)];
        const cap = face(mass, ...(i === 1 ? ends.reverse() : ends));
        cap.band(0, cap.length, y + .34, y + 1.01, .03, t.silver, -.06);
        for (let j = 0; j < 3; j++) {
          glass.panel(cap.point(j + .07), cap.point(j + 1), y + .42, y + .94, t.lancet, .06, t.sky);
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
          f.band(x, next, y + .19, y + 1.04, .03, t.silver, -.08);
          glass.panel(f.point(x + .055), f.point(next - .055), y + .4, y + .95, t.lancet, .052, t.sky);
        }
      }
    }
    if (i < spans.length - 1) {
      const c = center(b);
      band(b - .13, b + .13, 4.31, 4.64, c + 1.6, t.slate, c - 1.6);
      for (const side of [-1, 1]) {
        skin(shell, 1, 1, (u, v, h) => {
          const d = c + side * (1.54 + 8.98 * (side > 0 ? 1 - v : v));
          const [x, z] = point(b + (u - .5) * .28, d);
          return [x, height(b, d) + .1 - (1 - h) * .37, z];
        }, true);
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
  const shell = new Parts(), group = new THREE.Group();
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
  const ctx = { axis, mass, shell, glass, block, shadow, shadows, group, colliders };
  if (kiosk) streetShelter(ctx);
  else {
    const spans = [-1.9, ...[[3, 29], [5, 27], [7, 25], [10, 23], [12, 21], [14, 19]]
      .map(([i, j]) => (station(ring[i]) + station(ring[j])) / 2), axis.length + 1.9];
    const center = s => -1.93 + .021 * s;
    const height = (s, d) => {
      const i = Math.max(1, spans.findIndex(end => end >= s - .0001));
      const u = (s - spans[i - 1]) / (spans[i] - spans[i - 1]);
      const out = Math.max(0, Math.abs(d - center(s)) - 1.54) / 9.75;
      return 4.53 + out * .43 + (.76 + .52 * out) * 4 * u * (1 - u);
    };
    const stationPlan = { ...ctx, spans, center, height };
    vaults(stationPlan);
    waitingRoom(stationPlan);
    platformFittings(stationPlan, ring);
  }
  group.add(shell.mesh(transitAluminium(), 'Silver canopy panels'));
  return group;
}
