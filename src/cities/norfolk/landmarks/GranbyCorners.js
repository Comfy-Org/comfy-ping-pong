import * as THREE from 'three';
import { cornerWindows, terrace } from './GranbyTerrace.js';
import { granbyLofts } from './GranbyLofts.js';
import { james, metro } from './GranbyFreemason.js';
import { roofSheets } from './parts.js';
import { FRONTAGE, leafTints } from '../materials.js';
import { around, brickBlock, brickFace, canopy, face, lights, shopWindows, windowBay } from './StreetFront.js';

const { bronze, lintel, precast, cornice, slate, silver, tires, masonry, roofs, windows, sky } = FRONTAGE;

// The long view down the Scope steps ends on the short east wing
// across Monticello. A white stair tower divides the steel sashes.
// The dark openings at grade turn the brick service wing along Bute.
function loftReturn({ mass, brick, formwork }, glass, decks, lower, upper, base, top) {
  const lane = face(mass, lower[5], lower[0]);
  const { length: w, band, panel } = lane;
  brickFace(brick, lower[5], lower[0], base, masonry[1]);
  band(0, w, 0, 0.46, 0.14, roofs[0]);
  band(0, w, base - 0.38, base, 0.22, lintel, -0.25);
  band(0, w, base, base + 0.17, 0.1, cornice, -0.22);
  for (const x of [2.37, 6.06, 15.96]) {
    lights(glass, lane, x - 1.39, x + 1.39, 1.09, 3.81, 4, bronze);
    panel(x - 1.4, x + 1.4, 2.82, 2.93, bronze, 0.094);
    band(x - 1.48, x + 1.48, 0.94, 1.08, 0.17, precast);
  }
  shopWindows(lane, 10.76, 4.12, true);
  band(8.04, 13.48, 3.72, 4.09, 1.28, slate);
  band(8.04, 13.48, 4.09, 4.2, 1.31, silver);

  const end = face(mass, upper.at(-1), upper[0]);
  // From the reflecting terrace the stair divides a shallow north
  // return from the wider ribbon windows overlooking the court.
  // Carry the spandrels out past the glazing to expose real reveals.
  const pitch = (top - base) / 4;
  for (const [left, right, out] of [[0, 7.73, 0.34], [11.74, end.length, 0.83]]) {
    const l = left + 0.58, r = right - 0.58;
    const stone = (a, b, low, high) => {
      end.band(a, b, low, high, out, precast);
      brickFace(formwork, end.point(a, out), end.point(b, out), high,
        FRONTAGE.exchangeStone, low, { scale: 1.4 });
    };
    stone(left, l, base, top);
    stone(r, right, base, top);
    let bottom = base;
    for (let i = 0; i < 4; i++) {
      const y = base + i * pitch + 0.61, head = y + 2.14;
      stone(l, r, bottom, y);
      lights(glass, end, l, r, y, head, 6, slate, i);
      end.panel(l, r, head - 0.68, head - 0.61, silver, 0.09);
      end.band(l, r, y - 0.1, y, out + 0.08, cornice);
      end.band(l, r, head, head + 0.12, out + 0.04, slate);
      end.band((l + r) / 2 - 0.06, (l + r) / 2 + 0.06, y, head, 0.24, silver);
      bottom = head + 0.12;
    }
    const parapet = top + (left ? 0.18 : 0.67);
    stone(l, r, bottom, top);
    end.band(left, right, top, parapet, out, lintel, -0.38);
    end.band(left, right, parapet, parapet + 0.13, out + 0.08, silver, -0.46);
  }
  // The narrow glass slot rises to a lower roof between two unequal
  // blades. Turn the textured stair walls back over the service roof.
  end.band(7.73, 11.74, base, top + 1.92, 0.18, slate, -4.6);
  const stair = face(mass, end.point(8.56, 0.18), end.point(9.61, 0.18));
  for (let i = 0; i < 4; i++) {
    const y = base + i * pitch;
    lights(glass, stair, 0, stair.length, y + 0.23, y + pitch, 1, slate, i);
  }
  lights(glass, stair, 0, stair.length, top + 0.23, top + 1.83, 1, slate);
  for (const [l, r, rise, out] of [[7.73, 8.56, 2.32, 1.12], [9.61, 11.74, 3.14, 1.66]]) {
    const head = top + rise, box = end.rect(l, r, out, -4.67);
    mass.block(box, { base, top: head, tone: precast, roof: roofs[1] });
    around(mass, box, (wall, i) => {
      const start = i === 2 ? top : base;
      brickFace(formwork, wall.point(0), wall.point(wall.length), head,
        FRONTAGE.exchangeStone, start, { scale: 1.4 });
    });
    end.band(l - 0.06, r + 0.06, head, head + 0.15, out + 0.11, silver, -4.78);
    roofSheets(decks, box, head + 0.17, 0);
  }
}

// Across from the Scope stair the two wings turn into a recessed
// court. Keep both street ends full height, but pull the top floor
// back behind a continuous terrace between the two end piers.
function courtRoof(mass, glass, decks, upper, shoulder, top) {
  const short = face(mass, upper[0], upper[1]);
  const long = face(mass, upper[1], upper[2]);
  const rim = [upper[0], short.point(1.25), short.point(1.25, -1.76),
    short.point(short.length + 1.84, -1.76), long.point(long.length - 2.34, -1.84),
    long.point(long.length - 2.34), upper[2]];
  const crown = [...rim, ...upper.slice(3)];
  mass.block(crown, { base: shoulder, top, tone: lintel, roof: roofs[1] });
  roofSheets(decks, crown, top + 0.024, 2);
  roofSheets(decks, [upper[0], upper[1], upper[2], ...rim.slice(1, -1).reverse()], shoulder + 0.024, 1);
  for (let i = 0; i < rim.length - 1; i++) {
    const f = face(mass, rim[i], rim[i + 1]);
    const w = f.length;
    if (i === 2 || i === 3) {
      lights(glass, f, 0.18, w - 0.18, shoulder + 0.23, top - 0.39, Math.round(w / 0.89), slate, i);
      f.band(0, w, top - 0.42, top - 0.26, 0.57, slate);
      f.band(0, w, top - 0.26, top + 0.06, 0.64, lintel);
    }
    f.band(0, w, top, top + 0.18, 0.13, silver, -0.22);
  }
}

