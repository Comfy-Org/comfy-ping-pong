// Boush between Plume and Waterside. The three buildings share a
// street wall, but have very different profiles when seen from the quay.
import { FRONTAGE, leafTints } from '../materials.js';
import { edgeFrame } from './Frontage.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { exchangeStone, silver, lintel, slate, recess, windows, sky, officeGlass, roofs, cornice } = FRONTAGE;

function block(mass, ring, base, top, tone, roof = roofs[1]) {
  mass.block(ring, { base, top, tone, roof, edges: false, soffit: base > 0 });
}

// The garage continues under the tower. Use the same slab levels
// on Plume and behind the glazed screens on Boush and Main.
const firstDeck = 4.2, deckPitch = 2.74, deckRises = 9;
const deckRoof = firstDeck + deckRises * deckPitch;
export const plumePortals = [[0.68, 8.48], [16.01, 24.11]];

// Share the recessed thresholds with the paving on the Boush walk.
export function plumeBays(ring) {
  const inner = edgeFrame(ring[0], ring[2]);
  return [[inner, 0.64, inner.length], [edgeFrame(ring[3], ring[4]), 0.68, 8.48]]
    .map(([f, l, r]) => ({
      f, l, r, panes: [f.point(l, -0.18), f.point(l + 1.06, -1.25),
        f.point(r - 1.06, -1.25), f.point(r, -0.18)],
    }));
}

// Carry the narrow transoms over the dark spandrel glass. Only the
// corner stacks and the belt below the top floor have solid aprons.
function curtain(glass, f, base, pitch, floors, corner) {
  const { length: w, point, panel, band } = f;
  const n = Math.max(1, Math.round(w / 1.54)), bay = w / n;
  for (let i = 0; i < floors; i++) {
    const y = base + pitch * i, high = y + pitch;
    const belt = i === floors - 1;
    const sill = y + (belt ? 1.32 : corner ? 1.07 : 0.88);
    if (corner || belt) {
      band(0, w, y, sill, 0.17, exchangeStone, -0.05);
    } else {
      panel(0, w, y, sill, slate, 0.04, officeGlass[0]);
    }
    panel(0, w, sill - 0.084, sill, silver, 0.185);
    for (let j = 0; j < n; j++) {
      const a = j * bay, b = a + bay;
      const tint = officeGlass[(j + Math.floor(i / 3)) % 4];
      glass.panel(point(a + 0.037), point(b - 0.037), sill, high - 0.07,
        i < 4 ? FRONTAGE.lancet : officeGlass[0], 0.065, belt ? sky : tint);
    }
    panel(0, w, high - 0.98, high - 0.92, silver, 0.09);
  }
}

// The mechanical floor is a white panelled band, with two deep air
// intakes facing Boush. Continue the grid through the clipped corners.
function screen(f, low, high, vented) {
  const { length: w, band, panel } = f;
  const count = Math.round(w / 1.56), step = w / count;
  const start = Math.floor(count / 4), end = count - start;
  const sill = low + 0.78, head = low + 3.57;
  const panels = (l, r, y, h) => {
    band(l * step, r * step, y, h, 0.24, silver, -0.04);
    for (let j = l; j < r; j++) {
      panel(j * step + 0.023, (j + 1) * step - 0.023, y, h, exchangeStone, 0.264, lintel);
    }
  };
  if (vented) {
    panels(0, count, low, sill);
    panels(0, start, sill, head);
    panels(end, count, sill, head);
    panels(0, count, head, high);
    const l = start * step, r = end * step;
    panel(l, r, sill, head, recess, 0.03);
    for (let i = 0; i < 10; i++) {
      const y = sill + i * (head - sill) / 10;
      band(l, r, y, y + 0.11, 0.14, windows[1], 0.02);
    }
    for (let j = start + 1; j < end; j++) {
      band(j * step - 0.04, j * step + 0.04, sill, head, 0.18, slate);
    }
  } else panels(0, count, low, high);
  band(0, w, high, high + 0.14, 0.31, silver, -0.33);
}

// A square-edged screen steps in from the chamfers on all four sides.
// Leave the top open to the recessed plant, with a folded metal coping
// over the wall and a shadowed return on the inside of the well.
function towerCrown(mass, decks, square, low, top) {
  const plan = d => square(7.2 - d, 34.4 + d, 5.1 - d, 28.7 + d);
  const rim = (outer, inner, base, high, tone) => mass.block(plan(outer), {
    holes: [plan(inner).reverse()], base, top: high, tone, edges: false, soffit: true,
  });
  rim(0, -0.56, low, top - 0.31, slate);
  rim(0.14, -0.65, top - 0.31, top - 0.13, silver);
  rim(0.21, -0.72, top - 0.13, top, exchangeStone);
  around(mass, plan(0), ({ length, panel, band }) => {
    band(0, length, low + 0.29, top - 0.31, 0.05, silver);
    const n = Math.round(length / 1.54);
    for (let j = 0; j < n; j++) {
      panel(j * length / n + 0.02, (j + 1) * length / n - 0.02,
        low + 0.29, top - 0.31, exchangeStone, 0.073, lintel);
    }
  });
  roofSheets(decks, plan(-0.54), low + 0.06, 0, 0.48);
  for (const x of [10.1, 23.5]) {
    const plinth = square(x, x + 8, 8.4, 25.4);
    block(mass, plinth, low, low + 1.45, slate, windows[2]);
    for (let i = 0; i < 4; i++) {
      const d = 9.1 + i * 4.05;
      block(mass, square(x + 0.48, x + 7.52, d, d + 3.45), low + 1.45, low + 1.74, silver, recess);
    }
  }
}

