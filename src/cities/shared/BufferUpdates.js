import { BufferAttribute } from 'three';

// Source IDs and their XORs fit in the width of count - 1. Tables of
// draw boundaries instead need to hold the exclusive end of the draw.
export function slotArray(count, max = count - 1) {
  if (max < 256) return new Uint8Array(count);
  return max < 65536 ? new Uint16Array(count) : new Uint32Array(count);
}

// Three clears updateRanges after partial uploads. Keep one mutable span for
// each active buffer without keeping discarded city geometry alive.
const uploadSpans = new WeakMap();

// The first queued edit may precede GPU allocation. Three uploads the
// whole array then, but leaves its ranges pending for the next draw.
function finishFirstUpload() {
  if (this.updateRanges.length) this.clearUpdateRanges();
  this.onUpload(BufferAttribute.prototype.onUploadCallback);
}

// Queue one span of attribute items, with an exclusive end.
export function queueUpload(attribute, first, end) {
  queueComponents(attribute, first * attribute.itemSize, end * attribute.itemSize);
}

// Three accepts component offsets even within a single matrix. Merge any
// edits that are still pending when a second camera cut precedes the upload.
export function queueComponents(attribute, start, stop) {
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
    if (attribute.onUploadCallback === BufferAttribute.prototype.onUploadCallback) {
      attribute.onUpload(finishFirstUpload);
    }
  }
  attribute.needsUpdate = true;
}
