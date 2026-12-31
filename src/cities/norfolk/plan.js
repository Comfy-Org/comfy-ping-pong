/**
 * Downtown Norfolk as the scene has it: OpenStreetMap's buildings, streets and paving round Scope
 * Plaza (osm-scope.json, © OpenStreetMap contributors, ODbL), turned into the scene's own frame
 * (frame.js) and sorted into what Ground.js draws and what a walker can stand on.
 *
 *   buildings   every footprint, with a height: its own where the map gives one (a height, or a count
 *               of floors), and otherwise one reckoned from what kind of building it is. A building
 *               the map says nothing more about is still the same height every time
 *   roads       what cars drive on, as centre lines with a width
 *   paths       sidewalks, crossings and footpaths, the same way
 *   areas       the plaza's paving, parks and grass, car parks, water
 *   trees       where the map has one
 *
 * And for a walker (world/Explore.js keeps to rectangles and is pushed out of boxes):
 *
 *   strips()    a footprint as boxes, a row at a time, so a round arena or a building at an angle
 *               stops you where its wall is, not where a box round it would be
 *   lay()       the ground by the metre: what's roadway, and which street or square a place is on
 *
 * Nothing here needs three.js, or a browser.
 */
// Keep survey tags unused by read() in the source map only. Crossing and
// sidewalk classification comes from footway, and h already includes levels.
import data from './osm-scope.json?city-paths&delta-ids&shared-points&omit=surface,crossing,waterfront,sidewalk,ref,levels,access' with { type: 'json' };
import { featureRows, projectPath } from '../shared/MapPaths.js';
import { toGame, WALK } from './frame.js';

/** The two the scene is for: Norfolk Scope's arena and Chrysler Hall, by OpenStreetMap's ids. (They're built by hand: landmarks/.) */
export const SCOPE_ARENA = 407402676;
export const CHRYSLER_HALL = 407401696;
// The street needs these footprint IDs before the downtown builders load.
export const EPWORTH = 408624618;
export const ANDREWS = 408624596;
export const SOURCE = data.source;

const area2 = (ring) => {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return a;
};

/** A run of the data's [east, north] points that comes back to where it began → the scene's [x, z], once round, the same way round every time. */
function ring(points, turn = 1) {
  const out = projectPath(points, toGame);
  if (out.length > 1 && Math.hypot(out[0][0] - out.at(-1)[0], out[0][1] - out.at(-1)[1]) < 0.05) out.pop();
  if (Math.sign(area2(out)) !== turn) out.reverse();
  return out;
}
const boxOf = (points) => {
  const box = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const [x, z] of points) {
    if (x < box.minX) box.minX = x;
    if (x > box.maxX) box.maxX = x;
    if (z < box.minZ) box.minZ = z;
    if (z > box.maxZ) box.maxZ = z;
  }
  return box;
};

/** A number from 0 up to 1 that's always the same for the same id. */
const chance = (id) => (Math.imul(id ^ (id >>> 15), 2654435761) >>> 0) / 4294967296;

/**
 * How tall a building is (m). The map's own word first. Without one it's by what the building is,
 * a little more for a big one, and a little either way by its id so a row of them isn't one height.
 */