// The podium has paired window walls on Main and Boush. The heavy end
// piers stand on the building line, with the glass set back behind them.
function stoneFrame(mass, formwork, glass, f, height, depth, entry) {
  const { point, band, panel, rect, length: w } = f;
  const mid = w / 2, sill = firstDeck + 1.1, head = deckRoof - 0.57;
  const end = entry ? 2.12 : 3.15;
  const pier = (l, r, base) => {
    band(l, r, base, head, depth, lintel);
    brickFace(formwork, point(l, depth), point(r, depth), head, exchangeStone, base,
      { offset: l, rise: base, scale: 1.5 });
    if (!base) band(l, r, 0, 0.52, depth + 0.04, cornice, depth - 0.06);
    mass.loft(rect(l, r, depth, 0), rect(l, r, depth + 0.94, 0),
      head, height - 0.53, lintel);
  };
  pier(0, end, 0);
  pier(w - end, w, 0);
  pier(mid - 0.52, mid + 0.52, entry ? sill : 0);

  // A broad glazed entrance below the split upper bays. The canopy
  // comes out over the pavement without a line of posts in the walk.
  const door = entry ? 4.1 : 0.52;
  const jamb = entry ? door + 0.42 : door;
  for (const [l, r] of [[end, mid - jamb], [mid + jamb, w - end]]) {
    band(l, r, 0, 0.4, depth, cornice);
    lights(glass, f, l, r, 0.4, 4.8, Math.ceil((r - l) / 1.65), silver);
  }
  if (entry) {
    band(mid - jamb, mid - door, 0, 4.8, depth, lintel);
    band(mid + door, mid + jamb, 0, 4.8, depth, lintel);
    lights(glass, f, mid - door, mid + door, 0.03, 3.2, 6, slate);
    lights(glass, f, mid - door, mid + door, 3.2, 4.8, 6, silver);
    for (const u of [mid - door / 3, mid + door / 3]) {
      band(u - 0.08, u + 0.08, 0, 3.2, 0.24, silver);
    }
    band(mid - door, mid + door, 3.11, 3.28, 0.35, silver);
    // A folded canopy with chamfered ends leaves the walk open.
    const hood = d => [
      point(mid - 5 - d, depth + 1.78), point(mid - 4.06 - d, depth + 2.72 + d),
      point(mid + 4.06 + d, depth + 2.72 + d), point(mid + 5 + d, depth + 1.78),
      point(mid + 5 + d, 0), point(mid - 5 - d, 0),
    ];
    block(mass, hood(0), 4.05, 4.32, slate);
    block(mass, hood(0.12), 4.32, 4.48, silver);
  }
  band(end, w - end, 4.8, sill, depth, lintel);
  for (const [l, r] of [[end, mid - 0.52], [mid + 0.52, w - end]]) {
    const n = Math.round((r - l) / 1.46);
    // Split each broad opening into three recessed screens. Carry
    // the dark ventilation slot across the slab behind the fins.
    const split = Math.round(n / 3);
    for (let j = 1; j < deckRises; j++) {
      const y = firstDeck + j * deckPitch;
      const last = j === deckRises - 1;
      lights(glass, f, l, r, y - deckPitch + 1.1, y - 0.26, n, slate, j);
      band(l, r, y - 0.26, y + 0.06, depth * 0.49, silver);
      panel(l, r, y + 0.06, y + 0.69, recess, 0.04);
      band(l, r, y + 0.69, last ? head : y + 1.1, depth * 0.49, windows[1]);
    }
    for (const x of [l + split * (r - l) / n, r - split * (r - l) / n]) {
      band(x - 0.11, x + 0.11, sill, head, depth * 0.81, silver);
    }
    // A dark, sloping soffit connects the inset glazing to the brow.
    mass.loft(rect(l, r, 0.11, 0), rect(l, r, depth + 0.94, 0), head, height - 0.53, slate);
  }
  band(0, w, height - 0.53, height, depth + 0.98, silver);
}

