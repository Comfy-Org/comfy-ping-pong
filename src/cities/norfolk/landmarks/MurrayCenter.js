import { PlaneGeometry } from 'three';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, shopWindows } from './StreetFront.js';
import { edgeFrame } from './Frontage.js';
import { roofSheets } from './parts.js';

const { masonry, bronze, slate, lintel, exchangeStone, precast, cornice, silver, roofs } = FRONTAGE;
const parapet = 8.24, drumDepth = 0.32;
const eaves = 6.94, door = 12.38, half = 3.03, recess = 1.98;

// Keep the entire vestibule on the straight Brambleton wall. Blend
// the mapped chamfers only beyond the last pair of window lights.
function foyer(survey) {
  // Ease the last facet into the return so the through walk clears
  // both the glass and the sill at the narrow end of the bend.
  const ring = survey.slice();
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  ring[8] = mix(ring[8], ring[9], 0.46);
  const turn = [];
  for (let i = 5; i <= 7; i++) {
    const a = mix(ring[i], ring[i - 1], i === 5 ? 0.07 : 0.5);
    const b = mix(ring[i], ring[i + 1], i === 7 ? 0.88 : 0.5);
    const count = i === 7 ? 8 : 5;
    for (let j = 0; j < count; j++) {
      const t = j / count;
      turn.push(mix(mix(a, ring[i], t), mix(ring[i], b, t), t));
    }
  }
  return [...ring.slice(0, 5), ...turn, mix(ring[7], ring[8], 0.88), ...ring.slice(8)];
}

// The low band of aluminium sash turns with the brick plinth. Keep
// the vertical rails on the facet joints and the transoms continuous.
function glazing(glass, f, l, r, y, h, n) {
  const { band } = f;
  lights(glass, f, l, r, y, h, n, silver, 1);
  band(l, r, y - 0.09, y, 0.15, precast);
  band(l, r, h - 0.52, h - 0.46, 0.11, silver, 0.06);
  band(l, r, h, h + 0.09, 0.12, bronze);
}

// Both round supports stand inside the old building line. A deep
// opening between them runs through to the recessed glazed doors.
function portico(mass, shingles, { point, rect, band }) {
  const spring = 3.52, radius = 1.29, outer = 1.54;
  const front = 1.24, back = -recess, ridge = 7.52, edge = 4.86;
  for (const side of [-1, 1]) {
    const x = door + side * 2.56;
    const circle = r => Array.from({ length: 18 }, (_, j) => {
      const angle = j * Math.PI / 9;
      return point(x + r * Math.cos(angle), -0.36 - r * Math.sin(angle));
    });
    const profile = [[0, 0.34], [0.57, 0.34], [0.69, 0.26], [3.23, 0.236], [3.39, 0.34], [spring, 0.34]];
    for (let j = 1; j < profile.length; j++) {
      const [y, a] = profile[j - 1], [h, b] = profile[j];
      mass.loft(circle(a), circle(b), y, h, j === 2 || j === 4 ? precast : lintel);
    }
    // Horizontal cuts through a semicircular barrel vault. Its pale
    // outer moulding follows the same spring up to the keystone.
    const section = (l, r, d, inset) => side > 0
      ? rect(door + l, door + r, d, inset) : rect(door - r, door - l, d, inset);
    const run = (r, y) => Math.sqrt(Math.max(0, r * r - y * y));
    const body = y => section(run(radius, y), 3.36, front, back);
    const lip = y => section(run(radius, y), run(outer, y), front + 0.089, front - 0.02);
    for (let j = 0; j < 14; j++) {
      const a = radius * Math.sin(j * Math.PI / 28), b = radius * Math.sin((j + 1) * Math.PI / 28);
      mass.loft(body(a), body(b), spring + a, spring + b, lintel, { soffit: !j });
      mass.loft(lip(a), lip(b), spring + a, spring + b, precast, { soffit: !j });
    }
    const slope = t => section(t - 0.14, t + 0.14, front + 0.19, back);
    mass.loft(slope(3.55), slope(0), edge - 0.1, ridge - 0.1, slate, { soffit: true });
    const plane = new PlaneGeometry();
    const { position, uv } = plane.attributes;
    for (let j = 0; j < 4; j++) {
      const [u, v] = point(door + (j < 2 ? 0 : side * 3.69), j % 2 ? back : front + 0.19);
      position.setXYZ(j, u, j < 2 ? ridge : edge, v);
      uv.setXY(j, j % 2, j < 2 ? 2.26 : 0);
    }
    plane.setIndex(side > 0 ? [0, 1, 2, 2, 1, 3] : [0, 2, 1, 2, 3, 1]);
    plane.computeVertexNormals();
    shingles.add(plane);
  }
  const gable = r => rect(door - r, door + r, front, back);
  mass.loft(gable(3.36), gable(0.043), spring + radius, ridge - 0.11, lintel, { cap: true });
  const key = r => rect(door - r, door + r, front + 0.089, front - 0.02);
  mass.loft(key(Math.sqrt(outer ** 2 - radius ** 2)), key(0.26),
    spring + radius, spring + outer, precast, { cap: true });
  band(door - 0.1, door + 0.1, ridge - 0.07, ridge + 0.064, front + 0.2, slate, back);
}

