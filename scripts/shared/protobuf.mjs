export const text = new TextDecoder();

// Read length-delimited messages or packed unsigned integer sequences.
export function fields(bytes, { packed = false, doubles = false } = {}) {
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
    if (packed) { result.push(uint()); continue; }
    const tag = uint(), key = tag >>> 3;
    let value;
    switch (tag & 7) {
      case 0: value = uint(); break;
      case 1: if (doubles) value = view.getFloat64(i, true); i += 8; break;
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