export function mainTower(mass, formwork, glass, decks, { ring }) {
  // Skyscraper Center architectural height, including the stepped
  // mechanical head. The survey footprint remains the ground datum.
  const top = 89;
  const { point } = face(mass, ring[7], ring[8]);
  const p = (x, d) => point(x, -d);
  const square = (l, r, a, b) => [p(l, a), p(r, a), p(r, b), p(l, b)];
  // Stanton Partners describes eleven glazed floors over ten parking
  // levels. Separate the taller screened floor from the glazing.
  const podium = deckRoof + 1.24, cap = top - 4.18, crown = cap - 6.24, floors = 11;
  const pitch = (crown - podium) / floors;
  const head = [[4.1, 0.14], [37.3, 0.14], [40.94, 3.78], [40.94, 30.4],
    [37.7, 33.64], [3.9, 33.64], [0.66, 30.4], [0.66, 3.58]].map(([x, d]) => p(x, d));
  const shoulder = square(2.15, 39.45, 31.89, 59.6);
  // Fold the corner lights down past the stone frames. Clip only the
  // street side of the head at the base, leaving the shoulder set back.
  const base = [p(3.1, 1.14), p(38.3, 1.14), head[2], head[3],
    shoulder[1], shoulder[2], shoulder[3], shoulder[0], head[6], head[7]];
  block(mass, base, 0, podium, silver);
  around(mass, base, (f, i) => {
    if (i === 5) return; // Against the open deck.
    if (i % 2 === 0) {
      const depth = i === 0 ? 1.04 : i === 8 ? 0.55 : 1.32;
      stoneFrame(mass, formwork, glass, f, podium, depth, i === 0 || i === 2);
      return;
    }
    const { length: w, band } = f;
    band(0, w, 0, 0.4, 0.1, cornice);
    lights(glass, f, 0, w, 0.4, 4.8, 3, silver);
    for (let j = 0; j < deckRises; j++) {
      const y = firstDeck + j * deckPitch;
      band(0, w, j ? y - 0.26 : 4.8, y + 1.1, 0.13, silver);
      lights(glass, f, 0, w, y + 1.1, y + deckPitch - 0.26, 3, silver, j);
    }
    band(0, w, deckRoof - 0.26, podium, 0.23, silver);
  });

  // Align the lower roof with the head's penultimate belt. The office
  // floors share one datum on both sides of the change in plan.
  const shoulderRoof = podium + (floors - 1) * pitch;
  function shaft(plan, front) {
    const high = front ? crown : shoulderRoof;
    const rows = front ? floors : floors - 1;
    block(mass, plan, podium, high, silver);
    around(mass, plan, (f, i) => {
      const { length: w, band, panel } = f;
      if (!front && i === 0) return;
      const shared = front && i === 4;
      const base = shared ? shoulderRoof : podium;
      curtain(glass, f, base, pitch, shared ? 1 : rows, w < 6);
      if (!front) {
        band(0, w, high - 0.29, high + 0.64, 0.16, exchangeStone, -0.25);
        band(0, w, high + 0.64, high + 0.75, 0.24, silver, -0.31);
        // Dark stair lights at the far end of the mirror wall.
        for (const x of i === 2 ? [0, w - 1.24] : [i === 1 ? w - 1.24 : 0]) {
          band(x, x + 1.24, base, high, 0.21, silver);
          for (let j = 0; j < rows; j++) {
            const y = base + j * pitch;
            panel(x + 0.14, x + 1.1, y + 0.54, y + pitch - 0.45, slate, 0.24, sky);
          }
        }
        return;
      }
      screen(f, high, cap, i === 2 || i === 6);
      if (w < 6) return;
      // Slim continuous piers separate the silver-banded corners
      // from the paired mirror walls. Only the centre crosses the cap.
      for (const x of [0.18, w / 2, w - 0.18]) {
        const middle = x === w / 2, half = middle ? 0.29 : 0.17;
        band(x - half, x + half, base, middle ? cap : high, 0.37, exchangeStone);
        panel(x - half, x - half + 0.075, base, middle ? cap : high, silver, 0.39);
      }
    });
    roofSheets(decks, plan, (front ? cap : high) + 0.02, 0, 0.78);
  }
  shaft(shoulder, false);
  shaft(head, true);
  block(mass, head, crown, cap, slate);
  towerCrown(mass, decks, square, cap, top);
  const plant = square(9.7, 31.5, 34.4, 43.8);
  block(mass, plant, shoulderRoof, shoulderRoof + 4.1, slate);
  around(mass, plant, ({ band, panel, length }) => {
    band(0, length, shoulderRoof + 3.82, shoulderRoof + 4.14, 0.27, silver);
    for (let i = 0; i < 12; i++) {
      const y = shoulderRoof + 0.25 + i * 0.29;
      panel(0, length, y, y + 0.16, windows[1], 0.04, silver);
    }
  });
  roofSheets(decks, plant, shoulderRoof + 4.16, 0);
}

