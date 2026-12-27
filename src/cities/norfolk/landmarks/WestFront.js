import { FRONTAGE } from '../materials.js';
import { around, balcony, canopy, lights, sash, windowBay } from './StreetFront.js';
import { yorkCanopy } from './BelmontTrim.js';
import { llewellynBay } from './BoulevardShops.js';
import { dukeCourt, dukeReturn, fusionFront, fusionLevels } from './Fusion.js';
import { belmontBay, deckGuard, dukeBay, dukeRoof } from './WestApartments.js';
import { hallPorch, hallWindow, studioBay, studioFrame, studioScreen } from './WestCivic.js';
import { corniceDrops, rowLight, sillBox, yarmouthWall } from './Yarmouth.js';
import { historicWindow, houseEntry } from './WestHouses.js';

const { bronze, cornice, lintel, masonry, precast, recess, silver, slate,
  stationBrick, patina, windows } = FRONTAGE;
const [red, , brown, buff] = masonry;

// Return walls against another mapped building have no openings. The
// residential wings screen the parking floors on the long elevations.
const shared = new Map([
  [1367399195, [0, 4]], [1390753088, [1, 5]], [407402585, [12]], [1180514589, [0]],
  [407403056, [2]], [407401925, [1]], [407401924, [0, 2]],
]);

// Short canopies are cantilevered. The threshold, jambs and glazing
// stay within the depth of the old window panels at walking height.
function entry(glass, f, x, width, head, frame, hood) {
  const { panel, band } = f;
  const l = x - width / 2, r = x + width / 2;
  const leaf = Math.min(1.72, width - 0.3);
  lights(glass, f, l, r, 0.07, head, Math.max(2, Math.round(width / 0.95)), frame);
  panel(l, r, 2.29, 2.4, frame, 0.1);
  for (const t of [x - leaf / 2, x, x + leaf / 2]) panel(t - 0.047, t + 0.047, 0.06, 2.36, frame, 0.11);
  panel(l, r, 0.06, 0.23, frame, 0.105);
  for (const t of [l, r]) band(t - 0.1, t + 0.1, 0, head, 0.13, frame);
  for (const s of [-1, 1]) {
    const a = x + s * 0.147;
    band(a - 0.025, a + 0.025, 0.84, 1.56, 0.168, silver, 0.112);
  }
  if (hood) {
    band(l - 0.32, r + 0.32, head, head + 0.18, 0.97, hood);
    band(l - 0.34, r + 0.34, head + 0.18, head + 0.26, 1, silver);
  }
}

