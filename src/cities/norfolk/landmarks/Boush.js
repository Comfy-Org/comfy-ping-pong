import { boushDeck, harbourPlace, plumeAnnex, quayHouse, townPoint } from './BoushPlume.js';
import { harborCourt, harborHeights } from './HarborHeights.js';
import { mainTower, plumeDeck, tradeCenter } from './BoushMain.js';
import { bankId, boushBank } from './BoushBank.js';
import { condominiums, copperRoof } from './BoushCondominiums.js';
import { boushLofts, greensCorner } from './GreensCourt.js';
import { freemasonRow } from './FreemasonRow.js';
import { glissonHouse, taylorWhittle, westOffices } from './WestFreemason.js';
import { abbey, abbeyNeighbor } from './FreemasonAbbey.js';
import { freemasonDeck, mewsTower } from './FreemasonGarage.js';
import { lawBuilding, schoolWing } from './BoushGateway.js';
import { yorkTower, yorkWing } from './YorkTower.js';
import { roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { wainwright } from './Wainwright.js';
import { yorkGarage } from './YorkGarage.js';
import { edgeApartments } from './EdgeApartments.js';
import { face, brickFace, lights, storefront, balcony } from './StreetFront.js';
import { freemasonHarbour, heritageCourt } from './FreemasonHarbour.js';

const { lintel, precast, masonry, slate } = FRONTAGE;

// A low membrane roof behind each brick shoulder. Return the raking
// cornice on the ends and leave an open well inside the metal cap.
function wingRoof(mass, decks, { rect }, l, r, front, back, height) {
  const rim = d => rect(l - d, r + d, front + d, back - d);
  const inner = rim(-0.38).reverse();
  const base = height - 1.21;
  roofSheets(decks, rim(-0.35), base + 0.025, 0, 0.84);
  mass.block(rim(0.04), { base, top: height - 0.22, holes: [inner], tone: precast, edges: false });
  mass.loft(rim(0.04), rim(0.36), height - 0.44, height - 0.22, lintel);
  mass.block(rim(0.36), { base: height - 0.22, top: height - 0.08, holes: [inner], tone: lintel, edges: false });
  mass.block(rim(0.42), { base: height - 0.08, top: height, holes: [inner], tone: slate, soffit: true, edges: false });
}

// The street wing wraps the open decks. Carry the brick bond down
// into the reveals around the three-storey oriel and balcony stacks.
function freemasonGarage(mass, bricks, { ring }, glass, decks) {
  const f = face(mass, ring[10], ring[11]);
  const { band, rect, point, length: w } = f;
  const left = 18.1, right = 27.6;
  freemasonDeck(mass, bricks, f, ring);
  mewsTower(mass, bricks, glass, ring, decks);

  const pier = (l, r, base, top, front, tone) => {
    band(l, r, base, top, front, tone, -0.96);
    const [a, b, c, d] = rect(l, r, front, -0.96);
    for (const [p, q, offset] of [[a, b, l], [b, c, r], [d, a, l - front - 0.96]]) {
      brickFace(bricks, p, q, top, tone, base, { offset, rise: base });
    }
  };
  for (const [l, r, front, height, tone] of [
    [0, 9, 0, 17.51, masonry[2]], [9, left, 0.13, 18.32, masonry[0]],
    [right, 35.1, -0.34, 17.26, masonry[2]], [35.1, w, 0.04, 18.03, masonry[2]],
  ]) {
    const x = (l + r) / 2, oriel = l === 9, back = r === w ? -6.54 : -6.85;
    const half = Math.min((r - l) / 2 - 0.91, oriel ? 2.86 : 2.19);
    const a = x - half, b = x + half, head = height - 1.21;
    band(l, r, 0, head, -0.92, masonry[0], back);
    pier(l, a, 0, head, front, tone);
    pier(b, r, 0, head, front, tone);
    if (r <= left) {
      storefront(face(mass, point(a, -0.68), point(b, -0.68)), half, 2 * half, true, FRONTAGE.awnings[0]);
      pier(a, b, 3.86, 4.56, front, tone);
    } else {
      pier(a, b, 0, 4.56, front, tone);
      for (let k = 1; k <= 4; k++) band(l, r, k * 0.9, k * 0.9 + 0.08, front + 0.06, tone, front);
    }
    const depth = oriel ? 0.59 : front - 0.48;
    const inset = face(mass, point(a, depth), point(b, depth));
    if (oriel) band(a, b, 4.31, head, 0.55, lintel, -0.96);
    let sill = 4.56;
    for (let k = 0; k < 3; k++) {
      const y = 5.17 + 3.62 * k;
      if (!oriel) {
        pier(a, b, sill, y, front, tone);
        balcony(f, x, 2 * half, y, front + 0.39);
        band(a, b, y - 0.16, y, front, lintel, -0.95);
      }
      lights(glass, inset, 0, 2 * half, y, y + 2.68, oriel ? 4 : 3, lintel, k);
      inset.band(0, 2 * half, y + 1.88, y + 1.98, 0.13, lintel);
      sill = y + 2.68;
    }
    if (!oriel) pier(a, b, sill, head, front, tone);
    band(l, r, head - 0.23, head, front + (oriel ? 0.63 : 0.24), lintel, -0.96);
    wingRoof(mass, decks, f, l, r, front, back, height);
    if (r === w) {
      const side = face(mass, ring[11], ring[12]);
      brickFace(bricks, ring[11], ring[12], head, tone);
      for (let k = 0; k < 3; k++) {
        const y = 5.17 + 3.62 * k;
        side.band(1.26, 5.14, y - 0.32, y + 2.84, 0.055, lintel);
        lights(glass, side, 1.4, 5, y, y + 2.68, 3, lintel, k);
      }
    }
  }

  // Four pale window stacks sit back between narrow brick fins over
  // the arch. The paired dormers straddle the same centre line.
  band(left, right, 6.31, 12.95, -0.92, masonry[0], -6.85);
  pier(left, right, 6.31, 6.86, 0, masonry[0]);
  const pitch = (right - left - 0.56) / 4;
  for (let i = 0; i <= 4; i++) {
    const l = left + i * pitch;
    pier(l, l + 0.56, 6.86, 12.95, 0, masonry[0]);
    if (i === 4) break;
    band(l + 0.56, l + pitch, 6.86, 12.95, -0.18, lintel, -0.95);
    const window = face(mass, point(l + 0.56, -0.17), point(l + pitch, -0.17));
    for (const y of [7.06, 10.21]) lights(glass, window, 0, window.length, y, y + 1.86, 1, lintel, i);
  }
  copperRoof(mass, glass, decks, f, left, right, 6.85, 2);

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
  band(left, right, 4.09, 6, -0.64, FRONTAGE.recess, -6.87);
  band(left, right, 0, 5.97, -6.86, FRONTAGE.tires, -7.14);
  for (const d of [-1.2, -3.63, -5.91]) band(left + 0.92, right - 0.92, 3.6, 3.71, d, lintel, d - 0.14);
}

export function addBoush(mass, b, bricks, { glass, decks, shingles, formwork }) {
  switch (b.id) {
    case 408624593: harborHeights(mass, bricks, glass, decks, b.ring); break;
    case 408624592: harborCourt(mass, bricks, glass, decks, b.ring); break;
    case 407401867: quayHouse(mass, bricks, formwork, decks, b); break;
    case 407402905: townPoint(mass, formwork, glass, decks, b); break;
    case 613609602: plumeAnnex(mass, bricks, glass, decks, b); break;
    case 407401890: harbourPlace(mass, bricks, glass, decks, b); break;
    case 407401872:
    case 407402959: boushDeck(mass, formwork, glass, decks, b, bricks); break;
    case 408473923: mainTower(mass, formwork, glass, decks, b); break;
    case 408473924: plumeDeck(mass, formwork, glass, decks, b); break;
    case 407401717: tradeCenter(mass, formwork, glass, decks, b); break;
    case 408722031: yorkWing(mass, bricks, glass, decks, b); break;
    case 407403093: lawBuilding(mass, bricks, glass, b, shingles); break;
    case 408624617: schoolWing(mass, bricks, glass, decks, b); break;
    case 408624601: freemasonGarage(mass, bricks, b, glass, decks); break;
    case 408624605: condominiums(mass, bricks, b, glass, decks); break;
    case 408624623: edgeApartments(mass, bricks, glass, decks, b); break;
    case 408624616: boushLofts(mass, bricks, formwork, glass, decks, b); break;
    case 407403020: wainwright(mass, bricks, glass, decks, b); break;
    case 408722027: yorkTower(mass, bricks, glass, decks, b); break;
    case 335844961: yorkGarage(mass, bricks, glass, b, formwork, decks); break;
    case 407401873: heritageCourt(mass, bricks, b, glass, shingles); break;
    case 407401868: freemasonHarbour(mass, bricks, b, glass, shingles); break;
    case 407401893: westOffices(mass, bricks, b); break;
    case 407402054: glissonHouse(mass, bricks, shingles, b); break;
    case 407403217: freemasonRow(mass, bricks, glass, shingles, b.ring); break;
    case 407401900: taylorWhittle(mass, bricks, b); break;
    case 407401887: abbey(mass, bricks, b, glass, decks, shingles); break;
    case 407401888: abbeyNeighbor(mass, bricks, b, glass, decks); break;
    case 408624612: greensCorner(mass, bricks, formwork, glass, decks, b); break;
    case bankId: boushBank(mass, bricks, glass, decks, b); break;
    default: return false;
  }
  return true;
}
