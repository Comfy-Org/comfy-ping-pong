import { brickPanel, roofSheets } from './parts.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face } from './StreetFront.js';
import { tube } from './NauticusSteel.js';
import { edgeFrame } from './Frontage.js';

const { masonry, lintel, cornice, precast, slate, silver, roofs, windows, sky, recess } = FRONTAGE;
const pitch = 3.26;
const cornerPier = 1.1, porchStart = 4.37, rowInset = 0.72;

// Low paired service banks on the centre line, set well back from
// the street so the gables still define the skyline from below.
function serviceBank({ band }, x, y) {
  band(x - 2.68, x + 2.68, y, y + 0.14, -5.7, slate, -8.44);
  for (const t of [x - 1.23, x + 1.23]) {
    band(t - 1.08, t + 1.08, y + 0.14, y + 0.84, -5.98, roofs[2], -8.16);
    band(t - 1, t + 1, y + 0.84, y + 0.98, -6.06, recess, -8.08);
    band(t - 1.06, t + 1.06, y + 0.98, y + 1.08, -6, silver, -8.14);
  }
}

// The entrance pairs sit under the first porch. Return both ends
// of each brushed pull to a bronze plate and slope the sill to the
// existing path. Only the boulevard and Bute bays have deep reveals.
function porchEntry(mass, { point, rect, band }, x, width, y, out, depth) {
  const sill = d => rect(x - width / 2, x + width / 2, d, out);
  mass.loft(sill(out + depth + 0.18), sill(out + 0.15), 0, y, precast, { cap: true });
  for (const sign of [-1, 1]) {
    const u = x + sign * 0.125, centre = x + sign * width / 4;
    band(centre - width / 4 + 0.052, centre + width / 4 - 0.052,
      y + 0.034, y + 0.137, out + 0.143, silver, out + 0.092);
    band(u - 0.039, u + 0.039, 0.86, 1.52, out + 0.119, FRONTAGE.bronze, out + 0.069);
    const grip = point(u, out + 0.19);
    for (const h of [0.939, 1.441]) {
      tube(mass, point(u, out + 0.118), h, grip, h, 0.022, silver, 0.016);
    }
    tube(mass, grip, 0.898, grip, 1.482, 0.018, silver);
  }
}

// Paired sashes with white frames, a line of small upper lights and
// a deep brick head. Reuse the downtown reflective glass batch.
function opening(glass, { panel, point, band }, x, w, y, h, panes, seed, out = 0, depth = 0, brick) {
  const l = x - w / 2, r = x + w / 2, head = y + h;
  panel(l - 0.045, r + 0.045, y - 0.04, head + 0.05, recess, out + 0.032);
  panel(l, r, y, head, lintel, out + 0.054);
  // Leave gaps for the white rails in the backing panel. Thin strips
  // over the glass disappear where the street bends away from view.
  const rail = y + (y < 0.15 ? 0.58 : h * 0.51);
  const rows = h > 1.5
    ? [[y + 0.075, rail], [rail + 0.055, head - 0.47], [head - 0.41, head - 0.075]]
    : [[y + 0.075, head - 0.47], [head - 0.41, head - 0.075]];
  for (let i = 0; i < panes; i++) {
    const a = point(l + i * w / panes + 0.052), b = point(l + (i + 1) * w / panes - 0.052);
    const tint = windows[(seed + i) % 3], light = (seed + i) % 13 ? sky : silver;
    for (const [bottom, top] of rows) {
      glass.panel(a, b, bottom, top, tint, out + 0.078, top === head - 0.075 ? light : windows[(seed + i + 1) % 4]);
    }
  }
  if (brick) {
    // A recessed white frame against a darker brick head. At the
    // paired doors the transom spans both leaves, above a flush sill.
    const door = h > 2;
    const frame = out + 0.135;
    for (const t of [l, r]) panel(t - 0.035, t + 0.035, y, head, lintel, frame);
    panel(l + 0.035, r - 0.035, head - 0.074, head, lintel, frame);
    if (door) {
      for (const u of [x - w / 4, x + w / 4]) {
        panel(u - 0.017, u + 0.017, y + 0.12, head - 0.07, lintel, out + 0.096);
      }
      band(x - 0.048, x + 0.048, y, head - 0.42, frame, lintel, out);
      band(l, r, y, y + 0.16, frame, lintel, out);
      band(l, r, head - 0.49, head - 0.4, frame, lintel, out);
    }
    band(l - 0.055, r + 0.055, head, head + 0.23, out + depth + 0.055, brick, out);
    if (!door) band(l - 0.08, r + 0.08, y - 0.1, y, out + depth + 0.1, masonry[2], out);
    return;
  }
  band(l - 0.06, r + 0.06, head, head + 0.21, out + depth + 0.118, depth ? masonry[3] : precast, out);
  if (y > 0.15) band(l - 0.09, r + 0.09, y - 0.105, y, out + depth + 0.124, cornice, out);
}

