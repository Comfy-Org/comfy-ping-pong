import { FRONTAGE } from '../materials.js';
import { deckExit, oriel, shopReturn, tazewellTrim } from './Tazewell.js';
import { annexBay, entranceLights, hotelPodium } from './CityHallDetails.js';
import { civicBay, civicEntry, garageBays, hotelTrim } from './CityHallFronts.js';
import { doors, fanlight } from './NorthTrim.js';
import { parishDoor } from './SaintPaulsChurch.js';
import { bronzeScreen } from './WellsEntrance.js';
import { wellsBlock, wellsFront } from './WellsTheatre.js';
import { edgeFrame } from './Frontage.js';
import { face, lights, sash, canopy, windowBay } from './StreetFront.js';

const { cornice, lintel, bronze, slate, silver, precast, recess, windows, masonry, stone, patina, sky } = FRONTAGE;

// Street faces in ring order. The first carries the entrance. Keep
// shopfronts off the party walls and the loading courts behind them.
const fronts = new Map([
  [408624584, [3, 2]], [408624583, [0, 4]], [408624582, [3, 2]], [408624581, [2, 3]],
  [408624579, [0]], [408624580, [0]],
  [408624577, [4, 3]],
]);

// A few complete OSM polygons continue beyond the survey circle.
// Retain the distant treatment there. Fit each run of new bays to
// the chord inside the circle, allowing room for the projecting trim.
function frontage(mass, a, b) {
  const { point, length } = edgeFrame(a, b);
  if (length < 2.2) return null;
  const along = (a[0] * (a[0] - b[0]) + a[1] * (a[1] - b[1])) / length;
  const reach = Math.sqrt(Math.max(0, 619.3 ** 2 - Math.hypot(...point(along)) ** 2));
  const start = Math.max(0, along - reach), end = Math.min(length, along + reach);
  if (end - start < 2.2) return null;
  return { wall: face(mass, point(start), point(end)), start, end, length };
}

function coping({ band, length: w }, top, trim) {
  band(0, w, top - 0.57, top - 0.28, 0.22, trim);
  band(0, w, top - 0.28, top - 0.19, 0.31, bronze);
  band(0, w, top - 0.19, top + 0.16, 0.42, lintel, -0.32);
  band(0, w, top + 0.16, top + 0.24, 0.46, slate, -0.38);
}

function shop(glass, f, x, width, entry, seed) {
  const a = x - width / 2, b = x + width / 2;
  const panes = entry ? 2 : Math.max(2, Math.round(width / 1.42));
  const frame = seed % 2 ? bronze : slate;
  lights(glass, f, a, b, entry ? 0.04 : 0.47, 2.77, panes, frame, seed);
  lights(glass, f, a, b, 2.77, 3.47, panes, frame, seed + 2);
  f.band(a, b, 2.7, 2.82, 0.16, frame);
  if (!entry) f.band(a, b, 0.32, 0.48, 0.14, cornice);
  else {
    f.panel(x - 0.055, x + 0.055, 0.04, 2.72, frame, 0.094);
    f.band(a, b, 0, 0.09, 0.19, precast);
  }
}

