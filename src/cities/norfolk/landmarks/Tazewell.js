import { FRONTAGE as t } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
import { rainPipe } from './SouthRows.js';
import { bar, doors } from './NorthTrim.js';
import { hallRoof } from './WellsRoof.js';

// Three iron landings on the painted building. The open flights switch
// ends so the stair fits between the brick return and the opposite wall.
function alleyEscape(mass, f, rise) {
  const { band } = f;
  // Begin beyond the jog in the opposite wall at the brick apron.
  const left = 2.96, right = 6;
  for (let i = 0; i < 3; i++) {
    const y = 4.12 + i * rise, a = i % 2 ? right : left, b = i % 2 ? left : right;
    band(left - 0.88, right + 0.88, y - 0.12, y, 0.61, t.tires);
    band(left - 0.88, left, y - 0.12, y, 1.38, t.tires, 0.61);
    band(right, right + 0.88, y - 0.12, y, 1.38, t.tires, 0.61);
    for (const h of [0, 0.96]) band(left - 0.88, right + 0.88, y + h, y + h + 0.06, 1.38, t.tires, 1.32);
    for (let k = 0; k <= 24; k++) {
      const x = left - 0.85 + k * (right - left + 1.7) / 24;
      band(x - 0.019, x + 0.019, y, y + 0.97, 1.37, t.tires, 1.33);
    }
    for (const x of [left - 0.85, right + 0.85]) {
      band(x - 0.03, x + 0.03, y + 0.96, y + 1.02, 1.32, t.tires);
      const bracket = d => f.rect(x - 0.04, x + 0.04, d, d - 0.09);
      mass.loft(bracket(0.28), bracket(1.29), y - 0.67, y - 0.12, t.tires);
      for (let d = 0.39; d < 1.3; d += 0.19) band(x - 0.02, x + 0.02, y, y + 0.96, d, t.tires, d - 0.04);
    }
    if (i === 2) continue;
    for (const d of [0.69, 1.29]) {
      bar(mass, f, a, y, b, y + rise, 0.1, d, t.tires);
      bar(mass, f, a, y + 0.9, b, y + rise + 0.9, 0.05, d, t.tires);
    }
    for (let j = 1; j < 18; j++) {
      const x = a + (b - a) * j / 18, h = y + rise * j / 18;
      band(x - 0.092, x + 0.092, h - 0.057, h, 1.29, t.tires, 0.61);
      if (j % 3 === 0) band(x - 0.023, x + 0.023, h, h + 0.91, 0.69, t.tires, 0.64);
    }
  }
}

// The two long walls face service lanes, not the shopping street.
// Keep the original bond behind the reveals. The outer wythe starts
// above the lane, leaving only a low stone curb along the foot of it.
export function tazewellLane(mass, bricks, glass, f, top, painted) {
  const { point, band, panel, length: w } = f;
  const tone = painted ? t.paint[3] : t.masonry[2];
  const rise = painted ? (top - 4.54) / 3 : 3.39;
  const facing = (a, b, low, high) => {
    band(a, b, low, high, 0.216, tone);
    brickFace(bricks, point(a, 0.216), point(b, 0.216), high, tone, low, { offset: -b, rise: low });
  };
  const count = painted ? 13 : 7;
  let start = 0;
  for (let j = 0; j < count; j++) {
    const x = (j + 0.5) * w / count;
    const half = painted ? 0.58 : 0.71;
    const a = x - half, b = x + half;
    facing(start, a, 3.36, top);
    let low = 3.36;
    for (let i = 0; i < (painted ? 3 : 2); i++) {
      const sill = 4.84 + rise * i, head = sill + 1.74;
      facing(a, b, low, sill);
      lights(glass, f, a, b, sill, head, 2, t.tires, j + i);
      panel(a, b, sill + 0.78, sill + 0.84, t.tires, 0.095);
      band(a - 0.08, b + 0.08, sill - 0.102, sill, 0.31, t.cornice);
      band(a - 0.13, b + 0.13, head, head + 0.16, 0.258, t.masonry[2]);
      low = head;
    }
    facing(a, b, low, top);
    start = b;
    // Shallow service doors interrupt the plinth. Avoid projecting
    // steps in the narrow throat where the lane meets Tazewell.
    const door = j === 2 || (painted && j === 9);
    const l = x - 0.76, r = x + 0.76;
    if (door) {
      panel(l, r, 0, 2.73, t.tires, 0.069);
      panel(l + 0.08, r - 0.08, 0.08, 2.62, t.slate, 0.083);
      band(l, r, 0, 0.047, 0.12, t.cornice);
      band(l - 0.1, r + 0.1, 2.73, 2.91, 0.16, t.stone);
      band(r - 0.23, r - 0.19, 0.93, 1.36, 0.124, t.silver, 0.078);
    }
    if (door || j % 3 === 1) {
      const y = door ? 1.81 : 2.19;
      panel(a, b, y, y + 0.54, t.tires, 0.094);
      for (let k = 0; k < 5; k++) panel(a + 0.05, b - 0.05, y + k * 0.09 + 0.06, y + k * 0.09 + 0.1, t.recess, 0.11);
    }
    // Leave the flush stone keys across the mouth of the east lane.
    const left = painted && !j ? 1.91 : w * j / count;
    const right = w * (j + 1) / count;
    band(left + 0.01, door ? l : right - 0.01, 0, 0.18, 0.104, t.cornice);
    if (door) band(r, right - 0.01, 0, 0.18, 0.104, t.cornice);
  }
  facing(start, w, 3.36, top);
  band(0, w, top, top + 0.29, 0.216, tone, -0.24);
  band(0, w, top + 0.29, top + 0.37, 0.26, painted ? t.bronze : t.stone, -0.28);
  if (painted) alleyEscape(mass, f, rise);
}

