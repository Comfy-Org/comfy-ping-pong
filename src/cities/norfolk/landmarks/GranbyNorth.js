import { edgeFrame } from './Frontage.js';
import { hallFronts, hallSplit } from './GranbyHall.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, windowBay } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { display } from './GranbyRow.js';

const { lintel, cornice, masonry, precast, roofs, slate, recess, silver, windows } = FRONTAGE;
const along = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Auto Row at Wilson. The three paired openings on Granby turn into
// six along Wilson. The high party wall over the workshops is blind.
function grayBuilding({ mass, brick, glass }, upper, lower, reflections, decks) {
  const shoulder = 4.28, top = 15.48;
  const core = upper.map((p, i) => along(p, upper[(i + 2) % 4], 0.014));
  mass.block(core, { base: shoulder, top, tone: recess, roof: roofs[1] });
  roofSheets(decks, core, top + 0.035, 0);
  around(mass, upper, ({ length: w, band, point }, i) => {
    const wall = (a, b, y, h) => {
      band(a, b, y, h, 0, lintel, -0.46);
      brickFace(brick, point(a), point(b), h, lintel, y, { offset: a, rise: y - shoulder });
    };
    const bays = i % 2 ? 6 : 3, pitch = w / bays;
    if (i === 3) wall(0, w, shoulder, top);
    else {
      // Run the masonry into the reveals. The two sashes share a
      // recessed sill, with the brick pier left between them.
      const inset = face(mass, point(0, -0.18), point(w, -0.18));
      for (let k = 0; k < 3; k++) {
        const base = shoulder + k * 3.58, y = base + 0.51, head = y + 2.18;
        wall(0, w, base, y);
        wall(0, w, head, k === 2 ? top : base + 3.58);
        for (let j = 0; j < bays; j++) {
          const x = pitch * (j + 0.5);
          wall(j ? x - pitch + 1.39 : 0, x - 1.39, y, head);
          wall(x - 0.32, x + 0.32, y, head);
          for (const left of [x - 1.39, x + 0.32]) {
            const right = left + 1.07;
            band(left, right, y, head, -0.16, recess, -0.4);
            lights(reflections, inset, left, right, y, head, 1, silver, j + k);
            band(left, right, y + 1, y + 1.08, -0.075, silver, -0.17);
          }
          band(x - 1.47, x + 1.47, y - 0.12, y, 0.09, precast, -0.2);
        }
        wall(w - pitch / 2 + 1.39, w, y, head);
        if (k < 2) band(0, w, base + 3.34, base + 3.58, 0.095, precast);
      }
      for (let j = 1; j < bays; j++) band(j * pitch - 0.22, j * pitch + 0.22, shoulder, top, 0.14, lintel);
    }
    const cap = top + (i === 0 ? 1.19 : 0.36);
    band(0, w, top, cap, 0, lintel, -0.38);
    band(-0.09, w + 0.09, cap, cap + 0.13, 0.09, cornice, -0.45);
    if (!i) band(-0.21, w + 0.21, top - 0.21, top, 0.22, precast);
  });

  // A continuous soffit spans the setback at both street faces.
  // Carry the gallery lights round the corner to the recessed entry.
  mass.block(upper, { base: shoulder - 0.31, top: shoulder, tone: lintel, soffit: true });
  mass.block(lower, { top: shoulder, tone: recess });
  around(mass, lower, (f, i) => {
    if (i === 3) return;
    const { length: w, band } = f;
    const n = i === 1 ? 6 : 3, pitch = (w - 0.66) / n;
    for (let j = 0; j <= n; j++) {
      const a = j * pitch;
      band(a, a + 0.66, 0, shoulder, 0.59, lintel);
      band(a, a + 0.66, 0, 0.42, 0.62, cornice);
      if (j === n) break;
      if (i === 2 || (i === 1 && j > 2)) {
        band(a + 0.66, a + pitch, 0, 3.97, 0.035, precast);
        lights(reflections, f, a + 0.66, a + pitch, 2.51, 3.76, 4, slate, j);
      } else display(glass, f, a + (pitch + 0.66) / 2, pitch - 0.66, i ? j === 2 : j === 1);
    }
  });

  // The partial storey opens onto a covered terrace behind the street
  // parapet. Keep the lower roof visible on all sides of the pavilion.
  const f = face(mass, upper[0], upper[1]);
  const loft = f.rect(2.52, 11.9, -9.8, -22.6);
  mass.block(loft, { base: top, top: top + 2.42, tone: slate });
  around(mass, loft, side => {
    lights(reflections, side, 0.28, side.length - 0.28, top + 0.28, top + 2.32, 6, slate);
  });
  for (const x of [2.52, 7.21, 11.9]) f.band(x - 0.12, x + 0.12, top, top + 2.42, -6, lintel, -6.24);
  const canopy = f.rect(2.12, 12.3, -5.65, -23);
  mass.block(canopy, { base: top + 2.42, top: top + 2.92, tone: cornice, soffit: true });
  roofSheets(decks, canopy, top + 2.95, 0);
  for (const depth of [5.2, 13.6, 25.4]) {
    f.band(1.14, 1.82, top, top + 0.92, -depth, masonry[2], -depth - 1.25);
    f.band(1.08, 1.88, top + 0.92, top + 1.05, -depth + 0.06, slate, -depth - 1.31);
  }
}

