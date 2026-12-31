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
  const { attributes, drawRange } = source;
  const count = attributes.position?.count;
  if (!count || count % 3 || attributes.position.itemSize !== 3 || source.index || source.isInstancedBufferGeometry ||
      source.groups.length || drawRange.start || drawRange.count !== Infinity ||
      Object.keys(source.morphAttributes).length) return source;

  const page = packAttributes(attributes, count, wide);
  if (!page) return source;
  const packed = new BufferGeometry();
  for (const [name, attr] of Object.entries(page.attributes)) packed.setAttribute(name, attr);
  return packed.setIndex(page.index);
}

function packAttributes(attributes, count, wide = false) {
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
  const indices = staticCornerIndices(words, Index, wide);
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

/**
 * Stream a large static batch of lit, vertex-colored triangles. Keep at
 * most one page of unpacked corners, then concatenate in submission order.
 * Pages are temporary storage only. The finished mesh still has one draw.
 */
export class StaticColorTriangles {
  pages = [];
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
    const attributes = {};
    for (const name of channels) attributes[name] = new BufferAttribute(this[name].subarray(0, count * 3), 3);
    const page = packAttributes(attributes, count);
    if (page) this.pages.push(page);
    else {
      // A page with no useful matches must survive reuse of the scratch arrays.
      for (const name of channels) attributes[name] = attributes[name].clone();
      this.pages.push({ attributes });
    }
  }

  // Consume the pages and reset for another batch. An incomplete face can
  // still be finished by the caller after a rejected attempt.
  finish() {
    if (this.count % 3) throw new RangeError('Incomplete static triangle');
    if (this.count % PAGE) this._flush(this.count % PAGE);
    const geometry = new BufferGeometry();
    const vertices = this.pages.reduce((n, p) => n + p.attributes.position.count, 0);
    const Index = vertices <= 65535 ? Uint16Array : Uint32Array;
    // Small pages can break even or lose once the full draw needs 32-bit
    // indices. Expand any packed pages in that case.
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