function guardRail({ band }, x, y) {
  for (const h of [0.16, 1.05]) band(x - 1.14, x + 1.14, y + h, y + h + 0.07, 0.32, lintel, 0.22);
  for (let j = -7; j <= 7; j++) {
    const u = x + j * 0.155;
    band(u - 0.022, u + 0.022, y + 0.2, y + 1.06, 0.29, lintel, 0.24);
  }
  for (const u of [x - 1.1, x + 1.1]) band(u - 0.04, u + 0.04, y + 0.16, y + 1.12, 0.32, lintel);
}

// The two ends facing the Bute crossing have deep window reveals.
// Keep the corner piers and the wider sash bay on the surveyed line,
// cutting the narrower French window stack back into the roof plan.
function endBay(mass, bricks, glass, a, b, top, { reverse, gold }) {
  const { point, length: w } = edgeFrame(a, b);
  const split = w * (reverse ? 0.44 : 0.56);
  const l = reverse ? 0.53 : split, r = reverse ? split : w - 0.53;
  const depth = 0.64;
  const line = [a, point(l), point(l, -depth), point(r, -depth), point(r), b];
  const outline = [];
  around(mass, line, (f, i) => {
    if (i === line.length - 1) return;
    const { length, band, point } = f;
    const wide = i === (reverse ? 4 : 0);
    const raised = wide || i === (reverse ? 3 : 1);
    const tone = raised && gold ? masonry[3] : masonry[0];
    const cap = raised ? top + 0.59 : top;
    band(0, length, top - 0.56, cap - 0.12, 0, tone, -0.42);
    if (wide || i === 2) {
      outline.push(...rowBays(mass, bricks, glass, f, cap - 0.12, tone, { guard: !wide }));
    } else {
      outline.push(point(0));
      brickFace(bricks, point(0), point(length), cap - 0.12, tone, 0, { scale: 0.98 });
    }
    band(0, length, 0, 0.49, 0.065, masonry[2]);
    band(-0.03, length + 0.03, cap - 0.12, cap, 0.13, precast, -0.38);
    band(0, length, top - 0.79, top - 0.62, 0.093, gold && raised ? masonry[1] : masonry[3]);
    if (!wide) return;
    // A continuous pale spandrel joins the lower two triplets.
    const x = length / 2;
    band(x - 1.39, x + 1.39, 2.65, pitch + 0.84, 0.069, precast);
    for (const t of [-1, 0, 1]) {
      const u = x + t * 0.92;
      f.panel(u - 0.4, u + 0.4, 2.92, pitch + 0.67, lintel, 0.081);
    }
    band(0, length, cap - 0.48, cap - 0.28, 0.105, tone);
    if (gold) crown(mass, f, x, x - 0.26, cap, tone, true, bricks);
  });
  return outline;
}

// The boulevard row is straight on the map. Pull the red brick back
// between the two stacked porches and the wider buff centre bays. Keep
// both entrances on the mapped wall, opposite their short garden paths.
function boulevardRow(mass, bricks, glass, { ring, top }) {
  const { point, length } = edgeFrame(ring[19], ring[0]);
  const centre = length / 2;
  const bays = [[0, cornerPier], [porchStart, 8.49], [centre - 3.92, centre + 3.92],
    [25.84, 29.96], [length - cornerPier, length]];
  const front = [];
  for (const [a, b] of bays) {
    if (a) front.push(point(a, -rowInset));
    front.push(point(a), point(b));
    if (b < length) front.push(point(b, -rowInset));
  }
  const outline = [];
  around(mass, front, (f, i) => {
    if (i === front.length - 1) return;
    const { length: w, point, band } = f;
    const door = i === 4 || i === 12, gold = i >= 7 && i <= 9;
    const tone = gold ? masonry[3] : masonry[0];
    const x = w / 2;
    band(0, w, top - 0.56, top - 0.13, 0, tone, -0.42);
    if (door) {
      for (const l of [0, w - 0.99]) band(l, l + 0.99, 0, 0.49, 0.055, masonry[2], -0.05);
      for (const k of [1, 2]) porch(mass, f, x, 2.94, k * pitch + 0.035, { stacked: k === 1, street: true });
    } else band(0, w, 0, 0.49, 0.055, masonry[2], -0.05);
    band(0, w, top - 0.77, top - 0.6, 0.084, gold ? masonry[1] : masonry[3], -0.06);
    if (w < 2) {
      outline.push(point(0));
      brickFace(bricks, point(0), point(w), top - 0.13, tone, 0, { scale: 0.98 });
    } else {
      outline.push(...rowBays(mass, bricks, glass, f, top - 0.13, tone, {
        door: door ? x : undefined, guard: i === 2 || i === 14, count: gold ? 2 : 1,
      }));
    }
    if (door || (gold && w > 2)) {
      const cap = top + (door ? 0.39 : 0.68);
      band(0, w, top - 0.13, cap, 0, tone, -0.51);
      brickFace(bricks, point(0), point(w), cap, tone, top - 0.13, { scale: 0.98, rise: top - 0.13, offset: -w });
      if (door) gardenGable(mass, bricks, f, cap, tone);
      else band(-0.035, w + 0.035, cap, cap + 0.12, 0.105, lintel, -0.56);
      for (const l of [0, w - 0.33]) {
        band(l, l + 0.33, 0.49, top - 0.77, 0.098, tone);
        brickFace(bricks, point(l, 0.098), point(l + 0.33, 0.098), top - 0.77, tone, 0.49,
          { scale: 0.98, rise: 0.49 });
      }
    } else band(-0.035, w + 0.035, top - 0.13, top, 0.105, cornice, -0.42);
  });
  return outline;
}

