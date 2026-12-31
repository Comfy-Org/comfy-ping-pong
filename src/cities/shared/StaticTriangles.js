import { BufferAttribute, BufferGeometry } from 'three';
import { rangeMatcher } from './DistanceLOD.js';

/**
 * Pack a freshly built, unindexed triangle batch before CityChunks measures
 * its ranges. For repeated panels the two halves can share their diagonal
 * at every distance. Keep every triangle (including collapsed faces) in
 * place, so the same range boundaries and material order still apply.
 * Only use with static attributes and shaders independent of vertex IDs.
 */
export function indexStaticTriangles(source) {
  const { attributes, drawRange } = source;
  const count = attributes.position?.count;
  if (!count || count % 3 || source.index || source.isInstancedBufferGeometry ||
      source.groups.length || drawRange.start || drawRange.count !== Infinity ||
      Object.keys(source.morphAttributes).length) return source;

  // Compare the original float bits, including signed zero. The adjacent
  // face search only needs equality, and never hashes these word views.
  const words = {};
  let stride = 0;
  for (const [name, attr] of Object.entries(attributes)) {
    const { array, itemSize } = attr;
    if (!(array instanceof Float32Array) || attr.isInterleavedBufferAttribute ||
        attr.isInstancedBufferAttribute || attr.count !== count) return source;
    words[name] = new BufferAttribute(new Uint32Array(array.buffer, array.byteOffset, array.length), itemSize);
    stride += itemSize * 4;
  }
  const Index = count <= 65535 ? Uint16Array : Uint32Array;
  const match = rangeMatcher({ attributes: words, morphAttributes: {} }, Index);
  const indices = match?.(0, count, 1);
  if (!indices) return source;

  // A match points backward to a corner whose dense ID is already known.
  let used = 0;
  for (let i = 0; i < count; i++) {
    indices[i] = indices[i] === i ? used++ : indices[indices[i]];
  }
  if ((count - used) * stride <= indices.byteLength) return source;

  const packed = new BufferGeometry();
  for (const [name, { array, itemSize }] of Object.entries(words)) {
    const data = new Uint32Array(used * itemSize);
    let next = 0, write = 0;
    for (let i = 0; i < count; i++) {
      if (indices[i] !== next) continue;
      next++;
      for (let j = 0; j < itemSize; j++) data[write++] = array[i * itemSize + j];
    }
    packed.setAttribute(name, new BufferAttribute(new Float32Array(data.buffer), itemSize, attributes[name].normalized));
  }
  return packed.setIndex(new BufferAttribute(indices, 1));
}
