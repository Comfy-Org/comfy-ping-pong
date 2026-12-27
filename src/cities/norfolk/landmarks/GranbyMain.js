// The south end of Granby, from Plume to Main. Keep the mapped walls
// at grade. The hotel survey includes the much lower meeting halls,
// the atrium and the accommodation tower in one outline.
import { FRONTAGE } from '../materials.js';
import { doors, fanlight } from './NorthTrim.js';
import { around, canopy, brickFace, face, lights, sash } from './StreetFront.js';
import { mainDecks } from './MainDecks.js';
import { roofSheets } from './parts.js';

const { slate, recess, bronze, silver, lintel, cornice, masonry, precast, roofs, sky, officeGlass } = FRONTAGE;

function volume(mass, ring, base, top, tone, decks) {
  mass.block(ring, { base, top, tone, roof: roofs[1], soffit: base > 0, edges: false });
  if (decks) roofSheets(decks, ring, top + 0.02, 0);
}

// Recessed blue spandrels and full-height fins on the dark glass blade.
// The projecting atrium below has a much lighter, finer frame.
function curtain(glass, f, base, top, rows, pitch, fins = false) {
  const { length: w, point, panel, band } = f;
  const bays = Math.max(1, Math.round(w / pitch)), dx = w / bays;
  const dy = (top - base) / rows;
  for (let i = 0; i < rows; i++) {
    const y = base + i * dy;
    for (let j = 0; j < bays; j++) {
      const left = j * dx;
      glass.panel(point(left + 0.04), point(left + dx - 0.04), y + 0.07, y + dy - 0.07,
        officeGlass[(j + i) % 3 ? 0 : 3], 0.08, fins ? officeGlass[2] : sky);
    }
    if (fins) {
      panel(0, w, y + 0.14, y + 0.74, slate, 0.11, officeGlass[0]);
      band(0, w, y + 0.74, y + 0.83, 0.17, slate);
      panel(0, w, y + dy - 0.48, y + dy - 0.4, slate, 0.12);
    } else panel(0, w, y + dy * 0.72, y + dy * 0.72 + 0.065, silver, 0.1);
  }
  const step = fins ? 2 : 4;
  for (let j = 0; j <= bays; j += step) {
    const x = j * dx;
    band(x - 0.076, x + 0.076, base, top, fins ? 0.38 : 0.18, fins ? slate : silver);
  }
}

