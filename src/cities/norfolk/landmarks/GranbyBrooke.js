import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
import { doors, fanlight } from './NorthTrim.js';
import { roofSheets } from './parts.js';

const { masonry, lintel, cornice, precast, slate, bronze, roofs, silver,
  wainwrightBrick, awnings, windows, paint } = FRONTAGE;

// The four west frontages between Brooke and City Hall, in walking order.
// Keep the mapped party walls. Cut the display bays back into the plan so
// the piers, thresholds and returns all lie behind the public walk.
export function granbyBrooke(site, { id, ring }, glass, decks) {
  switch (id) {
    case 408624568: shops(site, ring, glass, decks, 'corner'); break;
    case 408624569: shops(site, ring, glass, decks, 'ribbon'); break;
    case 408624571: shops(site, ring, glass, decks, 'brick'); break;
    case 408624572: royster(site, ring, glass, decks); break;
    default: return false;
  }
  return true;
}

function arcade(mass, ring, glass, spans, top, tone, frame) {
  const base = [];
  around(mass, ring, (f, i) => {
    base.push(ring[i]);
    const count = spans[i];
    if (!count) return;
    const pitch = (f.length - 1) / count;
    for (let j = 0; j < count; j++) {
      const l = 0.76 + j * pitch, r = l + pitch - 0.52;
      const entry = j === Math.floor(count / 2);
      const depth = entry ? -0.72 : -0.32;
      const a = f.point(l, depth), b = f.point(r, depth);
      base.push(f.point(l), a, b, f.point(r));
      const bay = face(mass, a, b);
      lights(glass, bay, 0, r - l, entry ? 0.03 : 0.42, 2.68, entry ? 4 : 3, frame, j);
      lights(glass, bay, 0, r - l, 2.68, top, 4, frame, j + 1);
      if (entry) doors(bay, (r - l) / 2, (r - l) / 4, frame, 2.61);
      else bay.band(0, r - l, 0, 0.43, 0.17, slate);
      bay.band(0, r - l, 2.61, 2.75, 0.14, frame);
    }
    f.band(0, f.length, top, top + 0.16, 0.21, cornice, -0.78);
  });
  mass.block(base, { top, tone, edges: false });
}

function parapet(mass, ring, decks, top) {
  roofSheets(decks, ring, top + 0.025, 0);
  around(mass, ring, f => {
    f.band(0, f.length, top, top + 0.47, 0, precast, -0.31);
    f.band(0, f.length, top + 0.47, top + 0.58, 0.07, cornice, -0.36);
  });
}

// Only the upper half is solid. Keep the door and sash below open.
function archHead(mass, f, x, y, radius, depth, tone, steps = 10) {
  const section = a => {
    const r = Math.max(0.004, radius * Math.cos(a));
    return f.rect(x - r, x + r, depth, 0);
  };
  for (let i = 0; i < steps; i++) {
    const a = i * Math.PI / (2 * steps), b = (i + 1) * Math.PI / (2 * steps);
    mass.loft(section(a), section(b), y + radius * Math.sin(a), y + radius * Math.sin(b), tone);
  }
}

// Fit the two outer edges of a projecting course to the same mitre,
// including the obtuse City Hall corner and the re-entrant light court.
function mitres(ring) {
  const angles = ring.map(([x, z], i) => {
    const [u, v] = ring[(i + 1) % ring.length];
    return Math.atan2(v - z, u - x);
  });
  return angles.map((a, i) => Math.tan((a - angles.at(i - 1)) / 2));
}

function brookeAwning(mass, ring) {
  // Bridge the shallow step in the Brooke wall with one fabric slope.
  const edges = [ring[2], ring[5], ring[6]];
  const joints = mitres(edges);
  for (let i = 0; i < 2; i++) {
    const f = face(mass, edges[i], edges[i + 1]);
    const section = (d, back) => [
      f.point(i ? -joints[1] * d : 0, d), f.point(f.length + (i ? 0 : joints[1] * d), d),
      f.point(f.length + (i ? 0 : joints[1] * back), back), f.point(i ? -joints[1] * back : 0, back),
    ];
    mass.block(section(1.76, 1.66), { base: 2.87, top: 3.06, tone: awnings[2], edges: false });
    mass.loft(section(1.76, -0.76), section(0.23, -0.76), 3.06, 4.16, awnings[2], { cap: true, soffit: true });
  }
}

