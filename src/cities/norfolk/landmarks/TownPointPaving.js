const TAU = Math.PI * 2;
// Fit the two water features to the existing apron between paths.
// Downtown Norfolk describes the gate seat wall and the 28 landing jets.
export const gate = [-382, 898.6], landing = [-74.8, 1037.7];
export const polar = ([x, z], r, a) => [x + r * Math.cos(a), z + r * Math.sin(a)];

// Narrow clay soldiers and cut stone laid radially in the park's
// existing paving mesh. Reuse its two UV bands, even at the keystone.
function course(slabs, centre, inner, outer, count, brick, light = 1) {
  const start = brick ? 0 : 0.125, end = brick ? 0.125 : 0.875;
  const repeat = brick ? TAU * outer / (2.1 * count) : 1;
  for (let i = 0; i < count; i++) {
    const tone = light * (0.98 + 0.055 * Math.sin(3.1 * inner + i * 1.8));
    const vertex = (j, r, v) => {
      const [x, z] = polar(centre, r, TAU * (i + j) / count);
      return [x, 0, z, (brick ? i + j : j) * repeat, v, tone];
    };
    slabs.quad(vertex(0, outer, start), vertex(1, outer, start),
      vertex(1, inner, end), vertex(0, inner, end));
  }
}

export function parkCircles(slabs) {
  for (const p of [gate, landing]) {
    for (let i = 0; i < 5; i++) {
      const r = i * 1.41, n = 8 * (i + 1);
      course(slabs, p, r, r + 1.16, n, false, p === landing ? 0.78 : 1);
      course(slabs, p, r + 1.16, r + 1.41, n, true);
    }
  }
  // The circular brick figures on the river side of the festival oval.
  const overlook = [-350.5, 1017.9];
  for (let i = 0; i < 6; i++) {
    const r = i * 1.23;
    for (let j = 0; j < 4; j++) course(slabs, overlook, r + j * 0.25, r + (j + 1) * 0.25, 40, true);
    course(slabs, overlook, r + 1, r + 1.23, 40, false);
  }
  return slabs;
}