// The two room wings stop short of the ends of the glass spine. Keep
// the projecting western end visible all the way down to the atrium.
function tower({ mass, formwork }, front, glass, decks, terrace, top) {
  const box = (l, r, near, far) => front.rect(l, r, -near, -far);
  const shoulder = top - 6.4, floors = 16, dy = (shoulder - terrace) / floors;
  const blade = box(1.3, 69.1, 19.6, 31.2);
  volume(mass, box(34.6, 69.6, 19.14, 31.66), terrace - 0.37, terrace + 0.32, slate);
  volume(mass, blade, terrace, shoulder, slate);
  around(mass, blade, (f, i) => {
    if (i === 0) f = face(mass, f.point(34.7), f.point(f.length));
    if (i === 2) f = face(mass, f.point(0), f.point(24.1));
    curtain(glass, f, terrace, shoulder, floors, 1.52, true);
  });

  // Recess the glass behind a grid of limestone piers and solid floor
  // edges. The end bays wrap the corner under the mitred cap.
  for (const [end, near, far, joint] of [[36, 1.1, 19.6, 2], [45, 31.2, 49.7, 0]]) {
    const wing = box(3.25, end, near, far);
    volume(mass, wing, terrace, shoulder, recess, decks);
    around(mass, wing, (f, i) => {
      if (i === joint) return;
      const { point, band, length: w } = f;
      const bays = Math.round(w / 3.68), pitch = w / bays;
      for (let j = 0; j <= bays; j++) {
        const x = j * pitch;
        const a = x - (j === 0 ? 0.47 : 0.38), b = x + (j === bays ? 0.47 : 0.38);
        band(a, b, terrace, shoulder, 0.47, lintel);
        brickFace(formwork, point(a, 0.47), point(b, 0.47), shoulder, lintel, terrace, { scale: 1.54 });
      }
      for (let k = 0; k < floors; k++) {
        const y = terrace + k * dy;
        const sill = y + (k < 2 ? 0.42 : 0.71);
        band(0, w, y, sill, 0.38, lintel);
        band(0, w, sill - 0.09, sill, 0.5, cornice);
        band(0, w, y + dy - 0.22, y + dy, 0.4, lintel);
        for (let j = 0; j < bays; j++) {
          const a = j * pitch + 0.38, b = (j + 1) * pitch - 0.38;
          lights(glass, f, a, b, sill, y + dy - 0.22, 2, slate, j + k);
          f.panel(a, b, sill + 0.48, sill + 0.55, slate, 0.096);
        }
      }
      band(-0.47, w + 0.47, terrace + 2 * dy - 0.26, terrace + 2 * dy, 0.63, cornice);
    });
    const rim = d => box(3.25 - d, end + d, near - d, far + d);
    volume(mass, rim(0.55), shoulder - 0.38, shoulder + 0.14, lintel);
    volume(mass, rim(0.78), shoulder + 0.14, shoulder + 0.32, silver, decks);
    // Offset plant courts behind the perimeter coping. Leave the centre
    // glazing higher and the west ends of both roofs open to the sky.
    const screen = box(8, end - 9, near + 4.1, far - 4.1);
    volume(mass, screen, shoulder + 0.32, shoulder + 2.22, slate, decks);
    around(mass, screen, f => {
      for (let k = 0; k < 6; k++) {
        const y = shoulder + 0.5 + k * 0.29;
        f.band(0, f.length, y, y + 0.12, 0.09, silver);
      }
    });
  }

  // Dark recessed crown under one broad blade roof. Return its soffit
  // over both ends, with a thin contrasting metal edge.
  volume(mass, box(1, 69.4, 19.2, 31.6), shoulder, shoulder + 0.92, slate);
  const lantern = box(1.64, 68.76, 20.12, 30.68);
  volume(mass, lantern, shoulder + 0.92, top - 0.54, recess);
  around(mass, lantern, f => curtain(glass, f, shoulder + 0.92, top - 0.54, 1, 1.78, true));
  volume(mass, box(-0.2, 70.6, 18.1, 32.7), top - 0.54, top - 0.14, slate);
  volume(mass, box(-0.32, 70.72, 17.98, 32.82), top - 0.14, top, silver, decks);
}

