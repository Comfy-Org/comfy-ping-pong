import { assembly } from './Assembly.js';
import { southAnchor } from './MonticelloSouth.js';
import { norva } from './NorVa.js';
import { courthouse } from './Courthouse.js';
import { humanServices, starkeOffices, cornerShop } from './Starke.js';
import { warehouse, officeRow } from './MonticelloRow.js';
import { stationFront, stationBase, bankWing } from './MonticelloApartments.js';
import { FRONTAGE } from '../materials.js';
import { around, windowBay, storefront, balcony } from './StreetFront.js';

const { lintel, cornice, precast, slate } = FRONTAGE;

function station(mass, bricks, { ring }, glass, decks, limestone) {
  stationBase(mass, bricks, ring, decks);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    const street = i >= 12;
    if (i >= 12 && i <= 15) {
      stationFront(mass, glass, f, i, limestone, bricks);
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

export function addMonticello(mass, building, bricks, glass, washed, decks, limestone) {
  switch (building.id) {
    case 407401707: assembly(mass, bricks, building, glass, decks, limestone); break;
    case 722606830: southAnchor(mass, bricks, glass, decks, limestone, building); break;
    case 407402277: courthouse(mass, bricks, glass, building, decks, limestone); break;
    case 6108879:
      if (building.box.minX < 0) station(mass, bricks, building, glass, decks, limestone);
      else bankWing(mass, bricks, building, glass, decks, limestone);
      break;
    case 408721998: norva(mass, bricks, building, glass, decks); break;
    case 407402655: humanServices(mass, bricks, building, glass, decks); break;
    case 407402669: starkeOffices(mass, bricks, building, glass, decks); break;
    case 407402517: cornerShop(mass, bricks, building, glass, decks); break;
    case 407402112: officeRow(mass, bricks, building, glass, decks); break;
    case 407402130: warehouse(mass, bricks, building, glass, washed, decks); break;
    default: return false;
  }
  return true;
}
