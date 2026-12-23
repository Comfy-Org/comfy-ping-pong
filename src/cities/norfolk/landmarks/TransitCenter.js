import * as THREE from 'three';
import { carriagewayEdges } from '../Median.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { edgeFrame } from './Frontage.js';
import { STREET } from './Podium.js';
import { FRONTAGE } from '../materials.js';
import { around, face } from './StreetFront.js';

const { slate, lancet, silver, officeGlass, recess, precast, sky } = FRONTAGE;

// First and last metres of asphalt on each mapped crossing. Paint a
// single ladder across both halves, even where the path kinks mid-lane.
export const platformCrossings = new Map([
  [1324740274, [2.9, 9.3]], [1324740277, [0.8, 7.7]], [1324740279, [0.6, 10.14]],
  [1324830711, [0.95, 7.18]], [1324830712, [1.75, 8.68]], [1324830713, [0.48, 7.59]],
  [1324830714, [1, 7.14]], [1324830715, [0.7, 9.38]],
]);

// Follow the sawtooth edge with a continuous concrete apron. Each
// station measures back from the gutter. Drop the kerb wherever a
// crossing or a connecting walk reaches the edge of the island.
function boardingKerbs(mass, kerbs, paths) {
  const cuts = [];
  for (const { pts, width } of paths) {
    for (let i = 1; i < pts.length; i++) {
      const [x, z] = pts[i - 1], dx = pts[i][0] - x, dz = pts[i][1] - z;
      const length2 = dx * dx + dz * dz;
      if (!length2) continue;
      cuts.push(([a, b]) => {
        const t = Math.max(0, Math.min(1, ((a - x) * dx + (b - z) * dz) / length2));
        return (a - x - t * dx) ** 2 + (b - z - t * dz) ** 2 < (width / 2 + 0.53) ** 2;
      });
    }
  }
  return border => {
    kerbs.ribbon(border, 0.62, false);
    for (let i = 1; i < border.length; i++) {
      const { point, length } = edgeFrame(border[i - 1], border[i]);
      const n = Math.ceil(length / 0.4);
      const at = j => d => point(length * j / n, -d);
      let start = 0;
      for (let j = 0; j <= n; j++) {
        const p = at(j)(0.14), drop = cuts.some(near => near(p));
        if (j < n && !drop) continue;
        const end = drop ? j - 1 : n;
        if (end > start) sidewalkCurb(mass, [at(start), at(end)], 0.28, start > 0, end < n);
        start = j + 1;
      }
    }
  };
}