// Thin suspended metal trays wrap the chamfer. Keep the diagonal
// tie rods entirely above the clear height of the entrance.
function awning(mass, { length: w, band, rect }, front) {
  const reach = front ? 2.16 : 1.53, bays = front ? 1 : 4;
  const spacing = front ? 12 : 8, ribs = bays * spacing;
  band(0.38, w - 0.38, 3.65, 3.76, reach, silver);
  band(0.36, w - 0.36, 3.64, 3.84, reach + 0.03, silver, reach - 0.1);
  band(0.36, w - 0.36, 3.615, 3.65, reach, slate, reach - 0.12);
  for (const l of [0.36, w - 0.44]) band(l, l + 0.08, 3.64, 3.84, reach, silver);
  for (let i = 0; i <= ribs; i++) {
    const x = 0.46 + (w - 0.92) * i / ribs;
    band(x - 0.034, x + 0.034, 3.565, 3.66, reach, cornice);
    if (front && i % 4 === 2) {
      band(x - 0.126, x + 0.126, 3.51, 3.58, 1.35, slate, 1.1);
      band(x - 0.09, x + 0.09, 3.49, 3.51, 1.31, lintel, 1.14);
    }
    if (i % spacing) continue;
    const section = d => rect(x - 0.027, x + 0.027, d + 0.05, d - 0.05);
    mass.loft(section(reach - 0.18), section(0.06), 3.76, 4.79, silver, { cap: true });
    band(x - 0.075, x + 0.075, 4.69, 4.86, 0.14, slate);
  }
}

// Turn the running bond upright over the openings and below the roof cap.
function soldiers(bricks, { point }, l, r, y, tone) {
  const skin = brickPanel(r - l, 0.23, tone);
  const { uv } = skin.attributes;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getY(k) / 2, uv.getX(k) * 2);
  const [px, pz] = point((l + r) / 2, 0.065), [a, b] = point(l), [u, v] = point(r);
  bricks.add(skin, px, y + 0.115, pz, Math.atan2(v - b, a - u));
}

// The clerestory and the apartment ends above it have the same deep
// brick reveals. Keep the glass on the inner face and turn the piers
// and spandrels back to it. Continue the bond across the cut panels.
const reveal = 0.31;
function recessedBays(mass, bricks, glass, f, count, width, base, top, rows, profile) {
  const tone = profile?.tone ?? masonry[0];
  const { length: w, point, band } = f;
  const step = w / count;
  const bond = (l, r, low, high) => brickFace(bricks, point(l), point(r), high, tone, low,
    { offset: -r, rise: low, scale: 0.98 });
  const wall = (l, r, low, high) => {
    band(l, r, low, high, 0, tone, -reveal);
    bond(l, r, low, high);
  };
  const line = [point(0)];
  let left = 0;
  for (let j = 0; j < count; j++) {
    const x = profile?.centre ?? (j + 0.5) * step, l = x - width / 2, r = x + width / 2;
    bond(left, l, base, top);
    line.push(point(l), point(l, -reveal), point(r, -reveal), point(r));
    const inset = face(mass, point(l, -reveal), point(r, -reveal));
    let y = base;
    for (const [sill, head, panes] of rows) {
      wall(l, r, y, sill);
      if (profile?.glaze) profile.glaze(glass, inset, width, sill, head, panes, j);
      else opening(glass, inset, width / 2, width, sill, head - sill, panes, j, 0, reveal, profile?.header);
      if (profile?.centre && sill < 0.15) porchEntry(mass, inset, width / 2, width, sill, 0, reveal);
      if (profile) {
        soldiers(bricks, f, l - 0.055, r + 0.055, head, profile.header);
        for (const [a, b] of [[point(l), point(l, -reveal)], [point(r, -reveal), point(r)]]) {
          brickFace(bricks, a, b, head, tone, sill, { scale: 0.98, rise: sill });
        }
      }
      y = head;
    }
    wall(l, r, y, top);
    left = r;
  }
  bond(left, w, base, top);
  return line;
}

// The boulevard and its two garden returns share the same stacks.
// Cut through the plan only at the windows, keeping the piers and
// porch centres at the ends of the mapped walks.
function rowBays(mass, bricks, glass, f, cap, tone, { door, guard, count = 1 } = {}) {
  const span = f.length / count;
  const width = door ? 1.94 : guard ? 2.04 : Math.min(2.72, span - 0.84);
  const rows = [0, 1, 2].map(k => {
    const y = k * pitch;
    if (guard && k) guardRail(f, span / 2, y);
    return [y + (door ? 0.035 : guard && k ? 0.18 : 0.84), y + 2.65, width > 2.16 ? 3 : 2];
  });
  const header = tone === masonry[3] ? masonry[1] : masonry[2];
  return recessedBays(mass, bricks, glass, f, count, width, 0, cap, rows, { tone, header, centre: door });
}

