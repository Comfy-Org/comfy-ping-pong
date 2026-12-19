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

/** 440 Monticello. The long stone base, recessed curtain wall and taller
 * end facing Monticello share one skewed footprint at Charlotte Street. */
export function addMonticelloTower(mass, { ring, top }) {
  const [ne, se, sw, nw] = ring;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const at = (u, v) => mix(mix(nw, ne, u), mix(sw, se, u), v);
  function wing(left, back, right, front, base, height, floors, glass) {
    const outline = [at(left, back), at(right, back), at(right, front), at(left, front)];
    const storey = (height - base - 0.9) / floors;
    mass.block(outline, { base, top: height, tone: glass ? tones.recess : tones.cornice, roof: tones.roofs[1] });
    for (let i = 0; i < 4; i++) {
      const { point, band, length } = edge(mass, outline[i], outline[(i + 1) % 4]);
      const bays = Math.round(length / (glass ? 2.4 : 4.9));
      const pitch = length / bays;
      for (let j = 0; j < bays; j++) {
        const x = j * pitch;
        const half = glass ? 0.065 : 0.42;
        band(x - half, x + half, base, height - 0.6, glass ? 0.32 : 0.5, glass ? tones.windows[1] : tones.lintel);
        for (let k = 0; k < floors; k++) {
          const y = base + k * storey;
          const a = point(x + half), b = point(x + pitch - half);
          mass.panel(a, b, y + (glass ? 0.19 : 0.52), y + storey, tones.recess, 0.08, glass ? tones.sky : tones.windows[1]);
          if (!glass) {
            const mid = x + pitch / 2;
            mass.panel(point(mid - 0.07), point(mid + 0.07), y, y + storey, tones.recess, 0.14);
            mass.panel(a, b, y + 0.39, y + 0.53, tones.shop, 0.13);
          }
        }
      }
      if (!base && (i === 0 || i === 3)) {
        // The Charlotte and Monticello entrances sit below projecting hoods.
        const mid = pitch * Math.floor(bays / 2);
        band(mid - pitch, mid + pitch, storey - 0.23, storey + 0.08, 2.8, tones.recess);
        band(mid - pitch, mid + pitch, storey + 0.08, storey + 0.22, 2.95, tones.lintel);
        for (const side of [-1, 1]) {
          const centre = mid + side * pitch / 2;
          const a = point(centre - 1.32), b = point(centre + 1.32);
          mass.panel(a, b, 0, 3, tones.windows[0], 0.25, tones.sky);
          mass.panel(a, b, 2.5, 2.64, tones.recess, 0.28);
          mass.panel(point(centre - 0.07), point(centre + 0.07), 0, 2.5, tones.recess, 0.28);
        }
      }
      band(-0.4, length + 0.4, height - 0.91, height - 0.5, 0.56, tones.recess);
      band(-1, length + 1, height - 0.5, height, 1.15, tones.lintel);
    }
  }
  const ledge = top * 0.56;
  wing(0, 0, 1, 1, 0, ledge, 10, false);
  wing(0.24, 0.12, 0.92, 0.85, ledge, top - 6, 6, true);
  wing(0.01, 0.23, 0.24, 0.8, ledge, top - 4.8, 7, false);
  wing(0.015, 0.235, 0.235, 0.795, top - 4.8, top, 1, true);
}

/** At the edge of the map, a few courses of windows and a roof cap
 * are enough to carry the street wall through to the horizon. */
export function distantFront(mass, { ring, id, top }) {
  const rows = Math.max(1, Math.floor(top / 3.35)), dy = top / rows;
  for (let i = 0; i < ring.length; i++) {
    const { length, point } = edge(mass, ring[i], ring[(i + 1) % ring.length]);
    if (length < 4) continue;
    const bays = Math.round(length / 5.5);
    const pitch = length / bays;
    const inset = Math.min(1, pitch * 0.22);
    for (let j = 0; j < bays; j++) {
      const a = point(j * pitch + inset), b = point((j + 1) * pitch - inset);
      for (let k = 0; k < rows; k++) {
        mass.panel(a, b, dy * (k + 0.25), dy * (k + 0.76), tones.recess, 0.14, tones.windows[(j + id) % 4]);
      }
    }
  }
}

