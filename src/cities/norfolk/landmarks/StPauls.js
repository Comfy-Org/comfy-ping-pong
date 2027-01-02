import { FRONTAGE } from '../materials.js';
import { roofSheets } from './parts.js';
import { around, brickFace, face } from './StreetFront.js';

const { masonry, cornice, tires, slate, bronze, patina, roofs, silver, windows, sky } = FRONTAGE;
const pitch = 3.23, deck = 4 * pitch + 0.12, stringHeight = pitch * 3 + 2.23;

// The top pair of windows on the projecting wings have semicircular
// heads. Sweep the dark frame and the fanlight from the same spring.
function arch(mass, { rect }, x, y, r, depth) {
  for (const inset of [0, 0.074]) {
    const radius = r - inset;
    const section = a => {
      const half = Math.max(0.006, radius * Math.cos(a));
      return rect(x - half, x + half, depth + (inset ? 0.087 : 0.062), depth);
    };
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
      mass.loft(section(a), section(b), y + radius * Math.sin(a), y + radius * Math.sin(b),
        inset ? sky : tires);
    }
  }
}

// Return the brick to the glass on the ends as well as the entrance
// walls. Keep the original survey line at the face of every pier.
const setback = 1.12, reveal = 0.36, endReveal = 0.51, jamb = 0.38;
const endInset = 0.88;
export const galleryInset = 0.94;
const baseBrick = FRONTAGE.brick[0];

// The paired corner stacks stand forward of the broad centre lights.
// Use the same five faces for the floor plate, window walls and coping.
function endWall(mass, f) {
  const { point, length } = f;
  const left = 4.48, right = length - left;
  const line = [point(0), point(left), point(left, -endInset),
    point(right, -endInset), point(right), point(length)];
  return line.slice(1).map((b, i) => face(mass, line[i], b));
}

