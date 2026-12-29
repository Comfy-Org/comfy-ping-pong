import * as THREE from 'three';
import { within, strips } from '../plan.js';
import { Flat } from '../geometry.js';
import { concrete, castStone, coping, granite, ribbed, bronze, landingBrick, landingStone, stairStone, planterFinish, PAVER } from '../materials.js';
import { cheekStones, parapet } from './PlazaStone.js';
import { westGarden, stairFront, grandStair, entranceStep, footCourse, stairSlab, entranceRails, charlotteWall } from './PlazaSteps.js';
import { cornerStair, garageStair, exhibition, exhibitionSupports, exhibitionWall, stairGarden } from './ExhibitionCanopy.js';
import { garageDrop, garagePortal, garageReturn, garageWall } from './ScopeGarage.js';
import { northStair, northWall } from './NorthPlaza.js';
import { Parts } from './parts.js';

// The fixed cameras, arena and start are relative to the plaza (y = 0).
// Street level is below it. Use the same risers for the mesh and the feet.
const RISERS = 11, RISE = 0.15;
export const STREET = -RISERS * RISE;

/** Each mapped flight runs from the sidewalk to a vertex of the plaza.
 * The broad Monticello approach has two landings between its three runs. */
function flight(bottom, top, width, { clearance = 0.9, charlotte = false, grand = false, corner = false, garage = false, north = false } = {}) {
  const dx = bottom[0] - top[0], dz = bottom[1] - top[1];
  const length = Math.hypot(dx, dz);
  const u = dx / length, v = dz / length;
  const at = (along, across = 0) => [top[0] + along * u + across * v, top[1] + along * v - across * u];
  const end = length - clearance;
  const breaks = end > 14 ? [4, 7] : (garage || end > 6) ? [6] : [];
  // Spread the three shallow runs down Monticello, keeping the full
  // through walk beyond the last riser and the same eleven rises.
  const tread = grand ? 0.62 : (charlotte || garage) ? 0.34 : breaks.length === 2 ? 0.46 : 0.38;
  const run = Math.min(tread, end / RISERS);
  const spare = end - RISERS * run;
  // Divide the extra depth between the head and the intermediate terraces.
  // Each terrace ends with one full stone tread before the next drop.
  // At Bute the lower court opens toward the street. Keep all the
  // nosings at one pitch, with progressively deeper flats between runs.
  const head = breaks.length ? spare * 0.24 : spare;
  const flats = grand ? { 0: spare * 0.26, 3: spare * 0.33, 7: spare * 0.41 } : { 0: head };
  if (!grand) for (const i of breaks) flats[i] = (spare - head) / breaks.length;
  const steps = [], profile = [[0, 0]];
  let t = 0;
  for (let i = 0; i < RISERS; i++) {
    const y = -i * RISE, start = t;
    const extra = flats[i] ?? 0;
    t = i === RISERS - 1 ? end : t + extra + run;
    if (i === 0) profile.push([t, y]);
    else if (extra) profile.push([start + run, y], [t, y]);
    steps.push({ start, end: t, y, landing: extra > 0 });
  }
  profile.push([end, steps.at(-1).y]);
  return { top, u, v, at, steps, width, grand, charlotte, corner, garage, north, end, run, profile, turn: Math.atan2(u, v) };
}

// Fold one sheet over each tread. World-space depth and the height returned
// to the walker come from the same two edges, even at the long landings.
function stairs(f, parts, shadows, onTerrace) {
  const upperLanding = f.corner ? -cornerStair.landing : onTerrace ? -exhibition.landing
    : f.north ? -northStair.landing : f.charlotte ? -1.45 : -0.25;
  const { width, run, turn } = f;
  const [bx, bz] = f.at(f.end);
  shadows.pad(bx, STREET, bz, width, 0.08, turn, 0.9, 0.48);
  for (const { start, end, y, landing } of f.steps) {
    const [x, z] = f.at(start);
    if (start) shadows.pad(x, y, z, width, 0.04, turn, 0.24, 0.36);
    // Square the threshold across the slightly oblique edge of the plaza.
    const back = start ? start - 0.024 : upperLanding;
    const level = start ? y : 0.006;
    const front = landing ? end - run : back;
    if (f.grand || f.charlotte || f.corner || f.north || onTerrace) {
      entranceStep(f, parts, back, front, end, level, y, RISE, onTerrace);
      continue;
    }
    if (landing) {
      const depth = front - back;
      const border = PAVER;
      const half = width / 2 - border;
      // Use plaza coordinates so the paver pattern continues over the lip.
      const bed = new Flat().shape([f.at(back, -half), f.at(back, half), f.at(front, half), f.at(front, -half)]);
      parts.brick.add(bed.geometry(16 * PAVER), 0, level, 0);
      const mid = (back + front) / 2;
      for (const side of [-1, 1]) {
        const [sx, sz] = f.at(mid, side * (width - border) / 2);
        parts.cap.box(border, 0.08, depth, sx, level - 0.08, sz, turn);
      }
    }
    const slab = stairSlab(front, end, level, y, RISE, width);
    parts.stair.add(slab, f.top[0], 0, f.top[1], turn);
  }
}

