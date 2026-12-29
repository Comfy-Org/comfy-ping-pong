import { cellar, dentils, flatArch, gableBrick, gableRakes, panelDoor, rainLeader } from './FreemasonJoinery.js';
import { fanBars } from './FreemasonPortico.js';
import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face, windowBay } from './StreetFront.js';

const { slate, lintel, cornice, masonry, roofs, bronze, windows } = FRONTAGE;

// The gallery sits behind the front rail. Cut the brick shell back
// between the corner posts, leaving the surveyed outer walls in place.
function gallery(mass, bricks, ring, front, start, top) {
  const { point, band, rect, length: end } = front;
  const l = start + 0.18, r = end - 0.18;
  const back = -1.62, floor = 0.72, beam = 3.93;
  brickBlock(mass, bricks, [...ring.slice(0, 15), point(l), point(l, back), point(r, back), point(r), ring[15]],
    top, masonry[0]);
  brickFace(bricks, point(l), point(l, back), beam, masonry[0], floor, { rise: floor });
  brickFace(bricks, point(r, back), point(r), beam, masonry[0], floor, { rise: floor });
  band(l, r, 0, floor, 0.16, roofs[1], back);
  band(start, end, floor, floor + 0.065, 0.21, cornice, back);
  band(l, r, beam, 4.24, 0.2, lintel, back);
  for (let i = 1; i < 7; i++) {
    const x = l + (r - l) * i / 7;
    band(x - 0.045, x + 0.045, beam - 0.072, beam, 0.08, cornice, back);
  }

  // Divided lights and low timber panels on the inner face of the porch.
  const wall = face(mass, point(l, back), point(r, back));
  for (const x of [wall.length / 2 - 0.53, wall.length / 2 + 0.53]) {
    wall.band(x - 0.53, x + 0.53, floor, 3.57, 0.075, lintel);
    wall.panel(x - 0.445, x + 0.445, 1.29, 3.46, windows[2], 0.086, FRONTAGE.sky);
    wall.band(x - 0.023, x + 0.023, 1.29, 3.46, 0.113, lintel, 0.075);
    for (let i = 1; i < 5; i++) {
      const y = 1.29 + i * 0.434;
      wall.band(x - 0.445, x + 0.445, y - 0.02, y + 0.02, 0.112, lintel, 0.075);
    }
    wall.panel(x - 0.41, x + 0.41, 0.88, 1.19, cornice, 0.087);
  }

  // Recess the spindles between two moulded rails. Stop the post
  // feet on the masonry and return the caps under the outer beam.
  for (const x of [l, r]) {
    band(x - 0.112, x + 0.112, 0, 4.24, 0.185, lintel, -0.1);
    for (const y of [floor, beam - 0.14]) {
      band(x - 0.165, x + 0.165, y, y + 0.14, 0.24, lintel, -0.135);
      band(x - 0.148, x + 0.148, y + 0.05, y + 0.092, 0.252, cornice, -0.15);
    }
  }
  band(l, r, 0.85, 0.93, 0.142, lintel, 0.014);
  band(l, r, 1.58, 1.66, 0.14, cornice, 0.01);
  band(l, r, 1.66, 1.72, 0.18, lintel, -0.025);
  for (let i = 1; i < 15; i++) {
    const x = l + 0.1 + i * (r - l - 0.2) / 15;
    const section = w => rect(x - w, x + w, 0.076 + w, 0.076 - w);
    mass.loft(section(0.044), section(0.023), 0.93, 1.39, lintel);
    mass.loft(section(0.023), section(0.044), 1.39, 1.58, lintel);
  }

  // Overlapping weatherboards above the beam, boxed at both ends.
  band(start, end, 4.24, top, 0.04, cornice, back);
  const pitch = (top - 4.47) / 20;
  for (let i = 0; i < 20; i++) {
    const y = 4.47 + pitch * i;
    mass.loft(rect(start, end, 0.15, 0), rect(start, end, 0.073, 0),
      y, y + pitch, lintel, { soffit: true });
  }
  for (const x of [start, end - 0.14]) band(x, x + 0.14, 4.47, top, 0.18, lintel);
}

