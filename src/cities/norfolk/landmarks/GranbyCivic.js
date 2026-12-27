import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { doors } from './NorthTrim.js';
import { roofSheets } from './parts.js';

const { bronze, cornice, exchangeStone, lintel, masonry, recess, roofs,
  silver, slate, lancet, officeGlass } = FRONTAGE;

// A ribbon is one recessed run of glass, with a continuous transom.
// The deeper piers pick out every fifth light in the upper storeys.
function ribbon(glass, f, low, high, bays, panes, seed, entrance = -1) {
  const { point, length: w, panel } = f;
  const pitch = w / bays, step = (pitch - 0.44) / panes;
  panel(0.16, w - 0.16, low, high, silver, 0.034);
  for (let i = 0; i < bays; i++) {
    if (i === entrance) continue;
    for (let j = 0; j < panes; j++) {
      const a = pitch * i + 0.22 + step * j;
      glass.panel(point(a + 0.035), point(a + step - 0.035), low + 0.06, high - 0.06,
        lancet, 0.057, officeGlass[(i + seed + Math.floor(j / 3)) % 4]);
    }
  }
  const y = low + 0.48 * (high - low);
  if (entrance < 0) panel(0.17, w - 0.17, y - 0.035, y + 0.035, silver, 0.075);
  else {
    panel(0.17, entrance * pitch, y - 0.035, y + 0.035, silver, 0.075);
    panel((entrance + 1) * pitch, w - 0.17, y - 0.035, y + 0.035, silver, 0.075);
  }
}

function parapet(f, top) {
  f.band(-0.08, f.length + 0.08, top, top + 0.39, 0.06, lintel, -0.27);
  f.band(-0.11, f.length + 0.11, top + 0.39, top + 0.5, 0.11, silver, -0.32);
}

// The mapped shoulders locate the two low wings. Continue the narrow
// central slab from Tazewell to the far end of the Granby lawn.
export function federalBuilding({ mass, formwork }, { ring, top }, glass, decks) {
  const [ne, east, se, south, sw, west, corner, nw] = ring;
  const line = face(mass, nw, ne);
  const l = line.point(12.62), r = line.point(line.length - 11.72);
  const tower = [l, r, south, sw];
  const terrace = 8.48, pitch = (top - terrace) / 7;
  // Pull the glass line behind the structural grid at street level.
  // Leave the original vertices at the ends of the two wings.
  const forecourt = face(mass, corner, nw);
  const inset = 2.14;
  const base = [ne, east, se, south, sw, west,
    forecourt.point(0, -inset), forecourt.point(forecourt.length, -inset)];
  mass.block(base, { top: terrace, tone: recess, roof: roofs[1] });
  around(mass, base, (f, i) => {
    const { length: w, band, point } = f;
    const facade = i === 6;
    const n = facade ? 9 : Math.max(1, Math.round(w / 8.32));
    const front = facade ? forecourt : f;
    const depth = facade ? -0.68 : -0.46;
    ribbon(glass, f, 0.26, 3.78, n, 5, i, facade ? 4 : -1);
    ribbon(glass, f, 4.5, 7.68, n, 5, i + 1);
    for (const [bottom, head] of [[0, 0.26], [3.78, 4.5], [7.68, terrace]]) {
      if (facade && !bottom) {
        front.band(0, 4 * w / n, bottom, head, 0.13, lintel, -inset);
        front.band(5 * w / n, w, bottom, head, 0.13, lintel, -inset);
      } else front.band(0, w, bottom, head, 0.13, lintel, facade ? -inset : depth);
    }
    for (let j = 0; j <= n; j++) {
      const x = j * w / n;
      front.band(Math.max(0, x - 0.33), Math.min(w, x + 0.33), 0, terrace, 0.16, lintel, depth);
    }
    if (!facade) return;
    // The projecting entrance spans three structural bays. Return
    // its canopy and the clerestory frame into the shadow of the arcade.
    const a = 3 * w / n, b = 6 * w / n, mid = w / 2;
    const entry = face(mass, point(mid - 3.86, 0.055), point(mid + 3.86, 0.055));
    lights(glass, entry, 0, entry.length, 0.02, 3.59, 6, bronze, 3);
    doors(entry, entry.length / 2, 1.31, silver, 2.72);
    band(mid - 4, mid + 4, 3.53, 3.72, inset + 3.17, slate);
    band(mid - 4.06, mid + 4.06, 3.72, 4.15, inset + 3.24, lintel);
    for (const x of [a, b]) front.band(x - 0.41, x + 0.41, 0, 9.66, 0.64, lintel, -inset);
    front.band(a - 0.41, b + 0.41, 7.56, 9.54, 0.6, lintel, -0.84);
    front.band(a - 0.75, b + 0.75, 9.54, 9.74, 1.11, silver, -1.17);
  });
  const wings = [[nw, l, west, corner], [r, ne, east, se]];
  for (const [index, wing] of wings.entries()) {
    mass.block(wing, { base: terrace - 0.18, top: terrace + 0.08, tone: cornice, soffit: true });
    roofSheets(decks, wing, terrace + 0.116, 1);
    around(mass, wing, (f, i) => {
      if (i !== (index ? 3 : 1)) parapet(f, terrace + 0.08);
    });
  }

  mass.block(tower, { base: terrace, top, tone: recess, roof: roofs[1] });
  roofSheets(decks, tower, top + 0.03, 1);
  around(mass, tower, (f, i) => {
    const { length: w, point, band } = f;
    const n = i % 2 ? 12 : 3;
    for (let k = 0; k < 7; k++) {
      const y = terrace + pitch * k, sill = y + 1.61;
      band(-0.18, w + 0.18, y, sill, 0.18, lintel, -0.2);
      brickFace(formwork, point(0, 0.18), point(w, 0.18), sill, exchangeStone, y, { scale: 1.9 });
      ribbon(glass, f, sill, y + pitch, n, 5, k);
    }
    for (let j = 0; j <= n; j++) {
      const x = w * j / n;
      band(Math.max(-0.16, x - 0.22), Math.min(w + 0.16, x + 0.22), terrace, top, 0.22, lintel);
    }
    parapet(f, top);
  });

  // Recess the long rooftop plant screen on all four sides. Split
  // the louvres into banks separated by broad pale end cheeks.
  const spine = face(mass, sw, l);
  const screen = spine.rect(9.4, spine.length - 9.4, -4.3, -21.61);
  mass.block(screen, { base: top, top: top + 3.03, tone: lintel, roof: roofs[0] });
  roofSheets(decks, screen, top + 3.06, 0);
  around(mass, screen, f => {
    const { length: w, band, panel } = f;
    const n = Math.ceil(w / 15), span = (w - 4) / n;
    for (let j = 0; j < n; j++) {
      const a = 2 + span * j, b = a + span - 0.56;
      panel(a, b, top + 0.35, top + 2.23, recess, 0.03);
      for (let k = 0; k < 6; k++) {
        const y = top + 0.46 + k * 0.3;
        panel(a, b, y, y + 0.11, silver, 0.08);
      }
    }
    band(-0.31, w + 0.31, top + 2.85, top + 3.14, 0.31, lintel, -0.29);
  });
}

