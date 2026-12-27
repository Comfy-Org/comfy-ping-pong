// Five data bits per character, with bit 5 indicating another digit.
// Zigzag puts small offsets of either sign in one JSON-safe character.
const digits = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const values = new Uint8Array(128);
for (let i = 0; i < digits.length; i++) values[digits.charCodeAt(i)] = i;

function encodeOffset(delta) {
  let value = ((delta << 1) ^ (delta >> 31)) >>> 0;
  let out = '';
  while (value >= 32) {
    out += digits[(value & 31) | 32];
    value >>>= 5;
  }
  return out + digits[value];
}

// Map paths use metres. Store signed 32-bit decimetre offsets from the
// previous point, starting each path at the origin. Keep the original
// pairs for the entire path if any coordinate would lose precision.
function packPath(points) {
  if (!Array.isArray(points) || points.length < 2) return points;
  let offsets = '';
  let x = 0, z = 0;
  for (const point of points) {
    if (!Array.isArray(point) || point.length !== 2) return points;
    const u = point[0] * 10, v = point[1] * 10;
    const dx = u - x, dz = v - z;
    if (!Number.isSafeInteger(u) || !Number.isSafeInteger(v) ||
        (dx | 0) !== dx || (dz | 0) !== dz ||
        u / 10 !== point[0] || v / 10 !== point[1]) return points;
    offsets += encodeOffset(dx) + encodeOffset(dz);
    x = u;
    z = v;
  }
  return offsets;
}

// Split path features into parallel lists so repeated tags (e.g. a street
// name and lane count) only appear once. Keep nested data such as holes
// private to its feature, even when two features have identical rings.
function pathColumns(rows) {
  const deltas = [], paths = [], tags = [], refs = [];
  const seen = new Map();
  for (const { id, p, ...fields } of rows) {
    const nested = Object.values(fields).some(v => v !== null && typeof v === 'object');
    const key = nested ? fields : JSON.stringify(fields);
    if (!seen.has(key)) {
      seen.set(key, tags.length);
      tags.push(fields);
    }
    deltas.push(id);
    paths.push(p);
    refs.push(seen.get(key));
  }
  // A dot is outside the offset alphabet. Share one pair of JSON quotes
  // across the column unless it contains raw points or a literal separator.
  const canJoin = paths.every(p => typeof p === 'string' && !p.includes('.'));
  return { deltas, paths: canJoin ? paths.join('.') : paths, tags, refs };
}

// Map exports often list nearby IDs together. Start each collection at
// zero and keep the original order, including repeated and decreasing IDs.
function packFeatureIds(rows) {
  let previous = 0;
  const idDeltas = [];
  for (const row of rows) {
    if (!Number.isSafeInteger(row?.id)) return rows;
    const delta = row.id - previous;
    if (!Number.isSafeInteger(delta)) return rows;
    idDeltas.push({ ...row, id: delta });
    previous = row.id;
  }
  let packed = { idDeltas };
  if (rows.every(row => typeof row.p === 'string' || Array.isArray(row.p))) {
    const columns = pathColumns(idDeltas);
    if (JSON.stringify(columns).length < JSON.stringify(packed).length) packed = columns;
  }
  return JSON.stringify(packed).length < JSON.stringify(rows).length ? packed : rows;
}

/** Read a feature list from an ordinary map or a build with &delta-ids. */
export function featureRows(rows) {
  if (Array.isArray(rows)) return rows;
  let id = 0;
  if (rows.paths !== undefined) {
    const { deltas, tags, refs } = rows;
    const paths = typeof rows.paths === 'string' ? rows.paths.split('.') : rows.paths;
    return paths.map((p, i) => {
      id += deltas[i];
      return { id, p, ...tags[refs[i]] };
    });
  }
  return rows.idDeltas.map(row => {
    id += row.id;
    return { ...row, id };
  });
}

/**
 * Opt in with a .json?city-paths import. Append &delta-ids to also pack
 * top-level feature lists and share repeated path tags when smaller.
 * Read those lists with featureRows. An optional
 * &omit=tag1,tag2 suffix drops source-only tags from features with IDs,
 * leaving map metadata intact. Pass each feature's p and each ring in
 * holes to projectPath. Only the production build packs data, before
 * Vite's JSON plugin runs. Plain imports stay unchanged.
 */
export function cityPaths() {
  return {
    name: 'city-paths',
    apply: 'build',
    enforce: 'pre',
    transform(source, id) {
      const match = /\.json\?city-paths(&delta-ids)?(?:&omit=([^&]+))?$/.exec(id);
      if (!match) return;
      const [, deltaIds, omit] = match;
      const tags = omit?.split(',');
      // Pack paths before comparing row and column sizes.
      const data = JSON.parse(source, (key, value) => {
        if (key === 'p') return packPath(value);
        if (key === 'holes' && Array.isArray(value)) return value.map(packPath);
        return value;
      });
      for (const [key, rows] of Object.entries(data)) {
        if (!Array.isArray(rows)) continue;
        if (tags) {
          for (const row of rows) {
            if (row?.id == null) continue;
            for (const tag of tags) delete row[tag];
          }
        }
        if (deltaIds) data[key] = packFeatureIds(rows);
      }
      return JSON.stringify(data);
    },
  };
}

/** Project source pairs or a packed path without allocating an offset array. */
export function projectPath(points, project) {
  if (typeof points !== 'string') return points.map(point => project(point));
  const out = [];
  let x = 0, z = 0, i = 0;
  function offset() {
    let value = 0, shift = 0, digit;
    do {
      digit = values[points.charCodeAt(i++)];
      value |= (digit & 31) << shift;
      shift += 5;
    } while (digit >= 32);
    return (value >>> 1) ^ -(value & 1);
  }
  while (i < points.length) {
    x += offset();
    z += offset();
    out.push(project([x / 10, z / 10]));
  }
  return out;
}