function chimney(mass, bricks, front, x, top) {
  const course = d => front.rect(x - d, x + 0.92 + d, -7 + d, -8.51 - d);
  const shaft = course(0);
  mass.block(shaft, { base: top, top: 11.04, tone: masonry[2], roof: slate, edges: false });
  around(mass, shaft, (_, i) => brickFace(bricks, shaft[i], shaft[(i + 1) % 4],
    11.04, masonry[2], top, { rise: top }));
  const holes = [-7.43, -8.08].map(d => front.rect(x + 0.19, x + 0.73, d + 0.23, d - 0.23).reverse());
  for (const [d, base, high] of [[0.047, 11.04, 11.13], [0.1, 11.13, 11.24], [0.065, 11.24, 11.31]]) {
    mass.block(course(d), { base, top: high, tone: masonry[2], holes, roof: masonry[2], soffit: true, edges: false });
  }
}

// The two buildings seen down the cross street from Boush. Keep the
// narrow side yards and both drives to the mapped rear entrances open.
export function taylorWhittle(mass, bricks, { ring }) {
  const top = 8.21;
  const front = face(mass, ring[14], ring[15]);
  const { rect, band, panel } = front;
  const mid = 6.06;
  gallery(mass, bricks, ring, front, 2 * mid, top);
  // A two-storey gable beside a narrow, pale gallery. The rear rooms
  // step down from the ridge to a separate slate roof.
  const gable = (half, d, rear) => rect(mid - half, mid + half, d, rear);
  mass.loft(gable(6.3, 0.31, -12.75), gable(0.05, 0.31, -12.75), top, 11.91, slate, { cap: true });
  mass.loft(gable(mid, 0.36, 0), gable(0.05, 0.36, 0), top, 11.77, masonry[0], { cap: true });
  const rake = gableRakes(mass, front, mid, mid, top, 11.77);
  rake(-0.075, 0.135, 0.48, 0.26, lintel);
  rake(0.135, 0.19, 0.54, 0.26, cornice);
  rake(0.19, 0.26, 0.58, 0.26, lintel);
  gableBrick(bricks, front, mid, mid, top, 11.77 - top, masonry[0], 0.377);
  // Semicircular fanlight above the three sash bays.
  for (const [r, d, tone] of [[1.44, 0.42, lintel], [1.24, 0.47, windows[1]]]) {
    const section = i => gable(Math.max(0.01, r * Math.cos(i * Math.PI / 20)), d, 0.35);
    for (let i = 0; i < 10; i++) {
      const y = k => 8.79 + r * Math.sin(k * Math.PI / 20);
      mass.loft(section(i), section(i + 1), y(i), y(i + 1), tone);
    }
  }
  band(mid - 1.51, mid + 1.51, 8.67, 8.79, 0.52, lintel, 0.29);
  fanBars(mass, front, mid, 8.79, 1.24, 0.516, lintel);
  band(0, 2 * mid, top - 0.405, top - 0.22, 0.247, cornice);
  dentils(front, 0, 12.12, top - 0.35, 0.39);
  rainLeader(mass, front, 11.91, top, 0.41, bronze);
  for (const x of [mid, mid + 4.04]) cellar(front, x, 0.55, slate);
  around(mass, ring, (f, i) => {
    const w = i === 14 ? 12.12 : f.length;
    if (w < 3.4) return;
    f.band(0, f.length, 0, 0.64, 0.08, roofs[1]);
    f.band(0, f.length, 4.31, 4.47, 0.19, lintel);
    // Box the front corners out to the two projecting side cornices.
    const overhang = i === 14 ? 0.43 : 0;
    f.band(-overhang, f.length + overhang, top - 0.22, top, 0.43, lintel);
    const n = Math.max(1, Math.round(w / 3.94));
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w / n;
      for (const y of [1.32, 5.16]) {
        if (i === 14 && j === 0 && y < 2) continue;
        f.band(x - 0.81, x + 0.81, y - 0.14, y + 2.14, 0.03, lintel);
        if (i === 14) {
          f.panel(x - 0.68, x + 0.68, y + 0.06, y + 2.06, windows[j], 0.079, FRONTAGE.sky);
          for (const u of [-0.23, 0.23]) f.panel(x + u - 0.017, x + u + 0.017, y, y + 2.08, lintel, 0.109);
          for (let k = 1; k < 6; k++) {
            const at = y + k * 0.345;
            f.panel(x - 0.7, x + 0.7, at, at + (k === 3 ? 0.067 : 0.031), lintel, 0.116);
          }
          f.band(x - 0.9, x + 0.9, y - 0.14, y, 0.2, lintel);
          flatArch(mass, f, x, y + 2.14, 0.795, 0.186);
        } else windowBay(f, x, 1.31, y, 2.02, j, 0.03);
        f.band(x - 0.92, x + 0.92, y + 2.14, y + 2.35, 0.17, lintel);
      }
    }
  });
  band(0.89, 3.15, 0, 3.73, 0.13, lintel);
  panel(1.21, 2.83, 0, 3.46, bronze, 0.16);
  panel(1.21, 2.83, 2.83, 3.46, windows[1], 0.19);
  panelDoor(mass, front, 2.02, 0.773, 0, 2.83, 0.191, slate);
  for (const side of [-1, 1]) {
    const x = 2.02 + side * 1.046;
    const post = r => rect(x - r, x + r, 0.68 + r, 0.68 - r);
    band(x - 0.132, x + 0.132, 0, 0.16, 0.82, lintel, 0.54);
    mass.loft(post(0.117), post(0.094), 0.16, 0.24, cornice);
    mass.loft(post(0.094), post(0.078), 0.24, 3.53, lintel);
    mass.loft(post(0.078), post(0.146), 3.53, 3.65, cornice);
    band(x - 0.16, x + 0.16, 3.65, 3.73, 0.84, lintel, 0.52);
    for (const t of [0.16, 0.49]) {
      const u = 2.02 + side * t;
      panel(u - 0.017, u + 0.017, 2.83, 3.46, lintel, 0.218);
    }
  }
  band(0.74, 3.3, 3.73, 3.93, 0.96, cornice);
  dentils(front, 0.75, 3.29, 3.79, 1.036, 0.17);
  mass.loft(rect(0.64, 3.4, 0.94, 0), rect(1.98, 2.06, 0.94, 0), 3.93, 4.61, cornice, { cap: true });
  const hood = gableRakes(mass, front, 2.02, 1.38, 3.93, 4.61);
  hood(-0.09, 0.025, 1.06, 0.91, lintel);
  hood(0.025, 0.076, 1.09, 0, slate);
  mass.loft(rect(0, 5.04, -12.4, -25.47), rect(2.44, 2.6, -12.4, -23.7), top, 10.25, slate, { cap: true });
  for (const x of [0.83, 10.65]) chimney(mass, bricks, front, x, top);
}