// The passage from Tazewell opens onto a small court behind the
// shops. Fit the returns to the exposed lengths between party walls.
// The three-bay end has a covered loading door under a raised parapet.
export function courtBays(mass, bricks, glass, f, top, { bays, floors = 2, loading = false, tone = t.masonry[1] }) {
  const { length: w, point, panel, rect, band } = f;
  const pitch = w / bays, rise = (top - 4.1) / floors;
  const facing = (a, b, low, high) => {
    band(a, b, low, high, 0.24, tone);
    brickFace(bricks, point(a, 0.24), point(b, 0.24), high, tone, low, { offset: -b, rise: low });
  };
  for (let j = 0; j < bays; j++) {
    const x = (j + 0.5) * pitch;
    const half = loading ? 0.94 : 0.69;
    const a = x - half, b = x + half;
    // Lay the outer brick leaf around the dark steel lights. Flare
    // each soldier head out to the jamb by half a brick.
    facing(j * pitch, a, 3.66, top);
    facing(b, (j + 1) * pitch, 3.66, top);
    let low = 3.66;
    for (let k = 0; k < floors; k++) {
      const sill = 4.64 + k * rise, head = sill + rise * 0.58;
      facing(a, b, low, sill);
      lights(glass, f, a, b, sill, head, loading ? 3 : 2, t.tires, j + k);
      for (const h of [0.35, 0.7]) {
        const y = sill + (head - sill) * h;
        panel(a, b, y, y + 0.052, t.tires, 0.088);
      }
      band(a - 0.092, b + 0.092, sill - 0.138, sill, 0.34, t.precast);
      const cut = d => rect(a - d, b + d, 0.293, 0.025);
      mass.loft(cut(0.05), cut(0.185), head, head + 0.26, t.masonry[2], { cap: true, soffit: true });
      low = head + 0.26;
    }
    facing(a, b, low, top);

    if (j === (loading ? 1 : 0)) {
      const l = x - half - 0.16, r = x + half + 0.16;
      panel(l, r, 0, 2.99, t.tires, 0.084);
      for (const mid of [(x + l) / 2, (x + r) / 2]) {
        const d = (r - l) / 4 - 0.035;
        panel(mid - d, mid + d, 0.055, 2.36, t.slate, 0.108);
        for (const y of [0.19, 1.27]) panel(mid - d + 0.08, mid + d - 0.08, y, y + 0.93, t.tires, 0.12);
      }
      band(x - 0.132, x - 0.09, 0.94, 1.31, 0.174, t.silver, 0.113);
      lights(glass, face(mass, point(l, 0.05), point(r, 0.05)), 0, r - l, 2.39, 2.97, 4, t.tires);
      band(l, r, 0, 0.033, 0.24, t.stone);
      band(l - 0.16, r + 0.16, 2.99, 3.18, 0.19, t.cornice);
      if (loading) {
        const roof = d => rect(l - 0.38, r + 0.38, d, d - 0.105);
        mass.loft(roof(1.46), roof(0.1), 3.12, 3.47, t.patina, { cap: true, soffit: true });
        band(l - 0.38, r + 0.38, 3, 3.12, 1.46, t.bronze, 1.35);
        for (const u of [l - 0.18, r + 0.18]) {
          const rod = d => rect(u - 0.024, u + 0.024, d, d - 0.05);
          mass.loft(rod(1.4), rod(0.15), 3.12, 4.21, t.tires);
        }
      }
    } else {
      lights(glass, f, a, b, 1.51, 2.93, 3, t.tires, j);
      band(a - 0.09, b + 0.09, 1.37, 1.51, 0.19, t.cornice);
      panel(a, b, 2.21, 2.27, t.tires, 0.1);
      band(a - 0.12, b + 0.12, 2.93, 3.14, 0.14, t.masonry[2]);
    }
  }
  band(0, w, 3.53, 3.66, 0.28, t.cornice);
  const pipe = loading ? w - 0.43 : 0.43;
  rainPipe(f, pipe, 3.66);
  band(pipe - 0.074, pipe + 0.074, 3.41, 3.53, 0.392, t.bronze, 0.068);
  band(pipe - 0.06, pipe + 0.06, 3.44, top - 0.4, 0.392, t.bronze, 0.25);
  band(pipe - 0.18, pipe + 0.18, top - 0.54, top - 0.3, 0.47, t.slate, 0.23);
  const cap = (a, b, y) => {
    band(a, b, top - 0.04, y, 0.24, tone, -0.23);
    band(a, b, y, y + 0.12, 0.32, t.cornice, -0.31);
    band(a, b, y + 0.12, y + 0.17, 0.35, t.slate, -0.34);
  };
  if (loading) {
    cap(0, pitch, top + 0.28);
    cap(pitch, w - pitch, top + 0.96);
    cap(w - pitch, w, top + 0.28);
  } else cap(0, w, top + 0.28);
}

// Low wired-glass roof lights over the narrow lots on either side
// of the court. The glazing and metal ribs share the ridge line.
export function roofLight(mass, { rect, band }, x, top) {
  band(x - 1.86, x + 1.86, top, top + 0.32, -3.13, t.recess, -5.61);
  const strip = (a, b, y, tone) => mass.loft(rect(a, b, -3.17, -5.57), rect(a, b, -4.32, -4.42),
    top + 0.32, top + y, tone, { cap: true });
  strip(x - 1.8, x + 1.8, 0.96, t.windows[1]);
  for (let i = -3; i <= 3; i++) strip(x + i * 0.6 - 0.032, x + i * 0.6 + 0.032, 1.025, t.slate);
  band(x - 1.84, x + 1.84, top + 0.95, top + 1.04, -4.29, t.slate, -4.45);
}