// Brick cheeks continue behind the folded green surround. The two
// narrow sidelights sit in the same recess as the paired door leaves.
function portal(mass, bricks, glass, f) {
  const { band, point, rect } = f;
  const x = f.length / 2, l = x - 1.78, r = x + 1.78;
  const sage = FRONTAGE.wilsonSage, frame = -setback + 0.12;
  band(l, r, 0, 0.036, 0.09, slate, -setback);
  const span = (r - l) / 4;
  for (let i = 0; i < 4; i++) {
    const t = l + i * span;
    band(t + 0.008, t + span - 0.008, 0.036, 0.045, 0.09, cornice, -setback);
  }
  band(l, r, 2.28, 2.58, -0.38, masonry[0], -setback);
  brickFace(bricks, point(l, -0.38), point(r, -0.38), 2.58, masonry[0], 2.28, {});
  const cuts = [l + 0.34, x - 0.93, x, x + 0.93, r - 0.34];
  for (let i = 0; i < 4; i++) {
    const a = cuts[i], b = cuts[i + 1];
    const sill = i === 0 || i === 3 ? 0.15 : 0.23;
    band(a, b, 0.045, sill, frame, tires, -setback);
    glass.panel(point(a + 0.046), point(b - 0.046), sill, 2.19, windows[2], frame - 0.06, windows[1]);
  }
  band(l, r, 2.19, 2.29, frame, tires, -setback);
  for (const t of cuts) band(t - 0.05, t + 0.05, 0.045, 2.28, frame + 0.015, tires, -setback);
  for (const sign of [-1, 1]) {
    const u = x + sign * 0.125;
    for (const y of [0.9, 1.21]) band(u - 0.026, u + 0.026, y, y + 0.046, frame + 0.11, bronze, frame - 0.06);
    band(u - 0.021, u + 0.021, 0.9, 1.256, frame + 0.13, silver, frame + 0.09);
    const a = sign < 0 ? l : r - 0.34;
    band(a, a + 0.34, 0.045, 2.28, -0.37, masonry[0], -setback);
    const t = x + sign * 1.44;
    const near = point(t, -0.37), far = point(t, frame);
    brickFace(bricks, sign < 0 ? near : far, sign < 0 ? far : near, 2.28, masonry[0], 0.045, {});
    band(a, a + 0.34, 0.045, 2.55, 0.045, patina, -0.38);
    band(a + 0.022, a + 0.318, 0.06, 2.53, 0.083, sage, 0.045);
    for (const lip of [a, a + 0.318]) band(lip, lip + 0.022, 0.045, 2.78, 0.142, silver, 0.038);
    band(a, a + 0.34, 2.49, 2.535, 0.155, slate, 0.08);

    // The cage sits on a narrow wall plate. Keep its curved face
    // inside the old lantern projection and clear of the metal jamb.
    const light = x + sign * 2.11;
    band(light - 0.091, light + 0.091, 1.63, 2.18, 0.061, tires);
    const lens = radius => Array.from({ length: 10 }, (_, k) => {
      const angle = k * Math.PI / 5;
      return point(light + radius * Math.cos(angle), 0.104 - radius * Math.sin(angle));
    });
    mass.loft(lens(0.056), lens(0.056), 1.697, 2.113, FRONTAGE.lintel);
    for (const y of [1.665, 1.891, 2.113]) {
      mass.loft(lens(0.076), lens(0.076), y, y + 0.032, tires, { cap: true, soffit: true });
    }
    for (const dx of [-0.062, 0, 0.062]) {
      const depth = dx ? 0.137 : 0.171;
      band(light + dx - 0.009, light + dx + 0.009, 1.695, 2.115, depth, tires, depth - 0.018);
    }
    mass.loft(lens(0.076), lens(0.046), 2.145, 2.18, slate, { cap: true });
  }

  // Cut the brick arch and the metal head to concentric circular
  // segments. A narrow folded lip projects above the deep soffit.
  band(l, r, 2.52, 2.78, 0.098, sage, -0.39);
  band(l, r, 2.745, 2.795, 0.208, slate, -0.04);
  band(l, r, 2.795, 2.836, 0.215, silver, 0.04);
  const radius = 4.8, spring = 2.79;
  const offset = Math.sqrt(radius * radius - 1.78 ** 2);
  for (const [rad, out, tint] of [[radius + 0.212, 0.052, masonry[0]], [radius, 0.096, sage]]) {
    const rise = rad - offset, foot = offset * (rad / radius - 1);
    const section = h => {
      const w = Math.sqrt(Math.max(0.0001, rad * rad - (offset + h) ** 2));
      return rect(x - w, x + w, out, 0);
    };
    if (foot) mass.loft(rect(l, r, out, 0), section(foot), spring, spring + foot, tint);
    for (let i = 0; i < 12; i++) {
      const a = foot + (rise - foot) * i / 12, b = foot + (rise - foot) * (i + 1) / 12;
      mass.loft(section(a), section(b), spring + a, spring + b, tint);
    }
  }
  for (let j = -17; j <= 17; j++) {
    const angle = Math.asin(1.78 / radius) * j / 17;
    const joint = r => {
      const t = x + r * Math.sin(angle);
      return rect(t - 0.006, t + 0.006, 0.061, 0.052);
    };
    mass.loft(joint(radius), joint(radius + 0.212), spring + radius * Math.cos(angle) - offset,
      spring + (radius + 0.212) * Math.cos(angle) - offset, cornice);
  }
  band(x - 0.022, x + 0.022, 2.53, spring + radius - offset, 0.137, patina, 0.09);
}