// The two taller wings face each other across the low corner roof.
// Step the outer bay up at each street return. Leave the lower part
// of each party wall solid behind the adjoining roof membrane.
function wingEnd(mass, bricks, glass, f, ring, top, reverse) {
  const { length: w, band, point } = f;
  const base = 6.92, sill = 2 * pitch + 0.87;
  const line = recessedBays(mass, bricks, glass, f, 2, 2.68, base, top - 0.6,
    [[sill, sill + 1.78, 3]]);
  band(0, w, 0, base, 0, masonry[0], -reveal);
  band(0, w, top - 0.6, top - 0.13, 0, masonry[0], -0.46);
  brickFace(bricks, point(0), point(w), top - 0.13, masonry[0], top - 0.6, { rise: top - 0.6 });
  band(0, w, top - 0.73, top - 0.58, 0.086, precast);
  band(-0.04, w + 0.04, top - 0.13, top, 0.15, cornice, -0.51);

  // The short jog beyond the low roof is part of the same raised
  // parapet. Turn the coping onto the surveyed street wall.
  const corner = reverse ? ring[0] : ring[19];
  const side = reverse ? edgeFrame(corner, ring.at(-1)) : edgeFrame(corner, ring[0]);
  const cap = reverse ? [side.point(4.1), corner, ring[1], point(w / 2)]
    : [point(w / 2), ring[18], corner, side.point(cornerPier),
      side.point(cornerPier, -rowInset), side.point(porchStart, -rowInset)];
  for (let i = 1; i < cap.length; i++) {
    const a = cap[i - 1], b = cap[i];
    const turn = face(mass, a, b);
    turn.band(0, turn.length, top, top + 0.67, 0, masonry[0], -0.42);
    brickFace(bricks, a, b, top + 0.67, masonry[0], top, { rise: top });
    turn.band(-0.04, turn.length + 0.04, top + 0.67, top + 0.78, 0.15, cornice, -0.51);
  }
  return line;
}

// The low corner has aluminium storefronts, with a separate pair
// of doors inside the two outer sidelights. The short upper windows
// have two equal rows, unlike the sashes on the residential wings.
function clubLights(glass, { point, band, panel }, w, sill, head, panes, bay) {
  const door = sill < 0.1, upper = sill > 4;
  const rail = upper ? (sill + head) / 2 : head - 0.61;
  const cuts = upper ? [sill, rail, head] : [sill, door ? 1.09 : 1.76, rail, head];
  const half = door ? 0.046 : 0.026;
  panel(0, w, sill, head, recess, 0.024);
  for (let i = 0; i <= panes; i++) {
    const x = i * w / panes;
    band(Math.max(0, x - half), Math.min(w, x + half), sill, head, 0.126, silver, 0.044);
    if (!i) continue;
    const a = point(x - w / panes + half), b = point(x - half);
    for (let j = 1; j < cuts.length; j++) {
      glass.panel(a, b, cuts[j - 1], cuts[j], windows[(bay + i) % 3], 0.06, j === cuts.length - 1 ? sky : windows[2]);
    }
  }
  for (const y of cuts) {
    const h = door && y === sill ? 0.17 : 0.032;
    panel(0, w, Math.max(sill, y - h), Math.min(head, y + h), silver, 0.11);
  }
  band(-0.055, w + 0.055, head, head + 0.23, reveal + 0.05, masonry[3], 0);
  if (!door) {
    band(-0.045, w + 0.045, sill - 0.085, sill, reveal + 0.072, cornice, 0);
    return;
  }
  // Lift the sill clear of the backing course in the recess.
  band(0, w, 0, sill + 0.006, reveal + 0.035, precast);
  for (const x of [w / 2 - 0.096, w / 2 + 0.096]) {
    for (const h of [0.94, 1.2]) band(x - 0.017, x + 0.017, h, h + 0.035, 0.211, silver, 0.056);
    band(x - 0.018, x + 0.018, 0.94, 1.235, 0.23, silver, 0.196);
  }
}