function street(mass, glass, f, id, top, entry, edge) {
  const { length: w, band } = f;
  const trim = id % 3 ? precast : stone;
  const count = Math.max(1, Math.round(w / 5.36)), bay = w / count;
  const door = Math.floor(count / 2);
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * bay, main = entry && i === door;
    shop(glass, f, x, bay - 0.58, main, id + i);
    if (main && id % 3) canopy(mass, f, x - bay * 0.46, x + bay * 0.46, 2.99, 3.52, 1.13, id % 2 ? patina : slate);
    if (i) band(i * bay - 0.17, i * bay + 0.17, 0.1, 3.65, 0.15, trim);
  }
  for (const x of [0, w - 0.23]) band(x, x + 0.23, 0, 3.9, 0.16, trim);
  band(0, w, 3.58, 3.97, 0.24, trim);
  band(0, w, 3.96, 4.08, 0.34, lintel);
  const floors = Math.max(1, Math.round((top - 4.1) / 3.63)), h = (top - 4.1) / floors;
  const n = Math.max(1, Math.round(w / (id % 2 ? 2.86 : 3.44))), pitch = w / n;
  const bayWindow = id === 408624582 && edge === 3 ? 1 : -1;
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * pitch, half = Math.min(0.89, pitch * 0.31);
    if (j === bayWindow) {
      oriel(mass, glass, f, x, top, floors);
      continue;
    }
    for (let i = 0; i < floors; i++) {
      const y = 4.1 + i * h, sill = y + h * 0.19, head = y + h * 0.76;
      sash(glass, f, x, half * 2, sill, head, id + j + i * 2);
      band(x - half - 0.12, x + half + 0.12, sill - 0.17, sill - 0.04, 0.19, lintel);
      if (i === floors - 1 || id % 2) band(x - half - 0.13, x + half + 0.13, head, head + 0.17, 0.16, trim);
    }
    if (id % 3 === 1) band(x - 0.17, x + 0.17, top - 0.81, top - 0.29, 0.33, trim);
  }
  tazewellTrim(mass, f, id, edge, top, entry, count, n, floors, bayWindow);
  coping(f, top, trim);
}

// Open spandrels, concrete floor noses and recessed stair glazing.
// The long deck turns with each chamfer along City Hall Avenue.
function deck(mass, glass, f, top, floors, stair) {
  const { length: w, panel, band } = f;
  const count = Math.max(1, Math.round(w / 7.65)), pitch = w / count, dy = top / floors;
  for (let j = 0; j < floors; j++) {
    const y = j * dy;
    panel(0, w, y + 0.92, y + dy - 0.31, recess, 0.04, slate);
    band(0, w, y + 0.78, y + 0.96, 0.19, cornice);
    band(0, w, y + dy - 0.31, y + dy, 0.25, precast);
    panel(0, w, y + 1.16, y + 1.23, silver, 0.11);
  }
  for (let i = 0; i <= count; i++) {
    const x = pitch * i;
    band(Math.max(0, x - 0.28), Math.min(w, x + 0.28), 0, top, 0.31, cornice);
  }
  garageBays(f, top, floors, count, stair);
  if (stair && w > 6) {
    const right = Math.min(6.1, w - 0.28);
    deckExit(mass, f, right, dy, floors);
    for (let j = 0; j < floors; j++) {
      const y = j * dy;
      if (j === 0) {
        // Align the four ground lights to the jambs and meeting rail.
        const x = (0.48 + right) / 2;
        const edges = [0.48, x - 1.06, x, x + 1.06, right];
        for (let k = 0; k < 4; k++) {
          glass.panel(f.point(edges[k]), f.point(edges[k + 1]), 0.09, dy - 0.2, windows[0], 0.35, sky);
        }
        continue;
      }
      for (let k = 0; k < 3; k++) {
        const x = 0.48 + k * (right - 0.48) / 3;
        glass.panel(f.point(x), f.point(x + (right - 0.48) / 3 - 0.09), y + 0.28, y + dy - 0.2, windows[0], 0.35, sky);
      }
    }
    for (const x of [0.1, right]) band(x, x + 0.26, 0, top + 0.44, 0.46, masonry[2]);
    band(0, right + 0.36, top, top + 0.54, 0.53, precast);
  } else band(0, w, top, top + 0.24, 0.32, lintel, -0.25);
}

// Segmented round heads use the same wall frame as the straight jambs.
function arch(mass, f, x, radius, spring, trim, open = false) {
  for (const [r, d, tone] of [[radius + 0.16, 0.13, trim], [radius, 0.16, open ? recess : windows[0]]]) {
    const arc = i => i * Math.PI / 18;
    const section = i => {
      const half = Math.max(0.008, r * Math.cos(arc(i)));
      return f.rect(x - half, x + half, d, 0.025);
    };
    for (let i = 0; i < 9; i++) mass.loft(section(i), section(i + 1),
      spring + r * Math.sin(arc(i)), spring + r * Math.sin(arc(i + 1)), tone);
  }
  if (!open) f.panel(x - 0.035, x + 0.035, spring, spring + radius, trim, 0.18);
}