// Granby and Tazewell. The pale panel wall turns the corner with
// three full-height window slots. The older brick bays resume north
// of the first slot, above one continuous recessed display level.
export function shulman({ mass, brick, formwork }, ring, glass, decks) {
  const top = 18.42, belt = 4.54;
  const base = [];
  around(mass, ring, (f, i) => {
    const { length: w, point, band } = f;
    base.push(ring[i]);
    if (i !== 1 && i !== 2) {
      brickFace(brick, point(0), point(w), top, masonry[2]);
      return;
    }
    const granby = i === 2;
    const count = granby ? 6 : 5, pitch = w / count;
    for (let j = 0; j < count; j++) {
      const door = granby ? j === 0 || j === count - 1 : j === 2;
      const a = j * pitch + 0.32, b = (j + 1) * pitch - 0.32;
      const d = door ? -1.16 : -0.42;
      const left = point(a, d), right = point(b, d);
      base.push(point(a), left, right, point(b));
      const bay = face(mass, left, right);
      lights(glass, bay, 0, b - a, door ? 0.04 : 0.4, 3.84, 4, bronze, j);
      bay.band(0, b - a, 2.73, 2.87, 0.13, bronze);
      if (door) doors(bay, (b - a) / 2, (b - a) / 4, bronze, 2.7);
      else bay.band(0, b - a, 0, 0.41, 0.12, slate);
    }
    band(granby ? -0.95 : 0, w, 3.84, 4.11, 0.95, slate, -1.18);
    band(granby ? -0.99 : 0, w, 4.11, 4.21, 0.99, silver, -0.06);
    const end = granby ? w * 0.47 : w;
    brickFace(formwork, point(0), point(end), top, exchangeStone, belt, { scale: 2.6 });
    for (let y = belt + 2.22; y < top; y += 2.22) f.panel(0, end, y, y + 0.036, cornice, 0.03);
    for (const x of granby ? [7.33] : [6.2, w - 6.2]) {
      const l = x - 2.24, r = x + 2.24;
      lights(glass, f, l, r, 6.12, 16.74, 3, bronze, i);
      for (let k = 1; k < 9; k++) {
        const y = 6.12 + k * 1.18;
        f.panel(l, r, y, y + 0.084, bronze, 0.103);
      }
      for (const a of [l - 0.16, r]) band(a, a + 0.16, 6.01, 16.89, 0.23, slate);
      band(l, r, 6, 6.12, 0.23, slate);
      band(l, r, 16.74, 16.89, 0.23, slate);
    }
    if (!granby) return;
    brickFace(brick, point(end), point(w), top, masonry[0], belt);
    const span = (w - end) / 3;
    for (let j = 0; j < 3; j++) {
      const x = end + (j + 0.5) * span;
      const l = x - span * 0.38, r = x + span * 0.38;
      for (let k = 0; k < 3; k++) {
        const y = belt + 0.62 + 4.06 * k;
        lights(glass, f, l, r, y, y + 3.24, 3, bronze, j + k);
        band(l - 0.11, r + 0.11, y - 0.16, y, 0.22, cornice);
        f.panel(l, r, y + 2.31, y + 2.42, bronze, 0.107);
      }
      const pier = x - span / 2;
      band(pier, pier + 0.43, belt, top - 0.49, 0.27, masonry[0]);
      band(pier - 0.04, pier + 0.48, top - 1.12, top - 0.53, 0.46, bronze);
    }
    band(end, w, top - 0.61, top - 0.37, 0.84, slate);
    band(end, w, top - 0.37, top - 0.26, 0.89, cornice);
  });
  mass.block(base, { top: belt, tone: masonry[2], edges: false });
  mass.block(ring, { base: belt, top, tone: lintel, roof: roofs[2], soffit: true });
  roofSheets(decks, ring, top + 0.036, 1);
  around(mass, ring, f => parapet(f, top));
}
