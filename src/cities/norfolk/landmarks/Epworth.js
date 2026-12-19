import { FRONTAGE as tones } from '../materials.js';
import { edge } from './Frontage.js';

const { cornice, stone, lintel, lancet, slate, masonry } = tones;
const rect = (x, z, w, d) => [[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]];

// A sandstone surround with the semicircle drawn in horizontal courses.
// The dark infill sits just behind its face, including in the belfry.
function arch(mass, { point, band }, mid, bottom, spring, r) {
  const cut = (half, depth) => [point(mid - half, depth), point(mid + half, depth),
    point(mid + half), point(mid - half)];
  for (const [radius, depth, tone] of [[r + 0.22, 0.11, stone], [r, 0.15, lancet]]) {
    mass.block(cut(radius, depth), { base: bottom, top: spring, tone, edges: false });
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
      mass.loft(cut(radius * Math.cos(a), depth), cut(Math.max(0.01, radius * Math.cos(b)), depth),
        spring + radius * Math.sin(a), spring + radius * Math.sin(b), tone);
    }
  }
  if (bottom < 10) {
    // Deep amber doors at grade, cooler divided lights at the gallery.
    const door = bottom < 1;
    mass.panel(point(mid - r + 0.12), point(mid + r - 0.12), bottom + 0.08, spring,
      door ? masonry[3] : slate, 0.17, door ? tones.stone : tones.sky);
    band(mid - 0.054, mid + 0.054, bottom, spring + r, 0.19, cornice);
    band(mid - r, mid + r, spring - 0.09, spring + 0.02, 0.18, cornice);
    band(mid - r - 0.25, mid + r + 0.25, bottom - 0.13, bottom, 0.22, stone);
  } else if (bottom > 20) {
    for (let y = bottom + 0.16; y < spring; y += 0.31) band(mid - r, mid + r, y, y + 0.09, 0.185, slate);
  }
}

// Epworth's crossing, southwest bell tower and gables face Freemason
// and Boush. Follow the Virginia DHR nomination for the tile and trim.
export function epworth(mass, { ring, top }) {
  const tile = masonry[0], granite = tones.roofs[2];
  mass.block(ring, { top, tone: granite, roof: slate });
  for (const [i, count] of [[3, 6], [4, 5], [7, 3], [0, 6]]) {
    const face = edge(mass, ring[i], ring[(i + 1) % ring.length]);
    const { length: w, band } = face;
    for (let j = 0; j < count; j++) {
      const u = w * (j + 0.5) / count;
      arch(mass, face, u, 0.26, 2.66, 1.27);
      arch(mass, face, u, 5.08, 8.1 + (j === 2 ? 1.68 : 0), 1.46);
    }
    band(0, w, 4.47, 4.88, 0.41, stone);
    band(0, w, top - 0.49, top, 0.53, lintel);
  }
  // The two pitched roofs cross at the sanctuary. The stone gable ends
  // sit slightly forward of the red tile planes.
  const gable = (x, z, w, d, alongX, rise, tone) => {
    const ridge = rect(x, z, alongX ? w : 0.05, alongX ? 0.05 : d);
    mass.loft(rect(x, z, w, d), ridge, top, top + rise, tone, { cap: true });
  };
  gable(-272, 246.7, 17.87, 11.34, true, 8.36, tile);
  gable(-269, 245.75, 9.12, 13.5, false, 8.82, tile);
  gable(-289.86, 246.7, 0.31, 11.54, true, 8.5, granite);
  gable(-269, 259.23, 9.22, 0.34, false, 8.96, granite);
  // The blind roundel on Boush is a set of shallow concentric discs.
  // Trace the two halves in horizontal strips against the west gable.
  for (const [radius, depth, tone] of [[2.1, 0.07, stone], [1.77, 0.11, lintel], [1.59, 0.15, slate], [1.32, 0.19, cornice]]) {
    const slice = (a) => rect(-290.17 - depth / 2, 246.7, depth / 2, Math.max(0.01, radius * Math.cos(a)));
    for (let i = -8; i < 8; i++) {
      const a = i * Math.PI / 16, b = (i + 1) * Math.PI / 16;
      mass.loft(slice(a), slice(b), top + 3.11 + radius * Math.sin(a), top + 3.11 + radius * Math.sin(b), tone);
    }
  }
  const south = edge(mass, [-260, 259.58], [-278, 259.58]);
  for (const offset of [-2.36, 0, 2.36]) arch(mass, south, 9 + offset, top + 0.06, top + (offset ? 2.28 : 3.75), 0.77);

  // The shallow east vestibule projects from the gable on Freemason.
  const vestibule = edge(mass, ring[1], ring[2]);
  arch(mass, vestibule, 2.64, 0.2, 3.35, 1.76);
  arch(mass, vestibule, 2.64, 6.2, 9.56, 1.23);
  for (const y of [5.6, top - 0.28]) vestibule.band(-0.18, vestibule.length + 0.18, y, y + 0.41, 0.41, stone);
  mass.loft(rect(-256.8, 260.9, 2.94, 2.87), rect(-256.8, 260.9, 0.12, 0.12), top, top + 3.5, tile);

  const x = -285.45, z = 254.83;
  const tower = (r) => rect(x, z, r, r);
  const tier = (r, y, h, tone) => mass.block(tower(r), { base: y, top: y + h, tone, soffit: true, edges: false });
  tier(4.28, top, 16.42, granite);
  for (const y of [top, 19.5, 21.1, 26.95, 28.1]) tier(4.53, y, 0.37, stone);
  const faces = tower(4.28);
  for (let i = 0; i < 4; i++) {
    const face = edge(mass, faces[i], faces[(i + 1) % 4]);
    for (const u of [1.96, 4.28, 6.6]) arch(mass, face, u, 21.52, 25.38, 0.76);
    for (const u of [3.38, 5.18]) arch(mass, face, u, 14.3, 17.77, 0.42);
    const [px, pz] = faces[i];
    const base = rect(px, pz, 0.48, 0.48);
    mass.block(base, { base: 20.1, top: 29.4, tone: stone });
    mass.loft(base, rect(px, pz, 0.025, 0.025), 29.4, 32.1, tile);
  }
  mass.loft(tower(4.48), tower(0.06), 28.5, 38.4, tile, { cap: true });
}