// The two cheeks occupy the existing 44 cm retaining strips. Their sloping
// caps meet the flat parapet at the head and level out on each landing.
function cheek(f, offset, parts, shadows) {
  const { walls, trim, rails } = parts;
  const { profile, turn } = f;
  const [mx, mz] = f.at(f.end / 2, offset);
  shadows.pad(mx, STREET, mz, 0.4, f.end, turn, 0.84, 0.5);
  trim.box(0.44, 0.16, f.end, mx, STREET, mz, turn);

  for (let j = 1; j < profile.length; j++) {
    const [a, y0] = profile[j - 1], [b, y1] = profile[j];
    const length = b - a, mid = (a + b) / 2;
    const [x, z] = f.at(mid, offset);
    // Vertical end cuts let consecutive courses meet without overlapping.
    const course = (batch, width, bottom, top) => {
      const g = new THREE.BoxGeometry(width, 1, length);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getZ(i) < 0 ? y0 : y1;
        p.setY(i, p.getY(i) > 0 ? y + top : bottom === null ? STREET + 0.16 : y + bottom);
      }
      g.computeVertexNormals();
      batch.add(g, x, 0, z, turn);
    };
    course(walls, 0.376, null, 0.332);
    course(parts.stone, 0.434, 0.317, 0.39);
    course(trim, 0.35, 0.39, 0.45);

    // Two bronze tubes follow the break in pitch, with sockets set into
    // the coping. Space the uprights by distance, including on the flats.
    const first = j === 1, last = j === profile.length - 1;
    const slope = (y1 - y0) / length;
    const n = Math.ceil(length / 1.55);
    cheekStones(parts, f, offset, a, b, y0, slope, STREET + 0.16, n);
    for (let i = 0; i <= n; i++) {
      if (i === 0 && !first) continue;
      const t = Math.max(0.12, Math.min(f.end - 0.12, a + i * length / n));
      const [px, pz] = f.at(t, offset);
      const y = y0 + slope * (t - a);
      const socket = new THREE.BoxGeometry(0.16, 0.045, 0.16).rotateX(-Math.atan(slope));
      trim.add(socket, px, y + 0.586, pz, turn);
      const dir = first && i === 0 ? 1 : last && i === n ? -1 : 0;
      if (dir) {
        // Bend the top rail down into the first and last sockets.
        const bend = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -0.14, 0),
          new THREE.Vector3(), new THREE.Vector3(0, slope * dir * 0.14, dir * 0.14));
        rails.add(new THREE.TubeGeometry(bend, 6, 0.041, 10), px, y + 1.06, pz, turn);
        rails.add(new THREE.CylinderGeometry(0.041, 0.041, 0.34, 10), px, y + 0.75, pz, turn);
      } else {
        rails.box(0.066, 0.48, 0.066, px, y + 0.58, pz, turn);
      }
    }
    for (const [height, r] of [[0.805, 0.022], [1.06, 0.041]]) {
      const inset = height > 1 ? 0.26 : 0.12;
      const from = first ? a + inset : a, to = last ? b - inset : b;
      const t = (from + to) / 2, [cx, cz] = f.at(t, offset);
      const tube = new THREE.CylinderGeometry(r, r, (to - from) * Math.hypot(1, slope), 10);
      tube.rotateX(Math.PI / 2 - Math.atan(slope));
      rails.add(tube, cx, y0 + slope * (t - a) + height, cz, turn);
    }
  }
}