// The upper parking level is open to the sky. Run the last incline
// parallel to Plume, leaving turning space at both ends and a clear
// aisle between the ramp and the row of spaces along the parapet.
function openDeck(mass, decks, north, outline, split) {
  const { rect, band } = north;
  const low = deckRoof - deckPitch, start = 1.24, end = 23.6;
  const front = -11.54, back = -17.48;
  const ramp = rect(start, end, front, back);
  mass.block(outline, {
    holes: [ramp.slice().reverse()], base: deckRoof - 0.34, top: deckRoof,
    tone: slate, roof: roofs[0], edges: false, soffit: true,
  });
  // Two pours meet at opposite corners of the opening. Leave both
  // clear of the incline so its low end remains visible from above.
  roofSheets(decks, [...outline.slice(split), ramp[2], ramp[1], ramp[0]], deckRoof + 0.02, 0, 1.16);
  roofSheets(decks, [ramp[3], ramp[2], outline.at(-1), ...outline.slice(0, split + 1), ramp[0]],
    deckRoof + 0.02, 0, 1.16);
  roofSheets(decks, ramp, low + 0.02, 3, 0.74, deckPitch / (end - start));
  for (const d of [front + 0.24, back]) {
    band(start, end, low, deckRoof + 0.85, d, cornice, d - 0.24);
    band(start, end, deckRoof + 0.85, deckRoof + 0.94, d + 0.03, lintel, d - 0.27);
  }
  band(start - 0.24, start, deckRoof - 0.34, deckRoof + 0.94, front + 0.24, lintel, back - 0.24);
  for (let i = 0; i <= 10; i++) {
    const x = 1.22 + 2.52 * i;
    band(x, x + 0.09, deckRoof, deckRoof + 0.046, -1.12, lintel, -5.38);
  }
}

// The open decks at Plume tuck against the mirrored shoulder of the
// Main tower. Follow the step in the west wall, including the short
// return where the wider bay meets the one against the tower.
export function plumeDeck(mass, formwork, glass, decks, { ring }) {
  const north = face(mass, ring[6], ring[9]);
  const stair = face(mass, ring[4], ring[5]), stairDepth = 4.67;
  const cast = (f, l, r, base, top, out, back) => {
    f.band(l, r, base, top, out, lintel, back);
    brickFace(formwork, f.point(l, out), f.point(r, out), top, exchangeStone, base,
      { offset: l, rise: base, scale: 1.5 });
  };

  // Recess the shaded interior well behind the open sides. Slabs turn
  // the corners continuously, with a deeper beam under the first floor.
  const bays = plumeBays(ring);
  const [{ f: inner }, { f: west }] = bays;
  // Pull the plate edges back on Boush so the two recessed spans
  // step around the projecting pier, including at the stair slot.
  const outline = [inner.point(0, -0.5), inner.point(inner.length, -0.5),
    west.point(0, -0.5), stair.point(0.58, -0.5), stair.point(stair.length, -0.5), ...ring.slice(6)];
  block(mass, north.rect(-1.6, 27, -7, -22), 0, deckRoof - deckPitch - 0.34, recess);
  for (let i = 0; i < deckRises; i++) {
    const y = firstDeck + i * deckPitch;
    block(mass, outline, y - 0.34, y, slate, recess);
  }
  openDeck(mass, decks, north, outline, outline.indexOf(ring[6]));
  function gallery(f, piers) {
    const w = f.length;
    for (let i = 0; i <= deckRises; i++) {
      const y = firstDeck + deckPitch * i;
      const h = y + (i === deckRises ? 1.14 : 0.93);
      cast(f, 0, w, y - (i ? 0.29 : 0.72), h, 0.055, -0.37);
      f.band(0, w, h, h + 0.086, 0.09, silver, -0.4);
      // The recessed downstand gives the slots a dark upper reveal.
      f.band(0, w, y - 0.61, y - 0.34, -0.92, recess, -1.24);
    }
    for (const [l, r] of piers) {
      cast(f, l, r, 0, deckRoof + 1.24, 0.115, -1.02);
      f.band(l, r, 0, 0.38, 0.14, cornice, -0.05);
    }
  }
  // The two long Boush openings share a folded concrete pier.
  // Splay the lower reveals into deep window walls at pavement level.
  for (const { f: frame, l, r, panes } of bays) {
    const f = face(mass, frame.point(0), frame.point(frame.length));
    const bay = face(mass, f.point(l, -0.38), f.point(r, -0.38));
    gallery(bay, []);
    const stop = frame === west ? west.length - stairDepth + 0.07 : inner.length;
    for (const [a, b] of [[0, l], [r, stop]]) {
      if (b <= a) continue;
      cast(f, a, b, 0, deckRoof + 1.26, 0.12, -1.38);
      f.band(a, b, 0, 0.38, 0.15, cornice, -0.04);
    }
    for (let j = 1; j < panes.length; j++) {
      const wall = face(mass, panes[j - 1], panes[j]);
      const w = wall.length;
      wall.band(0, w, 0, 3.55, 0, slate, -0.32);
      const count = j === 2 ? 4 : 1;
      lights(glass, wall, 0, w, 0.38, 2.72, count, silver);
      lights(glass, wall, 0, w, 2.72, 3.34, count, slate, 2);
      wall.band(0, w, 0, 0.38, 0.14, cornice, -0.12);
    }
    // Taper the broad transfer beam up into the first open level.
    mass.loft(f.rect(l, r, 0.13, -1.56), f.rect(l, r, -0.29, -1.56),
      3.48, firstDeck + 0.49, lintel, { soffit: true });
    f.band(l, r, 3.34, 3.48, 0.14, slate, -1.56);
  }
  cast(face(mass, ring[2], ring[3]), -0.52, 0.98, 0, deckRoof + 1.26, 0.06, -0.6);
  const [[westStart, westEnd], [eastStart, eastEnd]] = plumePortals;
  gallery(north, [[0, westStart], [westEnd, 9.14], [15.35, eastStart], [eastEnd, 24.77], [27.58, north.length]]);
  gallery(face(mass, ring[5], ring[6]), []);
  gallery(face(mass, ring[9], ring[10]), [[0, 0.62]]);
  gallery(face(mass, ring[10], ring[11]), [[4.31, 4.98]]);
  gallery(face(mass, ring[11], ring[12]), [[8.78, 9.42], [17.7, 18.4]]);

  // Two independent drive portals on either side of a glazed bay.
  // Their axes are the two service ways on the surveyed frontage.
  for (const [a, b] of plumePortals) {
    const f = face(mass, north.point(a, -0.35), north.point(b, -0.35));
    for (const x of [0, f.length - 0.24]) {
      f.band(x, x + 0.24, 0, 3.48, 0.06, slate, -6.85);
      f.band(x - 0.12, x + 0.36, 0, 0.21, 0.09, cornice, -6.85);
    }
    f.band(0, f.length, 3.02, 3.5, 0.12, slate, -6.85);
    f.band(0, f.length, 3.03, 3.18, 0.63, silver, 0.11);
  }
  for (const [l, r] of [[9.14, 15.35], [24.77, 27.58]]) {
    const reveal = face(mass, north.point(l, -0.48), north.point(r, -0.48));
    reveal.band(0, r - l, 0, 3.5, 0, slate, -0.35);
    lights(glass, reveal, 0, r - l, 0.32, 3.36, Math.round((r - l) / 1.35), silver);
    cast(north, l, r, 0, 0.32, 0.03, -0.54);
  }
  // Screen alternating bays on Plume. Leave the deck slots visible
  // behind the blades instead of sealing the return with a back wall.
  for (const [l, r] of plumePortals) {
    for (let j = 1; j < 15; j++) {
      const x = l + j * (r - l) / 15;
      north.band(x - 0.055, x + 0.055, firstDeck - 0.36, deckRoof + 0.95, 0.23, silver, 0.05);
    }
  }
  // Tall corner stair with paired piers on both streets. The solid
  // side returns close off the formerly exposed ends of the plates.
  const core = stair.rect(0, stair.length, 0.16, -stairDepth);
  const cap = deckRoof + 2.68;
  block(mass, stair.rect(0.56, stair.length, -0.48, -stairDepth), 0, cap, slate);
  block(mass, core, cap - 0.52, cap, lintel);
  around(mass, core, (f, i) => {
    const w = f.length;
    if (i === 0 || i === 3) {
      const jamb = (w - 2.16) / 2;
      for (const x of [0, w - jamb]) cast(f, x, x + jamb, 0, cap, 0.125, -0.7);
      const slot = face(mass, f.point(jamb, -0.46), f.point(w - jamb, -0.46));
      slot.band(0, slot.length, 0, cap - 0.52, 0, slate, -0.23);
      for (let j = 0; j <= deckRises + 1; j++) {
        const y = j ? firstDeck + (j - 1) * deckPitch : 0;
        const end = j ? y + deckPitch : firstDeck;
        lights(glass, slot, 0, slot.length, y, end - 0.52, 2, silver, j);
        slot.band(0, slot.length, end - 0.52, end, 0.19, windows[1]);
      }
    } else cast(f, 0, w, deckRoof, cap, 0.06, -0.1);
    f.band(0, w, cap - 0.18, cap + 0.14, 0.25, silver, -0.12);
  });
  roofSheets(decks, core, cap + 0.02, 0);
}