// Broad groups of steel lights share a lintel. Cast the piers and
// spandrels in front of the glass so the reveals read from the plaza.
function courtFront({ formwork }, glass, wall, shop, base, shoulder, n) {
  const w = wall.length, pitch = w / n;
  const pier = (a, b, y, h, depth) => {
    wall.band(a, b, y, h, depth, precast);
    brickFace(formwork, wall.point(a, depth), wall.point(b, depth), h,
      FRONTAGE.exchangeStone, y, { scale: 0.86, offset: a, rise: y });
  };
  for (let j = 0; j <= n; j++) {
    const l = Math.max(0, j * pitch - 0.38), r = Math.min(w, j * pitch + 0.38);
    pier(l, r, base, shoulder, 0.52);
    wall.band(l, r, 0, 4.18, -0.08, lintel, -0.74);
    if (j === n) break;
    const end = (j + 1) * pitch - 0.38;
    let bottom = base;
    for (let row = 0; row < 3; row++) {
      const sill = base + 0.58 + row * 3.49, head = sill + 2.28;
      pier(r, end, bottom, sill, 0.32);
      lights(glass, wall, r, end, sill, head, 6, slate, row + j);
      wall.panel(r, end, head - 0.71, head - 0.63, silver, 0.1);
      wall.band(r, end, sill - 0.13, sill, 0.41, cornice);
      wall.band(r, end, head, head + 0.12, 0.32, slate);
      bottom = head + 0.12;
    }
    pier(r, end, bottom, shoulder, 0.32);
    const a = j * shop.length / n, b = (j + 1) * shop.length / n;
    lights(glass, shop, a + 0.14, b - 0.14, 0, 4.12, 6, bronze, j);
    shop.band(a, b, 2.95, 3.09, 0.16, slate);
    const mid = (a + b) / 2;
    for (const [left, right] of [[a, mid - 1], [mid + 1, b]]) {
      shop.band(left, right, 0, 0.42, 0.16, slate);
    }
  }
  wall.band(0, w, 3.91, 4.33, 0.89, slate, -0.74);
  wall.band(0, w, 4.33, base, 0.44, lintel);
  wall.band(0, w, shoulder, shoulder + 0.62, 0.47, lintel, -0.16);
  wall.band(0, w, shoulder + 0.62, shoulder + 0.76, 0.53, silver, -0.23);
}

function charlotteBays(glass, wall, shop, base, top) {
  const n = Math.round(wall.length / 4.1);
  const pitch = wall.length / n, bay = shop.length / n;
  wall.band(0, wall.length, top - 0.48, top - 0.34, 0.13, slate);
  wall.band(0, wall.length, top - 0.34, top + 0.1, 0.26, lintel, -0.26);
  wall.band(0, wall.length, top + 0.1, top + 0.22, 0.31, cornice, -0.33);
  for (let j = 0; j < n; j++) {
    const l = j * pitch + 0.38, r = (j + 1) * pitch - 0.38;
    for (let row = 0; row < 4; row++) {
      const sill = base + 0.6 + row * 3.49, head = sill + 2.15;
      lights(glass, wall, l, r, sill, head, 4, slate, row + j);
      wall.panel(l, r, head - 0.68, head - 0.6, silver, 0.1);
      wall.band(l - 0.1, r + 0.1, sill - 0.13, sill, 0.23, cornice);
      wall.band(l, r, head, head + 0.12, 0.15, precast);
    }
    const a = j * bay, b = a + bay;
    const floor = j === Math.floor(n / 2) ? 0 : 0.48;
    lights(glass, shop, a + 0.26, b - 0.26, floor, 4.15, 4, bronze, j);
    shop.band(a + 0.24, b - 0.24, 2.97, 3.1, 0.14, slate);
    if (floor) shop.band(a, b, 0, floor, 0.14, slate);
  }
}

// The three upright crowns stand in a notch in the lot, behind
// the mapped building line. Keep the full Bute footway outside it.
function cypressCourt(mass, bute) {
  bute.band(1.22, 10.6, 0, 0.34, 0, cornice, -2.32);
  bute.band(1.39, 10.43, 0.34, 0.38, -0.14, bronze, -2.18);
  for (const [x, height] of [[4.95, 12.4], [6.82, 16.5], [8.74, 14.8]]) {
    bute.band(x - 0.12, x + 0.12, 0.38, 2.2, -1.02, bronze, -1.26);
    // A broad lower crown tapering to a narrow leader. Break the
    // profile into short uneven sprays, sharing rings between lifts.
    const lifts = 36;
    const crown = i => Array.from({ length: 18 }, (_, j) => {
      const a = j * Math.PI / 9, t = i / lifts;
      const flare = 0.57 + 0.43 * Math.min(1, 11 * t);
      const spray = 1 + 0.12 * Math.sin(j * 23 + i * 41 + x) + 0.07 * Math.cos(j * 7 - i * 12);
      const r = 0.79 * flare * spray * Math.pow(1.001 - t * t, 0.79);
      return bute.point(x + r * Math.cos(a), -1.14 - r * Math.sin(a));
    });
    const y = i => 0.85 + (height - 0.85) * i / lifts;
    let lower = crown(0);
    for (let i = 1; i <= lifts; i++) {
      const upper = crown(i);
      mass.loft(lower, upper, y(i - 1), y(i), leafTints[4], { soffit: i === 1, cap: i === lifts });
      lower = upper;
    }
  }
}

