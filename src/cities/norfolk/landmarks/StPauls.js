import { FRONTAGE } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, brickFace, face, lights } from './StreetFront.js';

const { masonry, cornice, tires, slate, bronze, roofs, silver, windows, sky } = FRONTAGE;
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
  const out = floor ? 0 : 0.074;
  const sill = floor * pitch + 0.72;
  const head = sill + (round ? 1.54 : 1.97);
  const r = 0.57;
  f.panel(x - r, x + r, sill, head, tires, out + 0.055);
  for (const [a, b] of [[sill + 0.075, sill + 0.67], [sill + 0.73, head - 0.075]]) {
    glass.panel(f.point(x - r + 0.067), f.point(x + r - 0.067), a, b,
      windows[seed % 3], out + 0.079, a > sill + 0.5 ? sky : windows[3]);
  }
  if (round) arch(mass, f, x, head, r, out);
  f.band(x - r - 0.07, x + r + 0.07, sill - 0.095, sill, out + 0.16, masonry[2]);
}

// Each recessed bay carries two independent stacks. The rails return
// against the brick, leaving a narrow slot between adjacent decks.
function galleries(mass, glass, f) {
  const pitchX = f.length / 2;
  for (let k = 0; k < 4; k++) {
    const y = 0.19 + pitch * k;
    for (let j = 0; j < 2; j++) {
      const x = pitchX * (j + 0.5);
      lights(glass, f, x - 1.02, x + 1.02, y, y + 2.48, 3, tires, j + k);
      f.band(x - 1.08, x + 1.08, y + 2.48, y + 2.63, 0.115, masonry[2]);
      if (!k) continue;
      const l = x - pitchX * 0.46, r = x + pitchX * 0.46;
      const depth = 1.56;
      f.band(l - 0.04, r + 0.04, y - 0.24, y - 0.07, depth + 0.07, tires);
      f.band(l, r, y - 0.07, y, depth + 0.03, cornice);
      const rail = (a, b) => {
        const { length: w, band, panel } = face(mass, a, b);
        band(0, w, y + 0.99, y + 1.07, 0.042, tires, -0.042);
        band(0, w, y + 0.09, y + 0.15, 0.03, slate, -0.03);
        const n = Math.ceil(w / 0.14);
        for (let i = 1; i < n; i++) {
          const t = w * i / n;
          panel(t - 0.018, t + 0.018, y + 0.15, y + 0.99, tires, 0);
        }
      };
      rail(f.point(l, depth), f.point(r, depth));
      for (const u of [l, r]) {
        f.band(u - 0.043, u + 0.043, y, y + 1.07, depth + 0.043, tires, depth - 0.043);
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
  mass.block(ring, { top: deck, tone, roof: roofs[1], edges: false });
  roofSheets(decks, ring, deck + 0.026, 5);
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    const wing = [1, 5, 9, 13, 17].includes(i);
    const gallery = i === 3 || i === 7;
    brickFace(bricks, point(0), point(w), deck, tone, 0, { scale: 1 });
    parapet(bricks, f, deck + (wing ? 1.08 : 0.54), tone);
    if (w < 1.4) return;
    // The base is a warmer, channelled plinth. Keep it behind the
    // low glazing and cut it off entirely at the balcony doors.
    if (!gallery) {
      for (let j = 0; j < 6; j++) {
        const y = j * 0.53;
        band(0, w, y, y + 0.505, 0.084, masonry[1]);
      }
    }
    band(0, w, 3.17, 3.3, 0.126, masonry[2]);
    if (gallery) {
      galleries(mass, glass, f);
      return;
    }
    if (wing) {
      band(0, w, deck + 0.65, deck + 0.78, 0.092, masonry[2]);
      band(0, w, deck + 0.78, deck + 0.89, 0.14, tone);
    }
    const entry = i === 5 || i === 15;
    if (entry) {
      const x = w / 2;
      const porch = face(mass, point(x - 1.81, 0.107), point(x + 1.81, 0.107));
      lights(glass, porch, 0, porch.length, 0.08, 2.82, 4, tires, i);
      porch.band(0.9, 2.72, 0.09, 2.42, 0.09, bronze);
      for (const u of [1.36, 2.26]) {
        glass.panel(porch.point(u - 0.34), porch.point(u + 0.34), 0.54, 2.31, windows[2], 0.109, silver);
      }
      porch.band(1.78, 1.84, 0.09, 2.42, 0.115, tires);
      porch.band(-0.27, 3.89, 2.82, 2.98, 1.38, tires);
      const strip = (l, r) => porch.rect(l, r, 1.36, -0.12);
      mass.loft(strip(-0.27, 3.89), strip(0.18, 3.44), 2.98, 3.2, slate, { cap: true });
      mass.loft(strip(0.18, 3.44), strip(0.72, 2.9), 3.2, 3.29, slate, { cap: true });
    }
    const count = entry ? (i === 5 ? 6 : 8) : Math.max(1, Math.round(w / 2.69));
    for (let j = 0; j < count; j++) {
      const x = w * (j + 0.5) / count;
      const start = entry && Math.abs(x - w / 2) < 2 ? 1 : 0;
      for (let k = start; k < 4; k++) opening(mass, glass, f, x, k, i + j + k, wing && k === 3);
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
