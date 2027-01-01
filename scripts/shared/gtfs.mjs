import { unzipSync } from 'three/addons/libs/fflate.module.js';

export const text = new TextDecoder();

// Only the scalar and length-delimited fields used by GTFS-realtime.
// Skip unknown fixed64s (including odometer), reject truncated records.
export function fields(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let i = 0;
  function uint() {
    // Negative int32 delays are sign-extended to ten bytes. Retain the
    // low bits separately before the high ones exceed JS precision.
    let n = 0, low = 0;
    for (let shift = 0; shift < 70 && i < bytes.length; shift += 7) {
      const v = bytes[i++];
      n += (v & 127) * 2 ** shift;
      if (shift < 32) low |= (v & 127) << shift;
      if (v < 128) return n > Number.MAX_SAFE_INTEGER ? low : n;
    }
    throw new Error('Bad GTFS varint');
  }
  const result = [];
  while (i < bytes.length) {
    const tag = uint(), key = tag >>> 3;
    let value;
    switch (tag & 7) {
      case 0: value = uint(); break;
      case 1: i += 8; break;
      case 2: {
        const size = uint();
        if (size < 0 || size > bytes.length - i) throw new Error('Truncated GTFS message');
        value = bytes.subarray(i, i + size);
        i += size;
        break;
      }
      case 5: value = view.getFloat32(i, true); i += 4; break;
      default: throw new Error('Bad GTFS field');
    }
    if (i > bytes.length || !key) throw new Error('Truncated GTFS message');
    result.push([key, value]);
  }
  return result;
}

export const message = bytes => bytes ? Object.fromEntries(fields(bytes)) : {};
export const seconds = s => s.split(':').reduce((n, v) => 60 * n + Number(v), 0);
export function table(bytes, names) {
  const zip = unzipSync(bytes, { filter: f => names.some(n => f.name === n + '.txt') && f.originalSize < 64000000 });
  // Read columns by name, skipping unrelated rows for the smaller rail subset.
  function* rows(name, keep = () => true) {
    if (!zip[name + '.txt']) return;
    const csv = text.decode(zip[name + '.txt']);
    const split = s => s.replace(/\r$/, '').split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(v => v.replace(/^"|"$/g, ''));
    const lines = csv.matchAll(/[^\n]+/g);
    const header = split(lines.next().value[0]);
    for (const [line] of lines) {
      if (!keep(line)) continue;
      const values = split(line);
      yield Object.fromEntries(header.map((key, i) => [key, values[i]]));
    }
  }
  return rows;
}