// Only the court end of the Brooke lot is inside the survey. Keep
// the top light, stack and flashing on this side of the roof.
export function courtRoof(mass, bricks, f, top, lightCentre = f.length / 2) {
  const { band, rect } = f;
  roofLight(mass, f, lightCentre, top);
  const stack = rect(0.79, 1.81, -2.66, -3.45);
  band(0.66, 1.94, top, top + 0.22, -2.53, t.slate, -3.58);
  mass.block(stack, { base: top, top: top + 2.13, tone: t.masonry[2], edges: false });
  around(mass, stack, ({ point, length }) => {
    brickFace(bricks, point(0), point(length), top + 2.13, t.masonry[2], top, { rise: 0 });
  });
  band(0.69, 1.91, top + 1.93, top + 2.12, -2.56, t.masonry[0], -3.55);
  band(0.65, 1.95, top + 2.12, top + 2.23, -2.52, t.cornice, -3.59);
  for (const x of [1.08, 1.52]) {
    band(x - 0.16, x + 0.16, top + 2.23, top + 2.48, -2.89, t.masonry[0], -3.21);
    band(x - 0.11, x + 0.11, top + 2.48, top + 2.49, -2.94, t.tires, -3.16);
  }
}

// Both roof decks sit behind the street cornices. Retain the footprint
// of the upper addition but lower its rear half to a louvered plant room.
export function tazewellRoofs(mass, bricks, glass, decks, ring, top, painted) {
  const f = painted ? face(mass, ring[3], ring[4]) : face(mass, ring[2], ring[3]);
  const { rect } = f;
  if (!painted) {
    roofSheets(decks, ring, top + 0.026, 3, 0.86);
    for (const x of [7.6, 17.3]) roofLight(mass, f, x, top);
    return;
  }
  // The photograph shows a shallow corbel course in the same red
  // as the painted front, with a thin metal drip above it.
  const front = face(mass, ring[2], ring[3]);
  const pitch = front.length / 42;
  for (let j = 0; j < 42; j++) {
    front.band((j + 0.19) * pitch, (j + 0.81) * pitch, top - 0.62, top - 0.43, 0.17, t.paint[3]);
  }
  front.band(0, front.length, top - 0.43, top - 0.37, 0.19, t.masonry[2]);
  front.band(0, front.length, top + 0.074, top + 0.13, 0.326, t.tires, -0.23);
  // Infer the sheltered steel lights from Brooke Court and a low hip
  // like the Wells roof. Keep the plant room below the end transoms.
  const tone = t.masonry[2], depth = 0.34;
  const wing = (a, b, high, plant) => {
    const shell = [];
    around(mass, rect(a, b, -0.8, -10.3), ({ length: w, band, point, rect: bay, panel }, i) => {
      shell.push(point(0));
      if (plant && i === 3) return; // Shared wall.
      const sill = top + (plant ? 0.51 : i === 1 ? 2.35 : 0.97);
      const head = high - (plant ? 0.36 : i === 1 ? 0.43 : 0.65);
      const inset = face(mass, point(0, -depth), point(w, -depth));
      const bond = (l, r, low, up) => brickFace(bricks, point(l), point(r), up, tone, low,
        { offset: w - r, rise: low });
      const count = plant && i === 1 ? 3 : 2;
      const pitch = plant ? (w - 1) / count : w * 0.46;
      const half = plant ? pitch / 2 - 0.24 : 1.32;
      let start = 0;
      for (let j = 0; j < count; j++) {
        const x = w / 2 + (j - (count - 1) / 2) * pitch;
        const l = x - half, r = x + half;
        shell.push(point(l), point(l, -depth), point(r, -depth), point(r));
        bond(start, l, top, high);
        for (const [low, up] of [[top, sill - 0.12], [head + 0.14, high]]) {
          band(l, r, low, up, 0, tone, -depth);
          bond(l, r, low, up);
        }
        brickFace(bricks, point(l), point(l, -depth), head, tone, sill, { rise: sill });
        brickFace(bricks, point(r, -depth), point(r), head, tone, sill, { rise: sill });
        band(l - 0.09, r + 0.09, sill - 0.12, sill, 0.14, t.precast, -depth);
        band(l - 0.11, r + 0.11, head, head + 0.14, 0.065, t.lintel, -depth);
        if (plant) {
          panel(l, r, sill, head, t.tires, -depth + 0.02);
          for (const u of [l + 0.05, r - 0.05]) {
            band(u - 0.04, u + 0.04, sill, head, -0.04, t.slate, -depth);
          }
          const blade = d => bay(l + 0.09, r - 0.09, d, d - 0.036);
          for (let k = 0; k < 7; k++) {
            const y = sill + 0.05 + k * 0.13;
            const nose = blade(-0.06);
            mass.loft(nose, blade(-0.24), y, y + 0.085, t.slate, { cap: true });
            mass.loft(nose, nose, y - 0.026, y, t.roofs[1], { soffit: true });
          }
        } else if (i === 1) {
          lights(glass, inset, l, r, sill, head, 3, t.tires, j);
        } else {
          factoryLight(glass, inset, l, r, sill, head, 3, t.tires, i + j);
        }
        start = r;
      }
      bond(start, w, top, high);
    });
    mass.block(shell, { base: top, top: high, tone, edges: false });
  };
  wing(11, 19.8, top + 3.5, false);
  f.band(10.89, 19.91, top + 3.35, top + 3.62, -0.69, t.cornice, -10.41);
  f.band(10.75, 20.05, top + 3.62, top + 3.76, -0.55, t.slate, -10.55);
  const eaves = rect(10.76, 20.04, -0.56, -10.54);
  const ridge = rect(13.74, 17.06, -5.48, -5.62);
  hallRoof(mass, decks, eaves, ridge, top + 3.72, top + 4.62);
  // Bed the rolled flashing on narrow battens along the shallow hips.
  for (const [i, corner] of eaves.entries()) {
    const { rect: hip, length } = face(mass, corner, ridge[i]);
    const seat = hip(length - 0.53, length, 0.07, -0.07);
    mass.loft(hip(0, 0.53, 0.07, -0.07), seat, top + 3.75, top + 4.62, t.slate);
    mass.loft(seat, hip(length - 0.04, length, 0.07, -0.07), top + 4.62, top + 4.7, t.slate);
  }

  wing(19.8, 26, top + 1.86, true);
  // Return the membrane flashing against the taller brick wall.
  f.band(19.8, 26.09, top + 1.71, top + 1.94, -0.71, t.cornice, -10.39);
  f.band(19.8, 26.14, top + 1.94, top + 2, -0.66, t.slate, -10.44);
  roofSheets(decks, rect(19.8, 26, -0.8, -10.3), top + 2.03, 0, 0.9);
  f.band(19.8, 19.89, top + 2, top + 2.17, -0.8, t.slate, -10.3);
}

