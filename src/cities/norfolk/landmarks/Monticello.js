import { WALK } from '../frame.js';
import { FRONTAGE } from '../materials.js';
import { face, around, brickBlock, windowBay, shopWindows, storefront, balcony } from './StreetFront.js';

const { lintel, cornice, precast, masonry, windows, sky, recess, slate, silver, roofs, officeGlass } = FRONTAGE;

// The old Post Office and Courthouse. The low sorting floor fills the
// footprint. Above it the offices step back around an open light court.
function courthouse(mass, { ring }) {
  const stone = masonry[4];
  const east = face(mass, ring[4], ring[5]);
  const pitch = east.length / 14;
  const upper = [
    east.point(pitch, -1), east.point(east.length, -1), [-161.6, 30.8],
    ...ring.slice(8, 12), [-181.2, -48],
  ];
  const court = [[-137, -37], [-160, -32], [-148, 15], [-137, 12]];
  mass.block(ring, { top: 5.6, tone: stone, roof: roofs[0] });
  mass.block(upper, { base: 5.6, top: 18.3, tone: stone, roof: roofs[2], holes: [court] });

  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (w < 2) return;
    band(0, w, 0, 0.78, 0.12, recess);
    band(0, w, 0.78, 0.93, 0.17, cornice);
    band(0, w, 4.93, 5.15, 0.22, cornice);
    band(-0.2, w + 0.2, 5.38, 5.73, 0.43, lintel, -0.45);
    const bays = i === 4 ? 14 : Math.max(1, Math.round(w / 6.2));
    for (let j = 0; j < bays; j++) {
      const x = (j + 0.5) * w / bays;
      if (i === 9 || (i === 4 && (j === 1 || j === 13))) continue;
      windowBay(f, x, Math.min(3.45, w / bays * 0.65), 1.21, 3.21, j, 0, 3);
    }
  });

  around(mass, upper, (f, i) => {
    const { length: w, band, panel } = f;
    if (w < 2 || i === 4) return;
    const bays = i === 0 ? 13 : Math.round(w / 6.2);
    const dx = w / bays;
    band(0, w, 5.74, 5.97, 0.28, lintel);
    band(0, w, 16.94, 17.28, 0.34, cornice);
    band(-0.18, w + 0.18, 18.26, 18.53, 0.26, lintel, -0.38);
    for (let j = 0; j < bays; j++) {
      const x = (j + 0.5) * dx;
      if (!i && (!j || j === bays - 1)) continue;
      // Narrow stone ribs stand forward of the fluted metal spandrels.
      for (const dir of [-1, 1]) {
        const a = x + dir * dx * 0.405;
        band(a - 0.36, a + 0.36, 5.6, 17.6, 0.46, precast);
        band(a - 0.21, a + 0.21, 6.1, 17.88, 0.55, lintel);
        const u = x + dir * 0.99;
        panel(u - 0.84, u + 0.84, 6, 16.73, windows[3], 0.04);
        for (let k = 0; k < 3; k++) {
          const y = 6.18 + 3.65 * k;
          if (k) for (let t = -2; t <= 2; t++) {
            const s = u + t * 0.31;
            panel(s - 0.06, s + 0.06, y - 1.19, y - 0.13, silver, 0.09);
          }
          windowBay(f, u, 1.68, y, 2.46, j + k, 0.04, 1);
        }
      }
    }
  });

  // Two end portals on Monticello and the wider colonnaded Granby entry.
  function portal({ band, panel }, x, half, main) {
    const h = main ? 22.8 : 20.2;
    const w = half - 0.96;
    band(x - half, x + half, 5.6, h, 0.34, precast, -6);
    band(x - half + 0.58, x + half - 0.58, h, h + 0.75, 0.26, stone, -5.6);
    band(x - w, x + w, h + 0.75, h + 1.16, 0.18, lintel, -5.3);
    panel(x - w, x + w, 0, 5.6, recess, 0.18);
    const n = main ? 8 : 4;
    for (let j = 0; j < n; j++) {
      const a = x - w + j * 2 * w / n;
      panel(a + 0.08, a + 2 * w / n - 0.08, 0.12, 3.07, slate, 0.21, sky);
      panel(a + 0.08, a + 2 * w / n - 0.08, 3.21, 4.6, windows[0], 0.21, silver);
    }
    band(x - half, x + half, 4.69, 5.07, 0.95, lintel);
    panel(x - w, x + w, 5.76, 16.63, recess, 0.38);
    const bays = main ? 5 : 2;
    for (let j = 0; j < bays; j++) {
      const a = x - w + j * 2 * w / bays;
      for (let k = 0; k < 3; k++) {
        const y = 6.04 + 3.65 * k;
        panel(a + 0.16, a + 2 * w / bays - 0.16, y, y + 2.99, slate, 0.42, sky);
      }
      if (j) {
        band(a - 0.28, a + 0.28, 5.6, 16.74, 0.86, stone);
        for (const d of [-0.18, 0, 0.18]) band(a + d - 0.055, a + d + 0.055, 6, 16.3, 0.94, lintel, 0.86);
        band(a - 0.43, a + 0.43, 16.3, 16.8, 1.03, lintel);
      }
    }
    band(x - half, x + half, 16.8, 17.09, 0.81, lintel);
    for (const dir of [-1, 1]) {
      const a = x + dir * (half - 0.47);
      band(a - 0.47, a + 0.47, 0, 5.6, 0.19, precast);
      band(a - 0.47, a + 0.47, 5.6, h - 0.4, 0.68, lintel);
      for (let k = 0; k < 3; k++) {
        const t = x + dir * (0.47 + k * 0.48);
        panel(t - 0.09, t + 0.09, 17.75, h - 0.43, cornice, 0.4);
      }
    }
  }
  for (const j of [1.5, 13.5]) portal(east, pitch * j, pitch / 2, false);
  const west = face(mass, ring[9], ring[10]);
  portal(west, west.length / 2, west.length / 2, true);
  east.band(29, 61, 18.3, 20.46, -5, stone, -13);
  east.band(30, 60, 20.46, 21.22, -5.7, cornice, -12.3);
}

