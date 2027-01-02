import { roundBayHouse } from './RoundBayHouse.js';
import {
  buteBayHouse, buteCorner, buteHouse, freemasonBay, freemasonPair, gable, mansardHouse, yarmouthHouse,
} from './FreemasonStone.js';
import { hunterHouse } from './HunterHouse.js';
import { brambletonCourt } from './BrambletonCourt.js';
import { dukeOutline, dukeWing } from './WestApartments.js';
import { belmont } from './Belmont.js';
import { deckOutline } from './BelmontDeck.js';
import { bendFootprint } from './FreemasonBend.js';
import { buteShops, dukeShops, yarmouthShops } from './FarragutShops.js';
import { fusionCorner, fusionFront } from './Fusion.js';
import { dukeStreet } from './DukeStreet.js';
import { graceCorner } from './FusionGrace.js';
import { olneyCorner } from './OlneyCorner.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, sash } from './StreetFront.js';
import { upperLights } from './SouthFronts.js';
import { plantScreen } from './GranbyRow.js';
import { roofSheets } from './parts.js';
import { dormerCheeks, rowDormer, terraceHip, terraceStack, yarmouthWall } from './Yarmouth.js';
import { gardenTower, kilnOutline, originalStudio, studioPiers } from './GlassStudio.js';
import {
  boushCanopy, boushGrace, boushStation, graceCafe, hallClerestory, hallCourt, hallOutline, paintedGarage, studioCorner,
} from './WestCivic.js';
import { studioRoof } from './StudioRoof.js';
import { studioSpan, studioTerrace } from './StudioTerrace.js';
import { belmontRoof, buteFlats, buteRow, deckFront, laneShop, laneStore, westUpper, westWall, yorkWorkshop } from './WestFront.js';
import { buteHouseBay, terraceCuts, terraceDormer, terraceWalls } from './WestHouses.js';

const { masonry, brick, slate, roofs, precast, lintel, bronze } = FRONTAGE;
const [red, clay, brown, buff] = masonry;

// Only the footprints wholly beyond the detailed fronts. Heights in metres
// are estimates by building type unless the map gives a height (null here).
// First comes the entrance edge of the OSM ring, then the height,
// main wall finish and (where different) masonry at grade.
const blocks = new Map([
  // The Olney corner and the two arms of the apartment court.
  [407403206, [7, 5.6, brown]], [1367399195, [7, null, precast, brown]],
  // Grace and Duke. The five-storey notched block is tagged white.
  [1180514588, [4, null, lintel, brown]],
  [407402909, [0, 7.6, clay]],
  [407402585, [9, 6.4, red]], [1180514589, [2, 7.2, precast, red]],
  [407402968, [13, 7.3, clay]], [407403018, [17, 7.3, red]],
  // Two matching residential wings around the
  // parking deck, the recreation halls and the block facing Farragut.
  [407403056, [0, 15.4, red, brown]],
  [407401925, [3, 15.4, red, brown]], [407401924, [4, 12.4, precast, brown]],
  [407401934, [2, 4.1, clay]], [407401693, [2, 7.4, buff, red]],
  [407402823, [0, 8.1, clay]],
  // Bute row and the detached houses around the Freemason bend.
  [407401919, [2, 9.5, brick[0]]],
  [407401926, [10, 7.4, buff]],
  [407401947, [16, 7.6, buff]],
  // Yarmouth to the Mews.
  [407403176, [3, 10.3, red]], [407401941, [8, 7.6, buff]],
  [407401953, [6, 9.8, red]], [407402941, [3, 7.6, clay]], [407401933, [14, 10.3, brick[0], brown]],
  [407403262, [5, 3.4, brown]],
]);

// Front and rear edges, walk centre, storeys and masonry along West Bute.
const buteFronts = new Map([
  [407401913, [0, 4, 1.31, 3, clay]], [407401914, [3, 1, 6.86, 2, red]],
  [407401917, [4, 2, 1.29, 1, buff]],
]);

// Main roof rectangles measured along an OSM edge and inwards from
// it. Keep the rear ells, bows and narrow side bays below the hips.
const houses = new Map([
  // edge, start, end, near, far, ridge rise
  [407401919, [1, 0.1, 28.3, 0, 7.7, 2.2]],
  [407401926, [10, -0.14, 9.73, 0, 11.24, 2.86]],
  [407401947, [14, 0.3, 14.4, 0, 22.2, 3.6]],
  [407403176, [3, 0.2, 44.4, 0, 14.1, 3.5]],
  [407401941, [7, 0.1, 12.6, 0, 9, 2.6]],
  [407401953, [3, 0.1, 20.7, 0, 9.2, 2.6]],
  [407402941, [0, 0, 11.9, 0, 17, 3.2]],
  [407401933, [9, 0.1, 20.2, 0, 48.2, 4]],
]);