// The Bute houses are narrow with an entrance to one side. Carry a
// separate entrance and cornice along each unit of the two longer rows.
function house(mass, glass, f, id, i, h, front) {
  const { length: w, band, panel } = f;
  const floors = h > 8.6 ? 3 : 2, dy = h / floors;
  const units = front && w > 18 ? Math.round(w / 9) : 1;
  const unit = w / units;
  const bays = Math.max(1, Math.round(unit / (front ? 2.72 : 3.54)));
  const pitch = unit / bays;
  const width = Math.min(pitch * 0.59, front && bays <= 2 ? 1.64 : 1.32);
  const trim = id % 2 ? lintel : precast;
  const detailed = yarmouthWall(id, i);
  const row = detailed && (id === 407401933 || id === 407403176);
  if (detailed && w >= 5) corniceDrops(mass, f, h, units);
  if (front) {
    band(0, w, h - 0.46, h - 0.31, 0.16, trim);
    if (w > 4) {
      const n = Math.floor(w / 0.86);
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) * w / n;
        band(t - 0.075, t + 0.075, h - 0.34, h - 0.14, 0.24, trim);
      }
    }
  }
  for (let u = 0; u < units; u++) {
    if (u) band(u * unit - 0.14, u * unit + 0.14, 0.49, h - 0.48, 0.115, brown);
    for (let j = 0; j < bays; j++) {
      const x = u * unit + pitch * (j + 0.5);
      const door = front && j === (unit > 11 ? Math.floor(bays / 2) : id % 2 ? 0 : bays - 1);
      if (door) {
        const half = Math.min(0.77, pitch * 0.34);
        // Each jog in the Yarmouth row has its own front door. On
        // the straight terrace the doors repeat along a single face.
        const paint = row ? [bronze, patina, slate][(i + u) % 3] : id % 3 ? bronze : patina;
        const head = Math.min(2.63, dy - 0.52);
        band(x - half, x + half, 0, head, 0.084, trim);
        panel(x - half + 0.12, x + half - 0.12, 0.09, head - 0.11, paint, 0.106);
        panel(x - half + 0.2, x + half - 0.2, 1.15, 2.03, recess, 0.125, windows[3]);
        panel(x - half + 0.12, x + half - 0.12, 2.17, head - 0.07, slate, 0.13, silver);
        if (id % 2) canopy(mass, f, x - half - 0.19, x + half + 0.19, head + 0.13, head + 0.42, 0.8, slate);
        else {
          for (const t of [x - half, x + half]) band(t - 0.09, t + 0.09, 0, head, 0.14, lintel);
          band(x - half - 0.19, x + half + 0.19, head, head + 0.22, 0.67, trim);
          band(x - half - 0.23, x + half + 0.23, head + 0.22, head + 0.31, 0.74, lintel);
        }
        houseEntry(mass, f, id, x, half, head, trim, detailed, paint);
      }
      for (let k = door ? 1 : 0; k < floors; k++) {
        const sill = k * dy + (k ? 0.65 : 0.79), head = (k + 1) * dy - 0.68;
        const l = x - width / 2, r = x + width / 2;
        sash(glass, f, x, width, sill, head, id + i + j + k);
        band(l - 0.12, r + 0.12, sill - 0.11, sill, 0.14, trim);
        if (detailed) rowLight(mass, f, x, width, sill, head, front, trim);
        if (!front) continue;
        band(l - 0.12, r + 0.12, head + 0.07, head + 0.21, 0.14, trim);
        historicWindow(mass, f, id, l, r, sill, head, pitch, trim, row);
        if (row && k === 1 && !door && (u + i + j) % 3 !== 0) {
          sillBox(mass, f, x, width, sill, i + u + j);
        }
      }
    }
  }
}

