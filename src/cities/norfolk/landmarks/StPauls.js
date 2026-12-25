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

function opening(mass, glass, f, x, floor, seed, round) {
  const sill = floor * pitch + 0.72;
  const head = sill + (round ? 1.54 : 1.97);
  const r = 0.57;
  f.panel(x - r, x + r, sill, head, tires, 0.055);
  for (const [a, b] of [[sill + 0.075, sill + 0.67], [sill + 0.73, head - 0.075]]) {
    glass.panel(f.point(x - r + 0.067), f.point(x + r - 0.067), a, b,
      windows[seed % 3], 0.079, a > sill + 0.5 ? sky : windows[3]);
  }
  if (round) arch(mass, f, x, head, r, 0);
  f.band(x - r - 0.07, x + r + 0.07, sill - 0.095, sill, 0.16, masonry[2]);
}

// Set the wall behind both entrances back into the building. Only
// the brick piers and the spandrels between windows come out to the
// surveyed face. All reveals share the same sill and head lines.
const setback = 1.12;
function entranceWall(mass, bricks, glass, f, tone, street) {
  const { band, point, length: w } = f;
  const mid = w / 2;
  function pier(l, r, y, h, color) {
    if (r <= l) return;
    band(l, r, y, h, 0, color, -setback);
    brickFace(bricks, point(l), point(r), h, color, y, { offset: l, rise: y });
  }
  function bay(l, r, sill, head, panes, seed) {
    const recess = panes === 3 ? 0.29 : 0.19;
    band(l, r, sill, head, -recess, tires, -setback);
    const step = (r - l) / panes;
    for (let i = 0; i < panes; i++) {
      const a = point(l + step * i + 0.046), b = point(l + step * (i + 1) - 0.046);
      glass.panel(a, b, sill + 0.06, sill + 0.51, windows[3], 0.02 - recess, windows[1]);
      glass.panel(a, b, sill + 0.57, head - 0.06, windows[(seed + i) % 3], 0.02 - recess, sky);
    }
    band(l - 0.04, r + 0.04, sill - 0.095, sill, 0.056, masonry[2], -recess);
    band(l, r, head, head + 0.045, 0.036, bronze, -recess);
  }

  for (let k = 0; k < 4; k++) {
    const base = k * pitch, top = k === 3 ? deck : base + pitch;
    const sill = base + 0.72, head = base + 2.69;
    // Paired narrow lights over the doors, with tripartite picture
    // windows at either side. The rear has one more sash at each end.
    const side = street ? [0.16, 0.315] : [0.115, 0.25, 0.4];
    const openings = [];
    for (const sign of [-1, 1]) {
      if (k) openings.push([mid + sign * 1.24, 1.17, 1], [mid + sign * w * 0.323, 3.19, 3]);
      else for (const u of side) openings.push([sign > 0 ? w * (1 - u) : w * u, 1.14, 1]);
      if (k && !street) openings.push([mid + sign * w * 0.184, 1.16, 1]);
    }
    if (!k) openings.push([mid, 3.56, 0]);
    openings.sort((a, b) => a[0] - b[0]);
    const color = k ? tone : masonry[1];
    let left = 0;
    for (const [x, width, panes] of openings) {
      const l = x - width / 2, r = x + width / 2;
      pier(left, l, base, top, color);
      if (panes) {
        pier(l, r, base, sill, color);
        // The two narrow top lights have arched heads. Return the
        // brick to the frame on both sides of the circular opening.
        if (street && k === 3 && panes === 1) {
          const spring = head - 0.46, radius = width / 2;
          bay(l, r, sill, spring, panes, k);
          arch(mass, f, x, spring, radius, -0.17);
          for (let i = 0; i < 10; i++) {
            const a = i * Math.PI / 20, b = (i + 1) * Math.PI / 20;
            for (const sign of [-1, 1]) {
              const wing = t => {
                const u = x + sign * Math.max(0.002, radius * Math.cos(t));
                return sign < 0 ? f.rect(l - 0.003, u, 0, -setback) : f.rect(u, r + 0.003, 0, -setback);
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

  // Bronze vestibule behind a shallow segmental metal hood. Sweep
  // the folded fascia in horizontal courses under the brick arch.
  const l = mid - 1.78, r = mid + 1.78;
  const doors = face(mass, point(l, -setback), point(r, -setback));
  lights(glass, doors, 0, doors.length, 0.04, 2.56, 4, tires);
  doors.band(0, doors.length, 2.18, 2.28, 0.103, bronze);
  doors.band(0, doors.length, 0.04, 0.26, 0.094, slate);
  band(l, r, 0, 0.045, 0.09, cornice, -setback);
  band(l, r, 2.52, 2.74, 0.09, slate, -setback);
  for (const a of [l, r - 0.16]) band(a, a + 0.16, 0, 2.56, 0.09, patina, -setback);

  pier(l, r, 2.74, pitch, tone);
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
function galleries(mass, glass, f) {
  const pitchX = f.length / 2;
  const depth = 1.73;
  // The paired steel trays share an upright at their centre seam.
  // Anchor the supports on the first elevated deck above the patios.
  for (const x of [0.2, pitchX, f.length - 0.2]) {
    f.band(x - 0.058, x + 0.058, pitch, 3 * pitch + 1.25, depth - 0.06, slate, depth - 0.19);
  }
  for (let k = 0; k < 4; k++) {
    const y = 0.19 + pitch * k;
    if (k) f.band(0.12, f.length - 0.12, y - 0.33, y - 0.22, depth - 0.04, slate, depth - 0.23);
    for (let j = 0; j < 2; j++) {
      const x = pitchX * (j + 0.5);
      lights(glass, f, x - 1.02, x + 1.02, y, y + 2.48, 3, tires, j + k);
      f.band(x - 1.08, x + 1.08, y + 2.48, y + 2.63, 0.115, masonry[2]);
      if (!k) continue;
      const l = x - pitchX * 0.46, r = x + pitchX * 0.46;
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

export function stPaulsCourt(mass, bricks, glass, decks, { ring, id }) {
  const tone = id === 407402136 ? masonry[2] : masonry[0];
  // Only inset the two long entrance walls. The original roof and
  // the short balcony returns still use the surveyed corners.
  const core = ring.slice();
  for (const i of [5, 15]) {
    const { point, length } = face(mass, ring[i], ring[i + 1]);
    core[i] = point(0, -setback - 0.02);
    core[i + 1] = point(length, -setback - 0.02);
  }
  mass.block(core, { top: deck, tone, roof: roofs[1], edges: false });
  roofSheets(decks, ring, deck + 0.026, 5);
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    const wing = [1, 5, 9, 13, 17].includes(i);
    const gallery = i === 3 || i === 7;
    const entry = i === 5 || i === 15;
    const cap = deck + (entry ? 0.96 : wing ? 1.38 : 0.49);
    parapet(bricks, f, cap, tone);
    if (wing) {
      // Project the two corbelled courses under the raised end caps.
      band(0, w, cap - 0.37, cap - 0.29, 0.084, masonry[2]);
      band(0, w, cap - 0.29, cap - 0.14, 0.126, tone);
      band(0, w, cap - 0.14, cap, 0.17, tone);
      band(0, w, cap, cap + 0.095, 0.198, slate, 0.074);
    }
    band(0, w, 3.17, 3.26, 0.034, masonry[2]);
    if (entry) {
      entranceWall(mass, bricks, glass, f, tone, i === 5);
      return;
    }
    brickFace(bricks, point(0), point(w), deck, tone, 3.17, { rise: 3.17 });
    // Carry the warmer running bond around the ends, including
    // the low walls behind the paired decks.
    brickFace(bricks, point(0), point(w), 3.17, masonry[1], 0, { scale: 1 });
    if (w < 1.4) return;

    if (gallery) {
      galleries(mass, glass, f);
      return;
    }
    const count = Math.max(1, Math.round(w / 2.69));
    for (let j = 0; j < count; j++) {
      const x = w * (j + 0.5) / count;
      for (let k = 0; k < 4; k++) opening(mass, glass, f, x, k, i + j + k, wing && k === 3);
    }
  });

  // Set the stair heads behind the parapets, above the two return wings.
  const front = face(mass, ring[1], ring[10]);
  for (const x of [5.4, front.length - 5.4]) {
    const stair = front.rect(x - 2.15, x + 2.15, -9.2, -13.38);
    mass.block(stair, { base: deck, top: deck + 1.67, tone, edges: false });
    around(mass, stair, f => brickFace(bricks, f.point(0), f.point(f.length), deck + 1.67, tone, deck));
    front.band(x - 2.25, x + 2.25, deck + 1.67, deck + 1.81, -9.1, slate, -13.48);
  }
}
