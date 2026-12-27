import { FRONTAGE } from '../materials.js';
import { STREET } from './Podium.js';
import { around, brickBlock, brickFace, face, lights } from './StreetFront.js';
import { edgeFrame } from './Frontage.js';
import { brickPanel, roofSheets } from './parts.js';
import { plantScreen } from './GranbyRow.js';

const { masonry, bronze, roofs, cornice, slate, silver } = FRONTAGE;
const [red, , russet] = masonry;
export const hagueId = 407401912;

// The long projection on the court side includes the open drive.
// Stop the vestibule at the inner piers and keep the two outer
// piers inside the short side of the surveyed diagonal canopy.
function hagueCourt(ring) {
  const { point, length: w } = edgeFrame(ring[11], ring[2]);
  const body = ring.slice(2);
  const hall = [point(0, 3.3), point(w, 3.3), ring[2], ring[11]];
  const feet = [0, w - 0.81].map(x => [
    point(x, 9), point(x + 0.81, 9), point(x + 0.81, 8.19), point(x, 8.19),
  ]);
  return { body, hall, feet };
}

// Segmental brick heads. Loft the spandrel from the spring line in
// two halves so the same curve cuts both the glass and the open bays.
function head(mass, f, left, right, spring, rise, depth, back, bricks) {
  const mid = (left + right) / 2, half = (right - left) / 2;
  for (const sign of [-1, 1]) {
    const outer = mid + sign * (half + 0.015);
    const section = t => {
      const x = mid + sign * half * t;
      return f.rect(Math.min(x, outer), Math.max(x, outer), depth, back);
    };
    const y = t => spring + rise * (1 - t * t);
    for (let i = 1; i <= 6; i++) {
      const t = i / 6, u = (i - 1) / 6;
      mass.loft(section(t), section(u), y(t), y(u), red);
      if (!bricks) continue;
      // Continue the courses across the arch without stretching the
      // mortar lines as the opening rises towards the keystone.
      const offset = mid + sign * half * (t + u) / 2;
      const panel = brickPanel(half / 6, rise, red, { offset: offset - half / 12, rise: spring });
      const { position, uv } = panel.attributes;
      for (let k = 0; k < position.count; k++) {
        if (position.getY(k) > 0) continue;
        // A placed brick panel's local X runs back along the face.
        const lift = y(position.getX(k) * sign < 0 ? t : u) - spring;
        position.setY(k, position.getY(k) + lift);
        uv.setY(k, uv.getY(k) + lift * (uv.getY(0) - uv.getY(k)) / rise);
      }
      const [x, z] = f.point(offset, 0.017);
      const [a, b] = f.point(offset + 1, 0.017);
      bricks.add(panel, x, spring + rise / 2, z, Math.atan2(b - z, x - a));
    }
  }
}

function elevation(mass, bricks, glass, f, seed, entry) {
  const { length: w, point, band } = f;
  const bays = Math.round(w / 3.25), pitch = w / bays;
  // The centre storey has twice as many narrow punched openings as
  // the paired lights above. Bring the masonry between them forward.
  for (const [sill, top, count, width, panes] of [
    [0.49, 3.42, bays, pitch - 0.58, 3], [4.95, 7.07, bays * 2, 0.61, 1],
    [8.62, 10.83, bays, 1.25, 2],
  ]) {
    const step = w / count;
    if (sill < 1 && entry) continue;
    const pier = (l, r) => {
      band(l, r, sill, top, 0.18, russet);
      brickFace(bricks, point(l, 0.18), point(r, 0.18), top, red, sill, { offset: l, rise: sill });
    };
    let start = 0;
    for (let i = 0; i < count; i++) {
      const x = step * (i + 0.5), a = x - width / 2, b = x + width / 2;
      lights(glass, f, a, b, sill, top, panes, bronze, seed + i);
      if (sill < 1) head(mass, f, a, b, top - 0.29, 0.29, 0.19, 0.08);
      band(a, b, sill - 0.09, sill, 0.24, russet);
      pier(start, a);
      start = b;
    }
    pier(start, w);
  }
  for (const [low, high] of [[0, 0.49], [3.42, 4.95], [7.07, 8.62], [10.83, 11.2]]) {
    band(0, w, low, high, 0.18, russet);
    brickFace(bricks, point(0, 0.18), point(w, 0.18), high, red, low, { rise: low });
  }
  // Long recessed soldier panels terminate at the corners of the parapet.
  const fields = Math.max(1, Math.round(w / 7.6));
  band(-0.17, w + 0.17, 11.15, 11.27, 0.23, russet);
  for (let i = 0; i < fields; i++) {
    const a = i * w / fields, b = a + w / fields;
    band(a, a + 0.26, 11.27, 12.13, 0.18, red);
    const n = Math.round((b - a - 0.26) / 0.18);
    for (let j = 0; j < n; j++) {
      const l = a + 0.26 + j * (b - a - 0.26) / n;
      f.panel(l, l + 0.145, 11.28, 12.12, j % 3 ? red : russet, 0.064);
    }
  }
  band(-0.18, w + 0.18, 12.12, 12.28, 0.21, red, -0.3);
  band(-0.21, w + 0.21, 12.28, 12.36, 0.24, cornice, -0.34);
}

