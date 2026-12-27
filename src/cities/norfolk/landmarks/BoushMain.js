// Boush between Plume and Waterside. The three buildings share a
// street wall, but have very different profiles when seen from the quay.
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { exchangeStone, silver, lintel, slate, recess, windows, sky, officeGlass, roofs, cornice } = FRONTAGE;

function block(mass, ring, base, top, tone, roof = roofs[1]) {
  mass.block(ring, { base, top, tone, roof, edges: false, soffit: base > 0 });
}

// The glass wraps the chamfered corners. Align spandrels across the
// change in plan and carry the pale bands around the corner lights.
function curtain(glass, f, base, pitch, floors, corner) {
  const { length: w, point, panel } = f;
  const n = Math.max(1, Math.round(w / 1.54)), bay = w / n;
  for (let i = 0; i < floors; i++) {
    const y = base + pitch * i;
    const cap = i === floors - 1, belt = i === floors - 2;
    const height = cap ? pitch : belt ? 0.98 : 0.23;
    panel(0, w, y, y + height, corner || belt || cap ? silver : windows[2], 0.035);
    for (let j = 0; j < n; j++) {
      const a = j * bay, b = a + bay;
      const tint = officeGlass[(j + Math.floor(i / 3)) % 4];
      if (!cap) {
        glass.panel(point(a + 0.044), point(b - 0.044), y + height, y + pitch - 0.07,
          officeGlass[i > 7 ? 1 : 0], 0.065, i > 11 ? sky : tint);
      } else {
        // Flush metal cassettes surrounding the recessed louvre strip.
        panel(a + 0.035, b - 0.035, y + 0.06, y + pitch - 0.08, silver, 0.072, lintel);
      }
    }
    if (!corner) panel(0, w, y, y + 0.105, silver, 0.085);
  }
}