// The Tazewell elevation has an eleven-bay arcade to the east of
// the three-bay entrance tower (Virginia DHR Wells Theatre survey).
export function wellsTheatre(mass, bricks, glass, decks, ring) {
  const { front: f, top, towerStart: left, corner } = wellsBlock(mass, bricks, decks, ring);
  const { length: w, band, panel } = f;
  const tower = w - left, pitch = left / 11;
  band(0, w, 3.66, 4.01, 0.23, precast);
  for (let i = 0; i < 11; i++) {
    const x = (i + 0.5) * pitch;
    shop(glass, f, x, pitch - 0.31, i % 4 === 2, i);
    panel(x - 0.93, x + 0.93, 4.14, 6.31, precast, 0.11);
    panel(x - 0.77, x + 0.77, 4.14, 6.31, windows[i % 3], 0.15, sky);
    arch(mass, f, x, 0.77, 6.31, precast);
    for (const s of [-1, 1]) band(x + s * 0.85 - 0.07, x + s * 0.85 + 0.07, 7.26, 7.86, 0.38, lintel);
  }
  band(0, left, 7.77, 8.02, 0.55, precast);
  canopy(mass, f, 0, left, 8.06, 8.88, 0.94, masonry[1]);
  bronzeScreen(mass, f, (left + w) / 2);
  for (let i = 0; i < 3; i++) {
    const x = left + (i + 0.5) * tower / 3;
    shop(glass, f, x, 2.8, true, i);
    panel(x - 1.3, x + 1.3, 8.09, 10.09, recess, 0.16);
    arch(mass, f, x, 1.3, 10.09, masonry[1], true);
    band(x - 1.45, x + 1.45, 7.92, 8.09, 0.25, lintel);
  }
  for (let i = 0; i < 4; i++) {
    const x = left + i * tower / 3;
    band(x - 0.19, x + 0.19, 0, 3.32, 0.32, lintel);
    band(x - 0.17, x + 0.17, 8.1, top, 0.17, masonry[1]);
  }
  band(left, w, 3.31, 3.83, 2.12, bronze);
  band(left, w, 3.42, 3.73, 2.14, precast, 2.11);
  wellsFront(mass, f, left, top);
  // The low shop arcade turns the corner before the high stage wall.
  const side = face(mass, corner, ring[3]);
  const end = side.length, pitchSide = end / 2;
  for (let i = 0; i < 2; i++) {
    const x = pitchSide * (i + 0.5);
    shop(glass, side, x, pitchSide - 0.44, !i, i);
    if (!i) doors(side, x, 0.96, bronze);
    side.panel(x - 0.84, x + 0.84, 4.2, 6.31, bronze, 0.1, windows[2]);
    arch(mass, side, x, 0.84, 6.31, precast);
    fanlight(mass, side, x, 6.31, 0.84, precast);
    side.band(x - 1, x + 1, 4.03, 4.22, 0.24, lintel);
  }
  side.band(0, end, 3.66, 4.01, 0.23, precast);
  side.band(0, end, 7.77, 8.02, 0.55, precast);
  canopy(mass, side, 0, end, 8.06, 8.88, 0.94, masonry[1]);
}

