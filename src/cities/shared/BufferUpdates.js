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