export function shopLayout(width) {
  const count = Math.max(1, Math.round(width / 5.36));
  return { count, bay: width / count, door: Math.floor(count / 2) };
}

// The Brooke lots face the back of the Tazewell shops. Their street
// elevations are beyond the survey. Carry the three-bay rhythm, steel
// lights and pale terracotta round to the court without copying the signs.
function factoryLight(glass, f, l, r, sill, head, panes, frame, seed) {
  lights(glass, f, l, r, sill, head, panes, frame, seed);
  const pitch = (r - l) / panes;
  for (let j = 1; j < panes; j++) {
    const x = l + j * pitch;
    f.band(x - 0.024, x + 0.024, sill, head, 0.115, frame, 0.045);
  }
  for (const level of [0.34, 0.68]) {
    const y = sill + (head - sill) * level;
    f.panel(l, r, y, y + 0.054, frame, 0.088);
  }
}

function serviceEntry(mass, glass, f, l, r, deep, wide) {
  const { band, point, rect } = f;
  const frame = wide ? t.slate : t.bronze;
  const back = face(mass, point(l, -deep), point(r, -deep));
  const w = back.length, leaf = w / 2;
  band(l, r, 0, 0.046, 0.058, t.cornice, -deep);
  for (const x of [leaf / 2, leaf * 1.5]) {
    const a = x - leaf / 2 + 0.016, b = x + leaf / 2 - 0.016;
    back.band(a, b, 0.046, 2.52, 0.084, frame);
    for (const y of [0.18, 0.72]) {
      back.panel(a + 0.11, b - 0.11, y, y + 0.44, t.tires, 0.091);
      back.panel(a + 0.16, b - 0.16, y + 0.046, y + 0.394, frame, 0.1);
    }
    const light = face(mass, back.point(a, 0.066), back.point(b, 0.066));
    factoryLight(glass, light, 0.06, b - a - 0.06, 1.24, 2.46, 2, frame, 1);
    const u = x < leaf ? b - 0.084 : a + 0.084;
    back.band(u - 0.019, u + 0.019, 0.91, 1.21, 0.171, t.silver, 0.082);
  }
  lights(glass, back, 0, w, 2.52, 3.26, wide ? 6 : 4, frame, 2);
  back.band(0, w, 2.48, 2.56, 0.123, frame);
  for (const x of [l, r]) {
    band(x - 0.061, x + 0.061, 0, 3.26, 0.058, frame, -deep);
    band(x - 0.13, x + 0.13, 0, 0.41, 0.091, t.cornice);
  }
  if (!wide) return;
  // Sloped sheet-metal hood hung from the brick spandrel. Keep the
  // underside and both tie rods above the service passage.
  const sheet = d => rect(l - 0.35, r + 0.35, d, d - 0.088);
  mass.loft(sheet(0.94), sheet(0.04), 3.17, 3.43, t.patina, { cap: true, soffit: true });
  band(l - 0.36, r + 0.36, 3.06, 3.18, 0.95, t.bronze, 0.84);
  for (const x of [l - 0.2, r + 0.2]) {
    const rod = d => rect(x - 0.025, x + 0.025, d, d - 0.05);
    mass.loft(rod(0.9), rod(0.055), 3.18, 4.13, t.tires);
  }
}