function archBrick(mass, f, x, spring, radius, tone) {
  // Cut a deep brick soffit right back to the fanlight.
  // The raised outer ring closes over the crown of the glass.
  const rise = 0.176, outer = radius + rise;
  for (const side of [-1, 1]) {
    const ring = h => {
      const inner = Math.sqrt(Math.max(0, radius ** 2 - h ** 2));
      const edge = Math.sqrt(Math.max(0.0001, outer ** 2 - h ** 2));
      const a = x + side * inner, b = x + side * edge;
      return f.rect(Math.min(a, b), Math.max(a, b), 0.057, -0.228);
    };
    for (let j = 0; j < 10; j++) {
      const a = radius * Math.sin(j * Math.PI / 20);
      const b = radius * Math.sin((j + 1) * Math.PI / 20);
      mass.loft(ring(a), ring(b), spring + a, spring + b, tone);
    }
    for (let j = 0; j < 4; j++) {
      const a = radius + j * rise / 4, b = a + rise / 4;
      mass.loft(ring(a), ring(b), spring + a, spring + b, tone);
    }
  }
  // Radial joints terminate at the projecting string course.
  for (let j = -8; j <= 8; j++) {
    const angle = j * Math.PI / 18;
    const cut = r => {
      const t = x + Math.sin(angle) * r;
      return f.rect(t - 0.006, t + 0.006, 0.061, 0.054);
    };
    mass.loft(cut(radius), cut(outer), spring + radius * Math.cos(angle),
      spring + outer * Math.cos(angle), cornice);
  }
}

