import { roofSheets } from './parts.js';
import { STREET } from './Podium.js';
import { FRONTAGE } from '../materials.js';
import { brickFace, face } from './StreetFront.js';

const { tires, recess, slate, windows, officeGlass, sky, silver, cornice, masonry, roofs } = FRONTAGE;

// Three lights between dark jambs. Keep the reflections in the tower
// glazing batch, with a continuous head and sill behind the mullions.
function windowGroup(glass, f, bottom, top, seed, count = 3, transoms = true) {
  const { length: w, point, panel, band } = f;
  const pitch = w / count;
  panel(0, w, bottom, top, tires, 0);
  for (let i = 0; i < count; i++) {
    const a = pitch * i;
    const tint = officeGlass[(seed + i) % 4];
    glass.panel(point(a + 0.057), point(a + pitch - 0.057), bottom + 0.1, top - 0.1,
      windows[2], 0.036, (seed + i) % 5 ? tint : sky);
  }
  if (transoms) {
    for (const y of [bottom + 0.54, top - 0.57]) panel(0, w, y, y + 0.085, tires, 0.055);
  }
  for (const u of [0, w]) band(u - 0.065, u + 0.065, bottom, top, 0.14, tires);
}

// The original structure has a brick and storefront base with an
// inserted mezzanine. The street-facing bays alternate glass and solid
// infill above it. Set out both from the same radial column grid.
export function rotunda(mass, bricks, glass, { box, top }, shadows, decks) {
  const x = (box.minX + box.maxX) / 2, z = (box.minZ + box.maxZ) / 2;
  const radius = (box.maxX - box.minX + box.maxZ - box.minZ) / 4;
  const bays = 32, step = 2 * Math.PI / bays;
  const at = (i, offset) => [x + (radius + offset) * Math.cos(i * step), z + (radius + offset) * Math.sin(i * step)];
  const chord = (i, span, offset) => face(mass, at(i - span / 2, offset), at(i + span / 2, offset));
  const circle = offset => Array.from({ length: bays * 3 }, (_, i) => at(i / 3, offset));
  const course = (offset, base, high, tone, roof = tone) =>
    mass.block(circle(offset), { base, top: high, tone, roof, soffit: true, edges: false });
  const shoulder = 8.86, rim = top - 3.68;
  shadows.disc(x, STREET, z, radius - 0.1, 1.84, 0.68, 64);
  // Behind the two deep entrances the drum is cut back to the
  // vestibule. Close the opening overhead beneath the mezzanine.
  course(-2.67, 0, 4.62, recess);
  course(-0.73, 4.62, shoulder, recess);
  course(-0.035, 0, 0.12, recess);

  // Curved brick piers return to deeply set flat shopfronts. Continue
  // the running bond around the cylinder instead of restarting each bay.
  function brickArc(from, to, low, high) {
    const n = Math.ceil((to - from) * 3);
    const outer = Array.from({ length: n + 1 }, (_, i) => at(from + (to - from) * i / n, -0.06));
    mass.block([...outer, at(to, -2.8), at(from, -2.8)],
      { base: low, top: high, tone: masonry[1], edges: false, soffit: true });
    for (let i = 0; i < n; i++) {
      const offset = ((from + (to - from) * i / n) * step * radius) % 1.76;
      brickFace(bricks, outer[i], outer[i + 1], high, masonry[1], low, { offset, rise: low });
    }
  }
  // The canopy over the boulevard is a thin horizontal blade. The
  // entrance across the court has a steep hood and brick returns.
  function entrance(i, street) {
    const f = chord(i, 1.32, -0.24);
    const { band, point, rect, length: w } = f;
    const depth = street ? -1.94 : -1.18;
    const left = street ? 0.18 : 1.24, right = w - left;
    const doors = face(mass, point(left, depth), point(right, depth));
    windowGroup(glass, doors, 0.05, 3.26, i, street ? 4 : 2, false);
    doors.band(0, doors.length, 2.41, 2.55, 0.12, tires);
    for (const side of [-1, 1]) {
      const u = doors.length / 2 + side * 0.16;
      doors.band(u - 0.03, u + 0.03, 0.82, 1.61, 0.22, silver, 0.07);
    }
    band(0, w, 0, 0.13, 0.08, cornice, -2.48);
    band(0, w, 3.26, 4.62, depth + 0.03, tires, -2.48);
    for (const [a, b] of [[0, left], [right, w]]) {
      band(a, b, 0.13, 4.62, 0.16, masonry[2], -2.46);
      brickFace(bricks, point(a, 0.16), point(b, 0.16), 4.62, masonry[1], 0.13, {});
    }
    if (street) {
      band(-1.08, w + 1.08, 3.05, 3.32, 1.63, slate, depth);
      band(-1.08, w + 1.08, 3.32, 3.38, 1.65, silver, depth);
      for (const u of [0.39, w - 0.39]) band(u - 0.12, u + 0.12, 3.38, 4.23, 1.12, tires, depth);
    } else {
      mass.loft(rect(-0.37, w + 0.37, 2.07, depth), rect(-0.08, w + 0.08, 0.15, depth),
        2.91, 4.87, FRONTAGE.bronze, { cap: true, soffit: true });
      band(-0.37, w + 0.37, 2.69, 2.91, 2.07, tires, depth);
    }
    const [ax, az] = point(w / 2, 0.24);
    shadows.pad(ax, STREET, az, w, 0.48, Math.PI / 2 - i * step, 1.76, 0.34);
  }

  for (let i = 0; i < bays; i++) {
    if (i % 2 === 0) brickArc(i + 0.64, i + 1.36, 0, 4.62);
    if (i === 14 || i === 30) entrance(i, i === 30);
    else if (i % 2 === 0) {
      const f = chord(i, 1.32, -0.48);
      windowGroup(glass, f, 0.12, 4.62, i, 4, false);
      f.band(0, f.length, 2.54, 2.68, 0.105, tires);
      f.band(0, f.length, 0.12, 0.29, 0.36, recess, -0.56);
      f.band(0, f.length, 4.13, 4.62, 0.41, tires, -0.55);
      for (const u of [0, f.length]) f.band(u - 0.13, u + 0.13, 0.12, 4.62, 0.34, masonry[2], -0.42);
    }
    brickArc(i - 0.5, i + 0.5, 4.62, 5.16);
    brickArc(i + 0.33, i + 0.67, 5.16, 7.74);
    brickArc(i - 0.5, i + 0.5, 7.74, shoulder);
    const loft = chord(i, 0.69, -0.32);
    windowGroup(glass, loft, 5.16, 7.74, i);
    loft.band(0, loft.length, 5.08, 5.18, 0.33, masonry[2]);
    loft.band(0, loft.length, 7.61, 7.74, 0.23, tires);
    loft.band(-0.14, loft.length + 0.14, 7.74, 8.02, 0.34, masonry[1]);
  }
  course(0.04, 4.75, 4.86, masonry[2]);
  course(0.06, shoulder - 0.24, shoulder - 0.11, masonry[1]);
  course(0.11, shoulder - 0.11, shoulder, cornice);

  // Five exposed tiers of tripartite windows and grey stucco panels,
  // separated by round piers and the projecting edges of the floor slabs.
  const tiers = 5, pitch = (rim - shoulder) / tiers;
  course(-1.24, shoulder, rim, tires);
  for (let i = 0; i < bays; i++) {
    const [px, pz] = at(i - 0.5, -0.39);
    const column = Array.from({ length: 12 }, (_, k) => {
      const a = k * Math.PI / 6;
      return [px + 0.245 * Math.cos(a), pz + 0.245 * Math.sin(a)];
    });
    mass.block(column, { base: shoulder, top: rim, tone: roofs[1], edges: false });
    const solid = i % 2 === 1;
    const f = chord(i, 1, solid ? -0.48 : -0.88);
    const w = f.length;
    for (let j = 0; j < tiers; j++) {
      const y = shoulder + j * pitch;
      if (solid) {
        // Return the grey rainscreen into the columns. Both halves
        // share a recessed centre joint and sit behind the slab nose.
        f.band(0, w, y, y + pitch, 0.025, slate, -0.82);
        for (const [l, r] of [[0.14, w / 2 - 0.018], [w / 2 + 0.018, w - 0.14]]) {
          for (const k of [0, 1]) {
            const h = (pitch - 0.54) / 2, base = y + 0.17 + k * h;
            f.band(l, r, base, base + h - 0.034, 0.118, roofs[1]);
            f.panel(l, r, base, base + h - 0.034, FRONTAGE.paint[1], 0.135, windows[3]);
          }
        }
      } else {
        windowGroup(glass, f, y + 0.12, y + pitch - 0.21, i + j * 3);
        f.band(0, w, y + 0.1, y + 0.21, 0.63, recess, -0.4);
        f.band(0, w, y + pitch - 0.38, y + pitch - 0.21, 0.46, tires, -0.4);
        for (const t of [0, w]) f.band(t - 0.1, t + 0.1, y, y + pitch, 0.45, tires, -0.39);
      }
    }
  }
  for (let j = 1; j < tiers; j++) {
    const y = shoulder + j * pitch;
    course(0.18, y - 0.31, y + 0.045, tires);
    course(0.29, y + 0.045, y + 0.14, silver);
  }

  // The upper storey has open loggias alternating with full-height
  // glazing. Cut the plan back behind each rail, including the returns.
  mass.loft(circle(-0.18), circle(1.13), rim - 0.51, rim - 0.14, roofs[0], { soffit: true });
  course(1.15, rim - 0.14, rim + 0.12, slate, roofs[1]);
  course(1.21, rim + 0.12, rim + 0.21, silver, slate);
  const penthouse = [];
  for (let i = 0; i < bays; i++) {
    const open = i % 4 === 0, depth = open ? -3.18 : -0.69;
    const f = chord(i, 1, depth);
    penthouse.push(at(i - 0.5, depth - 0.12));
    // Add the far jamb only where the next bay changes depth.
    if (open || (i + 1) % 4 === 0) penthouse.push(at(i + 0.5, depth - 0.12));
    windowGroup(glass, f, rim + 0.21, top - 0.48, 3 * i, 3, false);
    f.band(0, f.length, top - 1.16, top - 1.06, 0.12, tires);
    if (!open) continue;
    const rail = chord(i, 1, -0.72);
    rail.panel(0, rail.length, rim + 0.33, rim + 1.23, windows[1], 0.02, sky);
    rail.band(0, rail.length, rim + 1.23, rim + 1.31, 0.095, silver, -0.055);
    for (const u of [0, rail.length / 2, rail.length]) {
      rail.band(u - 0.045, u + 0.045, rim + 0.21, rim + 1.3, 0.075, slate, -0.08);
    }
  }
  mass.block(penthouse, { base: rim + 0.2, top: top - 0.44, tone: tires, edges: false });
  course(0.16, top - 0.49, top - 0.23, slate);
  mass.block(circle(0.31), { holes: [circle(-0.19).reverse()], base: top - 0.23,
    top, tone: roofs[1], roof: silver, edges: false });
  roofSheets(decks, circle(-0.17), top - 0.21, 0, 0.31);
  rotundaRoof(mass, decks, at, circle, radius, top);
}

