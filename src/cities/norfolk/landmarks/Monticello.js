import { courthouse } from './Courthouse.js';
import { humanServices, starkeOffices, cornerShop } from './Starke.js';
import { warehouse, officeRow } from './MonticelloRow.js';
import { stationFront, stationBase } from './MonticelloApartments.js';
import { FRONTAGE } from '../materials.js';
import { face, around, brickBlock, windowBay, shopWindows, storefront, balcony } from './StreetFront.js';

const { lintel, cornice, precast, masonry, recess, slate, roofs } = FRONTAGE;

function station(mass, bricks, { ring, box }, glass) {
  const main = box.minX < 0;
  if (main) stationBase(mass, bricks, ring);
  else brickBlock(mass, bricks, ring, 17.08, masonry[2]);
  mass.block(ring, { base: 17.08, top: 21.43, tone: precast, roof: roofs[1] });
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    const street = main ? i >= 12 : i <= 2;
    if (main && i >= 12 && i <= 15) {
      stationFront(mass, glass, f, i);
      return;
    }
    band(0, w, 0, 4.46, 0.046, precast);
    band(0, w, 4.46, 4.83, 0.49, lintel);
    band(0, w, 16.86, 17.27, 0.44, lintel);
    band(-0.3, w + 0.3, 21.22, 21.57, 0.45, cornice, -0.32);
    band(-0.5, w + 0.5, 21.57, 21.82, 0.69, lintel, -0.43);
    const n = Math.max(1, Math.round(w / 6.4));
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w / n;
      if (street) storefront(f, x, w / n - 0.64, j % 3 === 1 || j === 0, j % 2 ? slate : null);
      else windowBay(f, x, w / n * 0.67, 0.8, 2.95, i + j, 0.044, 3);
    }
    const bays = Math.max(1, Math.round(w / 5.2)), dx = w / bays;
    for (let j = 0; j < bays; j++) {
      const x = (j + 0.5) * dx;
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

export function addMonticello(mass, building, bricks, glass) {
  switch (building.id) {
    case 407402277: courthouse(mass, bricks, glass, building); break;
    case 6108879: station(mass, bricks, building, glass); break;
    case 408721998: norva(mass, bricks, building); break;
    case 407402655: humanServices(mass, bricks, building, glass); break;
    case 407402669: starkeOffices(mass, bricks, building); break;
    case 407402517: cornerShop(mass, bricks, building, glass); break;
    case 407402112: officeRow(mass, bricks, building); break;
    case 407402130: warehouse(mass, bricks, building, glass); break;
    default: return false;
  }
  return true;
}
