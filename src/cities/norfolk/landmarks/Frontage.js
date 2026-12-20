import { FRONTAGE as tones } from '../materials.js';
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
export function edgeFrame(a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  const point = (t, out = 0) => [a[0] + (t * dx + out * dz) / length, a[1] + (t * dz - out * dx) / length];
  return { point, length, nx: dz / length };
}

export function edge(mass, a, b) {
  const frame = edgeFrame(a, b);
  const { point } = frame;
  const band = (start, end, base, top, depth, tone, back = 0) => {
    const outline = [point(start, depth), point(end, depth), point(end, back), point(start, back)];
    mass.block(outline, { base, top, tone, edges: false, soffit: true });
  };
  return { ...frame, band };
}

/** At the edge of the map, a few courses of windows and a roof cap
 * are enough to carry the street wall through to the horizon. */
export function distantFront(mass, { ring, id, top }, firstEdge = 0) {
  const rows = Math.max(1, Math.floor(top / 3.35)), dy = top / rows;
  for (let i = firstEdge; i < ring.length; i++) {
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

export function addFrontage(mass, building, granbyStreet, edgeCount = building.ring.length, firstEdge = 0) {
  const { ring, id, top, use, kind } = building;
  const garage = use === 'parking';
  const flats = kind === 'apartments' || kind === 'residential';
  const tower = top > 40;
  const civic = use === 'post_office';
  const row = granby(building);
  const floors = Math.max(1, Math.round((top - 0.9) / (garage || flats ? 3.15 : 4)));
  const storey = (top - 0.9) / floors;
  for (let i = firstEdge; i < edgeCount; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const frame = edge(mass, a, b);
    const { point, band, length, nx } = frame;
    if (length < 0.1) continue;
    const shop = row && Math.abs(nx) > 0.87 && Math.abs(a[0] + 169) < 15 && !garage;
    if (id === 407246559 && (i === 5 || i === 6)) continue; // EastBrambleton
    // Keep the simple distant shop treatment where the footprint straddles
    // the walk boundary. The full street fronts also turn the main corners.
    if (row && granbyStreet.front(building, i, frame, shop)) continue;
    const feature = shop || tower || civic;
    if (length >= 3) {
      band(0, length, top - 0.42, top + (shop ? 0.82 : 0.32), feature ? 0.38 : 0.18, tones.cornice, -0.26);
      if (civic && length > 10) {
        band(0, length, top - 1.42, top - 0.71, 0.31, tones.lintel);
        band(0, length, top + 0.3, top + 1.18, 0.27, tones.cornice, -0.35);
        band(0, length, top + 1.18, top + 1.38, 0.4, tones.lintel, -0.45);
      }
      if (garage) band(0, length, top + 0.29, top + 1.11, 0.13, tones.cornice, -0.28);
      if (shop) {
        const rise = 0.65 + (id % 4) * 0.4;
        band(length * 0.15, length * 0.85, top + 0.82, top + rise + 0.82, 0.28, tones.masonry[id % tones.masonry.length], -0.24);
        band(length * 0.15 - 0.2, length * 0.85 + 0.2, top + rise + 0.82, top + rise + 1, 0.43, tones.lintel, -0.39);
        band(0.22, length - 0.22, storey - 0.96, storey - 0.83, 1.32, tones.lintel);
      }
      if (feature) band(0, length, top - 0.7, top - 0.43, 0.54, tones.lintel);
    }
    if (length < 3.6) continue;
    // The Bank Street deck stands immediately behind the tower in the
    // view across the fountain. Carry the precast grid round its corner.
    if (id === 407973485 && (i === 5 || i === 6)) {
      for (let k = 1; k < floors; k++) {
        const y = k * storey;
        band(0, length, y - 0.22, y + 0.24, 0.28, tones.precast);
        band(0, length, y - 0.31, y - 0.22, 0.35, tones.recess);
        mass.panel(a, b, y + 1.13, y + 1.22, tones.silver, 0.16);
      }
      const n = Math.round(length / 8);
      for (let j = 0; j <= n; j++) {
        const u = Math.min(length - 0.33, Math.max(0.33, j * length / n));
        band(u - 0.33, u + 0.33, 0, top, 0.2, tones.lintel);
      }
      band(0, length, top, top + 0.83, 0.36, tones.precast, -0.26);
      band(-0.45, length + 0.45, top + 0.83, top + 1.04, 0.5, tones.lintel, -0.38);
      // A glazed corner bay and vertical sunshades break up the long
      // horizontal decks behind the festival lawn. Keep the base flush.
      const bay = length / n;
      const l = i === 5 ? length - bay : 0;
      const r = l + bay;
      band(l, r, 3.21, top + 2.63, 0.63, tones.slate, -0.36);
      if (i === 5) {
        band(r - 0.08, r + 0.74, 3.21, top + 2.63, 0.75, tones.silver);
        band(l, r, top, top + 2.63, -0.36, tones.slate, -bay);
        band(l - 0.4, r, top + 2.63, top + 2.93, -0.61, tones.lintel, -bay - 0.4);
      }
      for (let j = 0; j < 5; j++) {
        const a = l + j * bay / 5;
        mass.panel(point(a + 0.06), point(a + bay / 5 - 0.06), 3.32, top + 2.5,
          tones.officeGlass[j % 4], 0.68, tones.sky);
        band(a, a + 0.08, 3.21, top + 2.63, 0.82, tones.silver);
      }
      for (let k = 2; k <= floors; k++) band(l, r, k * storey, k * storey + 0.25, 0.86, tones.slate);
      band(l - 0.85, r + 0.85, top + 2.63, top + 2.93, 1.25, tones.lintel, -0.61);
      if (i === 5) for (let j = 0; j < n - 1; j++) {
        for (const d of [0.12, 0.26, 0.4]) {
          const x = (j + d) * bay;
          band(x - 0.1, x + 0.1, storey, top + 0.49, 0.79, tones.precast);
        }
      }
    }
    const bays = Math.max(1, Math.round(length / (garage ? 8 : flats || shop || civic ? 3.4 : 4.2)));
    const pitch = length / bays;
    const inset = garage ? 0.05 : civic ? 0.32 : flats || shop ? 0.24 : tower ? 0.035 : 0.13;
    mass.panel(a, b, 0, 0.52, tones.cornice, 0.05);
    if (shop || civic || tower) {
      band(0, length, storey - 0.14, storey + 0.15, 0.45, tones.lintel);
      if (shop) {
        const color = tones.awnings[id % tones.awnings.length];
        // A sloping canvas return over the display glazing.
        const outline = (depth) => [point(0.25, depth), point(length - 0.25, depth), point(length - 0.25), point(0.25)];
        mass.loft(outline(1.26), outline(0.21), storey - 0.29, storey + 0.19, color, { cap: true });
        band(0.25, length - 0.25, storey - 0.83, storey - 0.3, 1.26, color);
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

  roofHouse(mass, building);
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