function church(mass, glass, f, i) {
  const { length: w, band, panel } = f;
  const entrance = i === 6 || i === 20;
  const n = entrance ? 3 : Math.max(1, Math.round(w / 3.45));
  if (entrance) {
    band(0, w / 2 - 1.06, 0.59, 0.77, 0.14, stone);
    band(w / 2 + 1.06, w, 0.59, 0.77, 0.14, stone);
  } else band(0, w, 0.59, 0.77, 0.14, stone);
  band(0, w, 6.93, 7.4, 0.29, lintel);
  for (let j = 0; j < n; j++) {
    const x = w / n * (j + 0.5), r = Math.min(0.86, w / n * 0.29);
    if (entrance && j === 1) {
      panel(x - 1.06, x + 1.06, 0.03, 3.56, lintel, 0.08);
      panel(x - 0.89, x + 0.89, 0.04, 3.42, bronze, 0.13);
      panel(x - 0.04, x + 0.04, 0.04, 3.42, recess, 0.15);
      band(x - 1.06, x + 1.06, 0, 0.08, 0.26, precast);
      band(x - 1.27, x + 1.27, 3.55, 3.82, 0.36, lintel);
      parishDoor(mass, f, i === 6);
    } else {
      sash(glass, f, x, 2 * r, 1.35, 4.88, i + j);
      arch(mass, f, x, r, 4.88, lintel);
      fanlight(mass, f, x, 4.88, r, lintel);
      for (const s of [-1, 1]) {
        const a = x + s * r * 0.49;
        panel(a - 0.019, a + 0.019, 1.37, 4.88, lintel, 0.137);
      }
      band(x - r - 0.11, x + r + 0.11, 1.21, 1.33, 0.21, stone);
      for (const y of [2.15, 3.94]) panel(x - r, x + r, y, y + 0.06, lintel, 0.14);
    }
  }
}

// The hotel's pale vertical piers frame groups of paired dark sashes.
// Only the top storey has fanlights. Keep the fascia above them blank.
function hotelBays(mass, glass, f, base, top, floors) {
  const { length: w, band, panel } = f;
  const n = Math.max(1, Math.round(w / 4.08)), pitch = w / n, dy = (top - base) / floors;
  const half = Math.min(1.01, pitch * 0.32);
  for (let j = 0; j < n; j++) {
    const x = pitch * (j + 0.5);
    for (let k = 0; k < floors; k++) {
      const y = base + k * dy, last = k === floors - 1;
      const sill = y + 0.91, head = y + dy - (last ? 1.48 : 0.98);
      lights(glass, f, x - half, x + half, sill, head, 2, bronze, j + k);
      panel(x - 0.06, x + 0.06, sill, head, bronze, 0.11);
      panel(x - half, x + half, (sill + head) / 2, (sill + head) / 2 + 0.075, bronze, 0.1);
      if (last) arch(mass, f, x, half, head, precast);
      panel(x - half, x + half, y + 0.09, y + 0.68, precast, 0.04);
      panel(x - half + 0.09, x + half - 0.09, y + 0.17, y + 0.6, stone, 0.07);
    }
    if (j && j % 3 === 0) band(j * pitch - 0.26, j * pitch + 0.26, base, top - 0.86, 0.19, precast);
  }
  hotelTrim(mass, f, base, top, floors, n, half);
  band(0, w, base, base + 0.16, 0.26, lintel);
  band(0, w, top - 2 * dy, top - 2 * dy + 0.12, 0.21, precast);
  coping(f, top, precast);
}

function upper(mass, glass, f, id, base, top, floors) {
  if (id === 407402202) return hotelBays(mass, glass, f, base, top, floors);
  const { length: w, band } = f;
  const n = Math.max(1, Math.round(w / (floors > 2 ? 3.25 : 4.24)));
  const pitch = w / n, dy = (top - base) / floors;
  for (let j = 0; j < n; j++) {
    for (let k = 0; k < floors; k++) {
      const y = base + k * dy;
      if (floors > 2) {
        lights(glass, f, j * pitch + 0.09, (j + 1) * pitch - 0.09,
          y + dy * 0.22, y + dy * 0.78, 2, slate, j + k);
      } else windowBay(f, (j + 0.5) * pitch, pitch * 0.59, y + 0.66, dy - 1.45, j);
    }
    if (floors > 2 && j) band(j * pitch - 0.12, j * pitch + 0.12, base, top - 0.36, 0.21, precast);
  }
  coping(f, top, cornice);
}