// Main Street's entrance wraps onto Granby. The upper floors
// project over a double-height glazed base and carry the terrace.
function atrium(mass, glass, ring, terrace) {
  const main = face(mass, ring[1], ring[3]);
  const west = face(mass, ring[3], ring[4]);
  const turn = west.point(16.5);
  const edge = [ring[1], ring[2], ring[3], turn];
  // Mitre both projecting bands at the same corner as the glass.
  const wrap = d => [main.point(0, d), main.point(main.length + d * 1.06, d), west.point(16.5, d)];
  const outer = wrap(0.75);
  const lower = 10.2;
  for (let i = 1; i < edge.length; i++) {
    const f = face(mass, edge[i - 1], edge[i]);
    curtain(glass, f, 0.14, lower, 2, 1.58);
    f.band(0, f.length, 4.8, 5.18, 0.22, slate);
  }
  const end = face(mass, turn, ring[4]);
  curtain(glass, end, 0.18, lower, 2, 1.5);
  end.band(0, end.length, lower - 0.5, lower, 0.61, slate);
  curtain(glass, end, lower, terrace, 4, 1.5, true);

  const rim = (depth, base, top, tone) =>
    volume(mass, [...wrap(depth), ...edge.slice().reverse()], base, top, tone);
  rim(1.25, lower - 0.33, lower + 0.5, slate);
  rim(0.75, lower + 0.5, terrace - 0.8, slate);
  rim(1.5, terrace - 0.8, terrace + 0.55, recess);
  rim(1.58, terrace + 0.55, terrace + 0.68, silver);
  for (let i = 1; i < outer.length; i++) {
    const { length: w, band, point, panel } = face(mass, outer[i - 1], outer[i]);
    const bays = Math.round(w / 1.55);
    const height = (terrace - lower - 1.3) / 3;
    for (let j = 0; j < 3; j++) {
      const y = lower + 0.5 + j * height;
      for (let k = 0; k < bays; k++) {
        glass.panel(point(w * k / bays + 0.04), point(w * (k + 1) / bays - 0.04),
          y, y + height - 0.23, slate, 0.075, FRONTAGE.rotundaGreen);
      }
      panel(0, w, y + 0.61, y + 0.74, slate, 0.11);
      band(0, w, y + height - 0.26, y + height, 0.24, recess);
    }
    for (let k = 0; k <= bays; k += 2) {
      const x = w * k / bays;
      band(x - 0.06, x + 0.06, lower + 0.5, terrace - 0.8, 0.19, slate);
      band(x, x + 0.09, terrace + 0.68, terrace + 1.47, 0.09, slate);
    }
    band(0, w, terrace + 1.47, terrace + 1.56, 0.1, slate);
  }

  // The occupied terrace steps above the perimeter band. A covered
  // gallery sits against the glass spine, leaving the river edge open.
  const floor = terrace + 0.69;
  main.band(0, main.length, terrace, floor, 0.04, roofs[2], -12.88);
  const gallery = main.rect(2.4, 29.8, -9.2, -13.1);
  volume(mass, gallery, floor, floor + 3.08, slate);
  around(mass, gallery, (f, i) => {
    if (i !== 2) curtain(glass, f, floor, floor + 3.08, 1, 1.4);
  });
  main.band(1.88, 30.32, floor + 3.08, floor + 3.31, -7.9, slate, -13.12);
  // Four pitched fabric shades repeat along the open deck.
  for (const x of [5.2, 11.6, 18, 24.4]) {
    main.band(x - 0.07, x + 0.07, floor, floor + 2.96, -3.83, silver, -3.97);
    mass.loft(main.rect(x - 2.38, x + 2.38, -1.7, -6.1),
      main.rect(x - 0.25, x + 0.25, -3.65, -4.15), floor + 2.45, floor + 3.08, lintel, { cap: true });
  }

  // Suspended canopy over the approach, without supports in the walk.
  const entry = face(mass, ring[1], ring[2]);
  // Three paired doors face the broad concrete strip through the brick.
  const centre = 10.8;
  entry.panel(centre - 3.3, centre + 3.3, 0, 3.35, slate, 0.19);
  for (let k = -3; k < 3; k++) {
    const a = centre + 1.06 * k;
    glass.panel(entry.point(a + 0.05), entry.point(a + 1.01), 0.13, 3.12, recess, 0.21, officeGlass[1]);
  }
  entry.band(centre - 3.3, centre + 3.3, 3.22, 3.4, 0.37, slate);
  entry.band(0, entry.length, 4.88, 5, 5.1, FRONTAGE.rotundaGreen);
  entry.band(0, entry.length, 4.68, 4.88, 5.1, slate, 4.91);
  for (let k = 0; k <= 8; k++) {
    const x = k * (entry.length - 0.14) / 8;
    entry.band(x, x + 0.14, 4.55, 4.88, 5, slate);
  }
}