// The long fronts of the Freemason and Yarmouth rows have gabled
// dormers. Index the street-facing slope on the hip, not the lot ring.
const dormers = new Map([
  [407401926, [0, 1]], [407401947, [0, 3]],
  [407403176, [0, 10]], [407402941, [1, 3]], [407401933, [1, 10]],
]);

function houseRoof(mass, bricks, glass, wall, hip, id, eaves) {
  const [i, l, r, front, back, rise] = hip;
  const { rect } = wall(i);
  const w = r - l, d = back - front;
  const dx = w >= d ? d * 0.36 : w * 0.495;
  const dz = w >= d ? d * 0.495 : w * 0.36;
  const lower = rect(l, r, -front, -back);
  const upper = rect(l + dx, r - dx, -front - dz, dz - back);
  mass.loft(lower, upper, eaves, eaves + rise, slate, { cap: true });
  const detailedHip = id === 407403176 || id === 407401926;
  if (detailedHip) terraceHip(mass, lower, dx, dz, eaves, rise);
  const ridge = rect(l + dx - 0.06, r - dx + 0.06, -front - dz + 0.06, dz - back - 0.06);
  mass.block(ridge, { base: eaves + rise - 0.08, top: eaves + rise + 0.09, tone: bronze, edges: false });

  // Stepped brick stacks along the ridge, clear of the narrow ells.
  const count = Math.max(w, d) > 40 ? 4 : 1;
  for (let j = 0; j < count; j++) {
    const t = (j + 0.68) / count;
    const x = l + w * (w >= d ? t : 0.44), z = -front - d * (w >= d ? 0.44 : t);
    const cap = eaves + rise + 0.78;
    const stack = (w, d) => rect(x - w, x + w, z + d, z - d);
    mass.block(stack(0.48, 0.32), { base: eaves, top: cap, tone: brown });
    if (detailedHip) {
      // The last stack meets the end hip below the other three.
      const fraction = Math.min((x - l) / dx, (r - x) / dx, (-front - z) / dz);
      terraceStack(mass, bricks, stack, eaves + rise * fraction, cap);
    }
    mass.block(stack(0.57, 0.41), {
      base: cap - 0.22, top: cap + 0.06, tone: red, roof: slate, edges: false,
    });
    for (const dx of [-0.235, 0.235]) {
      const flue = (r) => rect(x + dx - r, x + dx + r, z + r, z - r);
      mass.loft(flue(0.162), flue(0.122), cap + 0.06, cap + 0.38, clay);
      mass.block(flue(0.152), { base: cap + 0.38, top: cap + 0.45, tone: brown, roof: bronze, edges: false });
    }
  }

  if (!dormers.has(id)) return;
  const [side, n] = dormers.get(id);
  const slope = face(mass, lower[side], lower[(side + 1) % 4]);
  const run = side % 2 ? dx : dz;
  const sill = eaves + rise * 0.2, head = eaves + rise * 0.68;
  for (let j = 0; j < n; j++) {
    const x = (j + 1) * slope.length / (n + 1);
    const box = slope.rect(x - 0.82, x + 0.82, -run * 0.24, -run * 0.7);
    if (!detailedHip) mass.block(box, { base: sill, top: head, tone: lintel, edges: false });
    const gable = face(mass, box[0], box[1]);
    // Count in from the outer hip on the clipped Yarmouth row.
    const detailed = id === 407401933 ? j >= 4 : yarmouthWall(id, side);
    if (detailed) rowDormer(mass, gable, sill, head, detailedHip);
    if (detailedHip) {
      dormerCheeks(mass, gable, run, eaves, rise, head);
      terraceDormer(mass, glass, gable, box, sill, head, j);
    } else {
      sash(glass, gable, 0.82, 1.22, sill + 0.28, head - 0.15, j);
      gable.band(0.09, 1.55, sill + 0.18, sill + 0.28, 0.148, precast);
    }
    for (const a of [0.115, 1.525]) gable.band(a - 0.06, a + 0.06, sill, head, 0.104, lintel);
    gable.band(-0.09, 1.73, head - 0.1, head, 0.145, lintel);
    const section = (l, r) => gable.rect(l, r, 0.1, -run * 0.65);
    mass.loft(section(-0.08, 1.72), section(0.79, 0.85), head, head + 0.68, lintel);
    for (const s of [-1, 1]) {
      const t = 0.82 + s * 0.91;
      mass.loft(section(t - 0.11, t + 0.11), section(0.71, 0.93), head, head + 0.74, bronze, { cap: true });
    }
  }
}