function heightOf(b, area) {
  // The kept heights for these three are estimates from level counts.
  // Architectural heights include the glazed crowns and mechanical floors.
  if (b.id === 833942976) return 91; // 440 Monticello, Skyscraper Center
  if (b.id === 407401854) return 84; // Granby at City Hall, Skyscraper Center architectural height
  if (b.id === 408722029) return 49.5; // 500 Boush, SKYDB
  // St Paul's Apartment Homes. Three residential levels behind
  // the low clubhouse on the clipped corner at Wood Street.
  if (b.id === 893883329) return 6.92;
  if (b.id >= 893883326 && b.id <= 893883328) return 10.66;
  if (b.id === 407402140) return 12.48; // Old Norfolk Academy ridge
  if (b.id === 407402081) return 31.2; // Rotunda, including the added penthouse
  // 403 Boush. Double-height banking hall and a third-floor office band.
  if (b.id === 407402047) return 12.72;
  // West York shops and Bute Street Commons. Heights to the coping,
  // including the attic behind the taller of the two York parapets.
  if (b.id === 408753399) return 4.58;
  if (b.id === 407402838) return 6.92;
  if (b.id === 407402900) return 8.63;
  if (b.h > 0) return b.h;
  // Five-storey brick warehouse at 435 Monticello (Downtown Norfolk
  // Historic District inventory), including the deeper shop floor.
  if (b.id === 407402130) return 20.28;
  if (b.id === 408722026) return 8.45; // two-storey office at 118 W Bute
  // Norfolk Auto Row inventory, 122-5797-0025 and 0033. One storey
  // at the former telegraph office and three at the motor showroom.
  if (b.id === 407402524) return 4.92;
  if (b.id === 407402586) return 14.35;
  // Low Auto Row buildings. Eaves before the folded roofs and parapets.
  if (b.id === 407402598) return 6.18; // Granby wing and Olney service hall
  if (b.id === 407402600) return 5.92;
  if (b.id === 407402594) return 4.68;
  if (b.id === 407401826) return 6.4;
  // Estimate the untagged Granby roof heights from the visible storeys.
  if (b.id === 407402936) return 19.6; // 500 Granby, four ribbons of windows above the shops
  if (b.id === 407402790) return 8.25; // two storeys at 456 Granby
  if (b.id === 408624610) return 4.93; // open dining terrace at 455
  if (b.id === 408624609) return 5.47; // adjoining single-storey storefront
  if (b.id === 407402022) return 31.8; // The James, nine storeys at Freemason
  if (b.id === 408624606) return 18.6; // Metro, two brick floors under three of flats
  if (b.id === 408624607) return 23.8; // six concrete floors at 411–419 Granby
  if (b.id === 407402121) return 5.25; // low shops beside 427
  if (b.id === 407402124) return 6.16;
  if (b.id === 407402098) return 10.5; // Granby Theater
  if (b.id === 407402119) return 13.3; // narrow three-storey neighbour
  const r = chance(b.id);
  const big = Math.min(1, Math.sqrt(area) / 90);
  switch (b.building) {
    case 'roof': return 5;
    case 'garage': return 3.2;
    case 'residential': return 6.5 + 3 * r;
    case 'apartments': return 12 + 5 * r;
    case 'church': return 13;
    case 'school':
    case 'university': return 9 + 5 * big;
    case 'retail': return 6 + 4 * big;
    case 'commercial': return 6.5 + 5 * r + 9 * big;
    default: return 7 + 5 * r + 8 * big;
  }
}

/** How wide a street is, kerb to kerb (m): as it's tagged, or by its lanes, or by what kind it is. */
const CAR = { motorway: 11, motorway_link: 6.5, trunk: 11, trunk_link: 6.5, primary: 10.5, primary_link: 6.5, secondary: 9.5, secondary_link: 6, tertiary: 8.5, tertiary_link: 6, residential: 7.5, unclassified: 7, living_street: 6, busway: 7, service: 4.6 };
const SERVICE = { parking_aisle: 6, driveway: 3.8, alley: 4.2, 'drive-through': 3.4 };
function laneCount(s, pts) {
  if (s.lanes) return parseInt(s.lanes, 10);
  // Two short untagged links would otherwise neck down to half the width
  // of the adjoining five-lane section of Monticello Avenue.
  if (s.name === 'Monticello Avenue' && pts.every(([, z]) => z >= -117 && z <= 5)) return 5;
  return 0;
}
function roadWidth(s, lanes) {
  if (s.id === MEWS.way) return MEWS.width;
  const tagged = parseFloat(s.width);
  if (tagged > 2 && tagged < 40) return tagged;
  if (lanes > 0) return Math.max(5, lanes * 3.35 + 0.8);
  return (s.kind === 'service' && SERVICE[s.service]) || CAR[s.kind];
}
/** Which street matters more, where two cross: the one a place is said to be on. */
const RANK = ['service', 'living_street', 'unclassified', 'residential', 'tertiary_link', 'tertiary', 'secondary_link', 'secondary', 'primary_link', 'primary', 'trunk_link', 'trunk', 'motorway_link', 'motorway'];
const FOOT = new Set(['footway', 'path', 'pedestrian', 'steps', 'cycleway']);
// Madison Mews crosses 388 Boush at grade. The masonry, curb lines
// and walkable gap share the same limits across the passage.
export const MEWS = { building: 408624605, way: 408624603, north: 375.4, south: 384.2, width: 5.6 };
const under = (s) => !!s.tunnel || s.covered === 'yes' || parseFloat(s.layer) < 0;

