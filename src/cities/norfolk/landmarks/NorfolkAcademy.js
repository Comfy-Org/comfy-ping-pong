import * as THREE from 'three';
import { FRONTAGE, hedge, planting } from '../materials.js';
import { curb, sidewalkCurb } from '../PlazaApproach.js';
import { around, brickFace, sash } from './StreetFront.js';

export const academyId = 407402140;
const { lintel, cornice, precast, slate, bronze, recess, windows, exchangeStone } = FRONTAGE;
const steps = 7, rise = 0.15, tread = 0.32, floor = steps * rise;
const deck = 15.75, foot = deck + steps * tread, span = 5.66;

const rect = (x, z, a, b) => [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]];

// Old Norfolk Academy, Virginia DHR 122-0018. Eight bays between
// pilasters on Charlotte, with blind panels between the two sashes.
function sideWall(f, glass) {
  const { band, panel, length } = f;
  const pitch = (length - 0.76) / 8;
  band(0, length, floor, 1.46, 0.14, precast);
  for (let i = 0; i <= 8; i++) {
    const p = 0.38 + i * pitch;
    band(p - 0.38, p + 0.38, floor, 8.18, 0.36, lintel);
    band(p - 0.44, p + 0.44, 8.04, 8.17, 0.44, precast);
    band(p - 0.49, p + 0.49, 8.17, 8.36, 0.51, lintel);
    if (i === 8) break;
    const u = p + pitch / 2;
    for (const [bottom, top] of [[1.93, 4.32], [6.07, 7.65]]) {
      sash(glass, f, u, 1.04, bottom, top, i);
      band(u - 0.66, u + 0.66, bottom - 0.16, bottom - 0.057, 0.23, lintel);
      for (const j of [-1, 1]) {
        const t = u + j * 0.62;
        band(t - 0.06, t + 0.06, bottom - 0.06, top + 0.12, 0.16, lintel);
      }
    }
    panel(u - 0.61, u + 0.61, 4.66, 5.62, cornice, 0.05);
    panel(u - 0.55, u + 0.55, 4.69, 5.55, lintel, 0.073, precast);
  }
}

function entrance({ length, band, panel, point }, glass) {
  const c = length / 2;
  panel(c - 1.3, c + 1.3, floor, 6.91, recess, 0.047);
  for (const j of [-1, 1]) {
    const p = c + j * 1.41;
    band(p - 0.13, p + 0.13, floor, 6.91, 0.23, lintel);
    const u = c + j * 0.61;
    band(u - 0.595, u + 0.595, floor, 3.8, 0.12, bronze);
    panel(u - 0.45, u + 0.45, 1.28, 2.04, recess, 0.139, bronze);
    glass.panel(point(u - 0.45), point(u + 0.45), 2.23, 3.62, windows[2], 0.15, windows[3]);
  }
  band(c - 1.6, c + 1.6, 6.91, 7.12, 0.34, lintel);
  band(c - 1.33, c + 1.33, 3.8, 4, 0.22, cornice);
  panel(c - 1.19, c + 1.19, 4.12, 6.81, precast, 0.084, cornice);
}

// Deep horizontal cornices and separate sloping rakes cast a shadow
// back onto the inset triangular field at each end of the slate roof.
function pediments(mass, x, z, ridge) {
  for (const [a, b, base, top, tone] of [
    [15.65, 7.04, 8.36, 8.97, lintel], [15.78, 7.17, 8.97, 9.11, precast],
    [15.68, 7.07, 9.11, 9.79, lintel], [15.86, 7.25, 9.79, 9.91, cornice],
    [16.05, 7.44, 9.91, 10.1, lintel],
  ]) mass.block(rect(x, z, a, b), { base, top, tone, soffit: true, edges: false });
  mass.loft(rect(x, z, 15.74, 7.4), rect(x, z, 15.74, 0.025), 10.1, ridge - 0.2, lintel, { cap: true });
  for (const j of [-1, 1]) {
    const slope = (a, b, h, tone) => {
      mass.loft(rect(x, z + j * 7.42, a, b), rect(x, z, a, b),
        h, ridge + h - 10.1, tone, { cap: true, soffit: true });
    };
    slope(15.95, 0.46, 9.9, precast);
    slope(16.06, 0.32, 10, lintel);
    slope(15.97, 0.12, 10.1, slate);
  }
}

