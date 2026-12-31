import * as THREE from 'three';
import { FRONTAGE, flagColors, lampBrass, leafTints, planterFinish } from '../materials.js';
import { Parts } from '../landmarks/parts.js';

const TAU = Math.PI * 2;
const greens = leafTints.map(t => new THREE.Color(t));
const { bronze, cornice, lintel, precast, slate } = FRONTAGE;

// Bake the colour into each piece so the whole row shares one mesh.
export function tinted(g, tone) {
  const color = new THREE.Color(tone);
  const rgb = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3);
  for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, color.r, color.g, color.b);
  return g.setAttribute('color', rgb);
}

// Strap leaves rise from a dark centre, arch outwards and fold down
// at the tips. Colour the base of each blade in the shade of its neighbours.
export function tuft(batch, x, y, z, size, seed, bloom) {
  const points = [], colors = [];
  const vertex = ([a, b, c], tint, light) => {
    points.push(a, b, c);
    colors.push(tint.r * light, tint.g * light, tint.b * light);
  };
  for (let i = 0; i < 14; i++) {
    const angle = seed + i * 2.4, u = Math.cos(angle), v = Math.sin(angle);
    const reach = size * (0.48 + 0.04 * i);
    const h = size * (1.34 - 0.046 * i + 0.14 * Math.sin(angle * 3));
    const at = (r, rise, w) => [u * reach * r - v * size * w, h * rise, v * reach * r + u * size * w];
    const base = at(0.04, 0, 0), l = at(0.36, 0.86, -0.094), r = at(0.36, 0.86, 0.094);
    const mid = at(0.32, 0.94, 0), tip = at(1, 1.18 - i * 0.057 + 0.1 * Math.cos(angle), 0);
    const color = greens[i % greens.length];
    for (const [a, b, c, light] of [[base, l, mid, 0.31], [base, mid, r, 0.31],
      [tip, mid, l, 1.4], [tip, r, mid, 1.4]]) {
      vertex(a, color, light);
      vertex(b, color, b === mid ? 1.3 : 0.89);
      vertex(c, color, c === mid ? 1.3 : 0.89);
    }
  }
  // A skirt of broad leaves fills the space below the upright blades.
  // Fold each side down off the midrib, then turn the point out over
  // the mulch. The short leaves also fill gaps along the stair beds.
  for (let j = 0; j < 7; j++) {
    const t = seed + j * TAU / 7, u = Math.cos(t), v = Math.sin(t);
    const len = size * (0.85 + 0.13 * Math.sin(4 * t));
    const at = (d, h, w) => [len * (u * d - v * w), size * h, len * (v * d + u * w)];
    const tint = greens[(j + 2) % greens.length];
    const root = at(0, 0.035, 0), fold = at(0.54, 0.62, 0);
    const end = at(1, 0.49 + 0.1 * Math.cos(t * 3), 0);
    for (const side of [-1, 1]) {
      const edge = at(0.55, 0.45, side * 0.23);
      vertex(root, tint, 0.22);
      vertex(edge, tint, 0.84);
      vertex(fold, tint, 1.35);
      vertex(fold, tint, 1.35);
      vertex(edge, tint, 0.84);
      vertex(end, tint, 1.09);
    }
  }
  if (bloom) {
    const petal = new THREE.Color(bloom), centre = new THREE.Color(flagColors[2]);
    for (let j = 0; j < 3; j++) {
      const angle = seed + j * TAU / 3;
      const u = Math.cos(angle), v = Math.sin(angle);
      const h = size * (1.46 + j * 0.134 + 0.15 * u);
      const a = u * size * 0.46, b = v * size * 0.46;
      // Cross the stem planes so a flower has support from either walk.
      for (const [dx, dz] of [[0.008, 0], [0, 0.008]]) {
        vertex([0, 0, 0], greens[4], 0.5);
        vertex([a - dx, h, b - dz], greens[1], 1);
        vertex([a + dx, h, b + dz], greens[1], 1);
      }
      // Tilt the flower out towards the walk. Each petal has a narrow
      // throat and a cupped, folded edge around the raised pollen disc.
      const radius = size * (0.238 + 0.039 * v);
      const rim = (t, r, lift) => [a + Math.cos(t) * r,
        h + lift * radius - 0.68 * Math.cos(t - angle) * r, b + Math.sin(t) * r];
      const tipOfStem = [a, h, b], pollen = [a, h + radius * 0.31, b];
      for (let k = 0; k < 6; k++) {
        const t = angle + k * TAU / 6;
        const tip = rim(t, radius * (1 + 0.08 * Math.sin(3 * t)), 0.23);
        const left = rim(t - TAU / 12, radius * 0.29, 0.11);
        const right = rim(t + TAU / 12, radius * 0.29, 0.11);
        vertex(pollen, centre, 1.85);
        vertex(left, centre, 0.71);
        vertex(right, centre, 0.71);
        vertex(tipOfStem, greens[1], 0.54);
        vertex(right, petal, 0.91);
        vertex(left, petal, 0.91);
        vertex(left, petal, 0.93);
        vertex(right, petal, 0.93);
        vertex(tip, petal, 1.38);
        for (const side of [-1, 1]) {
          const fold = rim(t + side * 0.53, radius * 0.61, 0.31);
          vertex(side < 0 ? left : right, petal, 0.93);
          vertex(fold, petal, 1.71);
          vertex(tip, petal, 1.38);
          vertex(fold, petal, 1.71);
          vertex(rim(t + side * 0.29, radius * 0.96, 0.34), petal, 1.52);
          vertex(tip, petal, 1.38);
        }
      }
    }
  }
  batch.add(coloredGeometry(points, colors), x, y, z);
}

function coloredGeometry(points, colors) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(points.length / 3 * 2), 2));
  g.computeVertexNormals();
  return g;
}