function hotel(granby, { ring, top }, glass, decks) {
  const { mass, formwork } = granby;
  const terrace = 23.8;
  const { halls, roof } = mainDecks(granby, glass, ring);
  volume(mass, halls, 0, terrace, slate, decks);
  atrium(mass, glass, ring, terrace);
  around(mass, halls, (f, i) => {
    const { length: w, band, point } = f;
    if (w < 4 || (i >= 1 && i <= 3)) return;
    if (i === 7) {
      brickFace(formwork, point(0), point(w), terrace, precast, roof);
      band(0, w, terrace - 0.46, terrace, 0.5, lintel);
      return;
    }
    if (i === 4 || i === 5 || i === 6) {
      curtain(glass, f, 0.2, 10.2, 2, 1.55);
      band(0, w, 9.7, 10.2, 0.61, slate);
      curtain(glass, f, 10.2, terrace, 4, 1.55, true);
      return;
    }
    brickFace(formwork, point(0), point(w), terrace, precast);
    const n = Math.ceil(w / 7);
    for (let j = 0; j < n; j++) {
      const a = j * w / n, b = (j + 1) * w / n;
      lights(glass, f, a + 0.36, b - 0.36, 0.32, 5.2, 4, bronze, j);
      const pitch = (terrace - 5.8) / 4;
      for (let k = 0; k < 4; k++) {
        const y = 5.56 + k * pitch;
        lights(glass, f, a + 0.33, b - 0.33, y, y + pitch - 0.36, 4, silver, k);
      }
      band(a, a + 0.28, 0, terrace, 0.19, lintel);
    }
    band(0, w, 5.18, 5.54, 0.44, silver);
    band(0, w, terrace - 0.46, terrace, 0.5, lintel);
  });

  tower(granby, face(mass, ring[19], ring[0]), glass, decks, terrace, top);
}

// The bank turns the corner with a narrow three-bay entrance on
// Granby and a five-bay colonnade on Main. Keep the column bases
// tight to the surveyed walls at pedestrian height.
function bank({ mass, formwork }, { ring }, glass, decks) {
  // The footprint measures to the plinth, not the recessed glazing.
  // Set both walls back by the depth of a column base.
  const walls = ring.slice();
  walls[6] = [ring[6][0] - 0.76, ring[6][1]];
  walls[7] = [ring[7][0] - 0.76, ring[7][1] - 0.76];
  walls[0] = [ring[0][0], ring[0][1] - 0.76];
  volume(mass, ring, 0, 0.14, precast);
  volume(mass, walls, 0.14, 14.2, cornice, decks);
  for (const [edge, bays] of [[6, 3], [7, 5]]) {
    const f = face(mass, walls[edge], walls[(edge + 1) % walls.length]);
    const { point, length: w, band } = f;
    brickFace(formwork, point(0), point(w), 14.2, lintel);
    const bay = (w - 2.2) / bays;
    for (let j = 0; j < bays; j++) {
      const l = 1.1 + j * bay, r = l + bay;
      const door = edge === 6 && j === 1;
      for (let k = 0; k < 2; k++) {
        lights(glass, f, l, r, 4.3 + k * 3.5, 7.8 + k * 3.5, 4, bronze, k);
      }
      if (door) {
        lights(glass, f, l + 0.46, r - 0.46, 0.04, 4.05, 2, bronze);
        band(l, r, 4.05, 4.38, 0.56, lintel);
        mass.loft(f.rect(l, r, 0.51, 0), f.rect(w / 2 - 0.03, w / 2 + 0.03, 0.51, 0),
          4.38, 5.28, precast, { cap: true });
      } else {
        band(l, r, 0, 0.65, 0.19, cornice);
        lights(glass, f, l + 0.82, r - 0.82, 1, 3.72, 3, bronze, j);
      }
      if (!j) continue;
      const shaft = radius => Array.from({ length: 12 }, (_, k) =>
        point(l + Math.cos(k * Math.PI / 6) * radius, 0.18 - Math.sin(k * Math.PI / 6) * radius));
      mass.loft(shaft(0.54), shaft(0.44), 0.85, 10.85, lintel);
      band(l - 0.64, l + 0.64, 0, 0.85, 0.75, precast);
      band(l - 0.72, l + 0.72, 10.85, 11.3, 0.85, lintel);
    }
    for (const a of [0, w - 1.28]) band(a, a + 1.28, 0, 11.3, 0.38, lintel);
    band(-0.5, w + 0.5, 11.3, 11.65, 0.79, lintel);
    band(-0.46, w + 0.46, 11.65, 13.05, 0.46, precast);
    band(-0.83, w + 0.83, 13.05, 13.45, 0.83, lintel);
    band(0, w, 14.15, 14.4, 0.23, lintel);
  }
}