// The survey includes the porticoes. Leave both of them open, with a
// wall only behind the colonnade and along the two raised side edges.
export function buildAcademy(mass, { box, top }, { stone, formwork }, glass, shadows, street) {
  const x = (box.minX + box.maxX) / 2, z = (box.minZ + box.maxZ) / 2;
  const colliders = [];
  const wall = (u, v, a, b) => colliders.push({ name: 'wall', minX: u - a, maxX: u + a, minZ: v - b, maxZ: v + b });
  const slab = (u, v, a, b, base, top, tone) =>
    mass.block(rect(u, v, a, b), { base, top, tone, edges: false });
  slab(x, z, deck, 7.14, 0, floor - 0.17, cornice);
  slab(x, z, deck, 7.2, floor - 0.17, floor, lintel);
  shadows.pad(x, street, z, deck * 2, 14.28, 0, 2.3);
  const core = rect(x, z, 12.3, 6.68);
  mass.block(core, { base: floor, top: 8.36, tone: lintel, edges: false });
  wall(x, z, 12.53, 7.04);
  around(mass, core, (f, i) => {
    brickFace(formwork, f.point(0), f.point(f.length), 8.36, exchangeStone, floor, { scale: 0.68 });
    if (i % 2) entrance(f, glass);
    else sideWall(f, glass);
  });
  pediments(mass, x, z, top);

  // Low planted terraces step down from the plinth to the two lawns.
  // Stop at the ends of the cheek walls, clear of the axial walks.
  const green = planting().color, leaves = hedge().color;
  for (const sign of [-1, 1]) {
    const bed = z + sign * 8.47;
    slab(x, bed, foot, 1.32, 0, 0.47, precast);
    slab(x, bed, foot + 0.04, 1.36, 0.47, 0.59, lintel);
    slab(x, bed, foot - 0.23, 1.1, 0.59, 0.62, green);
    wall(x, bed, foot, 1.32);
    shadows.pad(x, street, bed, 2 * foot, 2.64, 0, 1.12, 0.4);
    for (let j = -9; j <= 9; j++) {
      const h = 1.23 + 0.12 * Math.cos(j * 1.72) + (Math.abs(j) === 8 ? 0.38 : 0);
      const crown = r => Array.from({ length: 9 }, (_, k) => {
        const a = k * 2 * Math.PI / 9 + j;
        return [x + j * 1.84 + 1.14 * r * Math.cos(a), bed + 0.94 * r * Math.sin(a)];
      });
      mass.loft(crown(0.92), crown(1), 0.62, 0.91, green);
      mass.loft(crown(1), crown(0.61), 0.91, h, leaves, { cap: true });
    }

    const u = x + sign * 15;
    for (let i = 0; i < 6; i++) {
      const v = z + (i - 2.5) * 2.54;
      const drum = (low, high, r, s) =>
        stone.add(new THREE.CylinderGeometry(s, r, high - low, 28), u, (low + high) / 2, v);
      drum(floor, 7.85, 0.6, 0.49);
      drum(7.85, 7.94, 0.54, 0.54);
      drum(7.94, 8.14, 0.51, 0.66);
      slab(u, v, 0.69, 0.69, 8.14, 8.36, lintel);
      shadows.disc(u, street + floor, v, 0.56, 0.48, 0.47);
      wall(u, v, 0.55, 0.55);
    }
    const mid = x + sign * (deck + foot) / 2;
    for (let i = 0; i < steps; i++) {
      const h = (steps - i) * rise;
      const t = x + sign * (deck + (i + 0.5) * tread);
      slab(t, z, tread / 2, span, 0, h - 0.05, cornice);
      slab(t, z, tread / 2, span, h - 0.05, h, lintel);
    }
    shadows.pad(mid, street, z, foot - deck, span * 2, 0, 0.76, 0.34);
    for (const side of [-1, 1]) {
      const v = z + side * (span + 0.74);
      slab(mid, v, (foot - deck) / 2, 0.74, 0, floor, precast);
      slab(mid, v, (foot - deck) / 2 + 0.05, 0.79, floor, floor + 0.12, lintel);
      wall(mid, v, (foot - deck) / 2, 0.74);
      wall(x + sign * 14, z + side * 7.07, 1.75, 0.12);
    }
  }
  function groundAt(px, pz) {
    const d = Math.abs(px - x), w = Math.abs(pz - z);
    if (d <= deck && w <= 7.2) return street + floor;
    if (d < foot && w <= span) return street + Math.ceil((foot - d) / tread) * rise;
    return 0;
  }
  return { groundAt, colliders };
}

