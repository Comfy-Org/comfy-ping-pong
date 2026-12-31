import { plan } from '../plan.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { gutter } from './NorfolkAcademy.js';
import { roundel } from './NorthTrim.js';
import { cellar, dentils, flatArch, gableBrick, gableRakes, panelDoor, rainLeader, shingleHip } from './FreemasonJoinery.js';
import { whittleSteps } from './FreemasonSteps.js';
import { brickPanel } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickBlock, brickFace, face } from './StreetFront.js';

const { slate, lintel, cornice, masonry, roofs, bronze, recess, precast, windows } = FRONTAGE;

// Nine-over-nine lights, with the meeting rail heavier than the muntins.
function houseSash(f, x, y, head, seed) {
  f.band(x - 0.81, x + 0.81, y - 0.14, head, 0.052, lintel);
  f.panel(x - 0.68, x + 0.68, y + 0.06, head - 0.08, windows[seed], 0.079, FRONTAGE.sky);
  for (const u of [-0.23, 0.23]) f.panel(x + u - 0.017, x + u + 0.017, y, head - 0.06, lintel, 0.109);
  for (let k = 1; k < 6; k++) {
    const at = y + k * (head - y - 0.07) / 6;
    f.panel(x - 0.7, x + 0.7, at, at + (k === 3 ? 0.067 : 0.031), lintel, 0.116);
  }
  f.band(x - 0.9, x + 0.9, y - 0.14, y, 0.2, lintel);
}

// The two levels of the garden porch sit inside the mapped outline.
// The boarded street end returns to the first post beside the recess.
function gardenPorch(mass, side, start, end, depth, top, bays = 3) {
  const { band, point, rect, length } = side;
  const wall = face(mass, point(start, -depth), point(end, -depth));
  const pitch = wall.length / bays;
  band(0, length, 0, 0.72, 0.09, roofs[1], -depth);
  band(0, length, 0.72, 0.785, 0.18, cornice, -depth);
  band(0, length, 3.93, 4.24, 0.19, lintel, -depth);
  band(0, length, 4.24, 4.31, 0.22, cornice, -depth);
  band(0, length, top - 0.33, top, 0.37, lintel, -depth);
  for (const [a, b] of [[0, start], [end, length]]) {
    band(a, b, 4.31, top - 0.33, 0.058, lintel);
    for (let i = 0; i < 19; i++) {
      const y = 4.47 + i * (top - 4.47) / 20;
      band(a, b, y, y + 0.037, 0.094, cornice, 0.05);
    }
  }
  for (const [floor, beam] of [[0.785, 3.93], [4.31, top - 0.33]]) {
    for (let j = 0; j <= bays; j++) {
      const x = start + j * pitch;
      band(x - 0.102, x + 0.102, floor, beam, 0.15, lintel, -0.054);
      for (const y of [floor, beam - 0.19]) {
        band(x - 0.154, x + 0.154, y, y + 0.19, 0.204, precast, -0.106);
        band(x - 0.18, x + 0.18, y + 0.076, y + 0.126, 0.227, lintel, -0.13);
      }
      for (const dir of [-1, 1]) {
        if ((!j && dir < 0) || (j === bays && dir > 0)) continue;
        const knee = w => rect(x + dir * w - 0.063, x + dir * w + 0.063, 0.119, -0.02);
        mass.loft(knee(0.098), knee(0.59), beam - 0.62, beam, lintel);
      }
      if (j === bays) continue;
      const mid = (j + 0.5) * pitch;
      houseSash(wall, mid, floor + 0.35, beam - 0.44, j);
      band(x, x + pitch, floor + 0.1, floor + 0.18, 0.12, cornice, -0.015);
      band(x, x + pitch, floor + 0.91, floor + 1, 0.146, lintel, -0.042);
      for (let i = 1; i < 15; i++) {
        const u = x + 0.083 + (pitch - 0.166) * i / 15;
        band(u - 0.029, u + 0.029, floor + 0.18, floor + 0.91, 0.085, lintel, 0.022);
      }
    }
  }
}

