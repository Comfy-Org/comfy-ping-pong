import * as THREE from 'three';
import { Parts } from './parts.js';
import { FRONTAGE as tones, lettering } from '../materials.js';
import { within } from '../plan.js';

/** The first several blocks of each approach, out to Granby and the green. */
export function facesPlaza({ box, area, kind, top, base }) {
  return box.minX < 385 && box.maxX > -415 && box.minZ < 440 && box.maxZ > -355 &&
    area > 75 && top >= 5 && !base && kind !== 'roof';
}

const granby = ({ box }) => box.minX < -145 && box.maxX > -195 && box.maxZ > 70 && box.minZ < 420;
export function wallTones(b, fallback) {
  if (granby(b) && b.use !== 'parking') return tones.masonry;
  if (b.kind === 'apartments' || b.kind === 'residential' || (b.kind === 'commercial' && b.area < 900)) return tones.brick;
  return fallback;
}

/** Find space for a raised mechanical room inside a real roof, even on
 * L-shaped buildings. Check the perimeter as well as the centre. */
function roofHouse(mass, { ring, holes, box, area, top, id, use }) {
  if (use === 'parking' || area < 450 || top < 9) return;
  const scale = Math.min(1, Math.sqrt(area) / 58);
  const w = scale * (9 + id % 9), d = scale * (6 + id % 5);
  const h = top > 40 ? 3.5 : 1.2 + (id % 4) * 0.35;
  for (const [u, v] of [[0.5, 0.5], [0.3, 0.3], [0.7, 0.7], [0.3, 0.7], [0.7, 0.3]]) {
    const x = box.minX + (box.maxX - box.minX) * u, z = box.minZ + (box.maxZ - box.minZ) * v;
    if (![-1, 0, 1].every((i) => [-1, 0, 1].every((j) => within(ring, x + (w / 2 + 1) * i, z + (d / 2 + 1) * j, holes)))) continue;
    const rect = (a, b) => [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]];
    mass.block(rect(w / 2, d / 2), { base: top, top: top + h, tone: tones.cornice, roof: tones.roofs[1] });
    mass.block(rect(w * 0.42, d * 0.39), { base: top + h, top: top + h + 0.45, tone: tones.recess });
    mass.block(rect(w * 0.46, d * 0.43), { base: top + h + 0.45, top: top + h + 0.68, tone: tones.lintel, edges: false });
    break;
  }
}

/** The edge frame measures metres along and out from a building. Projecting
 * sills, piers, cornices and canopies stay in the same mesh as the blocks. */
function edge(mass, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  const point = (t, out = 0) => [a[0] + (t * dx + out * dz) / length, a[1] + (t * dz - out * dx) / length];
  const band = (start, end, base, top, depth, tone, back = 0) => {
    const outline = [point(start, depth), point(end, depth), point(end, back), point(start, back)];
    mass.block(outline, { base, top, tone, edges: false, soffit: true });
  };
  return { point, band, length, nx: dz / length };
}

