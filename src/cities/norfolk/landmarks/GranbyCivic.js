import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { doors } from './NorthTrim.js';
import { roofSheets } from './parts.js';

const { bronze, cornice, exchangeStone, lintel, masonry, precast, recess, roofs,
  silver, slate, windows, officeGlass } = FRONTAGE;

// One recessed run of glass. A small lower light shares the same
// reflection as the pane above it across the aluminium transom.
function ribbon(glass, f, low, high, bays, panes, seed, entrance = -1) {
  const { point, length: w, panel } = f;
  const pitch = w / bays, step = (pitch - 0.44) / panes;
  const y = low + (low > 4 ? 0.31 : 0.63) * (high - low);
  panel(0.16, w - 0.16, low, high, slate, 0.034);
  for (let i = 0; i < bays; i++) {
    if (i === entrance) continue;
    for (let j = 0; j < panes; j++) {
      const a = pitch * i + 0.22 + step * j;
      const tone = officeGlass[(i + seed + Math.floor(j / 3)) % 4];
      glass.panel(point(a + 0.035), point(a + step - 0.035), low + 0.06, high - 0.06,
        windows[2], 0.057, tone);
      if (j) panel(a - 0.032, a + 0.032, low, high, silver, 0.066);
    }
  }
  const transom = (l, r) => f.band(l, r, y - 0.05, y + 0.05, 0.14, silver, 0.034);
  if (entrance < 0) transom(0.17, w - 0.17);
  else {
    transom(0.17, entrance * pitch);
    transom((entrance + 1) * pitch, w - 0.17);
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
    // The last south bay opens into the two-storey return on Granby.
    const glazed = i === 3 ? bays - 1 : bays;
    const door = i === 2 ? 2 : -1;
    ribbon(glass, back, 0.12, 3.92, glazed, 5, i, door);
    ribbon(glass, back, 4.18, 7.66, glazed, 5, i + 2);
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
  // The west elevation in NBS figure 2.7 shows six office floors over
  // the two-storey base. The south two bays are open under the slab.
  const terrace = 8.48, floors = 6, pitch = (top - terrace) / floors;
  const spine = face(mass, sw, l);
  const bay = spine.length / 12;
  const returnDepth = Math.hypot(south[0] - sw[0], south[1] - sw[1]) / 3;
  // Pull the glass line behind the structural grid at street level.
  // Leave the original vertices at the ends of the two wings.
  const forecourt = face(mass, corner, nw);
  const inset = 2.14;
  const base = [[ne[0] - 1.36, ne[1]], [east[0] - 1.36, east[1] - 1.58],
    [se[0] - 2.58, se[1] - 1.58], [south[0] - 2.58, south[1] - 3.26],
    spine.point(3.26, -returnDepth), spine.point(2 * bay, -returnDepth), spine.point(2 * bay),
    west, forecourt.point(0, -inset), forecourt.point(forecourt.length, -inset)];
  mass.block(base, { top: terrace, tone: recess, roof: roofs[1] });
  mass.block(tower, { base: terrace - 0.19, top: terrace, tone: slate, soffit: true, edges: false });
  monticelloArcade(mass, formwork, glass, ring, base, terrace);
  // Return the deep shadow line under the end of the tower. The
  // southern corner pier is already part of the Monticello arcade.
  spine.band(0, 2 * bay, 7.46, terrace - 0.21, 0, lintel, -0.86);
  spine.band(0, 2 * bay, terrace - 0.21, terrace, 0.24, slate, -0.94);
  for (const x of [bay, 2 * bay]) {
    spine.band(x - 0.44, x + 0.44, 0, 7.46, -0.02, lintel, -1.06);
    brickFace(formwork, spine.point(x - 0.44, -0.02), spine.point(x + 0.44, -0.02),
      7.46, exchangeStone, 0, { offset: x });
  }
  around(mass, base, (f, i) => {
    if (i < 4) return;
    const { length: w, band, point } = f;
    const facade = i === 8;
    const n = facade ? 9 : Math.max(1, Math.round(w / 8.32));
    const front = facade ? forecourt : f;
    const depth = facade ? -0.68 : -0.46;
    ribbon(glass, f, 0.26, 3.78, n, 4, i, facade ? 4 : -1);
    ribbon(glass, f, 4.5, 7.68, n, 4, i + 1);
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
    // Panelled lintel, with the upper window wall recessed under
    // its thin projecting roof. Keep the canopy clear of the walk.
    front.band(a - 0.41, b + 0.41, 7.56, 9.54, 0.6, lintel, -0.84);
    for (let j = 3; j < 6; j++) {
      const x = w * j / n;
      brickFace(formwork, forecourt.point(x + 0.04, 0.6), forecourt.point(x + w / n - 0.04, 0.6),
        9.54, exchangeStone, 7.56, { offset: x, scale: 2.3 });
      const centre = x + w / (2 * n);
      front.band(centre - 0.11, centre + 0.11, 9.04, 9.54, 1.02, slate, 0.56);
    }
    front.band(a, b, 8.24, 8.28, 0.64, cornice, 0.59);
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
    for (let k = 0; k < floors; k++) {
      // The pale, nearly flush spandrels wrap both corners. Leave
      // a narrow sill and a dark drip between successive ribbons.
      const y = terrace + pitch * k, sill = y + (k ? 1.88 : 1.33);
      band(-0.36, w + 0.36, y, y + 0.13, 0.36, slate, -0.04);
      band(-0.39, w + 0.39, y + 0.13, sill, 0.39, lintel, -0.04);
      for (let j = 0; j < n; j++) {
        const a = w * j / n + 0.28, b = w * (j + 1) / n - 0.28;
        brickFace(formwork, point(a, 0.39), point(b, 0.39), sill, exchangeStone,
          y + 0.13, { offset: a, rise: y, scale: 2.4 });
        f.panel((a + b) / 2 - 0.018, (a + b) / 2 + 0.018, y + 0.13, sill, cornice, 0.42);
      }
      band(0, w, sill, sill + 0.08, 0.43, silver, -0.04);
      ribbon(glass, f, sill + 0.08, y + pitch, n, 4, k);
    }
    for (let j = 0; j <= n; j++) {
      const x = w * j / n;
      const l = j === 0 ? -0.42 : x - 0.28, r = j === n ? w + 0.42 : x + 0.28;
      band(l, r, terrace, top, 0.43, lintel);
      brickFace(formwork, point(l, 0.43), point(r, 0.43), top, exchangeStone,
        terrace, { offset: x, scale: 2.4 });
    }
    band(-0.52, w + 0.52, top, top + 0.17, 0.52, slate, -0.24);
    band(-0.62, w + 0.62, top + 0.17, top + 0.65, 0.62, lintel, -0.27);
    band(-0.68, w + 0.68, top + 0.65, top + 0.76, 0.68, silver, -0.31);
  });

  // The plant house occupies just under half the long elevation.
  // Pull it to the west roof edge and recess the louvres in groups
  // behind deep precast cheeks, with a lower deck at either end.
  const screen = spine.rect(2.65 * bay, 8.35 * bay, -0.84, -20.97);
  const crown = top + 4.64;
  mass.block(screen, { base: top, top: crown, tone: recess, roof: roofs[0], edges: false });
  roofSheets(decks, screen, crown + 0.03, 0);
  around(mass, screen, (f, i) => {
    const { length: w, band, point } = f;
    const n = i % 2 ? 2 : 4, pitch = (w - 4.8) / n;
    const sill = top + 1.16, head = crown - 1.02;
    for (const [bottom, upper] of [[top, sill], [head, crown]]) {
      band(-0.3, w + 0.3, bottom, upper, 0.3, lintel);
      brickFace(formwork, point(-0.3, 0.3), point(w + 0.3, 0.3), upper, exchangeStone,
        bottom, { scale: 2.2 });
    }
    for (let j = 0; j <= n; j++) {
      const x = 2.4 + j * pitch;
      const a = j ? x - 0.39 : -0.3, b = j === n ? w + 0.3 : x + 0.39;
      band(a, b, sill, head, 0.3, lintel);
      brickFace(formwork, point(a, 0.3), point(b, 0.3), head, exchangeStone,
        sill, { scale: 2.2, offset: a });
      if (j === n) continue;
      for (let k = 0; k < 7; k++) {
        const y = sill + 0.12 + k * 0.34;
        band(b, x + pitch - 0.39, y, y + 0.09, 0.2, slate);
      }
    }
    band(-0.45, w + 0.45, crown, crown + 0.18, 0.45, silver, -0.3);
  });
}

// Keep the two recessed shop doors and their paving on one set of
// axes. Leave a solid pier where the display windows turn the corner.
export function shulmanShops(width, granby) {
  const count = granby ? 6 : 5, pitch = width / count;
  return Array.from({ length: count }, (_, i) => {
    const door = granby ? i === 0 || i === count - 1 : i === 2;
    const a = i * pitch + (granby && !i ? 0.84 : 0.32);
    const b = (i + 1) * pitch - (!granby && i === count - 1 ? 0.84 : 0.32);
    return { a, b, door, depth: door ? 1.16 : 0.42 };
  });
}

// The pale corner has three full-height slots. Cut the panel courses
// off at the jambs and turn them back into the shadow of each opening.
function cornerSlots({ mass, formwork }, glass, f, outline, centres, belt, top) {
  const { point, band, length } = f;
  const low = 6.12, high = 16.74, inset = 0.56;
  const panel = (a, b, bottom, head) => {
    brickFace(formwork, point(a), point(b), head, exchangeStone, bottom,
      { scale: 2.6, offset: a, rise: bottom - belt });
    for (let y = belt + 2.22; y < head; y += 2.22) {
      if (y > bottom) f.panel(a, b, y, y + 0.036, cornice, 0.03);
    }
  };
  panel(0, length, belt, low);
  panel(0, length, high, top);
  let start = 0;
  for (const x of centres) {
    const l = x - 2.24, r = x + 2.24;
    panel(start, l, low, high);
    start = r;
    const left = point(l + 0.14, -inset), right = point(r - 0.14, -inset);
    outline.push(point(l), left, right, point(r));
    for (const [a, b] of [[point(l), left], [right, point(r)]]) {
      brickFace(formwork, a, b, high, cornice, low, { scale: 2.6 });
    }
    const bay = face(mass, left, right);
    lights(glass, bay, 0, bay.length, low, high, 3, bronze);
    for (let k = 1; k < 9; k++) {
      const y = low + k * (high - low) / 9;
      bay.band(0, bay.length, y, y + 0.084, 0.13, bronze);
    }
    for (const t of [1, 2]) {
      const mid = t * bay.length / 3;
      bay.band(mid - 0.038, mid + 0.038, low, high, 0.15, bronze);
    }
    band(l - 0.08, r + 0.08, low - 0.14, low, 0.12, slate, -inset);
    band(l - 0.08, r + 0.08, high, high + 0.14, 0.08, slate, -inset);
  }
  panel(start, length, low, high);
}

// The older Granby wing has a projecting cornice over three brick
// arches. Spring the hoods from the piers and keep the glazing back
// at the same depth all the way up through the curved heads.
function brickArcade({ mass, brick }, glass, f, outline, belt, top) {
  const { length: w, point, band, rect } = f;
  const span = w / 3, half = span * 0.354;
  const spring = 16.26, depth = 0.48;
  const wall = (a, b, y, h) => brickFace(brick, point(a), point(b), h, masonry[0], y, { offset: a, rise: y });
  for (let j = 0; j < 3; j++) {
    const x = (j + 0.5) * span, l = x - half, r = x + half;
    const left = point(l, -depth), right = point(r, -depth);
    outline.push(point(l), left, right, point(r));
    wall(x - span / 2, l, belt, top);
    wall(r, x + span / 2, belt, top);
    wall(l, r, belt, belt + 0.62);
    band(l, r, belt, belt + 0.62, 0, masonry[0], -depth);
    const bay = face(mass, left, right);
    bay.panel(0, 2 * half, belt + 0.62, spring + 0.64, bronze, 0.035);
    for (let k = 0; k < 3; k++) {
      const y = belt + 0.62 + 3.93 * k, head = k === 2 ? spring + 0.64 : y + 3.51;
      lights(glass, bay, 0, 2 * half, y, head, 3, bronze, j + k);
      bay.band(0, 2 * half, head - 0.87, head - 0.78, 0.14, bronze);
      band(l - 0.06, r + 0.06, y - 0.16, y, k ? -0.16 : 0.12, k ? bronze : cornice, -depth);
    }
    for (const t of [l, r - 0.1]) band(t, t + 0.1, belt + 0.62, spring, -0.19, bronze, -depth);
    // Horizontal cuts close the spandrel from both sides. The outer
    // curve continues above the glass to keep a full lintel at the key.
    for (const side of [-1, 1]) {
      const cut = (h, hood) => {
        const inner = half * Math.sqrt(Math.max(0, 1 - h / 0.64));
        const outer = hood ? (half + 0.24) * Math.sqrt(1 - h / 0.88) : half;
        // Leave a narrow bed in the pier and under the keystone so
        // neither end of a loft collapses to a line.
        const a = x + side * inner, b = x + side * Math.max(outer, inner + 0.008);
        return rect(Math.min(a, b), Math.max(a, b), hood ? 0.15 : 0, hood ? -depth + 0.09 : -depth);
      };
      let a = 0;
      for (const b of [0.15, 0.28, 0.39, 0.48, 0.55, 0.6, 0.63, 0.64, 0.74, 0.81, 0.85, 0.87, 0.88]) {
        if (b <= 0.64) mass.loft(cut(a, false), cut(b, false), spring + a, spring + b, masonry[0]);
        mass.loft(cut(a, true), cut(b, true), spring + a, spring + b, lintel);
        a = b;
      }
    }
    band(l, r, spring + 0.64, top, 0, masonry[0], -depth);
    wall(l, r, spring + 0.64, top);
    band(x - 0.16, x + 0.16, spring + 0.49, spring + 0.9, 0.23, precast);
  }
  for (let j = 0; j <= 3; j++) {
    const x = Math.max(0.26, Math.min(w - 0.26, j * span));
    band(x - 0.22, x + 0.22, belt, top - 0.68, 0.19, masonry[0]);
    mass.loft(rect(x - 0.1, x + 0.1, 0.25, 0), rect(x - 0.33, x + 0.33, 0.5, 0),
      top - 2.01, top - 0.68, lintel);
  }
  band(0, w, top - 0.74, top - 0.42, 0.51, cornice);
  band(0, w, top - 0.42, top - 0.26, 0.61, lintel);
}

export function shulman(site, ring, glass, decks) {
  const { mass, brick, formwork } = site;
  const belt = 4.54, cornerRoof = 17.36, base = [];
  around(mass, ring, (f, i) => {
    const { length: w, point, band } = f;
    base.push(ring[i]);
    if (i !== 1 && i !== 2) {
      brickFace(brick, point(0), point(w), belt, masonry[2]);
      return;
    }
    const granby = i === 2;
    let start = 0;
    for (const { a, b, door, depth } of shulmanShops(w, granby)) {
      const left = point(a, -depth), right = point(b, -depth);
      const stone = !granby || a < w / 2;
      const skin = stone ? formwork : brick, tone = stone ? exchangeStone : masonry[0];
      for (const [p, q] of [[point(start), point(a)], [point(a), left], [right, point(b)]]) {
        brickFace(skin, p, q, 3.84, tone, 0.38, { scale: stone ? 1.8 : 1 });
      }
      band(start, a, 0, 0.38, 0.014, slate, -0.09);
      start = b;
      base.push(point(a), left, right, point(b));
      const bay = face(mass, left, right);
      lights(glass, bay, 0, b - a, door ? 0.04 : 0.4, 3.84, 4, bronze, a < w / 2 ? 1 : 2);
      bay.band(0, b - a, 2.73, 2.87, 0.13, bronze);
      if (door) doors(bay, (b - a) / 2, (b - a) / 4, bronze, 2.7);
      else bay.band(0, b - a, 0, 0.41, 0.12, slate);
    }
    brickFace(granby ? brick : formwork, point(start), point(w), 3.84,
      granby ? masonry[0] : exchangeStone, 0.38, { scale: granby ? 1 : 1.8 });
    band(start, w, 0, 0.38, 0.014, slate, -0.09);
    band(0, w, 3.84, belt, 0.06, bronze, -1.18);
  });
  mass.block(base, { top: belt, tone: masonry[2], edges: false });

  // Wrap the aluminium awning around the pale corner in one piece.
  // The shorter Tazewell leg stops at the first shop.
  const front = face(mass, ring[2], ring[3]);
  const side = face(mass, ring[1], ring[2]);
  const canopy = (out, inner) => [
    side.point(side.length - 6.1, out), front.point(-out, out), front.point(front.length / 2, out),
    front.point(front.length / 2, -inner), front.point(inner, -inner), side.point(side.length - 6.1, -inner),
  ];
  mass.block(canopy(0.91, 1.16), { base: 2.95, top: 3.08, tone: slate, soffit: true, edges: false });
  mass.block(canopy(0.92, 0.06), { base: 3.08, top: 3.16, tone: silver, edges: false });

  // Step the roof down at the party wall and close the recesses at
  // their heads so both roofs extend over the full plan.
  const rear = face(mass, ring[0], ring[1]);
  const mid = front.point(front.length / 2), back = rear.point(rear.length / 2);
  const corner = [back, ring[1], ring[2], mid], older = [mid, ring[3], ring[0], back];
  for (const wing of [corner, older]) {
    const pale = wing === corner, top = pale ? cornerRoof : 18.42;
    const outline = [];
    around(mass, wing, (f, i) => {
      outline.push(wing[i]);
      if (pale && (i === 1 || i === 2)) {
        cornerSlots(site, glass, f, outline, i === 1 ? [6.2, f.length - 6.2] : [f.length / 2], belt, top);
      } else if (!pale && i === 0) {
        brickArcade(site, glass, f, outline, belt, top);
      } else if (i !== 3 || !pale) {
        brickFace(brick, f.point(0), f.point(f.length), top, masonry[2], i === 3 ? cornerRoof : belt);
      }
      if (i !== 3 || !pale) parapet(f, top);
    });
    const sill = pale ? 6.12 : belt, head = pale ? 16.74 : 17.12;
    if (pale) mass.block(wing, { base: belt, top: sill, tone: lintel, soffit: true, edges: false });
    mass.block(outline, { base: sill, top: head, tone: pale ? lintel : masonry[0], edges: false });
    mass.block(wing, { base: head, top, tone: lintel, roof: roofs[2], soffit: true, edges: false });
    roofSheets(decks, wing, top + 0.036, 1);
  }
}