// The gallery sits behind the front rail. Cut the brick shell back
// between the corner posts, leaving the surveyed outer walls in place.
function gallery(mass, bricks, ring, front, start, top) {
  const { point, band, rect, length: end } = front;
  const l = start + 0.18, r = end - 0.18;
  const back = -1.62, floor = 0.72, beam = 3.93;
  const side = face(mass, ring[15], ring[0]);
  const a = 1.84, b = side.length - 0.29, depth = end - start - 0.04;
  const shell = [...ring.slice(0, 15), point(l), point(l, back), point(r, back), point(r), ring[15],
    side.point(a), side.point(a, -depth), side.point(b, -depth), side.point(b)];
  brickBlock(mass, bricks, shell, top, masonry[0]);
  gardenPorch(mass, side, a, b, depth, top);
  // The short returns of the rear wing fall below the automatic
  // brick-face cutoff. Carry the bond right around the offsets.
  for (let i = 1; i < 13; i++) {
    const f = face(mass, ring[i], ring[i + 1]);
    if (f.length < 2.5) brickFace(bricks, ring[i], ring[i + 1], top, masonry[0], 0, {});
  }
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

// Pitch the garden roof into the main slope and step the rear hips
// in at each change of width. The small offset beside the ell has
// its own lean-to, tucked beneath the wider hip.
function houseRoofs(mass, bricks, front, mid, top) {
  const { rect, point, band, length } = front;
  const gable = (half, d, rear) => rect(mid - half, mid + half, d, rear);
  mass.loft(gable(6.3, 0.31, -12.75), gable(0.05, 0.31, -12.75), top, 11.91, slate,
    { cap: true, soffit: true });
  band(mid - 0.099, mid + 0.099, 11.87, 11.98, 0.32, roofs[1], -12.78);
  const rear = face(mass, point(2 * mid, -12.75), point(0, -12.75));
  gableBrick(bricks, rear, mid, mid, top, 3.61, masonry[0], 0.018);
  gableRakes(mass, rear, mid, mid, top, 11.82)(-0.123, 0.055, 0.114, -0.12, cornice);
  const shed = (l, r, a, b, rise) => {
    mass.loft(rect(l, r, a, b), rect(l, l + 0.055, a, b), top, top + rise, slate,
      { cap: true, soffit: true });
    const count = Math.round((a - b) / 0.72);
    for (let i = 0; i <= count; i++) {
      const d = a + i * (b - a) / count;
      const fold = x => rect(x - 0.045, x + 0.045, d + 0.018, d - 0.018);
      mass.loft(fold(r), fold(l), top, top + rise, roofs[1]);
    }
  };
  shed(11.04, length + 0.43, 0.43, -12.94, 0.74);
  shed(4.46, 9.81, -12.3, -16.06, 0.98);
  shed(4.46, 8.18, -16.06, -17.97, 0.98);
  const hip = (l, r, a, b, inset, peak) => {
    const x = (l + r) / 2;
    mass.loft(rect(l, r, a, b), rect(x - 0.07, x + 0.07, a, b + inset), top, peak, slate,
      { cap: true, soffit: true });
    band(x - 0.106, x + 0.106, peak - 0.047, peak + 0.05, a, roofs[1], b + inset - 0.07);
  };
  hip(-1.1, 6.7, -11.6, -21.94, 2.78, 10.41);
  hip(0.12, 5.78, -19.48, -25.94, 2.19, 9.86);
}

// Keep the full width of the public walk between the stone flight
// and the curb. Stop the gutter short of the crossing and the drive.
function houseWalk(mass, bricks, front) {
  const road = plan.roads.find(r => r.id === 1061019846);
  const bend = road.pts.filter(([x]) => x < -372 && x > -397).reverse();
  const stops = bend.map(([x, z], i) => {
    const [u, v] = bend[i ? i - 1 : 1];
    const end = Math.max(-395.28, Math.min(-380.96, x));
    return d => [end, z + (end - x) * (v - z) / (u - x) + road.width / 2 + d];
  });
  sidewalkCurb(mass, stops, 0.29);
  for (let i = 1; i < stops.length; i++) gutter(mass, stops[i - 1], stops[i], true);

  const { pts, width } = plan.paths.find(p => p.id === 1492978518);
  const [x, z] = pts[2], end = front.point(front.length)[0];
  const start = x + 1.98, span = end - start;
  const walk = brickPanel(span, width, FRONTAGE.brick[2], { scale: 1.25 }).rotateX(-Math.PI / 2);
  // Stand the brick skin clear of the slab bevels even at a grazing
  // angle. Return the ends to grade at the drive and the crossing.
  const bed = (a, b) => [[a, z - width / 2], [b, z - width / 2],
    [b, z + width / 2], [a, z + width / 2]];
  mass.loft(bed(start - 0.18, end + 0.18), bed(start, end), 0, 0.039, masonry[2]);
  bricks.add(walk, start + span / 2, 0.039, z);
  // Trim the last course at the skew brick facade.
  const [ax, az] = front.point(0), [, bz] = front.point(front.length);
  const inner = z + width / 2, depth = bz - inner;
  const apron = brickPanel(span, depth, FRONTAGE.brick[2], { scale: 1.25 }).rotateX(-Math.PI / 2);
  const { position } = apron.attributes;
  position.setZ(2, depth / 2 - (bz - az) * span / (end - ax));
  bricks.add(apron, start + span / 2, 0.032, inner + depth / 2);
  const count = Math.round(span / 1.28);
  for (const d of [-1, 1]) {
    const edge = z + d * width / 2;
    for (let i = 0; i < count; i++) {
      const a = start + i * span / count, b = a + span / count;
      const strip = gap => [[a + gap, edge - 0.079], [b - gap, edge - 0.079],
        [b - gap, edge + 0.079], [a + gap, edge + 0.079]];
      mass.loft(strip(0.003), strip(0.011), 0, 0.046, roofs[2], { cap: true });
    }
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
  houseRoofs(mass, bricks, front, mid, top);
  mass.loft(gable(mid, 0.36, 0), gable(0.05, 0.36, 0), top, 11.77, masonry[0], { cap: true });
  const rake = gableRakes(mass, front, mid, mid, top, 11.77);
  rake(-0.075, 0.135, 0.48, 0.26, lintel);
  rake(0.135, 0.19, 0.54, 0.26, cornice);
  rake(0.19, 0.26, 0.58, 0.26, lintel);
  gableBrick(bricks, front, mid, mid, top, 11.77 - top, masonry[0], 0.377);
  // The blind lunette sits behind a stepped stone archivolt.
  for (const [r, d, tone] of [[1.44, 0.44, precast], [1.31, 0.5, lintel], [1.19, 0.53, cornice]]) {
    const section = i => gable(Math.max(0.01, r * Math.cos(i * Math.PI / 20)), d, 0.35);
    for (let i = 0; i < 10; i++) {
      const y = k => 8.79 + r * Math.sin(k * Math.PI / 20);
      mass.loft(section(i), section(i + 1), y(i), y(i + 1), tone);
    }
  }
  band(mid - 1.51, mid + 1.51, 8.67, 8.79, 0.52, lintel, 0.29);
  band(0, 2 * mid, top - 0.405, top - 0.22, 0.247, cornice);
  dentils(front, 0, 12.12, top - 0.35, 0.39);
  rainLeader(mass, front, 11.91, top, 0.41, bronze);
  for (const x of [mid, mid + 4.04]) cellar(front, x, 0.55, slate);
  around(mass, ring, (f, i) => {
    const w = i === 14 ? 2 * mid : f.length;
    if (i === 15) return;
    f.band(0, f.length, 0, 0.64, 0.08, roofs[1]);
    f.band(0, f.length, 4.31, 4.47, 0.19, lintel);
    // Box the front corners out to the two projecting side cornices.
    const overhang = i === 14 ? 0.43 : 0;
    f.band(-overhang, f.length + overhang, top - 0.22, top, 0.43, lintel);
    if (w < 2.9) return;
    const principal = i === 13 || i === 14;
    if (i === 13) {
      dentils(f, 0, w, top - 0.35, 0.39);
      rainLeader(mass, f, w - 0.23, top, 0.41, bronze);
    }
    const n = principal ? 3 : Math.max(1, Math.round(w / 3.94));
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w / n;
      for (const y of [1.32, 5.16]) {
        if (i === 14 && j === 0 && y < 2) continue;
        houseSash(f, x, y, y + 2.14, j);
        if (principal) flatArch(mass, f, x, y + 2.14, 0.795, 0.186);
        else f.band(x - 0.92, x + 0.92, y + 2.14, y + 2.35, 0.17, lintel);
      }
    }
  });
  houseWalk(mass, bricks, front);
  whittleSteps(mass, front, 2.02);
  band(0.89, 3.15, 0.85, 3.73, 0.13, lintel);
  panel(1.21, 2.83, 0.85, 3.46, bronze, 0.16);
  panel(1.21, 2.83, 3.04, 3.46, windows[1], 0.19);
  panelDoor(mass, front, 2.02, 0.773, 0.85, 3.04, 0.191, slate);
  for (const side of [-1, 1]) {
    const x = 2.02 + side * 1.046;
    const post = r => Array.from({ length: 16 }, (_, i) => {
      const angle = i * Math.PI / 8;
      return front.point(x + r * Math.cos(angle), 0.68 - r * Math.sin(angle));
    });
    band(x - 0.132, x + 0.132, 0.85, 0.98, 0.82, lintel, 0.54);
    mass.loft(post(0.133), post(0.115), 0.98, 1.06, cornice);
    mass.loft(post(0.115), post(0.092), 1.06, 3.53, lintel);
    mass.loft(post(0.092), post(0.146), 3.53, 3.65, cornice);
    band(x - 0.16, x + 0.16, 3.65, 3.73, 0.84, lintel, 0.52);
    for (const t of [0.16, 0.49]) {
      const u = 2.02 + side * t;
      panel(u - 0.017, u + 0.017, 3.04, 3.46, lintel, 0.218);
    }
  }
  band(0.74, 3.3, 3.73, 3.93, 0.96, cornice);
  dentils(front, 0.75, 3.29, 3.79, 1.036, 0.17);
  mass.loft(rect(0.64, 3.4, 0.94, 0), rect(1.98, 2.06, 0.94, 0), 3.93, 4.61, cornice, { cap: true });
  const hood = gableRakes(mass, front, 2.02, 1.38, 3.93, 4.61);
  hood(-0.09, 0.025, 1.06, 0.91, lintel);
  hood(0.025, 0.076, 1.09, 0, slate);
  for (const x of [0.83, 10.65]) chimney(mass, bricks, front, x, top);
}

// The district survey describes a three-storey Gothic Revival front.
// The wider faces of the two bays take paired lights, the cants just
// one. Keep the divided upper sashes in shadow behind the brick arrises.
function bayWindow(f, l, r, sill, seed, street) {
  const { band, panel } = f;
  const head = sill + 2.18, rail = sill + 1.18;
  const count = r - l > 1.6 ? 2 : 1;
  panel(l, r, sill, head, recess, -0.166);
  panel(l + 0.035, r - 0.035, sill, head, precast, -0.145);
  for (let j = 0; j < count; j++) {
    const a = l + j * (r - l) / count + 0.083, b = a + (r - l) / count - 0.166;
    const mid = (a + b) / 2;
    panel(a, b, sill + 0.062, head - 0.082, windows[(seed + j) % 3], -0.122, FRONTAGE.sky);
    panel(mid - 0.017, mid + 0.017, street ? sill + 0.062 : rail, head - 0.082, precast, -0.099);
    panel(a, b, rail + 0.46, rail + 0.496, precast, -0.098);
  }
  if (count === 2) band((l + r) / 2 - 0.055, (l + r) / 2 + 0.055, sill, head, -0.04, lintel, -0.15);
  band(l, r, rail, rail + 0.07, -0.072, precast, -0.15);
  band(l - 0.098, r + 0.098, sill - 0.135, sill, 0.132, lintel, -0.19);
  band(l - 0.07, r + 0.07, head, head + 0.21, 0.084, precast, -0.19);
  if (!street) return;
  band(l - 0.14, r + 0.14, head + 0.21, head + 0.288, 0.146, lintel);
  for (const u of [l - 0.1, r + 0.1]) band(u - 0.04, u + 0.04, head - 0.1, head + 0.21, 0.134, lintel);
}

// A low pointed opening. Sweep the stone jambs inward in horizontal
// sections, closing the spandrels behind them right back to the transom.
function westPortal(mass, f, l, r, back) {
  const { point, band, rect } = f;
  const mid = (l + r) / 2, spring = 2.54, peak = 3.52;
  const door = face(mass, point(0, back), point(f.length, back));
  door.panel(l, r, 0, peak, recess, 0.018);
  door.panel(l + 0.08, r - 0.08, 0.26, peak, windows[2], 0.042, windows[1]);
  panelDoor(mass, door, mid, 0.74, 0.1, spring, 0.086);
  door.band(l, r, spring, spring + 0.086, 0.145, precast);
  band(l, r, 0, 0.094, -0.18, cornice, back);
  band(l, r, 0, 0.046, 0.018, precast, -0.18);
  for (let i = -2; i <= 2; i++) {
    const x = mid + i * 0.38;
    door.panel(x - 0.021, x + 0.021, Math.abs(i) === 2 ? 0.1 : spring + 0.086, peak, precast, 0.077);
  }
  for (const sign of [-1, 1]) {
    const at = (a, b, out, depth) => sign < 0 ? rect(mid - b, mid - a, out, depth) : rect(mid + a, mid + b, out, depth);
    const half = (r - l) / 2 - 0.045;
    const cut = t => half * (1 - t * (0.36 + 0.64 * t));
    const jamb = t => at(cut(t), cut(t) + 0.186, 0.148, back);
    const fill = t => at(cut(t) + 0.11, half + 0.12, 0.009, back);
    mass.loft(jamb(0), jamb(0), 0, spring, precast);
    for (let j = 0; j < 8; j++) {
      const a = j / 8, b = (j + 1) / 8;
      const y = spring + (peak - spring) * a, top = spring + (peak - spring) * b;
      mass.loft(jamb(a), jamb(b), y, top, j % 2 ? lintel : precast);
      mass.loft(fill(a), fill(b), y, top, masonry[2]);
    }
  }
  mass.loft(rect(mid - 0.186, mid + 0.186, 0.148, back), rect(mid - 0.012, mid + 0.012, 0.148, 0),
    peak, peak + 0.106, lintel, { cap: true });
}

// Build one continuous backing wall. Only the openings step in, so
// even the little brick returns on either side of the door stay solid.
function westWalls(mass, bricks, ring, top) {
  const shell = [], red = masonry[2];
  // Intersect adjacent offset faces so the stone courses wrap the cants.
  const angle = ring.map(([x, z], i) => {
    const [u, v] = ring[(i + 1) % ring.length];
    return Math.atan2(v - z, u - x);
  });
  const joint = angle.map((a, i) => Math.tan((a - angle.at(i - 1)) / 2));
  around(mass, ring, (f, i) => {
    const { point, band, length: w } = f;
    const bay = (i >= 5 && i <= 7) || (i >= 11 && i <= 13);
    const entry = i === 9, street = bay || entry;
    const count = street ? 1 : w < 3 ? 0 : Math.round(w / 3.15);
    const brick = (a, b, y, h) => brickFace(bricks, point(a), point(b), h, red, y, { offset: a, rise: y });
    shell.push(ring[i]);
    let start = 0;
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * w / count;
      const half = entry ? 1.08 : bay ? (w - 0.48) / 2 : 0.632;
      const l = x - half, r = x + half, back = entry ? -1.02 : -0.19;
      shell.push(point(l), point(l, back), point(r, back), point(r));
      brick(start, l, 0, top);
      const wall = (y, h) => {
        band(l, r, y, h, 0, red, back);
        brick(l, r, y, h);
      };
      let base = 0;
      for (const sill of [1.04, 4.65, 8.27]) {
        if (entry && base === 0) {
          westPortal(mass, f, l, r, back);
          base = 3.52;
          continue;
        }
        wall(base, sill);
        if (entry) band(l, r, sill, sill + 2.18, -0.19, red, back);
        bayWindow(f, l, r, sill, i + j + Math.floor(sill), street);
        base = sill + 2.18;
      }
      wall(base, top);
      start = r;
    }
    brick(start, w, 0, top);
    const course = (y, h, d, tone, a = 0, b = w) => {
      const l = a === 0 ? -joint[i] * d : a;
      const r = b === w ? w + joint[(i + 1) % ring.length] * d : b;
      mass.block([point(l, d), point(r, d), point(b), point(a)],
        { base: y, top: h, tone, edges: false, soffit: true });
    };
    const plinth = (a, b) => {
      course(0, 0.48, 0.072, cornice, a, b);
      course(0.48, 0.58, 0.104, precast, a, b);
    };
    if (entry) {
      plinth(0, 0.52);
      plinth(w - 0.52, w);
    } else plinth(0, w);
    course(top - 0.42, top - 0.315, 0.104, precast);
    course(top - 0.19, top - 0.07, 0.19, cornice);
    course(top - 0.07, top + 0.03, 0.216, slate);
    if (w > 6) rainLeader(mass, f, 0.28, top - 0.07, 0.23, slate);
  });
  mass.block(shell, { top, tone: red, roof: slate, edges: false });
}