// Keep the clipped corner between the tall wings. The buff brick
// wraps the front door and alternates with red on the long returns.
// Continue the recessed openings around the dogleg in the courtyard.
function clubhouse(mass, bricks, glass, { ring, top }) {
  const outline = [];
  around(mass, ring, (f, i) => {
    if (i === 3 || i === 7) {
      outline.push(ring[i]);
      return;
    }
    const { length: w, band, point } = f;
    const front = i === 5, yard = i === 1;
    const tone = front ? masonry[1] : masonry[0];
    const profile = { tone, header: masonry[3], glaze: clubLights };
    const cap = top - 0.11;
    band(0, w, top - 0.46, cap, 0, tone, -0.38);
    band(0, w, cap - 0.23, cap, 0.05, masonry[1], 0);
    soldiers(bricks, f, 0, w, cap - 0.23, masonry[1]);
    band(-0.035, w + 0.035, cap, top, 0.093, cornice, -0.42);
    // Flash the inner edge down to the membrane and fold it onto the deck.
    band(0, w, top - 0.32, top - 0.26, -0.38, slate, -0.51);

    // Split the two rear bays at the pier beside the mapped walk.
    // Keep the last narrow return solid right up to the wing.
    if (w < 3) {
      outline.push(ring[i]);
      brickFace(bricks, point(0), point(w), cap, tone, 0, { scale: 0.98 });
      return;
    }
    const bays = (wall, count, width, door) => {
      const rows = [[door ? 0.035 : 0.93, 3.32, door ? 4 : 2], [4.96, 5.99, front ? 8 : 4]];
      outline.push(...recessedBays(mass, bricks, glass, wall, count, width, 0, cap, rows, profile));
    };
    if (yard) {
      const split = point(w - 4.5);
      bays(face(mass, point(0), split), 1, 2.3, false);
      bays(face(mass, split, point(w)), 1, 3.12, true);
    } else if (front) bays(f, 1, 4, true);
    else if (i === 2) bays(f, 1, 2.72, false);
    else bays(f, 4, w / 4 - 1.34, false);
    if (i < 4) return;

    awning(mass, f, front);
    for (const [a, b] of front ? [[0, w / 2 - 2], [w / 2 + 2, w]] : [[0, w]]) {
      band(a, b, 0, 0.85, 0.061, masonry[2]);
      brickFace(bricks, point(a, 0.061), point(b, 0.061), 0.85, masonry[2], 0, { scale: 0.98 });
    }
    for (const left of [true, false]) {
      for (let j = 0; j < 12; j++) {
        const y = 0.94 + j * 0.46, span = j % 2 ? 0.59 : 0.39;
        const l = left ? -0.027 : w - span, r = left ? span : w + 0.027;
        band(l, r, y, y + 0.218, 0.075, masonry[3]);
        brickFace(bricks, point(l, 0.075), point(r, 0.075), y + 0.218, masonry[3], y,
          { rise: y, offset: -r, scale: 0.98 });
      }
    }
  });
  mass.block(outline, { top: top - 0.36, tone: masonry[0], roof: roofs[1], edges: false });
}

// Brick parapets rise over the paired doors. The stone coping follows
// both rakes and turns back along the shoulders of the raised bay.
function crown(mass, { band, rect, point }, x, half, top, tone, gable, bricks) {
  const y = top + (gable ? 0.44 : 0.67);
  band(x - half, x + half, top - 0.18, y, 0.27, tone, -0.51);
  if (bricks) brickFace(bricks, point(x - half, 0.27), point(x + half, 0.27), y, tone,
    top - 0.18, { scale: 0.98, rise: top - 0.18 });
  band(x - half - 0.045, x + half + 0.045, y, y + 0.12, 0.34, lintel, -0.58);
  if (!gable) return;
  const span = half * 0.84;
  mass.loft(rect(x - span, x + span, 0.26, -0.49), rect(x - 0.055, x + 0.055, 0.26, -0.49),
    y + 0.12, y + 1.01, tone, { cap: true });
  for (const sign of [-1, 1]) {
    const at = u => rect(u - 0.14, u + 0.14, 0.34, -0.58);
    mass.loft(at(x + sign * span), at(x), y + 0.1, y + 1.1, lintel, { cap: true, soffit: true });
  }
}

// The white porch fronts turn back to the brick on both sides.
// Seat the pickets between rails so the gaps below them stay open
// from both the garden paths and the upper decks.
function porch(mass, { band, rect }, x, w, y, { stacked, street }) {
  const a = x - w / 2, b = x + w / 2;
  const slab = d => rect(a - d, b + d, 1.15 + d, 0);
  const fascia = slab(0.08);
  mass.loft(slab(0.04), fascia, y - 0.19, y - 0.134, precast, { soffit: true });
  mass.loft(fascia, fascia, y - 0.134, y - 0.115, roofs[1]);
  mass.loft(fascia, fascia, y - 0.115, y - 0.045, lintel);
  mass.loft(fascia, slab(0.058), y - 0.045, y, cornice, { cap: true });

  const low = y + 0.15, high = y + 0.91;
  for (const t of [a, b]) {
    const post = r => rect(t - r, t + r, 1.06 + r, 1.06 - r);
    // Only the boulevard pair stands on columns at grade. The
    // garden stacks spring from the first cantilevered slab.
    if (street && stacked) {
      mass.loft(post(0.066), post(0.062), 0, 0.16, precast, { cap: true });
      mass.loft(post(0.061), post(0.061), 0.16, y - 0.31, lintel);
      mass.loft(post(0.061), post(0.066), y - 0.31, y - 0.19, cornice);
    }
    const top = stacked ? y + pitch - 0.19 : y + 1.015;
    mass.loft(post(0.078), post(0.078), y, y + 0.064, precast, { cap: true });
    mass.loft(post(0.059), post(0.059), y + 0.064, stacked ? top - 0.105 : top, lintel);
    if (stacked) mass.loft(post(0.059), post(0.078), top - 0.105, top, cornice);
    else mass.loft(post(0.074), post(0.05), top, top + 0.035, cornice, { cap: true, soffit: true });
    for (const h of [y + 0.07, high]) {
      band(t - 0.038, t + 0.038, h, h + 0.08, 1.01, lintel);
      band(t - 0.056, t + 0.056, h - 0.018, h + 0.098, 0.122, precast);
    }
    band(t - 0.045, t + 0.045, high + 0.08, high + 0.098, 1.01, cornice, 0.122);
    for (let i = 1; i <= 5; i++) {
      const d = 0.105 + i * 0.151;
      const bar = rect(t - 0.02, t + 0.02, d + 0.02, d - 0.02);
      mass.loft(bar, bar, low, high, lintel);
    }
  }
  for (const h of [y + 0.07, high]) band(a + 0.059, b - 0.059, h, h + 0.08, 1.1, lintel, 1.02);
  band(a + 0.059, b - 0.059, high + 0.08, high + 0.098, 1.105, cornice, 1.015);
  const n = Math.ceil(w / 0.155);
  for (let i = 1; i < n; i++) {
    const t = a + w * i / n;
    const bar = rect(t - 0.02, t + 0.02, 1.08, 1.04);
    mass.loft(bar, bar, low, high, lintel);
  }
}

