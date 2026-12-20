import { STREET } from './Podium.js';
import { FRONTAGE } from '../materials.js';
import { brickFace, face } from './StreetFront.js';

const { tires, recess, slate, windows, officeGlass, sky, silver, cornice, masonry, roofs } = FRONTAGE;

// Three lights between dark jambs. Keep the reflections in the tower
// glazing batch, with a continuous head and sill behind the mullions.
function windowGroup(glass, f, bottom, top, seed, count = 3) {
  const { length: w, point, panel, band } = f;
  const pitch = w / count;
  panel(0, w, bottom, top, tires, 0);
  for (let i = 0; i < count; i++) {
    const a = pitch * i;
    const tint = officeGlass[(seed + i) % 4];
    glass.panel(point(a + 0.057), point(a + pitch - 0.057), bottom + 0.1, top - 0.1,
      windows[2], 0.036, (seed + i) % 5 ? tint : sky);
  }
  for (const y of [bottom + 0.54, top - 0.57]) panel(0, w, y, y + 0.085, tires, 0.055);
  for (const u of [0, w]) band(u - 0.065, u + 0.065, bottom, top, 0.14, tires);
}

// The original structure has a brick and storefront base with an
// inserted mezzanine. The street-facing bays alternate glass and solid
// infill above it. Set out both from the same radial column grid.
export function rotunda(mass, bricks, glass, { box, top }, shadows) {
  const x = (box.minX + box.maxX) / 2, z = (box.minZ + box.maxZ) / 2;
  const radius = (box.maxX - box.minX + box.maxZ - box.minZ) / 4;
  const bays = 32, step = 2 * Math.PI / bays;
  const at = (i, offset) => [x + (radius + offset) * Math.cos(i * step), z + (radius + offset) * Math.sin(i * step)];
  const chord = (i, span, offset) => face(mass, at(i - span / 2, offset), at(i + span / 2, offset));
  const circle = offset => Array.from({ length: bays * 3 }, (_, i) => at(i / 3, offset));
  const course = (offset, base, high, tone, roof = tone) =>
    mass.block(circle(offset), { base, top: high, tone, roof, soffit: true, edges: false });
  const shoulder = 8.48, rim = top - 3.83;
  shadows.disc(x, STREET, z, radius - 0.1, 1.84, 0.68, 64);
  course(-0.73, 0, shoulder, recess);
  course(-0.035, 0, 0.12, recess);

  // Curved brick piers return to deeply set flat shopfronts. Continue
  // the running bond around the cylinder instead of restarting each bay.
  function brickArc(from, to, low, high) {
    const n = Math.ceil((to - from) * 3);
    const outer = Array.from({ length: n + 1 }, (_, i) => at(from + (to - from) * i / n, -0.06));
    mass.block([...outer, at(to, -0.86), at(from, -0.86)],
      { base: low, top: high, tone: masonry[0], edges: false, soffit: true });
    for (let i = 0; i < n; i++) {
      const offset = ((from + (to - from) * i / n) * step * radius) % 1.76;
      brickFace(bricks, outer[i], outer[i + 1], high, masonry[0], low, { offset });
    }
  }
  for (let i = 0; i < bays; i++) {
    if (i % 2 === 0) {
      brickArc(i + 0.64, i + 1.36, 0, 4.62);
      const f = chord(i, 1.32, -0.24);
      windowGroup(glass, f, 0.12, 4.62, i, 4);
      f.band(0, f.length, 4.13, 4.62, 0.19, tires, -0.38);
      for (const u of [0, f.length]) f.band(u - 0.13, u + 0.13, 0.12, 4.62, 0.2, masonry[2], -0.42);
      // The entrance faces the turning court, away from the public walk.
      if (i === 14) {
        const { band, rect, length: w } = f;
        mass.loft(rect(-0.34, w + 0.34, 2.05, -0.35), rect(-0.09, w + 0.09, 0.4, -0.35),
          3.22, 4.86, slate, { cap: true, soffit: true });
        band(-0.34, w + 0.34, 2.99, 3.22, 2.05, tires, -0.35);
        band(w / 2 - 0.06, w / 2 + 0.06, 0, 2.99, 0.14, tires);
        band(0, w, 2.78, 2.98, 0.16, tires);
        for (const side of [-1, 1]) {
          const u = w / 2 + side * 0.19;
          band(u - 0.03, u + 0.03, 0.82, 1.71, 0.22, silver, 0.07);
        }
        const [ax, az] = f.point(w / 2, 0.24);
        shadows.pad(ax, STREET, az, w, 0.48, Math.PI / 2 - i * step, 1.76, 0.34);
      }
    }
    brickArc(i - 0.5, i + 0.5, 4.62, 5.16);
    brickArc(i + 0.33, i + 0.67, 5.16, 7.74);
    brickArc(i - 0.5, i + 0.5, 7.74, shoulder);
    const loft = chord(i, 0.69, -0.26);
    windowGroup(glass, loft, 5.16, 7.74, i);
    loft.band(0, loft.length, 5.08, 5.18, 0.33, masonry[2]);
  }
  course(0.04, 4.75, 4.86, masonry[2]);
  course(0.06, shoulder - 0.24, shoulder - 0.11, masonry[1]);
  course(0.11, shoulder - 0.11, shoulder, cornice);

  // Five exposed tiers of tripartite windows and grey stucco panels,
  // separated by round piers and the projecting edges of the floor slabs.
  const tiers = 5, pitch = (rim - shoulder) / tiers;
  course(-0.89, shoulder, rim, tires);
  for (let i = 0; i < bays; i++) {
    const [px, pz] = at(i - 0.5, -0.37);
    const column = Array.from({ length: 10 }, (_, k) => {
      const a = k * Math.PI / 5;
      return [px + 0.26 * Math.cos(a), pz + 0.26 * Math.sin(a)];
    });
    mass.block(column, { base: shoulder, top: rim, tone: recess, edges: false });
    const f = chord(i, 1, -0.57);
    const w = f.length;
    for (let j = 0; j < tiers; j++) {
      const y = shoulder + j * pitch;
      if (i % 2 === 0) {
        windowGroup(glass, f, y + 0.08, y + pitch - 0.18, i + j * 3);
      } else {
        f.panel(0, w, y, y + pitch, windows[2], 0);
        for (const k of [0, 1]) {
          const base = y + 0.19 + k * (pitch - 0.54) / 2;
          f.panel(0.085, w - 0.085, base, base + (pitch - 0.54) / 2 - 0.035, windows[1], 0.035, windows[3]);
        }
      }
    }
  }
  for (let j = 1; j < tiers; j++) {
    const y = shoulder + j * pitch;
    course(0.32, y - 0.24, y + 0.1, slate);
    course(0.35, y + 0.06, y + 0.13, silver);
  }

  // A wide, flared apron casts a deep shadow below the penthouse.
  mass.loft(circle(-0.18), circle(1.12), rim - 0.53, rim - 0.12, recess, { soffit: true });
  course(1.16, rim - 0.12, rim + 0.16, windows[1], roofs[1]);
  course(1.18, rim + 0.12, rim + 0.21, silver);
  course(-1.21, rim + 0.21, top - 0.36, tires);
  for (let i = 0; i < bays; i++) {
    const f = chord(i, 1, -0.95);
    windowGroup(glass, f, rim + 0.21, top - 0.4, 3 * i, 3);
    if (i % 4 === 0) f.band(0, f.length, rim + 0.22, rim + 1.47, 0.13, slate);
  }
  course(0.24, top - 0.44, top - 0.09, slate);
  // Keep the lid thin at the skyline. The recessed deck and its
  // perimeter flashing are visible from the higher approaches.
  const coping = (outer, inner, low, high, tone) => mass.block(circle(outer), {
    holes: [circle(inner).reverse()], base: low, top: high, tone, edges: false,
  });
  coping(0.31, -0.16, top - 0.09, top, silver);
  coping(-0.16, -0.58, top - 0.09, top - 0.055, recess);
  course(-0.58, top - 0.09, top - 0.068, roofs[1]);
  const span = radius - 0.64;
  for (let i = -8; i <= 8; i++) {
    const u = i * 1.95, half = Math.sqrt(span * span - u * u);
    const seam = face(mass, [x + u, z - half], [x + u, z + half]);
    seam.band(0, 2 * half, top - 0.07, top - 0.049, 0.065, roofs[0]);
  }
}