// The main hip follows the narrower side walls. The two projecting
// bays have their own folded roofs, tied into the hip behind the gable.
function westRoofs(mass, bricks, ring, front, top) {
  const { point, band, rect, length: w } = front;
  const mid = w / 2;
  mass.loft(rect(-3.67, 7.28, -1.86, -23.16), rect(mid - 0.08, mid + 0.08, -6.1, -18.45),
    top, 15.14, slate, { cap: true, soffit: true });
  band(mid - 0.114, mid + 0.114, 15.12, 15.23, -6.04, roofs[1], -18.51);
  for (const [i, x, left, right] of [[5, -2.26, -5.15, -0.16], [11, 5.48, 3.35, 8.14]]) {
    const foot = [...ring.slice(i, i + 4), point(right, -5.97), point(left, -5.97)];
    const [cx, cz] = point(x, -2.66);
    const cut = scale => foot.map(([u, v]) => [cx + (u - cx) * scale, cz + (v - cz) * scale]);
    const eaves = cut(1.045), crown = cut(0.22);
    mass.loft(eaves, crown, top, 14.26, slate, { cap: true, soffit: true });
    mass.loft(cut(0.24), cut(0.2), 14.26, 14.38, roofs[1], { cap: true, soffit: true });
    for (let j = 0; j < 4; j++) {
      const seam = ([u, v]) => [[u + 0.043, v], [u, v + 0.043], [u - 0.043, v], [u, v - 0.043]];
      mass.loft(seam(eaves[j]), seam(crown[j]), top, 14.26, roofs[1]);
    }
  }
  mass.loft(rect(0, w, 0, -5.38), rect(mid - 0.015, mid + 0.015, 0, -5.38),
    top, top + 2.2, slate, { cap: true });
  gableBrick(bricks, front, mid, mid, top, 2.2, masonry[2], 0.017);
  const rake = gableRakes(mass, front, mid, mid, top, top + 2.2);
  rake(-0.11, 0.08, 0.175, -0.23, precast);
  rake(0.08, 0.16, 0.21, -0.26, lintel);
  roundel(mass, front, mid, top + 0.764, 0.515, 0.075, precast);
  roundel(mass, front, mid, top + 0.764, 0.397, 0.09, recess);
  for (let i = -2; i <= 2; i++) {
    const y = top + 0.764 + i * 0.126, r = Math.sqrt(0.38 ** 2 - (i * 0.126) ** 2);
    band(mid - r, mid + r, y - 0.025, y + 0.025, 0.128, roofs[1], 0.09);
  }

  // Follow the staggered outline of the low rear wing with a capped
  // parapet. Stop where the pitched roof meets it.
  const wing = [...ring.slice(18), ring[0], ring[1]];
  mass.block(wing, { base: top, top: top + 0.04, tone: slate, roof: roofs[1], edges: false });
  for (let i = 1; i < wing.length; i++) {
    const f = face(mass, wing[i - 1], wing[i]);
    f.band(0, f.length, top, top + 0.41, 0, masonry[2], -0.235);
    f.band(-0.035, f.length + 0.035, top + 0.41, top + 0.5, 0.05, cornice, -0.285);
  }
}