export function addFrontage(mass, building) {
  const { ring, id, top, use, kind } = building;
  let sign;
  const garage = use === 'parking';
  const flats = kind === 'apartments' || kind === 'residential';
  const tower = top > 40;
  const civic = use === 'post_office';
  const row = granby(building);
  const floors = Math.max(1, Math.round((top - 0.9) / (garage || flats ? 3.15 : 4)));
  const storey = (top - 0.9) / floors;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const { point, band, length, nx } = edge(mass, a, b);
    if (length < 0.1) continue;
    const shop = row && Math.abs(nx) > 0.87 && Math.abs(a[0] + 169) < 15 && !garage;
    const marquee = shop && id === 407402098;
    const feature = shop || tower || civic;
    if (length >= 3) {
      band(0, length, top - 0.42, top + (shop ? 0.82 : 0.32), feature ? 0.38 : 0.18, tones.cornice, -0.26);
      if (feature) band(0, length, top - 0.7, top - 0.43, 0.54, tones.lintel);
    }
    if (length < 3.6) continue;
    const bays = Math.max(1, Math.round(length / (garage ? 8 : flats || shop ? 3.4 : 4.2)));
    const pitch = length / bays;
    const inset = garage ? 0.05 : flats || shop ? 0.24 : tower ? 0.035 : 0.13;
    mass.panel(a, b, 0, 0.52, tones.cornice, 0.05);
    if (shop || civic || tower) {
      band(0, length, storey - 0.14, storey + 0.15, 0.45, tones.lintel);
      if (shop) {
        const color = tones.awnings[id % tones.awnings.length];
        band(0.25, length - 0.25, storey - 0.83, storey - 0.3, marquee ? 3.1 : 1.26, color);
        if (marquee) {
          band(0.25, length - 0.25, storey - 0.3, storey + 1, 3, tones.lintel);
          band(0.18, length - 0.18, storey + 1, storey + 1.24, 3.16, color);
          const middle = length / 2;
          band(middle - 1, middle + 1, storey + 1.24, top + 3.4, 2.5, color);
          const blade = new Parts(), turn = -Math.atan2(b[1] - a[1], b[0] - a[0]);
          for (const side of [-1, 1]) {
            const [x, z] = point(middle + side * 1.04, 1.25);
            blade.add(new THREE.PlaneGeometry(1.76, top - storey + 1), x, (top + storey + 4.64) / 2, z, turn + side * Math.PI / 2);
          }
          sign = blade.mesh(lettering('GRANBY'), 'Granby Theater blade');
        }
      }
    }
    for (let j = 0; j < bays; j++) {
      const start = j * pitch, end = start + pitch;
      if (feature && j && (!civic || j % 2 === 0)) {
        const width = tower ? 0.13 : 0.22;
        band(start - width, start + width, 0, top - 0.68, tower ? 0.44 : 0.32, tones.lintel);
      }
      for (let k = 0; k < floors; k++) {
        const ground = k === 0 && !garage;
        const margin = pitch * (ground ? 0.08 : inset);
        const left = point(start + margin), right = point(end - margin);
        const sill = storey * (k + (ground ? 0.045 : tower ? 0.18 : 0.27));
        const head = storey * (k + (tower ? 0.92 : 0.86));
        const shade = tones.windows[(id + 7 * i + 3 * j + Math.floor(k / 3)) % tones.windows.length];
        mass.panel(left, right, sill, head, tones.recess, 0.075, garage ? tones.recess : tower ? tones.sky : shade);
        if (garage) continue;
        if (ground || shop) {
          const mid = start + pitch / 2;
          mass.panel(point(mid - 0.06), point(mid + 0.06), sill, head, tones.cornice, 0.12);
          mass.panel(left, right, head - 0.55, head - 0.42, shop && ground ? tones.shop : tones.recess, 0.115);
          if (shop && !ground) band(start + margin - 0.12, end - margin + 0.12, sill - 0.2, sill, 0.27, tones.lintel);
        }
      }
    }
    if (tower || civic) {
      const span = Math.min(11, length * 0.6);
      band((length - span) / 2, (length + span) / 2, storey - 0.56, storey - 0.14, 2.85, tones.recess);
    }
  }

  // Charlotte Street's bank has a two-stage crown above the vertical fins.
  if (use === 'bank' && tower && ring.length === 4) {
    const cx = ring.reduce((v, p) => v + p[0] / 4, 0);
    const cz = ring.reduce((v, p) => v + p[1] / 4, 0);
    const inset = (scale) => ring.map(([x, z]) => [cx + (x - cx) * scale, cz + (z - cz) * scale]);
    mass.block(inset(0.93), { base: top, top: top + 1.5, tone: tones.recess, roof: tones.roofs[1] });
    mass.block(inset(0.67), { base: top + 1.5, top: top + 5.4, tone: tones.cornice });
    mass.block(inset(0.65), { base: top + 5.4, top: top + 6.6, tone: tones.recess });
    mass.block(inset(0.68), { base: top + 6.6, top: top + 7, tone: tones.lintel });
  } else roofHouse(mass, building);
  return sign;
}

/** The long open shelter by St. Paul's. Place two rows of three supports
 * along its own skewed footprint and keep the way through clear. */
export function supportRoof(mass, ring, height) {
  const [a, b, c, d] = ring;
  const lerp = (a, b, t) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
  const pillars = [];
  for (const u of [0.09, 0.5, 0.91]) {
    for (const v of [0.16, 0.84]) {
      const [x, z] = lerp(lerp(a, b, u), lerp(d, c, u), v);
      const r = 0.32;
      const square = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
      mass.block(square, { top: height, tone: tones.cornice, edges: false });
      pillars.push({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r, name: 'wall' });
    }
  }
  return pillars;
}
