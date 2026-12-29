// Five data bits per character, with bit 5 indicating another digit.
// Zigzag puts small offsets of either sign in one JSON-safe character.
const digits = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const values = new Uint8Array(128);
for (let i = 0; i < digits.length; i++) values[digits.charCodeAt(i)] = i;

function encodeOffset(delta) {
  return encodeUnsigned(((delta << 1) ^ (delta >> 31)) >>> 0);
}

function encodeUnsigned(value) {
  let out = '';
  while (value >= 32) {
    out += digits[(value & 31) | 32];
    value >>>= 5;
  }
  return out + digits[value];
}

// Read one value at a time, so paths and columns need no unpacked number arrays.
function readUnsigned(text, cursor) {
  let value = 0, shift = 0, digit;
  do {
    digit = values[text.charCodeAt(cursor.i++)];
    value |= (digit & 31) << shift;
    shift += 5;
  } while (digit >= 32);
  return value >>> 0;
}

function readOffset(text, cursor) {
  const value = readUnsigned(text, cursor);
  return (value >>> 1) ^ -(value & 1);
}

// Map paths use metres. Store signed 32-bit decimetre offsets from the
// previous point, starting each path at the origin. Keep the original
// pairs for the entire path if any coordinate would lose precision.
function packPath(points) {
  if (!Array.isArray(points) || points.length < 2) return points;
  let offsets = '', changes = '', closed = false;
  let x = 0, z = 0, prevX = 0, prevZ = 0;
  for (let i = 0; i < points.length; i++) {
    const point = points[i];
    if (!Array.isArray(point) || point.length !== 2) return points;
    const u = point[0] * 10, v = point[1] * 10;
    const dx = u - x, dz = v - z;
    if (!Number.isSafeInteger(u) || !Number.isSafeInteger(v) ||
        (dx | 0) !== dx || (dz | 0) !== dz ||
        u / 10 !== point[0] || v / 10 !== point[1]) return points;
    // A closed ring needs only a marker for its repeated first pair.
    if (i >= 3 && i === points.length - 1 && u === points[0][0] * 10 && v === points[0][1] * 10) {
      closed = true;
      break;
    }
    const step = encodeOffset(dx) + encodeOffset(dz);
    offsets += step;
    // On smooth paths successive steps often differ by just a few units.
    // Keep the origin and first step literal so packPaths can split starts.
    if (changes !== null) {
      const a = dx - prevX, b = dz - prevZ;
      if (i < 2) changes += step;
      else if ((a | 0) === a && (b | 0) === b) changes += encodeOffset(a) + encodeOffset(b);
      else changes = null;
    }
    prevX = dx;
    prevZ = dz;
    x = u;
    z = v;
  }
  // Neither marker occurs in the digit alphabet or the path separator.
  if (changes !== null && changes.length + 1 < offsets.length) offsets = changes + '~';
  return closed ? offsets + '!' : offsets;
}

// Nearby paths often start close together. Store those starts as a
// separate delta stream only when it beats the ordinary joined column.
function packPaths(paths) {
  // A dot is outside the offset alphabet. Keep raw points and literal
  // separators in the array form.
  if (!paths.every(p => typeof p === 'string' && !p.includes('.'))) return { paths };
  // A column of rings can share its closing marker. Each ring saves one
  // byte, so keep individual markers until they cost more than the flag.
  const closed = paths.length > ',"closed":1'.length && paths.every(p => p.endsWith('!'));
  if (closed) paths = paths.map(p => p.slice(0, -1));
  const joined = { paths: paths.join('.') };
  if (closed) joined.closed = 1;
  const tails = [], cursor = { i: 0 };
  let starts = '', x = 0, z = 0;
  for (const path of paths) {
    cursor.i = 0;
    const u = readOffset(path, cursor), v = readOffset(path, cursor);
    // Literal strings may not have a complete, canonical coordinate pair.
    if (path.slice(0, cursor.i) !== encodeOffset(u) + encodeOffset(v)) return joined;
    // Subtraction and reconstruction both wrap at 32 bits, even when
    // consecutive starts lie at opposite ends of the signed range.
    starts += encodeOffset(u - x) + encodeOffset(v - z);
    tails.push(path.slice(cursor.i));
    x = u;
    z = v;
  }
  const split = { ...joined, paths: tails.join('.'), starts };
  return JSON.stringify(split).length < JSON.stringify(joined).length ? split : joined;
}