function courtWall(mass, bricks, glass, f, tone, index, centre = false) {
  const { band, point, length: w } = f;
  const mid = w / 2;
  const entry = index === 5 || index === 15, street = index === 5;
  const end = index === 0 || index === 10;
  const frontage = street || index === 1 || index === 9;
  const framed = frontage || end;
  const back = entry ? -setback : end ? -endReveal : -reveal;
  function pier(l, r, y, h, color) {
    if (r <= l) return;
    band(l, r, y, h, 0, color, back);
    if (color === baseBrick) {
      // Raked bands in the lighter ground storey stop at each opening.
      for (let i = 1; i <= 5; i++) {
        const line = i * 0.586;
        if (line <= y || line >= h) continue;
        if (frontage) {
          // A shadow under the upper arris and a sunlit lower bevel
          // distinguish the widely spaced bands from the mortar.
          f.panel(l, r, line, line + 0.016, FRONTAGE.brick[1], 0.026, masonry[2]);
          f.panel(l, r, line + 0.016, line + 0.044, masonry[2], 0.026, bronze);
        } else f.panel(l, r, line, line + 0.032, masonry[2], 0.032);
      }
    }
    brickFace(bricks, point(l), point(r), h, color, y, { offset: l, rise: y });
    // Return the string at the spring line around the corner, stopping
    // at each of the square-headed lights on the end elevation.
    if (end && y < stringHeight && h > stringHeight) {
      band(l, r, stringHeight, stringHeight + 0.095, 0.042, masonry[2]);
    }
  }
  function bay(l, r, sill, head, panes, seed, arched = false) {
    // Carry the deep window frames around the two short elevations.
    // The triple sash sits farther back in the recessed central bay.
    const recess = framed ? (panes === 3 ? 0.42 : 0.29) : (panes === 3 ? 0.29 : 0.19);
    band(l, r, sill, head, -recess, tires, back);
    // On the boulevard the ground-floor sash has a high transom.
    // The narrow opening light sits below the rail upstairs.
    const transom = frontage && sill < pitch;
    const rail = transom ? head - 0.57 : sill + 0.5;
    const step = (r - l) / panes;
    for (let i = 0; i < panes; i++) {
      const a = point(l + step * i + 0.046), b = point(l + step * (i + 1) - 0.046);
      const tint = windows[(seed + i) % 3];
      glass.panel(a, b, sill + 0.06, rail + 0.01, transom ? tint : windows[3],
        0.02 - recess, transom ? sky : windows[1]);
      glass.panel(a, b, rail + 0.07, head - 0.06, transom ? windows[3] : tint, 0.02 - recess, sky);
    }
    if (framed) {
      // Carry the bond around the jambs. Outer sash, meeting rail and
      // mullions sit ahead of the reflections and behind the brick.
      for (const edge of [l, r]) {
        const a = point(edge), b = point(edge, -recess);
        brickFace(bricks, edge === l ? a : b, edge === l ? b : a, head,
          sill < pitch ? baseBrick : tone, sill, { rise: sill, offset: edge });
      }
      for (let i = 0; i <= panes; i++) {
        const t = l + i * step;
        band(Math.max(l, t - 0.055), Math.min(r, t + 0.055), sill, head, 0.112 - recess, tires, -recess);
      }
      for (const y of [sill, rail, head - 0.07]) {
        band(l, r, y, y + 0.07, 0.086 - recess, tires, -recess);
      }
      // A folded drip under the soldier course and a projecting
      // rowlock sill throw separate shadows across the glass.
      band(l, r, head - 0.038, head, -0.045, slate, -recess);
      mass.loft(f.rect(l, r, 0.082, -recess), f.rect(l, r, -recess + 0.09, -recess),
        sill - 0.025, sill + 0.025, masonry[1], { cap: true });
    }
    band(l - 0.04, r + 0.04, sill - 0.095, sill, 0.056, masonry[2], -recess);
    band(l, r, head, head + 0.045, 0.036, bronze, -recess);
    if (framed) {
      const n = Math.round((r - l + 0.08) / 0.109);
      for (let j = 1; j < n; j++) {
        const t = l - 0.04 + j * (r - l + 0.08) / n;
        f.panel(t - 0.005, t + 0.005, sill - 0.095, sill - 0.024, masonry[1], 0.059);
      }
    }
    if (arched) return;
    // Soldier course above the steel lintel. A fine mortar joint
    // returns to the running bond at either end of the course.
    const count = Math.round((r - l) / 0.102);
    f.panel(l, r, head + 0.045, head + 0.255, sill < pitch ? masonry[1] : tone, 0.028);
    for (let i = 0; i <= count; i++) {
      const x = l + (r - l) * i / count;
      f.panel(x - 0.005, x + 0.005, head + 0.045, head + 0.255, cornice, 0.033);
    }
  }

  for (let k = 0; k < 4; k++) {
    const base = k * pitch, top = k === 3 ? deck : base + pitch;
    const sill = base + 0.72, head = base + 2.69;
    const openings = [];
    if (entry) {
      // Narrow sash over the entrance, wider picture windows on either side.
      // Keep a full brick pier for the lantern on the narrower fronts.
      const side = street ? [0.13, 0.255] : [0.105, 0.227, 0.354];
      for (const sign of [-1, 1]) {
        if (k) openings.push([mid + sign * 1.24, 1.17, 1], [mid + sign * w * 0.323, 3.19, 3]);
        else for (const u of side) openings.push([sign > 0 ? w * (1 - u) : w * u, 1.14, 1]);
        if (k && !street) openings.push([mid + sign * w * 0.184, 1.16, 1]);
      }
      if (!k) openings.push([mid, 3.56, 0]);
      openings.sort((a, b) => a[0] - b[0]);
    } else if (end) {
      if (centre) openings.push([mid, k ? 3.19 : 1.17, k ? 3 : 1]);
      else openings.push([mid - 1.02, 1.17, 1], [mid + 1.02, 1.17, 1]);
    } else if (index === 12 || index === 18) {
      openings.push([mid, 1.17, 1]);
    } else {
      for (const u of [0.27, 0.73]) openings.push([u * w, 1.17, 1]);
    }
    const color = k ? tone : baseBrick;
    let left = 0;
    for (const [x, width, panes] of openings) {
      const l = x - width / 2, r = x + width / 2;
      pier(left, l, base, top, color);
      if (panes) {
        pier(l, r, base, sill, color);
        // The two narrow top lights have arched heads. Return the
        // brick to the frame on both sides of the circular opening.
        if ((street || (!entry && !end)) && k === 3 && panes === 1) {
          const spring = head - 0.46, radius = width / 2;
          bay(l, r, sill, spring, panes, k, true);
          arch(mass, f, x, spring, radius, frontage ? -0.27 : -0.17);
          for (let i = 0; i < 10; i++) {
            const a = i * Math.PI / 20, b = (i + 1) * Math.PI / 20;
            for (const sign of [-1, 1]) {
              const wing = t => {
                const u = x + sign * Math.max(0.002, radius * Math.cos(t));
                return sign < 0 ? f.rect(l - 0.003, u, 0, back) : f.rect(u, r + 0.003, 0, back);
              };
              mass.loft(wing(a), wing(b), spring + radius * Math.sin(a),
                spring + radius * Math.sin(b), tone);
            }
          }
          pier(l, r, spring + radius, top, color);
          if (frontage) archBrick(mass, f, x, spring, radius, tone);
        } else {
          pier(l, r, head, top, color);
          bay(l, r, sill, head, panes, k + panes);
        }
      }
      left = r;
    }
    pier(left, w, base, top, color);
  }

  // A narrow brick course links the paired fanlights on each raised bay.
  if (frontage) {
    const y = stringHeight;
    let a = street ? mid - 2.39 : 0;
    for (const sign of [-1, 1]) {
      const t = mid + sign * (street ? 1.24 : w * 0.23);
      band(a, t - 0.585, y, y + 0.095, 0.042, masonry[2]);
      a = t + 0.585;
    }
    band(a, street ? mid + 2.39 : w, y, y + 0.095, 0.042, masonry[2]);
  }
  if (!entry) return;

  pier(mid - 1.78, mid + 1.78, 2.58, pitch, baseBrick);
  portal(mass, bricks, glass, f);
}

