// The largest source ID is count - 1. Range offsets and XORs of two
// IDs fit in the same bit width. CPU tables need no restart value.
export function slotArray(count) {
  if (count <= 256) return new Uint8Array(count);
  return count <= 65536 ? new Uint16Array(count) : new Uint32Array(count);
}

// Three clears updateRanges after uploading. Keep one mutable span for
// each active buffer without keeping discarded city geometry alive.
const uploadSpans = new WeakMap();

// Queue one span of attribute items, with an exclusive end. Three expects
// component offsets, and a second camera cut can precede the first upload.
export function queueUpload(attribute, first, end) {
  let start = first * attribute.itemSize;
  let stop = end * attribute.itemSize;
  const ranges = attribute.updateRanges;
  for (let i = 0; i < ranges.length; i++) {
    const pending = ranges[i];
    start = Math.min(start, pending.start);
    stop = Math.max(stop, pending.start + pending.count);
  }
  const span = uploadSpans.get(attribute);
  if (span) {
    span.start = start;
    span.count = stop - start;
    ranges[0] = span;
    if (ranges.length > 1) ranges.length = 1;
  } else {
    if (ranges.length) attribute.clearUpdateRanges();
    attribute.addUpdateRange(start, stop - start);
    uploadSpans.set(attribute, ranges[0]);
  }
  attribute.needsUpdate = true;
}