// Duke's rear bay narrows at the dogleg. Keep the raised strip
// inside both parapets, with enough space for the rakes and gutter.
// Infer a shallow ridge and steel lights like the boulevard workshops.
function dukeMonitor(mass, bricks, glass, decks, yard, base, id) {
  const ring = yard.rect(1.15, 10.81, -1.1, -34.1);
  const foot = base + 0.42, top = base + 3.4, eave = top + 0.15;
  const cuts = [];
  upperLights(mass, glass, ring, foot, top, id, bricks, brown, cuts);
  mass.block(cuts, { base: foot, top, tone: brown, edges: false });
  const curb = yard.rect(0.94, 11.02, -0.89, -34.31);
  mass.block(curb, { base, top: foot, tone: brown, roof: slate, edges: false });
  around(mass, curb, ({ length, point }) => {
    brickFace(bricks, point(0), point(length), foot, brown, base + 0.16);
  });
  yard.band(0.89, 11.07, base + 0.03, base + 0.16, -0.84, slate, -34.36);

  const front = face(mass, ring[0], ring[1]), side = face(mass, ring[1], ring[2]);
  const rise = 1.54, half = front.length / 2;
  gable(mass, bricks, decks, front, side.length, eave, rise, brown, true, slate);
  for (const end of [front, face(mass, ring[2], ring[3])]) {
    // A folded drip and tilted blades under each peak.
    end.band(half - 0.84, half + 0.84, eave + 0.19, eave + 0.96, 0.074, precast);
    end.panel(half - 0.75, half + 0.75, eave + 0.26, eave + 0.89, bronze, 0.086);
    const blade = d => end.rect(half - 0.74, half + 0.74, d, d - 0.036);
    for (let k = 0; k < 5; k++) {
      const y = eave + 0.285 + k * 0.12;
      mass.loft(blade(0.207), blade(0.126), y, y + 0.081, slate, { cap: true, soffit: true });
    }
    end.band(half - 0.92, half + 0.92, eave + 0.14, eave + 0.23, 0.22, lintel);
  }

  // Drain each slope down the quarter piers between the eight
  // window groups. Stop the shoes above the main roof membrane.
  for (const wall of [side, face(mass, ring[3], ring[0])]) {
    const { length, band, rect } = wall;
    // Three sheet pans per steel bay. Tuck the tops under the ridge.
    for (let j = 1; j < 24; j++) {
      const x = length * j / 24;
      const seam = d => rect(x - 0.018, x + 0.018, d, d - 0.18);
      mass.loft(seam(0), seam(0.08 - half), eave + 0.11, eave + rise + 0.11 - 0.08 * rise / half,
        slate, { soffit: true });
    }
    const trough = d => rect(-0.17, length + 0.17, d, 0.1);
    mass.loft(trough(0.32), trough(0.49), eave - 0.09, eave + 0.045, slate, { soffit: true });
    band(-0.17, length + 0.17, eave + 0.045, eave + 0.082, 0.51, bronze, -0.06);
    for (const x of [length / 4, 3 * length / 4]) {
      const pipe = d => rect(x - 0.062, x + 0.062, d, d - 0.124);
      band(x - 0.062, x + 0.062, base + 0.29, eave - 0.09, 0.389, slate, 0.265);
      mass.loft(pipe(0.59), pipe(0.389), base + 0.074, base + 0.29, slate, { soffit: true });
      for (const y of [foot + 0.49, top - 0.62]) {
        band(x - 0.096, x + 0.096, y, y + 0.064, 0.402, bronze, 0.21);
      }
    }
  }
}

