import { FRONTAGE } from '../materials.js';
import { brickFace, face, lights } from './StreetFront.js';
import { display } from './GranbyRow.js';
import { doors, roundel } from './NorthTrim.js';

const { tires, silver, slate, lintel, precast, cornice, neonHouse, studioPaint } = FRONTAGE;
const [blue, green, gold, red, orange] = studioPaint;

// Original tide and sun shapes for the painted Wilson wall and the
// smaller framed works in the Granby windows. Shared cuts keep the
// sweeping bands edge to edge, even on the narrow display panels.
function tide(mass, f, left, right, base, top, depth, index) {
  const [ground, wave, crest, sun] = palettes[index % palettes.length];
  const flip = index % 2, phase = index % 3;
  const x = t => left + (right - left) * (flip ? 1 - t : t);
  const height = top - base;
  const cuts = t => {
    const angle = Math.PI * t;
    const bend = phase === 0 ? 0.23 * Math.cos(angle) - 0.1 * Math.sin(angle)
      : phase === 1 ? 0.18 * Math.cos(1.5 * angle) : -0.22 * Math.sin(1.25 * angle);
    return [0, 0.37 + bend, 0.396 + bend, 0.69 + bend, 0.716 + bend, 1];
  };
  const span = (row, i) => {
    const a = x(row[i]), b = x(row[i + 1]);
    return f.rect(Math.min(a, b), Math.max(a, b), depth, depth - 0.012);
  };
  const steps = height > 2 ? 14 : 7;
  let row = cuts(0);
  for (let j = 1; j <= steps; j++) {
    const next = cuts(j / steps);
    [ground, tires, wave, tires, crest].forEach((tone, i) => {
      mass.loft(span(row, i), span(next, i), base + height * (j - 1) / steps, base + height * j / steps, tone);
    });
    row = next;
  }
  const r = Math.min(height, right - left) * [0.15, 0.19, 0.115][phase];
  const y = base + height * [0.735, 0.56, 0.31][phase];
  const sides = height > 2 ? 20 : 12;
  roundel(mass, f, x(0.776), y, r, depth + 0.009, tires, sides);
  roundel(mass, f, x(0.776), y, r * 0.84, depth + 0.018, sun, sides);
}

const palettes = [
  [blue, neonHouse, red, gold], [red, orange, blue, lintel],
  [green, gold, neonHouse, red], [neonHouse, blue, orange, lintel],
  [orange, red, green, gold],
];

// The gallery occupies the first two bays. Leave the last bay's
// double doors and sidelights clear beneath the deep stone head.
function galleryBay({ mass, glass }, f, left, right, depth, index) {
  const entry = index === 2;
  const frame = face(mass, f.point(left, -depth), f.point(right, -depth));
  const w = frame.length;
  display(glass, frame, w / 2, w, entry);
  const n = entry ? 4 : 3;
  for (let i = 0; i <= n; i++) {
    const t = i * w / n;
    frame.band(t - 0.037, t + 0.037, 2.86, 3.76, 0.178, tires);
    if (entry || i === n) continue;
    frame.band(t - 0.037, t + 0.037, 0.38, 2.74, 0.178, tires);
    const a = t + 0.16, b = t + w / n - 0.16;
    const k = index * n + i;
    frame.panel(a, b, 0.95, 2.34, tires, 0.143);
    frame.panel(a + 0.024, b - 0.024, 0.974, 2.316, lintel, 0.15);
    tide(mass, frame, a + 0.094, b - 0.094, 1.07, 2.22, 0.16, k);
  }
  for (const x of [left, right - 0.075]) f.band(x, x + 0.075, 0, 3.86, 0.024, slate, -depth);
  f.band(left, right, 3.74, 3.86, 0.028, slate, -depth);
  if (entry) {
    // Match the existing pulls on the display doors. Stop the two
    // sill stones at the meeting stile and the sidelight plinths.
    for (const sign of [-1, 1]) {
      const x = w / 2 + sign * w / 8;
      frame.band(x - w / 8 + 0.04, x + w / 8 - 0.04, 0.08, 0.28, 0.118, silver, 0.09);
      const mid = left + x;
      f.band(mid - w / 8 + 0.007, mid + w / 8 - 0.007, 0, 0.028, 0, cornice, -depth);
    }
    for (const x of [left, right - w / 4]) f.band(x, x + w / 4, 0, 0.09, 0.012, slate, -depth);
  } else {
    f.band(left, right, 0, 0.37, 0.044, precast, -depth);
    mass.loft(f.rect(left, right, 0.092, -0.19), f.rect(left, right, -0.12, -0.19),
      0.37, 0.45, silver, { cap: true, soffit: true });
  }
}

// Cut both sets of reveals behind the existing street lines. The
// setback ends at the party wall and the structural corner stays solid.
export function galleryBase(site, panes, lower, shoulder) {
  const { mass } = site;
  const front = face(mass, lower[0], lower[1]), side = face(mass, lower[1], lower[2]);
  const pitch = (front.length - 0.6) / 3;
  const shell = [lower[0]];
  const opening = (f, a, b, depth) => {
    shell.push(f.point(a), f.point(a, -depth), f.point(b, -depth), f.point(b));
    f.band(a, b, 3.86, shoulder, 0, precast, -depth);
  };
  const pier = (a, b) => {
    front.band(a, b, 0, 0.18, 0.055, slate);
    brickFace(site.formwork, front.point(a), front.point(b), 3.86, lintel, 0.18, { scale: 0.5 });
  };
  let last = 0;
  for (let i = 0; i < 3; i++) {
    const l = 0.56 + i * pitch, r = l + pitch - 0.52, depth = i === 2 ? 0.81 : 0.34;
    pier(last, l);
    opening(front, l, r, depth);
    galleryBay(site, front, l, r, depth, i);
    last = r;
  }
  pier(last, front.length);
  front.band(0, front.length, 3.86, 3.93, 0.079, cornice);
  brickFace(site.formwork, lower[0], lower[1], shoulder, lintel, 3.93, { scale: 0.5 });
  shell.push(lower[1]);
  const bay = (side.length - 0.6) / 6;
  const centre = 0.3 + 2.5 * bay, a = centre - 1.43, b = centre + 1.43;
  opening(side, a, b, 0.87);
  mass.block([...shell, ...lower.slice(2)], { top: shoulder, tone: precast });
  const entry = face(mass, side.point(a, -0.87), side.point(b, -0.87));
  lights(panes, entry, 0, entry.length, 0, 2.65, 2, tires);
  lights(panes, entry, 0, entry.length, 2.65, 3.75, 3, tires);
  doors(entry, entry.length / 2, entry.length / 2 - 0.055, tires, 2.56);
  for (const x of [a, b - 0.08]) side.band(x, x + 0.08, 0, 3.76, 0.064, slate, -0.87);
  side.band(a, b, 3.75, 3.86, 0.12, silver, -0.87);
  side.band(a, b, 0, 0.03, 0, cornice, -0.87);
  for (let i = 0; i < 6; i++) {
    if (i === 2) continue;
    const l = 0.3 + i * bay, r = l + bay;
    side.band(l, r, 0, 0.15, 0.058, slate);
    tide(mass, side, l, r, 0.15, 3.76, 0.034, i < 2 ? i : i - 1);
  }
}