function shops({ mass, brick, formwork }, ring, glass, decks, style) {
  const corner = style === 'corner', ribbon = style === 'ribbon';
  const top = corner ? 13.42 : ribbon ? 11.65 : 15.84;
  const tone = corner ? precast : ribbon ? paint[0] : masonry[0];
  const spans = corner ? { 2: 7, 5: 3 } : { 0: ribbon ? 5 : 2 };
  arcade(mass, ring, glass, spans, 3.82, corner ? paint[0] : tone, ribbon ? silver : bronze);
  mass.block(ring, { base: 3.82, top, tone, roof: roofs[1], soffit: true, edges: false });
  parapet(mass, ring, decks, top);
  if (corner) brookeAwning(mass, ring);
  around(mass, ring, (f, i) => {
    const w = f.length;
    if (w < 2) return;
    const rear = i === (corner ? 1 : ribbon ? 2 : 4);
    const base = rear ? 0 : spans[i] ? 4 : 11.7;
    if (top > base) brickFace(corner || ribbon ? formwork : brick, ring[i], f.point(w), top, tone, base);
    if (rear) {
      const n = Math.floor(w / 3.5);
      for (let j = 0; j < n; j++) {
        for (let y = 1; y < top - 2.5; y += 3.8) sash(glass, f, (j + 0.5) * w / n, 1.3, y, y + 2, j);
      }
    }
    if (corner && i === 4) {
      lights(glass, f, 0.22, w - 0.22, 0.4, 2.83, 2, bronze);
      for (const y of [5.05, 8.89]) {
        sash(glass, f, w / 2, 1.17, y, y + 2.42, 1);
        f.band(0.43, w - 0.43, y - 0.19, y, 0.29, lintel);
        f.band(0.48, w - 0.48, y + 2.49, y + 2.69, 0.22, lintel);
      }
      f.band(0, w + 0.3, 4.24, 4.51, 0.33, lintel);
      f.band(0, w + 0.71, top - 0.49, top - 0.17, 0.72, bronze);
      f.band(0, w + 0.78, top - 0.17, top, 0.79, precast);
    }
    if (!spans[i]) return;
    if (ribbon) {
      for (const y of [4.72, 8.14]) {
        lights(glass, f, 0.47, w - 0.47, y, y + 2.52, 20, slate);
        f.band(0.38, w - 0.38, y + 1.86, y + 1.96, 0.13, silver);
        f.band(0.22, w - 0.22, y - 0.19, y, 0.37, silver);
        f.band(0.22, w - 0.22, y + 2.52, y + 2.74, 0.48, paint[0]);
      }
      for (let j = 0; j <= 10; j++) {
        const x = 0.47 + j * (w - 0.94) / 10;
        f.band(x - 0.08, x + 0.08, 4.38, 11.1, 0.22, silver);
      }
      f.band(0, w, 3.32, 3.63, 1.65, slate, -0.74);
      f.band(0, w, 3.63, 3.75, 1.69, silver);
      return;
    }
    // Four tall, individually framed sashes over the narrow storefront.
    // The stone shop surround sits below three brick storeys.
    if (!corner) {
      f.band(0, w, 3.82, 4.38, 0.27, paint[0], -0.74);
      for (const u of [0.4, w - 0.4]) f.band(u - 0.38, u + 0.38, 0, 3.82, 0.09, paint[0]);
      for (let row = 0; row < 3; row++) {
        const y = 4.86 + row * 3.46;
        for (let k = 0; k < 4; k++) {
          const x = 0.36 + (k + 0.5) * (w - 0.72) / 4;
          sash(glass, f, x, 1.22, y, y + 2.47, k + row);
          f.band(x - 0.72, x + 0.72, y - 0.14, y, 0.23, lintel);
          f.band(x - 0.69, x + 0.69, y + 2.55, y + 2.8, 0.14, masonry[1]);
        }
      }
      f.band(0, w, 14.79, 15.04, 0.34, lintel);
      f.band(0, w, 15.04, 15.55, 0.42, bronze);
      f.band(0, w, 15.55, top, 0.65, cornice);
      return;
    }
    for (let k = 0; k < 15; k++) {
      const width = k % 2 ? 0.52 : 0.82;
      for (const x of [0, w - width]) f.band(x, x + width, 4.35 + k * 0.53, 4.84 + k * 0.53, 0.16, lintel);
    }
    const n = i === 5 ? 5 : 11;
    const pitch = (w - 1.8) / n;
    for (let j = 0; j < n; j++) {
      const x = w / 2 + (j - (n - 1) / 2) * pitch;
      for (let row = 0; row < 2; row++) {
        const sill = 5.05 + row * 3.84;
        const arch = !row;
        const head = sill + (arch ? 2.05 : 2.42);
        for (const offset of [-0.61, 0.61]) {
          const t = x + offset;
          if (arch) {
            archHead(mass, f, t, head, 0.6, 0.135, lintel);
            archHead(mass, f, t, head, 0.47, 0.154, windows[1]);
            fanlight(mass, f, t, head, 0.46, bronze);
          } else f.band(t - 0.69, t + 0.69, head + 0.07, head + 0.27, 0.22, lintel);
          sash(glass, f, t, 0.94, sill, head, j + row);
        }
        const half = 1.26;
        f.band(x - half, x + half, sill - 0.19, sill, 0.29, lintel);
      }
      f.band(x - 0.16, x + 0.16, top - 1.05, top - 0.45, 0.53, bronze);
    }
    f.band(0, w, 4.24, 4.51, 0.33, lintel);
    f.band(0, w, top - 1.21, top - 1.04, 0.31, cornice);
    f.band(0, w, top - 0.49, top - 0.17, 0.72, bronze);
    f.band(0, w, top - 0.17, top, 0.79, precast);
  });
}

