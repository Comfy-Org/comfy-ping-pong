import { visitorCentre, visitorId } from './VisitorCentre.js';
import { mainGarage, seldenArcade } from './MainArcade.js';
import { slover } from './Slover.js';
import { cityHallApproach } from './CityHallApproach.js';
import { buteCommons, yorkShops } from './WestYork.js';
import { myersHouse, rescueMuseum } from './FreemasonCorner.js';
import { addFreemason } from './Freemason.js';
import { collegeHall, gronerHouse } from './CollegePlace.js';
import { assembly } from './Assembly.js';
import { studentCenter } from './College.js';
import { courtHomes, stPaulsApartments } from './StPaulsApartments.js';
import { baylorHouse, facingFronts, freemasonBend, museumRow, museumFronts } from './FreemasonBend.js';
import { stPaulsCourt } from './StPauls.js';
import { southGarage } from './MacArthurSouth.js';
import { northGarage } from './MacArthur.js';
import { FRONTAGE } from '../materials.js';
import { around, brickBlock, face, storefront, windowBay } from './StreetFront.js';

const { masonry, lintel, cornice, slate, precast, recess, patina } = FRONTAGE;

// The upper shop sashes follow each short return on Freemason.
function cornerShops(mass, bricks, { ring }) {
  const floors = 2, front = 2;
  const top = 5 + 3.72 * floors;
  brickBlock(mass, bricks, ring, top, masonry[2]);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    band(0, w, top - 0.25, top + 0.08, 0.52, lintel, -0.38);
    if (w < 2) return;
    band(0, w, 3.89, 4.22, 0.44, precast);
    band(0, w, top - 0.74, top - 0.25, 0.31, cornice);
    const n = Math.max(1, Math.round(w / 4.48)), dx = w / n;
    for (let j = 0; j < n; j++) {
      const x = dx * (j + 0.5);
      storefront(f, x, dx - 0.54, dx > 3.2 && j === Math.floor(n / 2), i % 2 ? slate : patina);
      band(j * dx, j * dx + 0.23, 0, 3.89, 0.18, precast);
      for (let k = 0; k < floors; k++) {
        const y = 4.86 + 3.72 * k;
        windowBay(f, x, dx * 0.66, y, 2.56, i * 5 + j + k, 0, dx > 3.7 ? 3 : 2);
        band(x - dx * 0.36, x + dx * 0.36, y + 2.56, y + 2.79, 0.23, lintel);
      }
    }
  });
  const f = face(mass, ring[front], ring[front + 1]);
  const x = f.length / 2;
  f.band(x - 3.6, x + 3.6, top, top + 1.72, 0.07, masonry[2], -6.28);
  f.band(x - 3.86, x + 3.86, top + 1.72, top + 2.12, 0.44, lintel, -6.53);
  f.panel(x - 2.96, x + 2.96, top + 0.48, top + 1.34, recess, 0.13);
  for (let t = -2.8; t < 3; t += 0.46) f.band(x + t, x + t + 0.12, top + 0.48, top + 1.34, 0.21, precast);
}

// Align each hipped roof to the long rear wall. The dormers face
// Freemason even where the front steps back around the paired doors.
const houses = new Map([
  // OSM way, rear edge, entrance faces, roof depth, eave height, brick tone
  [407402064, [8, [2], 11.56, 8.08, 2]], // stepped Bank Street frontage
  [407402138, [0, [2], 13.59, 7.16, 0]],
]);

