import { bankGarage } from './BankGarage.js';
import { exchange } from './Exchange.js';
import { plazaTower } from './PlazaTower.js';
import { rotunda } from './Rotunda.js';

export function addSkyline(mass, b, glass, bricks, shadows, formwork, roofDecks) {
  if (b.id === 833942976 && b.ring.length === 4) plazaTower(mass, glass, b, formwork, roofDecks);
  else if (b.id === 407973485) bankGarage(mass, glass, formwork, b);
  else if (b.id === 408722029 && b.ring.length === 6) exchange(mass, b, glass, bricks, formwork);
  else if (b.id === 407402081) rotunda(mass, bricks, glass, b, shadows);
  else return false;
  return true;
}