// Follow the offset in the west wall with two widths of hall. The
// lower link exposes the clerestory above the long Posey Lane roof.
function hallRoof(mass, bricks, { glass, decks }, wall) {
  const { rect, length } = wall;
  for (const [outline, top] of [[rect(2.8, 26.2, -3.2, -24.9), 8.46],
    [rect(26.2, length - 3.1, -3.2, -33.83), 10.23]]) {
    mass.block(outline, { base: eaves, top, tone: masonry[1], roof: roofs[0] });
    roofSheets(decks, outline, top + 0.04, 0);
    around(mass, outline, (f, i) => {
      const { point, length: w, band } = f;
      if (top < 9 && i === 1) return;
      brickFace(bricks, point(0), point(w), top, masonry[1], eaves);
      band(0, w, top - 0.34, top + 0.17, 0.17, precast, -0.35);
      band(-0.24, w + 0.24, top + 0.17, top + 0.29, 0.26, slate, -0.39);
      const count = Math.round(w / 6.4);
      for (let j = 0; j < count; j++) {
        const l = w * j / count, r = w * (j + 1) / count;
        glazing(glass, f, l + 0.41, r - 0.41, top < 9 ? 7.32 : 8.91, top - 0.51, 4);
        band(l, l + 0.34, eaves, top - 0.34, 0.14, masonry[2]);
      }
    });
  }
}

// The tall rendered drum stops at the step in the Posey elevation.
// Carry its roof back to the opposite wall, behind a raised coping.
// The lower side galleries and the rear halls keep separate decks.
function drumRoof(mass, bricks, decks, plan) {
  const [x, z] = plan[4], [a, b] = plan[3];
  const cut = [x + (a - x) * drumDepth, z + (b - z) * drumDepth];
  const rim = [cut, ...plan.slice(4, -3)];
  const top = parapet;
  mass.block(rim, { base: eaves, top: top - 0.36, tone: lintel, roof: roofs[0], edges: false });
  roofSheets(decks, rim, top - 0.32, 1);
  roofSheets(decks, [...plan.slice(0, 4), cut, ...plan.slice(-4)], eaves + 0.036, 3);
  around(mass, rim, ({ point, length: w, band }, i) => {
    // The west brick pier continues past the edge of the stucco.
    if (!i || i === rim.length - 1) {
      brickFace(bricks, point(0), point(w), top, masonry[0], eaves, { rise: eaves });
    }
    band(0, w, top - 0.39, top, 0, lintel, -0.31);
    band(-0.026, w + 0.026, top, top + 0.21, 0.13, precast, -0.38);
    band(-0.03, w + 0.03, top + 0.21, top + 0.27, 0.15, bronze, -0.39);
  });
}

// One continuous ribbon of recessed glass around the bend. The
// mitred corners share a sill, head and reveal at each survey joint.
function curvedFront(mass, glass, bricks, formwork, f, a, b, n, offset) {
  const { point, band } = f;
  band(a, b, 0, 1.19, 0, masonry[0], -0.44);
  brickFace(bricks, point(a), point(b), 1.19, masonry[0], 0, { offset });
  band(a, b, 1.19, 1.28, 0.09, precast, -0.44);
  const sash = face(mass, point(a, -0.21), point(b, -0.21));
  lights(glass, sash, 0, b - a, 1.28, 3.08, n, silver, 1);
  sash.band(0, b - a, 2.14, 2.22, 0.106, silver);
  band(a, b, 3.08, 3.22, 0.02, bronze, -0.44);
  band(a, b, 3.22, eaves, 0, lintel, -0.44);
  brickFace(formwork, point(a), point(b), parapet, exchangeStone, 3.22, { scale: 2.4, offset });
}

