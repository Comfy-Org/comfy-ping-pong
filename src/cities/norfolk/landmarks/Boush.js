import { boushDeck, harbourPlace, plumeAnnex, quayHouse, townPoint } from './BoushPlume.js';
import { harborCourt, harborHeights } from './HarborHeights.js';
import { mainTower, plumeDeck, tradeCenter } from './BoushMain.js';
import { bankId, boushBank } from './BoushBank.js';
import { condominiums } from './BoushCondominiums.js';
import { boushLofts, greensCorner } from './GreensCourt.js';
import { taylorWhittle, westOffices } from './WestFreemason.js';
import { abbey, abbeyNeighbor } from './FreemasonAbbey.js';
import { freemasonDeck, mewsTower } from './FreemasonGarage.js';
import { lawBuilding, schoolWing } from './BoushGateway.js';
import { yorkTower, yorkWing } from './YorkTower.js';
import { FRONTAGE } from '../materials.js';
import { wainwright } from './Wainwright.js';
import { yorkGarage } from './YorkGarage.js';
import { edgeApartments } from './EdgeApartments.js';
import { face, brickFace, windowBay, storefront, balcony } from './StreetFront.js';
import { freemasonHarbour, heritageCourt } from './FreemasonHarbour.js';

const { lintel, precast, masonry, windows, sky, slate, patina } = FRONTAGE;

// A sloping metal skirt with projecting, individually capped dormers.
// Fold the seams back with the slope behind the two pale gables.
function dormers(mass, f, left, right, eaves, n, roof) {
  const { band, rect } = f;
  const top = eaves + 3.25;
  mass.loft(rect(left, right, 0.48, -3.1), rect(left, right, -2.35, -3.1), eaves, top, roof, { cap: true, soffit: true });
  for (let x = left + 0.24; x < right; x += 0.56) {
    mass.loft(rect(x, x + 0.047, 0.54, 0.44), rect(x, x + 0.047, -2.29, -2.39), eaves, top, roof);
  }
  band(left, right, top, top + 0.11, -2.22, slate, -3.12);
  band(left, right, eaves - 0.23, eaves, 0.55, lintel, -0.2);
  for (let j = 0; j < n; j++) {
    const x = left + (j + 0.5) * (right - left) / n;
    band(x - 1.05, x + 1.05, eaves, top - 0.8, 0.29, lintel, -1.95);
    windowBay(f, x, 1.68, eaves + 0.39, 1.84, j, 0.29, 3);
    mass.loft(rect(x - 1.26, x + 1.26, 0.39, -2.1), rect(x - 0.04, x + 0.04, 0.39, -2.1),
      top - 0.8, top - 0.11, roof, { cap: true, soffit: true });
    mass.loft(rect(x - 1.18, x + 1.18, 0.43, 0.37), rect(x - 0.03, x + 0.03, 0.43, 0.37),
      top - 0.8, top - 0.19, lintel, { cap: true });
  }
}