// Low fans of broad leaves along the stone edging. In the deeper
// pockets the same leaves climb a spray of flower spikes in pairs.
function stationFlowers(pieces, x, y, z, seed, bloom) {
  const points = [], colors = [];
  const vertex = (p, tint, light) => {
    points.push(...p);
    colors.push(tint.r * light, tint.g * light, tint.b * light);
  };
  // Fold either side away from the ridge. A shorter fold and a
  // turned-up lip give the little tubular blooms their cupped ends.
  const fan = ([u, h, v], angle, length, width, rise, droop, tint) => {
    const c = Math.cos(angle), s = Math.sin(angle);
    const at = (r, w, dy) => [u + length * r * c - width * w * s, h + dy, v + length * r * s + width * w * c];
    const root = [u, h, v], mid = at(.59, 0, rise), tip = at(1, 0, rise - droop);
    for (const side of [-1, 1]) {
      const edge = at(.58, side, rise - width * .56);
      vertex(root, tint, .39); vertex(edge, tint, .94); vertex(mid, tint, 1.51);
      vertex(mid, tint, 1.51); vertex(edge, tint, .94); vertex(tip, tint, 1.24);
    }
  };
  for (let i = 0; i < 11; i++) {
    const a = seed + i * 2.4;
    fan([0, 0, 0], a, .125 + .017 * Math.sin(a * 3), .052, .072 + .009 * i, .044, greens[i % greens.length]);
  }
  if (bloom) {
    const petal = new THREE.Color(bloom), gold = new THREE.Color(flagColors[2]);
    for (let j = 0; j < 5; j++) {
      const a = seed + j * TAU / 5;
      const height = .63 + .113 * Math.sin(a * 2) + .035 * Math.cos(seed);
      const lean = .135 - (height - .51) * .31;
      const stalk = t => [lean * t * Math.cos(a), height * t, lean * t * Math.sin(a)];
      for (const [du, dv] of [[.005, 0], [0, .005]]) {
        const [u, h, v] = stalk(1);
        vertex([0, 0, 0], greens[4], .44);
        vertex([u - du, h, v - dv], greens[0], 1);
        vertex([u + du, h, v + dv], greens[0], 1);
      }
      for (let i = 0; i < 4; i++) {
        for (const side of [0, Math.PI]) {
          fan(stalk(.19 + i * .133), a + i * Math.PI / 2 + side, .127 - i * .018,
            .043 - i * .005, .085, .028, greens[(i + j) % greens.length]);
        }
      }
      for (let i = 0; i < 7; i++) {
        const size = 1 - .1 * i;
        for (let k = 0; k < 3; k++) {
          fan(stalk(.7 + .05 * i), a + i + k * TAU / 3, .049 * size, .02 * size,
            .018, -.016, i === 6 ? gold : petal);
        }
      }
    }
  }
  pieces.add(coloredGeometry(points, colors), x, y, z);
}

// A low kerb under the iron bows. The last stone slopes down beyond
// the socket at each end, finishing level with the transverse drain.
const seatHeight = 0.064;
function stationCurb(quad, u, rim, centres, run, stone) {
  const pitch = centres[1] - centres[0];
  const length = centres.at(-1) + pitch / 2 - 0.003;
  const shoulder = run + 0.024;
  const foot = stone.clone().multiplyScalar(0.42);
  for (const [i, v] of centres.entries()) {
    const left = v - pitch / 2 + 0.003, right = v + pitch / 2 - 0.003;
    const top = stone.clone().multiplyScalar([1.19, 1.06, 1.14][i % 3]);
    const edge = top.clone().multiplyScalar(0.78);
    const section = t => {
      const drop = Math.max(0, Math.abs(t) - shoulder) / (length - shoulder);
      const h = seatHeight + (0.012 - seatHeight) * drop;
      const half = rim / 2;
      return [[-half, 0.002], [-half, h * 0.27], [-half, h - 0.008],
        [0.007 - half, h], [half - 0.007, h], [half, h - 0.008], [half, h * 0.27], [half, 0.002]]
        .map(([d, y]) => [u + d, y, t]);
    };
    const cuts = [left, ...[-shoulder, shoulder].filter(t => t > left && t < right), right];
    const profiles = cuts.map(section);
    const finish = [foot, edge, stone, top, stone, edge, foot];
    for (let j = 1; j < profiles.length; j++) {
      const a = profiles[j - 1], b = profiles[j];
      for (const [k, tint] of finish.entries()) quad(a[k], b[k], b[k + 1], a[k + 1], tint);
    }
    for (const end of [profiles[0], profiles.at(-1)]) {
      quad(end[0], end[2], end[5], end[7], foot);
      quad(end[2], end[3], end[4], end[5], edge);
    }
  }
}

// Low bows echo the round tree guards up the avenue. Seat each socket
// on a single coping stone, leaving the grilles across both ends open.
function stationEdging(pieces, shadows, x, y, z, skew, centres) {
  const pitch = centres[1] - centres[0];
  const point = (v, h) => new THREE.Vector3(skew * v, h, v);
  const arch = new THREE.CubicBezierCurve3(
    point(0, 0.088), point(pitch * 0.15, 0.34),
    point(pitch * 0.85, 0.34), point(pitch, 0.088),
  );
  const bow = tinted(new THREE.TubeGeometry(arch, 10, 0.012, 6), FRONTAGE.windows[2]);
  // Pick out the two ends and the centre with open roundels. Seat the
  // iron between the bow and a lower sprung bar, tied at the crown.
  const spring = 0.06, rise = 0.096;
  const brace = new THREE.QuadraticBezierCurve3(
    point(0, spring), point(pitch / 2, spring + 2 * rise), point(pitch, spring),
  );
  const bar = tinted(new THREE.TubeGeometry(brace, 8, 0.008, 5), slate);
  const crown = arch.getPoint(0.5), seat = spring + rise;
  const radius = (crown.y - seat) / 2;
  const hoop = tinted(new THREE.TorusGeometry(radius, 0.008, 4, 16).rotateY(Math.PI / 2), slate);
  const brass = lampBrass().color;
  const tie = tinted(new THREE.BoxGeometry(0.03, 0.036, 0.026), brass);
  const turn = Math.atan(skew);
  // The feet flare to the full flat width of the bevelled edging.
  const profile = [[0.032, 0], [0.032, 0.014], [0.023, 0.026], [0.019, 0.094],
    [0.026, 0.105], [0.026, 0.112]];
  const socket = tinted(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), 8), slate);
  const cap = tinted(new THREE.CylinderGeometry(0.019, 0.026, 0.012, 8), brass);
  // Stretch the shade along the stone and fade it before the bevel.
  const oval = (a, b) => Array.from({ length: 8 }, (_, i) => {
    const v = b * Math.sin(i * TAU / 8);
    return [a * Math.cos(i * TAU / 8) + skew * v, v];
  });
  const shade = [[oval(0.031, 0.034), 0.84], [oval(0.032, 0.057), 0.42], [oval(0.032, 0.14), 0]];
  for (const [i, v] of centres.entries()) {
    const px = x + skew * v, pz = z + v;
    pieces.add(socket.clone(), px, y, pz);
    pieces.add(cap.clone(), px, y + 0.118, pz);
    shadows.patch(px, y, pz, 0, shade, 0.002);
    if (i === centres.length - 1) continue;
    pieces.add(bow.clone(), px, y, pz);
    if (i % 2 === 0) {
      pieces.add(bar.clone(), px, y, pz);
      pieces.add(hoop.clone(), px + crown.x, y + seat + radius, pz + crown.z, turn);
      pieces.add(tie.clone(), px + crown.x, y + crown.y - 0.004, pz + crown.z, turn);
    }
  }
}