// Mirror the sliding leaf towards the shared brick pier. Its rail
// runs ahead of the fixed light, still behind the outer brick face.
function galleryDoor(mass, bricks, glass, doors, a, b, y, tint, hand, seed) {
  const { point, band, panel, rect } = doors;
  const mid = (a + b) / 2, head = y + 2.48;
  const skin = 0.017;
  brickFace(bricks, point(a - skin, jamb + skin), point(a - skin, 0.08), head, tint, y, { rise: y });
  brickFace(bricks, point(b + skin, 0.08), point(b + skin, jamb + skin), head, tint, y, { rise: y });
  panel(a, b, y, head, tires, 0.025);
  for (const side of [-1, 1]) {
    const sliding = side === hand;
    const l = side < 0 ? a : mid, r = side < 0 ? mid : b;
    const depth = sliding ? 0.19 : 0.11;
    const reflection = sliding ? sky : FRONTAGE.officeGlass[seed % 4];
    glass.panel(point(l + 0.059), point(r - 0.059), y + 0.15, head - 0.105,
      windows[(seed + side + 1) % 3], depth - 0.04, reflection);
    for (const u of [l, r - 0.059]) {
      band(u, u + 0.059, y + 0.15, head - 0.105, depth, tires, 0.02);
      panel(u + 0.012, u + 0.047, y + 0.15, head - 0.105, slate, depth + 0.005);
    }
    band(l, r, y + 0.04, y + 0.15, depth, tires, 0.02);
    band(l, r, head - 0.105, head, depth, tires, 0.02);
  }
  // Bracket the pull back to the leading stile. Keep the full
  // threshold and the two guides inside the recessed opening.
  const stile = mid + hand * 0.03, grip = stile + hand * 0.049;
  for (const h of [0.92, 1.18]) {
    band(Math.min(stile, grip) - 0.015, Math.max(stile, grip) + 0.015,
      y + h, y + h + 0.034, 0.266, slate, 0.185);
  }
  band(grip - 0.015, grip + 0.015, y + 0.91, y + 1.224, 0.281, silver, 0.251);
  mass.loft(rect(a, b, jamb, 0), rect(a, b, 0.235, 0), y, y + 0.04, silver, { cap: true });
  for (const d of [0.122, 0.205]) band(a, b, y + 0.04, y + 0.052, d + 0.015, slate, d);
}

// Both sides of a return are visible between adjacent balconies.
// Close the pickets on all four faces, using the rails as their caps.
function galleryRail(mass, a, b, y) {
  const { length: w, band, rect } = face(mass, a, b);
  band(0, w, y + 0.99, y + 1.05, 0.042, slate, -0.042);
  band(0, w, y + 1.05, y + 1.07, 0.05, silver, -0.05);
  band(0, w, y + 0.09, y + 0.15, 0.03, slate, -0.03);
  const n = Math.ceil(w / 0.14);
  for (let i = 1; i < n; i++) {
    const t = w * i / n;
    const bar = rect(t - 0.018, t + 0.018, 0.016, -0.016);
    mass.loft(bar, bar, y + 0.15, y + 0.99, slate);
  }
}