// Cut only the first wall. Keep the OSM returns, including the short
// wall with the paired doors opposite the existing stone landing.
export function brookeCourt(mass, bricks, glass, ring, top, tone, wide) {
  const f = face(mass, ring[0], ring[1]);
  const { band, point, length: w } = f;
  const pitch = w / 3, cuts = [], trim = wide ? t.cornice : t.precast;
  const inset = face(mass, point(0, -0.32), point(w, -0.32));
  const frame = wide ? t.paint[2] : t.bronze;
  const bond = (a, b, low, high) => brickFace(bricks, point(a), point(b), high, tone, low,
    { offset: w - b, rise: low });
  let start = 0;
  for (let j = 0; j < 3; j++) {
    const x = pitch * (j + 0.5), door = j === (wide ? 1 : 2);
    const half = wide ? 2.29 : 0.97;
    const l = x - half, r = x + half, deep = door ? 0.91 : 0.34;
    cuts.push(point(l), point(l, -deep), point(r, -deep), point(r));
    bond(start, l, 0, top);
    const fill = (a, b, low, high) => {
      band(a, b, low, high, 0, tone, -deep);
      bond(a, b, low, high);
    };
    let low = 0;
    if (door) {
      const a = x - (wide ? 1.53 : half), b = 2 * x - a;
      if (wide) {
        fill(l, a, 0, 3.26);
        fill(b, r, 0, 3.26);
      }
      serviceEntry(mass, glass, f, a, b, deep, wide);
      band(a - 0.18, b + 0.18, 3.26, 3.51, 0.12, trim, -deep);
      low = 3.26;
    }
    for (let k = door ? 1 : 0; k < (wide ? 3 : 2); k++) {
      const sill = k ? 4.59 + (k - 1) * 3.4 : 0.86;
      const head = k ? sill + (wide ? 2.39 : 2.73) : 3.26;
      fill(l, r, low, sill);
      if (door) band(l, r, sill, head, -0.34, t.recess, -deep);
      factoryLight(glass, inset, l, r, sill, head, wide ? 7 : 3, frame, j + k);
      // The lane pinches at the last ground-floor light. Keep its
      // sill flush and end the plinth before the opposing corner.
      const flush = wide && j === 2 && k === 0;
      band(l - 0.11, r + 0.11, sill - 0.15, sill, flush ? 0.028 : 0.142, trim, -0.34);
      band(l - 0.13, r + 0.13, head, head + 0.22, 0.085, wide ? t.masonry[2] : trim, -0.34);
      if (!wide) {
        const key = radius => f.rect(x - radius, x + radius, 0.136, 0.05);
        mass.loft(key(0.102), key(0.176), head - 0.071, head + 0.29, t.lintel, { cap: true, soffit: true });
      }
      low = head;
    }
    fill(l, r, low, top);
    start = r;
  }
  bond(start, w, 0, top);
  mass.block([ring[0], ...cuts, ...ring.slice(1)], { top, tone, roof: t.roofs[1] });
  const axis = wide ? w / 2 : w - pitch / 2, stop = wide ? 1.66 : 1.1;
  for (const [a, b] of [[0, axis - stop], [axis + stop, wide ? 2 * pitch + 0.42 : w]]) {
    band(a, b, 0, 0.45, 0.065, trim);
    band(a, b, 0.45, 0.52, 0.1, t.cornice);
  }
  if (wide) {
    rainPipe(f, 0.24, top);
    rainPipe(f, 2 * pitch, top);
  } else {
    for (let j = 0; j <= 3; j++) {
      const x = 0.26 + j * (w - 0.52) / 3;
      band(x - 0.15, x + 0.15, 0.52, top - 0.54, 0.124, trim);
      band(x - 0.207, x + 0.207, top - 0.69, top - 0.47, 0.184, t.lintel);
    }
    band(0, w, 3.71, 3.92, 0.16, trim);
    band(0, w, 3.92, 4.02, 0.213, t.lintel);
  }
  courtCoping(f, top, wide, tone);
  if (wide) {
    // This part of the party wall rises clear of the lower roof.
    const wall = face(mass, ring[2], ring[3]);
    for (const x of [2.3, 6.32, 10.34]) {
      factoryLight(glass, wall, x - 1.32, x + 1.32, 9.46, 10.94, 5, frame, 2);
      wall.band(x - 1.46, x + 1.46, 9.31, 9.46, 0.19, trim);
      wall.band(x - 1.43, x + 1.43, 10.94, 11.13, 0.13, tone);
    }
  }
}

function courtCoping({ length: w, band }, top, wide, tone) {
  const trim = wide ? t.cornice : t.lintel;
  band(0, w, top - 0.48, top - 0.31, 0.125, wide ? tone : t.precast);
  band(0, w, top - 0.31, top - 0.17, 0.25, trim);
  const n = Math.round(w / (wide ? 0.52 : 0.32));
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * w / n;
    band(x - 0.083, x + 0.083, top - 0.47, top - 0.31, 0.209, wide ? tone : trim, 0.1);
  }
  for (let j = 0; j < 3; j++) {
    const l = j * w / 3, r = (j + 1) * w / 3;
    const high = top + (j === 1 ? 0.93 : 0.38);
    band(l, r, top - 0.17, high, 0.078, wide ? tone : t.precast, -0.36);
    band(l, r, high, high + 0.12, 0.152, trim, -0.43);
    if (j !== 1) continue;
    const count = wide ? 7 : 3, step = (r - l - 0.42) / count;
    for (let i = 0; i < count; i++) {
      const x = l + 0.21 + (i + 0.5) * step;
      band(x - 0.32, x + 0.32, top + 0.16, high - 0.14, 0.102, trim);
      band(x - 0.25, x + 0.25, top + 0.23, high - 0.21, 0.12, wide ? tone : t.precast);
    }
  }
}

// Long raised monitor over the court end only. Keep the sloping caps,
// flashing and clerestory within the surveyed portion of the roof.
export function courtMonitor(mass, decks, f, top) {
  const { rect, band, length: w } = f;
  const curb = rect(2.1, w - 2.1, -2.31, -6.61);
  band(1.95, w - 1.95, top, top + 0.21, -2.16, t.slate, -6.76);
  mass.block(curb, { base: top + 0.21, top: top + 1.37, tone: t.paint[2], edges: false });
  around(mass, curb, ({ band, panel, length }, i) => {
    const n = i % 2 ? 4 : 14;
    for (let j = 0; j < n; j++) {
      panel(j * length / n + 0.046, (j + 1) * length / n - 0.046, top + 0.34, top + 1.25, t.windows[2], 0.024, t.sky);
    }
    band(0, length, top + 0.21, top + 0.32, 0.09, t.silver);
  });
  const rim = rect(1.92, w - 1.92, -2.13, -6.79);
  const ridge = rect(1.92, w - 1.92, -4.39, -4.53);
  mass.loft(rim, ridge, top + 1.37, top + 2.1, t.slate, { cap: true, soffit: true });
  for (const i of [0, 2]) {
    roofSheets(decks, [rim[i], rim[i + 1], ridge[i + 1], ridge[i]], top + 1.39, 0, 0.75, 0.73 / 2.26);
  }
  band(1.9, w - 1.9, top + 2.1, top + 2.18, -4.34, t.slate, -4.58);
}