// Four cast leaves across each drain. The spines point into the bed
// and the paired ribs sweep out to the rails below the walking surface.
function stationGrille(quad, block, span, run, side, iron, brass) {
  const pitch = span / 2;
  const inset = iron.clone().multiplyScalar(0.42);
  const ridge = iron.clone().multiplyScalar(1.48);
  const at = d => side * (run + d);
  // Recess the channel under the open slots. Leave a narrow dark
  // contact line along the joint with the granite on either side.
  const lo = at(0.11) - 0.11, hi = at(0.11) + 0.11;
  quad([-span, 0.003, lo], [-span, 0.003, hi], [span, 0.003, hi], [span, 0.003, lo], inset);
  block(0, at(0.015), 2 * span - 0.004, 0.03, iron, 0.004);
  const rails = Array.from({ length: 5 }, (_, i) =>
    THREE.MathUtils.clamp(i * pitch - span, -span + 0.012, span - 0.012));
  for (const u of rails) block(u, at(0.11), 0.02, 0.16, iron, 0.003);

  // Keep the arrises continuous through the bend. Wind both halves
  // upward and bury the ends of the ribs in the rail and spine.
  const section = (u, v, half) => [
    [u, 0.003, at(v - half)], [u, 0.011, at(v - half + 0.004)],
    [u, 0.011, at(v + half - 0.004)], [u, 0.003, at(v + half)],
  ];
  const join = (a, b) => {
    for (let j = 0; j < 3; j++) quad(a[j], b[j], b[j + 1], a[j + 1], j === 1 ? ridge : iron);
  };
  let start = 0.002 - span;
  for (let i = 0; i < 4; i++) {
    const x = (i + 0.5) * pitch - span;
    block(x, at(0.11), 0.022, 0.16, iron, 0.003);
    // Inlay each key between adjacent pieces of the outer rail.
    const stop = x - 0.012;
    block((start + stop) / 2, at(0.205), stop - start, 0.03, iron, 0.003);
    block(x, at(0.205), 0.024, 0.03, brass, 0.003);
    start = x + 0.012;
    for (const sign of [-1, 1]) {
      const end = rails[sign < 0 ? i : i + 1] - sign * 0.006;
      for (const d of [0.048, 0.095, 0.142]) {
        const root = section(x + sign * 0.007, d, 0.009);
        const mid = section((x + end) / 2, d + 0.024, 0.012);
        const tip = section(end, d + 0.034, 0.009);
        const reverse = sign === side;
        join(reverse ? tip : root, mid);
        join(mid, reverse ? root : tip);
      }
    }
  }
  const stop = span - 0.002;
  block((start + stop) / 2, at(0.205), stop - start, 0.03, iron, 0.003);
}

// Clumps of strap grass in the gaps between flower spikes. Blade
// tips turn back towards the soil, below the open rings of the guard.
function stationGrass(pieces, pockets, centre, base, z, skew, seed) {
  const points = [], colors = [];
  const straw = new THREE.Color(flagColors[4]);
  for (const side of [-1, 1]) {
    for (const [u, d] of [[-0.34, 0.16], [-0.33, 0.59], [0.29, 0.93], [-0.26, 1.036]]) {
      const v = side * d;
      pockets.push([u, v]);
      for (let i = 0; i < 13; i++) {
        const angle = seed + 7 * v + 2.4 * i;
        const dx = Math.cos(angle), dz = Math.sin(angle);
        const rise = 0.15 + 0.057 * Math.sin(3 * angle) + 0.045 * (1 - d);
        const reach = 0.149 + 0.033 * Math.cos(angle * 5);
        const tint = greens[i % greens.length].clone().lerp(straw, i % 4 ? 0.08 : 0.31);
        const blade = (t, w) => {
          const along = reach * t * t;
          const x = u + dx * along - dz * w, depth = v + dz * along + dx * w;
          return [x + depth * skew, 0.004 + rise * t * (3.24 - 2.68 * t), depth];
        };
        const vertex = (p, light) => {
          points.push(...p);
          colors.push(tint.r * light, tint.g * light, tint.b * light);
        };
        let a = blade(0, -0.005), b = blade(0, 0.005);
        for (let j = 1; j <= 4; j++) {
          const w = 0.014 * Math.sin(j * Math.PI / 4);
          const c = blade(j / 4, -w), e = blade(j / 4, w);
          const light = j === 1 ? 0.34 : 1.58;
          vertex(a, j === 1 ? 0.25 : 0.92); vertex(b, light); vertex(c, 0.92);
          if (j < 4) { vertex(c, 0.92); vertex(b, light); vertex(e, 1.58); }
          a = c; b = e;
        }
      }
    }
  }
  pieces.add(coloredGeometry(points, colors), centre, base, z);
}