// Each recessed bay carries two independent stacks. The rails return
// against the brick, leaving a narrow slot between adjacent decks.
function galleries(mass, bricks, glass, f, tone) {
  const pitchX = f.length / 2;
  const depth = 2.68;
  // The core stops at the doors. Build the vertical shadow
  // lines between decks with full brick returns to the door frames.
  const doors = face(mass, f.point(0, -jamb), f.point(f.length, -jamb));
  function wall(a, b, y, h, tint) {
    f.band(a, b, y, h, 0, tint, -jamb);
    brickFace(bricks, f.point(a), f.point(b), h, tint, y, { offset: -b, rise: y });
  }
  // The paired steel trays share an upright at their centre seam.
  // Anchor the supports on the first elevated deck above the patios.
  for (const x of [0.2, pitchX, f.length - 0.2]) {
    f.band(x - 0.068, x + 0.068, pitch - 0.06, 3 * pitch + 1.25, depth - 0.04, slate, depth - 0.19);
    f.band(x - 0.038, x + 0.038, pitch - 0.06, 3 * pitch + 1.25, depth - 0.028, windows[3], depth - 0.04);
  }
  for (let k = 0; k < 4; k++) {
    const y = 0.19 + pitch * k;
    const tint = k ? tone : baseBrick;
    const base = k * pitch, top = k === 3 ? deck : base + pitch;
    if (k) f.band(0.12, f.length - 0.12, y - 0.33, y - 0.22, depth - 0.04, slate, depth - 0.23);
    const half = pitchX / 2 - 0.32;
    wall(0, 0.32, base, top, tint);
    wall(pitchX - 0.32, pitchX + 0.32, base, top, tint);
    wall(f.length - 0.32, f.length, base, top, tint);
    for (let j = 0; j < 2; j++) {
      const x = pitchX * (j + 0.5);
      const a = x - half, b = x + half;
      wall(a, b, y + 2.48, top, tint);
      galleryDoor(mass, bricks, glass, doors, a, b, y, tint, j ? -1 : 1, j + k);
      // Seat the darker brick head on a thin folded steel lintel.
      f.band(a, b, y + 2.48, y + 2.525, 0.093, slate, -jamb);
      f.band(a, b, y + 2.525, y + 2.745, 0.048, masonry[2]);
      brickFace(bricks, f.point(a, 0.048), f.point(b, 0.048), y + 2.745,
        masonry[2], y + 2.525, { offset: -b, rise: y + 2.525 });
      f.band(a, b, base, y, 0, cornice, -jamb);
      if (!k) continue;
      const l = x - pitchX * 0.46, r = x + pitchX * 0.46;
      // Separate the slim deck from its steel channels. The exposed
      // soffit runs back to the brick, with daylight between joists.
      for (const t of [l, x, r]) {
        f.band(t - 0.043, t + 0.043, y - 0.25, y - 0.11, depth + 0.064, slate);
        f.band(t - 0.065, t + 0.065, y - 0.275, y - 0.25, depth + 0.064, windows[3]);
      }
      // Set the boards over the steel flanges. The shadow joint
      // between each pair continues through to the underside.
      const run = depth + 0.062;
      f.band(l - 0.03, r + 0.03, y - 0.093, y - 0.021, run, tires);
      for (let i = 0; i < 10; i++) {
        const back = run * i / 10, front = back + run / 10;
        const board = f.rect(l - 0.04, r + 0.04, front - 0.007, back + 0.007);
        mass.block(board, { base: y - 0.115, top: y, tone: bronze, roof: roofs[1], soffit: true, edges: false });
      }
      f.band(l - 0.04, r + 0.04, y - 0.115, y, depth + 0.084, cornice, depth + 0.062);
      galleryRail(mass, f.point(l, depth), f.point(r, depth), y);
      for (const u of [l, r]) {
        f.band(u - 0.043, u + 0.043, y, y + 1.07, depth + 0.043, silver, depth - 0.043);
        const shoe = u === l ? l - 0.04 : r - 0.094;
        f.band(shoe, shoe + 0.134, y, y + 0.063, depth + 0.068, slate, depth - 0.068);
        for (const h of [0.12, 1.03]) f.band(u - 0.065, u + 0.065, y + h - 0.064, y + h + 0.064, 0.055, slate);
        galleryRail(mass, f.point(u), f.point(u, depth), y);
      }
    }
  }
}

