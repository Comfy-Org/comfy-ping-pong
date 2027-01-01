import { BufferAttribute, BufferGeometry } from 'three';
import { staticCornerIndices } from './DistanceLOD.js';

/**
 * Pack a freshly built, unindexed triangle batch before CityChunks measures
 * its ranges. For repeated panels the two halves can share their diagonal
 * at every distance. Use wide for curved surfaces whose triangles share
 * vertices across several rows. Keep every triangle (including collapsed faces) in
 * place, so the same range boundaries and material order still apply.
 * Only use with static attributes and shaders independent of vertex IDs.
 */
export function indexStaticTriangles(source, { wide = false } = {}) {
  return indexStaticPrimitives(source, 3, wide);
}

/** Pack complete pairs of endpoints, including seams, in original line order. */
export function indexStaticSegments(source) {
  return indexStaticPrimitives(source, 2, true);
}

function indexStaticPrimitives(source, size, wide) {
  const { attributes, drawRange } = source;
  const count = attributes.position?.count;
  if (!count || count % size || attributes.position.itemSize !== 3 || source.index || source.isInstancedBufferGeometry ||
      source.groups.length || drawRange.start || drawRange.count !== Infinity ||
      Object.keys(source.morphAttributes).length) return source;

  const page = packAttributes(attributes, count, wide, size);
  if (!page) return source;
  const packed = new BufferGeometry();
  for (const [name, attr] of Object.entries(page.attributes)) packed.setAttribute(name, attr);
  return packed.setIndex(page.index);
}

function packAttributes(attributes, count, wide, size) {
  // Compare the original float bits, including signed zero.
  const words = {};
  let stride = 0;
  for (const [name, attr] of Object.entries(attributes)) {
    const { array, itemSize } = attr;
    if (!(array instanceof Float32Array) || attr.isInterleavedBufferAttribute ||
        attr.isInstancedBufferAttribute || attr.count !== count) return;
    words[name] = new BufferAttribute(new Uint32Array(array.buffer, array.byteOffset, array.length), itemSize);
    stride += itemSize * 4;
  }
  const Index = count <= 65535 ? Uint16Array : Uint32Array;
  const indices = staticCornerIndices(words, Index, wide, size);
  if (!indices) return;

  // A match points backward to a corner whose dense ID is already known.
  let used = 0;
  for (let i = 0; i < count; i++) {
    indices[i] = indices[i] === i ? used++ : indices[indices[i]];
  }
  // Remapping needs the source width. The final IDs can be much smaller.
  // Reserve the all-ones value for primitive restart at either width.
  const DenseIndex = used <= 65535 ? Uint16Array : Uint32Array;
  if ((count - used) * stride <= count * DenseIndex.BYTES_PER_ELEMENT) return;

  const packed = {};
  for (const [name, { array, itemSize }] of Object.entries(words)) {
    const data = new Uint32Array(used * itemSize);
    let next = 0, write = 0;
    for (let i = 0; i < count; i++) {
      if (indices[i] !== next) continue;
      next++;
      for (let j = 0; j < itemSize; j++) data[write++] = array[i * itemSize + j];
    }
    packed[name] = new BufferAttribute(new Float32Array(data.buffer), itemSize, attributes[name].normalized);
  }
  const dense = DenseIndex === Index ? indices : new DenseIndex(indices);
  return { attributes: packed, index: new BufferAttribute(dense, 1) };
}

// A multiple of six keeps paired faces together in a 16-bit draw page.
const PAGE = 65532;
const channels = ['position', 'normal', 'color'];
const vertexBytes = channels.length * 3 * Float32Array.BYTES_PER_ELEMENT;

function sameTriple(words, i, j) {
  return words[i] === words[j] && words[i + 1] === words[j + 1] && words[i + 2] === words[j + 2];
}

function copyTriple(words, to, from) {
  words[to] = words[from];
  words[to + 1] = words[from + 1];
  words[to + 2] = words[from + 2];
}

/**
 * Stream a large static batch of lit, vertex-colored triangles. Keep at
 * most one page of unpacked corners, then concatenate in submission order.
 * Pages are temporary storage only. The finished mesh still has one draw.
 */
export class StaticColorTriangles {
  pages = [];
  // One-based dense IDs fit in 16 bits because PAGE is smaller than 65536.
  slots = new Uint16Array(65536);
  count = 0;
  position = new Float32Array(PAGE * 3);
  normal = new Float32Array(PAGE * 3);
  color = new Float32Array(PAGE * 3);

