import { FRONTAGE } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, brickFace, face, lights } from './StreetFront.js';

const { masonry, cornice, tires, slate, bronze, patina, roofs, silver, windows, sky } = FRONTAGE;
const pitch = 3.23, deck = 4 * pitch + 0.12;

// The top pair of windows on the projecting wings have semicircular
// heads. Sweep the dark frame and the fanlight from the same spring.
function arch(mass, { rect }, x, y, r, depth) {
  for (const inset of [0, 0.074]) {
    const radius = r - inset;
    const section = a => {
      const half = Math.max(0.006, radius * Math.cos(a));
      return rect(x - half, x + half, depth + (inset ? 0.087 : 0.062), depth);
    };
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
      mass.loft(section(a), section(b), y + radius * Math.sin(a), y + radius * Math.sin(b),
        inset ? sky : tires);
    }
  }
}

// Return the brick to the glass on the ends as well as the entrance
// walls. Keep the original survey line at the face of every pier.
const setback = 1.12, reveal = 0.36, jamb = 0.38;
export const galleryInset = 0.94;
const baseBrick = FRONTAGE.brick[1];

// The paired corner stacks stand forward of the broad centre lights.
// Use the same five faces for the floor plate, window walls and coping.
function endWall(mass, f) {
  const { point, length } = f;
  const left = 4.48, right = length - left;
  const line = [point(0), point(left), point(left, -0.56),
    point(right, -0.56), point(right), point(length)];
  return line.slice(1).map((b, i) => face(mass, line[i], b));
}