// Continue the bond across the low roof wall. The taller parapets
// turn the corners and step back to a common recessed membrane.
function parapet(bricks, f, height, tone) {
  const { length: w, band, point } = f;
  band(0, w, deck, height, 0, tone, -0.36);
  brickFace(bricks, point(0), point(w), height, tone, deck, { rise: deck });
  band(-0.035, w + 0.035, height, height + 0.095, 0.074, slate, -0.39);
}

// The street wall rises one step above the two round heads. Keep
// the brick face continuous from the portal to the corbelled coping.
function entryCrown(mass, bricks, f, tone) {
  const mid = f.length / 2;
  const cuts = [0, mid - 2.39, mid + 2.39, f.length];
  for (const [i, rise] of [0.84, 1.47, 0.84].entries()) {
    const side = face(mass, f.point(cuts[i]), f.point(cuts[i + 1]));
    parapet(bricks, side, deck + rise, tone);
    if (i === 1) corbel(side, deck + rise, tone);
  }
}

// Paired projecting headers below the metal coping. Space the teeth
// between solid end blocks so the course returns neatly at the corner.
function corbel({ band, length, panel }, cap, tone) {
  band(0, length, cap - 0.37, cap - 0.29, 0.084, masonry[2]);
  band(0, length, cap - 0.29, cap - 0.14, 0.126, tone);
  const count = Math.round((length - 0.36) / 0.24);
  const step = (length - 0.36) / count;
  for (let i = 0; i < count; i++) {
    const x = 0.18 + (i + 0.5) * step;
    band(x - step * 0.31, x + step * 0.31, cap - 0.264, cap - 0.14, 0.172, masonry[0], 0.122);
    panel(x - 0.005, x + 0.005, cap - 0.26, cap - 0.14, masonry[2], 0.174);
  }
  band(0, length, cap - 0.14, cap, 0.183, tone);
  band(0, length, cap, cap + 0.095, 0.198, slate, 0.074);
}