// The stair faces the paired grates on the West Tazewell landing.
// Share the same splay between the concrete cut and the glazed returns.
export const deckStair = { left: 0.48, right: 6.1, half: 1.34, depth: 1.05, head: 2.46 };
export function deckRecess(point) {
  const { left, right, half, depth } = deckStair, x = (left + right) / 2;
  return [point(x - half), point(x - 1.16, -depth), point(x + 1.16, -depth), point(x + half)];
}

// The two sidelights turn back under the continuous transom. Carry
// the steel rails around the splay, stopping at the bronze door stops.
function stairEntry(mass, glass, { point, band }, x, dy) {
  const { left, right, half, head, depth } = deckStair;
  const [a, b, c, d] = deckRecess(point);
  const back = face(mass, b, c);
  lights(glass, back, 0, back.length, 0.035, head, 2, t.bronze);
  doors(back, back.length / 2, 1.06, t.bronze, 2.36);
  back.band(0, back.length, 0.02, 0.086, 0.164, t.silver);
  for (const offset of [0.122, 0.143]) {
    back.band(0.091, back.length - 0.091, 0.086, 0.09, offset + 0.008, t.slate, offset);
  }
  // Close the soffit between the concrete opening and the projecting transom.
  band(x - half, x + half, 2.409, head, 0.35, t.cornice, -0.055);
  for (const [l, r] of [[left, x - half], [x + half, right]]) {
    glass.panel(point(l), point(r), 0.09, head, t.windows[0], 0.35, t.sky);
  }
  glass.panel(point(left), point(right), head, dy - 0.2, t.windows[0], 0.35, t.sky);
  for (const [start, end] of [[point(x - half, 0.35), b], [c, point(x + half, 0.35)]]) {
    const side = face(mass, start, end), w = side.length;
    lights(glass, side, 0, w, 0.62, head, 1, t.slate);
    side.band(0, w, 0, 0.61, 0.081, t.slate);
    for (const [base, top] of [[0.03, 0.28], [0.61, 0.68], [1.018, 1.096]]) {
      side.band(0, w, base, top, 0.103, t.silver, 0.044);
    }
    side.band(0, w, 2.395, head, 0.109, t.bronze);
  }

  // Extend the paired flags up to the threshold. Keep their centre
  // joint on the seam between the two grates already in the walk.
  const front = s => point(x + s * half, 0.42);
  mass.block([front(-1), front(1), d, c, b, a], { top: 0.022, tone: t.slate, edges: false });
  for (const sign of [-1, 1]) {
    const flag = [point(x + sign * 0.012, 0.405), point(x + sign * (half - 0.078), 0.405),
      point(x + sign * (back.length / 2 - 0.096), 0.176 - depth), point(x + sign * 0.012, 0.176 - depth)];
    mass.block(sign > 0 ? flag : flag.reverse(), { base: 0.022, top: 0.035, tone: t.precast, edges: false });
    const u = x + sign * 0.54;
    band(u - 0.16, u + 0.16, 2.385, head, -0.33, t.slate, -0.58);
    band(u - 0.121, u + 0.121, 2.371, 2.385, -0.364, t.shop, -0.546);
  }
}

// Keep the canopy cantilevered off the brick jambs above the walk.
export function deckExit(mass, glass, f, dy) {
  const { band, rect, panel } = f;
  const { left, right, half } = deckStair, centre = (left + right) / 2;
  stairEntry(mass, glass, f, centre, dy);
  for (let j = 1; j <= 2; j++) {
    const x = left + j * (right - left) / 3 - 0.045;
    band(x - 0.055, x + 0.055, deckStair.head, dy - 0.14, 0.407, t.silver, 0.31);
  }
  band(0.4, right, dy - 0.25, dy + 0.04, 0.458, t.slate, 0.27);
  for (const [a, b] of [[0.35, centre - half], [centre + half, right]]) {
    band(a, b, 0.02, 0.28, 0.433, t.silver);
    panel(a, b, 0, 0.58, t.bronze, 0.056, t.masonry[2]);
  }
  // Continue the frame across the sidelights. Keep all the supports
  // on the stair face, leaving the brick footway open below the hood.
  for (const x of [0.419, right - 0.045]) {
    band(x - 0.058, x + 0.058, 0.03, dy, 0.439, t.slate);
  }
  for (const s of [-1, 1]) {
    const u = centre + s * half;
    band(u - 0.07, u + 0.07, 0.04, 2.52, 0.487, t.bronze, 0.313);
    const end = s < 0 ? left : right - 0.1;
    const l = Math.min(u, end), r = Math.max(u, end);
    band(l, r, 0.28, 0.61, 0.405, t.slate);
    band(l, r, 0.61, 0.68, 0.458, t.silver);
    band(l, r, 1.018, 1.096, 0.433, t.silver);
    band(l, r, 2.418, 2.501, 0.43, t.bronze);
    const lamp = s < 0 ? 0.23 : right + 0.13;
    band(lamp - 0.089, lamp + 0.089, 1.52, 2.31, 0.552, t.slate, 0.439);
    panel(lamp - 0.061, lamp + 0.061, 1.604, 2.228, t.lintel, 0.564, t.shop);
    const tie = d => rect(u - 0.027, u + 0.027, d, d - 0.061);
    mass.loft(tie(1.15), tie(0.442), 3.01, dy + 0.1, t.silver);
    band(u - 0.08, u + 0.08, dy - 0.021, dy + 0.158, 0.494, t.slate, 0.394);
    band(u - 0.041, u + 0.041, 2.703, 2.76, 1.19, t.bronze, 0.41);
  }
  band(centre - half, centre + half, 2.41, 2.54, 0.481, t.bronze, 0.31);
  band(centre - 1.61, centre + 1.61, 2.76, 2.94, 1.21, t.slate, 0.15);
  band(centre - 1.66, centre + 1.66, 2.94, 3.02, 1.26, t.silver, 0.15);
  band(centre - 0.69, centre + 0.69, 2.72, 2.76, 0.96, t.lintel, 0.79);
}