function freemasonHouses(mass, bricks, { ring, id }, [rear, entrances, depth, top, tint]) {
  brickBlock(mass, bricks, ring, top, masonry[tint]);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    band(0, w, top - 0.39, top, 0.38, lintel, -0.14);
    if (w < 1.74) return;
    const n = id === 407402064 && i === 2 ? 3 : Math.max(1, Math.round(w / 3.44)), dx = w / n;
    band(0, w, 0, 0.56, 0.11, precast);
    for (let j = 0; j < n; j++) {
      const x = dx * (j + 0.5);
      const door = entrances.includes(i) && (n > 3 ? j === 1 || j === n - 2 : j === Math.floor(n / 2));
      for (let k = 0; k < 2; k++) {
        const entry = !k && door, y = entry ? 0.15 : k * 3.42 + 0.94;
        const width = Math.min(1.55, dx * 0.61);
        windowBay(f, x, width, y, entry ? 2.58 : 1.91, i + j + k, 0, 1);
        if (entry) {
          band(x - 0.89, x + 0.89, 2.84, 3.06, 1.05, slate);
        } else {
          for (const s of [-1, 1]) {
            const t = x + s * (width / 2 + 0.19);
            f.panel(t - 0.15, t + 0.15, y, y + 1.91, slate, 0.086);
          }
        }
      }
    }
  });
  const { rect, point, length: w, band } = face(mass, ring[rear], ring[(rear + 1) % ring.length]);
  // The central bay on Bank projects beyond the main roof. Return a
  // smaller gable over its entrance and tuck the ridge into the hip.
  if (id === 407402064) {
    const bay = face(mass, ring[2], ring[3]);
    const half = bay.length / 2;
    const strip = r => bay.rect(half - r, half + r, 0.36, -5.5);
    mass.loft(strip(half + 0.2), strip(0.06), top, top + 2.65, slate, { cap: true, soffit: true });
    const end = r => bay.rect(half - r, half + r, 0.43, 0);
    mass.loft(end(half + 0.2), end(0.04), top, top + 2.65, precast);
    bay.band(-0.21, bay.length + 0.21, top - 0.38, top, 0.57, lintel);
  }
  const eaves = rect(-0.48, w + 0.48, 0.44, -depth - 0.41);
  mass.block(eaves, { base: top - 0.18, top, tone: cornice, soffit: true, edges: false });
  mass.loft(eaves, rect(4.26, w - 4.26, -5.92, -7.53),
    top, top + 3.68, slate, { cap: true });
  for (const x of [3.25, w - 3.25]) {
    band(x - 0.57, x + 0.57, top, top + 3.98, -5.42, masonry[2], -6.85);
    band(x - 0.72, x + 0.72, top + 3.98, top + 4.23, -5.28, cornice, -6.97);
  }
  if (id === 407402064) return;
  const n = w > 20 ? 4 : 2;
  for (let j = 0; j < n; j++) {
    const x = w / 2 + (j - (n - 1) / 2) * 4.1;
    const d = depth - 1.58;
    band(x - 1.02, x + 1.02, top, top + 2.87, -d + 3.54, lintel, -d);
    const front = face(mass, point(x + 1.02, -d), point(x - 1.02, -d));
    windowBay(front, 1.02, 1.3, top + 1.24, 1.41, j, 0, 1);
    mass.loft(rect(x - 1.24, x + 1.24, -d + 3.84, -d - 0.24), rect(x - 0.06, x + 0.06, -d + 3.84, -d - 0.24),
      top + 2.87, top + 3.69, slate, { cap: true, soffit: true });
  }
}

export function addDowntown(mass, b, bricks, surfaces) {
  const { glass, decks, shingles, formwork } = surfaces;
  if (cityHallApproach(mass, b, bricks, glass, decks, formwork)) return true;
  if (b.id === visitorId) visitorCentre(mass, b, surfaces);
  else if (b.id === 407402672) slover(mass, b, surfaces);
  else if (b.id === 407402910) seldenArcade(mass, b, surfaces);
  else if (b.id === 408470346) mainGarage(mass, b, surfaces);
  else if (b.id === 407403299) addFreemason(mass, bricks, b, shingles);
  else if (b.id === 407401982) myersHouse(mass, bricks, glass, b);
  else if (b.id === 407402042) rescueMuseum(mass, bricks, glass, b);
  else if (b.id === 407401707) assembly(mass, bricks, b, glass, decks);
  else if (b.id === 407401743) gronerHouse(mass, bricks, b);
  else if (b.id === 408624595) collegeHall(mass, bricks, b);
  else if (b.id === 407402893) studentCenter(mass, bricks, b, surfaces);
  else if (b.id === 407402143) southGarage(mass, bricks, glass, b, formwork);
  else if (b.id === 407402259) northGarage(mass, bricks, glass, b, formwork);
  else if ([407402136, 407402128, 407402105].includes(b.id)) stPaulsCourt(mass, bricks, glass, decks, b);
  else if (b.id >= 893883326 && b.id <= 893883329) stPaulsApartments(mass, bricks, glass, b, decks);
  else if (b.id === 407402900) buteCommons(mass, bricks, glass, b);
  else if (b.id === 407402838 || b.id === 408753399) yorkShops(mass, bricks, glass, b);
  else if (courtHomes(mass, bricks, glass, decks, b)) return true;
  else if (b.id === 407402283) baylorHouse(mass, bricks, glass, shingles, b);
  else if (b.id === 407402217 || b.id === 407403147) freemasonBend(mass, bricks, glass, shingles, b);
  else if (museumFronts.has(b.id) || facingFronts.has(b.id)) museumRow(mass, bricks, glass, shingles, b);
  else if (houses.has(b.id)) freemasonHouses(mass, bricks, b, houses.get(b.id));
  else if (b.id === 407402115) cornerShops(mass, bricks, b);
  else return false;
  return true;
}