// Shallow planting pockets along the station walk. The trees sit off
// centre, leaving a wider strip for taller foliage on the kerb side.
function stationPlanters(pieces, sites, groundAt, shadows) {
  const iron = new THREE.Color(slate), joint = new THREE.Color(bronze).multiplyScalar(0.4);
  const stone = new THREE.Color(cornice), brass = lampBrass().color;
  const bark = new THREE.Color(bronze).lerp(new THREE.Color(FRONTAGE.brick[0]), 0.26);
  for (const [index, { id, at: [x, z], stationBed }] of sites.entries()) {
    const { centre, halfWidth: w, halfLength: l, skew } = stationBed;
    const base = groundAt(x, z), points = [], colors = [];
    const quad = (a, b, c, d, tone) => {
      for (const [u, y, v] of [a, b, c, a, c, d]) {
        points.push(u + skew * v, y, v);
        colors.push(tone.r, tone.g, tone.b);
      }
    };
    // The short iron bars meet the dropped ends of the stone edging.
    const block = (u, v, width, depth, tone, bevel) => {
      const loop = (cut, y) => {
        const a = width / 2 - cut, b = depth / 2 - cut;
        return [[u - a, y, v - b], [u - a, y, v + b], [u + a, y, v + b], [u + a, y, v - b]];
      };
      const foot = loop(0, 0.002), top = loop(bevel, 0.012);
      quad(...top, tone);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        quad(foot[i], foot[j], top[j], top[i], tone);
      }
    };
    quad([-w, 0.002, -l], [-w, 0.002, l], [w, 0.002, l], [w, 0.002, -l], joint);
    const rim = 0.078, span = w - rim, run = l - 0.22;
    const count = 6, pitch = 2 * l / count;
    const centres = Array.from({ length: count }, (_, i) => (i + 0.5) * pitch - l);
    // Skew the contact line with the bed. Keep the fade tight at
    // the grilles and a little wider below the projecting coping.
    const outline = (dx, dz) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
      const v = b * (l + dz);
      return [a * (w + dx) + skew * v, v];
    });
    shadows.patch(centre, base, z, 0, [[outline(0, 0), 0.76], [outline(0.018, 0.009), 0.37],
      [outline(0.092, 0.041), 0]], 0.001);
    for (const side of [-1, 1]) {
      const edge = side * (w - rim / 2);
      stationCurb(quad, edge, rim, centres, run, stone);
      stationEdging(pieces, shadows, centre + edge, base + seatHeight, z, skew, centres);
      stationGrille(quad, block, span, run, side, iron, brass);
    }
    pieces.add(coloredGeometry(points, colors), centre, base, z);

    // Alternate warm and light spikes along the kerb. Leave both
    // drain grilles exposed and nest the shorter fans between tufts.
    const pockets = [];
    for (const side of [-1, 1]) {
      const bloom = flagColors[3 + (index + (side > 0 ? 1 : 0)) % 2];
      for (const [u, d, tint] of [[-.157, .53, bloom], [.30, .29], [.295, .756], [-.3, .245], [-.12, .921],
        [-.14, run - .15], [.14, run - .15]]) {
        const v = side * d;
        pockets.push([u, v]);
        stationFlowers(pieces, centre + u + skew * v, base + .003, z + v, id + 7 * u + 11 * v, tint);
      }
    }

    stationGrass(pieces, pockets, centre, base, z, skew, id);
    // Bake the narrow shadows under the low fans into the mulch
    // itself so they fade out before reaching the stone and grilles.
    const mulch = tinted(new THREE.PlaneGeometry(2 * span, 2 * run, 22, 60).rotateX(-Math.PI / 2), bark);
    const { position, color } = mulch.attributes;
    const chips = [], tints = [];
    for (let i = 0; i < position.count; i++) {
      const u = position.getX(i), v = position.getZ(i);
      const grain = Math.sin(i * 73 + id);
      const margin = Math.min(span - Math.abs(u), run - Math.abs(v));
      const shoulder = THREE.MathUtils.smoothstep(margin, 0, 0.14);
      let light = (1.4 + 0.55 * grain) * (0.32 + 0.68 * shoulder);
      // Each socket casts a short oval on the soil beyond its stone.
      // The last pair also shade the roots just inside the drain.
      const gap = span - Math.abs(u);
      if (gap < 0.15) {
        const dz = (v + l) % pitch - pitch / 2;
        const falloff = (gap / 0.15) ** 2 + (dz / 0.108) ** 2;
        light *= 0.3 + 0.7 * THREE.MathUtils.smoothstep(falloff, 0, 1);
      }
      for (const [a, b] of pockets) {
        const d2 = (u - a) ** 2 + (v - b) ** 2;
        light *= .25 + .75 * THREE.MathUtils.smoothstep(d2, .002, .023);
      }
      // Keep the soil low at the drains. Break up the open strips
      // with split bark chips, using the shade at each chip's root.
      const px = u + skew * v, y = 0.006 + 0.003 * grain + 0.012 * shoulder;
      position.setXYZ(i, px, y, v);
      if (margin > 0.03 && light > 0.45 && Math.cos(id + i * 117.7) > 0.45) {
        const angle = i * 2.39 + id;
        const dx = Math.cos(angle), dz = Math.sin(angle);
        const end = 0.021 + 0.006 * grain;
        for (const [a, b, h, tone] of [[-end, 0, -0.001, 0.72], [0, 0.011, 0.007, 1.49],
          [end, 0, 0.004, 2.49], [-end, 0, -0.001, 0.72], [end, 0, 0.004, 2.49], [0, -0.009, 0.003, 0.69]]) {
          chips.push(px + a * dx - b * dz, y + h, v + a * dz + b * dx);
          tints.push(bark.r * light * tone, bark.g * light * tone, bark.b * light * tone);
        }
      }
      color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light);
    }
    mulch.computeVertexNormals();
    pieces.add(mulch, centre, base, z);
    pieces.add(coloredGeometry(chips, tints), centre, base, z);
    shadows.disc(x, base, z, 0.21, 0.18, 0.66, 16, 0.023);
    const plant = (u, v, size, bloom) => {
      const px = centre + u + skew * v, pz = z + v;
      const phase = id + 13 * u + 5 * v;
      const scale = size * (1 + 0.055 * Math.cos(phase));
      tuft(pieces, px, base + 0.003, pz, scale, phase, bloom);
      shadows.disc(px, base, pz, scale * 0.29, scale * 0.79, 0.62, 10, 0.023);
    };
    plant(-0.214, 0, 0.219);
    for (const side of [-1, 1]) {
      const bloom = flagColors[3 + (index + (side > 0 ? 1 : 0)) % 2];
      plant(0.206, side * 0.47, 0.191, bloom);
      plant(-0.24, side * 0.767, 0.188, bloom);
      plant(0.052, side * 0.752, 0.25);
      for (const u of [-0.253, 0, 0.253]) plant(u, side * 1.047, 0.159, u ? null : bloom);
      // Finish each half with the tall tuft so its low neighbours
      // stay in the same visible range from the walk and the tracks.
      plant(-0.17, side * 0.39, 0.26);
    }
  }
}