// A low brick peak with two flat shoulders. Narrow the upper course
// in both position and UV space so the bond continues up the rake.
function gardenGable(mass, bricks, { point, band, rect, length: w }, y, tone) {
  const x = w / 2, span = x - 0.39, rise = 0.86;
  const section = r => rect(x - r, x + r, 0, -0.44);
  mass.loft(section(span), section(0.04), y, y + rise, tone, { cap: true });
  const skin = brickPanel(span * 2, rise, tone, { scale: 0.98, rise: y, offset: 0.39 });
  const { position, uv } = skin.attributes;
  const centre = (uv.getX(0) + uv.getX(1)) / 2;
  for (const i of [0, 1]) {
    position.setX(i, position.getX(i) * 0.04 / span);
    uv.setX(i, centre + (uv.getX(i) - centre) * 0.04 / span);
  }
  const [a, b] = point(0), [u, v] = point(w), [px, pz] = point(x, 0.017);
  bricks.add(skin, px, y + rise / 2, pz, Math.atan2(v - b, a - u));
  for (const s of [-1, 1]) {
    const shoulder = x + s * span;
    band(Math.min(shoulder, x + s * x), Math.max(shoulder, x + s * x), y, y + 0.11, 0.1, lintel, -0.51);
    const coping = t => rect(t - 0.13, t + 0.13, 0.1, -0.51);
    mass.loft(coping(shoulder), coping(x), y, y + rise + 0.1, lintel, { cap: true, soffit: true });
  }
}

// End station, setback and door centre along each garden wall. Recess
// the sashes inside the survey line so every entry still meets its path.
// The wider buff projections stop at a square parapet between red peaks.
function gardenFront(mass, bricks, glass, { point }, bays, top) {
  const outline = [];
  let start = 0, depth = 0;
  for (const [end, inset, door, buff] of bays) {
    const a = point(start, -inset), b = point(end, -inset);
    const f = face(mass, a, b);
    const { band, length: w } = f;
    const tone = buff ? masonry[3] : masonry[0];
    const cap = top + (buff ? 0.68 : door ? 0.47 : 0);
    if (depth !== inset) {
      const corner = point(start, -depth);
      outline.push(corner);
      const side = face(mass, corner, a);
      brickFace(bricks, corner, a, top - 0.12, masonry[1], 0, { scale: 0.98 });
      side.band(0, side.length, top - 0.56, top, 0, masonry[1], -0.26);
      side.band(0, side.length, top - 0.12, top, 0.1, lintel, -0.32);
    }
    if (w > 1.8) {
      outline.push(...rowBays(mass, bricks, glass, f, cap - 0.12, tone, {
        door: door && door - start, count: door ? 1 : Math.max(1, Math.round(w / 3.9)),
      }));
    } else {
      outline.push(a);
      brickFace(bricks, a, b, cap - 0.12, tone, 0, { scale: 0.98 });
    }
    band(0, w, top - 0.56, cap - 0.12, 0, tone, -0.44);
    band(0, w, top - 0.77, top - 0.59, 0.085, precast);
    if (door && !buff) gardenGable(mass, bricks, f, cap - 0.12, tone);
    else band(0, w, cap - 0.12, cap, 0.1, lintel, -0.51);

    if (!door) band(0, w, 0, 0.42, 0.07, masonry[2]);
    if (door) {
      const x = door - start;
      band(0, x - 1.04, 0, 0.42, 0.07, masonry[2]);
      band(x + 1.04, w, 0, 0.42, 0.07, masonry[2]);
      for (const k of [1, 2]) porch(mass, f, x, Math.min(2.78, 2 * (w - x - 0.12)), k * pitch + 0.035, { stacked: k === 1 });
    }
    start = end;
    depth = inset;
  }
  return outline;
}