// Long ridged roof lights over the deep workshops at 805 and 807.
function roofLight(mass, f, top) {
  const x = f.length / 2;
  const strip = (r, a = 4, b = 17) => f.rect(x - r, x + r, -a, -b);
  mass.block(strip(1.78), { base: top, top: top + 0.32, tone: slate });
  mass.loft(strip(1.62), strip(0.11), top + 0.32, top + 1.19, windows[1], { cap: true });
  mass.block(strip(0.14), { base: top + 1.18, top: top + 1.29, tone: slate });
  for (let j = 0; j <= 8; j++) {
    const t = 4 + j * 13 / 8;
    const rib = r => strip(r, t - 0.05, t + 0.05);
    mass.loft(rib(1.72), rib(0.13), top + 0.32, top + 1.23, slate, { cap: true });
  }
}

// Behind the original garage doors the deep sheds follow the alley
// jogs. A short raised parapet hides the roof joint between neighbours.
function workshop({ mass, brick }, ring, top, tone, reflections, decks, style) {
  const front = face(mass, ring[0], ring[1]);
  const { length: w, point, band } = front;
  const shell = [point(0, -0.93), point(w, -0.93), ...ring.slice(2)];
  mass.block(shell, { top, tone, roof: roofs[1] });
  roofSheets(decks, shell, top + 0.035, 0, 0.9);
  around(mass, shell, (side, i) => {
    if (!i) return;
    const { length: len, point, band } = side;
    brickFace(brick, point(0), point(len), top, tone);
    band(0, len, top, top + 0.14, 0.06, cornice, -0.24);
    if (i === shell.length - 2 && len > 6.7) {
      band(0.61, 3.79, 0, 3.61, 0.08, slate);
      windowBay(side, len - 2.3, 2.87, 2.29, 1.6, 3, 0, 3);
    }
  });
  const wall = (l, r, y, h) => {
    band(l, r, y, h, 0, tone, -1);
    brickFace(brick, point(l), point(r), h, tone, y, { offset: l, rise: y });
  };
  const opening = (l, r, y, h, n, depth, seed) => {
    const inset = face(mass, point(l, -depth), point(r, -depth));
    band(l, r, y, h, -depth, recess, -0.99);
    lights(reflections, inset, 0, r - l, y, h, n, slate, seed);
  };
  if (style === 'garage') {
    // A pair of broad multi-light doors and a narrower entrance.
    const pitch = (w - 0.6) / 3;
    for (let j = 0; j < 3; j++) {
      const l = j * pitch + 0.6, r = l + pitch - 0.6;
      wall(l - 0.6, l, 0, 3.68);
      opening(l, r, 0.04, 3.68, 4, 0.38, j);
      band(l, r, 2.76, 2.9, -0.24, slate, -0.38);
      if (j === 2) {
        const centre = (l + r) / 2;
        band(centre - 0.06, centre + 0.06, 0, 2.76, -0.22, slate, -0.38);
        band(l, r, 0, 0.19, -0.22, slate, -0.38);
      }
      band(l - 0.12, r + 0.12, 3.68, 3.86, 0.09, lintel);
    }
    wall(w - 0.6, w, 0, 3.68);
    wall(0, w, 3.68, top + 0.24);
  } else {
    const print = style === 'print';
    const a = w / 2 - 1.12, b = w / 2 + 1.12;
    for (const [l, r] of [[0, a], [b, w]]) {
      const y = print ? 0.87 : 1.48, h = print ? 2.98 : 2.36;
      wall(l, r, 0, y);
      wall(l, l + 0.59, y, h);
      wall(r - 0.59, r, y, h);
      opening(l + 0.59, r - 0.59, y, h, 2, 0.24, 1);
      wall(l, r, h, 3.59);
    }
    opening(a, b, 0, 3.59, 2, 0.91, 2);
    band(a, b, 2.61, 2.74, -0.79, slate, -0.91);
    if (print) wall(0, w, 3.59, top + 0.3);
    else {
      wall(0, w, 3.59, 4.12);
      const pitch = w / 4;
      for (let j = 0; j < 4; j++) {
        const x = pitch * (j + 0.5);
        wall(j ? x - pitch + 0.68 : 0, x - 0.68, 4.12, 5.61);
        opening(x - 0.68, x + 0.68, 4.12, 5.61, 1, 0.21, j);
      }
      wall(w - pitch / 2 + 0.68, w, 4.12, 5.61);
      wall(0, w, 5.61, top + 0.3);
      band(0, w, 3.99, 4.12, 0.09, cornice);
    }
    roofLight(mass, front, top);
  }
  const cap = top + (style === 'garage' ? 0.24 : 0.3);
  band(0, w, cap, cap + 0.14, 0.09, cornice, -1.06);
}