export function westEdge(mass, bricks, b, glass, decks, colliders) {
  if (b.id === 407402840) {
    const islands = boushCanopy(mass, bricks, decks, b.ring);
    colliders?.push(...islands);
    return true;
  }
  if (b.id === 407402597 || b.id === 407402844) {
    boushStation(mass, bricks, glass, decks, b.ring, b.id === 407402844);
    return true;
  }
  if (b.id === 407403087) {
    buteBayHouse(mass, bricks, glass, decks, b.ring);
    return true;
  }
  if (b.id === 407401937) {
    freemasonBay(mass, bricks, glass, decks, b.ring);
    return true;
  }
  if (b.id === 407403066) {
    freemasonPair(mass, bricks, glass, decks, b.ring);
    return true;
  }
  if (b.id === 407401918) {
    yarmouthHouse(mass, bricks, glass, decks, b.ring);
    return true;
  }
  if (b.id === 407401931) {
    mansardHouse(mass, bricks, glass, decks, b.ring);
    return true;
  }
  if (b.id === 407401906) {
    hunterHouse(mass, bricks, glass, decks, b.ring);
    return true;
  }
  if (b.id === 407401909) {
    roundBayHouse(mass, bricks, glass, decks, b.ring);
    return true;
  }
  if (b.id === 407402066) {
    yarmouthShops(mass, bricks, glass, decks, bendFootprint(b));
    return true;
  }
  if (b.id === 407401923) {
    yorkWorkshop(mass, bricks, glass, decks, b.ring);
    return true;
  }
  const row = buteFronts.get(b.id);
  if (row) {
    buteRow(mass, bricks, glass, decks, b.ring, ...row);
    return true;
  }
  if (b.id === 407402751) {
    laneStore(mass, bricks, glass, b.ring);
    return true;
  }
  if (b.id === 407401920) {
    buteHouse(mass, bricks, glass, decks, b.ring);
    return true;
  }
  if (b.id === 407401921) {
    buteFlats(mass, bricks, glass, decks, b.ring);
    return true;
  }
  if (b.id === 408753402) {
    belmont(mass, bricks, b, glass, decks);
    return true;
  }
  if (b.id === 6144344) {
    brambletonCourt(mass, bricks, b, glass, decks);
    return true;
  }
  if (b.id === 1273191022) {
    graceCafe(mass, bricks, glass, decks, b.ring);
    return true;
  }
  if (b.id === 407403304) {
    paintedGarage(mass, bricks, decks, b.ring);
    return true;
  }
  if (b.id === 407402750) {
    boushGrace(mass, bricks, glass, decks, b.ring);
    return true;
  }
  if (b.id === 1390753088) {
    dukeStreet(mass, glass, bricks, decks, b.ring);
    return true;
  }
  const finish = blocks.get(b.id);
  if (!finish) return false;
  const { holes, id } = b;
  const [entrance, height, tone, foot = tone] = finish;
  const top = height ?? b.top;
  if (id === 407401934 || id === 407403262) {
    laneShop(mass, bricks, glass, decks, b.ring, { entrance, top, tone, york: id === 407401934 });
    return true;
  }
  const hip = houses.get(id);
  const base = foot === tone ? 0 : top / Math.max(2, Math.round(top / 3.65));
  const deck = id === 407401924;
  const duke = id === 407402909;
  const ring = duke ? dukeShops(mass, bricks, glass, b.ring, top, tone) : b.ring;
  const hall = id === 407401693;
  const studio = id === 407402585;
  const wall = i => face(mass, ring[i], ring[(i + 1) % ring.length]);
  if (id === 407401926) {
    // Keep the last Bute stoop on the axis of its brick path.
    const front = wall(entrance);
    const cuts = terraceCuts(mass, bricks, front, { id, top, tone, base, foot });
    westWall(mass, glass, front, id, entrance, top, true, true, true);
    buteCorner(mass, bricks, glass, decks, ring, cuts, top, tone);
    houseRoof(mass, bricks, glass, wall, hip, id, top);
    return true;
  }
  const terrace = terraceWalls.get(id);
  const bay = id === 407401919;
  const outline = id === 1180514588 ? dukeOutline(ring)
    : id === 1180514589 ? studioTerrace(mass, glass, bricks, ring, top)
    : bay ? buteHouseBay(mass, glass, ring, top)
    : hall ? hallOutline(mass, bricks, ring, base, top, foot, tone)
    : deck ? deckOutline(ring, bricks, base, foot)
    : terrace ? ring.flatMap((p, i) => terrace.includes(i)
      ? [p, ...terraceCuts(mass, bricks, wall(i), { id, top, tone, base, foot })] : [p])
    : studio ? kilnOutline(mass, glass, bricks, ring, top, tone) : ring;
  const wing = id === 407403056 || id === 407401925;
  const brickEnd = id === 407403056 ? 1 : 2;
  const park = id === 407402823;
  if (park) buteShops(mass, bricks, glass, ring, top, tone);
  else if (wing) deckFront(mass, bricks, glass, ring, entrance, brickEnd, top);
  else if (deck) belmontRoof(mass, glass, decks, ring, outline, top, tone);
  else if (!duke) mass.block(outline, { holes, top, tone, roof: hip ? slate : roofs[1] });
  const home = Boolean(hip) || b.kind === 'residential';
  const tower = id === 1180514589 && gardenTower(mass, bricks, glass, wall(3), wall(4), top);
  for (const loop of [ring, ...holes]) {
    around(mass, loop, (f, i) => {
      if (bay && i >= 3 && i <= 5) return;
      if (wing && (i === entrance || i === brickEnd)) return;
      if ((park || duke) && i === entrance) return;
      if (id === 407403206 && [3, 5, 6, 7].includes(i)) return;
      if (studio && i < 7) return;
      if (studio && i <= 11) return originalStudio(mass, glass, bricks, f, i, top);
      let start = loop[i], end = loop[(i + 1) % loop.length];
      if (tower && (i === 3 || i === 4)) {
        if (i === 3) end = tower.garden;
        else start = tower.side;
        f = face(mass, start, end);
      }
      if (tower && (i === 2 || i === 3)) {
        const [l, r] = studioSpan(f.length, i);
        start = f.point(l);
        end = f.point(r);
      }
      // The white brick wings have their own base, including the
      // corner where the sidewalk cuts back the first pier.
      if (id === 1180514588 && (i === 2 || i === 6)) return dukeWing(mass, bricks, glass, f, top);
      // The red brick continues past the porch roof on the entry wall.
      const porch = loop === ring && hall && i === entrance;
      const inset = loop === ring && terrace?.includes(i);
      if (!deck && !inset && !(hall && hallCourt(i))) {
        // Continue the bond across the narrow strip beyond the bay.
        const bond = bay && i === 6 ? { offset: -f.length } : undefined;
        brickFace(bricks, start, end, porch ? top : base || top, foot, 0, bond);
      }
      if (!inset && base && (tone === red || (tone === brick[0] && yarmouthWall(id, i)))) {
        brickFace(bricks, start, end, top, tone, base);
      }
      const front = loop === ring && (i === entrance || (id === 407401933 && [10, 12, 16, 18].includes(i)));
      if (id === 1367399195 && i >= 5) return fusionFront(mass, glass, bricks, f, i, top);
      westWall(mass, glass, f, id, i, top, front, home, inset);
    });
  }
  if (!deck && !hip && !holes.length) roofSheets(decks, ring, top + 0.024, entrance);
  if (hip) houseRoof(mass, bricks, glass, wall, hip, id, top);

  // Separate the tall spans from their lower wings without filling
  // courts or extending any ground-floor wall across the walk.
  const upper = (i, l, r, front, back, high, colour) => {
    const outline = wall(i).rect(l, r, -front, -back);
    mass.block(outline, { base: top, top: high, tone: colour, roof: roofs[0] });
    roofSheets(decks, outline, high + 0.024, 0);
    westUpper(mass, glass, outline, id, top, high);
    return outline;
  };
  switch (id) {
    case 407402823:
      plantScreen(mass, decks, wall(entrance).rect(9, 17, -12, -16), top, 1.28);
      break;
    case 407401693: {
      // Only the face overlooking the pedestrian link and the near
      // strip of the court roof lie fully inside the west perimeter.
      const high = 13.4;
      const court = upper(15, 1, 47.7, 1, 53.2, high, red);
      const link = face(mass, court[3], court[0]);
      brickFace(bricks, court[3], court[0], high, red, top);
      hallClerestory(mass, link, top, high);
      for (const x of [16, 36]) plantScreen(mass, decks, link.rect(x - 3, x + 3, -3, -6), high, 1.18);
      upper(15, 55.6, 75.1, 0, 45.8, 11.6, clay);
      break;
    }
    case 407402585:
      // The high screen sits behind the court, clear of the entry lantern.
      upper(9, 17.6, 26.1, 6.8, 21.6, 9.8, bronze);
      break;
    case 1180514589:
      studioCorner(mass, wall(2), wall(3));
      studioPiers(bricks, wall(2));
      studioRoof(mass, decks, wall(3), top);
      break;
    case 407403206: olneyCorner(mass, glass, decks, ring, top); break;
    case 1367399195:
      fusionCorner(mass, wall(5), wall(6), top);
      graceCorner(mass, wall(6), wall(7), top);
      for (const x of [16, 58]) plantScreen(mass, decks, wall(5).rect(x, x + 7, -6, -10), top, 1.18);
      break;
    case 1180514588:
      plantScreen(mass, decks, wall(0).rect(6, 12, -4, -9), top, 1.45);
      break;
    case 407403056:
    case 407401925:
      // Keep the plant behind the lower parapet, clear of the mansard.
      for (const x of [16, 33]) plantScreen(mass, decks, wall(entrance).rect(x, x + 5, -5, -8.7), top, 1.21);
      break;
    case 407402909:
      dukeMonitor(mass, bricks, glass, decks, wall(7), top, id);
      break;
  }
  return true;
}