// A glazed lantern marks the Freemason corner. The cap and mullions turn
// all four faces so the tower also reads above the apartments from Scope.
function stationCorner(mass, f) {
  const tower = f.rect(-0.53, 7.8, 0.53, -7.8);
  mass.block(tower, { base: 4.5, top: 29.1, tone: precast, soffit: true });
  around(mass, tower, ({ length: w, panel, band }, i) => {
    const visible = i === 0 || i === 3;
    const base = visible ? 4.8 : 21.91;
    panel(0.56, w - 0.56, base, 25.1, slate, 0.04);
    for (let k = visible ? 0 : 5; k < 7; k++) {
      const y = k === 6 ? 26 : 4.86 + k * 3.41;
      for (let j = 0; j < 5; j++) {
        const l = k === 6 ? 0.09 : 0.62;
        const pitch = (w - 2 * l) / 5, a = l + j * pitch;
        panel(a, a + pitch - 0.085, y, y + 2.91, officeGlass[(k + j) % 4], 0.07, sky);
        if (j) band(a - 0.09, a, y, y + 3, 0.18, slate);
      }
      panel(0.56, w - 0.56, y + 2.02, y + 2.09, slate, 0.12);
    }
    band(-0.18, w + 0.18, 25.53, 25.92, 0.22, lintel);
  });
  const cap = (d) => f.rect(-0.53 - d, 7.8 + d, 0.53 + d, -7.8 - d);
  mass.block(cap(0.71), { base: 29.1, top: 29.38, tone: cornice, soffit: true });
  mass.block(cap(1.05), { base: 29.38, top: 29.72, tone: lintel, soffit: true });
}

