import { within } from '../plan.js';
import { wainwrightLoop } from '../BoushStreet.js';
import { STOPS } from '../tour.js';
import { nearSignal } from './Signals.js';

const pitch = 2.8;
// Includes the far corner of a stripe and the broadest tree crown.
const siteRadius = 615.5;

// Work in the frame of the aisle. Positive depth points to its right.
function frame(x, z, u, v) {
  const at = (t, d) => [x + u * t - v * d, z + v * t + u * d];
  return { x, z, u, v, at, yaw: Math.atan2(-v, u) };
}

function segment([x, z], [a, b], radius) {
  const length = Math.hypot(a - x, b - z) || 1e-6;
  return { x, z, length, u: (a - x) / length, v: (b - z) / length, radius };
}

const edges = ring => ring.map((p, i) => segment(p, ring[(i + 1) % ring.length], 0));

// Separating axes of the proposed bay and a buffered line segment.
// Testing just the corners would miss a path cutting across the middle.
function intersects({ x, z, u, v }, line, half, depth) {
  const dx = line.x - x, dz = line.z - z;
  const c = line.u * u + line.v * v, s = line.v * u - line.u * v;
  const l = line.length / 2, r = line.radius;
  return Math.abs(dx * u + dz * v + l * c) < half + r + l * Math.abs(c)
    && Math.abs(dz * u - dx * v + l * s) < depth + r + l * Math.abs(s)
    && Math.abs(dx * line.v - dz * line.u) < r + half * Math.abs(s) + depth * Math.abs(c);
}

function nearLot({ minX, minZ, maxX, maxZ }, { x, z, length, u, v, radius }) {
  const d = radius + 1;
  const a = x + length * u, b = z + length * v;
  return Math.max(x, a) > minX - d && Math.min(x, a) < maxX + d
    && Math.max(z, b) > minZ - d && Math.min(z, b) < maxZ + d;
}

function overlaps(a, b) {
  const dx = a.x - b.x, dz = a.z - b.z;
  if (dx * dx + dz * dz > 32) return false;
  const c = Math.abs(a.u * b.u + a.v * b.v), s = Math.abs(a.u * b.v - a.v * b.u);
  const apart = ({ u, v }) => Math.abs(dx * u + dz * v) > 1.39 * (1 + c) + 2.4 * s
    || Math.abs(dz * u - dx * v) > 2.4 * (1 + c) + 1.39 * s;
  return !apart(a) && !apart(b);
}

// Some curb returns, paths and planting beds were shaped by hand.
// Index their final ground triangles before adding the parking paint.
// A stall fits only if its rectangle misses every one of these faces.
function occupied(layers) {
  const grid = new Map();
  const cell = x => Math.floor(x / 8);
  for (const { at } of layers) {
    for (let i = 0; i < at.length; i += 9) {
      const x = at[i], z = at[i + 2], a = at[i + 3], b = at[i + 5], c = at[i + 6], d = at[i + 8];
      const tri = [x, z, a, b, c, d];
      for (let u = cell(Math.min(x, a, c)); u <= cell(Math.max(x, a, c)); u++) {
        for (let v = cell(Math.min(z, b, d)); v <= cell(Math.max(z, b, d)); v++) {
          const key = u * 1024 + v;
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key).push(tri);
        }
      }
    }
  }
  return ({ x, z, u, v }, w, d) => {
    const radius = Math.hypot(w, d);
    // Flat emits clockwise triangles. Reject faces on the far side
    // of a separating axis in either the stall or triangle frame.
    const outside = (a, b, c, e) => (e - b) * a - (c - a) * b >
      w * Math.abs(e - b) + d * Math.abs(c - a);
    const touches = ([a, b, c, e, f, g]) => {
      const ax = u * (a - x) + v * (b - z), az = u * (b - z) - v * (a - x);
      const bx = u * (c - x) + v * (e - z), bz = u * (e - z) - v * (c - x);
      const cx = u * (f - x) + v * (g - z), cz = u * (g - z) - v * (f - x);
      return Math.min(ax, bx, cx) < w && Math.max(ax, bx, cx) > -w
        && Math.min(az, bz, cz) < d && Math.max(az, bz, cz) > -d
        && !outside(ax, az, bx, bz) && !outside(bx, bz, cx, cz) && !outside(cx, cz, ax, az);
    };
    for (let i = cell(x - radius); i <= cell(x + radius); i++) {
      for (let j = cell(z - radius); j <= cell(z + radius); j++) {
        if (grid.get(i * 1024 + j)?.some(touches)) return true;
      }
    }
    return false;
  };
}