// Only the steps must fit in 32 bits. Mostly increasing IDs can use all
// five bits per digit without zigzag. A '+' outside the alphabet marks
// that form, with occasional negative steps stored in two's complement.
function packIdSteps(deltas) {
  if (!deltas.every(n => (n | 0) === n)) return deltas;
  const zigzag = deltas.map(encodeOffset).join('');
  const direct = '+' + deltas.map(n => encodeUnsigned(n >>> 0)).join('');
  return direct.length < zigzag.length ? direct : zigzag;
}

// Distinct tag sets can still repeat most of their fields. Only trade
// objects for [key, value] pairs when the dictionary has fewer entries
// and the serialized column shrinks. Nested values stay private.
function packTags(tags) {
  const byName = new Map();
  for (const tag of tags) {
    for (const [name, value] of Object.entries(tag)) {
      if (!byName.has(name)) byName.set(name, new Map());
      const counts = byName.get(name);
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  // Give common fields the shortest codes. Keep like keys together on
  // ties, preserving each tag's own field order in the reference string.
  const fields = [];
  for (const name of [...byName.keys()].sort()) {
    for (const value of byName.get(name).keys()) fields.push([name, value]);
  }
  if (fields.length >= tags.length) return { tags };
  const count = ([key, value]) => byName.get(key).get(value);
  if (fields.length > 32) fields.sort((a, b) => count(b) - count(a));
  fields.forEach(([key, value], i) => byName.get(key).set(value, encodeUnsigned(i)));
  const sets = tags.map(tag => Object.entries(tag).map(([key, value]) => byName.get(key).get(value)).join(''));
  const packed = { fields, tags: sets.join('.') };
  return JSON.stringify(packed).length < JSON.stringify({ tags }).length ? packed : { tags };
}

// Split path features into parallel lists so repeated tags (e.g. a street
// name and lane count) only appear once. Keep nested data such as holes
// private to its feature, even when two features have identical rings.
function pathColumns(rows) {
  const deltas = [], paths = [], refs = [];
  const seen = new Map();
  for (const { id, p, ...fields } of rows) {
    const nested = Object.values(fields).some(v => v !== null && typeof v === 'object');
    const key = nested ? fields : JSON.stringify(fields);
    if (!seen.has(key)) seen.set(key, { fields, count: 0 });
    const entry = seen.get(key);
    entry.count++;
    deltas.push(id);
    paths.push(p);
    refs.push(entry);
  }
  // Give frequent tags the shortest codes. Only the dictionary moves,
  // keeping every feature in its original position.
  const entries = [...seen.values()];
  if (entries.length > 32) entries.sort((a, b) => b.count - a.count);
  entries.forEach((entry, i) => { entry.code = encodeUnsigned(i); });
  return {
    deltas: packIdSteps(deltas),
    ...packPaths(paths),
    ...packTags(entries.map(entry => entry.fields)),
    refs: refs.map(entry => entry.code).join(''),
  };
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
    const { deltas, fields, refs, starts, closed } = rows;
    const tags = fields ? rows.tags.split('.').map(set => {
      const pairs = [], cursor = { i: 0 };
      while (cursor.i < set.length) pairs.push(fields[readUnsigned(set, cursor)]);
      return Object.fromEntries(pairs);
    }) : rows.tags;
    const direct = deltas[0] === '+';
    const readStep = direct ? readUnsigned : readOffset;
    const ids = { i: direct ? 1 : 0 }, links = { i: 0 }, origin = { i: 0 };
    let x = 0, z = 0;
    const paths = typeof rows.paths === 'string' ? rows.paths.split('.') : rows.paths;
    return paths.map((p, i) => {
      id += typeof deltas === 'string' ? readStep(deltas, ids) | 0 : deltas[i];
      const ref = typeof refs === 'string' ? readUnsigned(refs, links) : refs[i];
      if (starts) {
        x = (x + readOffset(starts, origin)) | 0;
        z = (z + readOffset(starts, origin)) | 0;
        p = encodeOffset(x) + encodeOffset(z) + p;
      }
      if (closed) p += '!';
      return { id, p, ...tags[ref] };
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
  const cursor = { i: 0 };
  const closed = points.endsWith('!');
  let end = closed ? points.length - 1 : points.length;
  const changes = points[end - 1] === '~';
  if (changes) end--;
  let x = 0, z = 0, dx = 0, dz = 0;
  while (cursor.i < end) {
    const a = readOffset(points, cursor), b = readOffset(points, cursor);
    const predict = changes && out.length >= 2;
    dx = predict ? dx + a : a;
    dz = predict ? dz + b : b;
    x += dx;
    z += dz;
    out.push(project([x / 10, z / 10]));
  }
  // Project a fresh pair, just as for an explicit closing vertex.
  if (closed) {
    cursor.i = 0;
    out.push(project([readOffset(points, cursor) / 10, readOffset(points, cursor) / 10]));
  }
  return out;
}