function westWalk(mass, front) {
  // Cut the north curb short of the drive and the crossing at Duke.
  const road = plan.roads.find(r => r.id === 1061019846);
  const bend = road.pts.filter(([x]) => x < -362 && x > -395);
  const stops = bend.map(([x, z], i) => {
    const [u, v] = bend[i ? i - 1 : 1];
    const end = Math.max(-393.95, Math.min(-366.5, x));
    return d => [end, z + (end - x) * (v - z) / (u - x) - road.width / 2 - d];
  });
  sidewalkCurb(mass, stops, 0.29);
  for (let i = 1; i < stops.length; i++) gutter(mass, stops[i - 1], stops[i], true);

  const { pts: [[ax, az], [bx, bz]], width } = plan.paths.find(p => p.id === 400685155);
  const edge = t => {
    const [x] = front.point(t);
    return [x, az + (x - ax) * (bz - az) / (bx - ax) - width / 2];
  };
  for (let i = 0; i < 4; i++) {
    const l = i * front.length / 4, r = (i + 1) * front.length / 4;
    const slab = gap => [edge(l + gap), edge(r - gap), front.point(r - gap), front.point(l + gap)];
    mass.loft(slab(0.002), slab(0.011), 0, 0.015, i % 2 ? cornice : roofs[2], { cap: true });
  }
}