// Clip a soldier course into the brick verge. The eight groups of
// tapered pavers follow the cap joints, with narrow stone keys between
// them. Only the bevel rises above the surrounding walk.
function settingBed() {
  const points = [], colors = [];
  const joint = new THREE.Color(bronze), stone = new THREE.Color(cornice);
  const brick = FRONTAGE.brick.map(tone => new THREE.Color(tone));
  const pitch = TAU / 64;
  for (let i = 0; i < 64; i++) {
    const tone = i % 8 === 0 ? stone : brick[(i * 5 + Math.floor(i / 8)) % 3];
    const face = (cut, y, color) => {
      const point = (r, a) => [Math.sin(a) * r, y, Math.cos(a) * r, color];
      const a = (i - 0.5) * pitch + cut, b = (i + 0.5) * pitch - cut;
      return [point(0.84 + cut, a), point(1.17 - cut, a), point(1.17 - cut, b), point(0.84 + cut, b)];
    };
    const triangle = (...vertices) => {
      for (const [x, y, z, c] of vertices) {
        points.push(x, y, z);
        colors.push(c.r, c.g, c.b);
      }
    };
    const bed = face(0, 0.001, joint), top = face(0.006, 0.005, tone);
    triangle(top[0], top[1], top[2]);
    triangle(top[0], top[2], top[3]);
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      triangle(bed[j], bed[k], top[k]);
      triangle(bed[j], top[k], top[j]);
    }
  }
  return coloredGeometry(points, colors);
}

// Three stems pass over each diagonal joint. The longer middle stem
// turns down the face, leaving the walk-facing stones and flutes visible.
function runners(pieces, shadows, x, y, z, phase) {
  const points = [], colors = [];
  for (let j = 0; j < 4; j++) {
    const t = (j + 0.5) * TAU / 4, u = Math.cos(t), v = Math.sin(t);
    const vertex = (r, h, offset, tint, light) => {
      points.push(u * r - v * offset, h, v * r + u * offset);
      colors.push(tint.r * light, tint.g * light, tint.b * light);
    };
    for (const strand of [-1, 0, 1]) {
      const seed = phase * 2 + j * 3 + strand * 2.3;
      const drop = 0.062 * Math.sin(seed), bend = Math.cos(seed);
      const stem = [[0.55, 0.532], [0.67, 0.728 + drop], [0.79, 0.68 + drop * 0.55],
        [0.903, 0.648 + bend * 0.014], [0.962, 0.58 + drop * 0.33], [0.956, 0.488 + drop * 0.86]];
      if (!strand) stem.push([0.941, 0.407 + drop], [0.926, 0.327 + drop]);
      else if (drop < 0) stem.push([0.924, 0.409 + drop]);
      const offset = i => strand * (0.05 + 0.015 * i) + 0.034 * Math.sin(i * 1.21 + seed);
      for (let i = 1; i < stem.length; i++) {
        const [a, lo] = stem[i - 1], [b, hi] = stem[i];
        const axis = offset(i);
        const stalk = (k, w) => vertex(...stem[k], offset(k) + w, greens[4], 0.78);
        stalk(i - 1, -0.006); stalk(i, -0.006); stalk(i, 0.006);
        stalk(i - 1, -0.006); stalk(i, 0.006); stalk(i - 1, 0.006);

        // Rotate the leaves with the stem as it rounds the coping.
        const length = Math.hypot(b - a, hi - lo);
        const dr = (b - a) / length, dh = (hi - lo) / length;
        for (const side of [-1, 1]) {
          const tint = greens[(j + i + strand + side + greens.length) % greens.length];
          const size = (0.143 - i * 0.008) * (1 + 0.19 * Math.sin(seed + side * i));
          const reach = 0.73 + 0.31 * Math.cos(seed + side * i * 1.6);
          const leaf = (along, across, lift, shade) => vertex(
            b + size * (dr * along - dh * lift), hi + size * (dh * along + dr * lift),
            axis + side * size * across, tint, shade);
          for (const edge of [-1, 1]) {
            const shoulder = () => leaf(0.21 + edge * 0.31, 0.42 - edge * 0.14, 0.14, 0.98);
            const fold = () => leaf(0.32, 0.46, 0.36, 1.68);
            const edgePoint = () => leaf(reach * 0.67 + edge * 0.22, 0.66 - edge * 0.21, 0.19, 1.19);
            leaf(0, 0, 0, 0.47); shoulder(); fold();
            fold(); shoulder(); edgePoint();
            fold(); edgePoint(); leaf(reach, 0.88, 0.13, 1.36);
          }
        }
      }
      const at = offset(3);
      shadows.disc(x + u * 0.83 - v * at, y + 0.62, z + v * 0.83 + u * at, 0.035, 0.072, 0.45, 12, 0.003);
    }
  }
  pieces.add(coloredGeometry(points, colors), x, y, z);
}

// Follow the coping under each cluster. Stretch the soft shade
// along the rim and fade it out before either bevel turns down.
function rimShade(shadows, x, base, z, angle, halfAngle) {
  const arc = spread => Array.from({ length: 16 }, (_, k) => {
    const t = k * TAU / 16;
    const r = 0.829 + 0.079 * spread * Math.cos(t);
    const a = angle + halfAngle * spread * Math.sin(t);
    return [r * Math.cos(a), r * Math.sin(a)];
  });
  shadows.patch(x, base + 0.62, z, 0, [[arc(0.13), 0.26], [arc(0.58), 0.14], [arc(1), 0]], 0.003);
}