// The Freemason elevation continues 388 Boush's brick street wall
// across the garage. Leave a dark recess behind the arched drive and
// step the stair glazing back along Madison Mews.
function freemasonGarage(mass, bricks, { ring }, glass) {
  const f = face(mass, ring[10], ring[11]);
  const { band, rect, point, length: w } = f;
  const left = 18.1, right = 27.6;
  freemasonDeck(mass, bricks, f, ring);
  mewsTower(mass, bricks, glass, ring);

  // Red brick end bays flank a buff centre with paired dormers.
  for (const [l, r, tone, base] of [[0, 9, masonry[1], 0], [9, left, masonry[0], 0],
    [left, right, masonry[1], 6.04], [right, 35.1, masonry[2], 0], [35.1, w, masonry[1], 0]]) {
    const high = l === left ? 13.05 : l === 35.1 ? 16.56 : 16.27;
    band(l, r, base, high, 0.035, tone, r === w ? -6.56 : -6.85);
    brickFace(bricks, point(l, 0.04), point(r, 0.04), high, tone, base);
    band(l, r, high - 0.55, high - 0.19, 0.38, precast);
    band(l - 0.12, r + 0.12, high - 0.19, high + 0.14, 0.57, lintel, -0.66);
    const x = (l + r) / 2;
    if (l === left) {
      dormers(mass, f, l, r, high, 2, patina);
      for (let j = 0; j < 4; j++) {
        const t = x + (j - 1.5) * 2.01;
        band(t - 0.65, t + 0.65, 6.75, 12.5, 0.15, lintel);
        for (const y of [7.06, 10.21]) f.panel(t - 0.51, t + 0.51, y, y + 1.86, windows[1], 0.18, sky);
      }
    } else {
      if (r <= left) storefront(f, x, r - l - 1.4, true, FRONTAGE.awnings[0]);
      else if (r === w) {
        const side = face(mass, ring[11], ring[12]);
        brickFace(bricks, side.point(0), side.point(side.length), high, tone);
        for (let k = 0; k < 3; k++) {
          const y = 5.19 + 3.62 * k;
          side.band(1.26, 5.14, y - 0.32, y + 2.84, 0.055, lintel);
          windowBay(side, 3.2, 3.6, y, 2.56, k, 0.06, 3);
        }
        side.band(-0.52, side.length, high - 0.46, high + 0.14, 0.52, lintel, -0.52);
      } else for (let k = 1; k <= 4; k++) band(l, r, k * 0.9, k * 0.9 + 0.08, 0.11, masonry[2]);
      const d = l === 9 ? 0.63 : 0.09;
      if (l === 9) band(l + 0.83, r - 0.83, 4.25, 15.66, d, lintel);
      for (let k = 0; k < 3; k++) {
        const y = 5.19 + 3.62 * k;
        windowBay(f, x, 4.65, y, 2.56, k, d, 3);
        if (l !== 9) balcony(f, x, 4.64, y, 0.49);
      }
    }
  }
  // Cut the rising soffit into courses following a segmental arch.
  const centre = (left + right) / 2, radius = (right - left) / 2;
  for (const s of [-1, 1]) {
    const course = (u) => {
      const edge = centre + s * radius * Math.sqrt(1 - u * u);
      const outer = centre + s * (radius + 0.16);
      return rect(Math.min(edge, outer), Math.max(edge, outer), 0.18, -6.87);
    };
    for (let j = 0; j < 10; j++) {
      mass.loft(course(j / 10), course((j + 1) / 10), 4.65 + 0.135 * j, 4.785 + 0.135 * j, lintel);
    }
  }
  band(left, right, 6, 6.31, 0.2, lintel, -6.88);
  band(left, right, 3.68, 4.09, -0.46, slate, -6.92);
  band(left, right, 0, 5.97, -6.86, FRONTAGE.tires, -7.14);
  for (const d of [-1.2, -3.63, -5.91]) band(left + 0.92, right - 0.92, 3.6, 3.71, d, lintel, d - 0.14);
}

export function addBoush(mass, b, bricks, { glass, decks, shingles, formwork }) {
  switch (b.id) {
    case 408624593: harborHeights(mass, bricks, glass, decks, b.ring); break;
    case 408624592: harborCourt(mass, bricks, glass, decks, b.ring); break;
    case 407401867: quayHouse(mass, bricks, decks, b); break;
    case 407402905: townPoint(mass, formwork, glass, decks, b); break;
    case 613609602: plumeAnnex(mass, bricks, glass, decks, b); break;
    case 407401890: harbourPlace(mass, bricks, glass, decks, b); break;
    case 407401872:
    case 407402959: boushDeck(mass, formwork, glass, decks, b); break;
    case 408473923: mainTower(mass, formwork, glass, decks, b); break;
    case 408473924: plumeDeck(mass, formwork, glass, decks, b); break;
    case 407401717: tradeCenter(mass, glass, decks, b); break;
    case 408722031: yorkWing(mass, bricks, glass, decks, b); break;
    case 407403093: lawBuilding(mass, bricks, glass, b); break;
    case 408624617: schoolWing(mass, bricks, glass, decks, b); break;
    case 408624601: freemasonGarage(mass, bricks, b, glass); break;
    case 408624605: condominiums(mass, bricks, b, glass, decks); break;
    case 408624623: edgeApartments(mass, bricks, glass, decks, b); break;
    case 408624616: boushLofts(mass, bricks, formwork, glass, decks, b); break;
    case 407403020: wainwright(mass, bricks, glass, decks, b); break;
    case 408722027: yorkTower(mass, bricks, glass, decks, b); break;
    case 335844961: yorkGarage(mass, bricks, glass, b, formwork, decks); break;
    case 407401873: heritageCourt(mass, bricks, b, glass); break;
    case 407401868: freemasonHarbour(mass, bricks, b, glass, shingles); break;
    case 407401893: westOffices(mass, bricks, b); break;
    case 407401900: taylorWhittle(mass, bricks, b); break;
    case 407401887: abbey(mass, bricks, b, glass, decks, shingles); break;
    case 407401888: abbeyNeighbor(mass, bricks, b, glass, decks); break;
    case 408624612: greensCorner(mass, bricks, glass, b); break;
    case bankId: boushBank(mass, bricks, glass, decks, b); break;
    default: return false;
  }
  return true;
}