// The Bute wing steps down twice from the white stair tower. The
// two-storey shop occupies just the western end of the diagonal lot.
function buteWing({ mass, brick, formwork }, glass, decks, front, bute, w, base, notch) {
  const height = 7.38, turn = 10.6;
  const corner = [front.point(w), front.point(front.length), ...notch.slice(0, 3), front.point(w, -10.88)];
  mass.block(corner, { base, top: height, tone: lintel, roof: roofs[1] });
  roofSheets(decks, corner, height + 0.024, 0);
  around(mass, corner, (f, i) => {
    const a = f.point(0), b = f.point(f.length);
    if (i < 2) brickFace(brick, a, b, height, masonry[2]);
    else if (i < corner.length - 2) brickFace(formwork, a, b, height, FRONTAGE.exchangeStone);
    else brickFace(formwork, a, b, height, FRONTAGE.exchangeStone, base);
    f.band(-0.04, f.length + 0.04, height, height + 0.16, 0.14, cornice, -0.36);
  });

  // Eight tall timber bays over a mix of doors and solid masonry.
  const bay = (front.length - w - 0.74) / 8;
  front.band(w, front.length, 0, 0.32, 0.07, roofs[0]);
  for (let j = 0; j < 8; j++) {
    const x = w + 0.37 + (j + 0.5) * bay;
    const opening = (sill, head) => {
      const l = x - bay * 0.43, r = x + bay * 0.43;
      front.panel(l, r, sill, head, bronze, 0.063);
      glass.panel(front.point(l + 0.09), front.point(r - 0.09), sill + 0.1, head - 0.09,
        tires, 0.084, windows[j % 3]);
      front.band(x - 0.03, x + 0.03, sill, head, 0.13, bronze);
      front.band(l - 0.06, r + 0.06, head, head + 0.14, 0.18, FRONTAGE.stone);
      front.band(l - 0.06, r + 0.06, sill - 0.12, sill, 0.17, FRONTAGE.stone);
    };
    opening(3.8, 5.48);
    if (j < 2 || j >= 4) opening(j === 4 || j === 5 ? 0.12 : 0.56, 3.25);
  }
  front.band(w + 0.37 + 4 * bay, w + 0.37 + 6 * bay, 3.21, 3.68, 0.82, bronze);

  // Slip the lower roof under the high return. The two loading
  // doors face the lane across the continuous sidewalk.
  cypressCourt(mass, bute);
  brickFace(formwork, notch[2], notch[3], base, FRONTAGE.exchangeStone);
  brickFace(brick, bute.point(turn), bute.point(bute.length), base, masonry[1]);
  bute.band(turn, bute.length, base, base + 0.16, 0.13, cornice, -0.32);
  bute.band(turn, bute.length, 0, 0.48, 0.1, roofs[0]);
  for (let j = 0; j < 5; j++) {
    const x = turn + (j + 0.5) * (bute.length - turn) / 5;
    if (j === 2 || j === 3) {
      bute.panel(x - 1.69, x + 1.69, 0, 3.84, slate, 0.12, roofs[1]);
      bute.band(x - 1.8, x + 1.8, 3.84, 4.06, 0.32, cornice);
    } else windowBay(bute, x, 2.57, 1.31, 2.58, j, 0, 3);
  }
}

// A pale folded return between the shop and the stair. Carry the
// horizontal panel joints across the Granby corner, above the canopy.
function loftTower({ mass, formwork }, glass, decks, upper, base, top) {
  const wall = face(mass, upper[4], upper[5]);
  const stair = wall.rect(5.32, 8.78, 3.68, -2.8);
  const cap = top + 3.42;
  mass.block(stair, { base, top: cap, tone: lintel, roof: roofs[0] });
  roofSheets(decks, stair, cap + 0.024, 0);
  around(mass, stair, f => {
    brickFace(formwork, f.point(0), f.point(f.length), cap, FRONTAGE.exchangeStone, base, { scale: 0.71 });
    f.band(-0.03, f.length + 0.03, cap, cap + 0.15, 0.11, silver, -0.23);
  });

  // Narrow paired steel sashes in the recessed north bays. The
  // openings closest to Bute start above the raised brick roof.
  for (const i of [4, 5, 6, 8]) {
    const f = face(mass, upper[i], upper[i + 1]);
    const left = i === 4 ? 8.78 : 0, n = i === 6 ? 3 : i === 8 ? 2 : 1;
    brickFace(formwork, upper[i], upper[i + 1], top, FRONTAGE.exchangeStone, base, { scale: 0.8 });
    for (let j = 0; j < n; j++) {
      const x = left + (j + 0.5) * (f.length - left) / n;
      for (let k = i >= 6 ? 0 : 1; k < 4; k++) {
        const y = base + 0.73 + k * 3.49;
        lights(glass, f, x - 1.23, x + 1.23, y, y + 1.91, 4, lintel, k + j);
        f.panel(x - 1.23, x + 1.23, y + 1.25, y + 1.33, lintel, 0.09);
        f.band(x - 1.31, x + 1.31, y - 0.11, y, 0.2, cornice);
      }
    }
  }
}

