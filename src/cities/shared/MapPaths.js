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
  let digit = values[text.charCodeAt(cursor.i++)];
  const low = cursor.low;
  if (low?.splitAt) {
    if (digit < low.splitAt) return digit;
    // Only the escape head needs a variable-length extension. The last
    // digit is always six data bits, even when its top bit is set.
    if (digit === 63) digit += readUnsigned(low.text, low);
    return low.splitAt + (digit - low.splitAt) * 64 + values[low.text.charCodeAt(low.i++)];
  }
  if (digit < 32) return digit;
  let value = digit & 31;
  if (low) {
    // Split paths put the most significant digit first. In the low
    // stream bit 5 marks the final digit, including for point references.
    do {
      digit = values[low.text.charCodeAt(low.i++)];
      value = (value << 5) | (digit & 31);
    } while (digit < 32);
  } else {
    for (let shift = 5; digit >= 32; shift += 5) {
      digit = values[text.charCodeAt(cursor.i++)];
      value |= (digit & 31) << shift;
    }
  }
  return value >>> 0;
}

function readOffset(text, cursor) {
  const value = readUnsigned(text, cursor);
  return (value >>> 1) ^ -(value & 1);
}

// A street grid and its perpendicular share a slope after a quarter turn.
// Count in hundredths, ignoring short steps that already fit in two digits.
function gridSlope(paths) {
  const counts = new Map();
  let best = 0, most = 0;
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      const x = path[i][0] * 10 - path[i - 1][0] * 10;
      const z = path[i][1] * 10 - path[i - 1][1] * 10;
      if (Math.max(Math.abs(x), Math.abs(z)) < 16) continue;
      const slope = Math.round(Math.abs(x) >= Math.abs(z) ? 100 * z / x : -100 * x / z);
      const count = (counts.get(slope) ?? 0) + 1;
      counts.set(slope, count);
      if (count > most) {
        most = count;
        best = slope;
      }
    }
  }
  return best;
}

/** Build-time encoder for a standalone list of map coordinates.
 * Return the original points when decimetre offsets would lose precision. */
export function encodePath(points) {
  return packPath(points, null, text => text.length);
}

// Map paths use metres. Store signed 32-bit decimetre offsets from the
// previous point, starting each path at the origin. Keep the original
// pairs for the entire path if any coordinate would lose precision.
function packPath(points, links, cost) {
  if (!Array.isArray(points) || points.length < 2) return points;
  const grid = links?.grid;
  let aligned = '';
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
    // In a linked column, delta each origin from the previous origin.
    // Prefer references on a tie. Consecutive shared corners often use
    // the same distance back, so their repeated codes compress together.
    let step = encodeOffset(dx) + encodeOffset(dz), ref;
    if (links) {
      if (!i) {
        step = encodeOffset(u - links.x) + encodeOffset(v - links.z);
        links.x = u;
        links.z = v;
      }
      const key = u + ',' + v, last = links.seen.get(key);
      if (last !== undefined) {
        ref = '@' + encodeUnsigned(links.count - 1 - last);
        if (ref.length <= step.length) step = ref;
      }
      links.seen.set(key, links.count++);
    }
    // In a four-sided ring the third edge often reverses the first.
    // Use the same residual for every predictor, unless a link wins.
    const corner = links?.corners && i === 3 && points.length === 5;
    if (corner) {
      const a = dx + (points[1][0] * 10 - points[0][0] * 10);
      const b = dz + (points[1][1] * 10 - points[0][1] * 10);
      const pair = encodeOffset(a) + encodeOffset(b);
      step = ref && ref.length <= pair.length ? ref : pair;
    }
    offsets += step;
    // Two reversible integer shears put one component near zero on
    // either grid axis. Keep origins and shared-point references intact.
    if (grid) {
      if (!i || corner) aligned += step;
      else {
        const b = (dz - Math.round(dx * grid / 100)) | 0;
        const a = (dx + Math.round(b * 100 * grid / (10000 + grid * grid))) | 0;
        const pair = encodeOffset(a) + encodeOffset(b);
        aligned += ref && ref.length <= pair.length ? ref : pair;
      }
    }
    // On smooth paths successive steps often differ by just a few units.
    // Prediction starts after the first step, even if that step is a reference.
    if (changes !== null) {
      const a = dx - prevX, b = dz - prevZ;
      if (i < 2 || corner) changes += step;
      else if ((a | 0) === a && (b | 0) === b) {
        const change = encodeOffset(a) + encodeOffset(b);
        changes += ref && ref.length <= change.length ? ref : change;
      } else changes = null;
    }
    prevX = dx;
    prevZ = dz;
    x = u;
    z = v;
  }
  // No marker occurs in the digit alphabet or the path separator.
  if (changes !== null && cost(changes) + 1 < cost(offsets)) offsets = changes + '~';
  if (grid && cost(aligned) + 1 < cost(offsets)) offsets = aligned + '^';
  return closed ? offsets + '!' : offsets;
}