export function murrayCenter(mass, bricks, ring, surfaces) {
  const { glass, shingles, decks, formwork } = surfaces;
  const plan = foyer(ring), front = face(mass, ring[4], ring[5]);
  const { point } = front;
  const l = door - half, r = door + half;
  // Recess the backing between the end pier and the Posey return.
  // Offset on the bisectors to avoid cutting through a facet.
  const inside = plan.slice(5, -4).map((pt, i) => {
    const before = edgeFrame(plan[i + 4], pt), after = edgeFrame(pt, plan[i + 6]);
    const a = before.point(before.length, -0.4), b = after.point(0, -0.4);
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  });
  const lower = [...plan.slice(0, 5), point(3.83), point(3.83, -0.4), point(l, -0.4),
    point(l, -recess), point(r, -recess), point(r, -0.4), ...inside,
    edgeFrame(plan.at(-4), plan.at(-3)).point(0.4), ...plan.slice(-3)];
  mass.block(lower, { top: eaves, tone: lintel, roof: roofs[1], edges: false });
  // Close the spandrel over the recessed doors, leaving the vault
  // open below. The membrane runs across the full roof above it.
  front.band(l, r, 4.82, eaves, 0, lintel, -recess);
  drumRoof(mass, bricks, decks, plan);
  brickFace(formwork, point(l), point(r), parapet, exchangeStone, 4.82,
    { scale: 2.4, offset: l });
  const entry = face(mass, point(l, -recess), point(r, -recess));
  // Split transomed door pairs around a broad pier deep in the vault.
  for (const x of [1.52, 4.54]) {
    entry.band(x - 1.28, x + 1.28, 0, 3.36, 0.06, bronze);
    for (const t of [x - 0.62, x + 0.62]) {
      for (const [y, h] of [[0.27, 1.19], [1.34, 2.43], [2.58, 3.25]]) {
        glass.panel(entry.point(t - 0.54), entry.point(t + 0.54), y, h, slate, 0.09, FRONTAGE.sky);
      }
    }
  }
  for (const [a, b] of [[point(l), point(l, -recess)], [point(r, -recess), point(r)]]) {
    const jamb = face(mass, a, b);
    jamb.band(0, jamb.length, 0, 4.82, 0, masonry[0], -0.2);
    brickFace(bricks, a, b, 4.82, masonry[0], 0, { scale: 1 });
  }
  portico(mass, shingles, front);
  let offset = 0;
  around(mass, plan, (f, i) => {
    const { length: w, band, point } = f;
    const publicSide = i >= 4 && i <= plan.length - 5;
    const wall = (a, b, h) => brickFace(bricks, point(a), point(b), h, masonry[0], 0, { offset: offset + a });
    if (publicSide) {
      const spans = i === 4 ? [[3.83, l, 4], [r, w, 2]] : [[0, w, Math.max(1, Math.round(w / 1.32))]];
      if (i === 4) wall(0, 3.83, parapet);
      for (const [a, b, n] of spans) curvedFront(mass, glass, bricks, formwork, f, a, b, n, offset + a);
      offset += w;
      return;
    } else {
      wall(0, w, eaves);
      if (w > 6) {
        const count = Math.round(w / 10), pitch = w / count;
        for (let j = 0; j < count; j++) {
          const x = pitch * (j + 0.5);
          band(j * pitch, j * pitch + 0.42, 0, eaves, 0.17, masonry[2]);
          if (j === 1 && i !== 3) {
            shopWindows(f, x, 5.1, true);
            band(x - 3.11, x + 3.11, 3.47, 3.74, 1.75, lintel);
          } else glazing(glass, f, x - pitch * 0.34, x + pitch * 0.34, 1.42, 3.18, 5);
          glazing(glass, f, x - pitch * 0.34, x + pitch * 0.34, 4.74, 6.24, 5);
        }
      }
    }
    offset += w;
    if (i === plan.length - 4) return;
    const stop = i === 3 ? w * (1 - drumDepth) : w;
    band(0, stop, eaves - 0.16, eaves + 0.16, 0.12, cornice, -0.35);
    band(-0.021, stop + 0.021, eaves + 0.16, eaves + 0.24, 0.16, precast, -0.37);
  });
  hallRoof(mass, bricks, surfaces, face(mass, ring[11], ring[0]));
}