// On the river bend the ribbon windows follow both surveyed curves.
// Cut each successive terrace farther east, retaining the full arc
// below it and the continuous eastern end above the drop-off.
function terrace(plan, west) {
  const result = [];
  for (const [i, a] of plan.entries()) {
    const b = plan[(i + 1) % plan.length];
    if (a[0] >= west) result.push(a);
    if ((a[0] >= west) !== (b[0] >= west)) {
      const t = (west - a[0]) / (b[0] - a[0]);
      result.push([west, a[1] + t * (b[1] - a[1])]);
    }
  }
  return result;
}

// The low stone crescent follows the foot of Boush. Above the
// terrace the ribbons turn on a smaller radius around the arrival
// court. The east wing projects over its first two storeys.
function tradeFloor(ring, level) {
  const outer = ring.slice(19, 34).map(([x, z]) => {
    const r = Math.hypot(x + 211, z - 874);
    const inset = 6.65 + level * 0.22 * Math.min(1, (-211 - x) / 54);
    return [x - inset * (x + 211) / r, z - inset * (z - 874) / r];
  });
  const wing = ring.slice(0, 17).map(([x, z], i) => {
    if (level < 2 && (i === 13 || i === 14)) x -= 4.6;
    if (level >= 2 && (i === 12 || i === 13)) z -= 6.6;
    return [x, z];
  });
  return [...wing, [-221.7, 942.8], [-221.4, 939.1], ...outer];
}

