// The street paving and the facade are built in different chunks.
// Measure both from the same jambs on the Boush side of the Bute fork.
export function boushBays(edge, length) {
  const count = [2, 2, 4, 1][edge], pitch = length / count;
  return Array.from({ length: count }, (_, i) => {
    const a = i * pitch, b = (i + 1) * pitch;
    const entry = (edge === 2 || edge === 1) && i === count / 2;
    return { a, b, l: a + 0.31, r: b - 0.31, entry, depth: entry ? -1.29 : -0.42 };
  });
}