// Three storeys at 220 West Freemason. Carry the two canted bays in
// the footprint up to individual caps on either side of the entry.
export function westOffices(mass, bricks, { ring }) {
  const top = 11.65;
  brickBlock(mass, bricks, ring, top, masonry[2]);
  around(mass, ring, (f, i) => {
    const { length: w, band, panel } = f;
    if (w < 1.15) return;
    band(0, w, 0, 0.64, 0.13, cornice);
    for (const y of [3.92, 7.54, 11.22]) band(0, w, y, y + 0.21, 0.31, lintel);
    const n = Math.max(1, Math.round(w / 3.4));
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w / n, width = Math.min(1.76, w / n - 0.5);
      for (const y of [1.04, 4.65, 8.27]) {
        if (i === 9 && y < 2) {
          band(0.3, w - 0.3, 0, 3.54, 0.1, lintel);
          panel(0.56, w - 0.56, 0, 3.26, bronze, 0.16, windows[1]);
          band(0.15, w - 0.15, 3.54, 3.86, 1.19, cornice);
          panelDoor(mass, f, w / 2, 0.608, 0.01, 2.58, 0.18);
          band(0.55, w - 0.55, 2.58, 2.69, 0.205, lintel);
          for (const sign of [-1, 1]) {
            const u = w / 2 + sign * 0.652;
            band(u - 0.04, u + 0.04, 0, 3.25, 0.21, lintel);
            const brace = d => f.rect(u - 0.067, u + 0.067, d, 0.12);
            mass.loft(brace(0.21), brace(1.03), 2.99, 3.54, slate, { soffit: true });
          }
        } else windowBay(f, x, width, y, 2.27, j, 0, width < 1 ? 1 : 2);
      }
    }
  });
  const front = face(mass, ring[9], ring[10]);
  const { rect } = front;
  mass.loft(rect(-4.44, 7.8, -1.32, -22.36), rect(1.62, 1.72, -3.63, -19.6),
    top, 15.28, slate, { cap: true });
  for (const [i, x] of [[5, -2.27], [11, 5.61]]) {
    const bay = [...ring.slice(i, i + 4), front.point(x + 2.1, -5.2), front.point(x - 2.1, -5.2)];
    const apex = front.point(x, -2.91);
    const crown = bay.map(([a, b]) => [(a + apex[0] * 9) / 10, (b + apex[1] * 9) / 10]);
    mass.loft(bay, crown, top, 14.77, roofs[1], { cap: true });
  }
}
