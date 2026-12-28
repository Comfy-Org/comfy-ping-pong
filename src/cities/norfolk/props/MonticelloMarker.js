import { BoxGeometry, CircleGeometry, PlaneGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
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
  bar(mid, 2.263, span + 0.022, 0.056, 0.143, studioPaint[0]);
  bar(mid, 1.109, span + 0.018, 0.029, 0.132, slate);

  // Abstract shoreline and interchange diagram. Use the colours of
  // the ramp inlay, without lettering, destination names or logos.
  for (const side of [-1, 1]) {
    const face = (g, layer, tone) => pieces.push([g.rotateY(side * Math.PI / 2)
      .translate(side * (0.056 + layer * 0.0015), 1.687, mid), tone]);
    const half = span / 2 - 0.054;
    face(new PlaneGeometry(2 * half, 1.034), 0, lintel);
    const patch = (pts, tone) => face(new ShapeGeometry(new Shape(pts.map(([u, v]) => new Vector2(u, v)))), 1, tone);
    patch([[-half, -0.517], [-half, 0.09], [-0.32, -0.068], [-0.34, -0.183],
      [-0.155, -0.26], [0.04, -0.22], [0.203, -0.36], [half, -0.29], [half, -0.517]], wilsonBlue);
    patch([[0.08, 0.517], [half, 0.517], [half, 0.25], [0.31, 0.29], [0.19, 0.4], [0.08, 0.4]], rotundaGreen);
    const line = (points, tone) => {
      points.forEach(([x, y], i) => {
        if (i) {
          const [a, b] = points[i - 1];
          face(new PlaneGeometry(Math.hypot(x - a, y - b), 0.021)
            .rotateZ(Math.atan2(y - b, x - a)).translate((x + a) / 2, (y + b) / 2, 0), 2, tone);
        }
        face(new CircleGeometry(0.028, 10).translate(x, y, 0), 3, tone);
        face(new CircleGeometry(0.014, 10).translate(x, y, 0), 4, lintel);
      });
    };
    line([[-0.41, 0.17], [-0.24, 0.17], [-0.06, -0.01], [0.17, -0.01], [0.3, -0.14], [0.43, -0.14]], lancet);
    line([[-0.22, -0.168], [0.04, 0.092], [0.04, 0.24], [-0.14, 0.42]], studioPaint[4]);
  }
  return casting(pieces);
}