// The three short Bute paths meet separate projecting stacks.
const buteDoors = new Map([[9, 2.1], [13, 2.24], [17, 2.4]]);

export function stPaulsApartments(mass, bricks, glass, b, decks) {
  const { ring, id, top } = b;
  const axis = id === 893883329 ? 6 : id === 893883328 ? 27 : 19;
  if (id === 893883329) {
    roofSheets(decks, ring, top - 0.31, axis);
    return clubhouse(mass, bricks, glass, b);
  }
  const outline = [];
  let roofAxis;
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    const shared = (id === 893883327 && i === 17) || (id === 893883328 && i === 1);
    if (shared) {
      outline.push(...wingEnd(mass, bricks, glass, f, ring, top, i === 1));
      return;
    }
    if (i === axis) {
      roofAxis = outline.length;
      serviceBank(f, w / 2, top - 0.46);
    }
    if (id === 893883327 && i === 19) {
      serviceBank(f, 6.43, top - 0.46);
      outline.push(...boulevardRow(mass, bricks, glass, b));
      return;
    }
    if ((id === 893883327 && (i === 0 || i === 4)) || (id === 893883326 && i === 4)) {
      outline.push(...endBay(mass, bricks, glass, ring[i], ring[i + 1], top, {
        reverse: i === 4, gold: id === 893883327 && i === 4,
      }));
      return;
    }
    // Repeat the stepped end profile where the two street rows
    // turn into the court. Pair the outer stacks across its head.
    const end = i === 22 && (id === 893883326 || id === 893883328);
    const pair = id === 893883327 && (i === 7 || i === 15);
    if (end || pair) {
      outline.push(...endBay(mass, bricks, glass, ring[i], ring[i + 1], top,
        { reverse: pair ? i === 7 : id === 893883328, gold: false }));
      return;
    }
    if (id === 893883326 && i === 33) {
      // Keep the buff bay at the survey line. Bring both outer
      // stacks back to lower red shoulders behind the parapet.
      const bays = [[0.48, 0], [3.95, 0.54], [w - 3.95, 0, null, true], [w - 0.48, 0.54], [w, 0]];
      outline.push(...gardenFront(mass, bricks, glass, f, bays, top));
      return;
    }
    if (id === 893883326 && (i === 19 || i === 21)) {
      const bays = i === 19
        ? [[3.5, 0, null, true], [6.27, 0.6], [10.53, 0, 8.4], [w - 0.4, 0.5], [w, 0]]
        : [[5.33, 0, 3.1, true], [8.63, 0.68], [w, 0]];
      outline.push(...gardenFront(mass, bricks, glass, f, bays, top));
      return;
    }
    if (id === 893883328 && (i === 25 || i === 27)) {
      const bays = i === 25
        ? [[5.04, 0, 2.9], [8.38, 0.66], [12.65, 0, 10.6, true], [w - 0.4, 0.48], [w, 0]]
        : [[0.48, 0], [4.36, 0.58], [8.86, 0, 6.6], [11.84, 0.72], [15.26, 0.15, null, true], [w, 0, 17.32]];
      outline.push(...gardenFront(mass, bricks, glass, f, bays, top));
      return;
    }
    // Recess the repeated sash on the rear elevations too. Keep the
    // short returns solid and carry the coping round their corners.
    const bute = id === 893883326;
    const door = bute ? buteDoors.get(i) : undefined;
    const buff = bute && i === 13;
    const wall = buff ? masonry[3] : door && i === 17 ? masonry[1] : masonry[0];
    const high = top + (door && !buff ? 0.42 : buff ? 0.66 : 0);
    band(0, w, top - 0.61, high - 0.13, 0, wall, -0.42);
    if (door && !buff) gardenGable(mass, bricks, f, high - 0.13, wall);
    else band(-0.04, w + 0.04, high - 0.13, high, 0.15, cornice, -0.49);
    if (w < 2.69) {
      outline.push(ring[i]);
      brickFace(bricks, point(0), point(w), high - 0.13, wall, 0, { scale: 0.98 });
      return;
    }
    const count = Math.max(1, Math.round(w / 4.05));
    outline.push(...rowBays(mass, bricks, glass, f, high - 0.13, wall, { door, count }));
    band(0, w, top - 0.73, top - 0.58, 0.086, precast);
    if (door) {
      for (const k of [1, 2]) porch(mass, f, door, Math.min(2.6, 2 * (w - door - 0.12)), k * pitch + 0.035, { stacked: k === 1 });
      band(0, door - 1, 0, 0.42, 0.089, masonry[2]);
      band(door + 1, w, 0, 0.42, 0.089, masonry[2]);
    } else band(0, w, 0, 0.42, 0.089, masonry[2]);
  });
  roofSheets(decks, outline, top - 0.46, roofAxis);
  mass.block(outline, { top: top - 0.51, tone: masonry[2], roof: roofs[1] });
}