// Nearby paths often start close together. Store those starts as a
// separate delta stream only when it beats the ordinary joined column.
function packPaths(paths, originals, { cost, predictCorners }) {
  // A dot is outside the offset alphabet. Keep raw points and literal
  // separators in the array form.
  if (!paths.every(p => typeof p === 'string' && !p.includes('.'))) return { paths };
  // A column of rings can share its closing marker when that saves space.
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
  const plain = JSON.stringify(split).length < JSON.stringify(joined).length ? split : joined;

  // Link only losslessly packed source pairs. Count back within one
  // column, excluding implicit ring closures. Keep origins inline so
  // references and literal steps can be read in a single pass.
  if (!originals || !originals.every(Boolean)) return plain;
  // closed=2 keeps the implicit closure and predicts just the fourth
  // corner of quadrilaterals. Other rings keep the closed=1 format.
  const corners = predictCorners && closed && originals.some(p => p.length === 5);
  function linkedColumn(grid) {
    const links = { x: 0, z: 0, count: 0, seen: new Map(), grid, corners };
    const linked = originals.map(points => {
      const path = packPath(points, links, cost);
      return closed ? path.slice(0, -1) : path;
    });
    const column = { ...joined, linked: 1, grid, paths: linked.join('.') };
    if (corners) column.closed = 2;
    return column;
  }
  let shared = linkedColumn();
  if (!shared.paths.includes('@')) return plain;
  const grid = gridSlope(originals);
  if (grid) {
    const aligned = linkedColumn(grid);
    if (JSON.stringify(aligned).length < JSON.stringify(shared).length) shared = aligned;
  }
  return JSON.stringify(shared).length < JSON.stringify(plain).length ? shared : plain;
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
function pathColumns(rows, originals, prediction) {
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
  // Keep the dictionary next to its references and the path digits
  // together at the end, within the same compression window.
  return {
    ...packTags(entries.map(entry => entry.fields)),
    refs: refs.map(entry => entry.code).join(''),
    deltas: packIdSteps(deltas),
    ...packPaths(paths, originals, prediction),
  };
}

// Map exports often list nearby IDs together. Start each collection at
// zero and keep the original order, including repeated and decreasing IDs.
function packFeatureIds(rows, originals, prediction) {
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
    const columns = pathColumns(idDeltas, originals && rows.map(row => originals.get(row)), prediction);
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
    const low = rows.low && { text: rows.low, i: 0, splitAt: rows.splitAt };
    const history = rows.linked ? { points: [], x: 0, z: 0, grid: rows.grid, corners: closed === 2, low } : null;
    const direct = deltas[0] === '+';
    const readStep = direct ? readUnsigned : readOffset;
    const ids = { i: direct ? 1 : 0 }, links = { i: 0 }, origin = { i: 0 };
    let x = 0, z = 0;
    const text = low ? rows.paths.replaceAll('/', '^.').replaceAll('*', '~.')
      .replaceAll(':', '.@A').replaceAll(',', '.@') : rows.paths;
    const paths = typeof text === 'string' ? text.split('.') : text;
    return paths.map((p, i) => {
      id += typeof deltas === 'string' ? readStep(deltas, ids) | 0 : deltas[i];
      const ref = typeof refs === 'string' ? readUnsigned(refs, links) : refs[i];
      if (starts) {
        x = (x + readOffset(starts, origin)) | 0;
        z = (z + readOffset(starts, origin)) | 0;
        p = encodeOffset(x) + encodeOffset(z) + p;
      }
      if (closed) p += '!';
      if (history) p = decodePath(p, null, history);
      return { id, p, ...tags[ref] };
    });
  }
  return rows.idDeltas.map(row => {
    id += row.id;
    return { ...row, id };
  });
}

