import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { doors } from './NorthTrim.js';
import { roofSheets } from './parts.js';

const { bronze, cornice, exchangeStone, lintel, masonry, precast, recess, roofs,
  silver, slate, lancet, officeGlass } = FRONTAGE;

// A ribbon is one recessed run of glass, with a continuous transom.
// The deeper piers pick out every fifth light in the upper storeys.
function ribbon(glass, f, low, high, bays, panes, seed, entrance = -1) {
  const { point, length: w, panel } = f;
  const pitch = w / bays, step = (pitch - 0.44) / panes;
  const upper = low > 8;
  const y = low + (upper ? 0.32 : 0.63) * (high - low);
  panel(0.16, w - 0.16, low, high, slate, 0.034);
  for (let i = 0; i < bays; i++) {
    if (i === entrance) continue;
    for (let j = 0; j < panes; j++) {
      const a = pitch * i + 0.22 + step * j;
      // The deeper top lights sit in the shadow of the slab. Keep
      // the moving reflections in the strip below the aluminium rail.
      const tone = officeGlass[(i + seed + Math.floor(j / 3)) % 4];
      glass.panel(point(a + 0.035), point(a + step - 0.035), low + 0.06, y, lancet, 0.057, tone);
      panel(a + 0.035, a + step - 0.035, y, high - 0.06, upper ? lancet : tone, 0.05, FRONTAGE.tires);
      if (j) panel(a - 0.032, a + 0.032, low, high, silver, 0.066);
    }
  }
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

// Fold the lower glazing back under both wings. The re-entrant corner
// belongs to both runs, so their glass meets at the same inside arris.
// The stone frame stays on the surveyed wall line.
function monticelloArcade(mass, formwork, glass, ring, core, terrace) {
  for (const i of [0, 1, 2, 3]) {
    const front = face(mass, ring[i], ring[i + 1]);
    const back = face(mass, core[i], core[i + 1]);
    const { length: w, point, band } = front;
    const bays = [7, 2, 5, 3][i], pitch = w / bays;
    const depth = [1.36, 1.58, 2.58, 3.26][i];
    // Align the vestibule with the cross walk between the lawns.
    const door = i === 2 ? 2 : -1;
    ribbon(glass, back, 0.12, 3.92, bays, 5, i, door);
    ribbon(glass, back, 4.18, 7.66, bays, 5, i + 2);
    back.band(0, back.length, 3.88, 4.22, 0.13, slate);
    back.band(0, back.length, 7.59, terrace, 0.15, recess);
    // The deep end of the tower has a two-storey portico. Return
    // the upper beam into the glazing and set its soffit in shadow.
    for (const [y, head] of [[3.74, 4.46], [7.48, terrace - 0.22]]) {
      if (i === 3 && y < 4) continue;
      band(0, w, y + 0.015, y + 0.11, -0.38, slate, -depth - 0.1);
      band(0, w, y, head, 0, lintel, -0.38);
      if (i === 2) band(w - 0.84, w, y, head, -0.38, lintel, -depth - 0.1);
      brickFace(formwork, point(0), point(w), head, exchangeStone, y, { scale: 1.8 });
    }
    band(-0.26, w + 0.26, terrace - 0.27, terrace - 0.1, 0.26, slate, -0.41);
    // Keep both feet of each corner column inside the mapped ring.
    for (let j = 0; j <= bays; j++) {
      if (j === bays && i !== 3) continue;
      const l = j === bays ? w - 0.84 : Math.max(0, j * pitch - 0.39);
      const r = j === 0 ? 0.84 : Math.min(w, j * pitch + 0.39);
      // A single pier turns the inside corner into the garden.
      const rear = i === 2 && !j ? -0.82 : -1.03;
      band(l, r, 0, 0.22, 0, cornice, rear);
      band(l, r, 0.22, terrace - 0.26, -0.025, lintel, rear);
      brickFace(formwork, point(l, -0.025), point(r, -0.025), terrace - 0.26,
        exchangeStone, 0.22, { offset: l, rise: 0.22 });
    }
    if (door < 0) continue;
    const mid = back.length / 2;
    lights(glass, back, mid - 4.3, mid + 4.3, 0.02, 3.84, 8, bronze, 1);
    for (const d of [-1.1, 1.1]) doors(back, mid + d, 1.05, silver, 2.74);
    const centre = w / 2;
    band(centre - 3.16, centre + 3.16, 3.21, 3.38, 2.44, slate, -depth);
    band(centre - 3.22, centre + 3.22, 3.38, 3.76, 2.52, lintel, -depth);
    band(centre - 3.25, centre + 3.25, 3.76, 3.84, 2.55, silver, -depth);
  }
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
  const base = [[ne[0] - 1.36, ne[1]], [east[0] - 1.36, east[1] - 1.58],
    [se[0] - 2.58, se[1] - 1.58], [south[0] - 2.58, south[1] - 3.26],
    [sw[0], sw[1] - 3.26], west, forecourt.point(0, -inset), forecourt.point(forecourt.length, -inset)];
  mass.block(base, { top: terrace, tone: recess, roof: roofs[1] });
  mass.block(tower, { base: terrace - 0.19, top: terrace, tone: slate, soffit: true, edges: false });
  monticelloArcade(mass, formwork, glass, ring, base, terrace);
  around(mass, base, (f, i) => {
    if (i < 4) return;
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
      // Run the first glass band down to the projecting podium.
      // Higher up, precast panels span each bay above a deep drip.
      const y = terrace + pitch * k, sill = y + (k ? 1.52 : 0.26);
      band(-0.36, w + 0.36, y, y + 0.13, 0.36, slate, -0.04);
      band(-0.39, w + 0.39, y + 0.13, sill, 0.39, lintel, -0.04);
      if (k) {
        for (let j = 0; j < n; j++) {
          const a = w * j / n + 0.28, b = w * (j + 1) / n - 0.28;
          brickFace(formwork, point(a, 0.39), point(b, 0.39), sill, exchangeStone,
            y + 0.13, { offset: a, rise: y, scale: 1.9 });
          f.panel((a + b) / 2 - 0.018, (a + b) / 2 + 0.018, y + 0.13, sill, cornice, 0.42);
        }
      }
      ribbon(glass, f, sill, y + pitch, n, 5, k);
    }
    for (let j = 0; j <= n; j++) {
      const x = w * j / n;
      const l = j === 0 ? -0.42 : x - 0.28, r = j === n ? w + 0.42 : x + 0.28;
      band(l, r, terrace, top, 0.43, lintel);
    }
    band(-0.52, w + 0.52, top, top + 0.17, 0.52, slate, -0.24);
    band(-0.62, w + 0.62, top + 0.17, top + 0.65, 0.62, lintel, -0.27);
    band(-0.68, w + 0.68, top + 0.65, top + 0.76, 0.68, silver, -0.31);
  });

  // Recess the long rooftop plant screen on all four sides. Split
  // the louvres into banks separated by broad pale end cheeks.
  const spine = face(mass, sw, l);
  // Pull the ventilated screen forward over the long elevations and
  // step its narrow end houses down behind the parapet.
  const screen = spine.rect(15.6, spine.length - 15.6, -2.48, -23.46);
  for (const a of [5.8, spine.length - 15.6]) {
    const end = spine.rect(a, a + 9.8, -5.28, -20.66);
    mass.block(end, { base: top, top: top + 1.82, tone: cornice });
    roofSheets(decks, end, top + 1.84, 1);
    around(mass, end, (f, i) => {
      if (!(i % 2)) parapet(f, top + 1.82);
    });
  }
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
      // Tall steel lights run through the upper storeys. Carry the
      // dark spandrels up into a segmental head with a pale hood.
      const half = span * 0.354, l = x - half, r = x + half;
      const spring = top - 2.03;
      f.panel(l, r, belt + 0.43, spring, bronze, 0.036);
      for (let k = 0; k < 3; k++) {
        const y = belt + 0.62 + 3.93 * k, head = k === 2 ? spring : y + 3.51;
        lights(glass, f, l, r, y, head, 3, bronze, j + k);
        band(l, r, head - 0.87, head - 0.78, 0.14, bronze);
        band(l, r, y - 0.16, y, 0.18, k ? bronze : cornice);
      }
      for (const t of [l - 0.12, r]) band(t, t + 0.12, belt + 0.42, spring, 0.22, bronze);
      for (const [width, rise, depth, tone] of [[half + 0.32, 0.88, 0.21, lintel],
        [half + 0.12, 0.65, 0.23, bronze], [half, 0.51, 0.25, recess]]) {
        const cut = t => {
          const dx = width * Math.max(0.002, 1 - t);
          return f.rect(x - dx, x + dx, depth, 0);
        };
        const y = t => spring + rise * t * (2 - t);
        for (let i = 0; i < 10; i++) {
          mass.loft(cut(i / 10), cut((i + 1) / 10), y(i / 10), y((i + 1) / 10), tone);
        }
      }
      band(x - 0.15, x + 0.15, spring + 0.61, top - 0.78, 0.29, precast);
      const pier = x - span / 2;
      band(pier, pier + 0.43, belt, top - 0.49, 0.27, masonry[0]);
      mass.loft(f.rect(pier + 0.13, pier + 0.3, 0.31, 0), f.rect(pier - 0.12, pier + 0.55, 0.53, 0),
        top - 2.21, top - 0.68, lintel);
    }
    band(end, w, top - 0.74, top - 0.42, 0.73, cornice);
    band(end, w, top - 0.42, top - 0.26, 0.89, lintel);
  });
  mass.block(base, { top: belt, tone: masonry[2], edges: false });
  mass.block(ring, { base: belt, top, tone: lintel, roof: roofs[2], soffit: true });
  roofSheets(decks, ring, top + 0.036, 1);
  around(mass, ring, f => parapet(f, top));
}