// Four fans of fountain grass alternate with the trailing stems.
// Short, pale blades arch across the mulch; the taller ones frame
// the tree with copper seed heads just above the flowers.
function grasses(pieces, shadows, x, base, z, phase) {
  const points = [], colors = [];
  const straw = new THREE.Color(flagColors[4]), copper = new THREE.Color(flagColors[2]);
  const vertex = (p, color, light) => {
    points.push(...p);
    colors.push(color.r * light, color.g * light, color.b * light);
  };
  const strip = (a, b, c, d, tint, low, high) => {
    vertex(a, tint, low);
    vertex(b, tint, low);
    vertex(c, tint, high);
    if (d) {
      vertex(c, tint, high);
      vertex(b, tint, low);
      vertex(d, tint, high);
    }
  };
  for (let j = 0; j < 4; j++) {
    const angle = j * TAU / 4, seed = phase * 2.37 + j * 1.41;
    const scale = 1 + 0.1 * Math.cos(seed);
    const at = (r, h, w) => [Math.cos(angle) * r - Math.sin(angle) * w, h,
      Math.sin(angle) * r + Math.cos(angle) * w];
    rimShade(shadows, x, base, z, angle, 0.254);
    for (let i = 0; i < 18; i++) {
      const a = seed + i * 2.4, low = i < 8;
      const root = low ? 0.61 : 0.36;
      const reach = low ? 0.22 + 0.047 * Math.cos(a) : 0.34 + 0.14 * Math.cos(a);
      const rise = low ? 0.27 + 0.055 * Math.sin(a) : scale * (0.57 + 0.16 * Math.sin(a));
      const bend = (low ? 0.21 : 0.31) * Math.cos(a * 3.7);
      const tint = greens[(i + j) % greens.length].clone().lerp(straw, low ? 0.32 : 0.11);
      // A folded ribbon narrows to a single tip. The centre crease
      // rotates down with the blade as it curls over the stone.
      const row = (t, width) => {
        const d = t * (0.24 + 0.76 * t);
        const r = root + reach * d, w = bend * (0.13 + 0.87 * t);
        const h = rise * t * (2.9 - (low ? 2.42 : 2.1) * t);
        return [at(r, h, w - width), at(r + width * (0.7 - t), h + width * t, w), at(r, h, w + width)];
      };
      let last = row(0, 0.006);
      for (let k = 1; k <= 6; k++) {
        const t = k / 6, width = k === 6 ? 0 : 0.023 * Math.sin(0.46 + 2.63 * t);
        const next = row(t, width);
        strip(last[0], last[1], next[0], width && next[1], tint, k === 1 ? 0.28 : 0.87, 0.87);
        strip(last[1], last[2], next[1], width && next[2], tint, k === 1 ? 0.28 : 1.25, 1.25);
        last = next;
      }
    }
    for (const side of [-1, 0, 1]) {
      const h = scale * (0.68 + 0.052 * Math.sin(seed + side) - 0.08 * Math.abs(side));
      const stalk = (t, a, radius) => at(0.34 + 0.18 * t * t + radius * Math.cos(a),
        h * t, side * t * 0.19 + radius * Math.sin(a));
      // The stem and the tapering brush share a curved axis.
      const profile = [[0, 0.006], [0.52, 0.005], [0.94, 0.004],
        [0.99, 0.018], [1.08, 0.023], [1.16, 0.015], [1.22, 0]];
      for (let k = 0; k < 5; k++) {
        const a = k * TAU / 5, b = (k + 1) * TAU / 5;
        for (let m = 1; m < profile.length; m++) {
          const [t, r] = profile[m - 1], [u, s] = profile[m];
          const tint = m < 3 ? greens[2] : m < 5 ? copper : straw;
          strip(stalk(t, a, r), stalk(t, b, r), stalk(u, a, s), s && stalk(u, b, s), tint, 0.81, 1.38);
          if (m >= 3) {
            // Short awns break up the outline in side light.
            vertex(stalk(t, a, r), copper, 0.88);
            vertex(stalk(u, a, s), straw, 1.16);
            vertex(stalk(u + 0.024, a + 0.32, s + 0.012), straw, 1.52);
          }
        }
      }
    }
  }
  pieces.add(coloredGeometry(points, colors), x, base + 0.53, z);
}

// One low spray per capstone, halfway between the tall grass and
// the hanging vine. Tip the flower heads out towards the footway.
function borderFlowers(pieces, shadows, x, base, z, phase) {
  const points = [], colors = [];
  const cream = new THREE.Color(lintel), gold = new THREE.Color(flagColors[2]);
  const coral = new THREE.Color(flagColors[3]).lerp(gold, 0.23);
  const vertex = (p, tint, k) => {
    points.push(...p);
    colors.push(tint.r * k, tint.g * k, tint.b * k);
  };
  for (let i = 0; i < 8; i++) {
    const seed = 2.71 * i + 1.83 * phase;
    const a = (i + 0.5) * TAU / 8 + 0.027 * Math.sin(seed);
    const u = Math.cos(a), v = Math.sin(a);
    const at = (r, h, w) => [u * r - v * w, h, v * r + u * w];
    const height = 0.833 + 0.047 * Math.sin(2 * seed);
    const reach = 0.798 + 0.022 * Math.cos(seed);
    const petals = (Math.floor(i / 2) + phase) % 2 ? cream : coral;

    // Splay the lower leaves over the lip. Their folded tops catch
    // light even when the underside sits in the shadow of the bloom.
    const fork = at(0.679, 0.708, 0);
    for (const [dr, dw] of [[0.009, 0], [0, 0.009]]) {
      vertex(at(0.596 - dr, 0.529, -dw), greens[4], 0.31);
      vertex(at(0.596 + dr, 0.529, dw), greens[4], 0.31);
      vertex(fork, greens[4], 0.84);
    }
    for (let j = 0; j < 7; j++) {
      const t = seed + j * TAU / 7;
      const leaf = (d, h, w) => at(0.679 + 0.074 * d + 0.136 * d * Math.cos(t) - w * Math.sin(t),
        h, 0.171 * d * Math.sin(t) + w * Math.cos(t));
      const mid = leaf(0.56, 0.749, 0), tip = leaf(1, 0.655 + 0.021 * Math.cos(t * 3), 0);
      const tint = greens[(i + j) % greens.length];
      for (const side of [-1, 1]) {
        const edge = leaf(0.61, 0.713, 0.052 * side);
        vertex(fork, tint, 0.42); vertex(mid, tint, 1.29); vertex(edge, tint, 0.87);
        vertex(mid, tint, 1.29); vertex(edge, tint, 0.87); vertex(tip, tint, 1.13);
      }
    }

    // A raised centre surrounded by six lower florets. The
    // scalloped rim turns up from a shaded golden throat.
    for (let j = 0; j < 7; j++) {
      const t = seed + j * TAU / 6;
      const d = j ? 0.077 + 0.007 * Math.sin(t * 3) : 0;
      const radius = j ? 0.045 + 0.006 * Math.cos(t) : 0.052;
      const rise = j ? 0.007 * Math.sin(t * 2) : 0.021;
      const bud = (angle, size, lift) => {
        const along = d * Math.cos(t) + size * Math.cos(angle);
        return at(reach + 0.72 * along + 0.695 * (lift + rise), height - 0.695 * along + 0.72 * (lift + rise),
          d * Math.sin(t) + size * Math.sin(angle));
      };
      const centre = bud(0, 0, 0.012);
      for (let k = 0; k < 5; k++) {
        const angle = t + k * TAU / 5;
        const p = bud(angle - TAU / 10, radius * 0.28, 0);
        const q = bud(angle + TAU / 10, radius * 0.28, 0);
        const l = bud(angle - 0.39, radius, 0.019), r = bud(angle + 0.39, radius, 0.019);
        vertex(fork, greens[4], 0.58); vertex(p, greens[4], 0.87); vertex(q, greens[4], 0.87);
        vertex(centre, gold, 1.6); vertex(p, gold, 0.72); vertex(q, gold, 0.72);
        vertex(p, petals, 0.69); vertex(q, petals, 0.69); vertex(l, petals, 1.34);
        vertex(q, petals, 0.69); vertex(l, petals, 1.34); vertex(r, petals, 1.12);
      }
    }
    shadows.disc(x + 0.646 * u, base + 0.536, z + 0.646 * v, 0.052, 0.111, 0.56, 10, 0.009);
    rimShade(shadows, x, base, z, a, 0.182);
  }
  pieces.add(coloredGeometry(points, colors), x, base, z);
}

