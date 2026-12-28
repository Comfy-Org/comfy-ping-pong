// The largest source ID is count - 1. Range offsets and XORs of two
// IDs fit in the same bit width. CPU tables need no restart value.
export function slotArray(count) {
  if (count <= 256) return new Uint8Array(count);
  return count <= 65536 ? new Uint16Array(count) : new Uint32Array(count);
}

// Queue one span of attribute items, with an exclusive end. Three expects
// component offsets, and a second camera cut can precede the first upload.
export function queueUpload(attribute, first, end) {
  let start = first * attribute.itemSize;
  let stop = end * attribute.itemSize;
  if (attribute.updateRanges.length) {
    for (const pending of attribute.updateRanges) {
      start = Math.min(start, pending.start);
      stop = Math.max(stop, pending.start + pending.count);
    }
    attribute.clearUpdateRanges();
  }
  attribute.addUpdateRange(start, stop - start);
  attribute.needsUpdate = true;
}