export function transitAprons({ brick, walks, grass, trees, white, bars },
  { buildings, roads, paths }, asphalt, kerbs, mass, shadows) {
  const { ring } = buildings.find(b => b.id === 624555760);
  const stops = paths.filter(p => p.pts.some(([x, z]) => x > 278 && x < 420 && z > 72 && z < 163));
  const edge = boardingKerbs(mass, kerbs, stops);
  const platform = outline => {
    walks.shape(outline);
    edge([...outline, outline[0]]);
  };
  // Keep a soft contact shadow beneath the two glass walls even when
  // the sun-shadow camera has moved beyond the station.
  for (const b of buildings) {
    if (b.id !== 624555760 && b.id !== 624555761) continue;
    around(mass, b.ring, ({ length, point }) => {
      const [x, z] = point(length / 2), [a, c] = point(0);
      shadows.pad(x, STREET, z, length, 0.28, Math.atan2(c - z, x - a), 1.24, 0.64);
    });
  }
  const loop = roads.find(r => r.id === 624554688).pts;
  asphalt.shape(loop);
  asphalt.ribbon(loop, 5.85);
  // Offset the island onto the tarmac, preserving the short diagonal
  // returns between the bus berths as well as the rounded end bays.
  const island = ring.map(([x, z], i) => {
    const prev = ring[(i + ring.length - 1) % ring.length], next = ring[(i + 1) % ring.length];
    const [a, b] = edgeFrame(prev, [x, z]).point(0, 1);
    const [c, d] = edgeFrame([x, z], next).point(0, 1);
    const u = a - prev[0] + c - x, v = b - prev[1] + d - z;
    const k = 1.54 / Math.hypot(u, v);
    return [x + u * k, z + v * k];
  });
  platform(island);
  const south = roads.find(r => r.id === 624554691).pts;
  asphalt.ribbon(south, 5.94);
  asphalt.shape([...south, loop[7], loop[6], loop[5]]);
  platform([[311, 146], [361, 129], [394.4, 117.7],
    [393.6, 121.8], [391.6, 124.9], [387, 127.4], [325, 149.7], [317, 149.12], [313, 148.51]]);
  // Reconnect the two end landings to the Posey approach and round
  // the return into the secondary lane. Keep the bus exit open.
  walks.shape([[406, 97], [411.6, 99.2], [412.6, 101.9], [409.42, 103.7], [405, 103]]);
  walks.shape([[401, 91.4], [403.96, 89.44], [406.95, 88.53], [410, 95.6]]);
  walks.shape([[399.7, 124.5], [401.22, 115.7], [413.32, 110.16], [417.6, 115.4],
    [415.6, 118.3], [408, 124.1], [403, 125.2]]);
  asphalt.shape([[391, 115], [412, 107], [404, 113], [402, 114.8], [399, 124], [390, 129]]);
  for (const { id, pts, width } of stops) {
    if (!platformCrossings.has(id)) continue;
    const [a, b] = platformCrossings.get(id);
    const { point, length } = edgeFrame(pts[0], pts.at(-1));
    walks.ribbon([point(0), point(a)], width, false);
    walks.ribbon([point(b), point(length)], width, false);
    bars.stripes([point(a + 0.27), point(b - 0.27)], width - 0.16, 0.47, 0.52);
  }
  // The outer stripe runs along the through side of the boarding loop.
  for (const [i, j] of [[4, 5], [5, 6], [16, 17], [17, 18]]) {
    const { point, length } = edgeFrame(loop[i], loop[j]);
    white.ribbon([point(2.1, 2.54), point(length - 2.1, 2.54)], 0.115, false);
  }

  // Return the platform paving to the boulevard around the small
  // arrival hall. The street edge tapers with the extra turn lane.
  const { right } = carriagewayEdges(roads.find(r => r.id === 1477357010));
  const bank = right.filter(at => at(0)[1] > 123 && at(0)[1] < 168);
  sidewalkCurb(mass, bank, 0.32);
  const street = bank.map(at => at(0));
  brick.shape([...street, [254, 120.3], [274, 126], [287, 124], [288, 139],
    [312, 154], [298, 170]]);
  grass.shape([[274, 151], [279.9, 150.2], [284.8, 150.4], [285.9, 151.5],
    [285.8, 154.6], [293.9, 166.5], [290.2, 169.7], [288.3, 169.3]]);
  walks.shape([[282, 128], [287.2, 123.2], [289.34, 123.8], [287.5, 128.4],
    [288.28, 134.1], [292.82, 141.36], [289.4, 145.3], [279.32, 141.4]]);
  walks.shape([[261, 138], [268, 132], [281, 130.8], [287, 134.5], [292.5, 142],
    [285, 148.5], [272, 149.4]]);
  // Continuous concrete on the back of the south platform.
  const outside = [[309.7, 153.7], [321, 155.6], [325.3, 155.9], [327.1, 155.43],
    [388.4, 133.55], [391.96, 131.76], [394.2, 130.12], [396.96, 127.36], [398.8, 124]];
  edge(outside);
  walks.shape([[305, 158.6], ...outside, [401.7, 126.4], [398.5, 131],
    [391, 136.3], [326.1, 159.2], [316, 159.6]]);
  // Join the verges across the open ground between the loop and
  // Freemason, leaving the short service drives clear at either end.
  grass.shape([[301, 169], [309, 161], [324, 160], [391, 136], [398, 132],
    [405, 136], [416, 178], [410, 183], [397, 179], [392, 194], [339, 222],
    [331, 219], [307, 189], [306, 181], [299, 178]]);
  // Shade the outer edge of the concourse. The planted strips stop
  // clear of the crosswalks at the pavilion and at Freemason.
  const verges = [
    [[324, 161], [391, 137], 6],
    [[339, 220], [388, 195], 5],
    [[300, 107], [343, 93], 4],
  ];
  for (const [[x, z], [u, v], n] of verges) {
    grass.ribbon([[x, z], [u, v]], 8.4);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const at = [x + (u - x) * t, z + (v - z) * t];
      trees.push({ id: -1000 - trees.length, at, clearance: 3.92 });
    }
  }
}

// Each bus bay has a shallow barrel roof. Sweep a closed section
// between its gutters, moving the two eaves with the sawtooth kerb.
// Box faces keep distinct normals at the fascia and soffit creases.
function cladding(decks, across, along, warp) {
  const skin = new THREE.BoxGeometry(1, 1, 1, across, 1, along);
  const { position: p, normal, uv } = skin.attributes;
  const rgb = [];
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, v = p.getZ(i) + 0.5, h = p.getY(i) + 0.5;
    const [x, y, z, s, t] = warp(u, v, h);
    p.setXYZ(i, x, y, z);
    // Keep the sheet grain at metre scale around the vertical returns.
    const vertical = Math.abs(normal.getY(i)) < 0.5;
    uv.setXY(i, (Math.abs(normal.getX(i)) > 0.5 ? t : s) / 32, (vertical ? y : t) / 32);
    const light = normal.getY(i) > 0.5 ? 2.14 : normal.getY(i) < -0.5 ? 1.62 : 2.76;
    rgb.push(light, light * 1.04, light * 1.09);
  }
  skin.computeVertexNormals();
  skin.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  decks.add(skin, 0, 0, 0);
}

