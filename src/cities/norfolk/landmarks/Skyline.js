import { watersideGarage, watersideTower } from './WatersideSkyline.js';
import { mainStreetTower, plumeRow } from './MainStreetTower.js';
import { mainHotel } from './MainHotel.js';
import { bankGarage } from './BankGarage.js';
import { plazaTower } from './PlazaTower.js';
import { rotunda } from './Rotunda.js';

export function addSkyline(mass, b, glass, bricks, shadows, formwork, roofDecks, limestone) {
  if (b.id === 833942976 && b.ring.length === 4) plazaTower(mass, glass, b, limestone, roofDecks);
  else if (b.id === 407401928) mainStreetTower(mass, glass, roofDecks, b);
  else if (b.id === 407401973 || b.id === 833942973 || b.id === 833942974) plumeRow(mass, glass, bricks, roofDecks, b);
  else if (b.id === 407973485) bankGarage(mass, glass, formwork, b);
  else if (b.id === 407402081) rotunda(mass, bricks, glass, b, shadows, roofDecks, formwork);
  else if (b.id === 407401712) watersideTower(mass, glass, formwork, roofDecks, b);
  else if (b.id === 20199765) watersideGarage(mass, glass, formwork, b);
  else return mainHotel(mass, b, glass, roofDecks, formwork);
  return true;
}