// 500 Granby. The Bute end is a low brick annex against the stair
// tower. Above it, the north elevation steps back from the lot line.
function lofts(granby, { ring, top }, glass, decks) {
  const { mass, formwork } = granby;
  const front = face(mass, ring[3], ring[4]);
  const w = front.length - 8.68, split = front.point(w);
  const base = 5.34;
  // The Charlotte sidewalk hugs the footprint. Set the glazing back
  // under the upper storeys so the arcade opens towards the track bed.
  const setback = 1.23;
  const bute = face(mass, ring[4], ring[5]);
  const notch = [bute.point(1.22), bute.point(1.22, -2.32), bute.point(10.6, -2.32), bute.point(10.6)];
  const podium = [...ring.slice(0, 5), ...notch, ring[5]];
  const lower = ring.slice();
  lower[0] = face(mass, ring[0], ring[5]).point(setback);
  const court = face(mass, ring[1], ring[2]);
  lower[1] = court.point(-setback, -setback);
  lower[2] = court.point(court.length - setback, -setback);
  lower[3] = front.point(setback);
  mass.block([...lower.slice(0, 5), ...notch, lower[5]], { top: 4.18, tone: lintel, edges: false });
  mass.block(podium, { base: 4.18, top: base, tone: lintel, roof: roofs[2], soffit: true });
  // Set the east wall back behind the brick parapet at pavement level.
  const upper = [face(mass, ring[0], ring[1]).point(2.21), ...ring.slice(1, 4), split,
    front.point(w, -13.1), front.point(w + 5.38, -13.1), front.point(w + 5.38, -25),
    front.point(w + 9.8, -25), face(mass, ring[5], ring[4]).point(2.24)];
  const shoulder = base + 3 * 3.49;
  mass.block(upper, { base, top: shoulder, tone: lintel, roof: roofs[1] });
  roofSheets(decks, podium, base + 0.024, 4);
  courtRoof(mass, glass, decks, upper, shoulder, top);
  loftReturn(granby, glass, decks, lower, upper, base, top);
  around(mass, upper, (f, i) => {
    const { length: span, band } = f;
    if (i === upper.length - 1) return;
    if (i > 2) {
      if (i > 3) band(-0.08, span + 0.08, top, top + 0.18, 0.09, cornice, -0.32);
      return;
    }
    const shop = face(mass, lower[i], lower[i + 1]);
    if (i < 2) {
      courtFront(granby, glass, f, shop, base, shoulder, i === 0 ? 2 : 3);
      return;
    }
    // Charlotte keeps its narrower bays right up to the roof.
    brickFace(formwork, f.point(0), f.point(span), top, FRONTAGE.exchangeStone, base, { scale: 0.63 });
    charlotteBays(glass, f, shop, base, top);
  });
  buteWing(granby, glass, decks, front, bute, w, base, notch);
  loftTower(granby, glass, decks, upper, base, top);

  // The long mechanical screen steps down from the lift overrun
  // towards Charlotte. Leave the eastern tower proud of both roofs.
  for (const [l, r, height, depth] of [[4.1, 12.4, 1.32, 13], [12.4, 17.7, 1.88, 15.6]]) {
    const head = top + height;
    front.band(l, r, top, head, -8, precast, -depth);
    front.band(l - 0.08, r + 0.08, head, head + 0.16, -7.9, slate, -depth - 0.1);
    const east = face(mass, front.point(r, -depth), front.point(l, -depth));
    east.band(0.35, r - l - 0.35, top + 0.32, head - 0.19, 0.07, slate);
    roofSheets(decks, front.rect(l, r, -8, -depth), head + 0.18, 0);
  }

  // The ribbon windows stop well short of the corner. The opaque
  // pier continues to grade alongside the shop, behind the canopy.
  const { band, panel, point } = front;
  const pier = w - 4.32, mid = pier / 2;
  brickFace(formwork, ring[3], point(pier), top, silver, base, { scale: 0.86 });
  brickFace(formwork, point(pier), split, top, FRONTAGE.exchangeStone, 0, { scale: 0.86 });
  const flank = face(mass, upper[4], upper[5]);
  for (const y of [8.83, 12.32, 15.81, 17.16]) {
    panel(pier, w, y, y + 0.063, roofs[1], 0.044);
    flank.panel(0, 5.32, y, y + 0.063, roofs[1], 0.044);
  }
  band(pier - 0.16, pier, base, top, 0.22, cornice);
  band(mid - 0.26, mid + 0.26, base, top, 0.19, roofs[0]);
  band(0, w, top, top + 0.23, 0.15, silver, -0.33);
  for (const [l, r] of [[0.5, mid - 0.29], [mid + 0.29, pier - 0.19]]) {
    for (let row = 0; row < 4; row++) {
      const sill = base + 0.37 + row * 3.49, head = sill + 2.13;
      lights(glass, front, l, r, sill, head, 6, slate, row);
      band(l - 0.06, r + 0.06, sill - 0.09, sill, 0.22, silver);
      band(l, r, head, head + 0.11, 0.19, roofs[1]);
      for (let j = 1; j < 6; j++) {
        const x = l + (r - l) * j / 6;
        band(x - 0.034, x + 0.034, sill, head, 0.13, silver);
        if (j % 2 === 0) panel(x - 0.02, x + 0.02, head + 0.11, sill + 3.4, roofs[1], 0.038);
      }
    }
  }
  lights(glass, front, setback, pier, 3.74, base, 12, slate);
  for (let j = 0; j < 5; j++) {
    const l = setback + j * (pier - setback) / 5, r = l + (pier - setback) / 5;
    lights(glass, front, l + 0.14, r - 0.14, j === 2 ? 0 : 0.42, 3.68, 3, tires, j);
    band(l, l + 0.14, 0, 3.7, 0.15, cornice);
    band(l, r, 2.64, 2.78, 0.13, tires);
    if (j !== 2) band(l, r, 0, 0.42, 0.14, slate);
  }
  canopy(mass, front, setback, pier + 0.84, 3.19, 3.91, 2.06, FRONTAGE.awnings[2]);
  band(setback, pier + 0.84, 3.01, 3.17, 2.09, silver, 1.93);
}