// York has a three-storey podium under cream and tan upper bays.
// Group the paired windows and dark Juliet rails vertically, including
// the shorter companion wings across the street.
function apartments(mass, glass, f, id, h, front, edge) {
  const { length: w, panel, band } = f;
  const york = id === 408753402, duke = id === 1180514588;
  const dukeStreet = duke && (edge === 2 || edge === 6);
  if (dukeStreet) dukeRoof(f, h);
  const belmont = york || id === 407403056 || id === 407401925;
  const levels = id === 1367399195 ? fusionLevels(h) : null;
  const floors = levels ? levels.length - 1 : york ? 7 : duke ? 5 : 4;
  const dy = levels ? levels[1] : h / floors, split = york ? 3 : 1;
  const n = Math.max(1, Math.round(w / (duke ? 3.26 : 4.35))), pitch = w / n;
  const door = front ? Math.floor(n / 2) : -1;
  for (let j = 0; j < n; j++) {
    const a = j * pitch, b = a + pitch, x = (a + b) / 2;
    const tower = j < 2 || j >= n - 2 || j % 9 < 2;
    const rail = !duke && n > 3 && (j % 5 === 1 || j === n - 1);
    const doorBay = j === door;
    if (belmont) {
      panel(a, b, dy * split, h - 0.16, tower ? buff : lintel, 0.033);
      if (tower) {
        band(a, b, h - 0.48, h - 0.29, 0.36, lintel);
        band(a, b, h - 0.29, h - 0.12, 0.46, precast);
        for (const t of [a + pitch * 0.21, b - pitch * 0.21]) {
          band(t - 0.13, t + 0.13, h - 0.78, h - 0.48, 0.28, lintel);
        }
      }
      if (j && (j % 9 === 2 || j % 9 === 0 || j === n - 2)) {
        band(a - 0.15, a + 0.15, dy * split, h - 0.23, 0.32, precast);
      }
    } else if (duke || id === 1367399195) {
      panel(a, b, dy, h - 0.23, j % 4 === 0 ? precast : lintel, 0.03);
      band(a, a + 0.22, dy, h - 0.19, 0.23, duke ? lintel : cornice);
    }
    const central = j === Math.floor(n / 2);
    const width = dukeStreet && !central ? 0.848 : Math.min(duke ? 1.37 : 1.97, pitch * 0.62);
    if (duke) dukeBay(f, a, b, dy, width / 2, central, dukeStreet);
    if (belmont) belmontBay(f, a, b, dy, floors, split, tower, rail, doorBay);
    if (doorBay) {
      entry(glass, f, x, Math.min(pitch - 0.61, 3.6), 2.97, slate, bronze);
      if (belmont) yorkCanopy(mass, f, x, pitch);
    }
    for (let k = doorBay ? 1 : 0; k < floors; k++) {
      const bottom = levels ? levels[k] : k * dy;
      const head = (levels ? levels[k + 1] : bottom + dy) - 0.55;
      if (rail && k >= split) {
        const half = Math.min(1.14, pitch * 0.35);
        lights(glass, f, x - half, x + half, bottom + 0.14, head, 2, bronze, k);
        balcony(f, x, half * 2 + 0.16, bottom + 0.15, 0.32);
      } else {
        const sill = bottom + (duke ? 0.48 : 0.87);
        if (duke) {
          lights(glass, f, x - width / 2, x + width / 2, sill, head, 2, bronze, j + k);
          panel(x - width / 2, x + width / 2, head - 0.58, head - 0.49, bronze, 0.108);
        } else sash(glass, f, x, width, sill, head, j + k, 0.017);
      }
    }
  }
  if (!dukeStreet) band(0, w, split * dy - 0.17, split * dy + 0.04, 0.26, lintel);
  if (belmont) band(0, w, h - dy - 0.06, h - dy + 0.07, 0.16, precast);
}

// Exposed concrete decks between the two brick apartment wings.
function parking(f, h) {
  const { length: w, panel, band } = f;
  const n = Math.round(w / 7.5), pitch = w / n;
  for (let i = 0; i < n; i++) {
    const a = i * pitch, b = a + pitch;
    for (let k = 0; k < 4; k++) {
      const y = k * h / 4;
      panel(a + 0.38, b - 0.38, y + (k || i !== 1 ? 1.04 : 0.04), y + 2.75, recess, 0.07, slate);
      if (k || i !== 1) deckGuard(f, a + 0.38, b - 0.38, y);
      band(a, b, y + 2.78, y + 3.02, 0.19, cornice);
    }
    band(a, a + 0.34, 0, h - 0.21, 0.12, precast);
  }
}

// The original brick studio has high industrial lights. On the addition
// a pale frame wraps the dark walls, turning the corner above the entry.
function studio(mass, glass, f, i, w, front) {
  const { panel, band } = f;
  const a = i === 2 || i === 3 ? 0 : w * 0.15, b = w - a;
  panel(0, w, 0.36, 7.16, slate, 0.03);
  band(a, b, 3.28, 3.89, 0.49, lintel);
  band(a, b, 6.64, 7.21, 0.49, lintel);
  const l = a + (i === 3 ? 0.32 : 2.6), r = b - (i === 2 ? 0.32 : 2.6);
  lights(glass, f, l, r, 3.89, 6.64, Math.round((r - l) / 1.48), slate, i);
  if (i !== 3) band(a, l, 3.89, 6.64, 0.49, lintel);
  if (i !== 2) band(r, b, 3.89, 6.64, 0.49, lintel);
  studioFrame(mass, f, i, a, b);
  const n = Math.round(w / 4.7);
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * w / n;
    if (i === 2 || i === 3) studioBay(glass, f, x, w / n, front && j === n - 2, j);
    else if (j % 4 !== 1) lights(glass, f, x - 1.73, x + 1.73, 0.52, 3.12, 3, recess, j);
  }
}