function porch(mass, bricks, glass, decks, shadows, hall, feet) {
  const front = face(mass, hall[0], hall[1]);
  const { length: w, point, band, rect } = front;
  const turn = Math.atan2(hall[0][1] - hall[1][1], hall[1][0] - hall[0][0]);
  const shade = (l, r, depth, width, fade) => {
    const [x, z] = point((l + r) / 2, depth);
    shadows.pad(x, STREET, z, r - l, width, turn, fade);
  };
  brickBlock(mass, bricks, hall, 4.28, red);
  for (const foot of feet) {
    mass.block(foot, { top: 3.75, tone: red });
    foot.forEach((p, i) => brickFace(bricks, p, foot[(i + 1) % 4], 3.75, red, 0, {}));
  }
  lights(glass, front, 0.82, w - 0.82, 0.04, 3.31, 6, bronze);
  band(0.82, w - 0.82, 2.39, 2.52, 0.13, bronze);
  for (const x of [w / 2 - 1, w / 2, w / 2 + 1]) band(x - 0.05, x + 0.05, 0, 2.4, 0.13, bronze);
  const deck = rect(0, w, 5.7, -0.81);
  around(mass, deck, (f, i) => {
    if (i === 2) return;
    head(mass, f, 0.81, f.length - 0.81, 3.03, 0.72, 0, -0.81, bricks);
    brickFace(bricks, deck[i], deck[(i + 1) % 4], 4.67, red, 3.75, { rise: 3.75 });
  });
  mass.block(deck, { base: 3.75, top: 4.67, tone: russet, soffit: true });
  shade(0, w, 2.39, 6.5, 1.32);
  for (const x of [0, w - 0.81]) shade(x, x + 0.81, 5.295, 0.81, 0.46);

  // Fold the four standing-seam faces towards a square roof light.
  const eaves = rect(-0.12, w + 0.12, 5.82, -0.93);
  const cap = rect(0.61, w - 0.61, 5.09, -0.2);
  mass.loft(eaves, cap, 4.67, 6.1, roofs[1], { cap: true });
  around(mass, eaves, (f, i) => {
    const n = Math.round(f.length / 0.44);
    for (let j = 2; j < n - 1; j++) {
      const x = j * f.length / n;
      mass.loft(f.rect(x - 0.023, x + 0.023, 0.05, -0.02),
        f.rect(x - 0.023, x + 0.023, -0.68, -0.75), 4.67, 6.1, bronze);
    }
    f.band(0, f.length, 4.6, 4.71, 0.03, cornice, -0.15);
    const lip = face(mass, cap[i], cap[(i + 1) % 4]);
    lip.band(-0.07, lip.length + 0.07, 6.07, 6.19, 0.07, silver, -0.16);
  });
  roofSheets(decks, cap, 6.12, 0);
  band(w / 2 - 1.21, w / 2 + 1.21, 6.11, 6.31, 3.65, slate, 1.23);
  band(w / 2 - 1.1, w / 2 + 1.1, 6.31, 6.36, 3.54, FRONTAGE.windows[2], 1.34);
}

export function hagueCenter(mass, bricks, ring, glass, decks, shadows) {
  const { body, hall, feet } = hagueCourt(ring);
  brickBlock(mass, bricks, body, 12.12, red);
  around(mass, body, (f, i) => {
    elevation(mass, bricks, glass, f, i, i === body.length - 1);
    const [x, z] = body[i], [u, v] = body[(i + 1) % body.length];
    shadows.pad((x + u) / 2, STREET, (z + v) / 2, f.length, 0.44, Math.atan2(z - v, u - x), 0.85);
  });
  roofSheets(decks, body, 12.15, 1);
  // The low equipment screen is well back from all four parapets.
  const { rect } = face(mass, ring[7], ring[8]);
  const screen = rect(6.8, 26.6, -7.4, -21.8);
  around(mass, screen, ({ band, length }) => {
    band(-0.13, length + 0.13, 12.12, 13.38, 0.13, roofs[0], -0.14);
    band(-0.18, length + 0.18, 13.38, 13.47, 0.18, silver, -0.18);
  });
  for (const x of [10, 15.6, 21.2]) plantScreen(mass, decks, rect(x, x + 2.9, -12, -16.5), 12.15, 1.01);
  porch(mass, bricks, glass, decks, shadows, hall, feet);
}
