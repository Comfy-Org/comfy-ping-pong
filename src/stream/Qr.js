/**
 * A QR code, made here: nothing is asked of another site, and there's no library. For the stream's
 * panel (stream/Overlay.js), which shows one for a link: `qr(text)` gives the squares, and
 * `qrPath(code)` an SVG path of the dark ones.
 *
 *   qr('https://example.com/abc')  →  { size: 29, version: 3, mask: 2, dark(x, y) }
 *
 * What it can do is what that needs, and no more: the text as bytes (UTF-8), error correction
 * level M (about 15% of the code can be lost), versions 1 to 9, which is up to 180 bytes. A longer
 * text gives null, and nothing is drawn. It's the standard's own way throughout (ISO/IEC 18004):
 * the finder, timing and alignment patterns, Reed-Solomon over GF(256), the eight masks and the
 * least penalised of them, the format and version bits.
 */

/** Level M, by version (index 0 unused): error correction codewords a block, then [blocks, data codewords in each] once or twice. */
const BLOCKS = [null, [10, [1, 16]], [16, [1, 28]], [26, [1, 44]], [18, [2, 32]], [24, [2, 43]], [16, [4, 27]], [18, [4, 31]], [22, [2, 38], [2, 39]], [22, [3, 36], [2, 37]]];
/** Where the small alignment squares are centred (on both axes), by version. */
const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46]];

// GF(256) with the polynomial x^8 + x^4 + x^3 + x^2 + 1.
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x;
  LOG[x] = i;
  x <<= 1;
  if (x & 0x100) x ^= 0x11d;
}
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

/** The error correction codewords for a block of data: the remainder of dividing it by the generator of degree `n`. */
function correction(data, n) {
  let gen = [1];
  for (let i = 0; i < n; i++) {
    const next = new Array(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= mul(gen[j], EXP[i]);
    }
    gen = next;
  }
  const rem = new Array(n).fill(0);
  for (const d of data) {
    const f = d ^ rem.shift();
    rem.push(0);
    for (let i = 0; i < n; i++) rem[i] ^= mul(gen[i + 1], f);
  }
  return rem;
}

const MASKS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** How hard a finished code is to read, by the standard's four counts: the mask with the least is used. */
function penalty(m, size) {
  let total = 0;
  const at = (x, y) => m[y * size + x];
  for (let a = 0; a < size; a++) {
    for (const along of [(b) => at(b, a), (b) => at(a, b)]) {
      // Runs of five or more the same.
      let run = 1;
      for (let b = 1; b <= size; b++) {
        if (b < size && along(b) === along(b - 1)) run++;
        else {
          if (run >= 5) total += run - 2;
          run = 1;
        }
      }
      // What could be taken for a finder: dark, light, three dark, light, dark, with four light before or after.
      for (let b = 0; b + 7 <= size; b++) {
        if (!(along(b) && !along(b + 1) && along(b + 2) && along(b + 3) && along(b + 4) && !along(b + 5) && along(b + 6))) continue;
        const light = (from) => [0, 1, 2, 3].every((k) => from + k < 0 || from + k >= size || !along(from + k));
        if (light(b - 4) || light(b + 7)) total += 40;
      }
    }
  }
  // Two by two of the same.
  for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) if (at(x, y) === at(x + 1, y) && at(x, y) === at(x, y + 1) && at(x, y) === at(x + 1, y + 1)) total += 3;
  // More dark than light, or the other way.
  let dark = 0;
  for (let i = 0; i < m.length; i++) dark += m[i];
  total += Math.floor(Math.abs((dark * 20) / m.length - 10)) * 10;
  return total;
}

/**
 * The code for `text`: { size (squares a side, without the quiet border), version, mask,
 * dark(x, y) }. null if it's empty or too long.
 */