export function westOffices(mass, bricks, { ring }) {
  const front = face(mass, ring[9], ring[10]), top = 11.65;
  westWalls(mass, bricks, ring, top);
  westRoofs(mass, bricks, ring, front, top);
  westWalk(mass, front);
}

// The district nomination describes a three-bay brick front with
// paired brackets, a square cupola and open galleries on the ell.
// https://www.dhr.virginia.gov/historic-registers/122-0060/
function bracketCornice(f, top) {
  const { length, band } = f;
  band(-0.14, length + 0.14, top - 0.67, top - 0.54, 0.172, cornice);
  band(0, length, top - 0.54, top - 0.21, 0.083, precast);
  band(-0.35, length + 0.35, top - 0.21, top - 0.1, 0.35, cornice);
  band(-0.41, length + 0.41, top - 0.1, top, 0.41, lintel);
  const n = Math.round(length / 1.63);
  for (let j = 0; j < n; j++) {
    for (const dx of [-0.103, 0.103]) {
      const x = (j + 0.5) * length / n + dx;
      band(x - 0.051, x + 0.051, top - 0.55, top - 0.35, 0.191, lintel, 0.076);
      band(x - 0.051, x + 0.051, top - 0.35, top - 0.21, 0.312, lintel, 0.076);
    }
  }
}

