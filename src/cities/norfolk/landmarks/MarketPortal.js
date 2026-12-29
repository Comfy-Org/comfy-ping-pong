import { Color } from 'three';
import { FRONTAGE, flagColors } from '../materials.js';
import { face, lights } from './StreetFront.js';

const { bronze, cornice, lintel, precast, recess, slate, tires } = FRONTAGE;

// Wrap the dark stone courses into the entrance. The joint bed is
// continuous behind the eased edges, even at the return to the doors.
function surround(mass, f, back) {
  const { band, rect, length: w } = f;
  const slab = (a, b, bottom, top, depth, tone) => {
    const inner = rect(a + 0.016, b - 0.016, 0.162, depth);
    const outer = rect(a, b, 0.19, depth);
    mass.loft(inner, outer, bottom, bottom + 0.024, tone, { soffit: true });
    mass.loft(outer, outer, bottom + 0.024, top - 0.024, tone);
    mass.loft(outer, inner, top - 0.024, top, tone, { cap: true });
  };
  const pitch = (w - 3.08) / 3;
  band(0, w, 3.16, 3.68, 0.118, tires, back);
  for (let j = 0; j < 3; j++) {
    const a = 1.54 + j * pitch;
    slab(a + 0.009, a + pitch - 0.009, 3.165, 3.668, -0.11, j === 1 ? recess : slate);
    band(a + 0.012, a + pitch - 0.012, 3.122, 3.16, 0.196, bronze, back);
  }
  for (const l of [0, w - 1.54]) {
    band(l + 0.035, l + 1.505, 0, 3.68, 0.118, tires, back);
    for (let j = 0; j < 4; j++) {
      slab(l, l + 1.54, j * 0.79, (j + 1) * 0.79 - 0.016, back, j % 2 ? slate : recess);
    }
    slab(l, l + 1.54, 3.165, 3.668, back, slate);
  }
}

// The six leaves meet in pairs above the two existing ribbed mats.
// Keep the pull plates behind the mapped sill, even at the ends.
function doors(mass, panes, wall, back) {
  const { point, band, length: w } = wall;
  const f = face(mass, point(1.54, back), point(w - 1.54, back));
  const pitch = f.length / 6;
  lights(panes, f, 0, f.length, 0.08, 2.56, 6, tires);
  lights(panes, f, 0, f.length, 2.56, 3.16, 6, bronze, 1);
  f.band(0, f.length, 2.48, 2.61, 0.14, tires);
  for (let j = 0; j < 6; j++) {
    const l = pitch * j, r = l + pitch;
    const pull = j % 2 ? l + 0.19 : r - 0.19;
    f.band(l, l + 0.06, 0.06, 3.16, 0.13, tires);
    f.band(r - 0.06, r, 0.06, 3.16, 0.13, tires);
    f.band(l + 0.06, r - 0.06, 0.06, 0.32, 0.12, slate);
    // The threshold and closer are split at the meeting stiles.
    f.band(l + 0.036, r - 0.036, 0.055, 0.078, 0.235, FRONTAGE.silver);
    f.panel(l + 0.073, r - 0.073, 0.097, 0.283, FRONTAGE.paint[6], 0.126);
    const hinge = j % 2 ? r - 0.22 : l + 0.22;
    f.band(hinge - 0.151, hinge + 0.151, 2.398, 2.494, 0.171, bronze, 0.061);
    f.band(pull - 0.09, pull + 0.09, 0.91, 1.59, 0.14, flagColors[4], 0.06);
    for (const y of [1.02, 1.44]) f.band(pull - 0.025, pull + 0.025, y, y + 0.04, 0.21, bronze, 0.14);
    f.band(pull - 0.023, pull + 0.023, 1.02, 1.48, 0.24, bronze, 0.2);
  }
  band(0, w, 0, 0.055, 0, slate, back);
  // The two mats finish on a raised stone sill. Run the fall down
  // to the fan paving in six pieces aligned with the door leaves.
  for (let j = 0; j < 6; j++) {
    const l = 1.54 + j * pitch, r = l + pitch;
    const tread = d => wall.rect(l + 0.007, r - 0.007, d, -0.17);
    mass.loft(tread(0.54), tread(0.018), 0.012, 0.057, j % 2 ? slate : recess, { cap: true });
  }
  surround(mass, wall, back);
}