  add(x, y, z, nx, ny, nz, color) {
    const i = (this.count % PAGE) * 3;
    this.position[i] = x;
    this.position[i + 1] = y;
    this.position[i + 2] = z;
    this.normal[i] = nx;
    this.normal[i + 1] = ny;
    this.normal[i + 2] = nz;
    this.color[i] = color.r;
    this.color[i + 1] = color.g;
    this.color[i + 2] = color.b;
    if (++this.count % PAGE === 0) this._flush(PAGE);
  }

  _flush(count) {
    // Keep one candidate per bucket for the whole page. A collision can
    // evict a match, but only identical float bits can share a vertex.
    const positions = new Uint32Array(this.position.buffer);
    const normals = new Uint32Array(this.normal.buffer);
    const colors = new Uint32Array(this.color.buffer);
    const slots = this.slots.fill(0);
    const indices = new Uint16Array(count);
    let used = 0;
    for (let i = 0; i < count; i++) {
      const from = i * 3;
      // Include the normal and a tint component so faces meeting along
      // a hard edge rarely evict each other. Fold in the high bits for
      // grid-aligned positions whose low mantissa bits are often zero.
      const hash = Math.imul(positions[from], 73856093) ^ Math.imul(positions[from + 1], 19349663) ^
        Math.imul(positions[from + 2], 83492791) ^ normals[from] ^ (normals[from + 1] >>> 4) ^
        (normals[from + 2] >>> 8) ^ colors[from];
      const key = (hash ^ (hash >>> 16)) & (slots.length - 1);
      const id = slots[key] - 1, at = id * 3;
      if (id >= 0 && sameTriple(positions, at, from) && sameTriple(normals, at, from) && sameTriple(colors, at, from)) {
        indices[i] = id;
        continue;
      }
      // The next dense slot never passes the current read position.
      const to = used * 3;
      if (to !== from) {
        copyTriple(positions, to, from);
        copyTriple(normals, to, from);
        copyTriple(colors, to, from);
      }
      indices[i] = used;
      slots[key] = ++used;
    }
    const attributes = {};
    for (const name of channels) attributes[name] = new BufferAttribute(this[name].slice(0, used * 3), 3);
    this.pages.push({ attributes, index: used < count ? new BufferAttribute(indices, 1) : null });
  }

  // Consume the pages and reset for another batch. An incomplete face can
  // still be finished by the caller after a rejected attempt.
  finish() {
    if (this.count % 3) throw new RangeError('Incomplete static triangle');
    if (this.count % PAGE) this._flush(this.count % PAGE);
    const geometry = new BufferGeometry();
    const vertices = this.pages.reduce((n, p) => n + p.attributes.position.count, 0);
    const Index = vertices <= 65535 ? Uint16Array : Uint32Array;
    // Decide once for the whole draw. With sparse matches the final
    // index can cost more than it saves, especially at 32 bits.
    const indexed = (this.count - vertices) * vertexBytes > this.count * Index.BYTES_PER_ELEMENT;
    const indices = indexed ? new Index(this.count) : null;
    if (indices) {
      let base = 0, next = 0;
      for (const { attributes, index } of this.pages) {
        const n = attributes.position.count;
        if (index) {
          for (let i = 0; i < index.count; i++) indices[next++] = base + index.array[i];
        } else {
          for (let i = 0; i < n; i++) indices[next++] = base + i;
        }
        base += n;
      }
      geometry.setIndex(new BufferAttribute(indices, 1));
    }
    for (const name of channels) {
      const data = new Float32Array((indexed ? vertices : this.count) * 3);
      let offset = 0;
      for (const { attributes, index } of this.pages) {
        const source = attributes[name].array;
        // Release each page before allocating the next full channel.
        attributes[name] = null;
        if (!indexed && index) {
          for (const id of index.array) {
            data[offset++] = source[id * 3];
            data[offset++] = source[id * 3 + 1];
            data[offset++] = source[id * 3 + 2];
          }
        } else {
          data.set(source, offset);
          offset += source.length;
        }
      }
      geometry.setAttribute(name, new BufferAttribute(data, 3));
    }
    this.pages.length = 0;
    this.count = 0;
    return geometry;
  }
}