// Two ranks of decks between Plume and Main. Split at the re-entrant
// corners so the Granby roof can sit half a lift below the west aisle.
// Carry the surveyed outlines out to the slab edges only. The shadow
// walls and the second line of columns sit well behind the openings.
function garage({ mass, brick }, { ring, top }, glass, decks) {
  const west = face(mass, ring[16], ring[0]);
  const east = face(mass, ring[10], ring[11]);
  const lower = 4.38, rise = (top - lower) / 4;
  const apron = [ring[0], ring[1], ...ring.slice(14)];
  const wing = ring.slice(1, 15);
  const low = top - rise / 2;

  function rank(plan, axis, high, first, last, depth) {
    const dy = (high - lower) / 4;
    volume(mass, plan, 0, lower, recess);
    volume(mass, axis.rect(first, last, -3.6, -depth), lower, high - 0.22, recess);
    for (let i = 0; i <= 4; i++) {
      const y = lower + i * dy;
      volume(mass, plan, y - 0.25, y, slate, i === 4 ? decks : null);
    }
  }
  rank(apron, west, top, 3.7, 85.4, 32.5);
  rank(wing, east, low, -14.1, 40.4, 29.5);

  // Exposed roof aisles either side of the sloped cross-over.
  function stalls(f, start, count, offsets, y) {
    for (const d of offsets) {
      for (let i = 0; i <= count; i++) {
        const x = start + i * 2.64;
        f.band(x, x + 0.105, y + 0.024, y + 0.054, -d, lintel, -d - 4.92);
      }
      f.band(start, start + count * 2.64, y + 0.024, y + 0.054, -d, lintel, -d - 0.11);
    }
  }
  stalls(west, 11, 25, [1.2, 12.4, 17.54], top);
  stalls(west, 11, 4, [28.74], top);
  stalls(west, 34.76, 16, [28.74], top);
  stalls(east, -6.5, 13, [1.3, 12.5], low);
  stalls(east, -6.5, 11, [17.64], low);

  // Build from the common edge so the ramp head meets the high slab
  // exactly. Stop both parapets before the opening in the last aisle.
  const joint = face(mass, ring[1], ring[14]);
  const a = joint.length - 19, b = joint.length - 11;
  for (const [l, r] of [[0, a], [b, joint.length]]) {
    joint.band(l, r, top, top + 0.82, 0, cornice, -0.35);
    joint.band(l, r, top + 0.82, top + 0.96, 0.04, lintel, -0.39);
  }
  const ramp = depth => joint.rect(a, b, depth, 0);
  mass.loft(ramp(11.9), ramp(0.05), low, top, roofs[0], { cap: true });
  for (const x of [a, b - 0.32]) {
    const cheek = d => joint.rect(x, x + 0.32, d, 0);
    volume(mass, cheek(11.9), low, low + 0.9, cornice);
    mass.loft(cheek(11.9), cheek(0.05), low + 0.9, top + 0.9, precast, { cap: true });
  }
  const core = west.rect(80, 88, -1, -10);
  volume(mass, core, top, top + 3.3, masonry[2]);
  around(mass, core, ({ length, point, panel }) => {
    brickFace(brick, point(0), point(length), top + 3.3, masonry[0], top);
    panel(1, length - 1, top + 0.73, top + 2.72, slate, 0.06);
  });
  volume(mass, west.rect(79.7, 88.3, -0.7, -10.3), top + 3.3, top + 3.66, precast, decks);

  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    if (w < 1) return;
    const high = i >= 2 && i < 14 ? low : top;
    const count = Math.ceil(w / 8.8), bay = w / count;
    const dy = (high - lower) / 4;
    if (w < 6) {
      band(0, w, 0, high + 0.84, 0.08, masonry[2], -0.27);
      brickFace(brick, point(0, 0.08), point(w, 0.08), high + 0.84, masonry[0]);
      return;
    }
    for (let j = 0; j < count; j++) {
      const a = j * bay, b = a + bay;
      const stair = (i === 10 || i === 15) && j === count - 1;
      const cap = stair ? top + 3 : high + 0.88;
      const width = stair ? 1.38 : 0.56;
      for (const x of [a, b - width]) {
        band(x, x + width, 0, cap, 0.16, masonry[2], -0.86);
        brickFace(brick, point(x, 0.16), point(x + width, 0.16), cap, masonry[0], 0, {});
        if (bay > 6) band(x, x + width, lower, high, -2.62, cornice, -3.2);
      }
      if (stair) {
        volume(mass, f.rect(a, b, 0, -4.6), lower, cap, masonry[2], decks);
        for (let k = 0; k < 6; k++) {
          const y = k * cap / 6;
          lights(glass, f, a + width, b - width, y, y + cap / 6 - 0.08, 3, silver);
        }
        band(a, b, cap - 0.4, cap, 0.34, lintel);
        continue;
      }
      lights(glass, f, a + width, b - width, 0.34, lower - 0.38, 5, bronze, j);
      band(a, b, 0, 0.34, 0.14, cornice);
      for (let k = 0; k <= 4; k++) {
        const y = lower + dy * k;
        band(a + width, b - width, y - 0.32, y + 0.74, 0.04, cornice, -0.32);
        band(a + width, b - width, y + 0.74, y + 0.88, 0.11, lintel, -0.36);
      }
    }
  });
}