function read() {
  const buildings = [];
  for (const b of featureRows(data.buildings)) {
    const outline = ring(b.p);
    if (outline.length < 3) continue;
    const area = Math.abs(area2(outline)) / 2;
    if (area < 4) continue;
    const top = heightOf(b, area);
    const base = b.m > 0 && b.m < top ? b.m : 0;
    buildings.push({ id: b.id, name: b.name ?? '', kind: b.building ?? 'yes', use: b.amenity ?? b.tourism ?? b.leisure ?? '', ring: outline, holes: (b.holes ?? []).map((h) => ring(h, -1)).filter((h) => h.length >= 3), top, base, area, box: boxOf(outline) });
  }
  const roads = [];
  const paths = [];
  for (const s of featureRows(data.streets)) {
    if ((under(s) && s.id !== MEWS.way) || s.p.length < 2) continue;
    const pts = projectPath(s.p, toGame);
    if (CAR[s.kind]) {
      const lanes = laneCount(s, pts);
      roads.push({ id: s.id, name: s.name ?? '', kind: s.kind, service: s.service ?? '', pts, width: roadWidth(s, lanes), lanes, oneWay: s.oneway === 'yes', rank: RANK.indexOf(s.kind) });
    } else if (FOOT.has(s.kind) && s.area !== 'yes') {
      const kind = s.kind === 'steps' ? 'steps' : s.footway === 'crossing' ? 'crossing' : s.footway === 'sidewalk' ? 'sidewalk' : 'path';
      // The single straight link on East Olney clips the round corner
      // of the workshop. Follow the bend in the curb between the same
      // two driveways, leaving room for the full 2.4 m sidewalk.
      if (s.id === 1272229017) {
        pts.splice(1, 0, [-203.17, -308.16], [-199.03, -309.86], [-194.95, -312.15],
          [-156.92, -334.84], [-149.64, -338.55]);
      }
      paths.push({ id: s.id, kind, pts, width: kind === 'crossing' ? 3.2 : kind === 'sidewalk' ? 2.4 : 2.2 });
    }
  }
  roads.sort((a, b) => a.rank - b.rank || a.id - b.id);
  const areas = [];
  for (const a of featureRows(data.areas)) {
    const outline = ring(a.p);
    if (outline.length < 3) continue;
    areas.push({ id: a.id, kind: a.kind, name: a.name ?? '', ring: outline, holes: (a.holes ?? []).map((h) => ring(h, -1)).filter((h) => h.length >= 3), box: boxOf(outline) });
  }
  const trees = featureRows(data.points).filter((p) => p.kind === 'tree').map((p) => ({ id: p.id, at: toGame(p.at) }));
  return { buildings, roads, paths, areas, trees };
}

export const plan = read();
/** The plaza itself: the one square of paving the map has here, with the arena standing in it. */
export const PLAZA = plan.areas.find((a) => a.kind === 'plaza') ?? null;
export const building = (id) => plan.buildings.find((b) => b.id === id) ?? null;

/** How many of each the scene is made from (for the checks, and the timelapse's notes). */
export const counts = () => ({
  buildings: plan.buildings.length,
  roads: plan.roads.length,
  streets: new Set(plan.roads.filter((r) => r.name).map((r) => r.name)).size,
  paths: plan.paths.length,
  areas: plan.areas.length,
  trees: plan.trees.length,
});

// ------------------------------------------------------------------ a footprint, as boxes

/** Where a line across at `z` is inside a shape: [[x0, x1], …], left to right. */
export function across(shape, z) {
  const xs = [];
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [ax, az] = shape[j];
    const [bx, bz] = shape[i];
    if (az > z !== bz > z) xs.push(ax + ((z - az) / (bz - az)) * (bx - ax));
  }
  xs.sort((a, b) => a - b);
  const runs = [];
  for (let i = 0; i + 1 < xs.length; i += 2) runs.push([xs[i], xs[i + 1]]);
  return runs;
}

