import { within } from './Polygon.js';

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * The ground inside the walk's square, sorted out once:
 *
 *   road(x, z)   is this roadway? (by the metre: the lines down the middle of each street, as wide as the street)
 *   zone(x, z)   the street or square a place is on, { id, name }: the plaza, a park with a name,
 *                the nearest street that has one, or simply downtown (by two metres)
 */
export function streetGrid(plan, WALK, DOWNTOWN, { drives = [], plaza } = {}) {
  const W = WALK.maxX - WALK.minX;
  const D = WALK.maxZ - WALK.minZ;
  const road = new Uint8Array(W * D);
  const ZC = 2;
  const zw = Math.ceil(W / ZC);
  const zd = Math.ceil(D / ZC);
  const zoned = new Uint8Array(zw * zd);
  const zones = [DOWNTOWN];
  const idOf = new Map();
  const zoneOf = (id, name) => {
    if (!idOf.has(id) && zones.length < 255) {
      idOf.set(id, zones.length);
      zones.push({ id, name });
    }
    return idOf.get(id) ?? 0;
  };
  const stamp = gridStamp(WALK);
  // (The lesser streets first: where two cross, the place is on the greater.)
  for (const r of [...drives, ...plan.roads]) {
    const zone = r.name && r.kind !== 'service' ? zoneOf(slug(r.name), r.name) : 0;
    for (let i = 1; i < r.pts.length; i++) {
      stamp(road, 1, W, D, r.pts[i - 1], r.pts[i], r.width / 2, 1);
      if (zone) stamp(zoned, ZC, zw, zd, r.pts[i - 1], r.pts[i], r.width / 2 + 6, zone);
    }
  }
  // A square or a park with a name is that, whatever street runs by it.
  const named = plan.areas.filter((a) => (plaza && a.kind === 'plaza') || (a.kind === 'park' && a.name));
  for (const a of named) {
    const zone = a.kind === 'plaza' ? zoneOf(plaza.id, plaza.name) : zoneOf(slug(a.name), a.name);
    const i0 = Math.max(0, Math.floor((a.box.minX - WALK.minX) / ZC));
    const i1 = Math.min(zw - 1, Math.floor((a.box.maxX - WALK.minX) / ZC));
    const j0 = Math.max(0, Math.floor((a.box.minZ - WALK.minZ) / ZC));
    const j1 = Math.min(zd - 1, Math.floor((a.box.maxZ - WALK.minZ) / ZC));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) if (within(a.ring, WALK.minX + (i + 0.5) * ZC, WALK.minZ + (j + 0.5) * ZC)) zoned[j * zw + i] = zone;
  }
  const inSquare = (x, z) => x >= WALK.minX && x < WALK.maxX && z >= WALK.minZ && z < WALK.maxZ;
  return {
    zones,
    road: (x, z) => inSquare(x, z) && road[Math.floor(z - WALK.minZ) * W + Math.floor(x - WALK.minX)] === 1,
    zone: (x, z) => (inSquare(x, z) ? zones[zoned[Math.floor((z - WALK.minZ) / ZC) * zw + Math.floor((x - WALK.minX) / ZC)]] : DOWNTOWN),
  };
}

function gridStamp(WALK) {
  /** Every square of a grid whose middle is within `reach` of the line from a to b. */
  return (grid, cell, wide, deep, a, b, reach, value) => {
    const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - reach - WALK.minX) / cell));
    const i1 = Math.min(wide - 1, Math.floor((Math.max(a[0], b[0]) + reach - WALK.minX) / cell));
    const j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - reach - WALK.minZ) / cell));
    const j1 = Math.min(deep - 1, Math.floor((Math.max(a[1], b[1]) + reach - WALK.minZ) / cell));
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len2 = dx * dx + dz * dz || 1;
    for (let j = j0; j <= j1; j++) {
      const z = WALK.minZ + (j + 0.5) * cell;
      for (let i = i0; i <= i1; i++) {
        const x = WALK.minX + (i + 0.5) * cell;
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / len2));
        if ((x - a[0] - dx * t) ** 2 + (z - a[1] - dz * t) ** 2 <= reach * reach) grid[j * wide + i] = value;
      }
    }
  };
}

// Run-length encode a painted obstacle into the same horizontal boxes as
// building colliders. Erase crossings before joining adjacent metre cells.
export function ribbonBarriers(lines, crossings, bounds, boundary, name) {
  const stamp = gridStamp(bounds);
  const w = bounds.maxX - bounds.minX, h = bounds.maxZ - bounds.minZ;
  const cells = new Uint8Array(w * h);
  function draw({ pts, width }, value) {
    for (let i = 1; i < pts.length; i++) stamp(cells, 1, w, h, pts[i - 1], pts[i], width / 2, value);
  }
  for (const line of lines) draw(line, 1);
  for (const crossing of crossings) draw(crossing, 0);
  const boxes = [];
  for (let row = 0; row < h; row++) {
    const z = bounds.minZ + row;
    let run;
    for (let col = 0; col < w; col++) {
      const x = bounds.minX + col;
      if (!cells[row * w + col] || !within(boundary, x + .5, z + .5)) {
        run = null;
      } else if (run) {
        run.maxX = x + 1;
      } else {
        run = { minX: x, maxX: x + 1, minZ: z, maxZ: z + 1, name };
        boxes.push(run);
      }
    }
  }
  return boxes;
}