function station(mass, bricks, { ring, box }) {
  const main = box.minX < 0;
  brickBlock(mass, bricks, ring, 17.08, masonry[2]);
  mass.block(ring, { base: 17.08, top: 21.43, tone: precast, roof: roofs[1] });
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    const street = main ? i >= 12 : i <= 2;
    const l = main && i === 15 ? 7.8 : 0, r = main && i === 14 ? w - 7.8 : w;
    if (l) stationCorner(mass, f);
    band(0, w, 0, 4.46, 0.046, precast);
    band(0, w, 4.46, 4.83, 0.49, lintel);
    band(l, r, 16.86, 17.27, 0.44, lintel);
    band(l - 0.3, r + 0.3, 21.22, 21.57, 0.45, cornice, -0.32);
    band(l - 0.5, r + 0.5, 21.57, 21.82, 0.69, lintel, -0.43);
    const n = Math.max(1, Math.round(w / 6.4));
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w / n;
      if (street) storefront(f, x, w / n - 0.64, j % 3 === 1 || j === 0, j % 2 ? slate : null);
      else windowBay(f, x, w / n * 0.67, 0.8, 2.95, i + j, 0.044, 3);
    }
    const bays = Math.max(1, Math.round((r - l) / 5.2)), dx = (r - l) / bays;
    for (let j = 0; j < bays; j++) {
      const x = l + (j + 0.5) * dx;
      const loggia = street && j % 4 === 1;
      if (loggia) {
        for (const s of [-1, 1]) {
          const a = x + s * (dx / 2 - 0.24);
          band(a - 0.24, a + 0.24, 4.6, 17.7, 1.52, precast);
        }
        band(x - dx / 2, x + dx / 2, 4.51, 4.83, 1.59, lintel);
        band(x - dx / 2 - 0.2, x + dx / 2 + 0.2, 17.36, 17.74, 1.79, lintel);
        balcony(f, x, dx - 0.43, 17.88, 1.47);
      }
      for (let k = 0; k < 4; k++) {
        const y = 4.93 + k * 4.09;
        const open = loggia && k < 3;
        windowBay(f, x, dx * (open ? 0.77 : 0.56), y + (open ? 0.14 : 0.69), open ? 3 : 2.5, j + k, 0, open ? 3 : 2);
        if (open) balcony(f, x, dx - 0.88, y, 1.34);
      }
    }
  });
}

// The NorVa has blind brick panels above the entrance, with the high
// parapet returning a short way along the alley on each side.
function norva(mass, bricks, { ring }) {
  const f = face(mass, ring[2], ring[3]);
  const { length: w, band, panel, rect, point } = f;
  const x = w / 2;
  brickBlock(mass, bricks, ring, 16.9, masonry[0]);
  band(0, w, 16.9, 17.65, 0.09, masonry[2], -3.1);
  band(-0.14, w + 0.14, 17.65, 17.84, 0.24, slate, -3.26);
  band(0, w, 5.18, 5.46, 0.21, masonry[2]);
  band(0, w, 16.37, 16.62, 0.23, masonry[2]);
  for (const s of [-1, 1]) {
    for (const offset of [4.46, 7.53, 12.52]) {
      const u = x + s * offset;
      band(u - 0.35, u + 0.35, 5.46, 16.37, 0.19, masonry[0]);
    }
    const u = x + s * 9.94;
    shopWindows(f, u, 3.08, false);
    mass.loft(rect(u - 1.79, u + 1.79, 1.27, 0), rect(u - 1.79, u + 1.79, 0.16, 0), 3.21, 4.04, slate, { cap: true, soffit: true });
    band(u - 1.79, u + 1.79, 2.98, 3.21, 1.27, slate);
  }
  // Flush brick courses at the base and deep headers above the blind lights.
  for (let j = 0; j < 10; j++) {
    const y = 0.4 + j * 0.48;
    panel(0, w, y, y + 0.055, masonry[2], 0.045);
  }
  for (const y of [6.04, 14.06, 16.05]) band(0.52, w - 0.52, y, y + 0.21, 0.15, masonry[0]);
  for (const t of [-10, -3, 0, 3, 10]) {
    const u = x + t;
    panel(u - 0.82, u + 0.82, 5.61, 8.5, masonry[2], 0.05, masonry[0]);
    for (const s of [-1, 1]) {
      const a = u + 0.87 * s;
      band(a - 0.08, a + 0.08, 5.46, 8.5, 0.17, masonry[0]);
    }
    band(u - 0.98, u + 0.98, 8.5, 8.79, 0.32, masonry[2]);
  }
  panel(x - 5.52, x + 5.52, 0, 5.15, recess, 0.05);
  for (const d of [-3.6, 0, 3.6]) shopWindows(f, x + d, 3.45, true);
  // Splayed returns and a continuous light box under a dark metal cap.
  const hood = (d) => [point(x - 6 - d), point(x - 4.7 - d, 2.77 + d),
    point(x + 4.7 + d, 2.77 + d), point(x + 6 + d)];
  mass.block(hood(0.12), { base: 3.34, top: 3.57, tone: slate, soffit: true });
  mass.block(hood(0), { base: 3.57, top: 4.97, tone: lintel });
  mass.block(hood(0.19), { base: 4.97, top: 5.24, tone: slate, soffit: true });
  panel(x - 4.61, x + 4.61, 3.68, 4.86, slate, 2.79);
  for (const d of [-4.68, 4.68]) band(x + d - 0.04, x + d + 0.04, 3.57, 4.97, 2.83, slate, 2.65);
  for (const d of [-6, 6]) {
    band(x + d - 2, x + d + 2, 16.9, 18.23, -11, cornice, -14);
    band(x + d - 2.12, x + d + 2.12, 18.23, 18.46, -10.88, slate, -14.12);
  }
}