// Turn the south gutter of East Charlotte towards St Paul's. Leave the
// crossing at Bank and the diagonal across the boulevard at grade.
export function academyGround({ brick, walks, grass }, kerbs, asphalt, mass, corner) {
  // Bow the gutter outward at the glazed stair to leave the full
  // width of the Charlotte flags clear on the way to the garden.
  const edge = [corner, [115, 120.05], [141, 120.44], [150, 120.05],
    [156, 119.4], [162.6, 118.17], [167, 116.83], [171.2, 115.42], [177, 112.76], [182.4, 109.96]];
  const frontage = edge.slice(0, 3);
  kerbs.ribbon(frontage, 0.68, false);
  sidewalkCurb(mass, frontage.map(([x, z]) => d => [x, z - 0.15 + d]), 0.3, false, false);
  curb(edge.slice(2), kerbs, mass);
  asphalt.shape([...edge, [181.3, 108.1], [169.1, 114.51], [162, 116.76], [150, 118.5], [90.14, 118.6]]);
  walks.shape([...edge.map(([u, v]) => [u, v + 0.14]), [183, 111.89], [172.9, 117.4],
    [160.5, 121], [147, 122.4], [115, 123.07], [90.14, 123.28]]);

  // A brick court at each portico. The two walks around the block run
  // uninterrupted between the lawns and meet the flared stair landings.
  brick.shape([[116, 122], [152, 121], [169, 116.7], [189, 107.6], [204, 121],
    [225, 149], [201, 166], [116, 165.9]]);
  grass.shape([[117, 124.6], [147, 124.03], [161, 122.63], [173.6, 118.69],
    [190, 110.45], [193, 111.42], [200.36, 120.62], [190.21, 128.73], [117, 129.84]]);
  grass.shape([[189, 133.27], [192, 133.23], [203.1, 124.63], [219.4, 144.52],
    [218.22, 145.84], [190.3, 145.1], [189, 143.8]]);
  grass.shape([[189.22, 151.38], [190.49, 150.08], [218.4, 150.69], [199, 163.1], [189.25, 162.88]]);
  grass.shape([[142, 133], [184.42, 132.57], [184.42, 139.1], [181.9, 141.62],
    [178.2, 141.62], [175.85, 139.29], [146.14, 139.29], [143.91, 141.52], [142, 141.52]]);
  grass.shape([[141.3, 153.73], [143.97, 153.73], [146.2, 156], [175.8, 156],
    [178.13, 153.73], [182, 153.73], [184.61, 156.34], [184.61, 162.96], [141.3, 162.5]]);
  // Close the gaps between the mapped path ends and the landings.
  // At the boulevard the pavement passes south of the existing tree.
  walks.ribbon([[210.15, 148.05], [226.1, 148.4]], 2.4, false);
  walks.ribbon([[141.34, 147.33], [142.6, 147.72]], 2.4, false);
  for (const [u, sign] of [[143, -1], [179, 1]]) {
    walks.ribbon([[u, 147.72], [u + sign * 1.34, 147.72]], span * 2, false);
  }
}