// The painted brick continues behind the striped corner. Recess the
// shopfronts and the narrower upper sashes independently of the piers.
function charlotteBay(mass, glass, wall, l, r, sill, head, panes, depth, door = false) {
  const { point, band } = wall;
  const f = face(mass, point(l, -depth), point(r, -depth));
  const w = r - l, transom = head - (sill > 4 ? 0.66 : 0.59);
  lights(glass, f, 0, w, sill, head, panes, bronze, panes);
  f.band(0, w, transom - 0.045, transom + 0.045, 0.105, bronze);
  for (let i = 0; i <= panes; i++) {
    const x = w * i / panes;
    f.band(x - 0.044, x + 0.044, sill, head, 0.13, bronze, -0.05);
  }
  if (door) {
    for (const x of [w / 2 - 0.14, w / 2 + 0.14]) f.band(x - 0.025, x + 0.025, 0.84, 1.46, 0.18, silver);
    band(l, r, 0, 0.035, 0, slate, -depth);
  } else band(l - 0.055, r + 0.055, sill - 0.095, sill, 0.09, cornice, -depth);
}

// A dark sheet roof down inside the parapets. The large plant sits
// beside the service wall, with lower units staggered towards Granby.
function charlotteRoof(mass, decks, ring, f, y) {
  roofSheets(decks, ring, y + 0.016, 3, 0.38);
  for (const [x, d, w, h, n] of [[3.1, 5.5, 1.36, 0.86, 1], [7, 7.6, 1.52, 1.24, 1],
    [12.3, 4.56, 1.48, 1.72, 2], [17.22, 8.72, 1.12, 0.83, 1], [21.72, 5.81, 1.32, 1.13, 2]]) {
    const unit = face(mass, f.point(x, -d), f.point(x + w, -d));
    const back = -n * w;
    unit.band(-0.1, w + 0.1, y, y + 0.17, 0.1, slate, back - 0.1);
    unit.band(0, w, y + 0.17, y + h, 0, precast, back);
    unit.panel(0.12, w - 0.12, y + 0.28, y + h - 0.12, slate, 0.015);
    unit.band(-0.045, w + 0.045, y + h, y + h + 0.075, 0.045, lintel, back - 0.045);
    for (let k = 0; k < n; k++) {
      const rim = Array.from({ length: 12 }, (_, j) => {
        const a = j * Math.PI / 6;
        return unit.point(w * (0.5 + 0.35 * Math.cos(a)), w * (-k - 0.5 - 0.35 * Math.sin(a)));
      });
      mass.block(rim, { base: y + h, top: y + h + 0.12, tone: slate, roof: tires, edges: false });
    }
  }
}

// The long Charlotte elevation changes from smooth render to painted
// brick. Only the central dining bays are glazed down to the pavement.
// A deep masonry bay separates the black awning from the service door.
function charlotteShops(mass, brick, glass, wall, start, top) {
  const { length: w, point, band } = wall;
  const course = (l, r, y, h, out = 0, tone = FRONTAGE.paint[0]) => {
    band(l, r, y, h, out, tone, y >= 3.88 ? -0.49 : -1.02);
    brickFace(brick, point(l, out), point(r, out), h, tone, y, { offset: l, rise: y });
  };
  const left = start + 1.05, right = 19.32, door = w - 3.52;
  const pitch = (right - left) / 4;
  course(start, left, 0, 3.88);
  course(left, right, 0, 0.45);
  course(left, right, 3.04, 3.88);
  for (let j = 0; j < 4; j++) {
    const x = left + pitch * j;
    if (j) course(x - 0.15, x + 0.15, 0.45, 3.04);
    charlotteBay(mass, glass, wall, x + (j ? 0.15 : 0), x + pitch - (j < 3 ? 0.15 : 0),
      0.45, 3.04, 3, 0.56);
  }
  course(right, door, 0, 3.88);
  course(door, door + 1.87, 2.85, 3.88);
  course(door + 1.87, w, 0, 3.88);
  charlotteBay(mass, glass, wall, door, door + 1.87, 0.035, 2.85, 2, 0.78, true);
  for (const [l, r] of [[left - 0.31, right + 0.31], [door - 0.22, door + 2.09]]) {
    canopy(mass, wall, l, r, 2.84, 3.73, 1.54, tires);
    band(l, r, 2.53, 2.68, 1.54, tires, 1.47);
  }
  course(start, w, 3.88, 4.76);
  let last = start;
  for (let j = 0; j < 5; j++) {
    const x = 8.1 + j * 4.12;
    course(last, x - 0.51, 4.76, 6.49);
    charlotteBay(mass, glass, wall, x - 0.51, x + 0.51, 4.76, 6.49, 1, 0.37);
    last = x + 0.51;
  }
  course(last, w, 4.76, 6.49);
  course(start, w, 6.49, top);
  // The corbelled crown stops where the stucco on the chamfer starts.
  course(start, w, 7.28, 7.61, 0.085);
  course(start, w, 7.61, 7.84, 0.17, lintel);
  band(start, w, 7.84, 7.93, 0.26, lintel, -0.12);
}