// The central drum and the annular plant deck are visible from above
// the boulevard. Leave a service gap between banks of condensers.
function rotundaRoof(mass, decks, at, circle, radius, top) {
  const drum = circle(7.63 - radius);
  mass.block(drum, { base: top - 0.23, top: top + 0.92, tone: slate, edges: false });
  mass.block(circle(7.76 - radius), { base: top + 0.87, top: top + 1.01, tone: roofs[1], edges: false });
  roofSheets(decks, drum, top + 1.025, 0, 0.36);

  const radial = (station, r, width) => {
    const a = station - width / 2, b = station + width / 2;
    return face(mass, at(a, r - radius), at(b, r - radius));
  };
  for (let i = 0; i < 8; i++) {
    const light = radial(i * 4 + 1, 16.45, 0.58);
    const w = light.length;
    mass.loft(light.rect(0, w, 0, -1.44), light.rect(0.19, w - 0.19, -0.52, -1.23),
      top - 0.22, top + 0.29, silver, { cap: true });
    for (let j = -2; j <= 2; j++) {
      const unit = radial(i * 4 + j * 0.65, 10.75, 0.55);
      const span = unit.length;
      unit.band(-0.04, span + 0.04, top - 0.23, top - 0.05, 0.04, tires, -1.32);
      unit.band(0, span, top - 0.05, top + 0.86, 0, FRONTAGE.paint[1], -1.19);
      unit.panel(0.13, span - 0.13, top + 0.09, top + 0.75, slate, 0.016);
      const [x, z] = unit.point(span / 2, -0.59);
      const grille = Array.from({ length: 10 }, (_, k) =>
        [x + 0.4 * Math.cos(k * Math.PI / 5), z + 0.4 * Math.sin(k * Math.PI / 5)]);
      mass.block(grille, { base: top + 0.85, top: top + 0.93, tone: recess, edges: false });
    }
  }
}