function podium(mass, glass, f, id, i, top) {
  const { length: w, band, panel } = f;
  const museum = id === 407402097, hotel = id === 407402202;
  const entrance = i === ({ 407402097: 13, 407402144: 2, 407402202: 3 })[id];
  const n = Math.max(1, Math.round(w / (hotel ? 4.7 : 5.6))), pitch = w / n;
  const floors = Math.max(1, Math.round((top - 4.3) / 3.35)), dy = (top - 4.3) / floors;
  if (hotel) {
    panel(0, w, 0.58, top - 0.43, stone, 0.024);
    // Break the plinth at the actual paired doors.
    if (entrance) {
      const x = (Math.floor(n / 2) + 0.5) * pitch;
      band(0, x - 1.19, 0.3, 0.61, 0.13, precast);
      band(x + 1.19, w, 0.3, 0.61, 0.13, precast);
    } else band(0, w, 0.3, 0.61, 0.13, precast);
  }
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * pitch, door = entrance && j === Math.floor(n / 2);
    const l = x - pitch * 0.41, r = x + pitch * 0.41;
    shop(glass, f, x, pitch - 0.78, door, j + id);
    if (door) {
      civicEntry(mass, f, id, x, pitch, top);
      entranceLights(f, x, pitch, museum);
    }
    for (let k = 0; k < floors; k++) {
      const y = 4.3 + dy * k;
      if (museum) {
        annexBay(mass, f, x, pitch, door);
        sash(glass, f, x, 2.08, y + 0.2, y + 2.27, j);
        arch(mass, f, x, 1.04, y + 2.27, lintel);
        fanlight(mass, f, x, y + 2.27, 1.04, lintel);
        band(x - 1.18, x + 1.18, y + 0.05, y + 0.19, 0.218, lintel);
        for (const s of [-1, 1]) {
          const d = x + s * 1.095;
          band(d - 0.049, d + 0.049, y + 0.19, y + 2.27, 0.174, lintel);
          band(d - 0.118, d + 0.118, y + 2.21, y + 2.34, 0.23, precast);
        }
        band(x - 0.145, x + 0.145, y + 3.23, y + 3.59, 0.246, lintel);
      } else if (hotel) {
        hotelPodium(f, x, pitch, door);
        for (const sign of [-1, 1]) sash(glass, f, x + sign * pitch * 0.2, pitch * 0.3, y + 0.46, y + dy - 0.92, j);
      } else {
        civicBay(f, x, pitch, y + dy, door);
        panel(l, r, y + 0.21, y + dy - 0.49, bronze, 0.035);
        lights(glass, f, l + 0.13, r - 0.13, y + 0.36, y + dy - 0.57, 3, slate, j + k);
      }
    }
    if (j) band(j * pitch - 0.24, j * pitch + 0.24, 0.12, top - 0.35, 0.16, precast);
  }
  band(0, w, 3.82, 4.17, 0.29, cornice);
  coping(f, top, precast);
}

// Return the exact intervals so the existing distant windows can
// continue past either end of the detailed bays.
export function northFronts(mass, glass, ring, id, top, base = 0, floors = 0) {
  const spans = ring.map((p, i) => frontage(mass, p, ring[(i + 1) % ring.length]));
  const shops = fronts.get(id);
  spans.forEach((span, i) => {
    if (!span) return;
    const { wall: f } = span;
    if (base) upper(mass, glass, f, id, base, top, floors);
    else if (shops) {
      if (shops.includes(i)) street(mass, glass, f, id, top, shops[0] === i, i);
      else if (f.length > 4) {
        if (id === 408624583 && i === 1) shopReturn(mass, glass, f, top);
        coping(f, top, cornice);
      }
    } else if (id === 408624594) {
      deck(mass, glass, f, top, 4, i === 6);
    } else if (id === 407401875) church(mass, glass, f, i);
    else podium(mass, glass, f, id, i, top);
  });
  return spans;
}