export function wilsonCorner(granby, ring, glass, decks) {
  const [sw, west, jog, turn, step, nw, ne, corner, se] = ring;
  const front = face(granby.mass, corner, se);
  const shoulder = front.point(0, -1.18);
  grayBuilding(granby, [corner, se, sw, west],
    [shoulder, front.point(front.length - 1.96, -1.18), along(sw, west, 0.108), west], glass, decks);
  const a = along(ne, corner, 0.54), b = along(ne, corner, 0.77);
  const mid = along(jog, turn, 0.5);
  workshop(granby, [ne, a, turn, step, nw], 5.08, lintel, glass, decks, 'garage');
  workshop(granby, [a, b, mid, turn], 6.38, masonry[3], glass, decks, 'loft');
  workshop(granby, [b, shoulder, west, jog, mid], 6.94, masonry[2], glass, decks, 'print');
}

// Continue the party wall between the two showrooms through to the
// loading court. The same bay limits set the dropped curbs in the lane.
export function showroomPlan([sw, nw, ne, se]) {
  const joint = 1 - hallSplit / edgeFrame(ne, se).length;
  const a = along(ne, nw, 0.52), b = along(se, sw, 0.58);
  const rear = edgeFrame(sw, nw), side = edgeFrame(nw, a);
  const width = rear.length, pitch = side.length / 4;
  const cuts = [0, joint / 2, joint, (2 * joint + 1) / 3, (joint + 2) / 3, 1];
  const bays = cuts.slice(1).map((end, i) => ({
    start: width * cuts[i], end: width * end, door: i === 1 || i === 3,
  }));
  const flank = Array.from({ length: 4 }, (_, i) => ({ start: i * pitch, end: (i + 1) * pitch }));
  return { a, b, rear, side, bays, flank };
}