// Project the Tazewell courses past the corner to meet the Granby
// face. The two surveyed walls are slightly off a right angle.
function cornerBand({ band, length }, granby, from, low, high, depth, tone) {
  band(from, granby ? length : length + depth, low, high, depth, tone);
}

// The narrow end on Granby has just two lights across. Continue the
// rusticated second storey around to the recessed sashes on Tazewell,
// interrupting each pale course at the actual opening.
function stripedBase(glass, f, base, granby) {
  const { length: w, band } = f;
  const count = granby ? 2 : 13;
  const left = granby ? 1.36 : 1.32, right = w - (granby ? 1.36 : 1.26);
  const pitch = (right - left) / count;
  const course = (a, b) => {
    for (let i = 0; i < 4; i++) {
      const y = 4.52 + i * 0.86;
      band(a, b, y, y + 0.39, 0.09, t.precast);
    }
  };
  let prev = 0;
  for (let i = 0; i < count; i++) {
    const x = left + (i + 0.5) * pitch;
    if (granby) {
      sash(glass, f, x, 1.42, 4.73, 7.36, i);
      band(x - 0.85, x + 0.85, 4.57, 4.73, 0.18, t.lintel);
    }
    const half = granby ? 0.8 : 0.89;
    course(prev, x - half);
    prev = x + half;
  }
  course(prev, w);
  cornerBand(f, granby, 0, base - 0.65, base - 0.22, 0.17, t.precast);
  cornerBand(f, granby, 0, base - 0.22, base, 0.28, t.lintel);
}

// Cut through the outer brick leaf. Keep the bond aligned across the
// piers and spandrels, and turn it into the jambs on the surveyed bearing.
function cornerWall(bricks, outline, f, base, top, tone) {
  const { point, length: w, band } = f;
  let start = 0;
  const skin = (l, r, y, h, d = 0) =>
    brickFace(bricks, point(l, d), point(r, d), h, tone, y, { offset: w - r, rise: y });
  const cut = (l, r, back) => {
    skin(start, l, base, top);
    start = r;
    outline.push(point(l), point(l, back), point(r, back), point(r));
    brickFace(bricks, point(l), point(l, back), top, tone, base, { rise: base });
    brickFace(bricks, point(r, back), point(r), top, tone, base, { rise: base });
    return (y, h) => {
      band(l, r, y, h, 0, tone, back);
      skin(l, r, y, h);
    };
  };
  return { cut, skin, finish: () => skin(start, w, base, top) };
}

// Four lights share each deep opening. The sill bridges to the frame
// and the two sloping soffits rise to meet the key above the glass.
function cornerWindows(mass, glass, f, wall, x, base, pitch, seed, lane) {
  const { band, panel, rect } = f;
  const half = lane ? 0.61 : 0.69, back = -0.34;
  const fill = wall.cut(x - half, x + half, back);
  let low = base;
  for (let j = 0; j < 4; j++) {
    const y = base + j * pitch, square = lane || j === 3;
    const head = y + (lane ? 2.58 : square ? 2.41 : 2.82);
    const sill = y + 0.49;
    fill(low, y + 0.36);
    sash(glass, f, x, 2 * half - 0.12, sill, head, j + seed, back);
    band(x - half - 0.08, x + half + 0.08, y + 0.36, sill, 0.158, t.lintel, back);
    if (!lane) {
      const rail = sill + (head - sill) * 0.56; // Match the meeting rail in sash().
      for (const dx of [-0.29, 0.29]) {
        panel(x + dx - 0.02, x + dx + 0.02, rail, head, t.lintel, back + 0.114);
      }
    }
    if (square) {
      band(x - half - 0.07, x + half + 0.07, head, head + 0.14, 0.086, t.cornice, back);
    } else {
      cornerArch(mass, rect, x, head, back);
    }
    low = head + 0.14;
  }
  fill(low, base + 4 * pitch);
}

