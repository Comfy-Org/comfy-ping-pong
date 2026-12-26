// Waterside Drive is beyond the map. Carry the waterfront lanterns up the
// southbound walks, on the brick verges and just inside the Green's lawn.
// The railings share the lamp stations on Granby's two brick verges.
const axis = z => -168.4 + (z - 281) * 0.0045;
export const granbyLampRows = {
  west: [286, 299, 311, 322, 336, 350, 364, 378, 390, 404].map(z => [axis(z) - 4.8, z]),
  east: [286, 301, 316, 331, 346, 361, 376, 391].map(z => [axis(z) + 5.2, z]),
};

export function greenLampSites() {
  const out = [];
  // Pair lanterns across the two northern entrances and the south walk.
  // Leave the centre circle open between the existing trees.
  const pair = (x, z, dx, dz) => out.push([x + dx, z + dz], [x - dx, z - dz]);
  pair(-63.15, 287.55, 1.6, -1.34);
  pair(-7.8, 294.2, 1.47, 1.46);
  out.push([-56.2, 299.1], [-43.2, 308.5], [-17.2, 307.6], [-23, 316.4]);
  pair(-29.2, 338.5, 2.06, -0.09);
  pair(-28.75, 349, 2.06, -0.09);
  pair(-28.3, 359.5, 2.06, -0.09);
  return out;
}