// The high digits of long steps repeat more often than their low bits.
// Keep one digit per number alongside the path markers and move the
// rest, most significant first, into one stream for the whole column.
function splitDigits(column, splitAt) {
  let low = '';
  const heads = column.paths.replace(/[g-z0-9_-]+[A-Za-f]/g, number => {
    if (splitAt) {
      // Reserve the first splitAt symbols for small values. Each
      // remaining head covers 64 more, with the last head escaping to
      // an ordinary varint for long steps and distant point references.
      const n = readUnsigned(number, { i: 0 });
      if (n < splitAt) return digits[n];
      const head = splitAt + ((n - splitAt) >>> 6);
      if (head >= 63) low += encodeUnsigned(head - 63);
      low += digits[(n - splitAt) & 63];
      return digits[Math.min(head, 63)];
    }
    for (let i = number.length - 2; i > 0; i--) low += digits[values[number.charCodeAt(i)] & 31];
    low += number[0];
    return digits[values[number.charCodeAt(number.length - 1)] | 32];
  });
  if (!low) return column;
  // Only linked columns contain exclusively encoded paths. Use spare
  // symbols for a predictor at the end or a reference at the start.
  const paths = heads.replaceAll('^.', '/').replaceAll('~.', '*')
    .replaceAll('.@A', ':').replaceAll('.@', ',');
  return { ...column, paths, low, splitAt };
}

// The zigzag digits A, B and C stand for 0 and ±1. Give these common
// digits a quarter-character discount when choosing a predictor. Only
// the measured size of the whole map decides which encoding ships.
function residualCost(text) {
  return text.length - (text.match(/[ABC]/g)?.length ?? 0) / 4;
}

function packSource(source, { deltaIds, sharedPoints, omit, compressedSize }, cost, predictCorners = false) {
  const originals = sharedPoints && new WeakMap();
  const tags = omit?.split(',');
  // Pack paths before comparing row and column sizes.
  const data = JSON.parse(source, function (key, value) {
    if (key === 'p') {
      const path = packPath(value, null, cost);
      // The reviver's receiver is the feature that owns this path.
      if (originals && path !== value) originals.set(this, value);
      return path;
    }
    if (key === 'holes' && Array.isArray(value)) return value.map(ring => packPath(ring, null, cost));
    return value;
  });
  const linked = [];
  for (const [key, rows] of Object.entries(data)) {
    if (!Array.isArray(rows)) continue;
    if (tags) {
      for (const row of rows) {
        if (row?.id == null) continue;
        for (const tag of tags) delete row[tag];
      }
    }
    if (deltaIds) {
      data[key] = packFeatureIds(rows, originals, { cost, predictCorners });
      if (data[key].linked) linked.push(key);
    }
  }
  const packed = JSON.stringify(data);
  if (!linked.length || !compressedSize) return packed;
  // Try reserving half, two thirds or three quarters of the alphabet
  // for short steps. Keep the original representation on a tie.
  let best = packed, bytes = compressedSize(best);
  for (const splitAt of [undefined, 32, 43, 48]) {
    const candidate = { ...data };
    for (const key of linked) candidate[key] = splitDigits(data[key], splitAt);
    const split = JSON.stringify(candidate), size = compressedSize(split);
    if (size < bytes) {
      best = split;
      bytes = size;
    }
  }
  return best;
}