/**
 * A footprint as boxes ({ minX, maxX, minZ, maxZ }): a row every `step` metres, each row as wide as
 * the shape is anywhere in it, and rows that are the same width joined into one box (a building
 * that's square to the scene is a single box). None is wider than `most`: the map in the corner of
 * the stream leaves out anything wider as a stand-in for a whole block (stream/Minimap.js).
 */
export function strips(shape, { step = 1.25, most = 40, name = 'wall' } = {}) {
  const { minZ, maxZ } = boxOf(shape);
  const out = [];
  let open = [];
  for (let z0 = Math.floor(minZ / step) * step; z0 < maxZ; z0 += step) {
    const z1 = z0 + step;
    const lines = [Math.max(z0, minZ) + 1e-3, (Math.max(z0, minZ) + Math.min(z1, maxZ)) / 2, Math.min(z1, maxZ) - 1e-3].map((z) => across(shape, z));
    // The row's runs: where the three lines agree on how many there are, each run at its widest; otherwise all of them, run together.
    let runs;
    if (lines.every((l) => l.length === lines[1].length)) runs = lines[1].map((_, i) => [Math.min(...lines.map((l) => l[i][0])), Math.max(...lines.map((l) => l[i][1]))]);
    else {
      runs = [];
      for (const run of lines.flat().sort((a, b) => a[0] - b[0])) {
        if (runs.length && run[0] <= runs.at(-1)[1]) runs.at(-1)[1] = Math.max(runs.at(-1)[1], run[1]);
        else runs.push([...run]);
      }
    }
    const next = [];
    for (const [x0, x1] of runs) {
      if (!(x1 - x0 > 0.02)) continue;
      const same = open.find((b) => Math.abs(b.minX - x0) < 0.06 && Math.abs(b.maxX - x1) < 0.06);
      if (same) {
        same.maxZ = z1;
        next.push(same);
        continue;
      }
      const box = { minX: x0, maxX: x1, minZ: z0, maxZ: z1, name };
      out.push(box);
      next.push(box);
    }
    open = next;
  }
  const cut = [];
  for (const b of out) {
    const n = Math.ceil((b.maxX - b.minX) / most);
    if (n <= 1) cut.push(b);
    else for (let i = 0; i < n; i++) cut.push({ ...b, minX: b.minX + ((b.maxX - b.minX) * i) / n, maxX: b.minX + ((b.maxX - b.minX) * (i + 1)) / n });
  }
  return cut;
}

/** Is [x, z] inside a shape (and not in one of its holes)? */
export function within(shape, x, z, holes = []) {
  const inside = (ring) => {
    let on = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, az] = ring[j];
      const [bx, bz] = ring[i];
      if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) on = !on;
    }
    return on;
  };
  return inside(shape) && !holes.some(inside);
}

// ------------------------------------------------------------------ the ground, by the metre

const DOWNTOWN = { id: 'downtown', name: 'Downtown Norfolk' };
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * The ground inside the walk's square, sorted out once:
 *
 *   road(x, z)   is this roadway? (by the metre: the lines down the middle of each street, as wide as the street)
 *   zone(x, z)   the street or square a place is on, { id, name }: the plaza, a park with a name,
 *                the nearest street that has one, or simply downtown (by two metres)
 */
export function lay(drives = []) {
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
  /** Every square of a grid whose middle is within `reach` of the line from a to b. */
  const stamp = (grid, cell, wide, deep, a, b, reach, value) => {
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
  // (The lesser streets first: where two cross, the place is on the greater.)
  for (const r of [...drives, ...plan.roads]) {
    const zone = r.name && r.kind !== 'service' ? zoneOf(slug(r.name), r.name) : 0;
    for (let i = 1; i < r.pts.length; i++) {
      stamp(road, 1, W, D, r.pts[i - 1], r.pts[i], r.width / 2, 1);
      if (zone) stamp(zoned, ZC, zw, zd, r.pts[i - 1], r.pts[i], r.width / 2 + 6, zone);
    }
  }
  // A square or a park with a name is that, whatever street runs by it.
  const named = plan.areas.filter((a) => a.kind === 'plaza' || (a.kind === 'park' && a.name));
  for (const a of named) {
    const zone = a.kind === 'plaza' ? zoneOf('scope-plaza', 'Scope Plaza') : zoneOf(slug(a.name), a.name);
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