function cupola(mass, shingles, front) {
  const square = half => front.rect(5.29 - half, 5.29 + half, -5.78 + half, -5.78 - half);
  const lantern = square(1.36);
  mass.block(lantern, { base: 13.04, top: 15.51, tone: cornice, edges: false });
  around(mass, lantern, f => {
    f.band(-0.12, 2.84, 13.61, 13.79, 0.12, lintel);
    for (const x of [0.8, 1.92]) {
      f.band(x - 0.51, x + 0.51, 13.79, 15.16, 0.076, lintel);
      f.panel(x - 0.425, x + 0.425, 13.88, 15.06, windows[2], 0.095, FRONTAGE.sky);
      f.band(x - 0.025, x + 0.025, 13.88, 15.06, 0.127, lintel);
      f.band(x - 0.425, x + 0.425, 14.46, 14.51, 0.127, lintel);
    }
    f.band(-0.25, 2.97, 15.26, 15.42, 0.25, lintel);
    f.band(-0.34, 3.06, 15.42, 15.51, 0.34, cornice);
  });
  const foot = square(1.76), cap = square(0.14);
  mass.loft(foot, cap, 15.51, 16.32, slate, { cap: true, soffit: true });
  shingleHip(shingles, foot, cap, 15.51, 16.32);
}