function courtWall(mass, bricks, glass, f, tone, index, centre = false) {
  const { band, point, length: w } = f;
  const mid = w / 2;
  const entry = index === 5 || index === 15, street = index === 5;
  const end = index === 0 || index === 10;
  const back = entry ? -setback : -reveal;
  function pier(l, r, y, h, color) {
    if (r <= l) return;
    band(l, r, y, h, 0, color, back);
    if (color === baseBrick) {
      // Raked bands in the lighter ground storey stop at each opening.
      for (let i = 1; i <= 5; i++) {
        const line = i * 0.586;
        if (line > y && line < h) f.panel(l, r, line, line + 0.032, masonry[2], 0.032);
      }
    }
    brickFace(bricks, point(l), point(r), h, color, y, { offset: l, rise: y });
  }
  function bay(l, r, sill, head, panes, seed, arched = false) {
    const recess = panes === 3 ? 0.29 : 0.19;
    band(l, r, sill, head, -recess, tires, back);
    const step = (r - l) / panes;
    for (let i = 0; i < panes; i++) {
      const a = point(l + step * i + 0.046), b = point(l + step * (i + 1) - 0.046);
      glass.panel(a, b, sill + 0.06, sill + 0.51, windows[3], 0.02 - recess, windows[1]);
      glass.panel(a, b, sill + 0.57, head - 0.06, windows[(seed + i) % 3], 0.02 - recess, sky);
    }
    band(l - 0.04, r + 0.04, sill - 0.095, sill, 0.056, masonry[2], -recess);
    band(l, r, head, head + 0.045, 0.036, bronze, -recess);
    if (arched) return;
    // Soldier course above the steel lintel. A fine mortar joint
    // returns to the running bond at either end of the course.
    const count = Math.round((r - l) / 0.102);
    f.panel(l, r, head + 0.045, head + 0.255, sill < pitch ? masonry[1] : tone, 0.028);
    for (let i = 0; i <= count; i++) {
      const x = l + (r - l) * i / count;
      f.panel(x - 0.005, x + 0.005, head + 0.045, head + 0.255, cornice, 0.033);
    }
  }

  for (let k = 0; k < 4; k++) {
    const base = k * pitch, top = k === 3 ? deck : base + pitch;
    const sill = base + 0.72, head = base + 2.69;
    const openings = [];
    if (entry) {
      // Narrow sash over the entrance, wider picture windows on either side.
      const side = street ? [0.16, 0.315] : [0.105, 0.227, 0.354];
      for (const sign of [-1, 1]) {
        if (k) openings.push([mid + sign * 1.24, 1.17, 1], [mid + sign * w * 0.323, 3.19, 3]);
        else for (const u of side) openings.push([sign > 0 ? w * (1 - u) : w * u, 1.14, 1]);
        if (k && !street) openings.push([mid + sign * w * 0.184, 1.16, 1]);
      }
      if (!k) openings.push([mid, 3.56, 0]);
      openings.sort((a, b) => a[0] - b[0]);
    } else if (end) {
      if (centre) openings.push([mid, k ? 3.19 : 1.17, k ? 3 : 1]);
      else openings.push([mid - 1.02, 1.17, 1], [mid + 1.02, 1.17, 1]);
    } else if (index === 12 || index === 18) {
      openings.push([mid, 1.17, 1]);
    } else {
      for (const u of [0.27, 0.73]) openings.push([u * w, 1.17, 1]);
    }
    const color = k ? tone : baseBrick;
    let left = 0;
    for (const [x, width, panes] of openings) {
      const l = x - width / 2, r = x + width / 2;
      pier(left, l, base, top, color);
      if (panes) {
        pier(l, r, base, sill, color);
        // The two narrow top lights have arched heads. Return the
        // brick to the frame on both sides of the circular opening.
        if ((street || (!entry && !end)) && k === 3 && panes === 1) {
          const spring = head - 0.46, radius = width / 2;
          bay(l, r, sill, spring, panes, k, true);
          arch(mass, f, x, spring, radius, -0.17);
          for (let i = 0; i < 10; i++) {
            const a = i * Math.PI / 20, b = (i + 1) * Math.PI / 20;
            for (const sign of [-1, 1]) {
              const wing = t => {
                const u = x + sign * Math.max(0.002, radius * Math.cos(t));
                return sign < 0 ? f.rect(l - 0.003, u, 0, back) : f.rect(u, r + 0.003, 0, back);
              };
              mass.loft(wing(a), wing(b), spring + radius * Math.sin(a),
                spring + radius * Math.sin(b), tone);
            }
          }
          pier(l, r, spring + radius, top, color);
        } else {
          pier(l, r, head, top, color);
          bay(l, r, sill, head, panes, k + panes);
        }
      }
      left = r;
    }
    pier(left, w, base, top, color);
  }

  if (!entry) return;

  // Bronze vestibule behind a shallow segmental metal hood. Sweep
  // the folded fascia in horizontal courses under the brick arch.
  const l = mid - 1.78, r = mid + 1.78;
  const doors = face(mass, point(l, -setback), point(r, -setback));
  lights(glass, doors, 0, doors.length, 0.04, 2.56, 4, tires);
  doors.band(0, doors.length, 2.18, 2.28, 0.103, bronze);
  doors.band(0, doors.length, 0.04, 0.26, 0.094, slate);
  band(l, r, 0, 0.045, 0.09, cornice, -setback);
  band(l, r, 2.52, 2.74, 0.09, slate, -setback);
  for (const a of [l, r - 0.16]) {
    band(a, a + 0.16, 0, 2.56, 0.09, patina, -setback);
    band(a, a + 0.16, 0.14, 2.56, 0.128, FRONTAGE.wilsonSage, 0.09);
  }

  pier(l, r, 2.74, pitch, baseBrick);
  band(l, r, 2.74, 2.92, 0.115, FRONTAGE.wilsonSage);
  band(l, r, 2.7, 2.76, 0.185, silver, 0.072);
  // Two concentric segments leave a header course around the green metal.
  for (const [radius, rise, depth, tint] of [[1.94, 0.47, 0.057, masonry[2]], [1.78, 0.31, 0.115, FRONTAGE.wilsonSage]]) {
    const arc = i => {
      const u = Math.max(0.004, radius * Math.sqrt(1 - (i / 12) ** 2));
      return f.rect(mid - u, mid + u, depth, 0);
    };
    for (let i = 0; i < 12; i++) {
      mass.loft(arc(i), arc(i + 1), 2.92 + rise * i / 12, 2.92 + rise * (i + 1) / 12, tint);
    }
  }
}

