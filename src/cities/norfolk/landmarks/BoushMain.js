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

// The glass wraps the chamfered corners. Align spandrels across the
// change in plan and carry the pale bands around the corner lights.
function curtain(glass, f, base, pitch, floors, corner) {
  const { length: w, point, panel } = f;
  const n = Math.max(1, Math.round(w / 1.54)), bay = w / n;
  for (let i = 0; i < floors; i++) {
    const y = base + pitch * i;
    const cap = i === floors - 1, belt = i === floors - 2;
    const height = cap ? pitch : corner || belt ? 1.14 : 0.69;
    panel(0, w, y, y + height, corner || belt || cap ? silver : windows[2], 0.035);
    if (!cap) {
      const lip = corner || belt ? 0.23 : 0.14;
      f.band(0, w, y + height - 0.13, y + height, lip, silver, 0.02);
    }
    for (let j = 0; j < n; j++) {
      const a = j * bay, b = a + bay;
      const tint = officeGlass[(j + Math.floor(i / 3)) % 4];
      if (!cap) {
        glass.panel(point(a + 0.044), point(b - 0.044), y + height, y + pitch - 0.07,
          i < 4 ? FRONTAGE.lancet : officeGlass[0], 0.065, i >= floors - 3 ? sky : tint);
      } else {
        // Flush metal cassettes surrounding the recessed louvre strip.
        panel(a + 0.035, b - 0.035, y + 0.06, y + pitch - 0.08, silver, 0.072, lintel);
      }
    }
    if (!corner) panel(0, w, y, y + 0.105, silver, 0.085);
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
  // levels. The last curtain-wall course is the metal screen.
  const podium = deckRoof + 1.24, crown = top - 4.32, floors = 12;
  const pitch = (crown - podium) / floors;
  const head = [[4.1, 0.14], [37.3, 0.14], [40.94, 3.78], [40.94, 30.4],
    [37.7, 33.64], [3.9, 33.64], [0.66, 30.4], [0.66, 3.58]].map(([x, d]) => p(x, d));
  const shoulder = square(2.15, 39.45, 33.64, 59.6);
  // Fold the corner lights down past the stone frames. Clip only the
  // street side of the head at the base, leaving the shoulder set back.
  const base = [p(3.1, 1.14), p(38.3, 1.14), head[2], head[3],
    p(39.45, 31.89), shoulder[2], shoulder[3], p(2.15, 31.89), head[6], head[7]];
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

  function shaft(plan, floors, front) {
    const high = podium + floors * pitch;
    block(mass, plan, podium, high, silver);
    around(mass, plan, (f, i) => {
      const { length: w, band, panel } = f;
      // Only the projecting head has a visible wall above the join.
      if (!front && i === 0) return;
      const shared = front && i === 4;
      const base = shared ? high - 2 * pitch : podium;
      curtain(glass, f, base, pitch, shared ? 2 : floors, w < 6);
      band(0, w, high - 0.17, high + 0.12, 0.18, silver, -0.22);
      if (w < 6) return;
      if (!front) {
        // The lower wing reads as a continuous mirror between the
        // stair slots at the ends and the silver mechanical fascia.
        for (const x of [0, w - 1.32]) {
          band(x, x + 1.32, base, high, 0.15, silver);
          for (let j = 0; j < floors - 1; j++) {
            const y = base + j * pitch;
            panel(x + 0.15, x + 1.17, y + 0.54, y + pitch - 0.45, slate, 0.17, sky);
          }
        }
        return;
      }
      for (const x of [0.26, w / 2, w - 0.26]) {
        band(x - 0.24, x + 0.24, base, high, 0.36, lintel);
        if (x !== w / 2) {
          for (let j = 0; j < (shared ? 2 : floors); j++) {
            const y = base + j * pitch;
            panel(x - 0.2, x + 0.2, y + 0.75, y + pitch - 0.1, silver, 0.38, sky);
          }
        }
      }
      for (const [a, b] of [[2.48, w / 2 - 1.2], [w / 2 + 1.2, w - 2.48]]) {
        panel(a, b, high - 2.65, high - 0.88, slate, 0.09);
        for (let j = 0; j < 6; j++) {
          const y = high - 2.55 + 0.28 * j;
          panel(a, b, y, y + 0.115, windows[1], 0.115, silver);
        }
      }
    });
    roofSheets(decks, plan, high + 0.02, 0);
  }
  shaft(shoulder, floors - 2, false);
  shaft(head, floors, true);
  // The raised metal head sits over the front half only. The
  // chamfered side returns step down to the recessed roof plant.
  const penthouse = [[9.2, 2.6], [32.2, 2.6], [35.5, 5.9], [35.5, 22.6],
    [31.9, 26.2], [9.5, 26.2], [5.9, 22.6], [5.9, 5.9]].map(([x, d]) => p(x, d));
  block(mass, penthouse, crown, top - 0.48, slate);
  const [u, v] = p(20.7, 14.4);
  const rim = penthouse.map(([x, z]) => [x + (x - u) * 0.04, z + (z - v) * 0.04]);
  mass.loft(penthouse, rim, top - 0.48, top - 0.22, silver);
  block(mass, rim, top - 0.22, top, lintel);
  around(mass, penthouse, ({ band, panel, length }) => {
    band(0, length, crown + 0.33, crown + 0.49, 0.23, silver);
    const n = Math.ceil(length / 2.2);
    for (let i = 0; i < n; i++) {
      panel(i * length / n + 0.03, (i + 1) * length / n - 0.03, crown + 0.49, top - 0.48, silver, 0.06, lintel);
    }
  });
  roofSheets(decks, rim, top + 0.02, 0);
  const plant = square(9.7, 31.5, 34.4, 43.8);
  const shoulderRoof = crown - 2 * pitch;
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
function roofLight(mass, f, y, high, count) {
  const { length: w, rect } = f;
  const slope = (l, r, lip, tone) => mass.loft(rect(l, r, 0.06 + lip, -1.28),
    rect(l, r, -1.14 + lip, -1.28), y, high, tone, { cap: true });
  slope(0, w, 0, officeGlass[0]);
  for (let j = 0; j <= count; j++) {
    const x = j * (w - 0.074) / count;
    slope(x, x + 0.074, 0.042, silver);
  }
  f.band(0, w, y - 0.105, y, 0.13, silver, -0.06);
}

function tradeRoof(mass, decks, top) {
  // A curved screen at the head of the terraces, then a lower
  // rectangular housing across the joint to the straight wing.
  const polar = (a, r) => [-211 - r * Math.cos(a), 874 + r * Math.sin(a)];
  const angles = Array.from({ length: 7 }, (_, j) => 0.5 + j * 0.097);
  const crescent = [...angles.map(a => polar(a, 34.5)), ...angles.reverse().map(a => polar(a, 42.5))];
  const east = [[-217, 915], [-190, 917.6], [-191.5, 933], [-218.5, 930.4]];
  for (const [plan, rise] of [[crescent, 4.46], [east, 3.68]]) {
    const high = top + rise;
    block(mass, plan, top, high, exchangeStone);
    around(mass, plan, ({ length: w, band, panel }) => {
      band(0, w, top, top + 0.31, 0.15, slate);
      band(0, w, high - 0.17, high + 0.16, 0.17, silver, -0.23);
      const bays = Math.round(w / 1.55);
      for (let j = 1; j < bays; j++) {
        const x = w * j / bays;
        panel(x - 0.024, x + 0.024, top + 0.31, high - 0.17, silver, 0.035);
      }
    });
    roofSheets(decks, plan, high + 0.02, 0, 1.18);
  }
}

export function tradeCenter(mass, glass, decks, { ring, top }) {
  const podium = 4.55, pitch = (top - podium) / 8;
  block(mass, ring, 0, podium, FRONTAGE.precast);
  around(mass, ring, (f, i) => {
    const { length: w, band, point, panel } = f;
    if (i >= 19 && i <= 32) {
      // Punched stone base and the projecting glazed dining bay.
      const bays = Math.max(1, Math.round(w / 4.45));
      for (let j = 0; j < bays; j++) {
        const mid = (j + 0.5) * w / bays, half = Math.min(1.26, w / bays * 0.33);
        panel(mid - half, mid + half, 0.79, 3.6, recess, 0.035);
        glass.panel(point(mid - half + 0.12), point(mid + half - 0.12), 0.92, 3.48, recess, 0.06, windows[0]);
        band(mid - half - 0.05, mid + half + 0.05, 0.71, 0.83, 0.16, cornice);
      }
      band(0, w, podium - 0.29, podium + 0.15, 0.18, lintel, -0.35);
      if (i < 24) {
        // Shared radial cuts keep the glass roof closed through the bend.
        const section = (t, depth) => {
          const [x, z] = point(t);
          return [x - (x + 211) * depth, z - (z - 874) * depth];
        };
        const wedge = (l, r, a, b) => [section(l, a), section(r, a), section(r, b), section(l, b)];
        const spring = podium + 1.99, ridge = podium + pitch - 0.54;
        const panes = Math.round(w / 1.53);
        block(mass, wedge(0, w, 0, 0.11), podium, spring, silver);
        lights(glass, f, 0, w, podium + 0.15, spring, panes, silver, i);
        mass.loft(wedge(0, w, 0, 0.11), wedge(0, w, 0.093, 0.11), spring, ridge, officeGlass[0], { cap: true });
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
    const roof = i ? terrace(outline, west + 1.22) : plan;
    const sill = y + (i ? 0.79 : 0.26), head = high - 0.84;
    block(mass, plan, y, head, exchangeStone);
    mass.block(roof, { base: head, top: high, tone: exchangeStone, roof: roofs[3], edges: false });
    around(mass, plan, f => {
      const { length: w, point, band, panel } = f;
      const n = Math.max(1, Math.round(w / 1.53));
      for (let j = 0; j < n; j++) {
        const l = j * w / n, r = (j + 1) * w / n;
        glass.panel(point(l + 0.036), point(r - 0.036), sill, head,
          recess, 0.052, windows[(j + i) % 4]);
      }
      panel(0, w, sill - 0.08, sill, silver, 0.07);
      if (i && point(0)[0] === west && Math.abs(point(w)[0] - west) < 0.001) {
        roofLight(mass, f, head, high, n);
        // The lower terrace curves away more sharply near the west
        // end. Stop the planters inside that return on every level.
        if (i > 1) {
          const start = i === 2 ? 5.5 : 3.2;
          band(start, w - 0.65, y, y + 0.48, 1.74, exchangeStone, 0.92);
          band(start + 0.16, w - 0.81, y + 0.48, y + 0.72, 1.61, leafTints[0], 1.05);
        }
      }
    });
    if (i === 7) around(mass, roof, ({ length: w, band }) => {
      band(0, w, high - 0.14, high + 0.32, 0.09, silver, -0.24);
    });
    roofSheets(decks, roof, high + 0.018, 0, 1.28);
  }
  tradeRoof(mass, decks, top);

  // Curved porte cochere. Share both eaves between neighbouring
  // wedges so the glazed outer slope turns with the driveway.
  const arc = ring.slice(2, 11);
  const eaves = arc.map(([x, z]) => {
    const a = Math.atan2(z - 874, x + 211);
    return [x - 8.4 * Math.cos(a), z - 8.4 * Math.sin(a)];
  });
  for (let i = 1; i < arc.length; i++) {
    const a = eaves[i - 1], b = eaves[i];
    const f = face(mass, a, b);
    const section = (t, depth) => {
      const at = (e, p, u) => e.map((v, j) => v + (p[j] - v) * u);
      return [at(a, arc[i - 1], t), at(b, arc[i], t), at(b, arc[i], depth), at(a, arc[i - 1], depth)];
    };
    block(mass, section(0, 1), 4.65, 5, silver);
    mass.loft(section(0, 1), section(0.33, 1), 5, 6.38, officeGlass[0]);
    mass.loft(section(0.33, 1), section(1, 1.03), 6.38, 9.2, lintel, { cap: true });
    const n = Math.ceil(f.length / 1.36);
    const rail = face(mass, ...section(0.33, 1).slice(0, 2));
    for (let j = 0; j < n; j++) {
      const strip = edge => edge.rect(edge.length * j / n, edge.length * j / n + 0.08, 0.06, -0.08);
      mass.loft(strip(f), strip(rail), 5, 6.38, silver, { cap: true });
    }
    f.band(0, f.length, 4.48, 4.7, 0.12, slate);
  }
}