// The taller head faces Main. Its outer glass folds around both corners
// to a pair of projecting metal jambs above the podium's stone frames.
export function mainTower(mass, formwork, glass, decks, { ring, top }) {
  const { point } = face(mass, ring[7], ring[8]);
  const p = (x, d) => point(x, -d);
  const square = (l, r, a, b) => [p(l, a), p(r, a), p(r, b), p(l, b)];
  const podium = 12.4, crown = top - 3.55, pitch = (crown - podium) / 16;
  const head = [[4.1, 0.14], [37.3, 0.14], [40.94, 3.78], [40.94, 30.4],
    [37.7, 33.64], [3.9, 33.64], [0.66, 30.4], [0.66, 3.58]].map(([x, d]) => p(x, d));
  // Narrow reveals separate the two wings. The shoulder steps back
  // behind the head and stops two storeys short of its metal crown.
  const shoulder = square(2.15, 39.45, 33.64, 59.6);
  block(mass, ring, 0, podium, lintel);
  around(mass, ring, (f, i) => {
    const { length: w, band } = f;
    if (w < 3 || i === 4) return;
    const bays = Math.max(1, Math.round(w / 13));
    const step = w / bays;
    const portal = i === 7 || i === 0;
    for (let j = 0; j < bays; j++) {
      const l = j * step, r = (j + 1) * step;
      lights(glass, f, l + 0.68, r - 0.68, 0.32, 5.12, 7, silver, j);
      for (const x of [l, r - 0.66]) band(x, x + 0.66, 0, 5.18, 0.16, lintel);
      band(l, r, 0, 0.32, 0.12, cornice);
      const frame = face(mass, f.point(l + 1.04, 0.05), f.point(r - 1.04, 0.05));
      for (let k = 0; k < 3; k++) {
        lights(glass, frame, 0, frame.length, 5.49 + k * 2.1, 7.59 + k * 2.1, 6, silver, j);
      }
      // Deep reveals with splayed heads under the projecting belt.
      for (const x of [l, r - 0.91]) {
        band(x, x + 0.91, 5.15, podium, 0.65, lintel);
        brickFace(formwork, f.point(x, 0.65), f.point(x + 0.91, 0.65),
          portal ? podium - 1.66 : podium - 0.68, exchangeStone, 5.15, { offset: x, scale: 1.5 });
        if (portal) mass.loft(f.rect(x, x + 0.91, 0.66, 0.22), f.rect(x, x + 0.91, 1.23, 0.22),
          podium - 1.66, podium - 0.58, silver, { cap: true });
      }
    }
    band(0, w, 5.12, 5.49, 0.69, silver);
    band(0, w, podium - 0.68, podium, portal ? 1.26 : 0.76, silver);
    if (portal) {
      const mid = w / 2;
      band(mid - 6.5, mid + 6.5, 4.8, 5.06, 2.55, slate);
      band(mid - 6.6, mid + 6.6, 5.06, 5.25, 2.63, silver);
    }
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
  shaft(shoulder, 14, false);
  shaft(head, 16, true);
  // The raised metal head sits over the front half only. The
  // chamfered side returns step down to the recessed roof plant.
  const penthouse = [[5, 2], [36, 2], [39.4, 5.4], [39.4, 26.8],
    [36, 30.2], [5, 30.2], [1.6, 26.8], [1.6, 5.4]].map(([x, d]) => p(x, d));
  block(mass, penthouse, crown, top, silver);
  around(mass, penthouse, ({ band, panel, length }) => {
    band(0, length, top - 0.21, top, 0.25, lintel);
    const n = Math.ceil(length / 2.2);
    for (let i = 0; i < n; i++) {
      panel(i * length / n + 0.03, (i + 1) * length / n - 0.03, crown, top - 0.23, silver, 0.06, lintel);
    }
  });
  roofSheets(decks, penthouse, top + 0.02, 0);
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

// The open decks at Plume tuck against the mirrored shoulder of the
// Main tower. Follow the step in the west wall, including the short
// return where the wider bay meets the one against the tower.
export function plumeDeck(mass, formwork, glass, decks, { ring }) {
  const first = 4.2, pitch = 2.74, roof = first + 8 * pitch;
  const north = face(mass, ring[6], ring[9]);
  const stair = face(mass, ring[4], ring[5]);
  const cast = (f, l, r, base, top, out, back) => {
    f.band(l, r, base, top, out, lintel, back);
    brickFace(formwork, f.point(l, out), f.point(r, out), top, exchangeStone, base,
      { offset: l, rise: base, scale: 1.5 });
  };

  // Recess the shaded interior well behind the open sides. Slabs turn
  // the corners continuously, with a deeper beam under the first floor.
  block(mass, north.rect(-1.6, 27, -7, -22), 0, roof - 0.34, recess);
  for (let i = 0; i <= 8; i++) {
    const y = first + i * pitch;
    block(mass, ring, y - 0.34, y, cornice);
  }
  function gallery(f, piers) {
    const w = f.length;
    for (let i = 0; i <= 8; i++) {
      const y = first + pitch * i;
      const h = y + (i === 8 ? 1.14 : 0.93);
      cast(f, 0, w, y - (i ? 0.29 : 0.72), h, 0.055, -0.37);
      f.band(0, w, h, h + 0.086, 0.09, silver, -0.4);
      // The recessed downstand gives the slots a dark upper reveal.
      f.band(0, w, y - 0.61, y - 0.34, -0.92, recess, -1.24);
    }
    for (const [l, r] of piers) {
      cast(f, l, r, 0, roof + 1.24, 0.115, -1.02);
      f.band(l, r, 0, 0.38, 0.14, cornice, -0.05);
    }
  }
  const west = face(mass, ring[3], ring[4]);
  const inner = face(mass, ring[0], ring[2]);
  gallery(inner, [[0, 0.72]]);
  gallery(face(mass, ring[2], ring[3]), [[0, 0.98]]);
  gallery(west, [[0, 0.58], [8.48, 9.14]]);
  gallery(north, [[0, 0.68], [8.48, 9.14], [15.35, 16.01], [24.11, 24.77], [27.58, north.length]]);
  gallery(face(mass, ring[5], ring[6]), []);
  gallery(face(mass, ring[9], ring[10]), [[0, 0.62]]);
  gallery(face(mass, ring[10], ring[11]), [[4.31, 4.98]]);
  gallery(face(mass, ring[11], ring[12]), [[8.78, 9.42], [17.7, 18.4]]);

  // Two independent drive portals on either side of a glazed bay.
  // Their axes are the two service ways on the surveyed frontage.
  for (const [a, b] of [[0.68, 8.48], [16.01, 24.11]]) {
    const f = face(mass, north.point(a, -0.35), north.point(b, -0.35));
    for (const x of [0, f.length - 0.24]) {
      f.band(x, x + 0.24, 0, 3.48, 0.06, slate, -6.85);
      f.band(x - 0.12, x + 0.36, 0, 0.21, 0.09, cornice, -6.85);
    }
    f.band(0, f.length, 3.02, 3.5, 0.12, slate, -6.85);
    f.band(0, f.length, 3.03, 3.18, 0.63, silver, 0.11);
  }
  for (const [f, l, r] of [[north, 9.14, 15.35], [north, 24.77, 27.58],
    [west, 0.58, 8.48], [inner, 0.72, inner.length]]) {
    const reveal = face(mass, f.point(l, -0.48), f.point(r, -0.48));
    reveal.band(0, r - l, 0, 3.5, 0, slate, -0.35);
    lights(glass, reveal, 0, r - l, 0.32, 3.36, Math.round((r - l) / 1.35), silver);
    cast(f, l, r, 0, 0.32, 0.03, -0.54);
  }
  // Screen alternating bays on Plume. Leave the deck slots visible
  // behind the blades instead of sealing the return with a back wall.
  for (const [l, r] of [[0.68, 8.48], [16.01, 24.11]]) {
    for (let j = 1; j < 15; j++) {
      const x = l + j * (r - l) / 15;
      north.band(x - 0.055, x + 0.055, first - 0.36, roof + 0.95, 0.23, silver, 0.05);
    }
  }
  roofSheets(decks, ring, roof + 0.02, 6);
  // Tall corner stair with paired piers on both streets. The solid
  // side returns close off the formerly exposed ends of the plates.
  const core = stair.rect(0, stair.length, 0.16, -4.67);
  const cap = roof + 2.68;
  block(mass, core, 0, cap, slate);
  around(mass, core, (f, i) => {
    const w = f.length;
    if (i === 0 || i === 3) {
      const jamb = (w - 1.96) / 2;
      for (const x of [0, w - jamb]) cast(f, x, x + jamb, 0, cap, 0.125, -0.22);
      for (let j = 0; j <= 9; j++) {
        const y = j ? first + (j - 1) * pitch : 0;
        const end = j ? y + pitch : first;
        lights(glass, f, jamb, w - jamb, y + 0.18, end - 0.47, 2, silver, j);
        cast(f, jamb, w - jamb, end - 0.47, end, 0.08, -0.04);
      }
    } else cast(f, 0, w, roof, cap, 0.06, -0.1);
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

export function tradeCenter(mass, glass, decks, { ring, top }) {
  block(mass, ring, 0, 5.4, recess);
  around(mass, ring, f => {
    const { length: w, band } = f;
    const n = Math.max(1, Math.round(w / 5));
    for (let j = 0; j < n; j++) {
      const a = j * w / n, b = (j + 1) * w / n;
      band(a, a + 0.56, 0, 5.4, 0.16, cornice);
      lights(glass, f, a + 0.59, b, 0.27, 5.18, Math.ceil((b - a) / 1.6), silver, j);
    }
    band(0, w, 0, 0.24, 0.12, cornice);
  });

  const high = ring.map(([x, z], i) => {
    if (i === 12 || i === 13) return [x, z - 6.6];
    return [x, z];
  });
  const limits = [-284, -284, -278, -271, -264, -257, -250, -243];
  const h = (top - 5.4) / limits.length;
  for (const [i, limit] of limits.entries()) {
    const y = 5.4 + i * h;
    const plan = terrace(i < 2 ? ring : high, limit);
    block(mass, plan, y, y + h, lintel, roofs[3]);
    around(mass, plan, f => {
      const { length: w, point, band } = f;
      const count = Math.max(1, Math.round(w / 1.64));
      const end = y + h - 0.21;
      for (let j = 0; j < count; j++) {
        const l = j * w / count, r = (j + 1) * w / count;
        glass.panel(point(l + 0.032), point(r - 0.032), y + 1.31, end,
          slate, 0.052, windows[(j + i) % 4]);
      }
      band(0, w, y, y + 0.14, 0.17, silver);
      // Sloping glazed brows over the exposed terrace heads.
      if (i >= 2 && Math.abs(point(0)[0] - limit) < 0.01 && Math.abs(point(w)[0] - limit) < 0.01) {
        mass.loft(f.rect(0, w, 1.28, 0), f.rect(0, w, 0.16, 0), end, y + h + 0.52, officeGlass[0], { cap: true });
        for (let j = 0; j <= count; j++) {
          const x = j * w / count;
          mass.loft(f.rect(x, x + 0.07, 1.32, 0), f.rect(x, x + 0.07, 0.2, 0),
            end, y + h + 0.55, silver, { cap: true });
        }
      }
    });
    if (i > 0) roofSheets(decks, plan, y + h + 0.018, 0);
  }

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
  const plant = [[-220, 912], [-190, 915], [-191, 933], [-222, 930]];
  block(mass, plant, top, top + 2.9, silver);
  roofSheets(decks, plant, top + 2.93, 0);
}