// Each recessed bay carries two independent stacks. The rails return
// against the brick, leaving a narrow slot between adjacent decks.
function galleries(mass, bricks, glass, f, tone) {
  const pitchX = f.length / 2;
  const depth = 2.36;
  // The core stops at the doors. Build the vertical shadow
  // lines between decks with full brick returns to the door frames.
  const doors = face(mass, f.point(0, -jamb), f.point(f.length, -jamb));
  function wall(a, b, y, h, tint) {
    f.band(a, b, y, h, 0, tint, -jamb);
    brickFace(bricks, f.point(a), f.point(b), h, tint, y, { offset: a, rise: y });
  }
  // The paired steel trays share an upright at their centre seam.
  // Anchor the supports on the first elevated deck above the patios.
  for (const x of [0.2, pitchX, f.length - 0.2]) {
    f.band(x - 0.072, x + 0.072, pitch, 3 * pitch + 1.25, depth - 0.04, slate, depth - 0.19);
  }
  for (let k = 0; k < 4; k++) {
    const y = 0.19 + pitch * k;
    const tint = k ? tone : baseBrick;
    const base = k * pitch, top = k === 3 ? deck : base + pitch;
    if (k) f.band(0.12, f.length - 0.12, y - 0.33, y - 0.22, depth - 0.04, slate, depth - 0.23);
    const half = pitchX / 2 - 0.32;
    wall(0, 0.32, base, top, tint);
    wall(pitchX - 0.32, pitchX + 0.32, base, top, tint);
    wall(f.length - 0.32, f.length, base, top, tint);
    for (let j = 0; j < 2; j++) {
      const x = pitchX * (j + 0.5);
      const a = x - half, b = x + half;
      wall(a, b, y + 2.48, top, tint);
      lights(glass, doors, a, b, y, y + 2.48, 3, tires, j + k);
      doors.band(a, b, y + 2.08, y + 2.16, 0.11, tires);
      f.band(a, b, y + 2.48, y + 2.63, 0.065, masonry[2], -jamb);
      f.band(a, b, base, y, 0, cornice, -jamb);
      if (!k) continue;
      const l = x - pitchX * 0.46, r = x + pitchX * 0.46;
      // Steel outer frames and a dark reveal under each cantilever.
      for (const u of [l, r]) {
        f.band(u - 0.058, u + 0.058, y - 0.34, y, depth + 0.08, slate);
        f.band(u - 0.048, u + 0.048, y + 0.93, y + 1.04, depth, silver);
      }
      for (const t of [l + 0.13, x, r - 0.13]) {
        f.band(t - 0.056, t + 0.056, y - 0.35, y - 0.24, depth, slate);
      }
      f.band(l - 0.04, r + 0.04, y - 0.24, y - 0.07, depth + 0.07, tires);
      f.band(l, r, y - 0.07, y, depth + 0.03, silver);
      const rail = (a, b) => {
        const { length: w, band, panel } = face(mass, a, b);
        band(0, w, y + 0.99, y + 1.07, 0.042, silver, -0.042);
        band(0, w, y + 0.09, y + 0.15, 0.03, cornice, -0.03);
        const n = Math.ceil(w / 0.14);
        for (let i = 1; i < n; i++) {
          const t = w * i / n;
          panel(t - 0.018, t + 0.018, y + 0.15, y + 0.99, slate, 0);
        }
      };
      rail(f.point(l, depth), f.point(r, depth));
      for (const u of [l, r]) {
        f.band(u - 0.043, u + 0.043, y, y + 1.07, depth + 0.043, silver, depth - 0.043);
        rail(f.point(u, 0), f.point(u, depth));
      }
    }
  }
}

// Continue the bond across the low roof wall. The taller parapets
// turn the corners and step back to a common recessed membrane.
function parapet(bricks, f, height, tone) {
  const { length: w, band, point } = f;
  band(0, w, deck, height, 0, tone, -0.36);
  brickFace(bricks, point(0), point(w), height, tone, deck, { rise: deck });
  band(-0.035, w + 0.035, height, height + 0.095, 0.074, slate, -0.39);
}

// Step up over the paired round heads. The shoulders and the central
// panel share a string course but have independent projecting copings.
function entryCrown(mass, bricks, f, tone) {
  const mid = f.length / 2;
  const cuts = [0, mid - 2.48, mid - 1.98, mid + 1.98, mid + 2.48, f.length];
  for (const [i, rise] of [0.72, 1.19, 1.63, 1.19, 0.72].entries()) {
    const l = cuts[i], r = cuts[i + 1], h = deck + rise;
    parapet(bricks, face(mass, f.point(l), f.point(r)), h, tone);
    f.band(l, r, h - 0.22, h - 0.13, 0.098, masonry[2]);
    f.band(l, r, h - 0.13, h, 0.15, tone);
    f.band(l, r, h, h + 0.095, 0.18, slate, 0.074);
  }
  for (const side of [-1, 1]) {
    const x = mid + side * 2.23;
    f.band(x - 0.25, x + 0.25, pitch, deck + 0.28, 0.19, masonry[2]);
    brickFace(bricks, f.point(x - 0.25, 0.19), f.point(x + 0.25, 0.19),
      deck + 0.28, masonry[2], pitch, { rise: pitch });
    f.band(x - 0.29, x + 0.29, deck + 0.28, deck + 0.41, 0.24, cornice);
    f.band(x - 0.29, x + 0.29, pitch - 0.1, pitch + 0.08, 0.24, cornice);
  }
  f.band(0, f.length, deck + 0.12, deck + 0.24, 0.11, masonry[2]);
}

function corbel({ band, length }, cap, tone) {
  band(0, length, cap - 0.37, cap - 0.29, 0.084, masonry[2]);
  band(0, length, cap - 0.29, cap - 0.14, 0.126, tone);
  band(0, length, cap - 0.14, cap, 0.17, tone);
  band(0, length, cap, cap + 0.095, 0.198, slate, 0.074);
}