// Cut the entire jamb into the shell, then bridge each opening with
// brick above a cast lintel. Keep the window heads level along the alley.
function serviceWall({ mass, brick }, glass, wall, bays, top, tone) {
  const { point, band, length } = wall;
  const outline = [point(0)];
  const bond = (l, r, y, h) =>
    brickFace(brick, point(l), point(r), h, tone, y, { offset: l, rise: y });
  let last = 0;
  for (const [i, { start, end, door }] of bays.entries()) {
    const x = (start + end) / 2;
    const half = door ? 1.94 : (end - start) * 0.37;
    const l = x - half, r = x + half, depth = door ? 0.42 : 0.25;
    const sill = door ? 0 : 1.58, head = top - 0.91;
    const back = face(mass, point(l, -depth), point(r, -depth));
    outline.push(point(l), point(l, -depth), point(r, -depth), point(r));
    bond(last, l, 0, top);
    last = r;
    band(l, r, head, top, 0, tone, -depth);
    bond(l, r, head, top);
    band(l - 0.17, r + 0.17, head, head + 0.24, 0.065, precast, -depth);
    if (door) {
      // Steel sectional doors with a single band of vision lights.
      back.panel(0, 2 * half, 0, head, recess, 0.028);
      const pitch = head / 7;
      for (let k = 0; k < 7; k++) {
        if (k === 4) lights(glass, back, 0.07, 2 * half - 0.07, k * pitch, (k + 1) * pitch, 4, slate, i);
        else back.band(0.07, 2 * half - 0.07, k * pitch + 0.024, (k + 1) * pitch, 0.074, roofs[2]);
      }
      band(l, r, 0, 0.045, 0, slate, -depth);
    } else {
      band(l, r, 0, sill, 0, tone, -depth);
      bond(l, r, 0, sill);
      band(l - 0.1, r + 0.1, sill - 0.15, sill, 0.085, precast, -depth);
      lights(glass, back, 0, 2 * half, sill, head, 5, slate, i);
      for (let k = 1; k <= 2; k++) {
        const y = sill + k * (head - sill) / 3;
        back.band(0, 2 * half, y - 0.032, y + 0.032, 0.094, slate);
      }
    }
  }
  bond(last, length, 0, top);
  return outline;
}

export function northShowrooms(granby, ring, glass, decks) {
  const { mass } = granby;
  const [sw, nw, ne, se] = ring;
  const { a, b, rear, bays, flank } = showroomPlan(ring);
  hallFronts(granby, glass, decks, [ne, se, b, a]);

  const joint = bays[1].end;
  const divide = along(b, a, joint / rear.length), step = rear.point(joint);
  const wings = [
    { roof: [divide, b, sw, step], top: 4.72, tone: masonry[2], openings: bays.slice(0, 2) },
    { roof: [a, divide, step, nw], top: 5.62, tone: masonry[3],
      openings: bays.slice(2).map(({ start, end, door }) => ({ start: start - joint, end: end - joint, door })) },
  ];
  for (const { roof, top, tone, openings } of wings) {
    const [left, right, start, end] = roof;
    const outline = [left, right, ...serviceWall(granby, glass, face(mass, start, end), openings, top, tone)];
    if (end === nw) {
      outline.push(...serviceWall(granby, glass, face(mass, nw, a), flank, top, tone));
      roofLight(mass, face(mass, step, nw), top);
    } else outline.push(end);
    mass.block(outline, { top, tone, edges: false });
    roofSheets(decks, roof, top + 0.024, 2, end === nw ? 0.86 : 1);
    around(mass, roof, ({ point, length, band }, i) => {
      if (!i || (i === 3 && end !== nw)) return;
      if (i === 1) brickFace(granby.brick, point(0), point(length), top, tone, end === nw ? wings[0].top : 0);
      band(0, length, top, top + 0.37, 0, tone, -0.32);
      brickFace(granby.brick, point(0), point(length), top + 0.37, tone, top, { rise: top });
      band(0, length, top + 0.37, top + 0.51, 0.072, precast, -0.39);
    });
  }
}