// The Law Building. Fit the grouped bays of the city elevations to
// the shorter mapped frontages. The Plume door is in the second narrow
// bay, under the return of the stone belt around the corner.
function lawBuilding({ mass, brick, formwork }, { ring }, glass, decks) {
  const base = 4.86, floor = 3.34, head = base + 6 * floor, top = head + 0.84;
  const buff = masonry[3];
  volume(mass, ring, 0, top, buff, decks);
  around(mass, ring, (f, i) => {
    const { length: w, point, band, panel } = f;
    if (w < 3) return;
    const street = i === 8 || i === 9;
    brickFace(brick, point(0), point(w), top, buff, street ? base : 0);
    // Continue the punched lights above the lower neighbouring deck.
    if (!street) {
      const count = Math.floor(w / 2.5);
      for (let j = 0; j < count; j++) {
        const x = w * (j + 0.5) / count;
        for (let k = 0; k < 6; k++) {
          const y = base + k * floor;
          if (y < 18 && i === 5) continue;
          lights(glass, f, x - 0.52, x + 0.52, y + 0.64, y + 2.74, 1, bronze, k + j);
        }
      }
      band(0, w, head + 0.26, head + 0.52, 0.42, lintel);
      return;
    }

    const groups = i === 8 ? [4, 2, 4, 2, 4] : [6];
    const pier = 0.73, pitch = (w - pier * (groups.length + 1)) / groups.reduce((a, b) => a + b);
    let start = pier;
    for (const [j, count] of groups.entries()) {
      const end = start + count * pitch;
      const entry = i === 8 && j === 1;
      const shops = Math.ceil(count / 2);
      for (let n = 0; n < shops; n++) {
        const span = (end - start) / shops, a = start + span * n;
        const door = entry || (i === 9 && n === 1);
        lights(glass, f, a, a + span, door ? 0.04 : 0.37, 4.24, door ? 4 : 3, bronze, j + n);
        if (door) doors(f, a + span / 2, span / 4, bronze, 2.7);
        else band(a, a + span, 0, 0.37, 0.12, slate);
        band(a, a + span, 3.12, 3.19, 0.16, bronze);
        if (n) band(a - 0.12, a + 0.12, 0, 4.28, 0.21, cornice);
      }
      if (entry) {
        band(start - 0.18, end + 0.18, 3.68, 4.05, 0.62, lintel);
        band(start - 0.24, end + 0.24, 4.05, 4.16, 0.72, cornice);
      } else canopy(mass, f, start, end, 2.98, 3.83, 0.93, slate);

      for (let n = 0; n < count; n++) {
        const x = start + (n + 0.5) * pitch, half = pitch * 0.34;
        for (let k = 0; k < 6; k++) {
          const y = base + k * floor;
          lights(glass, f, x - half, x + half, y + 0.57, y + 2.76, 1, bronze, j + n + k);
          panel(x - half, x + half, y + 1.75, y + 1.84, bronze, 0.09);
          band(x - half - 0.07, x + half + 0.07, y + 0.44, y + 0.57, 0.19, precast);
        }
        band(x - half, x + half, head - 0.58, head - 0.13, 0.29, lintel);
      }
      start = end + pier;
    }
    let u = 0;
    for (let j = 0; j <= groups.length; j++) {
      band(u, u + pier, 0, head, 0.15, precast);
      brickFace(formwork, point(u, 0.15), point(u + pier, 0.15), head, lintel, 0, { scale: 0.5 });
      for (let k = 0; k < 6; k++) {
        const y = base + k * floor;
        band(u - 0.05, u + pier + 0.05, y, y + 0.23, 0.22, lintel);
      }
      if (j < groups.length) u += pier + groups[j] * pitch;
    }
    band(-0.34, w + 0.34, 4.23, base - 0.14, 0.34, precast);
    band(-0.52, w + 0.52, base - 0.14, base, 0.52, lintel);
    band(-0.24, w + 0.24, head - 0.14, head + 0.18, 0.24, cornice);
    band(-0.79, w + 0.79, head + 0.18, head + 0.48, 0.79, lintel);
    band(-0.35, w + 0.35, head + 0.48, top, 0.35, precast);
  });
  const plume = face(mass, ring[8], ring[9]);
  const stair = plume.rect(5.1, 13.8, -4.6, -9.2);
  volume(mass, stair, top, top + 1.82, buff, decks);
  around(mass, stair, ({ point, band, length }) => {
    brickFace(brick, point(0), point(length), top + 1.82, buff, top, { rise: top });
    band(-0.13, length + 0.13, top + 1.66, top + 1.84, 0.13, slate);
  });
  volume(mass, plume.rect(5.55, 7.25, -5.1, -6.61), top + 1.82, top + 3.19, masonry[2]);
}

