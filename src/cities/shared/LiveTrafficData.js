// Metres in the host's street frame, times in UTC milliseconds.
export const lifetime = 15 * 60000;
const unit = n => Number.isFinite(n) && n >= 0 && n <= 1;

export function normalizeTraffic(data) {
  if (!data || typeof data !== 'object') return null;
  const vector = 'traffic_level' in data || 'road_closure' in data;
  const closed = vector ? data.road_closure : data.roadClosure;
  if (closed !== undefined && typeof closed !== 'boolean') return null;
  const confidence = data.confidence === undefined ? null : data.confidence;
  if (confidence !== null && !unit(confidence)) return null;
  let ratio = data.traffic_level;
  if (!vector) {
    if (!Number.isFinite(data.currentSpeed) || data.currentSpeed < 0 ||
        !Number.isFinite(data.freeFlowSpeed) || data.freeFlowSpeed <= 0) return null;
    ratio = Math.min(1,data.currentSpeed / data.freeFlowSpeed);
  }
  if (vector && closed && ratio === undefined) ratio = 0;
  return unit(ratio) ? { ratio, confidence, closed:!!closed } : null;
}

const normal = Object.freeze({ density:1, speed:1, closed:false });
const stops = [[.15,2.2,.15],[.4,1.7,.4],[.7,1,.72],[.9,.4,1]];
export function trafficFactors(row) {
  if (!row || !unit(row.ratio) || typeof row.closed !== 'boolean' ||
      row.confidence !== null && (!unit(row.confidence) || row.confidence < .3)) return normal;
  if (row.closed) return { density:0, speed:0, closed:true };
  const weight = row.confidence == null || row.confidence >= .7 ? 1 : (row.confidence - .3) / .4;
  const x = Math.max(.15, Math.min(.9, row.ratio));
  const i = Math.max(1,stops.findIndex(([at]) => at >= x));
  const a = stops[i-1], b = stops[i], t = (x-a[0]) / (b[0]-a[0]);
  const blend = k => 1 + weight * (a[k] + t * (b[k] - a[k]) - 1);
  return { density:blend(1), speed:blend(2), closed:false };
}

export function tilePoint([zoom, x, y], extent, u, v, project) {
  const n = 2 ** zoom;
  const lon = (x + u / extent) / n * 360 - 180;
  const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + v / extent) / n))) * 180 / Math.PI;
  return project(lat, lon);
}

export function currentTile(tile, now) {
  return Number.isSafeInteger(tile?.fetchedAt) && tile.fetchedAt <= now &&
    tile.expiresAt === tile.fetchedAt + lifetime && now < tile.expiresAt && Array.isArray(tile.segments);
}

// Directed pairs, not undirected edges. Overlapping tile margins can
// repeat a link, while opposing lanes can legitimately share its geometry.
export function trafficSegments(tiles, now) {
  const unique = new Map();
  for (const tile of tiles.filter(t => currentTile(t, now)).sort((a,b) => b.fetchedAt - a.fetchedAt)) {
    for (const row of tile.segments) {
      if (!Array.isArray(row?.line) || row.line.length !== 4 || !row.line.every(Number.isFinite) ||
          !['one_side','full'].includes(row.coverage)) continue;
      const key = row.line.map(n => Math.round(n * 10)).join(',');
      const found = unique.get(key);
      if (!found) unique.set(key, { row, at:tile.fetchedAt });
      else if (found.at === tile.fetchedAt && found.row &&
        (row.closed !== found.row.closed || row.ratio !== found.row.ratio)) found.row = null;
    }
  }
  return [...unique.values()].map(hit => hit.row).filter(Boolean);
}

// Project only onto the finite length of an aligned directed link. A
// crossing, another deck, or equally plausible conflicting links abstain.
export function matchTraffic(links, p, dx, dz, radius = 15) {
  let best = Infinity, row, ambiguous = false;
  for (const candidate of links) {
    const [x,z,a,b] = candidate.line, length = Math.hypot(a-x,b-z);
    if (length < .25 || Math.abs((candidate.grade ?? 0) - p.y) > 2) continue;
    const ux = (a-x)/length, uz = (b-z)/length;
    const alignment = dx*ux + dz*uz;
    if (alignment < .85) continue;
    const along = (p.x-x)*ux + (p.z-z)*uz;
    if (along < -.25 || along > length + .25) continue;
    const gap = Math.abs((p.x-x)*uz - (p.z-z)*ux);
    if (gap > radius) continue;
    const score = gap + 12 * (1-alignment);
    if (score < best - .1) {
      best = score;
      row = candidate;
      ambiguous = false;
    } else if (score <= best + .1 && (candidate.closed !== row.closed || candidate.ratio !== row.ratio)) ambiguous = true;
  }
  return ambiguous ? undefined : row;
}

// Precompute once per fresh observation, not once per vehicle or frame.
export function sampleLane(lane, links, radius) {
  const count = Math.ceil(lane.length / 2), step = lane.length / count;
  const cells = [], closures = [];
  let density = 0;
  for (let i = 0; i < count; ++i) {
    const s = step * i, a = lane.at(s,{}), b = lane.at(s + step,{}), p = lane.at(s + step/2,{});
    const len = Math.hypot(b.x-a.x,b.z-a.z);
    const factors = trafficFactors(len && matchTraffic(links,p,(b.x-a.x)/len,(b.z-a.z)/len,radius));
    if (factors.closed) {
      if (!cells.at(-1)?.closed) closures.push({ start:s, end:s + step });
      else closures.at(-1).end = s + step;
    }
    density += factors.density;
    cells.push(factors);
  }
  return { step, cells, closures, density:density/count, at:s => cells[Math.floor(s / step)] ?? normal };
}