// Smaller masonry blocks north of Brambleton and opposite the station.
function offices(mass, bricks, { ring, id, top }) {
  const north = id === 407402655;
  const entry = id === 407402112 ? 0 : 2;
  const floors = north ? 4 : entry ? 2 : 3;
  const dy = (top - 0.35) / floors;
  brickBlock(mass, bricks, ring, top, masonry[north ? 0 : entry ? 1 : 2]);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (w < 3) return;
    const n = Math.max(1, Math.round(w / 4.9)), dx = w / n;
    band(0, w, 0, 0.53, 0.13, cornice);
    band(0, w, dy - 0.08, dy + 0.11, 0.31, lintel);
    band(0, w, top - 0.33, top + 0.37, 0.29, cornice, -0.28);
    band(-0.33, w + 0.33, top + 0.37, top + 0.59, 0.46, lintel, -0.35);
    for (let j = 0; j < n; j++) {
      const x = dx * (j + 0.5), lobby = i === entry && j === Math.floor(n / 2);
      if (lobby) {
        storefront(f, x, dx - 0.44, true, slate);
        band(x - dx / 2, x + dx / 2, top + 0.59, top + 2.35, 0.19, precast, -6);
        band(x - dx / 2 - 0.21, x + dx / 2 + 0.21, top + 2.35, top + 2.54, 0.43, slate, -6.18);
      }
      for (let k = lobby ? 1 : 0; k < floors; k++) {
        windowBay(f, x, dx * (north ? 0.79 : 0.66), k * dy + 0.76, dy - 1.21, i + j + k, 0, north ? 3 : 2);
      }
      if (north) band(j * dx, j * dx + 0.29, 0, top - 0.33, 0.2, precast);
    }
  });
}

export function addMonticello(mass, building, bricks) {
  switch (building.id) {
    case 407402277: courthouse(mass, building); break;
    case 6108879: station(mass, bricks, building); break;
    case 408721998: norva(mass, bricks, building); break;
    case 407402655:
    case 407402112:
    case 407402130: offices(mass, bricks, building); break;
    default: return false;
  }
  return true;
}

// The Tide shares Monticello's median south of Charlotte. Offsets from
// the median centre flare around the island and narrow past Freemason.
// Reuse the street layers in paint order, below the mapped crossings.
export function monticelloMedian({ brick, yellow, white }, kerbs, roadway) {
  const alignment = [
    [-86.4, 127.5, 1.95], [-85.6, 143, 2.06], [-85.12, 172, 3.42],
    [-84.8, 187, 3.56], [-83.82, 265, 3.56], [-83.8, 280, 3.45],
    [-83.74, 315, 1.94], [-83.7, 330, 1.84], [-82.7, WALK.maxZ - 0.1, 1.84],
  ];
  const platform = (d) => [[-84.61 + d, 202], [-83.82 + d, 265]];
  brick.ribbon(platform(0), 4.2, false);
  for (const side of [-1, 1]) {
    yellow.ribbon(platform(side * 1.85), 0.23, false);
    const track = (d) => alignment.map(([x, z, offset]) => [x + side * offset + d, z]);
    kerbs.ribbon(track(0), 2.87, false);
    for (const gauge of [-0.72, 0.72]) {
      roadway.ribbon(track(gauge), 0.21, false);
      white.ribbon(track(gauge), 0.072, false);
    }
  }
}
