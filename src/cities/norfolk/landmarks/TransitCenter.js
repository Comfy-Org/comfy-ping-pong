import { FRONTAGE } from '../materials.js';
import { around, face } from './StreetFront.js';

const { slate, lancet, silver, officeGlass, patina, recess, lintel, precast, sky, shop, bronze } = FRONTAGE;

// Keep the irregular island and the smaller pavilion on the boulevard
// solid to their mapped outlines. The carriageways paint over the aprons.
export function transitAprons({ brick, walks, grass, trees, white }, { buildings, roads }) {
  for (const { id, ring } of buildings) {
    if (id !== 624555760 && id !== 624555761) continue;
    const loop = [...ring, ring[0]];
    brick.ribbon(loop, 4.6);
    walks.ribbon(loop, 3.18);
  }
  // Follow the mapped drive round the boarding island. Leave
  // the paths across them intact and keep the second platform flush.
  const loop = roads.find((r) => r.id === 624554688);
  if (loop) {
    brick.ribbon(loop.pts, loop.width + 1.17);
    for (const side of [-1, 1]) {
      const stripe = loop.pts.map(([x, z], i, pts) => {
        const [a, b] = pts[Math.max(0, i - 1)], [c, d] = pts[Math.min(i + 1, pts.length - 1)];
        const k = side * (loop.width / 2 - 0.32) / (Math.hypot(c - a, d - b) || 1);
        return [x + (d - b) * k, z - (c - a) * k];
      });
      white.ribbon(stripe.slice(3, -1), 0.11);
    }
  }
  brick.shape([[314, 146], [390, 120], [387, 125], [324, 149]]);
  walks.ribbon([[319, 145], [361, 131], [383, 123]], 3.6);
  // Join the verges across the open ground between the loop and
  // Freemason, leaving the short service drives clear at either end.
  grass.shape([[301, 169], [309, 161], [324, 160], [391, 136], [398, 132],
    [405, 136], [416, 178], [410, 183], [397, 179], [392, 194], [339, 222],
    [331, 219], [307, 189], [306, 181], [299, 178]]);
  // Shade the outer edge of the concourse. The planted strips stop
  // clear of the crosswalks at the pavilion and at Freemason.
  const verges = [
    [[324, 161], [391, 137], 6],
    [[339, 220], [388, 195], 5],
    [[300, 107], [343, 93], 4],
  ];
  for (const [[x, z], [u, v], n] of verges) {
    grass.ribbon([[x, z], [u, v]], 8.4);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const at = [x + (u - x) * t, z + (v - z) * t];
      trees.push({ id: -1000 - trees.length, at, clearance: 3.92 });
    }
  }
}

// A continuous transom picks out the staggered bays. Deep blue-green
// piers mark the turns of the glass, with double doors on the long runs.
function screens(mass, ring, height) {
  mass.block(ring, { top: height, tone: recess, roof: slate });
  around(mass, ring, ({ length: w, panel, band }, i) => {
    const n = Math.max(1, Math.round(w / 1.42)), pitch = w / n;
    const door = Math.floor(n / 2) - 1;
    for (let j = 0; j < n; j++) {
      const a = j * pitch, b = a + pitch;
      const entry = n >= 4 && (j === door || j === door + 1);
      const glass = officeGlass[(j + i) % 4];
      panel(a + 0.045, b - 0.045, entry ? 0.1 : 0.43, 2.67, entry ? bronze : lancet, 0.052,
        entry ? shop : glass);
      panel(a + 0.045, b - 0.045, 2.77, height - 0.19, glass, 0.052, sky);
      if (entry) {
        const handle = j === door ? b - 0.18 : a + 0.18;
        panel(handle - 0.04, handle + 0.04, 0.86, 1.73, silver, 0.14);
      } else {
        band(a, b, 0, 0.43, 0.09, precast);
        panel(a, b, 0.96, 1.03, silver, 0.073);
      }
      if (j) band(a - 0.039, a + 0.039, 0, height, 0.104, silver);
    }
    band(0, w, 2.67, 2.77, 0.12, slate);
    band(0, 0.19, 0, height, 0.21, patina);
    band(0, w, height - 0.21, height, 0.24, silver, -0.08);
    if (n >= 4) {
      const x = (door + 1) * pitch;
      for (const a of [x - pitch, x + pitch]) band(a - 0.1, a + 0.1, 0, height, 0.21, slate);
      band(x - pitch - 0.28, x + pitch + 0.28, 2.85, 3.04, 1.39, patina);
      band(x - pitch - 0.24, x + pitch + 0.24, 2.8, 2.85, 1.32, lintel);
    }
  });
}