// The rear parapet drops to the membrane behind the high street
// walls. Recess the service doors and vents inside the brick shell
// instead of repeating the dining windows into the loading court.
function serviceWing(mass, brick, glass, wall, roof, webster) {
  const { length: w, band, point } = wall;
  const tone = webster ? FRONTAGE.paint[0] : masonry[1];
  const skin = (a, b, y, h) => {
    // The last bay meets the narrow Granby jamb. Stop the deep
    // backing behind the display so it cannot fill the end window.
    if (!webster && Math.abs(b - w) < 0.001) {
      band(a, w - 0.96, y, h, 0, tone, -1.02);
      band(w - 0.96, w - 0.04, y, h, 0, tone, -0.26);
    } else band(a, b, y, h, 0, tone, -1.02);
    brickFace(brick, point(a), point(b), h, tone, y, { offset: a, rise: y });
  };
  const bays = webster ? 3 : 7;
  const pitch = w / bays;
  skin(0, w, 3.48, 4.76);
  skin(0, w, 6.49, roof);
  for (let j = 0; j < bays; j++) {
    const a = pitch * j, b = a + pitch, x = (a + b) / 2;
    const door = webster ? j === 0 : j === 1 || j === 5;
    const vent = webster ? j === 2 : j === 3;
    if (door || vent) {
      const l = x - 1.12, r = x + 1.12;
      skin(a, l, 0, 3.48);
      skin(r, b, 0, 3.48);
      skin(l, r, 2.94, 3.48);
      if (door) {
        charlotteBay(mass, glass, wall, l, r, 0.035, 2.94, 2, 0.72, true);
        canopy(mass, wall, l - 0.24, r + 0.24, 2.89, 3.46, 0.72, tires);
      } else {
        skin(l, r, 0, 1.02);
        band(l, r, 1.02, 2.94, -0.39, tires, -1);
        for (let k = 0; k < 12; k++) {
          const y = 1.02 + 0.16 * k;
          band(l, r, y, y + 0.075, -0.14, slate, -0.41);
        }
      }
    } else skin(a, b, 0, 3.48);
    if (webster || j === 1 || j === 5) {
      skin(a, x - 0.54, 4.76, 6.49);
      skin(x + 0.54, b, 4.76, 6.49);
      charlotteBay(mass, glass, wall, x - 0.54, x + 0.54, 4.76, 6.49, 1, 0.36);
    } else skin(a, b, 4.76, 6.49);
    const h = roof + (webster ? 0.27 : j % 2 ? 0.14 : 0.34);
    band(a, b, roof, h, 0, tone, -0.39);
    band(a, b, h, h + 0.07, 0.056, slate, -0.43);
  }
  if (webster) {
    band(0, w, 3.88, 4.76, 0.062, lintel);
    band(0, w, 6.49, 7.16, 0.062, lintel);
  }
}

// A single cloth valance with a scalloped lower edge runs across
// the two display bays. The hem bows out slightly below each fold.
function shopValance(formwork, { point }, width, depth, y) {
  const count = Math.round(width / 0.92) * 8;
  const cloth = new THREE.PlaneGeometry(width, 1, count, 1);
  const { position, uv } = cloth.attributes;
  const color = new THREE.Color(FRONTAGE.paint[2]), tones = [];
  for (let i = 0; i < position.count; i++) {
    const t = uv.getX(i), wave = Math.sin(t * count * Math.PI / 8) ** 2;
    const top = uv.getY(i);
    position.setY(i, top ? 0 : -0.23 - 0.082 * wave);
    position.setZ(i, top ? 0 : 0.016 * wave);
    uv.setXY(i, t * width / 4, top * 0.08);
    const light = top ? 0.57 : 0.74 + 0.16 * wave;
    tones.push(color.r * light, color.g * light, color.b * light);
  }
  cloth.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  cloth.computeVertexNormals();
  const [a, b] = point(0), [u, v] = point(width), [x, z] = point(width / 2, depth);
  formwork.add(cloth, x, y, z, Math.atan2(v - b, a - u));
}

