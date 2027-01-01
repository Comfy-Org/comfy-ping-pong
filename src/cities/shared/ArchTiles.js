// The deep upper arches and the flatter arcade below use the same
// radial joints. Leave a thin strip of the stone backing between tiles.
export function archTiles(mass, point, mid, radius, spring, rise, depth, width, tone, keystone) {
  const joint = (i, pad) => {
    const a = Math.PI * i / 11;
    return [mid - (radius + pad) * Math.cos(a), spring + (rise + pad) * Math.sin(a)];
  };
  for (let i = 0; i < 11; i++) {
    const key = i === 5, a = i + .041, b = i + .959;
    const inner = key ? -.054 : 0, outer = key ? width + .052 : width;
    mass.relief(point, [joint(a, inner), joint(b, inner), joint(b, outer), joint(a, outer)],
      depth - .026, depth + (key ? .102 : .045), key ? keystone : tone);
  }
}

// Divide a fanlight with a small open hub. Start the bars on the
// hub so the sloping muntins never cross at the centre of the glass.
export function fanlight(mass, point, mid, radius, spring, rise, depth, tone, divisions = 4) {
  const at = (t, scale) => [mid - scale * radius * Math.cos(t), spring + scale * rise * Math.sin(t)];
  const arc = scale => Array.from({ length: 9 }, (_, i) => at(i * Math.PI / 8, scale));
  mass.relief(point, [...arc(.29), ...arc(.37).reverse()], depth, depth + .05, tone, { paired: true });
  for (let i = 1; i < divisions; i++) {
    const a = Math.PI * i / divisions;
    const [u, y] = at(a, .34), [x, h] = at(a, 1.02);
    mass.relief(point, [[u - .023, y], [u + .023, y], [x + .023, h], [x - .023, h]],
      depth, depth + .039, tone);
  }
}