// Eight open iron bays inside the flowers, on the same radii as the
// coping joints. The uprights pull in at the waist, then flare into
// the rolled top rail. Leave the trunk clear even on the largest tree.
function treeGuard(pieces, shadows, x, base, z, ring) {
  const brass = lampBrass().color;
  const pitch = TAU / 8;
  const radial = (r, h, a = 0) => new THREE.Vector3(r * Math.sin(a), h, r * Math.cos(a));
  const upright = new THREE.CatmullRomCurve3([
    radial(0.317, 0.55), radial(0.29, 1.03), radial(0.302, 1.34), radial(0.34, 1.59),
  ]);
  const arch = new THREE.CatmullRomCurve3([
    radial(0.299, 1.29, -pitch / 2), radial(0.318, 1.46, -0.28),
    radial(0.338, 1.574), radial(0.318, 1.46, 0.28), radial(0.299, 1.29, pitch / 2),
  ]);
  const post = tinted(new THREE.TubeGeometry(upright, 6, 0.018, 6), slate);
  const bow = tinted(new THREE.TubeGeometry(arch, 12, 0.012, 5), FRONTAGE.windows[2]);
  const foot = tinted(new THREE.CylinderGeometry(0.027, 0.056, 0.108, 8), bronze);
  const bolt = tinted(new THREE.SphereGeometry(0.021, 8, 4).scale(1, 1, 0.62), brass);
  for (let j = 0; j < 8; j++) {
    const a = j * pitch, u = Math.sin(a), v = Math.cos(a);
    pieces.add(foot.clone(), x + u * 0.317, base + 0.58, z + v * 0.317);
    pieces.add(post.clone(), x, base, z, a);
    pieces.add(bow.clone(), x, base, z, a + pitch / 2);
    pieces.add(bolt.clone(), x + u * 0.328, base + 1.289, z + v * 0.328, a);
    shadows.disc(x + u * 0.317, base + 0.536, z + v * 0.317, 0.052, 0.065, 0.77, 8, 0.008);
  }
  ring([[0.28, 1.26], [0.321, 1.26], [0.328, 1.27], [0.328, 1.31],
    [0.28, 1.31], [0.28, 1.26]], slate);
  ring([[0.316, 1.565], [0.358, 1.565], [0.366, 1.576], [0.366, 1.604],
    [0.316, 1.604], [0.316, 1.565]], slate);
  ring([[0.366, 1.604], [0.359, 1.617], [0.322, 1.617], [0.316, 1.604]], brass);
}

// Contact shade below the four trailing clusters. Bake it directly
// into the vertical stone faces, fading out below the longest leaves.
function runnerShade(geometry) {
  const { position, color } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const a = Math.atan2(position.getX(i), position.getZ(i));
    const spread = Math.max(0, 1 - Math.abs(Math.cos(2 * a)) * 1.78);
    const fall = THREE.MathUtils.smoothstep(position.getY(i), 0.21, 0.57);
    const light = 1 - 0.59 * spread * fall;
    color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light);
  }
  return geometry;
}

// Four round-bottomed flutes per capstone. The recess tapers out
// below the shoulder, with a short shadow return under the coping.
function bowl() {
  const profile = [[0.767, 0.117], [0.816, 0.151], [0.827, 0.178],
    [0.884, 0.407], [0.896, 0.434], [0.896, 0.453], [0.854, 0.468]];
  const path = profile.map(([r, h]) => new THREE.Vector2(r, h));
  const shade = [0.35, 0.74, 1, 0.85, 0.69, 0.52, 0.39];
  const recess = [0.038, 0.029, 0.006, 0, 0, 0.006, 0.029];
  const shell = tinted(new THREE.LatheGeometry(path, 32 * recess.length), precast);
  const { position, color } = shell.attributes;
  for (let i = 0; i < position.count; i++) {
    const level = i % path.length;
    const flute = Math.floor(i / path.length) % recess.length;
    const inset = level === 2 || level === 3 ? recess[flute] : 0;
    const k = 1 - inset / path[level].x;
    position.setX(i, position.getX(i) * k);
    position.setZ(i, position.getZ(i) * k);
    const light = (1 - 13 * inset) * shade[level];
    color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light);
  }
  const flat = shell.toNonIndexed();
  flat.computeVertexNormals();
  return runnerShade(flat);
}