// Keep the mapped chamfer. Set the core back from all four elevations
// so the jambs, transoms and louvres have room to return into the wall.
function stripedCorner({ mass, brick, formwork, glass: displays }, { ring, top }, glass, decks) {
  const roof = top - 0.92;
  const side = face(mass, ring[5], ring[6]);
  const front = face(mass, ring[3], ring[4]);
  const rear = face(mass, ring[0], ring[3]);
  const inset = d => [rear.point(0.94, -0.94), front.point(0.94, -d),
    front.point(front.length - 0.52 * d, -d), side.point(0.52 * d, -d), side.point(side.length - 0.94, -d)];
  mass.block(inset(0.96), { top: 3.88, tone: bronze, edges: false });
  mass.block(inset(0.45), { base: 3.88, top: roof, tone: roofs[1], roof: slate, soffit: true, edges: false });
  charlotteRoof(mass, decks, [ring[0], ...ring.slice(3)], side, roof);
  serviceWing(mass, brick, glass, rear, roof, false);
  serviceWing(mass, brick, glass, face(mass, ring[6], ring[0]), roof, true);

  for (const i of [3, 4, 5]) {
    const f = face(mass, ring[i], ring[i + 1]);
    const { length: w, point, band } = f;
    const end = i === 5 ? 5.64 : w;
    const skin = (l, r, y, h) => {
      band(l, r, y, h, 0, FRONTAGE.paint[1], y >= 3.88 ? -0.49 : -1.02);
      brickFace(formwork, point(l), point(r), h, FRONTAGE.rotundaPanel, y, { offset: l, rise: y, scale: 0.68 });
    };
    const count = i === 3 ? 2 : 1;
    for (let j = 0; j < count; j++) {
      const a = end * j / count, b = end * (j + 1) / count, x = (a + b) / 2;
      const door = i === 4, jamb = door ? 0.22 : 0.29;
      const sill = door ? 0.035 : i === 5 ? 1.28 : 0.49;
      const half = door ? 0.59 : 1.18;
      skin(a, a + jamb, 0, 3.88);
      skin(b - jamb, b, 0, 3.88);
      if (!door) skin(a + jamb, b - jamb, 0, sill);
      skin(a + jamb, b - jamb, 2.88, 3.88);
      if (door) {
        charlotteBay(mass, glass, f, a + jamb, b - jamb, sill, 2.88, 2, 0.86, true);
      } else {
        const inset = face(mass, point(a + jamb, -0.58), point(b - jamb, -0.58));
        cornerWindows(displays, inset, sill, 2.88, 4);
        band(a + jamb, b - jamb, sill - 0.11, sill, 0.056, bronze, -0.6);
        band(a + jamb, b - jamb, 2.79, 2.88, 0.056, tires, -0.6);
      }
      skin(a, x - half, 4.76, 6.49);
      skin(x + half, b, 4.76, 6.49);
      charlotteBay(mass, glass, f, x - half, x + half, 4.76, 6.49, 2, 0.36);
      band(x - half - 0.09, x + half + 0.09, 6.49, 6.59, 0.12, FRONTAGE.paint[1], -0.4);
    }
    skin(0, end, 3.88, 4.76);
    skin(0, end, 6.49, top);
    if (i === 5) charlotteShops(mass, brick, glass, f, end, top);
    // Miter the smooth bands and the canopy on the same bisectors.
    const join = n => {
      const a = ring[n - 1], b = ring[n], c = ring[n + 1];
      const angle = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
      return Math.tan(angle / 2);
    };
    const l = i === 3 ? 0 : join(i), r = i === 5 ? 0 : join(i + 1);
    // Return each pale course around the clipped corner on a mitre.
    // The high band stops at the chamfer, below a folded parapet cap.
    const strip = (base, head, out, tone, back = -0.04) => {
      const plan = [point(-l * out, out), point(w + r * out, out),
        point(w + r * back, back), point(-l * back, back)];
      mass.block(plan, { base, top: head, tone, edges: false, soffit: true });
    };
    strip(3.88, 4.76, 0.124, FRONTAGE.paint[0]);
    if (i !== 4) strip(6.74, 7.17, 0.14, FRONTAGE.paint[0]);
    strip(top - 0.39, top, 0.108, FRONTAGE.paint[0]);
    strip(top, top + 0.068, 0.16, silver, -0.41);
    strip(top + 0.068, top + 0.18, 0.18, slate, -0.44);
    if (i === 4) {
      for (const x of [w / 2 - 0.49, w / 2 + 0.49]) {
        band(x - 0.17, x + 0.17, top - 0.86, top - 0.39, 0.108, FRONTAGE.paint[0]);
      }
      band(w / 2 - 0.66, w / 2 + 0.66, top - 1.03, top - 0.86, 0.108, FRONTAGE.paint[0]);
    }
    const stop = i === 5 ? 1.18 : w;
    const fold = d => [point(-l * d, d), point(stop + r * d, d), point(stop), point(0)];
    mass.loft(fold(1.57), fold(0.09), 2.89, 3.88, FRONTAGE.paint[2], { cap: true, soffit: true });
    if (i === 3) {
      shopValance(formwork, f, w + r * 1.57, 1.57, 2.89);
      band(0, w + r * 1.57, 2.84, 2.89, 1.566, tires, 1.45);
      band(0, 0.044, 2.66, 2.89, 1.56, tires);
    } else mass.block(fold(1.57), { base: 2.63, top: 2.89, tone: tires, soffit: true, edges: false });
    if (i === 4) {
      // The little gable breaks the long slope exactly over the doors.
      mass.loft(f.rect(-0.18, w + 0.18, 1.7, 0.09), f.rect(w / 2 - 0.025, w / 2 + 0.025, 1.7, 0.09),
        2.67, 4.04, tires, { cap: true, soffit: true });
    }
  }
}

// The exposed west ends of the two Granby shops face the service
// court. Step the party wall down to the single-storey rear kitchen.
function charlotteReturn(mass, brick, glass, ring, top, west) {
  const f = face(mass, ring[0], ring[1]);
  const { length: w, band, panel, rect } = f;
  band(0, w, 0, 0.44, 0.11, cornice);
  band(0, w, top - 0.29, top, 0.22, precast, -0.41);
  if (!west) {
    panel(0.78, 2.37, 0, 2.73, bronze, 0.07);
    panel(0.89, 2.26, 0.05, 2.58, slate, 0.09);
    for (let y = 1.46; y < 3.51; y += 0.22) band(3.38, w - 0.54, y, y + 0.11, 0.18, windows[2]);
    return;
  }
  band(0, w, 3.67, 3.91, 0.31, masonry[2]);
  band(0, w, 3.91, 4.14, 0.24, cornice);
  const pitch = (w - 0.72) / 3;
  for (let j = 0; j < 3; j++) {
    const x = 0.36 + (j + 0.5) * pitch;
    lights(glass, f, x - 1.46, x + 1.46, j ? 0.56 : 0.1, 3.16, 4, tires, j);
    windowBay(f, x, 2.17, 4.61, 2.16, j, 0, 3);
    band(x - 1.25, x + 1.25, 6.77, 7.03, 0.16, precast);
    band(x - 1.22, x + 1.22, 7.03, 7.17, 0.21, masonry[2]);
  }
  canopy(mass, f, 0.35, w - 0.12, 2.91, 3.57, 0.95, bronze);
  // A raised brick parapet wraps the Charlotte corner and hides the
  // lower roof. Step it down above the last bay along the lane.
  const cap = rect(w - 8.25, w, 0, -8.4);
  mass.block(cap, { base: top, top: top + 0.94, tone: masonry[0], roof: roofs[1] });
  around(mass, cap, ({ point, length, band }) => {
    brickFace(brick, point(0), point(length), top + 0.94, masonry[0], top);
    band(-0.12, length + 0.12, top + 0.74, top + 0.98, 0.19, masonry[2], -0.29);
    band(-0.23, length + 0.23, top + 0.98, top + 1.13, 0.26, precast, -0.33);
  });
}