// A single mapped outline takes in the Albemarle corner, the narrow
// terra cotta front and the four related brick stores in the district
// survey. Divide both long edges so the roofs meet along party walls.
function plumeRow({ mass, brick, formwork }, { ring }, glass, decks) {
  const front = face(mass, ring[0], ring[1]);
  const back = face(mass, ring[3], ring[2]);
  const cuts = [0, 0.17, 0.32, 0.46, 0.62, 0.76, 1];
  const heights = [12.3, 11.72, 11.72, 12.3, 13.06, 12.46];
  const tones = [masonry[1], masonry[2], masonry[0], masonry[1], precast, masonry[0]];
  for (const [i, top] of heights.entries()) {
    const a = cuts[i], b = cuts[i + 1], tone = tones[i];
    const l = a * front.length, r = b * front.length;
    const far = back.point(b * back.length), near = back.point(a * back.length);
    const row = [front.point(l), front.point(r), far, near];
    const f = face(mass, row[0], row[1]);
    const { length: w, point, band } = f;
    // Fold the ground floor into a shallow entrance bay. The original
    // wall line and clear sidewalk width stay fixed at each jamb.
    const mid = w / 2, jamb = 1.26;
    const base = [row[0], point(mid - jamb), point(mid - 1, -0.76),
      point(mid + 1, -0.76), point(mid + jamb), ...row.slice(1)];
    volume(mass, base, 0, 3.18, slate);
    volume(mass, row, 3.18, top, tone, decks);
    for (let j = 0; j < 5; j++) {
      const bay = face(mass, base[j], base[j + 1]);
      const outer = j === 0 || j === 4;
      const inset = outer ? 0.18 : 0.01;
      lights(glass, bay, inset, bay.length - inset, j === 2 ? 0 : 0.31, 3.14,
        outer ? Math.ceil(bay.length / 1.32) : j === 2 ? 2 : 1, bronze, i + j);
      if (j === 2) doors(bay, 1, 0.94, bronze);
      if (outer) bay.band(0, bay.length, 0, 0.31, 0.12, cornice);
    }
    band(0, w, 3.18, 4.22, 0.11, i % 2 ? bronze : slate);
    if (i === 2) {
      // Round-headed fanlight above the central entry.
      roundHead(mass, f, mid, 3.18, 1.18, 0.96, 0.16, lintel);
      fanlight(mass, f, mid, 3.18, 0.96, bronze, 0.22);
    } else canopy(mass, f, 0.26, w - 0.26, 3.02, 3.81, 1.05, i % 2 ? slate : bronze);
    band(0, w, 4.23, 4.46, 0.33, lintel);
    brickFace(i === 4 ? formwork : brick, row[0], row[1], top, tone, 4.46, { rise: 4.46 });
    brickFace(brick, far, near, top, tone);
    const count = i === 5 ? 5 : 4;
    const span = (w - (i === 4 ? 2.28 : 1.04)) / count;
    for (let j = 0; j < count; j++) {
      const x = mid + (j - (count - 1) / 2) * span, half = Math.min(0.76, span * 0.35);
      for (let k = 0; k < 2; k++) {
        const sill = 4.91 + k * 3.18;
        sash(glass, f, x, 2 * half, sill, sill + 2.31, i + j + k);
        band(x - half - 0.14, x + half + 0.14, sill - 0.16, sill, 0.23, lintel);
        if (!k && i < 4) roundHead(mass, f, x, sill + 2.31, half, 0.28, 0.09, cornice);
        else band(x - half - 0.13, x + half + 0.13, sill + 2.32, sill + 2.54, 0.19, precast);
      }
      if (i === 4) band(x - half, x + half, 7.52, 7.89, 0.13, cornice);
    }
    for (const x of [0.17, w - 0.17]) {
      band(x - 0.17, x + 0.17, 0, top, 0.19, i === 4 ? lintel : tone);
    }
    band(0, w, 10.86, 11.03, 0.19, cornice);
    band(0, w, top - 0.58, top - 0.34, i === 4 ? 0.64 : 0.39, lintel);
    // Turn each parapet back to the alley with a single cap at
    // the higher roof wherever two stores share a wall.
    band(0, w, top, top + 0.17, 0.24, precast, -0.22);
    const party = face(mass, row[1], far);
    const cap = Math.max(top, heights[i + 1] ?? top);
    party.band(0, party.length, cap, cap + 0.22, 0, cornice, -0.24);
    party.band(0, party.length, cap + 0.22, cap + 0.31, 0.025, precast, -0.27);
    if (cap > top) party.band(0, party.length, top, cap, 0, tones[i + 1], -0.24);
    if (i === 5) {
      brickFace(brick, row[1], far, top, tone, 3.18);
      for (let j = 0; j < 4; j++) {
        const x = party.length * (j + 0.5) / 4;
        lights(glass, party, x - 1.25, x + 1.25, 0.3, 3.14, 2, bronze, j);
        for (const y of [4.91, 8.09]) sash(glass, party, x, 1.53, y, y + 2.31, j);
      }
      party.band(0, party.length, 4.23, 4.46, 0.33, lintel);
      party.band(0, party.length, top - 0.58, top - 0.34, 0.39, lintel);
    }
  }
}

// Nested half ellipses leave a stone hood around the dark transom.
function roundHead(mass, f, x, y, radius, rise, depth, tone) {
  for (const [r, h, out, tint] of [[radius + 0.14, rise + 0.14, depth, tone],
    [radius, rise, depth + 0.018, FRONTAGE.windows[2]]]) {
    const cut = a => {
      const half = Math.max(0.002, r * Math.cos(a));
      return f.rect(x - half, x + half, out, 0);
    };
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
      mass.loft(cut(a), cut(b), y + h * Math.sin(a), y + h * Math.sin(b), tint);
    }
  }
  f.band(x - 0.11, x + 0.11, y + rise - 0.03, y + rise + 0.23, depth + 0.07, lintel);
}

export function granbyMain(granby, b, glass, decks) {
  switch (b.id) {
    case 408470351: hotel(granby, b, glass, decks); break;
    case 333925718: garage(granby, b, glass, decks); break;
    case 407401716: bank(granby, b, glass, decks); break;
    case 407401797: lawBuilding(granby, b, glass, decks); break;
    case 407402952: plumeRow(granby, b, glass, decks); break;
    default: return false;
  }
  return true;
}
