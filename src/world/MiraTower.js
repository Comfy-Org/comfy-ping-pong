// Studio Gang's MIRA elevations repeat over eleven stories. The plan stays
// inside the two mapped parts. Bay travel, balcony depth and crown setback
// are estimates from the Spear and Folsom street photographs.
export function buildMira(tower, podium, batch, walls, solid) {
  const finish = (color, glow, roughness) => {
    const mat = solid(color, roughness);
    mat.emissive.set(color);
    mat.emissiveIntensity = glow;
    return mat;
  };
  const white = finish('#f3f6ff', .37, .52);
  const soffit = finish('#a3acbc', .13);
  const recess = finish('#263447', .12);
  const glass = ['#243e5e', '#365879', '#50789e', '#77a5c2', '#a1c7d9']
    .map(c => finish(c, .32, .26));

  // Use the same clockwise edges for the inset walls and the folded bands.
  function inset(ring, scale) {
    const points = walls(ring).map(w => w.origin);
    const cx = points.reduce((sum, p) => sum + p[0], 0) / points.length;
    const cz = points.reduce((sum, p) => sum + p[1], 0) / points.length;
    return points.map(([x, z]) => [cx + (x - cx) * scale, cz + (z - cz) * scale]);
  }

  const base = 5;
  const floors = 39;
  const roof = tower.h - 6;
  const pitch = (roof - base) / floors;
  const core = inset(tower.ring, .86);
  const perimeter = walls(core);
  batch.floor(soffit, core, roof);
  const bayCount = w => Math.round(w.length / 5.8);
  for (const w of perimeter) {
    const count = bayCount(w);
    const step = w.length / count;
    w.panel(recess, 0, w.length, 0, base, 0);
    for (let i = 0; i < count; i++) {
      const x = i * step;
      w.box(white, x, x + .55, 0, base - .35, 0, 1.3);
      for (let k = 0; k < 3; k++) {
        const left = x + .55 + k * (step - .55) / 3;
        const right = left + (step - .55) / 3 - .1;
        w.panel(glass[1], left, right, .16, 3.45, .04);
        w.panel(glass[2], left, right, 3.57, base - .35, .04);
      }
    }
    w.box(white, 0, w.length, base - .35, base - .02, 0, 1.3);
  }

  // Cap only the projecting triangles. The glass and balcony backs close
  // the core between levels without a stack of full footprint slabs.
  const lift = (p, h) => [p[0], p[1] + h, p[2]];
  for (let level = 0; level < floors; level++) {
    const y = base + pitch * level;
    perimeter.forEach((w, side) => {
      const count = bayCount(w);
      const width = w.length / count;
      const angle = 2 * Math.PI * level / 11 + side * Math.PI / 2;
      const travel = Math.sin(angle);
      const depth = 1.8 + .65 * Math.cos(angle);
      for (let i = 0; i < count; i++) {
        const a = w.point(i * width, y, 0);
        const b = w.point((i + .5 + .38 * travel) * width, y, depth);
        const c = w.point((i + 1) * width, y, 0);
        const balcony = i === 1 || i === count - 2;
        // Short returns reflect the darker neighboring walls. The long
        // faces pick up progressively more sky above the surrounding roofs.
        const tint = Math.floor((level + (i % 3) * 3) / 16) + (i % 3 === 0 ? 1 : 0);
        facet(a, b, travel, tint, balcony);
        facet(b, c, -travel, tint, balcony);
        batch.triangle(soffit, a, b, c);
        const top = balcony ? .26 : pitch - .025;
        batch.triangle(soffit, lift(a, top), lift(c, top), lift(b, top));
        if (balcony) w.panel(glass[0], i * width, (i + 1) * width, y + top, y + pitch, 0);
      }
    });
  }

  function facet(a, b, turn, tint, balcony) {
    const strip = (mat, low, high, left = a, right = b) =>
      batch.quad(mat, lift(left, low), lift(right, low), lift(right, high), lift(left, high));
    if (balcony) {
      strip(white, 0, .26);
      strip(glass[2], .26, 1.13);
      strip(white, 1.13, 1.2);
      return;
    }
    const split = t => [a[0] + t * (b[0] - a[0]), a[1], a[2] + t * (b[2] - a[2])];
    const pane = glass[tint + (turn > 0 ? 1 : 0)];
    const jamb = split(turn < -.6 ? .3 : .065);
    strip(white, 0, .96);
    strip(white, .96, pitch, a, jamb);
    strip(pane, .96, pitch, jamb, split(.55));
    strip(recess, .96, pitch, split(.55), split(.575));
    strip(pane, .96, pitch, split(.575), b);
  }

  // Recessed rooftop screen and the lower, straight-sided residential wing.
  const crown = inset(tower.ring, .68);
  for (const w of walls(crown)) {
    w.panel(soffit, 0, w.length, roof, tower.h, 0);
    for (let i = 0; i < 6; i++) {
      w.panel(recess, (i + .08) * w.length / 6, (i + .92) * w.length / 6, roof + .6, tower.h - .6, .06);
    }
  }
  batch.floor(soffit, crown, tower.h);
  const wing = inset(podium.ring, .95);
  for (const w of walls(wing)) {
    const step = w.length / 8;
    for (let i = 0; i < 8; i++) {
      w.panel(glass[i % 3], i * step, (i + 1) * step, 0, podium.h, 0);
      w.panel(white, i * step, i * step + .52, 0, podium.h, .05);
    }
    for (let i = 1; i <= 11; i++) {
      const top = podium.h * i / 11;
      w.box(white, 0, w.length, top - 1, top, 0, .62);
    }
  }
  batch.floor(soffit, wing, podium.h);
}