function cornerArch(mass, rect, x, head, back) {
  // Two pitches on each side soften the arch as it reaches the crown.
  const arch = r => rect(x - r, x + r, back + 0.051, back);
  for (const side of [-1, 1]) {
    const heel = x + side * 0.74;
    const cut = r => {
      const u = x + side * r;
      return rect(Math.min(u, heel), Math.max(u, heel), 0.13, back);
    };
    mass.loft(cut(0.67), cut(0.4), head, head + 0.1, t.cornice, { soffit: true });
    mass.loft(cut(0.4), cut(0), head + 0.1, head + 0.14, t.cornice);
  }
  mass.loft(arch(0.67), arch(0.4), head, head + 0.1, t.recess);
  mass.loft(arch(0.4), arch(0.01), head + 0.1, head + 0.14, t.recess);
  mass.loft(rect(x - 0.74, x + 0.74, 0.13, 0), rect(x - 0.15, x + 0.15, 0.13, 0),
    head + 0.14, head + 0.26, t.cornice, { cap: true });
  for (const dx of [-0.68, 0, 0.68]) {
    const key = (u, r) => rect(u - r, u + r, 0.176, 0.02);
    const low = head + (dx ? -0.035 : 0.084);
    mass.loft(key(x + dx, 0.086), key(x + dx * 1.12, 0.145), low, low + 0.31, t.precast, { cap: true, soffit: true });
  }
}

function bracketCornice(mass, f, top, granby) {
  const { length: w, band, rect } = f;
  // Run the long mouldings through the corner and butt the short
  // return into them. Leave the party wall behind the end bracket.
  const strip = (a, b, d, tone) => band(granby ? 0 : -d, granby ? w : w + d, top + a, top + b, d, tone, -0.24);
  strip(-0.92, -0.77, 0.21, t.precast);
  strip(-0.77, -0.24, 0.14, t.bronze);
  const count = Math.round(w / 1.14);
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * w / count;
    const cut = d => rect(x - 0.113, x + 0.113, d, 0.12);
    mass.loft(cut(0.27), cut(0.68), top - 0.74, top - 0.32, t.cornice, { soffit: true });
    band(x - 0.15, x + 0.15, top - 0.32, top - 0.22, 0.73, t.precast);
  }
  strip(-0.22, 0.07, 0.87, t.bronze);
  strip(0.07, 0.16, 0.94, t.cornice);
  strip(0.16, 0.29, 0.97, t.slate);
}

// The adjoining shops end well below this wall. Keep it blind, with
// shallow brick panels between the two flue piers. Stop the recesses
// above the lower roof so the junction stays closed along its full run.
function partyWall(mass, bricks, f, wall, base, top, tone) {
  const { length: w, band, rect } = f;
  const half = 0.87, back = -0.23, ledge = 13.74;
  for (let i = 0; i < 3; i++) {
    const l = i * w / 3 + half, r = (i + 1) * w / 3 - half;
    const fill = wall.cut(l, r, back);
    fill(base, ledge);
    wall.skin(l, r, ledge, top - 0.56, back);
    fill(top - 0.56, top);
    band(l, r, ledge - 0.05, ledge + 0.07, 0.035, t.slate, back);
    band(l, r, top - 0.7, top - 0.56, -0.09, tone, back);
    band(i === 0 ? 0 : l, i === 2 ? w : r, top, top + 0.27, 0.025, t.cornice, -0.24);
  }
  for (const x of [w / 3, 2 * w / 3]) {
    const stack = rect(x - half, x + half, 0, -0.84);
    mass.block(stack, { base: top, top: top + 1.35, tone, edges: false });
    around(mass, stack, ({ point, length }) => {
      brickFace(bricks, point(0), point(length), top + 1.35, tone, top, { rise: top });
    });
    band(x - 0.97, x + 0.97, top + 1.12, top + 1.32, 0.1, t.masonry[2], -0.94);
    band(x - 1, x + 1, top + 1.32, top + 1.46, 0.13, t.cornice, -0.97);
    for (const u of [x - 0.37, x + 0.37]) {
      band(u - 0.2, u + 0.2, top + 1.46, top + 1.73, -0.22, t.masonry[0], -0.62);
      band(u - 0.15, u + 0.15, top + 1.73, top + 1.74, -0.27, t.tires, -0.57);
    }
  }
}

export function tazewellCorner(mass, bricks, glass, decks, ring, base, tone) {
  // The storey count is visible from both streets. Estimate the rise
  // from the window spacing above the existing two-storey base.
  const pitch = 3.46, top = base + pitch * 4, outline = [];
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    outline.push(ring[i]);
    const wall = cornerWall(bricks, outline, f, base, top, tone);
    if (i !== 3 && i !== 4) {
      if (i === 0) cornerWindows(mass, glass, f, wall, w / 2, base, pitch, 0, true);
      if (i === 5) partyWall(mass, bricks, f, wall, base, top, tone);
      else band(0, w, top, top + 0.27, 0.025, t.cornice, -0.24);
      wall.finish();
      return;
    }
    const granby = i === 4, bays = granby ? 2 : 10;
    stripedBase(glass, f, base, granby);
    for (let k = 0; k < bays; k++) {
      const x = 1.36 + (k + 0.5) * (w - 2.72) / bays;
      cornerWindows(mass, glass, f, wall, x, base, pitch, k, false);
    }
    wall.finish();
    for (let j = 1; j < 4; j++) {
      const y = base + j * pitch;
      band(0, w, y - 0.09, y + 0.04, 0.114, t.precast);
    }
    const step = (top - 0.92 - 4.08) / 40;
    for (let k = 0; k < 40; k++) {
      const y = 4.08 + k * step, run = k % 2 ? 0.81 : 1.16;
      band(0, run, y, y + step - 0.031, 0.194, t.precast);
      cornerBand(f, granby, w - run, y, y + step - 0.031, 0.194, t.precast);
    }
    bracketCornice(mass, f, top, granby);
  });
  mass.block(outline, { base, top, tone, roof: t.roofs[1], edges: false });
  roofSheets(decks, ring, top + 0.035, 3);
  const street = face(mass, ring[3], ring[4]);
  for (const x of [0.23, 0.51, 0.79]) roofLight(mass, street, x * street.length, top);
}