// The Duke path passes close to the foundation. Set the entrance
// back under the upper wall and keep the columns behind its face.
function dukePorch(mass, f) {
  const { point, rect, band } = f;
  const rear = face(mass, point(0.17, -2.04), point(3.23, -2.04));
  rear.band(0.42, 2.64, 0.69, 3.76, 0.077, lintel);
  rear.panel(0.66, 2.4, 0.73, 3.55, slate, 0.094);
  rear.panel(0.73, 2.33, 3.07, 3.49, windows[1], 0.112, FRONTAGE.sky);
  panelDoor(mass, rear, 1.53, 0.641, 0.71, 2.98, 0.148);
  for (let i = 0; i < 4; i++) {
    const d = 0.14 - i * 0.262;
    band(0.17, 3.23, i * 0.18, (i + 1) * 0.18, d, cornice, -2.04);
  }
  for (const x of [0.47, 2.93]) {
    const shaft = r => Array.from({ length: 12 }, (_, i) =>
      point(x + r * Math.cos(i * Math.PI / 6), -0.16 - r * Math.sin(i * Math.PI / 6)));
    mass.block(rect(x - 0.209, x + 0.209, 0.064, -0.38), { top: 0.85, tone: precast, edges: false });
    mass.loft(shaft(0.203), shaft(0.159), 0.85, 0.94, cornice);
    mass.loft(shaft(0.159), shaft(0.122), 0.94, 3.59, lintel);
    mass.loft(shaft(0.122), shaft(0.211), 3.59, 3.72, cornice);
    for (const side of [-1, 1]) roundel(mass, f, x + side * 0.17, 3.712, 0.094, 0.067, lintel);
    band(x - 0.25, x + 0.25, 3.76, 3.87, 0.09, lintel, -0.41);
  }
  band(0, 3.41, 3.87, 4.09, 0.18, precast, -2.04);
  band(-0.09, 3.5, 4.09, 4.21, 0.32, lintel, -0.14);
}