// The Granby and City Hall elevations share one tall glazed base.
// Lay the piers on the same axes as the paired sashes and attic bays.
// Recess the entire display wall, including the returns at each door.
function towerBase(mass, ring, fronts, glass, height) {
  const foot = [];
  around(mass, ring, (f, i) => {
    foot.push(ring[i]);
    if (!fronts[i]) return;
    const pitch = (f.length - 1.2) / fronts[i];
    for (let j = 0; j < fronts[i]; j++) {
      const door = i === 2 && j === 1;
      const l = 0.6 + j * pitch + 0.42, r = l + pitch - 0.84;
      const d = door ? -1.24 : -0.52;
      const a = f.point(l, d), b = f.point(r, d);
      foot.push(f.point(l), a, b, f.point(r));
      const bay = face(mass, a, b), w = bay.length;
      lights(glass, bay, 0, w, door ? 0.03 : 0.41, 3.25, 4, bronze, j);
      lights(glass, bay, 0, w, 3.64, height, 3, bronze, j + 2);
      bay.band(0, w, 3.24, 3.66, 0.19, bronze);
      // Deep bronze jambs frame the clear lights and the top transom.
      for (let k = 0; k <= 3; k++) {
        const u = 0.07 + k * (w - 0.14) / 3;
        bay.band(u - 0.07, u + 0.07, 3.64, height, 0.2, bronze);
      }
      for (const u of [0, w - 0.14]) bay.band(u, u + 0.14, 0, 3.24, 0.22, bronze);
      if (door) doors(bay, w / 2, w / 4, bronze, 3.14);
      else bay.band(0, w, 0, 0.41, 0.18, slate);
      // The stone paving runs all the way back to the door sill.
      f.band(l, r, 0, 0.024, 0, cornice, d);
    }
    for (let j = 0; j <= fronts[i]; j++) {
      const u = 0.6 + j * pitch;
      f.band(u - 0.52, u + 0.52, 0, 0.42, 0.1, cornice, -0.18);
      f.band(u - 0.4, u + 0.4, 0.42, height - 0.35, 0.08, lintel, -0.18);
      mass.loft(f.rect(u - 0.4, u + 0.4, 0.08, -0.18),
        f.rect(u - 0.6, u + 0.6, 0.35, -0.22), height - 0.35, height, precast);
    }
  });
  mass.block(foot, { top: height, tone: precast, edges: false });
}

// A tall bronze screen spans both stories between the pale piers.
// Carry the intermediate floor in a recessed band between the lights.
function atticBay(glass, f, frame, x, pitch, attic) {
  const half = (pitch - 1.24) / 2;
  const panes = pitch > 4 ? 3 : 2;
  const l = x - half, r = x + half;
  f.band(l, r, attic + 0.37, attic + 7.15, 0.09, bronze);
  for (const y of [attic + 0.57, attic + 4.13]) {
    lights(glass, frame, l + 0.1, r - 0.1, y, y + 2.77, panes, bronze);
    f.band(l, r, y + 1.93, y + 2.03, 0.23, bronze, 0.09);
  }
  for (let k = 1; k < panes; k++) {
    const u = l + 0.1 + (r - l - 0.2) * k / panes;
    f.band(u - 0.056, u + 0.056, attic + 0.44, attic + 7.08, 0.24, bronze, 0.09);
  }
  f.band(l, r, attic + 3.47, attic + 3.62, 0.28, bronze, 0.09);
  f.band(l, r, attic + 6.98, attic + 7.22, 0.51, precast, 0.08);
}