// Return the sky glass over the head of a window. The narrow
// frames run up the incline and share the pane spacing below.
function roofLight(mass, glass, f, ridge, y, high, count) {
  // Each terrace meets the curve at a different angle. Measure the
  // ridge on the upper cut and fan the frames out to meet both ends.
  const n = f.length, m = ridge.length;
  const slope = (batch, l, r, lip, tone) => batch.loft(
    f.rect(l * n, r * n, 0.06 + lip, -1.32),
    ridge.rect(l * m, r * m, 0.08 + lip, -0.1), y, high, tone, { cap: true });
  slope(glass, 0, 1, 0, officeGlass[0]);
  for (let j = 0; j <= count; j++) {
    const width = 0.074 / n, t = j * (1 - width) / count;
    slope(mass, t, t + width, 0.065, lintel);
  }
  f.band(0, n, y - 0.105, y, 0.13, silver, -0.06);
}

// The roof over the last setback follows the sweep of the river wall.
// Turn the outer screen round the plant court. The inner wall steps
// down to reveal the two cooler banks from the office tower.
function tradeRoof(mass, decks, top) {
  const polar = (a, r) => [-211 - r * Math.cos(a), 874 + r * Math.sin(a)];
  const arc = (r, from, to) => Array.from({ length: 9 }, (_, j) => polar(from + (to - from) * j / 8, r));
  const sector = (inner, outer, from, to) => [...arc(inner, from, to), ...arc(outer, to, from)];
  const ledge = top + 0.52, high = top + 4.92;
  const court = sector(37, 50.5, 0.8, 1.36);
  block(mass, court, top, ledge, slate);
  roofSheets(decks, court, ledge + 0.02, 0, 0.74);
  // Lay the cap in one continuous U, including both end returns.
  const wall = [polar(0.8, 37), polar(0.844, 37), ...arc(47.8, 0.844, 1.316),
    polar(1.316, 37), polar(1.36, 37), ...arc(50.5, 1.36, 0.8)];
  block(mass, wall, ledge, high, exchangeStone);
  roofSheets(decks, wall, high + 0.02, 0, 1.65);
  around(mass, wall, ({ length: w, band, panel }) => {
    band(0, w, high - 0.22, high + 0.1, 0.11, silver, -0.16);
    const count = Math.max(1, Math.round(w / 1.46));
    for (let j = 0; j < count; j++) {
      const x = w * j / count;
      panel(x, x + 0.038, ledge, high - 0.22, silver, 0.027);
    }
  });
  for (const angle of [0.87, 1.095]) {
    const plan = sector(38.3, 46.4, angle, angle + 0.19);
    block(mass, plan, ledge, high - 0.49, windows[2]);
    around(mass, plan, ({ length: w, panel, band }) => {
      band(0, w, high - 0.68, high - 0.43, 0.12, silver, -0.13);
      for (let j = 0; j < 8; j++) {
        const low = ledge + 0.38 + j * 0.39;
        panel(0, w, low, low + 0.21, slate, 0.04, silver);
      }
    });
    roofSheets(decks, plan, high - 0.47, 0, 0.81);
  }

  // The lower equipment room runs parallel to the east wing. A
  // narrower penthouse rises behind the continuous water-facing wall.
  const east = face(mass, [-216.9, 915], [-189.7, 917.6]);
  for (const [plan, base, roof] of [
    [east.rect(0, east.length, 0, -14.5), top, top + 2.42],
    [east.rect(4.4, 22.8, -1.7, -10.8), top + 2.42, top + 4.12],
  ]) {
    block(mass, plan, base, roof, exchangeStone);
    around(mass, plan, ({ length: w, band, panel }, i) => {
      band(0, w, base, base + 0.24, 0.11, slate);
      band(0, w, roof - 0.14, roof + 0.12, 0.17, silver, -0.24);
      if (i === 2) return;
      panel(1.2, w - 1.2, base + 0.47, roof - 0.35, recess, 0.03);
      for (let y = base + 0.49; y < roof - 0.43; y += 0.22) {
        panel(1.2, w - 1.2, y, y + 0.08, windows[1], 0.06, silver);
      }
    });
    roofSheets(decks, plan, roof + 0.02, 0, 1.34);
  }
}