// The straight mullions spring into two nested arches. Cut each
// horizontal slice at both radii so the bars keep their width at
// the crown. The dark surround follows the same centre as the stone.
function fanlight(mass, panes, wall, x, radius, spring, inset) {
  const f = face(mass, wall.point(0, inset), wall.point(x * 2, inset));
  const r = radius - 0.42;
  panes.panel(f.point(x - r), f.point(x + r), 4.58, spring + r, FRONTAGE.lancet, 0.06, FRONTAGE.officeGlass[1]);
  for (let i = -5; i <= 5; i += 2) {
    const u = x + r * i / 5;
    f.band(u - 0.044, u + 0.044, 4.59, spring, 0.14, slate);
  }
  for (let i = 1; i <= 4; i++) {
    const y = 4.59 + (spring - 4.59) * i / 4;
    f.band(x - r, x + r, y - 0.044, y + 0.044, 0.13, slate);
  }
  for (const side of [-1, 1]) {
    const arc = (inner, outer, depth, tone) => {
      const span = (r, y) => Math.sqrt(Math.max(0, r * r - y * y));
      const section = y => {
        const l = x + side * span(inner, y), h = x + side * span(outer, y);
        return f.rect(Math.min(l, h), Math.max(l, h), depth, 0.025);
      };
      const heights = Array.from({ length: 17 }, (_, i) => inner * Math.sin(i * Math.PI / 32));
      heights.push((inner + outer) / 2, outer);
      for (let i = 1; i < heights.length; i++) {
        const a = heights[i - 1], b = heights[i];
        mass.loft(section(a), section(b), spring + a, spring + b, tone);
      }
    };
    arc(r, radius + 0.06, 0.09, recess);
    for (const u of [r / 5, 3 * r / 5, r]) arc(u - 0.045, u + 0.045, 0.145, slate);
    const spoke = d => f.rect(x + side * d - 0.058, x + side * d + 0.058, 0.13, 0.04);
    const a = r / Math.sqrt(2);
    mass.loft(spoke(a / 5), spoke(a), spring + a / 5, spring + a, slate);
  }
  f.band(x - 0.04, x + 0.04, spring + r / 5, spring + r, 0.13, slate);
}

// A blank enamel fascia between rolled bronze lips. The shallow
// concentric steps below it frame the downlights above the stone fan.
function canopy(mass, { point }, x, radius, inset) {
  const bow = r => Array.from({ length: 33 }, (_, i) => {
    const a = Math.PI * i / 32;
    return point(x - r * Math.cos(a), inset + (r - 0.52) * Math.sin(a));
  });
  const rim = (r, base, top, tone) => mass.block(bow(r), { base, top, tone, soffit: true, edges: false });
  rim(radius + 0.19, 3.64, 4.66, lintel);
  for (const y of [3.59, 4.62]) {
    rim(radius + 0.25, y, y + 0.07, bronze);
    rim(radius + 0.32, y + 0.07, y + 0.15, cornice);
    rim(radius + 0.27, y + 0.15, y + 0.19, precast);
  }
  rim(radius + 0.04, 3.54, 3.59, precast);
  rim(radius - 0.09, 3.5, 3.54, cornice);
  // Radial seams in the enamel face stop at the two rolled lips.
  const edge = bow(radius + 0.19);
  for (let j = 4; j < 32; j += 4) {
    const cut = i => edge[i].map((p, k) => p * 0.034 + edge[j][k] * 0.966);
    mass.panel(cut(j - 1), cut(j + 1), 3.78, 4.62, cornice, 0.006);
  }
  // The inner ceiling is recessed inside a double half-round rim.
  // Both ends die into the straight lintel, clear of the downlights.
  const halfRing = (outer, inner, base, top, tone) => {
    const arc = r => Array.from({ length: 25 }, (_, i) => {
      const a = i * Math.PI / 24;
      return point(x - r * Math.cos(a), 0.146 + 0.59 * r * Math.sin(a));
    });
    mass.block([...arc(outer), ...arc(inner).reverse()], { base, top, tone, soffit: true, edges: false });
  };
  halfRing(1.926, 1.564, 3.442, 3.501, precast);
  halfRing(1.952, 1.896, 3.424, 3.5, bronze);
  halfRing(1.613, 1.548, 3.402, 3.485, cornice);
  halfRing(1.548, 1.496, 3.432, 3.501, bronze);
  const opal = new Color(lintel).multiplyScalar(2.8);
  function downlight(u, d, y) {
    const disc = r => Array.from({ length: 10 }, (_, j) =>
      point(u + r * Math.sin(j * Math.PI / 5), d + r * Math.cos(j * Math.PI / 5)));
    mass.block(disc(0.17), { base: y - 0.04, top: y, tone: bronze, soffit: true, edges: false });
    mass.block(disc(0.115), { base: y - 0.05, top: y - 0.04, tone: opal, soffit: true, edges: false });
  }
  // Clear the projecting stone lintel at both ends of the arc.
  for (const i of [-2, -1, 0, 1, 2]) {
    const angle = i * Math.PI / 7;
    downlight(x + 3.04 * Math.sin(angle), inset + 2.72 * Math.cos(angle), 3.5);
  }
  for (const i of [-1, 0, 1]) {
    downlight(x + i * 2.52, -1.25, 3.12);
    downlight(x + i * 0.47, i ? 0.53 : 0.69, 3.5);
  }
}