/**
 * Opt in with a .json?city-paths import. Append &delta-ids to also pack
 * top-level feature lists and share repeated path tags when smaller.
 * Add &shared-points after &delta-ids to also try storing repeated
 * vertices as back-references and steps relative to the column's dominant
 * grid direction when smaller. featureRows expands linked paths into
 * ordinary pairs, so projectPath accepts either representation. An optional
 * &omit=tag1,tag2 suffix drops source-only tags from features with IDs,
 * leaving map metadata intact. Pass each feature's p and each ring in
 * holes to projectPath. Only the production build packs data, before
 * Vite's JSON plugin runs. An optional compressed-size function lets the
 * build compare split digits and predictor choices. Plain imports stay unchanged.
 */
export function cityPaths(compressedSize) {
  return {
    name: 'city-paths',
    apply: 'build',
    enforce: 'pre',
    transform(source, id) {
      const match = /\.json\?city-paths(?:(&delta-ids)(&shared-points)?)?(?:&omit=([^&]+))?$/.exec(id);
      if (!match) return;
      const [, deltaIds, sharedPoints, omit] = match;
      const options = { deltaIds, sharedPoints, omit, compressedSize };
      const packed = packSource(source, options, text => text.length);
      if (!sharedPoints || !compressedSize) return packed;
      // Smooth streets and aligned rings repeat small residuals. Try
      // favoring them, keeping the ordinary encoding on a tie.
      const predicted = packSource(source, options, residualCost);
      const best = compressedSize(predicted) < compressedSize(packed) ? predicted : packed;
      // A map with irregular lots can still prefer the previous predictor.
      const rings = packSource(source, options, residualCost, true);
      return compressedSize(rings) < compressedSize(best) ? rings : best;
    },
  };
}

/** Project source pairs or a packed path without allocating an offset array. */
export function projectPath(points, project) {
  if (typeof points !== 'string') return points.map(point => project(point));
  return decodePath(points, project);
}

function decodePath(points, project, history) {
  const out = [];
  const cursor = { i: 0, low: history?.low };
  const closed = points.endsWith('!');
  let end = closed ? points.length - 1 : points.length;
  const changes = points[end - 1] === '~';
  const grid = history && points[end - 1] === '^' ? history.grid : 0;
  if (changes || grid) end--;
  let x = history?.x ?? 0, z = history?.z ?? 0, dx = 0, dz = 0;
  let first;
  while (cursor.i < end) {
    if (history && points[cursor.i] === '@') {
      cursor.i++;
      const back = readUnsigned(points, cursor);
      const point = history.points[history.points.length - 1 - back];
      // Recover the step too, since the next pair may predict from it.
      dx = point[0] * 10 - x;
      dz = point[1] * 10 - z;
    } else {
      const a = readOffset(points, cursor), b = readOffset(points, cursor);
      if (history?.corners && out.length === 3 && cursor.i === end) {
        // Reverse the first edge in integer units. The residual can wrap
        // even when both input edges individually fit in a signed word.
        dx = (a - (out[1][0] * 10 - out[0][0] * 10)) | 0;
        dz = (b - (out[1][1] * 10 - out[0][1] * 10)) | 0;
      } else if (grid && out.length) {
        // Undo the shears in reverse order, wrapping each step just as
        // the encoder did. The accumulated coordinates can exceed 32 bits.
        dx = (a - Math.round(b * 100 * grid / (10000 + grid * grid))) | 0;
        dz = (b + Math.round(dx * grid / 100)) | 0;
      } else {
        const predict = changes && out.length >= 2;
        dx = predict ? dx + a : a;
        dz = predict ? dz + b : b;
      }
    }
    x += dx;
    z += dz;
    if (history && !out.length) {
      // Only deltas between origins can wrap at the signed boundary.
      history.x = x = x | 0;
      history.z = z = z | 0;
    }
    const point = [x / 10, z / 10];
    if (closed && !out.length) first = point.slice();
    if (history) history.points.push(point);
    out.push(project ? project(point) : point);
  }
  if (closed) out.push(project ? project(first) : first);
  return out;
}