// The roof follows the centre of the bus loop. Two long upturned
// wings meet a glazed ridge. Each half is built from its own outward
// face, so the pale fascia, seams and underside beams follow the rake.
export function transitCenter(mass, { ring }) {
  screens(mass, ring, 4.33);
  const axis = face(mass, [295, 130], [407, 94]);
  const a = axis.point(0, -1.72), b = axis.point(118, -1.72);
  const spine = face(mass, a, b);
  spine.band(-1.5, 119.5, 4.33, 5.1, 8.4, slate, -8.4);
  for (const side of [-1, 1]) {
    const z = side * 8.4;
    spine.band(-1.51, 119.51, 4.54, 4.63, z + 0.06, silver, z - 0.06);
    spine.band(-1.51, 119.51, 4.97, 5.12, z + 0.09, patina, z - 0.09);
  }
  const lantern = spine.rect(0.6, 117.4, 2.24, -2.24);
  mass.block(lantern, { base: 5.1, top: 8.07, tone: lancet });
  around(mass, lantern, ({ length: w, band, panel }) => {
    const n = Math.round(w / 2.24);
    for (let i = 0; i < n; i++) {
      const x = i * w / n;
      panel(x, x + w / n, 5.21, 7.94, officeGlass[i % 3], 0.044, sky);
      band(x, x + 0.102, 5.12, 8.07, 0.16, silver);
    }
  });
  spine.band(-0.36, 118.36, 8.07, 8.29, 2.94, lintel, -2.94);
  spine.band(-0.41, 118.41, 8.29, 8.43, 2.99, patina, -2.99);

  for (const { rect, band } of [spine, face(mass, b, a)]) {
    // Narrow horizontal sections swept outwards as they rise give the
    // folded plates real thickness even from directly below the eaves.
    const rake = (l, r, y, thickness, tone) => mass.loft(
      rect(l, r, 2.24 + thickness, 2.06), rect(l, r, 11.34, 11.16 - thickness),
      y, y + 1.91, tone, { cap: true, soffit: true });
    rake(-2.53, 120.53, 5.02, 0.93, silver);
    band(-2.61, 120.61, 6.52, 6.98, 11.41, patina, 11.01);
    band(-2.68, 120.68, 6.98, 7.09, 11.47, lintel, 10.22);
    for (let j = 0; j <= 14; j++) {
      const x = -2.35 + j * 122.7 / 14;
      rake(x - 0.165, x + 0.165, 4.69, 1.76, slate);
      rake(x - 0.074, x + 0.074, 5.13, 0.95, patina);
      if (j === 0 || j === 14) continue;
      // Forked outriggers above headroom, tied back into the roof slab.
      for (const side of [-1, 1]) {
        const t = x + side * 1.83;
        mass.loft(rect(x - 0.13, x + 0.13, 7.54, 7.22), rect(t - 0.125, t + 0.125, 10.75, 10.42),
          4.42, 6.59, lintel);
      }
    }
  }
}

// A lower, faceted arrival pavilion turns towards St Paul's. The raised
// roof light and the canopy share the concourse's metal edge profile.
export function transitPavilion(mass, { ring }) {
  screens(mass, ring, 3.96);
  const scale = (r) => ring.map(([x, z]) => [275 + (x - 275) * r, 140 + (z - 140) * r]);
  const eaves = scale(1.22), crown = scale(0.57);
  mass.block(eaves, { base: 3.96, top: 4.23, tone: lintel, soffit: true });
  mass.loft(eaves, crown, 4.23, 5.45, patina, { cap: true });
  mass.block(crown, { base: 5.45, top: 7.16, tone: slate });
  around(mass, crown, ({ length: w, panel }) => {
    panel(0.08, w - 0.08, 5.52, 7.09, officeGlass[0], 0.04, sky);
  });
  mass.block(scale(0.69), { base: 7.16, top: 7.38, tone: silver, soffit: true });
  mass.loft(scale(0.69), scale(0.23), 7.38, 8.52, patina, { cap: true });
}