export function qr(text) {
  const bytes = [...new TextEncoder().encode(String(text ?? ''))];
  if (!bytes.length) return null;
  const room = (v) => BLOCKS[v].slice(1).reduce((a, [n, each]) => a + n * each, 0);
  let version = 1;
  // (Four bits to say it's bytes, eight for how many, then the bytes.)
  while (version < BLOCKS.length && room(version) * 8 < 12 + bytes.length * 8) version++;
  if (version >= BLOCKS.length) return null;
  const size = 17 + version * 4;
  const [ecLen, ...groups] = BLOCKS[version];
  const capacity = room(version);

  // The data: what it is, how long, the bytes, an end, and padding to fill.
  const bits = [];
  const put = (value, n) => {
    for (let i = n - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  put(0b0100, 4);
  put(bytes.length, 8);
  for (const b of bytes) put(b, 8);
  put(0, Math.min(4, capacity * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  for (let pad = 0xec; data.length < capacity; pad ^= 0xec ^ 0x11) data.push(pad);

  // In blocks, each with its correction; then a codeword from each block in turn.
  const blocks = [];
  let from = 0;
  for (const [n, each] of groups) {
    for (let i = 0; i < n; i++) {
      const d = data.slice(from, from + each);
      from += each;
      blocks.push({ d, e: correction(d, ecLen) });
    }
  }
  const words = [];
  const longest = Math.max(...blocks.map((b) => b.d.length));
  for (let i = 0; i < longest; i++) for (const b of blocks) if (i < b.d.length) words.push(b.d[i]);
  for (let i = 0; i < ecLen; i++) for (const b of blocks) words.push(b.e[i]);

  // The squares. `fixed`: the ones that are part of the pattern, not the message.
  const m = new Uint8Array(size * size);
  const fixed = new Uint8Array(size * size);
  const set = (x, y, on) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    m[y * size + x] = on ? 1 : 0;
    fixed[y * size + x] = 1;
  };
  // The three corners, each with a light border.
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 2 && Math.max(Math.abs(dx), Math.abs(dy)) !== 4);
  }
  // The small squares (not where a corner is).
  const centres = ALIGN[version];
  for (const cy of centres) {
    for (const cx of centres) {
      if ((cx === 6 && cy === 6) || (cx === 6 && cy === size - 7) || (cx === size - 7 && cy === 6)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  }
  // The dotted lines between the corners.
  for (let i = 8; i < size - 8; i++) {
    if (!fixed[6 * size + i]) set(i, 6, i % 2 === 0);
    if (!fixed[i * size + 6]) set(6, i, i % 2 === 0);
  }
  // Room kept for the format bits (and the one square that's always dark), and for the version's.
  const format = (value) => {
    const bit = (i) => ((value >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  format(0);
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const value = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const on = ((value >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, on);
      set(b, a, on);
    }
  }
  // The message, in a zigzag up and down from the bottom right, two columns at a time.
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (fixed[y * size + x] || i >= words.length * 8) continue;
        m[y * size + x] = (words[i >>> 3] >>> (7 - (i & 7))) & 1;
        i++;
      }
    }
  }
  // Masked, whichever way reads best.
  let best = null;
  for (let mask = 0; mask < 8; mask++) {
    const tried = Uint8Array.from(m);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y * size + x] && MASKS[mask](x, y)) tried[y * size + x] ^= 1;
    const score = penalty(tried, size);
    if (!best || score < best.score) best = { mask, score };
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y * size + x] && MASKS[best.mask](x, y)) m[y * size + x] ^= 1;
  // (Level M is 00 in the format bits.)
  let rem = best.mask;
  for (let k = 0; k < 10; k++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  format(((best.mask << 10) | rem) ^ 0x5412);
  return { size, version, mask: best.mask, dark: (x, y) => x >= 0 && y >= 0 && x < size && y < size && m[y * size + x] === 1 };
}

/** The standard's quiet border: four light squares all round. */
export const QUIET = 4;

/** The dark squares as one SVG path, in a drawing `size + 2 × quiet` squares a side (a row's run of dark is one rectangle). */
export function qrPath(code, quiet = QUIET) {
  let d = '';
  for (let y = 0; y < code.size; y++) {
    for (let x = 0; x < code.size; x++) {
      if (!code.dark(x, y)) continue;
      let w = 1;
      while (code.dark(x + w, y)) w++;
      d += `M${x + quiet} ${y + quiet}h${w}v1h${-w}z`;
      x += w;
    }
  }
  return d;
}