// Royster. Preserve the splayed City Hall wall and pull a light court
// into the upper shaft above the neighbouring shop roofs. The two tall
// attic levels sit together behind the projecting terra-cotta order.
function royster({ mass, brick, formwork }, ring, glass, decks) {
  const base = 5.48, belt = 9.35, court = 17.05, attic = 38.55, top = 47.8;
  const fronts = { 2: 3, 3: 9, 4: 5 };
  towerBase(mass, ring, fronts, glass, base);
  mass.block(ring, { base, top: belt, tone: lintel, soffit: true, edges: false });
  mass.block(ring, { base: belt, top: court, tone: wainwrightBrick, roof: roofs[1], edges: false });
  const [a, b, ...rest] = ring;
  const cut = [a, b, [b[0], 653.7], [a[0], 653.7]];
  const shaft = [cut[2], b, ...rest, a, cut[3]];
  roofSheets(decks, cut, court + 0.026, 0);
  mass.block(shaft, { base: court, top: attic, tone: wainwrightBrick, edges: false });
  mass.block(shaft, { base: attic, top, tone: paint[0], edges: false, roof: roofs[1] });
  parapet(mass, shaft, decks, top);
  // Lift the stepped roof enclosure behind the broad white cornice.
  // Keep the west edge clear of the light court.
  const roof = face(mass, ring[2], ring[3]);
  const upper = roof.rect(2.8, 14.36, -4.44, -12.46);
  roof.band(1.85, 15.18, top, top + 1.92, -2.84, wainwrightBrick, -13.27);
  roof.band(1.71, 15.32, top + 1.92, top + 2.16, -2.7, lintel, -13.41);
  mass.block(upper, { base: top + 2.16, top: top + 3.86, tone: roofs[1], edges: false });
  roofSheets(decks, upper, top + 3.89, 0);
  for (let i = 0; i < 3; i++) {
    const x = 2.48 + i * 1.44;
    roof.band(x, x + 0.24, top + 0.76, top + 2.53, -2.38, precast, -3.32);
  }

  const joints = mitres(shaft);
  around(mass, shaft, (f, i) => {
    const w = f.length, n = fronts[i] || Math.floor(w / 3.2);
    const pitch = (w - 1.2) / n;
    const reveal = i === 0 || i >= 6;
    const frame = face(mass, f.point(0, 0.1), f.point(w, 0.1));
    brickFace(brick, shaft[i], f.point(w), attic, wainwrightBrick, fronts[i] ? belt : court);
    if (fronts[i]) {
      brickFace(formwork, shaft[i], f.point(w), belt, lintel, base, { rise: base });
      f.band(0, w, base, base + 0.35, 0.44, precast);
      f.band(0, w, base + 0.35, base + 0.88, 0.19, cornice);
      f.band(0, w, 8.89, belt, 0.48, lintel);
    }
    for (let j = 0; j < n; j++) {
      const x = 0.6 + (j + 0.5) * pitch;
      const pair = pitch > 3.68;
      const width = pair ? Math.min(1.32, pitch * 0.27) : 1.28;
      const spacing = Math.min(0.93, pitch * 0.2);
      // Single dark sash frames with a horizontal meeting rail. The
      // tight pairs on Granby leave broad, uninterrupted brick piers.
      for (let row = fronts[i] ? -1 : 2; row < 8; row++) {
        const sill = row < 0 ? 6.62 : 10.14 + row * 3.65;
        const head = sill + (row < 0 ? 2.05 : 2.18);
        for (const dx of pair ? [-spacing, spacing] : [0]) {
          const l = x + dx - width / 2, r = l + width;
          lights(glass, f, l, r, sill, head, 1, bronze, j + row + 1);
          f.band(l, r, sill + 1.03, sill + 1.12, 0.12, bronze, 0.04);
          f.band(l - 0.06, r + 0.06, sill - 0.11, sill, 0.18, precast);
        }
      }
      atticBay(glass, f, frame, x, pitch, attic);
    }
    if (!reveal) {
      for (let j = 0; j <= n; j++) {
        const x = 0.6 + j * pitch;
        // Flared brackets carry the overhang across the deep screens.
        f.band(x - 0.48, x + 0.48, attic + 0.1, 45.79, 0.55, lintel);
        mass.loft(f.rect(x - 0.25, x + 0.25, 0.57, 0.25),
          f.rect(x - 0.52, x + 0.52, 0.98, 0.25), 44.35, 45.79, precast);
        f.band(x - 0.59, x + 0.59, 45.79, 46.27, 1.04, paint[0]);
        f.band(x - 0.35, x + 0.35, 46.27, 46.91, 0.94, lintel);
      }
    }
    const course = (base, high, d, tone) => {
      const outline = [f.point(-d * joints[i], d), f.point(w + d * joints[(i + 1) % shaft.length], d),
        f.point(w), f.point(0)];
      mass.block(outline, { base, top: high, tone, soffit: true, edges: false });
    };
    course(attic - 0.36, attic, 0.42, precast);
    course(attic, attic + 0.19, 0.55, lintel);
    course(46.83, 47.09, 0.84, cornice);
    course(47.09, 47.52, 1.16, paint[0]);
    course(47.52, top, 1.31, lintel);
  });
}