export function lotPlan(plan, avenues, surfaces) {
  const reserved = occupied([avenues.walks, avenues.grass, avenues.stalls, avenues.brick]);
  const paved = occupied(surfaces);
  const { roads, paths } = avenues.lotSegments;
  const barriers = roads.map(s => ({
    ...s, radius: s.road.width / 2 + (s.road.name === 'Saint Pauls Boulevard' ? 6 : 0),
  }));
  for (const s of paths) barriers.push({ ...s, radius: s.road.width / 2 + 0.45 });
  // Include the hand-aligned walks and ramps as well as the OSM paths.
  for (const run of [...avenues.downtown, ...avenues.landings, ...avenues.saintPauls.runs, ...avenues.brambleton.runs]) {
    barriers.push(segment(run.at(0, 0), run.at(run.length, 0), (run.half ?? run.width / 2) + 0.4));
  }
  const trees = [...plan.trees, ...avenues.trees];
  const rows = [], entrances = [], used = [];
  for (const { x, z, yaw } of avenues.bays) used.push(frame(x, z, Math.cos(yaw), -Math.sin(yaw)));

  for (const lot of plan.areas) {
    // The garage loop, angled Olney bays and narrow west court have
    // their own ranks. Never infer a second row beneath their paving.
    if (lot.kind !== 'parking' || lot.id === 400685149 || lot.id === 1195338296 || lot.id === 408624622) continue;
    const { box, ring, holes } = lot;
    const local = barriers.filter(line => nearLot(box, line));
    const drives = local.filter(s => s.road?.kind === 'service' && s.road.id !== wainwrightLoop);
    const walls = plan.buildings.filter(b => b.box.maxX >= box.minX && b.box.minX <= box.maxX
      && b.box.maxZ >= box.minZ && b.box.minZ <= box.maxZ);
    const outline = edges(ring);
    const limits = [...outline, ...holes.flatMap(edges), ...walls.flatMap(b => edges(b.ring))];
    const inside = p => Math.hypot(p.x, p.z) < siteRadius && within(ring, p.x, p.z, holes)
      && !walls.some(b => within(b.ring, p.x, p.z));
    const first = rows.length;

    function row(line, side, offset, inferred = false) {
      const { x, z, u, v, length } = line;
      const count = Math.floor((length - (inferred ? 6 : 1)) / pitch);
      const start = (length - (count - 1) * pitch) / 2;
      let group;
      for (let i = 0; i < count; i++) {
        const t = start + i * pitch;
        const px = x + u * t - v * offset, pz = z + v * t + u * offset;
        const bay = frame(px, pz, u, v);
        if (!inside(bay) || limits.some(l => intersects(bay, l, 1.46, 2.46))
          || local.some(l => intersects(bay, l, 1.4, 2.42))
          || trees.some(({ at }) => (at[0] - px) ** 2 + (at[1] - pz) ** 2 < 12)
          || nearSignal(px, pz) || STOPS.some(({ at }) => Math.hypot(px - at[0], pz - at[1]) < 5)
          || used.some(other => overlaps(bay, other))
          || reserved(bay, 1.46, 2.42) || paved(bay, 1.46, 2.42)) {
          group = null;
          continue;
        }
        if (inferred) {
          // Leave a full manoeuvring lane in front of a boundary row.
          const lane = frame(...bay.at(0, -side * 5.25), u, v);
          if (!inside(lane) || limits.some(l => intersects(lane, l, 1.4, 2.8))) {
            group = null;
            continue;
          }
        }
        if (!group) {
          group = [];
          rows.push(group);
        }
        const hash = Math.imul(Math.round(px * 89 + pz * 317), 2654435761);
        const seed = Math.imul(hash ^ (hash >>> 16), 2246822519) >>> 0;
        group.push({ ...bay, seed, side, lot: lot.id });
        used.push(bay);
      }
    }

    // Long aisles first, so short cross aisles cannot borrow a stall
    // from a continuous row. Both ranks stop at the next driveway.
    drives.sort((a, b) => b.length - a.length);
    for (const line of drives) {
      // Several lots on Virginia Beach Boulevard use unclassified
      // service links for their internal aisles.
      if (line.road.service && line.road.service !== 'parking_aisle') continue;
      if (line.length < 9 || (!line.road.service && !within(ring, ...line.at(line.length / 2, 0), holes))) continue;
      for (const side of [-1, 1]) row(line, side, side * (line.radius + 2.55));
    }
    if (rows.length === first) {
      // Some courts have only a driveway or just an outline. Fit one
      // bank against the longest usable wall, leaving the rest open.
      for (const edge of outline.sort((a, b) => b.length - a.length)) {
        if (edge.length < 12) break;
        row(edge, -1, 2.82, true);
        if (rows.length > first) break;
      }
    }

    // A service way that crosses the lot boundary is an entrance.
    // Keep the markings inside the gate, clear of the public sidewalk.
    for (const line of drives) {
      const { x, z, u, v, length } = line;
      if (length < 6 || line.radius < 1.85) continue;
      const start = within(ring, x, z, holes), end = within(ring, x + length * u, z + length * v, holes);
      if (start === end) continue;
      const sign = start ? -1 : 1;
      for (let t = 2; t < length - 1; t += 0.5) {
        const entry = frame(...line.at(start ? length - t : t, 0), sign * u, sign * v);
        if (!inside(entry) || Math.hypot(entry.x, entry.z) + Math.hypot(1.92, line.radius) >= 620
          || limits.some(l => intersects(entry, l, 1.92, line.radius - 0.3))
          || local.some(l => l.road !== line.road && intersects(entry, l, 1.92, line.radius - 0.3))
          || entrances.some(e => Math.hypot(e.x - entry.x, e.z - entry.z) < 10)) continue;
        if (reserved(entry, 1.9, line.radius - 0.32)) continue;
        // Taper the stone into the lot on the clear sides only.
        // Keep the full mapped drive open, including its turning fan.
        const cheeks = [];
        for (const side of [-1, 1]) {
          const lip = frame(...entry.at(0, side * (line.radius + 0.32)), entry.u, entry.v);
          if (!inside(lip) || local.some(l => intersects(lip, l, 1.91, 0.29))
            || limits.some(l => intersects(lip, l, 1.91, 0.29))
            || paved(lip, 1.91, 0.29) || reserved(lip, 1.91, 0.29)
            || trees.some(t => Math.hypot(lip.x - t.at[0], lip.z - t.at[1]) < 2.5)) continue;
          cheeks.push(lip);
        }
        entrances.push({ ...entry, lot: lot.id, half: line.radius, cheeks });
        break;
      }
    }
  }
  // A later aisle may have claimed the same strip at a shared gate.
  for (const gate of entrances) {
    gate.cheeks = gate.cheeks.filter(({ at }) => {
      const edge = segment(at(-1.87, 0), at(1.87, 0), 0.18);
      return !used.some(bay => intersects(bay, edge, 1.46, 2.42));
    });
  }
  return { rows, entrances };
}