// The lane shop presents a second storey to Charlotte. Along Granby
// only the front room rises above the single-storey kitchen roof.
function neighbour({ mass, brick, glass: displays, formwork }, { id, ring, top }, glass, decks) {
  const west = id === 408624611, front = west ? 1 : 3;
  const f = face(mass, ring[front], ring[front + 1]);
  const { band, point, length: w } = f;
  const tone = west ? masonry[0] : masonry[4];
  const inset = depth => {
    const outline = ring.slice();
    outline.splice(front, 2, point(0, -depth), point(w, -depth));
    return outline;
  };
  const pier = (l, r, y, h, depth) => {
    band(l, r, y, h, 0, tone, -depth);
    brickFace(brick, point(l), point(r), h, tone, y, { rise: y });
  };
  brickBlock(mass, brick, inset(0.74), 3.52, tone, front);
  const door = west ? w - 2.57 : 0.34;
  const a = west ? 0.36 : door + 2.12, b = west ? door - 0.36 : w - 0.34;
  pier(0, Math.min(a, door), 0, 3.52, 0.74);
  pier(Math.max(b, door + 1.8), w, 0, 3.52, 0.74);
  pier(west ? b : door + 1.8, west ? door : a, 0, 3.52, 0.74);
  pier(a, b, 0, 0.55, 0.74);
  if (west) charlotteBay(mass, glass, f, a, b, 0.55, 3.17, 5, 0.24);
  else {
    cornerWindows(displays, face(mass, point(a, -0.39), point(b, -0.39)), 0.55, 3.17, 3);
    band(a, b, 0.46, 0.55, 0.047, bronze, -0.41);
  }
  charlotteBay(mass, glass, f, door, door + 1.8, 0.04, 3.17, 2, 0.68, true);
  band(0, w, 3.17, 3.52, 0.11, bronze, -0.74);
  canopy(mass, f, 0.11, w - 0.11, 2.88, 3.54, 0.91, west ? bronze : tires);

  const height = west ? top : top - 1.08;
  const upper = inset(west ? 0.35 : 0);
  mass.block(upper, { base: 3.52, top: height, tone, roof: roofs[1] });
  around(mass, upper, ({ point, length }, i) => {
    if (i !== front) brickFace(brick, point(0), point(length), height, tone, 3.52);
  });
  roofSheets(decks, upper, height + 0.02, 0);
  charlotteReturn(mass, brick, glass, ring, height, west);
  if (west) {
    pier(0, w, 3.52, 4.49, 0.35);
    pier(0, w, 6.9, top, 0.35);
    band(0, w, 3.7, 4.14, 0.24, cornice);
    pier(0, 0.68, 4.49, 6.9, 0.35);
    pier(w / 2 - 0.41, w / 2 + 0.41, 4.49, 6.9, 0.35);
    pier(w - 0.68, w, 4.49, 6.9, 0.35);
    for (const [l, r] of [[0.68, w / 2 - 0.41], [w / 2 + 0.41, w - 0.68]]) {
      charlotteBay(mass, glass, f, l, r, 4.49, 6.9, 3, 0.29);
      band(l - 0.14, r + 0.14, 6.9, 7.17, 0.16, precast, -0.07);
    }
  } else {
    const room = f.rect(0, w, 0, -8.6);
    mass.block(room, { base: height, top, tone: precast, roof: roofs[1] });
    roofSheets(decks, room, top + 0.02, 0);
    // The lower awning ends at the terrace. Carry the standing
    // seams up to the higher coping, then step back to the lane roof.
    band(0, w, 3.52, top - 0.22, 0.034, slate);
    for (let j = 0; j < 4; j++) {
      const l = j * w / 4, r = (j + 1) * w / 4;
      band(l + 0.028, r - 0.028, 3.58, top - 0.26, 0.11, silver);
      brickFace(formwork, point(l + 0.028, 0.11), point(r - 0.028, 0.11), top - 0.26,
        FRONTAGE.exchangeStone, 3.58, { offset: l, scale: 0.72 });
      band(l - 0.028, l + 0.028, 3.54, top - 0.22, 0.17, FRONTAGE.paint[5]);
    }
    band(w - 0.056, w, 3.54, top - 0.22, 0.17, FRONTAGE.paint[5]);
    for (const x of [0, w - 0.23]) {
      band(x, x + 0.23, top, top + 0.1, -0.42, silver, -8.6);
      band(x, x + 0.23, top + 0.1, top + 0.16, -0.49, slate, -8.6);
    }
  }
  band(0, w, top - 0.22, top + 0.1, 0.26, cornice, -0.42);
  band(0, w, top + 0.1, top + 0.16, 0.32, slate, -0.49);
}

export function granbyCorners(granby, b, glass, decks) {
  switch (b.id) {
    case 407402857:
    case 407403143: granbyLofts(granby, b, glass, decks); break;
    case 407402022: james(granby, b, glass, decks); break;
    case 408624606: metro(granby, b, glass, decks); break;
    case 407402936: lofts(granby, b, glass, decks); break;
    case 407402790: stripedCorner(granby, b, glass, decks); break;
    case 408624610: terrace(granby, b, glass, decks); break;
    case 408624609:
    case 408624611: neighbour(granby, b, glass, decks); break;
    default: return false;
  }
  return true;
}