export function tradeCenter(mass, formwork, glass, decks, { ring, top }) {
  const podium = 4.55, pitch = (top - podium) / 8;
  block(mass, ring, 0, podium, FRONTAGE.precast);
  around(mass, ring, (f, i) => {
    const { length: w, band, point, panel } = f;
    if (i >= 19 && i <= 32) {
      // Return the pale concrete frame to each dark light. The piers
      // follow the surveyed facets, with one board datum around the bend.
      const bays = Math.max(1, Math.round(w / 4.45)), bay = w / bays;
      const pier = bay * 0.15;
      const cast = (a, b, base, cap) => {
        band(a, b, base, cap, 0.155, FRONTAGE.precast, -0.04);
        brickFace(formwork, point(a, 0.155), point(b, 0.155), cap, lintel, base,
          { offset: a, rise: base, scale: 1.6 });
      };
      cast(0, w, 0.29, 0.71);
      cast(0, w, 3.72, podium - 0.29);
      for (let j = 0; j <= bays; j++) {
        const x = bay * j;
        cast(Math.max(0, x - pier), Math.min(w, x + pier), 0.71, 3.72);
        if (j === bays) break;
        const a = x + pier, b = x + bay - pier;
        panel(a, b, 0.71, 3.72, recess, 0.024);
        lights(glass, f, a + 0.1, b - 0.1, 0.8, 3.61, Math.ceil((b - a) / 1.65), slate, i);
        band(a, b, 3.46, 3.72, 0.14, slate, 0.035);
        panel(a, b, 2.86, 2.93, slate, 0.095);
        band(a, b, 0.71, 0.8, 0.19, cornice);
      }
      band(0, w, podium - 0.29, podium + 0.15, 0.21, lintel, -0.35);
      if (i < 24) {
        // Shared radial cuts keep the glass roof closed through the bend.
        const section = (t, depth) => {
          const [x, z] = point(t);
          return [x - (x + 211) * depth, z - (z - 874) * depth];
        };
        const wedge = (l, r, a, b) => [section(l, a), section(r, a), section(r, b), section(l, b)];
        // One continuous ridge at the first slab, independent of the
        // varying widths of the stone bays below the winter garden.
        const spring = podium + 1.87, ridge = podium + pitch - 0.12;
        const panes = Math.round(w / 1.53);
        block(mass, wedge(0, w, 0, 0.11), podium, spring, silver);
        lights(glass, f, 0, w, podium + 0.15, spring, panes, silver, i);
        glass.loft(wedge(0, w, 0, 0.11), wedge(0, w, 0.093, 0.11), spring, ridge, officeGlass[0], { cap: true });
        band(0, w, spring - 0.1, spring, 0.115, silver, -0.1);
        block(mass, wedge(0, w, 0.044, 0.048), (spring + ridge) / 2 - 0.04,
          (spring + ridge) / 2 + 0.04, silver, silver);
        for (let j = 0; j < panes; j++) {
          const l = w * j / panes;
          mass.loft(wedge(l, l + 0.07, -0.002, 0.002), wedge(l, l + 0.07, 0.091, 0.095),
            spring, ridge, silver, { cap: true });
        }
      } else {
        // An open parapet above the terrace, stopping at the winter garden.
        for (const y of [0.24, 1.11]) band(0, w, podium + y, podium + y + 0.07, 0, slate, -0.1);
        for (let j = 0; j < bays * 3; j++) {
          const x = j * w / (bays * 3);
          band(x, x + 0.06, podium + 0.14, podium + 1.12, -0.02, slate, -0.09);
        }
      }
    } else if (i >= 2 && i < 10) {
      // The glazed entrance wraps the inside of the curve. Keep the
      // doors flush to the drop-off and carry the transom across them.
      const n = Math.max(2, Math.round(w / 1.34));
      lights(glass, f, 0, w, 0.04, podium, n, slate, i);
      band(0, w, 2.68, 2.81, 0.145, silver);
      band(0, 0.19, 0, podium, 0.17, silver);
      if (i === 4 || i === 7) {
        const mid = w / 2;
        for (const x of [mid - 1.2, mid, mid + 1.2]) band(x - 0.055, x + 0.055, 0, 2.68, 0.17, silver);
        band(mid - 1.2, mid + 1.2, 0.9, 1, 0.18, silver);
      }
      return;
    } else {
      const n = Math.max(1, Math.round(w / 5));
      for (let j = 0; j < n; j++) {
        const a = j * w / n, b = (j + 1) * w / n;
        band(a, a + 0.56, 0, podium, 0.16, cornice);
        lights(glass, f, a + 0.59, b, 0.27, podium - 0.08, Math.ceil((b - a) / 1.6), silver, j);
      }
    }
    band(0, w, 0, 0.29, 0.12, cornice);
  });
  roofSheets(decks, ring, podium + 0.02, 0, 1.16);

  for (let i = 0; i < 8; i++) {
    const y = podium + pitch * i, high = y + pitch;
    // Cut the top of the storey farther back than its sill. The
    // horizontal deck starts at the uphill edge of the sloping glass.
    const west = -275 + (i - 1) * 4.12;
    const outline = tradeFloor(ring, i);
    const plan = i ? terrace(outline, west) : outline;
    const cut = west + 1.22;
    const roof = i ? terrace(outline, cut) : plan;
    const sill = y + (i ? 0.85 : 0.37), head = high - 0.88;
    block(mass, plan, y, head, exchangeStone);
    mass.block(roof, { base: head, top: high, tone: exchangeStone, roof: roofs[3], edges: false });
    around(mass, plan, f => {
      const { length: w, point, band, panel } = f;
      const n = Math.max(1, Math.round(w / 1.53));
      const inclined = i && point(0)[0] === west && Math.abs(point(w)[0] - west) < 0.001;
      // Broad pale spandrels alternate with a recessed dark ribbon.
      // Vertical sheet joints line through every other mullion.
      panel(0, w, sill, head, silver, 0.021);
      for (let j = 0; j < n; j++) {
        const l = j * w / n, r = (j + 1) * w / n;
        const gap = Math.min(0.033, (r - l) / 5);
        glass.panel(point(l + gap), point(r - gap), sill, head,
          slate, 0.052, windows[(j + i) % 3]);
        if (j && !(j % 2)) {
          panel(l - 0.014, l + 0.014, y, sill, silver, 0.03);
          if (!inclined) panel(l - 0.014, l + 0.014, head, high, silver, 0.03);
        }
      }
      band(0, w, sill - 0.085, sill, 0.105, silver, -0.02);
      if (!inclined) {
        band(0, w, head, head + 0.12, 0.16, exchangeStone, -0.04);
      } else {
        const ends = roof.filter(([x]) => x === cut).sort((a, b) => b[1] - a[1]);
        roofLight(mass, glass, f, face(mass, ends[0], ends[1]), head, high, n);
        // The lower terrace curves away more sharply near the west
        // end. Stop the planters inside that return on every level.
        if (i > 1) {
          const start = i === 2 ? 5.5 : 3.2;
          band(start, w - 0.65, y, y + 0.48, 1.74, exchangeStone, 0.92);
          const groups = Math.ceil((w - start - 1) / 3.2);
          for (let j = 0; j < groups; j++) {
            const span = (w - start - 1) / groups, a = start + 0.14 + j * span;
            const h = 0.93 + 0.16 * Math.sin(i + 2.5 * j);
            mass.loft(f.rect(a, a + span, 1.69, 0.96), f.rect(a + 0.14, a + span - 0.14, 1.54, 1.08),
              y + 0.48, y + h, leafTints[(i + j) % 3], { cap: true });
          }
        }
      }
    });
    // The sloping west lights meet the roof at the back of their
    // frames. Run the precast lip on that cut, clear of the glazing.
    around(mass, roof, ({ length: w, band, panel }) => {
      band(0, w, high - 0.21, high + (i === 7 ? 0.34 : 0), 0.13, exchangeStone, -0.24);
      panel(0, w, high - 0.25, high - 0.21, silver, 0.04);
      if (i === 7) band(0, w, high + 0.34, high + 0.44, 0.18, silver, -0.29);
    });
    roofSheets(decks, roof, high + 0.018, 0, i === 7 ? 1.65 : 1.28);
  }
  tradeRoof(mass, decks, top);

  tradeCanopy(mass, glass, ring.slice(2, 11));
}