export function glissonHouse(mass, bricks, shingles, { ring: p }) {
  const front = face(mass, p[13], p[0]);
  const { rect, point, band } = front;
  const top = 11.86, tone = masonry[0];
  const main = [p[13], ...p.slice(0, 6), p[12]];
  const entry = [point(0.17), point(0.17, -2.04), point(3.23, -2.04), point(3.23)];
  mass.block([p[13], ...entry, ...main.slice(1)], { top, tone, edges: false });
  band(0.17, 3.23, 4.09, top, 0, tone, -2.04);
  dukePorch(mass, front);
  around(mass, main, (f, i) => {
    if (i === 6) {
      brickFace(bricks, p[5], p[12], top, tone, 8.21, { rise: 8.21 });
      bracketCornice(f, top);
      for (const x of [2.31, 9.03]) houseSash(f, x, 9.51, 11.03, 1);
      return;
    }
    const w = f.length;
    if (i === 0) {
      brickFace(bricks, point(0), point(w), top, tone, 4.09, { rise: 4.09 });
      brickFace(bricks, point(3.23), point(w), 4.09, tone, 0, { offset: 3.23 });
    } else brickFace(bricks, f.point(0), f.point(w), top, tone);
    bracketCornice(f, top);
    if (i === 4 || i === 2) return;
    const count = i === 0 || i === 7 ? 3 : i === 3 ? 2 : 1;
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * w / count;
      for (const y of [1.03, 4.96, 8.83]) {
        if (i === 0 && !j && y < 4) continue;
        const head = y + (y > 8 ? 1.79 : 2.28);
        houseSash(f, x, y, head, j);
        flatArch(mass, f, x, head, 0.81, 0.155);
      }
    }
  });

  // Carry the narrow hip down the rear wing. The projecting garden
  // bay has a separate cap tucked into the main roof below the lantern.
  const hip = (foot, ridge, y, h) => {
    mass.loft(foot, ridge, y, h, slate, { cap: true, soffit: true });
    shingleHip(shingles, foot, ridge, y, h);
  };
  hip(rect(-0.48, 10.03, 0.46, -11.86), rect(3.63, 6.96, -4.12, -7.45), top, 13.58);
  hip(rect(9.42, 12.25, -3.12, -11.92), rect(9.44, 9.58, -5.84, -9.34), top, 12.62);
  hip(rect(9.02, 13.53, -2.92, -8.46), rect(9.06, 10.87, -5.16, -6.19), top, 12.96);
  cupola(mass, shingles, front);

  const gallery = face(mass, p[6], p[7]);
  const ell = [p[12], gallery.point(0, -2.5), p[8], p[9], p[10], p[11]];
  brickBlock(mass, bricks, ell, 8.21, masonry[2]);
  around(mass, ell, (f, i) => {
    if (i < 2 || i === 5) return;
    const count = Math.round(f.length / 3.21);
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * f.length / count;
      for (const y of [1.18, 5.03]) houseSash(f, x, y, y + 2.16, j % 3);
    }
    f.band(-0.27, f.length + 0.27, 8, 8.21, 0.27, lintel);
  });
  gardenPorch(mass, gallery, 0.19, gallery.length - 0.19, 2.5, 8.21, 2);
  hip(rect(-0.88, 9.12, -10.84, -22.91), rect(4.01, 4.21, -11.36, -18.23), 8.21, 10.44);
  hip(rect(8.31, 11.58, -11.47, -16.43), rect(8.31, 8.39, -11.59, -16.31), 8.21, 9.28);
}
