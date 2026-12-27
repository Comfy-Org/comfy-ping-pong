// Map paths use metres. Store a flat list of integer decimetre offsets
// from the previous point, starting each path at the origin. Keep the
// original pairs for the entire path if any coordinate would lose precision.
function packPath(points) {
  if (!Array.isArray(points) || points.length < 2) return points;
  const offsets = [];
  let x = 0, z = 0;
  for (const point of points) {
    if (!Array.isArray(point) || point.length !== 2) return points;
    const u = point[0] * 10, v = point[1] * 10;
    if (!Number.isSafeInteger(u) || !Number.isSafeInteger(v) ||
        !Number.isSafeInteger(u - x) || !Number.isSafeInteger(v - z) ||
        u / 10 !== point[0] || v / 10 !== point[1]) return points;
    offsets.push(u - x, v - z);
    x = u;
    z = v;
  }
  return offsets;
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
  const packed = { idDeltas };
  return JSON.stringify(packed).length < JSON.stringify(rows).length ? packed : rows;
}

/** Read a feature list from an ordinary map or a build with &delta-ids. */
export function featureRows(rows) {
  if (Array.isArray(rows)) return rows;
  let id = 0;
  return rows.idDeltas.map(row => {
    id += row.id;
    return { ...row, id };
  });
}

/**
 * Opt in with a .json?city-paths import. Append &delta-ids to also pack
 * top-level feature lists and read them with featureRows. Pass each
 * feature's p and each ring in holes to projectPath. Only the production
 * build packs data, before Vite's JSON plugin runs. Plain imports stay unchanged.
 */
export function cityPaths() {
  return {
    name: 'city-paths',
    apply: 'build',
    enforce: 'pre',
    transform(source, id) {
      const deltaIds = id.endsWith('.json?city-paths&delta-ids');
      if (!deltaIds && !id.endsWith('.json?city-paths')) return;
      const data = JSON.parse(source);
      if (deltaIds) {
        for (const [key, rows] of Object.entries(data)) {
          if (Array.isArray(rows)) data[key] = packFeatureIds(rows);
        }
      }
      return JSON.stringify(data, (key, value) => {
        if (key === 'p') return packPath(value);
        if (key === 'holes' && Array.isArray(value)) return value.map(packPath);
        return value;
      });
    },
  };
}

/** Project either representation directly into the city's coordinate frame. */
export function projectPath(points, project) {
  if (typeof points[0] !== 'number') return points.map(point => project(point));
  const out = [];
  let x = 0, z = 0;
  for (let i = 0; i < points.length; i += 2) {
    x += points[i];
    z += points[i + 1];
    out.push(project([x / 10, z / 10]));
  }
  return out;
}