export function stPaulsCourt(mass, bricks, glass, decks, { ring: survey }) {
  // Cut the balcony stacks back through the roof plan. Keep every
  // projecting wing on its mapped corner and the patios at street level.
  const ring = survey.slice();
  for (const i of [3, 7]) {
    const { point, length } = face(mass, survey[i], survey[i + 1]);
    ring[i] = point(0, -galleryInset);
    ring[i + 1] = point(length, -galleryInset);
  }
  const tone = masonry[0];
  // Keep a solid corner at each return. Cut a shallow recess behind
  // the window bays and a deeper one behind each vestibule. The roof
  // still reaches the outer faces of all the staggered parapets.
  const recessed = [1, 5, 9, 12, 13, 15, 17, 18];
  const ends = new Map([0, 10].map(i => [i, endWall(mass, face(mass, ring[i], ring[i + 1]))]));
  const roof = ring.flatMap((a, i) => ends.get(i)?.map(f => f.point(0)) ?? [a]);
  const core = ring.flatMap((a, i) => {
    if (ends.has(i)) {
      return ends.get(i).flatMap(({ point, length }, j) => {
        if (j % 2) return [point(0)];
        return [point(0), point(0.32), point(0.32, -endReveal),
          point(length - 0.32, -endReveal), point(length - 0.32)];
      });
    }
    const gallery = i === 3 || i === 7;
    if (!gallery && !recessed.includes(i)) return [a];
    const { point, length } = face(mass, a, ring[i + 1]);
    const depth = gallery ? jamb : i === 5 || i === 15 ? setback : reveal;
    const stop = gallery ? 0.25 : 0.45;
    return [a, point(stop), point(stop, -depth), point(length - stop, -depth), point(length - stop)];
  });
  mass.block(core, { top: deck, tone, roof: roofs[1], edges: false });
  roofSheets(decks, roof, deck + 0.026, roof.indexOf(ring[5]));
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    const wing = [1, 9, 13, 17].includes(i);
    const gallery = i === 3 || i === 7;
    const entry = i === 5 || i === 15;
    const cap = deck + (entry ? 0.96 : wing ? 1.38 : 0.49);
    if (ends.has(i)) {
      // Turn the high corbel around the outside corners and drop it
      // in two steps to the recessed centre of the end wall.
      for (const [j, side] of ends.get(i).entries()) {
        const h = deck + [1.38, 0.96, 0.49, 0.96, 1.38][j];
        parapet(bricks, side, h, tone);
        if (j === 0 || j === 4) corbel(side, h, tone);
        if (j === 2) {
          // Set cut stones into the setback below each picture window.
          // The outer edge ends on the original line of the brick piers.
          const n = Math.round(side.length / 0.76);
          const step = side.length / n;
          for (let k = 0; k < n; k++) {
            const flag = gap => side.rect(k * step + gap, (k + 1) * step - gap, endInset - gap, 0);
            mass.loft(flag(0.004), flag(0.014), 0, 0.016, k % 2 ? roofs[2] : cornice, { cap: true });
          }
        }
        side.band(0, side.length, 3.17, 3.26, 0.034, masonry[2]);
        if (j % 2) {
          side.band(0, side.length, stringHeight, stringHeight + 0.095, 0.042, masonry[2]);
          brickFace(bricks, side.point(0), side.point(side.length), pitch, baseBrick, 0, {});
          brickFace(bricks, side.point(0), side.point(side.length), deck, tone, pitch, { rise: pitch });
        } else courtWall(mass, bricks, glass, side, tone, i, j === 2);
      }
      return;
    }
    if (i === 5) entryCrown(mass, bricks, f, tone);
    else parapet(bricks, f, cap, tone);
    if (wing) corbel(f, cap, tone);
    if (gallery) {
      galleries(mass, bricks, glass, f, tone);
      return;
    }
    band(0, w, 3.17, 3.26, 0.034, masonry[2]);
    if (recessed.includes(i)) {
      courtWall(mass, bricks, glass, f, tone, i);
      return;
    }
    brickFace(bricks, point(0), point(w), deck, tone, 3.17, { rise: 3.17 });
    // Return the warmer running bond into the balcony recesses.
    brickFace(bricks, point(0), point(w), 3.17, baseBrick, 0, { scale: 1 });
  });

  // Set the stair heads behind the parapets, above the two return wings.
  const front = face(mass, ring[1], ring[10]);
  for (const x of [5.4, front.length - 5.4]) {
    const stair = front.rect(x - 2.15, x + 2.15, -9.2, -13.38);
    mass.block(stair, { base: deck, top: deck + 1.67, tone, edges: false });
    around(mass, stair, f => brickFace(bricks, f.point(0), f.point(f.length), deck + 1.67, tone, deck));
    // Fold a shallow hipped metal cap over the stair walls.
    const eave = front.rect(x - 2.32, x + 2.32, -9.03, -13.55);
    const ridge = front.rect(x - 1.19, x + 1.19, -11.24, -11.34);
    front.band(x - 2.32, x + 2.32, deck + 1.67, deck + 1.81, -9.03, slate, -13.55);
    mass.loft(eave, ridge, deck + 1.81, deck + 2.18, roofs[1], { cap: true });
    front.band(x - 1.24, x + 1.24, deck + 2.17, deck + 2.22, -11.2, slate, -11.38);
  }
}