// The gabled porch fits in the return beside the pedestrian link to York.
function recreation(mass, glass, f, front, edge) {
  const { length: w, band, rect, panel } = f;
  if (front) {
    const x = w / 2;
    entry(glass, f, x, 5.6, 3.58, bronze);
    for (const side of [-1, 1]) {
      const t = x + side * 3.11;
      band(t - 0.22, t + 0.22, 0, 3.72, 0.14, stationBrick);
    }
    band(x - 3.72, x + 3.72, 3.59, 4.65, 1.13, lintel);
    const ridge = (a, b, d) => rect(x + a, x + b, d, 0);
    mass.loft(ridge(-3.72, 3.72, 1.13), ridge(-0.04, 0.04, 1.13), 4.65, 6.86, lintel);
    for (const s of [-1, 1]) {
      const strip = t => ridge(t - 0.15, t + 0.15, 1.2);
      mass.loft(strip(s * 3.8), strip(0), 4.59, 6.97, stationBrick, { cap: true });
    }
    hallPorch(mass, f, x);
    return;
  }
  const n = Math.max(1, Math.round(w / 6.3)), pitch = w / n;
  for (let j = 0; j < n; j++) {
    const l = j * pitch + 0.52, r = l + pitch - 1.04;
    lights(glass, f, l, r, 1.42, 5.29, 4, bronze, j);
    panel(l, r, 3.76, 3.87, bronze, 0.104);
    band(l, r, 1.29, 1.42, 0.14, precast);
    band(l - 0.14, r + 0.14, 5.29, 5.5, 0.22, stationBrick);
    for (const x of [l, r]) band(x - 0.075, x + 0.075, 1.42, 5.29, 0.123, brown);
    for (let k = 1; k < 8; k++) {
      const a = l + (r - l) * k / 8;
      panel(a - 0.027, a + 0.027, 3.86, 5.28, bronze, 0.113);
    }
    // Only the public walls either side of the link lie inside the survey.
    if ([0, 4, 5, 37, 38].includes(edge)) hallWindow(f, l, r);
    if (j) band(l - 0.71, l - 0.33, 0.36, 7.18, 0.176, red);
  }
}

function workshop(mass, glass, f, h, front, id, i) {
  const industrial = id === 407402585;
  const { length: w, panel, band } = f;
  const floors = industrial ? 1 : Math.max(1, Math.round(h / 4.1));
  const n = Math.max(1, Math.round(w / 4.8)), pitch = w / n;
  const dy = h / floors;
  for (let j = 0; j < n; j++) {
    const a = j * pitch, x = a + pitch / 2;
    const door = front && j === Math.floor(n / 2);
    const span = Math.min(3.96, pitch - 0.71);
    if (door) entry(glass, f, x, span, Math.min(3.05, dy - 0.54), bronze, slate);
    else {
      const sill = industrial ? 1.58 : front ? 0.42 : 0.98;
      const top = dy - 0.7;
      lights(glass, f, x - span / 2, x + span / 2, sill, top, Math.max(2, Math.round(span)), slate, j);
      panel(x - span / 2, x + span / 2, top - 0.78, top - 0.69, slate, 0.108);
      if (id === 407403206 && (i === 11 || i === 12)) llewellynBay(f, x, span, top);
    }
    for (let k = 1; k < floors; k++) windowBay(f, x, span * 0.79, dy * k + 0.73, dy - 1.46, j + k, 0, 3);
    if (id === 407402823 && i === 2) {
      // Sun hoods along the low building facing the park.
      canopy(mass, f, a + 0.17, a + pitch - 0.17, 3.13, 3.58, 0.95, patina);
    }
    if (industrial && door) {
      // The older studio's pale entrance bay steps up to the rooflight.
      band(x - 2.33, x + 2.33, 3.36, h + 0.19, 0.42, lintel);
      band(x - 2.44, x + 2.44, 3.24, 3.42, 1.21, precast);
      band(x - 2.36, x + 2.36, h + 0.19, h + 0.28, 0.47, silver);
      for (const dx of [-0.62, 0, 0.62]) {
        panel(x + dx - 0.092, x + dx + 0.092, 4.1, 5.68, recess, 0.43, windows[2]);
      }
    }
    if (front && !door) {
      const l = x - span / 2, r = x + span / 2;
      const y = industrial ? 1.58 : 0.42;
      band(l - 0.087, r + 0.087, y - 0.096, y, 0.17, precast);
      band(l - 0.087, r + 0.087, dy - 0.7, dy - 0.52, 0.17, industrial ? stationBrick : cornice);
      for (const d of [l, r]) band(d - 0.055, d + 0.055, y, dy - 0.7, 0.126, bronze);
      if (industrial) {
        for (let k = 1; k < 8; k++) {
          const d = l + k * span / 8;
          panel(d - 0.022, d + 0.022, y, dy - 0.7, bronze, 0.113);
        }
        panel(l, r, y + 1.08, y + 1.15, bronze, 0.109);
      }
    }
    if (j) band(a - 0.16, a + 0.16, 0.29, h - 0.34, 0.128, industrial ? red : cornice);
  }
  if (floors > 1) band(0, w, dy - 0.16, dy + 0.04, 0.25, precast);
}

