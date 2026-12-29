import { BoxGeometry, CircleGeometry, CylinderGeometry, PlaneGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FRONTAGE } from '../materials.js';
import { casting as profile } from '../landmarks/parts.js';
import { casting } from './Casting.js';

const { tires, slate, silver, lintel, studioPaint, lancet, rotundaGreen, wilsonBlue } = FRONTAGE;

// A two-sided enamel case between the globe standard and the next
// guard post. Both ramps use the same downhill frame, with the lamp
// to the right. Nothing extends past the edges of the cheek stone.
export function rampMarker(inset, bay) {
  const pieces = [];
  const post = inset + bay;
  const bar = (z, y, w, h, depth, tone) =>
    pieces.push([new BoxGeometry(depth, h, w).translate(0, y, z), tone]);
  const sleeve = (y, top, w, tone) => pieces.push([profile([
    [y, 0.146, w, 0, post],
    [top - 0.012, 0.146, w, 0, post],
    [top, 0.132, w - 0.014, 0, post],
  ], 0.012), tone]);

  // Fold the black jacket over the cap rail and separate the blue
  // band from the weather cap with a narrow metal reveal.
  sleeve(1.013, 1.092, 0.319, slate);
  sleeve(1.092, 1.974, 0.302, tires);
  sleeve(1.974, 2.327, 0.302, studioPaint[0]);
  sleeve(2.327, 2.346, 0.313, silver);
  sleeve(2.346, 2.485, 0.31, tires);
  sleeve(2.485, 2.516, 0.331, slate);

  const left = inset + 0.112, right = post - 0.146;
  const mid = (left + right) / 2, span = right - left;
  for (const y of [1.16, 2.216]) bar(inset + 0.078, y, 0.151, 0.066, 0.068, tires);
  bar(mid, 1.687, span, 1.156, 0.095, tires);
  bar(mid, 1.687, span - 0.044, 1.112, 0.103, silver);
  bar(mid, 1.687, span - 0.067, 1.089, 0.11, slate);
  // Fold the blue hood over both seals. A shallow crown sheds water
  // to either side without extending beyond the guard's base plate.
  pieces.push([profile([
    [2.231, 0.151, span + 0.024, 0, mid],
    [2.286, 0.151, span + 0.024, 0, mid],
    [2.297, 0.128, span + 0.018, 0, mid],
    [2.308, 0.025, span + 0.012, 0, mid],
  ], 0.007), studioPaint[0]]);
  bar(mid, 2.232, span + 0.016, 0.01, 0.154, silver);
  bar(mid, 1.109, span + 0.018, 0.029, 0.132, slate);
  // Continuous dark gasket, exposed metal bead and two barrel hinges
  // on the lamp end. Mirror the latch plates across the case.
  for (const z of [left + 0.028, right - 0.028]) {
    bar(z, 1.675, 0.05, 1.106, 0.14, slate);
    bar(z, 1.675, 0.022, 1.106, 0.146, silver);
  }
  for (const y of [1.14, 2.212]) {
    bar(mid, y, span - 0.102, 0.033, 0.14, slate);
    bar(mid, y, span - 0.102, 0.013, 0.146, silver);
  }
  for (const y of [1.309, 2.071]) {
    bar(right - 0.023, y, 0.044, 0.09, 0.154, tires);
    for (const side of [-1, 1]) {
      pieces.push([new CylinderGeometry(0.012, 0.012, 0.124, 8)
        .translate(side * 0.069, y, left + 0.023), silver]);
      pieces.push([new CylinderGeometry(0.011, 0.011, 0.008, 6).rotateZ(Math.PI / 2)
        .translate(side * 0.08, y, right - 0.023), silver]);
    }
  }

  // Rotate one print onto the two faces so both read the same way.
  const print = diagram(span / 2 - 0.054);
  const face = (g, side) => g.rotateY(side * Math.PI / 2).translate(side * 0.056, 1.687, mid);
  return mergeGeometries([casting(pieces), face(print.clone(), -1), face(print, 1)]);
}

// Abstract street blocks, waterfront and park. Keep the street gaps
// visible under the two routes without printing names or stop numbers.
function diagram(half) {
  const layers = [];
  const face = (g, layer, tone) => layers.push([g.translate(0, 0, layer * 0.0015), tone]);
  const patch = (points, layer, tone) =>
    face(new ShapeGeometry(new Shape(points.map(([x, y]) => new Vector2(x, y)))), layer, tone);
  face(new PlaneGeometry(2 * half, 1.034), 0, lintel);
  const cols = [-half, -0.359, -0.257, -0.116, 0.022, 0.162, 0.267, 0.388, half];
  const rows = [-0.376, -0.25, -0.134, -0.037, 0.096, 0.22, 0.328, 0.413, 0.517];
  for (let i = 1; i < cols.length; i++) {
    for (let j = 1; j < rows.length; j++) {
      const gap = i === 4 || j === 5 ? 0.012 : 0.007;
      const l = cols[i - 1] + gap, r = cols[i] - gap;
      const b = rows[j - 1] + gap, t = rows[j] - gap;
      const park = (i === 2 && j === 6) || (i === 7 && j === 4);
      face(new PlaneGeometry(r - l, t - b).translate((l + r) / 2, (b + t) / 2, 0),
        1, park ? rotundaGreen : FRONTAGE.paint[5]);
    }
  }
  const shore = [[-half, 0.09], [-0.32, -0.068], [-0.34, -0.183],
    [-0.155, -0.26], [0.04, -0.22], [0.203, -0.36], [half, -0.29]];
  for (const [offset, layer, tone] of [[0.019, 2, lintel], [0, 3, wilsonBlue]]) {
    patch([[-half, -0.517], ...shore.map(([x, y]) => [x, y + offset]), [half, -0.517]], layer, tone);
  }
  patch([[0.08, 0.517], [half, 0.517], [half, 0.25], [0.31, 0.29],
    [0.19, 0.4], [0.08, 0.4]], 2, rotundaGreen);

  // Knock out the paper below each stop. Both routes use the same
  // transfer centre, with a single double ring above the crossing.
  const transfer = [-0.06, -0.01];
  const disc = ([x, y], r, layer, tone) =>
    face(new CircleGeometry(r, 16).translate(x, y, 0), layer, tone);
  function line(points, tone) {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1], [x, y] = points[i];
      face(new PlaneGeometry(Math.hypot(x - a, y - b), 0.022)
        .rotateZ(Math.atan2(y - b, x - a)).translate((x + a) / 2, (y + b) / 2, 0), 4, tone);
    }
    for (const stop of points) {
      if (stop === transfer) continue;
      disc(stop, 0.028, 5, tone);
      disc(stop, 0.014, 6, lintel);
    }
  }
  line([[-0.41, 0.17], [-0.24, 0.17], transfer, [0.17, -0.01], [0.3, -0.14], [0.43, -0.14]], lancet);
  line([[-0.22, -0.17], transfer, [0.04, 0.09], [0.04, 0.24], [-0.14, 0.42]], studioPaint[4]);
  disc(transfer, 0.052, 5, slate);
  disc(transfer, 0.04, 6, lintel);
  disc(transfer, 0.023, 7, studioPaint[0]);
  return casting(layers);
}