export function transitCenter(mass, { id, ring }, glass, decks) {
  const kiosk = id === 624555761;
  const axis = kiosk ? face(mass, ring[1], ring[6]) : face(mass, ring[32], ring[16]);
  const [x0, z0] = axis.point(0), [x1, z1] = axis.point(1);
  const station = ([x, z]) => (x - x0) * (x1 - x0) + (z - z0) * (z1 - z0);
  // Pair the staggered corners on the two platforms across the hall.
  const spans = kiosk ? [-1.4, axis.length + 1.4] : [-2.2,
    ...[[3, 29], [5, 27], [7, 25], [10, 23], [12, 21], [14, 19]]
      .map(([i, j]) => (station(ring[i]) + station(ring[j])) / 2), axis.length + 2.2];
  const spring = kiosk ? 3.68 : 4.62, rise = kiosk ? 1.14 : 1.63;
  const arch = u => spring + rise * 4 * u * (1 - u);
  const ceiling = t => {
    const i = spans.findIndex(end => end >= t);
    return arch((t - spans[i - 1]) / (spans[i] - spans[i - 1]));
  };
  for (let i = 1; i < spans.length; i++) {
    const a = spans[i - 1], b = spans[i];
    cladding(decks, 24, 4, (u, v, h) => {
      const t = a + 0.009 + (b - a - 0.018) * u;
      const center = kiosk ? -1.62 : -1.93 + 0.021 * t;
      const taper = Math.max(0, 1 - Math.min(t - spans[0], spans.at(-1) - t) / 5);
      const width = kiosk ? 7.46 - 1.42 * taper : 11.56 - 3.04 * taper;
      const d = center + width * (1 - 2 * v) + (kiosk ? 0 : 0.74 - 1.48 * u);
      const [x, z] = axis.point(t, d);
      return [x, arch(u) + h * 0.47, z, t, d];
    });
    if (i < spans.length - 1) {
      const center = -1.93 + 0.021 * b;
      axis.band(b - 0.12, b + 0.12, spring - 0.09, spring + 0.5, center + 10.78, silver, center - 10.78);
    }
  }

  // A continuous clerestory and pale curved spandrels over the dark
  // steel frames. The recessed doors retain the surveyed wall line.
  const head = spring - 0.42;
  mass.block(ring, { top: head, tone: recess, edges: false });
  around(mass, ring, (f, i) => {
    const { length: w, point, band } = f;
    const n = Math.max(1, Math.round(w / 1.55)), pitch = w / n;
    const door = n >= 5 ? Math.floor(n / 2) - 1 : -2;
    cladding(decks, Math.ceil(w / 0.6), 1, (u, v, h) => {
      const p = point(w * u, 0.07 - 0.34 * v);
      const y = head + h * (ceiling(station(p)) - head + 0.09);
      return [p[0], y, p[1], w * u, y];
    });
    for (let j = 0; j < n; j++) {
      const a = j * pitch, b = a + pitch;
      const entry = j === door || j === door + 1;
      const depth = entry ? 0.035 : 0.13;
      const pane = (low, high, tint, top) =>
        glass.panel(point(a + 0.038), point(b - 0.038), low, high, tint, depth, top);
      pane(entry ? 0.09 : 0.31, 2.57, entry ? recess : lancet, entry ? sky : officeGlass[(i + j) % 4]);
      pane(2.66, head - 0.05, officeGlass[(i + j + 1) % 4], sky);
      if (entry) {
        const handle = j === door ? b - 0.17 : a + 0.17;
        band(handle - 0.033, handle + 0.033, 0.88, 1.54, 0.16, silver);
      } else {
        band(a, b, 0, 0.31, 0.18, precast);
        band(a, b, 1.09, 1.16, 0.16, silver);
      }
      const pier = j === 0 || j === door || j === door + 2;
      const r = pier ? 0.096 : 0.038;
      band(a - r, a + r, 0, pier ? ceiling(station(point(a))) + 0.06 : head,
        pier ? 0.25 : 0.18, pier ? lancet : slate, -0.06);
    }
    if (door >= 0) {
      const l = pitch * door, r = l + 2 * pitch;
      band(l, r, 0, 0.09, 0.23, silver);
      band(l, r, 2.56, 2.74, 0.38, lancet);
      band(l, r, 2.74, 2.79, 0.38, silver);
    }
    band(0, w, 2.57, 2.66, 0.19, slate);
    band(0, w, head - 0.05, head, 0.19, lancet);
  });
}