// Monticello Station's pale upper floor and red-brick middle storeys
// step back behind bay windows, projecting balconies and a corner lantern.
function station(mass, { ring, top }) {
  for (let i = 0; i < ring.length; i++) {
    const { length, band, point } = edge(mass, ring[i], ring[(i + 1) % ring.length]);
    if (length < 9) continue;
    const count = Math.max(2, Math.round(length / 7));
    const span = length / count;
    const dy = (top - 4.6) / 5;
    band(0, length, 0, 4.6, 0.16, tones.cornice);
    band(0, length, 4.3, 4.7, 0.64, tones.lintel);
    band(0, length, top - dy - 0.36, top, 0.24, tones.lintel);
    band(0, length, top - 0.24, top + 0.48, 0.62, tones.cornice, -0.35);
    for (let j = 0; j < count; j++) {
      const u = j * span, mid = u + span / 2;
      const porch = j % 3 === 1;
      const a = point(u + 0.46), b = point(u + span - 0.46);
      mass.panel(a, b, 0.22, 4.18, tones.recess, 0.21, tones.windows[3]);
      band(u, u + span, 3.52, 3.85, 1.42, tones.awnings[2]);
      band(u - 0.37, u + 0.37, 0, top - dy, 0.51, tones.lintel);
      if (!porch) band(u + 0.38, u + span - 0.38, 4.7, top - dy, 0.28, tones.masonry[2]);
      for (let k = 0; k < 5; k++) {
        const y = 4.6 + k * dy;
        for (const side of [-1, 1]) {
          const cx = mid + side * span * 0.185;
          const w = span * 0.135;
          mass.panel(point(cx - w), point(cx + w), y + 0.59, y + dy - 0.57, tones.recess, 0.33, tones.sky);
          mass.panel(point(cx - w), point(cx + w), y + 1.61, y + 1.71, tones.lintel, 0.37);
        }
        if (porch && k < 4) {
          band(u + 0.3, u + span - 0.3, y, y + 0.23, 1.58, tones.lintel);
          band(u + 0.3, u + span - 0.3, y + 0.26, y + 1.19, 1.48, tones.cornice, 1.28);
        }
      }
    }
  }
  const x = -61.9, z = 260.1;
  const tower = (r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
  mass.block(tower(3.75), { base: top, top: top + 6.2, tone: tones.cornice });
  mass.block(tower(4.32), { base: top + 6.2, top: top + 6.8, tone: tones.lintel, soffit: true });
  const loop = tower(3.75);
  for (let j = 0; j < 4; j++) {
    const { point } = edge(mass, loop[j], loop[(j + 1) % 4]);
    for (let i = 0; i < 3; i++) mass.panel(point(i * 2 + 0.87), point(i * 2 + 2.6), top + 0.85, top + 5.77, tones.recess, 0.08, tones.sky);
  }
}

export function addFrontage(mass, building) {
  const { ring, id, top, use, kind } = building;
  if (id === 6108879) {
    station(mass, building);
    return;
  }
  let sign;
  const garage = use === 'parking';
  const flats = kind === 'apartments' || kind === 'residential';
  const hotel = id === 407402442;
  const tower = top > 40 && !hotel;
  const civic = use === 'post_office';
  const row = granby(building);
  const floors = Math.max(1, Math.round((top - 0.9) / (garage || flats || hotel ? 3.15 : 4)));
  const storey = (top - 0.9) / floors;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const { point, band, length, nx } = edge(mass, a, b);
    if (length < 0.1) continue;
    const shop = row && Math.abs(nx) > 0.87 && Math.abs(a[0] + 169) < 15 && !garage;
    const postFront = civic && nx > 0.96 && length > 60;
    const marquee = shop && id === 407402098;
    const feature = shop || tower || civic;
    // Brambleton hotel wings meet at a pale, uninterrupted elevator core.
    if (hotel && length > 12 && (i === 10 || i === 11)) {
      const start = i === 10 ? length - 5.5 : 0;
      band(start, start + 5.5, 0, top + 2.9, 1.25, tones.lintel, -2);
    }
    if (length >= 3) {
      band(0, length, top - 0.42, top + (shop ? 0.82 : 0.32), feature ? 0.38 : 0.18, tones.cornice, -0.26);
      if (civic && length > 10) {
        band(0, length, top - 1.42, top - 0.71, 0.31, tones.lintel);
        band(0, length, top + 0.3, top + 1.18, 0.27, tones.cornice, -0.35);
        band(0, length, top + 1.18, top + 1.38, 0.4, tones.lintel, -0.45);
      }
      if (garage) band(0, length, top + 0.29, top + 1.11, 0.13, tones.cornice, -0.28);
      if (postFront) {
        const mid = length / 2;
        band(mid - 7.4, mid + 7.4, top + 1.38, top + 2.12, 0.45, tones.lintel, -0.46);
        band(mid - 7.4, mid + 7.4, storey - 0.28, storey + 0.81, 0.87, tones.recess);
        const [px, pz] = point(mid, 0.91);
        const face = new Parts().add(new THREE.PlaneGeometry(11.5, 0.69), px, storey + 0.29, pz,
          Math.atan2(b[1] - a[1], a[0] - b[0]));
        sign = face.mesh(lettering('NORFOLK POST OFFICE'), 'Monticello post office');
      }
      if (hotel) band(0, length, top - 1.2, top - 0.42, 0.28, tones.recess);
      if (shop && !marquee) {
        const rise = 0.65 + (id % 4) * 0.4;
        band(length * 0.15, length * 0.85, top + 0.82, top + rise + 0.82, 0.28, tones.masonry[id % tones.masonry.length], -0.24);
        band(length * 0.15 - 0.2, length * 0.85 + 0.2, top + rise + 0.82, top + rise + 1, 0.43, tones.lintel, -0.39);
        band(0.22, length - 0.22, storey - 0.96, storey - 0.83, 1.32, tones.lintel);
      }
      if (feature) band(0, length, top - 0.7, top - 0.43, 0.54, tones.lintel);
    }
    if (length < 3.6) continue;
    const bays = Math.max(1, Math.round(length / (garage ? 8 : flats || shop || hotel || civic ? 3.4 : 4.2)));
    const pitch = length / bays;
    const inset = garage ? 0.05 : civic ? 0.32 : hotel ? 0.08 : flats || shop ? 0.24 : tower ? 0.035 : 0.13;
    mass.panel(a, b, 0, 0.52, tones.cornice, 0.05);
    if (shop || civic || tower) {
      band(0, length, storey - 0.14, storey + 0.15, 0.45, tones.lintel);
      if (shop) {
        const color = tones.awnings[id % tones.awnings.length];
        // A sloping canvas return over the display glazing.
        if (!marquee) {
          const outline = (depth) => [point(0.25, depth), point(length - 0.25, depth), point(length - 0.25), point(0.25)];
          mass.loft(outline(1.26), outline(0.21), storey - 0.29, storey + 0.19, color, { cap: true });
        }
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
    if (hotel) {
      for (let k = 1; k < floors; k++) {
        mass.panel(a, b, k * storey - 0.37, k * storey + 0.78, tones.masonry[2], 0.095);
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
        const civicWindow = civic && Math.abs((start + end - length) / 2) > 6;
        const margin = pitch * (ground ? civicWindow ? 0.19 : 0.08 : inset);
        const left = point(start + margin), right = point(end - margin);
        const sill = storey * (k + (ground ? civicWindow ? 0.21 : 0.045 : tower ? 0.18 : 0.27));
        const head = storey * (k + (tower ? 0.92 : 0.86));
        const shade = tones.windows[(id + 7 * i + 3 * j + Math.floor(k / 3)) % tones.windows.length];
        mass.panel(left, right, sill, head, tones.recess, 0.075, garage ? tones.recess : tower ? tones.sky : shade);
        if (garage) continue;
        if (civic) band(start + margin - 0.15, end - margin + 0.15, sill - 0.15, sill, 0.26, tones.lintel);
        if (shop && ground) {
          const mid = start + pitch / 2;
          mass.panel(left, right, sill + 0.25, head - 0.72, tones.windows[(j + i) % 4], 0.09, j % 3 ? tones.sky : tones.shop);
          band(start + margin, end - margin, 0, 0.35, 0.21, tones.masonry[2]);
          for (const dir of [-1, 1]) {
            const x = mid + dir * pitch * 0.33;
            mass.panel(point(x - 0.044), point(x + 0.044), sill, head, tones.recess, 0.14);
          }
        }
        if (shop && !ground) {
          // Stepped stone window crowns on the upper storeys.
          band(start + margin - 0.18, end - margin + 0.18, head, head + 0.21, 0.29, tones.lintel);
          if (id % 2) band(start + margin - 0.27, end - margin + 0.27, head + 0.2, head + 0.32, 0.36, tones.cornice);
        }
        if (ground || shop || civic) {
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

  if (id === 407402277) {
    // Long clerestories on the flat roof of the post office.
    for (const x of [-157, -139]) {
      const slot = (w, d) => [[x - w, -16 - d], [x + w, -16 - d], [x + w, -16 + d], [x - w, -16 + d]];
      mass.block(slot(4.1, 25), { base: top, top: top + 0.87, tone: tones.cornice });
      mass.block(slot(3.82, 24.8), { base: top + 0.87, top: top + 1.72, tone: tones.windows[2] });
      mass.loft(slot(4.1, 25), slot(0.12, 24.5), top + 1.72, top + 2.85, tones.lintel, { cap: true });
    }
  } else roofHouse(mass, building);
  return sign;
}

/** The exhibition entrance on St. Paul's. The two shallow inverted
 * shells hang between three pairs of tapered concrete supports. */
export function supportRoof(mass, ring, height) {
  const [a, b, c, d] = ring;
  const lerp = (a, b, t) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
  const at = (u, v) => lerp(lerp(a, b, u), lerp(d, c, u), v);
  const pillars = [];
  for (const u of [0.09, 0.5, 0.91]) {
    for (const v of [0.16, 0.84]) {
      const [x, z] = at(u, v);
      const diamond = (r) => [at(u - r, v), at(u, v - r * 2), at(u + r, v), at(u, v + r * 2)];
      mass.loft(diamond(0.018), diamond(0.043), 0, 1.9, tones.cornice);
      mass.loft(diamond(0.043), diamond(0.02), 1.9, height, tones.lintel);
      pillars.push({ minX: x - 0.77, maxX: x + 0.77, minZ: z - 0.77, maxZ: z + 0.77, name: 'wall' });
    }
  }
  for (const u of [0.29, 0.71]) {
    const circle = (r) => Array.from({ length: 32 }, (_, i) => {
      const t = i * Math.PI / 16;
      return at(u + r * Math.cos(t), 0.5 + 2 * r * Math.sin(t));
    });
    for (let i = 0; i < 4; i++) {
      const radius = (j) => 0.028 + 0.042 * j;
      const level = (j) => height - 1.12 + 0.07 * j * j;
      mass.loft(circle(radius(i)), circle(radius(i + 1)), level(i), level(i + 1), tones.cornice, { soffit: i === 0 });
    }
    mass.block(circle(0.029), { base: height - 1.2, top: height - 1.12, tone: tones.recess, soffit: true });
  }
  for (let i = 0; i < 4; i++) {
    const { length, band } = edge(mass, ring[i], ring[(i + 1) % 4]);
    band(-0.25, length + 0.25, height - 0.12, height + 0.52, 0.25, tones.cornice);
    band(-0.36, length + 0.36, height + 0.52, height + 0.76, 0.36, tones.lintel, -0.33);
  }
  return pillars;
}