// The canopy spans the full drive to the planted island. Share radial
// sections through the soffit, glazed skirt and lighter upper shell so
// the ribs stay in line as the bays widen towards the building.
function tradeCanopy(mass, glass, arc) {
  const eaves = arc.map(([x, z]) => {
    const scale = 15.8 / Math.hypot(x + 211, z - 874);
    return [-211 + (x + 211) * scale, 874 + (z - 874) * scale];
  });
  for (let i = 1; i < arc.length; i++) {
    const across = t => face(mass, ...[i - 1, i].map(k =>
      eaves[k].map((v, j) => v + (arc[k][j] - v) * t)));
    const edge = across(0), knee = across(0.32), shoulder = across(0.65), wall = across(1);
    const section = (l, r) => [l.point(0), l.point(l.length), r.point(r.length), r.point(0)];
    block(mass, section(edge, wall), 4.52, 4.91, silver);
    mass.loft(section(edge, wall), section(knee, wall), 4.91, 6.67, silver);
    mass.loft(section(knee, wall), section(shoulder, wall), 6.67, 8.15, lintel);
    mass.loft(section(shoulder, wall), section(wall, across(1.02)), 8.15, 9.18, lintel, { cap: true });
    edge.band(0, edge.length, 4.49, 4.94, 0.1, exchangeStone, -0.16);
    for (const t of [1 / 3, 2 / 3, 1]) {
      const rail = across(0.32 * t), y = 4.91 + 1.76 * t;
      rail.band(0, rail.length, y - 0.034, y + 0.034, 0.11, silver, -0.1);
    }
    const n = Math.ceil(knee.length / 1.12);
    for (let j = 0; j < n; j++) {
      // Leave the metal grid exposed between the individual glass lights.
      const pane = f => f.rect(f.length * j / n + 0.047, f.length * (j + 1) / n - 0.047, 0.07, -0.02);
      glass.loft(pane(edge), pane(knee), 4.91, 6.67, officeGlass[j % 2]);
      const rib = f => f.rect(f.length * j / n, f.length * j / n + 0.066, 0.14, -0.09);
      mass.loft(rib(knee), rib(shoulder), 6.67, 8.15, exchangeStone);
      mass.loft(rib(shoulder), rib(wall), 8.15, 9.18, exchangeStone);
    }
    // The posts land inside the landscaped curb, clear of the drop-off lane.
    const beam = face(mass, eaves[i], arc[i]);
    beam.band(0, beam.length, 4.28, 4.53, 0.12, lintel, -0.12);
    if (i % 2) {
      const post = r => beam.rect(0.38 - r, 0.38 + r, r, -r);
      block(mass, post(0.16), 0, 3.88, lintel);
      mass.loft(post(0.16), post(0.34), 3.88, 4.46, lintel);
    }
  }
}