// The deep Bute wing has stacked porches. Across the lane the two
// shallower Wood rows step down to townhouses. Stations are measured
// along each mapped wall, at the ends of the paths through the lawns.
const courts = new Map([
  [893883325, {
    floors: 3, axis: 27, buff: [5, 17, 25, 33, 41],
    entries: { 3: [2.13], 27: [1.32, 11.63], 31: [1.74], 35: [1.82] },
  }],
  [893883334, {
    floors: 2, axis: 6, buff: [2],
    entries: { 0: [10.55], 4: [1.46], 6: [10, 17.2, 28.48, 36] },
  }],
  [893883333, {
    floors: 2, axis: 0, buff: [4, 6, 12, 18],
    entries: { 0: [6.9, 34], 4: [1.75], 8: [1.96], 14: [1.71], 18: [1.74] },
  }],
]);

// Pull the wall behind the porch line on the long straight fronts.
// Keep the projecting bays on the surveyed perimeter. The roof follows
// the returns, including the reveals either side of each pair of doors.
function courtOutline(ring, { axis, floors, entries, buff }) {
  const walls = ring.map((at, edge) => ({ at, doors: entries[edge] || [], gold: buff.includes(edge) }));
  if (floors === 2) {
    const { point, length } = edgeFrame(ring[axis], ring[axis + 1]);
    const front = [{ at: point(0, -0.66) }];
    entries[axis].forEach((x, i) => {
      const l = x - 1.67, r = x + 1.67;
      front.push({ at: point(l, -0.66) }, { at: point(l), doors: [1.67], gold: i === 1 },
        { at: point(r) }, { at: point(r, -0.66) });
    });
    walls[axis + 1].at = point(length, -0.66);
    walls.splice(axis, 1, ...front);
  }
  return walls;
}

export function courtHomes(mass, bricks, glass, decks, { id, ring }) {
  const court = courts.get(id);
  if (!court) return false;
  const { floors, axis } = court;
  const top = pitch * floors + 0.88;
  const walls = courtOutline(ring, court);
  const outline = walls.map(w => w.at);
  mass.block(outline, { top: top - 0.51, tone: masonry[0], roof: roofs[1] });
  roofSheets(decks, outline, top - 0.46, axis);
  around(mass, outline, (f, i) => {
    const { length: w, band, point } = f;
    const { doors = [], gold } = walls[i];
    const tone = masonry[gold ? 3 : 0];
    band(0, w, top - 0.6, top - 0.12, 0.008, tone, -0.34);
    brickFace(bricks, point(0), point(w), top - 0.12, tone, 0, { scale: 0.98 });
    band(-0.03, w + 0.03, top - 0.12, top, 0.105, cornice, -0.39);
    band(0, w, top - 0.74, top - 0.6, 0.084, precast);
    band(0, w, 0, 0.38, 0.072, masonry[2]);
    if (w < 2.5) return;
    if (i === axis && floors === 3) serviceBank(f, w / 2, top - 0.46);

    // Subdivide only the brick between entrances. No regular window
    // grid crossing a door, even on the short, offset Bute returns.
    const windowRun = (a, b) => {
      if (b - a < 2.3) return;
      const count = Math.max(1, Math.round((b - a) / 3.84)), dx = (b - a) / count;
      for (let j = 0; j < count; j++) {
        const x = a + (j + 0.5) * dx;
        const width = Math.min(dx * 0.68, 2.82);
        for (let k = 0; k < floors; k++) {
          opening(glass, f, x, width, k * pitch + 0.84, 1.81, width > 2.24 ? 3 : 2, i + j + k);
        }
      }
    };
    let start = 0;
    for (const x of doors) {
      const half = Math.min(1.64, x - 0.05, w - x - 0.05);
      windowRun(start, x - half);
      start = x + half;
      const l = x - half, r = x + half;
      const color = gold ? masonry[3] : masonry[2];
      band(l, r, 0, top - 0.12, 0.086, color);
      brickFace(bricks, point(l, 0.086), point(r, 0.086), top - 0.12, color, 0, { scale: 0.98 });
      crown(mass, f, x, half, top, color, !gold, bricks);
      band(l, r, top - 0.74, top - 0.6, 0.17, lintel);
      const width = Math.min(1.81, half * 1.38);
      // Full-height paired leaves behind the balcony. Keep the
      // threshold flush and the jambs inside the wall clearance.
      for (const t of [x - width / 2, x, x + width / 2]) {
        band(t - 0.052, t + 0.052, 0, 2.62, 0.19, lintel, 0.11);
      }
      band(x - width / 2, x + width / 2, 0.1, 0.26, 0.19, lintel);
      porchEntry(mass, f, x, width, 0.1, 0.09, 0);
      for (let k = 0; k < floors; k++) {
        const y = k * pitch + 0.1;
        opening(glass, f, x, width, y, 2.53, 2, i + k, 0.09);
        if (k) porch(mass, f, x, Math.min(half * 1.78, 2.61), y, { stacked: k < floors - 1 });
      }
    }
    windowRun(start, w);
  });
  return true;
}