function monticelloWells(pieces, sites, groundAt, shadows) {
  const casting = bowl(), bed = settingBed();
  for (const [index, { at: [x, z], id, guardRadius: r }] of sites.entries()) {
    const base = groundAt(x, z), soil = base + 0.536;
    const ring = (profile, tint) => {
      const path = profile.map(([radius, h]) => new THREE.Vector2(radius, h));
      const lathe = new THREE.LatheGeometry(path, 48).toNonIndexed();
      lathe.computeVertexNormals();
      pieces.add(tinted(lathe, tint), x, base, z);
    };
    // Cast a single wedge for each course. Drop both ends into the
    // joint over a short bevel, then close them with the same profile.
    const course = (profile, tint) => {
      const pitch = TAU / 8, joint = 0.014, span = pitch - joint, steps = 8;
      const path = profile.map(([r, h]) => new THREE.Vector2(r, h));
      const rise = h => THREE.MathUtils.smoothstep(h, path[0].y, path[4].y);
      const section = new THREE.Shape(path.map(({ x, y }) => new THREE.Vector2(x, y - 0.006 * rise(y))));
      const end = tinted(new THREE.ShapeGeometry(section), cornice);
      const wedge = tinted(new THREE.LatheGeometry(path, steps, 0, span), tint);
      const { position, color } = wedge.attributes;
      for (let j = 0; j < position.count; j++) {
        const row = Math.floor(j / path.length);
        const edge = row === 0 || row === steps;
        const { x: radius, y } = path[j % path.length];
        const angle = edge ? row * span / steps : 0.013 + (row - 1) * (span - 0.026) / (steps - 2);
        position.setXYZ(j, radius * Math.sin(angle), edge ? y - 0.006 * rise(y) : y, radius * Math.cos(angle));
        const light = (0.56 + 0.44 * rise(y)) * (edge ? 0.8 : 1);
        color.setXYZ(j, color.getX(j) * light, color.getY(j) * light, color.getZ(j) * light);
      }
      const stone = wedge.toNonIndexed();
      stone.computeVertexNormals();
      for (let i = 0; i < 8; i++) {
        const start = i * pitch + joint / 2;
        const block = stone.clone().rotateY(start);
        pieces.add(runnerShade(block), x, base, z);
        for (const angle of [start, start + span]) {
          pieces.add(end.clone(), x, base, z, angle - Math.PI / 2);
        }
      }
    };
    pieces.add(bed.clone(), x, base, z);
    // A recessed foot, a bevel at the toe and a narrow shadow line
    // under the coping echo the courses on the Monticello stairs.
    ring([[0.853, 0], [0.853, 0.032], [0.836, 0.04]], slate);
    ring([[0.844, 0.029], [0.856, 0.045], [0.856, 0.077],
      [0.827, 0.095], [0.749, 0.095], [0.749, 0.119], [0.773, 0.121]], bronze);
    course([[0.834, 0.031], [0.878, 0.043], [0.887, 0.055], [0.887, 0.088],
      [0.869, 0.106], [0.816, 0.106], [0.795, 0.115], [0.756, 0.115], [0.741, 0.099]], cornice);
    pieces.add(casting.clone(), x, base, z);
    ring([[0.853, 0.468], [0.853, 0.49], [r - 0.017, 0.522], [r - 0.017, 0.584],
      [r - 0.031, 0.603], [0.748, 0.603], [0.73, 0.585], [0.73, 0.51]], bronze);
    course([[0.84, 0.49], [r - 0.017, 0.505], [r, 0.519], [r, 0.594],
      [r - 0.022, 0.62], [0.745, 0.62], [0.72, 0.597], [0.72, 0.51]], lintel);

    // Dapple the mulch, keeping the last sample on each ring
    // identical to the first. Darken the trunk and lip contacts.
    const mulch = tinted(new THREE.RingGeometry(0.1, 0.735, 64, 9).rotateX(-Math.PI / 2), bronze);
    const { position, color } = mulch.attributes;
    for (let i = 0; i < position.count; i++) {
      const row = Math.floor(i / 65), a = (i % 65) % 64;
      const grain = Math.sin(a * 37 + row * 53 + index * 17);
      const light = (1.25 + 0.38 * grain) * Math.min(1, row / 3, (10 - row) / 2);
      position.setY(i, 0.005 * grain);
      color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light);
    }
    mulch.computeVertexNormals();
    pieces.add(mulch, x, soil, z);
    // A tight contact line at the plinth falls off into the softer
    // shade of the overhanging cap. Match the 48-sided foot exactly.
    const contour = r => Array.from({ length: 48 }, (_, i) => [r * Math.cos(i * TAU / 48), r * Math.sin(i * TAU / 48)]);
    shadows.patch(x, base, z, 0, [[contour(0.853), 0.91], [contour(0.865), 0.79],
      [contour(0.894), 0.49], [contour(0.96), 0.22], [contour(1.08), 0.08], [contour(1.19), 0]], 0.007);
    shadows.disc(x, soil, z, 0.27, 0.45, 0.73, 18, 0.009);
    treeGuard(pieces, shadows, x, base, z, ring);

    // Stagger low pairs of flowers around an inner ring of taller
    // foliage. Shift the colour groups from tree to tree along the walk.
    runners(pieces, shadows, x, base, z, index);
    grasses(pieces, shadows, x, base, z, index);
    borderFlowers(pieces, shadows, x, base, z, index);
    for (let j = 0; j < 20; j++) {
      const t = j * TAU / 20 + index * TAU / 8, inner = j % 2 === 1;
      const radius = inner ? 0.367 : 0.536;
      const px = x + Math.cos(t) * radius, pz = z + Math.sin(t) * radius;
      const wave = Math.cos(4 * t + index * Math.PI);
      const size = inner ? 0.434 + 0.064 * wave : 0.296 + 0.048 * wave;
      shadows.disc(px, soil, pz, 0.081, 0.152, 0.49, 8, 0.011);
      const flower = flagColors[3 + (Math.floor((j + 2) / 5) + index) % 2];
      tuft(pieces, px, soil - 0.006, pz, size, id + 3.7 * j, inner ? null : flower);
    }
  }
}

// Both rows use the same vertex colours and finish. Append in the original
// order so the contact shadows and each row's planting seeds stay stable.
export function monticelloPlanters(pots, beds, groundAt, shadows) {
  const pieces = new Parts();
  if (pots.length) monticelloWells(pieces, pots, groundAt, shadows);
  if (beds.length) stationPlanters(pieces, beds, groundAt, shadows);
  return pieces.mesh(planterFinish(), 'Monticello tree and station planters');
}