export function westWall(mass, glass, f, id, i, h, front, home) {
  if (shared.get(id)?.includes(i)) return;
  if (id === 1180514588) {
    if (front) return dukeCourt(glass, f, h);
    if (i === 3 || i === 5) return dukeReturn(glass, f, i, h);
  }
  if (id === 1367399195 && i >= 5) return fusionFront(mass, glass, f, i, h);
  const { length: w, panel, band } = f;
  if (w < 0.24) return;
  panel(0, w, 0, home ? 0.49 : 0.32, bronze, 0.042, cornice);
  band(0, w, h - 0.23, h - 0.12, 0.19, home ? bronze : cornice);
  band(0, w, h - 0.12, h + 0.04, 0.26, home ? lintel : precast, -0.18);
  if (w < 2.36) {
    if (home && w > 1.46) {
      const floors = h > 8.6 ? 3 : 2;
      for (let k = 0; k < floors; k++) {
        sash(glass, f, w / 2, 0.88, k * h / floors + 0.79, (k + 1) * h / floors - 0.68, i + k);
      }
    }
    return;
  }
  if (home) house(mass, glass, f, id, i, h, front);
  else if (id === 407401924) parking(f, h);
  else if (id === 407401693) recreation(mass, glass, f, front, i);
  else if (id === 1180514589) studio(mass, glass, f, i, w, front);
  else if ([408753402, 407403056, 407401925, 1367399195, 1390753088, 1180514588].includes(id)) {
    apartments(mass, glass, f, id, h, front, i);
  } else workshop(mass, glass, f, h, front, id, i);
}

// Raised upper storeys retain the surveyed setbacks. Differentiate
// the continuous high windows of the halls from residential floor bays.
export function westUpper(mass, glass, outline, id, base, top) {
  around(mass, outline, (f, i) => {
    const { band, length: w } = f;
    const hall = id === 407401693;
    const screen = id === 1180514589 || id === 407402585;
    const n = Math.max(1, Math.round(w / (hall ? 5.9 : 4.25)));
    const pitch = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      if (screen) {
        const l = x - pitch / 2, r = x + pitch / 2;
        f.panel(l, r, base, top, slate, 0.032);
        for (let t = 0; t < 5; t++) {
          const a = l + t * pitch / 5;
          f.panel(a, a + pitch * 0.15, base + 0.2, top - 0.31, recess, 0.073, windows[1]);
        }
      } else if (hall) {
        const half = pitch / 2 - 0.63;
        lights(glass, f, x - half, x + half, top - 2.61, top - 0.81, 4, bronze, i + j);
        band(x - half, x + half, top - 2.74, top - 2.61, 0.24, lintel);
      } else sash(glass, f, x, 1.85, base + 0.69, top - 0.64, i + j);
    }
    if (screen) studioScreen(f, base, top);
    band(0, w, top - 0.42, top - 0.25, 0.18, screen ? bronze : cornice);
    band(0, w, top - 0.25, top + 0.08, 0.34, screen ? slate : lintel, -0.38);
  });
}