export function buildPodium(plaza, paths, hall, shadows) {
  const group = new THREE.Group();
  group.name = 'Scope podium';
  const flights = [], colliders = [];
  const rails = new Parts(), walls = new Parts(), cap = new Parts(), stair = new Parts();
  const brick = new Parts(), trim = new Parts(), stone = new Parts();
  const parts = { rails, walls, cap, stair, brick, trim, stone, flags: new Parts(), border: new Parts() };
  const shells = new Parts();
  exhibitionSupports(parts, shells, STREET);
  group.add(shells.mesh(castStone(), 'Exhibition concrete shells'));
  const terraceWalk = paths.find(p => p.id === 400696218);
  const charlotteWidths = new Map([[400696221, 20], [400696222, 15], [400696223, 15]]);
  const onRim = (p) => plaza.ring.some(([x, z]) => Math.hypot(x - p[0], z - p[1]) < 0.2);
  for (const path of paths) {
    if (path.kind !== 'steps') continue;
    let [bottom, top] = [path.pts[0], path.pts.at(-1)];
    if (onRim(bottom)) [bottom, top] = [top, bottom];
    if (!onRim(top)) continue;
    if (charlotteWidths.has(path.id)) {
      // Square the three flights to the long south rim. The survey
      // lines run to the centre of the walk, beyond the last nosing.
      const dz = 99.72 - top[1];
      const toe = [top[0] + dz * 0.006, top[1] + dz];
      flights.push(flight(toe, top, charlotteWidths.get(path.id), { clearance: 0, charlotte: true }));
    } else if (path.id === 400696224) {
      flights.push(flight(bottom, top, 20, { clearance: 1.75, grand: true }));
    } else if (path.id === 400696227) {
      const { bottom, top, width } = cornerStair;
      flights.push(flight(bottom, top, width, { clearance: 0, corner: true }));
    } else if (path.id === 400696228) {
      const { bottom, top, width } = garageStair;
      flights.push(flight(bottom, top, width, { clearance: 0, garage: true }));
    } else if (path.id === northStair.id) {
      // Stop the last riser on the plaza side of each through walk.
      flights.push(flight(bottom, top, northStair.width, { clearance: northStair.clearance, north: true }));
    } else flights.push(flight(bottom, top, 4));
  }
  // Insert the new landing centres in a local copy only. The same rim
  // openings drive the parapet, collision strips and stepped surface.
  const rim = plaza.ring.slice();
  const [north, south] = exhibition.stairs;
  rim.splice(exhibition.rim + 1, 1, cornerStair.top, north.top, south.top, garageStair.top);
  for (const { bottom, top, width } of exhibition.stairs) flights.push(flight(bottom, top, width, { clearance: 0 }));
  for (const f of flights) {
    const { width } = f;
    const onTerrace = f.garage || f.top === north.top || f.top === south.top;
    stairs(f, parts, shadows, onTerrace);
    if (f.grand || f.charlotte) footCourse(f, terraceWalk, parts.flags, STREET);
    if (f.charlotte || f.corner) entranceRails(f, parts, shadows, colliders);
    if (f.grand) grandStair(f, parts, group, shadows, colliders, STREET);
    for (const side of [-1, 1]) {
      const offset = side * (width / 2 + 0.22);
      cheek(f, offset, parts, shadows);
      const sideWall = [f.at(0, offset - 0.22), f.at(f.end, offset - 0.22), f.at(f.end, offset + 0.22), f.at(0, offset + 0.22)];
      // Keep the angled cheek boxes close to the stone where the
      // through walk passes directly across the bottom of the stair.
      colliders.push(...strips(sideWall, { step: f.charlotte || f.garage ? 0.1 : 0.55 }));
    }
  }

  // Leave an opening at the head of each flight. The slab itself runs
  // uninterrupted behind the openings to meet the uppermost tread.
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    // The hall foundation closes the recessed sides of the plaza.
    if (hall && [a, b].every(([x, z]) => x >= hall.minX - 0.1 && x <= hall.maxX + 0.1 &&
      z >= hall.minZ - 0.1 && z <= hall.maxZ + 0.1)) continue;
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    const turn = Math.atan2(-dz, dx);
    const point = (s, out = 0) => [a[0] + (dx * s + dz * out) / len, a[1] + (dz * s - dx * out) / len];
    // A wide landing can extend past the next vertex along the rim.
    const opening = (p) => {
      let gap = 0;
      for (const f of flights) {
        const distance = Math.hypot(f.top[0] - p[0], f.top[1] - p[1]);
        gap = Math.max(gap, f.width / 2 - distance);
      }
      return gap;
    };
    const [x, z] = point(len / 2, -0.1);
    const garage = a === plaza.ring[17];
    const northFace = a === plaza.ring[10];
    if (!garage) {
      shadows.pad(x, STREET, z, len, 0.23, turn, 2.4, 0.57);
      if (!northFace) walls.box(len + 0.06, -STREET - 0.01, 0.23, x, STREET, z, turn);
    }
    const left = opening(a), right = len - opening(b);
    if (right <= left) continue;
    // Narrow the collision strips at the two jambs only. Rounding
    // the diagonal wall to whole bays pinches the upper landing.
    const wallStrip = (l, r, step) => {
      const edge = [point(l, -0.24), point(r, -0.24), point(r, 0.24), point(l, 0.24)];
      colliders.push(...strips(edge, { step }));
    };
    if (b === garageStair.top) {
      wallStrip(left, right - 1.6, 0.8);
      wallStrip(right - 1.6, right, 0.1);
    } else wallStrip(left, right, a === garageStair.top ? 0.1 : 0.8);
    if (northFace) {
      northWall(parts, point, len, turn, STREET, shadows, colliders, plaza);
      continue;
    }
    if (a === garageStair.top) {
      garageReturn(parts, point, left + 0.44, len, turn, STREET);
      continue;
    }
    if (a === plaza.ring[16]) {
      garageWall(parts, turn, STREET);
      continue;
    }
    if (garage) {
      garagePortal(parts, turn, STREET);
      continue;
    }
    // The glazed hall entrance replaces this stretch of railing.
    if (a === north.top && b === south.top) continue;
    // The flights meet the rim obliquely. End each course inside the
    // stair cheek so even the widest cap corners clear the top tread.
    const first = left > 0 ? left + 0.04 : left;
    const last = right < len ? right - 0.04 : right;
    if (last <= first) continue;
    if (a === cornerStair.top) {
      stairGarden(parts, cornerStair.t + first + 0.42, north.t - north.width / 2 - 0.46, turn, STREET, shadows, colliders);
    }
    if (a === south.top) {
      stairGarden(parts, south.t + south.width / 2 + 0.46, garageStair.t - garageStair.width / 2 - 0.46,
        turn, STREET, shadows, colliders);
    }
    if (b === north.top || a === south.top) {
      exhibitionWall(parts, point, first, last - first, turn, STREET, shadows);
      continue;
    }
    // Fit the exposed garden fronts to the Monticello lawn breaks.
    // Keep the low rail at every paved connection and stair shoulder.
    const west = plaza.ring.indexOf(a);
    const along = z => (z - a[1]) * len / dz;
    if (west === 8 || west === 9) {
      parapet(parts, point, first, last - first, turn, STREET, true);
      continue;
    }
    if (west === 1 || west === 26) {
      // Both wings terminate at the grand stair garden wall. Keep
      // the rail over the two paved returns, including the corner.
      const southLawn = west === 26;
      const l = along(southLawn ? 94.6 : 43.6), r = along(southLawn ? 75.1 : 16.96);
      parapet(parts, point, first, l - first, turn, STREET, true);
      stairFront(parts, point, l, r, turn, STREET, shadows, southLawn);
      parapet(parts, point, r, last - r, turn, STREET, true);
      continue;
    }
    if (west >= 2 && west <= 6) {
      let start = first;
      for (const [hi, lo] of [[3.8, -18.3],
        [-21.7, -37.7], [-41.1, -64.3], [-67.7, -78]]) {
        const l = Math.max(start, along(hi)), r = Math.min(last, along(lo));
        if (r - l < 3) continue;
        if (l > start) parapet(parts, point, start, l - start, turn, STREET);
        westGarden(parts, point, l, r, turn, STREET, shadows);
        start = r;
      }
      if (last > start) parapet(parts, point, start, last - start, turn, STREET);
      continue;
    }
    // The south retaining wall incorporates its own parapet and rails.
    if (a === plaza.ring[22] || a === plaza.ring[23] || a === plaza.ring[24]) {
      charlotteWall(parts, point, first, last - first, turn, STREET, shadows);
    } else parapet(parts, point, first, last - first, turn, STREET);
  }
  group.add(parts.border.mesh(planterFinish(), 'Charlotte planting borders'),
    parts.flags.mesh(landingStone(), 'Plaza stair terraces'),
    stone.mesh(concrete(), 'Plaza cast piers and fascia'),
    rails.mesh(bronze(), 'Podium handrails'), walls.mesh(ribbed(), 'Plaza retaining walls'),
    cap.mesh(coping(), 'Podium coping'), trim.mesh(granite(), 'Podium plinth and reveals'),
    stair.mesh(stairStone(), 'Plaza stairs'), brick.mesh(landingBrick(), 'Plaza landings'));

  const { minX, maxX, minZ, maxZ } = plaza.box;
  function groundAt(x, z) {
    if (x < minX - 21 || x > maxX + 21 || z < minZ - 21 || z > maxZ + 21) return STREET;
    if (within(plaza.ring, x, z)) return 0;
    for (const f of flights) {
      const dx = x - f.top[0], dz = z - f.top[1];
      const t = dx * f.u + dz * f.v;
      if (t < -0.25 || t > f.end || Math.abs(dx * f.v - dz * f.u) > f.width / 2) continue;
      return f.steps.find((s) => t <= s.end).y;
    }
    return STREET - garageDrop(x, z);
  }
  return { group, colliders, groundAt, flights };
}
