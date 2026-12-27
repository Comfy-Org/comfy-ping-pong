// Studio Gang's MIRA, from Jason O'Rear's Folsom and Spear elevations.
// The bay pattern repeats over eleven floors. Splays, screen height and
// recess depths are estimates inside the two mapped parts.
export function buildMira(tower, podium, batch, walls, solid, glass) {
  const finish = (color, glow, roughness) => {
    const mat = solid(color, roughness);
    mat.emissive.set(color);
    mat.emissiveIntensity = glow;
    return mat;
  };
  const white = finish('#eef1f5', .38, .52);
  const soffit = finish('#9ca4ad', .17);
  const recess = finish('#26303b', .12);
  const rail = finish('#879196', .38, .4);
  const guard = finish('#819bad', .23, .29);
  guard.transparent = true;
  guard.opacity = .32;
  guard.depthWrite = false;

  function inset(ring, scale) {
    const points = walls(ring).map(w => w.origin);
    const cx = points.reduce((sum, p) => sum + p[0], 0) / points.length;
    const cz = points.reduce((sum, p) => sum + p[1], 0) / points.length;
    return points.map(([x, z]) => [cx + (x - cx) * scale, cz + (z - cz) * scale]);
  }

  const base = 5, floors = 39;
  const roof = tower.h - 6;
  const pitch = (roof - base) / floors;
  const core = inset(tower.ring, .86);
  const perimeter = walls(core);
  const bayCount = w => Math.round(w.length / 5.8);
  const windows = [1.19, 1.04, .92], shaded = [.52, .53, .50];
  // Above the adjacent roofs more skylight reaches the upper windows.
  const daylight = Array.from({length: floors}, (_, i) => {
    const t = i / (floors - 1);
    return [1.19 + .81 * t, 1.04 + .57 * t, .92 + .32 * t];
  });
  // Reuse the Spear glass batch. Each fold gets its own reflection normal,
  // while panes in the same bay share a ceiling and room lighting.
  function lights(w, a, b, lo, hi, depth, column, row, filter, glow = 0) {
    const panes = Math.max(1, Math.round((b - a) / 1.58));
    glass.addPanel(w, [a, b], [lo, hi], {
      columns: [column, column + panes], rows: [row, row + 1],
      depth, filter, interiorGlow: glow,
    });
    for (let j = 1; j < panes; j++) {
      const u = a + (b - a) * j / panes;
      w.panel(recess, u - .027, u + .027, lo, hi, depth + .035);
    }
  }

  // Tall retail lights return around the corner behind a continuous
  // white brow. The piers sit forward of the recessed window line.
  for (const w of perimeter) {
    const count = bayCount(w), step = w.length / count;
    for (let i = 0; i < count; i++) {
      const x = i * step;
      w.box(white, x, x + .51, 0, base - .36, -.24, .73);
      w.box(recess, x + .51, x + step, 0, .22, -.22, .04);
      lights(w, x + .51, x + step, .22, base - .36, -.14, 5 * i, 0, shaded, i % 3 === 1 ? .31 : .04);
      w.panel(recess, x + .51, x + step, 3.32, 3.44, -.09);
    }
    w.box(white, 0, w.length, base - .36, base, -.24, 1.16);
    w.panel(soffit, 0, w.length, roof, roof + .87);
  }

  function facade(w, turn, level, bay, balcony) {
    const y = base + pitch * level, end = w.length;
    if (balcony) {
      w.panel(white, 0, end, y, y + .29);
      w.panel(guard, 0, end, y + .29, y + 1.26);
      w.panel(rail, 0, end, y + 1.26, y + 1.31);
      w.panel(rail, 0, .038, y + .29, y + 1.26, .012);
      return;
    }
    // Narrow returns have more opaque cladding as the bay swings past.
    // A folded sill and two jambs enclose each recessed glass plane.
    const jamb = Math.min(end * .52, .15 + Math.max(0, -turn) * 1.02);
    const a = jamb, b = end - .052;
    const lo = y + .89, hi = y + pitch - .053;
    w.panel(white, 0, end, y, lo);
    w.panel(white, 0, a, lo, hi);
    w.panel(white, b, end, lo, hi);
    w.panel(soffit, 0, end, hi, y + pitch);
    const lip = (u, h, v, k) => batch.quad(recess,
      w.point(u, h, 0), w.point(v, k, 0), w.point(v, k, -.105), w.point(u, h, -.105));
    lip(a, lo, b, lo);
    lip(b, lo, b, hi);
    lip(b, hi, a, hi);
    lip(a, hi, a, lo);
    lights(w, a, b, lo, hi, -.105, bay, level + 1, turn < -.55 ? shaded : daylight[level]);
  }

  // End bays on adjoining elevations share a moving corner. The roof
  // parapet follows the last fold, including the balcony openings.
  batch.floor(soffit, core, roof);
  for (let level = 0; level < floors; level++) {
    const y = base + pitch * level;
    const phase = 2 * Math.PI * level / 11;
    const corners = inset(tower.ring, .936 + .023 * Math.cos(phase));
    const outline = [], facets = [];
    perimeter.forEach((w, side) => {
      const count = bayCount(w), width = w.length / count;
      const angle = phase + side * Math.PI / 2;
      const travel = Math.sin(angle);
      const depth = 1.9 + .48 * Math.cos(angle);
      const plan = (u, d) => {
        const [x, , z] = w.point(u, 0, d);
        return [x, z];
      };
      for (let i = 0; i < count; i++) {
        const first = i === 0, last = i === count - 1;
        const a = first ? corners[side] : plan(i * width, 0);
        const b = plan((i + .5 + .34 * travel) * width, depth);
        const c = last ? corners[(side + 1) % perimeter.length] : plan((i + 1) * width, 0);
        const balcony = i === 1 || i === count - 2;
        const column = 5 * (side * 8 + i);
        outline.push(a, b);
        facets.push([travel, column, balcony], [-travel, column + 3, balcony]);

        // Close just the projecting parts between floors. The corner
        // triangles join the two end bays back to the inset slab.
        const cap = (h, mat) => {
          const at = ([x, z]) => [x, h, z];
          batch.triangle(mat, at(a), at(b), at(c));
          if (first || last) batch.triangle(mat, at(a), at(c), w.point(first ? 0 : w.length, h, 0));
        };
        cap(y, soffit);
        cap(y + (balcony ? .29 : pitch - .02), recess);
        if (level === floors - 1) {
          if (balcony) cap(roof, soffit);
          cap(roof + .87, white);
        }
        if (balcony) {
          lights(w, i * width, (i + 1) * width, y + .29, y + pitch, 0, column, level + 1, shaded);
        }
      }
    });
    walls(outline).forEach((w, i) => {
      const [turn, column, balcony] = facets[i];
      facade(w, turn, level, column, balcony);
      if (level === floors - 1) w.panel(white, 0, w.length, roof, roof + .87);
    });
  }

  // A light screen, recessed ventilation strips and a separate coping
  // keep the plant inside the mapped roof height.
  const crown = inset(tower.ring, .68);
  for (const w of walls(crown)) {
    w.panel(soffit, 0, w.length, roof, tower.h);
    for (let i = 0; i < 6; i++) {
      w.panel(recess, (i + .08) * w.length / 6, (i + .92) * w.length / 6, roof + .6, tower.h - .6, .06);
    }
    w.box(white, 0, w.length, tower.h - .43, tower.h, 0, .22);
  }
  batch.floor(soffit, crown, tower.h);

  // The straight wing shares the same glazing behind its white frame.
  const wing = inset(podium.ring, .95);
  for (const w of walls(wing)) {
    const step = w.length / 8;
    for (let i = 0; i < 8; i++) {
      glass.addPanel(w, [i * step, (i + 1) * step], [0, podium.h], {
        columns: [i * 4, i * 4 + 4], rows: [0, 11], depth: 0, filter: windows,
      });
      w.box(white, i * step, i * step + .52, 0, podium.h, 0, .24);
      for (let j = 1; j < 4; j++) {
        const u = (i + j / 4) * step;
        w.panel(recess, u - .034, u + .034, 0, podium.h, .05);
      }
    }
    for (let i = 1; i <= 11; i++) {
      const top = podium.h * i / 11;
      w.box(white, 0, w.length, top - 1, top, 0, .62);
    }
  }
  batch.floor(soffit, wing, podium.h);
}