export function marketPortal(mass, panes, f, top, vestibule) {
  const { band, rect, length: w } = f;
  const x = w / 2, radius = x - 1.54, spring = top - 6.32;
  const back = -vestibule + 0.04, inset = -1.12;
  doors(mass, panes, f, back);
  band(1, w - 1, 3.68, top, inset, recess, back);
  fanlight(mass, panes, f, x, radius, spring, inset);
  for (const side of [-1, 1]) {
    const l = side < 0 ? 0 : w - 1.54;
    band(l, l + 1.54, 3.68, spring, 0.34, precast, back);
    for (let y = 4.8; y < spring; y += 1.73) band(l, l + 1.54, y, y + 0.045, 0.36, cornice, inset);
    // Dress the underside of the stone arch with radial joints.
    const section = (i, front, depth) => {
      const u = x + side * radius * Math.cos(i * Math.PI / 32);
      return rect(side < 0 ? 0 : u, side < 0 ? u : w, front, depth);
    };
    const y = i => spring + radius * Math.sin(i * Math.PI / 32);
    for (let j = 0; j < 16; j++) {
      mass.loft(section(j, 0.34, inset), section(j + 1, 0.34, inset), y(j), y(j + 1), precast);
      if (j % 4 === 0) {
        const joint = i => {
          const u = x + side * (radius - 0.014) * Math.cos(i * Math.PI / 32);
          return rect(u - 0.02, u + 0.02, 0.35, inset);
        };
        mass.loft(joint(j), joint(j + 0.11), y(j), y(j + 0.11), bronze);
      }
    }
  }
  band(0, w, spring + radius, top + 1.2, 0.34, precast, inset);
  band(0, w, top - 0.29, top + 0.24, 0.47, cornice, -0.83);
  // The projecting arch has a stepped crown. The apron at the
  // bottom of the projection pitches back into the stone wall.
  band(-0.14, w + 0.14, top + 0.81, top + 1.16, 0.48, lintel, -0.48);
  mass.loft(rect(-0.14, w + 0.14, 0.48, -0.48), rect(-0.31, w + 0.31, 0.68, -0.64),
    top + 1.16, top + 1.34, cornice, { soffit: true });
  band(-0.34, w + 0.34, top + 1.34, top + 1.43, 0.714, lintel, -0.66);
  band(-0.36, w + 0.36, top + 1.43, top + 1.48, 0.739, slate, -0.68);
  canopy(mass, f, x, radius, inset);
}