export function stPaulsCourt(mass, bricks, glass, decks, { ring: survey, id }) {
  // Cut the balcony stacks back through the roof plan. Keep every
  // projecting wing on its mapped corner and the patios at street level.
  const ring = survey.slice();
  for (const i of [3, 7]) {
    const { point, length } = face(mass, survey[i], survey[i + 1]);
    ring[i] = point(0, -galleryInset);
    ring[i + 1] = point(length, -galleryInset);
  }
  const tone = id === 407402136 ? masonry[2] : masonry[0];
  // Keep a solid corner at each return. Cut a shallow recess behind
  // the window bays and a deeper one behind each vestibule. The roof
  // still reaches the outer faces of all the staggered parapets.
  const recessed = [1, 5, 9, 12, 13, 15, 17, 18];
  const ends = new Map([0, 10].map(i => [i, endWall(mass, face(mass, ring[i], ring[i + 1]))]));
  const roof = ring.flatMap((a, i) => ends.get(i)?.map(f => f.point(0)) ?? [a]);
  const core = ring.flatMap((a, i) => {
    if (ends.has(i)) {
      return ends.get(i).flatMap(({ point, length }, j) => {
        if (j % 2) return [point(0)];
        return [point(0), point(0.32), point(0.32, -reveal),
          point(length - 0.32, -reveal), point(length - 0.32)];
      });
    }
    const gallery = i === 3 || i === 7;
    if (!gallery && !recessed.includes(i)) return [a];
    const { point, length } = face(mass, a, ring[i + 1]);
    const depth = gallery ? jamb : i === 5 || i === 15 ? setback : reveal;
    const stop = gallery ? 0.25 : 0.45;
    return [a, point(stop), point(stop, -depth), point(length - stop, -depth), point(length - stop)];
  });
  mass.block(core, { top: deck, tone, roof: roofs[1], edges: false });
  roofSheets(decks, roof, deck + 0.026, roof.indexOf(ring[5]));
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    const wing = [1, 9, 13, 17].includes(i);
    const gallery = i === 3 || i === 7;
    const entry = i === 5 || i === 15;
    const cap = deck + (entry ? 0.96 : wing ? 1.38 : 0.49);
    if (ends.has(i)) {
      // Turn the high corbel around the outside corners and drop it
      // in two steps to the recessed centre of the end wall.
      for (const [j, side] of ends.get(i).entries()) {
        const h = deck + [1.38, 0.96, 0.49, 0.96, 1.38][j];
        parapet(bricks, side, h, tone);
        if (j === 0 || j === 4) corbel(side, h, tone);
        side.band(0, side.length, 3.17, 3.26, 0.034, masonry[2]);
        if (j % 2) {
          brickFace(bricks, side.point(0), side.point(side.length), pitch, baseBrick, 0, {});
          brickFace(bricks, side.point(0), side.point(side.length), deck, tone, pitch, { rise: pitch });
        } else courtWall(mass, bricks, glass, side, tone, i, j === 2);
      }
      return;
    }
    if (i === 5) entryCrown(mass, bricks, f, tone);
    else parapet(bricks, f, cap, tone);
    if (wing) corbel(f, cap, tone);
    if (gallery) {
      galleries(mass, bricks, glass, f, tone);
      return;
    }
    band(0, w, 3.17, 3.26, 0.034, masonry[2]);
    if (recessed.includes(i)) {
      courtWall(mass, bricks, glass, f, tone, i);
      return;
    }
    brickFace(bricks, point(0), point(w), deck, tone, 3.17, { rise: 3.17 });
    // Return the warmer running bond into the balcony recesses.
    brickFace(bricks, point(0), point(w), 3.17, baseBrick, 0, { scale: 1 });
  });

  // Set the stair heads behind the parapets, above the two return wings.
  const front = face(mass, ring[1], ring[10]);
  for (const x of [5.4, front.length - 5.4]) {
    const stair = front.rect(x - 2.15, x + 2.15, -9.2, -13.38);
    mass.block(stair, { base: deck, top: deck + 1.67, tone, edges: false });
    around(mass, stair, f => brickFace(bricks, f.point(0), f.point(f.length), deck + 1.67, tone, deck));
    // Fold a shallow hipped metal cap over the stair walls.
    const eave = front.rect(x - 2.32, x + 2.32, -9.03, -13.55);
    const ridge = front.rect(x - 1.19, x + 1.19, -11.24, -11.34);
    front.band(x - 2.32, x + 2.32, deck + 1.67, deck + 1.81, -9.03, slate, -13.55);
    mass.loft(eave, ridge, deck + 1.81, deck + 2.18, roofs[1], { cap: true });
    front.band(x - 1.24, x + 1.24, deck + 2.17, deck + 2.22, -11.2, slate, -11.38);
  }
}
