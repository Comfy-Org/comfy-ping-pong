import { assembly } from './Assembly.js';
import { southAnchor } from './MonticelloSouth.js';
import { norva } from './NorVa.js';
import { courthouse } from './Courthouse.js';
import { humanServices, starkeOffices, cornerShop } from './Starke.js';
import { warehouse, officeRow } from './MonticelloRow.js';
import { stationFront, stationBase, stationCourts, bankWing } from './MonticelloApartments.js';
import { FRONTAGE } from '../materials.js';
import { around, windowBay } from './StreetFront.js';

const { lintel, cornice, precast } = FRONTAGE;

function station(mass, bricks, { ring }, glass, decks, limestone) {
  stationBase(mass, bricks, ring, decks);
  stationCourts(mass, bricks, glass, limestone, ring);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    // Only the party wall and coping fit in the gap to the tower.
    if (i === 16) return;
    if (i >= 12) {
      stationFront(mass, glass, f, i, limestone, bricks);
      return;
    }
    band(0, w, 0, 4.46, 0.046, precast);
    band(0, w, 4.46, 4.83, 0.49, lintel);
    const n = Math.max(1, Math.round(w / 6.4));
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w / n;
      windowBay(f, x, w / n * 0.67, 0.8, 2.95, i + j, 0.044, 3);
    }
    if ((i >= 1 && i <= 3) || (i >= 5 && i <= 7)) return;
    band(0, w, 16.86, 17.27, 0.44, lintel);
    band(-0.3, w + 0.3, 21.22, 21.57, 0.45, cornice, -0.32);
    band(-0.5, w + 0.5, 21.57, 21.82, 0.69, lintel, -0.43);
    const bays = Math.max(1, Math.round(w / 5.2)), dx = w / bays;
    for (let j = 0; j < bays; j++) {
      const x = (j + 0.5) * dx;
      for (let k = 0; k < 4; k++) {
        const y = 4.93 + k * 4.09;
        windowBay(f, x, dx * 0.56, y + 0.69, 2.5, j + k, 0, 2);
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
