import { edgeFrame } from '../landmarks/Frontage.js';
import { face } from '../landmarks/StreetFront.js';
import { FRONTAGE as t } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';

// Return the low garden wall behind the existing hedge, with a short
// clipped corner between the Mews and the curving Yarmouth sidewalk.
export function mewsWall(mass, shadows, clay, start, end, court) {
  gardenWall(mass, shadows, [[-506.41, 349.88], [-500.36, 349.79], [-494.8, 350.16],
    [-494.06, 349.47], [-495.17, 345.63]]);

  // Across Yarmouth, follow the inside of the walk and turn back
  // to the court wall. Carry the clay beneath the foot of the piers.
  const { point } = edgeFrame(start, end);
  const wall = edgeFrame(court[6], court[5]);
  const line = [[-473.09, 352.16], point(3.3, 1.74), point(8.4, 1.74),
    point(13.5, 1.74), point(13.5, 5.66), wall.point(10.4)];
  gardenWall(mass, shadows, line);
  clay.shape([...line.slice(0, 4), point(13.5, 0.85),
    point(-0.26, 0.85), [-475.12, 352.38]]);
}

export function gardenWall(mass, shadows, line) {
  const iron = t.tires;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line.slice(i - 1, i + 1);
    const { point, band, panel, length, rect } = face(mass, a, b);
    const pier = x => {
      const cap = r => rect(x - r, x + r, r, -r);
      band(x - 0.19, x + 0.19, 0, 1.23, 0.19, t.masonry[2], -0.19);
      band(x - 0.21, x + 0.21, 1.18, 1.25, 0.21, t.stationBrick, -0.21);
      band(x - 0.23, x + 0.23, 1.25, 1.32, 0.23, t.cornice, -0.23);
      mass.loft(cap(0.23), cap(0.16), 1.32, 1.37, t.lintel, { cap: true });
      shadows.disc(...point(x), STREET, 0.23, 0.39, 0.48);
    };
    if (i === 1) pier(0);
    pier(length);
    const l = 0.17, r = length - l;
    band(l, r, 0, 0.44, 0.13, t.masonry[0], -0.13);
    band(l, r, 0.44, 0.52, 0.16, t.stationBrick, -0.16);
    for (const y of [0.61, 1.03, 1.12]) band(l, r, y, y + 0.036, 0.025, iron, -0.025);
    // Paired faces keep the thin uprights visible from both streets.
    const n = Math.ceil((r - l) / 0.15);
    for (let j = 1; j < n; j++) {
      const x = l + (r - l) * j / n;
      if (j % 12 === 0) {
        band(x - 0.04, x + 0.04, 0.52, 1.21, 0.04, iron, -0.04);
        band(x - 0.056, x + 0.056, 1.21, 1.25, 0.056, t.slate, -0.056);
      } else {
        panel(x - 0.014, x + 0.014, 0.52, 1.18, iron, 0.01);
        panel(x + 0.014, x - 0.014, 0.52, 1.18, iron, 0.01);
      }
    }
    shadows.pad(...point(length / 2), STREET, length, 0.29,
      Math.atan2(a[1] - b[1], b[0] - a[0]), 0.46, 0.54);
  }
}
